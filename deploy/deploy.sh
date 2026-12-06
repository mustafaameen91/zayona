#!/usr/bin/env bash
# Update the live app: run on the VPS from the project folder.  ./deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.production ] || { echo ".env.production is missing (see deploy/DEPLOY.md)"; exit 1; }
git pull --ff-only
npm ci
./deploy/migrate.sh
npm run build                       # NEXT_PUBLIC_* values are baked in here, from .env.production
pm2 reload ecosystem.config.cjs --update-env || pm2 start ecosystem.config.cjs
pm2 save
echo "deployed: https://zayone.codility.tech"
