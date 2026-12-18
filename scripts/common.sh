#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
if [ -f ../compose.yaml ] && [ ! -f compose.yaml ]; then cd ..; fi
compose() { docker compose -p foodai-v2 -f compose.yaml "$@"; }
fail() { printf '%s\n' "$*" >&2; exit 1; }
docker info >/dev/null || fail "Start Docker Desktop or Docker Engine first."
docker compose version >/dev/null || fail "Install Docker Compose v2."
if [[ -f .env ]]; then
  FOODAI_HTTP_PORT="$(sed -n 's/^FOODAI_HTTP_PORT=//p' .env|tr -d '\r')"
fi
port=${FOODAI_HTTP_PORT:-8092}
[[ $port =~ ^[1-9][0-9]{3,4}$ ]] && ((port>=1024 && port<=65535 && port!=8088 && port!=8091)) || fail 'Invalid or reserved FOODAI_HTTP_PORT.'
export FOODAI_HTTP_PORT=$port
export FOODAI_CORS_ALLOWED_ORIGINS=${FOODAI_CORS_ALLOWED_ORIGINS:-"http://localhost:$port,http://127.0.0.1:$port"}
