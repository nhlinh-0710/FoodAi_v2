#!/usr/bin/env bash
# Only run against the disposable CI project after the API and browser journeys.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ ${CI:-} != true || ${FOODAI_QA:-} != private-v2-test || ${GITHUB_ACTIONS:-} != true ]]; then
  echo "Requires GitHub Actions and the disposable FoodAI v2 stack." >&2
  exit 2
fi
stack() { docker compose -p foodai-v2 -f compose.yaml -f compose.test.yaml "$@"; }
snapshot() {
  local counts files users meals items owners reviews
  counts=$(stack exec -T mysql sh -c 'MYSQL_PWD="$APP_PASSWORD" mysql -h127.0.0.1 -ufoodai_runtime -NB foodai_v2' <<'SQL'
SELECT (SELECT COUNT(*) FROM users), (SELECT COUNT(*) FROM diary_meals),
       (SELECT COUNT(*) FROM diary_items), (SELECT COUNT(*) FROM owned_images),
       (SELECT COUNT(*) FROM catalog_reviews), (SELECT COUNT(*) FROM kitchen_plans),
       (SELECT COUNT(*) FROM admin_catalog_metadata_history);
SQL
) || return 1
  read -r users meals items owners reviews _ <<<"$counts"
  (( users > 1 && meals > 0 && items > 0 && owners > 0 && reviews > 0 )) || { echo "Incomplete test fixtures" >&2; return 1; }
  files=$(stack exec -T backend sh -ec 'cd /app/data/uploads; find . -type f -exec sha256sum {} \;' | LC_ALL=C sort) || return 1
  [[ -n "$files" && $(wc -l <<<"$files") -eq $owners ]] || { echo "Image ownership count mismatch" >&2; return 1; }
  printf 'users meals items owners reviews plans metadata\n%s\n' "$counts"
  printf '%s\n' "$files" | sha256sum
  stack exec -T mysql sh -ec 'MYSQL_PWD="$APP_PASSWORD" mysqldump -h127.0.0.1 -ufoodai_runtime --skip-lock-tables --no-tablespaces --single-transaction --order-by-primary --skip-comments --compact --skip-triggers --no-create-info --set-gtid-purged=OFF foodai_v2 users diary_meals diary_items owned_images catalog_reviews kitchen_plans admin_catalog_metadata_history' | sha256sum
}
verify() {
  local after
  after=$(snapshot)
  [[ "$after" == "$before" ]] || { echo "Data mismatch after $1" >&2; exit 1; }
  curl --noproxy '*' -fsS http://127.0.0.1:8092/api/health
  echo " PASS $1, matching row counts, row hashes and upload hashes"
}
wait_healthy() {
  local deadline=$((SECONDS+360)) running
  while (( SECONDS < deadline )); do
    running=$(stack ps --format '{{.Service}} {{.Health}}' | LC_ALL=C sort)
    if [[ "$running" == $'ai-service healthy\nbackend healthy\nfrontend healthy\nmysql healthy' ]]; then
      return 0
    fi
    sleep 3
  done
  stack ps -a
  return 1
}
before=$(snapshot)
echo "$before"
stack stop
stack start
wait_healthy
verify stop-start
stack restart backend
wait_healthy
verify restart
(( $(df -Pk . | awk 'END {print $4}') >= 18874368 )) || { echo 'Allow at least 18 GiB before rebuild.' >&2; exit 1; }
stack up -d --build --force-recreate --wait --wait-timeout 360
verify compose-rebuild
