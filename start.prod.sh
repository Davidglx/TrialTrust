#!/bin/bash
set -euo pipefail

: "${PORT:?Set the HTTP port}"
: "${DATABASE_URL:?Attach Heroku Postgres before starting the app}"
: "${REPORT_SIGNING_KEY_BASE64:?Configure the persistent Ed25519 report-signing key}"
: "${CORS_ORIGIN:?Set the public HTTPS origin}"

(
  cd /app/ml-service
  exec .venv/bin/uvicorn trialtrust_ml.api:app --host 127.0.0.1 --port 3200 --no-access-log --limit-concurrency 4
) &
ml_pid=$!

stop() {
    if [[ -n ${app_pid:-} ]]; then
        kill -TERM "$app_pid" 2>/dev/null || true
    fi
    kill -TERM "$ml_pid" 2>/dev/null || true
    wait 2>/dev/null || true
}
trap stop EXIT
trap 'exit 143' TERM INT

node --input-type=module -e '
  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    const response = await fetch("http://127.0.0.1:3200/health", {
      signal: AbortSignal.timeout(1000),
    }).catch(() => undefined);
    if (response?.ok) process.exit(0);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  console.error("The Python ranker did not start");
  process.exit(1);
'

node /app/agents/dist/main.js &
app_pid=$!
wait -n "$app_pid" "$ml_pid"
