#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
node scripts/build-hosting.mjs
firebase_cli() { npx --yes firebase-tools "$@" --project ethercraft-378c3 --config firebase.ethercraft.json; }
if [[ "${1:-}" == "--criar" ]]; then
 firebase_cli hosting:sites:create ethercraft
fi
firebase_cli deploy --only hosting
