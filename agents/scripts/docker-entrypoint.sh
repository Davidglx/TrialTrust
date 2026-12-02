#!/bin/sh
set -eu

if [ -z "${API_ACCESS_TOKEN:-}" ]; then
    API_ACCESS_TOKEN=$(node -p "require('node:crypto').randomBytes(32).toString('hex')")
    export API_ACCESS_TOKEN
fi

exec node dist/main.js
