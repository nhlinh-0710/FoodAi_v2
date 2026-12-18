#!/usr/bin/env bash
set -eu
[[ $# == 1 && -s "$1" ]] || { echo 'Pass a trusted SQL dump file.'; exit 1; }
input="$(cd "$(dirname "$1")"; pwd)/$(basename "$1")"
source "$(dirname "$0")/common.sh"
grep -q 'Dump completed' "$input" && grep -q 'flyway_schema_history' "$input" || fail 'Unexpected or truncated dump.'
read -r -p "Replace private foodai_v2 database? Type RESTORE foodai_v2 to continue: " answer
[[ $answer == 'RESTORE foodai_v2' ]] || fail 'Cancelled.'
compose stop frontend backend
bash scripts/backup-db.sh
compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -h127.0.0.1 -ufoodai_migrator --binary-mode --default-character-set=utf8mb4 foodai_v2' <"$input" || fail 'Restore failed. Leave services stopped and recover the safety backup.'
compose start backend frontend
