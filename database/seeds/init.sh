#!/bin/bash
set -eu
[[ "$APP_PASSWORD" =~ ^[a-f0-9]{64}$ ]] || exit 1
MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot <<SQL
CREATE USER 'foodai_runtime'@'%' IDENTIFIED BY '$APP_PASSWORD';
GRANT SELECT,INSERT,UPDATE,DELETE ON foodai_v2.* TO 'foodai_runtime'@'%';
SQL
