#!/usr/bin/env bash
# Deploys main on the server: pull, build, migrate, restart.
#   ./infra/deploy.sh            # normal deploy
#   ./infra/deploy.sh --seed     # also (re)seed the demo artists and label
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "Missing .env in $(pwd). Copy .env.example and fill it in on the server." >&2
  exit 1
fi

git pull --ff-only
cd infra
# The root .env also feeds compose variables (POSTGRES_PASSWORD, PROXY_BIND_IP).
FILES=(-f docker-compose.yml)
if grep -q '^PROXY_BIND_IP=' ../.env; then
  FILES+=(-f docker-compose.server.yml)   # shared Atlas server: publish for its Caddy
fi
dc() { docker compose --env-file ../.env "${FILES[@]}" "$@"; }
dc build
dc up -d postgres
dc run --rm api pnpm db:migrate
if [ "${1:-}" = "--seed" ]; then
  dc run --rm api pnpm db:seed
fi
dc up -d api worker web
dc ps

# Health check through the local port.
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:4100/api/health >/dev/null; then
    echo "Backstage is up."
    exit 0
  fi
  sleep 2
done
echo "API did not become healthy. Check: docker compose logs api" >&2
exit 1
