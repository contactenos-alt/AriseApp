#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT_DIR/android-webview/app/src/main/assets/www"

mkdir -p "$DEST/icons"
cp "$ROOT_DIR/index.html" "$ROOT_DIR/styles.css" "$ROOT_DIR/app.js" "$ROOT_DIR/manifest.json" "$ROOT_DIR/service-worker.js" "$DEST/"
cp "$ROOT_DIR/icons/icon-192.svg" "$ROOT_DIR/icons/icon-512.svg" "$DEST/icons/"

echo "Synced web assets to $DEST"
