#!/usr/bin/env bash
# Stamp the service worker with a unique version before each build.
# Uses VERCEL_GIT_COMMIT_SHA (set automatically by Vercel) or falls back
# to the local git short hash, so it works in both CI and local builds.

set -euo pipefail

SW_FILE="public/sw.js"
VERSION="${VERCEL_GIT_COMMIT_SHA:-$(git rev-parse --short HEAD)}"

if [ ! -f "$SW_FILE" ]; then
  echo "Error: $SW_FILE not found" >&2
  exit 1
fi

sed -i.bak "s/__SW_VERSION__/pd-${VERSION}/" "$SW_FILE"
rm -f "${SW_FILE}.bak"

echo "Stamped $SW_FILE with version: pd-${VERSION}"
