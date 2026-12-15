#!/usr/bin/env bash
# Siapkan kit claude-animation-skills (vendor/) di container baru: node_modules, GSAP, HyperFrames.
# Chromium dipakai dari /opt/pw-browsers (playwright 1.63, sama dengan bawaan container).
set -euo pipefail
KIT="$(cd "$(dirname "$0")/../vendor/claude-animation-skills/kit" && pwd)"
cd "$KIT"
npm install --silent --no-audit --no-fund
mkdir -p vendor && cp node_modules/gsap/dist/gsap.min.js vendor/
npx --yes hyperframes@0.8.34 --version >/dev/null
echo "animation skills siap"
