#!/usr/bin/env bash
# Build the Chrome Web Store zip from the runtime files only.
# The archive root is manifest.json, not a parent folder.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

version="$(node -p "JSON.parse(require('fs').readFileSync('manifest.json','utf8')).version")"
mkdir -p store-release
out="store-release/fun-typing-v${version}.zip"
rm -f "$out"

# Runtime set: manifest, locales, icons, and src (popup HTML/CSS/JS included).
# Tests, git metadata, docs, and store-release itself are not part of the extension.
zip -r -X "$out" manifest.json _locales icons src \
  -x '*.DS_Store' -x '*/.DS_Store'

echo "Wrote $out"
unzip -l "$out"
