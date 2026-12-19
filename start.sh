#!/usr/bin/env bash
source "$(dirname "$0")/scripts/common.sh"
model=apps/ai-service/models/foodai-yolov8-seg-v1.pt
expected=4fe690e1116e20e9f3b29f83209c9c775f16dbacec1a9bf85733ea2ffa5ed46d
test -f "$model" || fail 'Missing release model.'
if command -v sha256sum >/dev/null; then digest=$(sha256sum "$model"); else digest=$(shasum -a 256 "$model"); fi
[[ ${digest%% *} == "$expected" ]] || fail 'Invalid model SHA-256. Use the complete release.'
free=$(df -Pk .|awk 'END{print $4}')
((free>=18874368)) || fail 'Allow at least 18 GiB before build. Check Docker storage separately, keep 10 GiB free.'
if [[ ! -f .env ]]; then
  docker volume inspect foodai-v2_db >/dev/null 2>&1 && fail 'Existing database. Recover its .env securely before starting.'
  (
    set -C
    {
      echo "FOODAI_HTTP_PORT=$port"
      for k in DB_ROOT_PASSWORD DB_PASSWORD MIGRATOR_PASSWORD FOODAI_JWT_SECRET FOODAI_AI_API_KEY; do
        secret=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
        [[ ${#secret} == 64 ]] || exit 1
        echo "$k=$secret"
      done
    } >.env
  )
fi
compose config -q
if (echo >"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
  [[ "$(compose port frontend 8080 2>/dev/null || true)" == "127.0.0.1:$port" ]] || fail "Port $port is busy. Change FOODAI_HTTP_PORT in .env."
fi
compose up --build --wait --wait-timeout 360 -d || { compose ps -a; fail 'See docs/TROUBLESHOOTING.md and docker compose logs --tail 80'; }
echo "FoodAI 2.0   http://127.0.0.1:$port"
