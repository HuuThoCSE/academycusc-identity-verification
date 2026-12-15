#!/bin/sh

set -eu

ROOT_DIR="$(CDPATH= cd "$(dirname "$0")" && pwd)"
PLATFORM_DIR="$HOME/src/openedx/tutor-platform"

echo "===== CHECK ENVIRONMENT ====="

command -v tutor >/dev/null 2>&1 || {
    echo "ERROR: Tutor is not installed."
    exit 1
}

command -v docker >/dev/null 2>&1 || {
    echo "ERROR: Docker is not installed."
    exit 1
}

tutor --version

echo "===== CHECK EXTENSION ====="

if [ ! -f "$ROOT_DIR/extension.yaml" ]; then
    echo "ERROR: Missing extension.yaml"
    exit 1
fi

echo "===== CHECK PLATFORM ====="

if [ ! -f "$PLATFORM_DIR/scripts/install-extension.sh" ]; then
    echo "ERROR: Platform installer not found."
    exit 1
fi

echo "===== INSTALL EXTENSION ====="

sh "$PLATFORM_DIR/scripts/install-extension.sh" "$ROOT_DIR"

echo "===== INSTALLATION COMPLETED ====="