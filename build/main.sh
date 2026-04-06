#!/bin/bash

# Resolve the directory this script lives in (works both in Docker and locally)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# OUTPUT_DIR can be overridden by the caller (API local-mode sets it per-project)
# Falls back to <script-dir>/output — which is /home/app/output inside Docker
export OUTPUT_DIR="${OUTPUT_DIR:-${SCRIPT_DIR}/output}"

echo "Cloning ${GIT_REPOSITORY__URL} into ${OUTPUT_DIR}"
git clone "$GIT_REPOSITORY__URL" "$OUTPUT_DIR"

exec node "${SCRIPT_DIR}/script.js"
