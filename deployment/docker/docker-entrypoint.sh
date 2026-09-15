#!/usr/bin/env bash
set -euo pipefail

mkdir -p /var/lib/mongodb /var/log/supervisor
chown -R mongodb:mongodb /var/lib/mongodb

exec "$@"
