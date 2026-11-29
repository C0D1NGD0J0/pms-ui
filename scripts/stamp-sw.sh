#!/usr/bin/env bash
# Stamp the service worker and public/version.json with a unique version before
# each build. Uses VERCEL_GIT_COMMIT_SHA (set automatically by Vercel) or falls
# back to the local git short hash, so it works in both CI and local builds.

set -euo pipefail

SW_FILE="public/sw.js"
VERSION_FILE="public/version.json"
VERSION="${VERCEL_GIT_COMMIT_SHA:-$(git rev-parse --short HEAD)}"

if [ ! -f "$SW_FILE" ]; then
  echo "Error: $SW_FILE not found" >&2
  exit 1
fi

# Match whatever value is there (not just the placeholder), so a stamped file
# that was accidentally committed still gets a fresh version.
sed -i.bak -E "s/const CACHE_VERSION = \"[^\"]*\"/const CACHE_VERSION = \"pd-${VERSION}\"/" "$SW_FILE"
rm -f "${SW_FILE}.bak"

# sed exits 0 even when nothing matched (e.g. sw.js reformatted) — fail loudly
# rather than ship a stale cache version.
if ! grep -q "const CACHE_VERSION = \"pd-${VERSION}\"" "$SW_FILE"; then
  echo "Error: could not stamp CACHE_VERSION in $SW_FILE" >&2
  exit 1
fi

# Compared against NEXT_PUBLIC_BUILD_VERSION by useAppVersionCheck to detect a new deploy.
printf '{ "version": "%s" }\n' "$VERSION" > "$VERSION_FILE"

echo "Stamped $SW_FILE and $VERSION_FILE with version: ${VERSION}"
