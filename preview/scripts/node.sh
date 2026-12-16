#!/bin/sh

set -eu

ROOT="$HOME/src/openedx"

exec docker run --rm -it \
    --user "$(id -u):$(id -g)" \
    -e HOME=/tmp \
    -v "$ROOT:/workspace" \
    -w /workspace/identity-verification/preview \
    node:24-bookworm \
    "$@"
