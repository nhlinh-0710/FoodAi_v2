#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
mkdir -p backups
out="backups/foodai-v2-$(date -u +%Y%m%dT%H%M%SZ)-$$.sql"
set -C
compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -h127.0.0.1 -ufoodai_migrator --no-tablespaces --single-transaction --quick --hex-blob --set-gtid-purged=OFF --default-character-set=utf8mb4 foodai_v2' >"$out.partial"
test -s "$out.partial" && grep -q 'Dump completed' "$out.partial" || fail 'Incomplete dump.'
mv -n "$out.partial" "$out"
echo "$out"
