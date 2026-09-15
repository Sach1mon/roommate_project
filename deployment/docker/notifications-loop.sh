#!/usr/bin/env bash
set -uo pipefail

stop_requested=false

request_stop() {
    stop_requested=true
}

trap request_stop TERM INT

while [ "$stop_requested" = false ]; do
    npm run notifications:run || true

    if [ "$stop_requested" = false ]; then
        sleep "${NOTIFICATION_INTERVAL_SECONDS:-300}" &
        wait $! || true
    fi
done
