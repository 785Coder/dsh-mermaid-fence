#!/usr/bin/env bash
# Rebuild the pre-bundled Mermaid engine the Host half serves.
#
# The browser half loads this file on the first settled ```mermaid fence, so it
# must be a self-contained classic script. Mermaid's own dynamic diagram
# imports are inlined by the IIFE format: a single request keeps the Host route
# exact, at the cost of shipping every diagram type.
#
# The entry assigns `globalThis.__dshMermaid` explicitly instead of using
# esbuild's `--global-name`, because that flag wraps the module namespace in
# `{ default: ... }` and the browser half would then read `undefined`.
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION=${1:-12.3.0}
OUT=vendor/mermaid.js
ENTRY=vendor/entry.mjs

echo "Building mermaid@${VERSION} -> ${OUT}"

mkdir -p vendor
npm install --no-audit --no-fund --silent "mermaid@${VERSION}"

cat > "$ENTRY" <<'ENTRY'
import mermaid from 'mermaid'

globalThis.__dshMermaid = mermaid
ENTRY

npx esbuild "$ENTRY" \
  --bundle \
  --minify \
  --format=iife \
  --target=es2022 \
  --outfile="$OUT"

rm -f "$ENTRY"
gzip -9 -c "$OUT" > "$OUT.gz"

echo "  raw:  $(du -h "$OUT" | cut -f1)"
echo "  gzip: $(du -h "$OUT.gz" | cut -f1)"
