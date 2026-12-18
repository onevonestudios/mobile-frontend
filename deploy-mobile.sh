#!/usr/bin/env bash
set -e

# Deploy the FC Mobile frontend on EC2. Run from the repo root after git pull.
# Usage: ./mobile-frontend/deploy-mobile.sh [--pull]

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if [ "${1:-}" = "--pull" ]; then
  echo ">>> Pulling latest changes..."
  git pull
fi

if [ -f ./mobile-frontend/.env.production ]; then
  set -a
  # shellcheck disable=SC1091
  source ./mobile-frontend/.env.production
  set +a
fi

echo ">>> Deploying mobile frontend..."
docker compose -f docker-compose.ec2-dev.yml build --no-cache mobile
docker compose -f docker-compose.ec2-dev.yml up -d mobile

echo ""
echo ">>> Mobile frontend deploy complete."
docker compose -f docker-compose.ec2-dev.yml ps mobile
