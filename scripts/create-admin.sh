#!/usr/bin/env bash
source "$(dirname "$0")/common.sh"
read -r -p 'New admin email: ' email
read -r -s -p 'New password (12-72 bytes, letters and digits): ' password
echo
id=$(printf '%s\n%s\n' "$email" "$password"|compose exec -T ai-service python -c "$(cat scripts/register.py)")
unset password
[[ "$id" =~ ^[0-9]+$ ]] || fail 'Registration failed.'
result=$({ echo "SET @uid=$id;"; cat scripts/grant.sql; } | compose exec -T mysql sh -c 'MYSQL_PWD="$APP_PASSWORD" mysql -h127.0.0.1 -ufoodai_runtime -NB foodai_v2')
[[ "$result" == 1 ]] || fail 'Admin was not granted.'
echo 'Admin created. Sign in through FoodAI.'
