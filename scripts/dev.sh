#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [ ! -f server/.env ]; then
  umask 077
  (
   echo 'MONGODB_URI=mongodb://127.0.0.1:27028/perfectme'
   echo 'PORT=3417'
   echo 'NODE_ENV=development'
   node -e "console.log('JWT_SECRET=' + require('node:crypto').randomBytes(48).toString('hex'))"
  ) >server/.env
  chmod 600 server/.env
fi
docker compose up -d --wait
(cd server && exec node --watch server.js) &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
npm --prefix client run dev
