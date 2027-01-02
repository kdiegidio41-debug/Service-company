#!/bin/sh
# Turns final-preview.html into the live files in ../public. Needs python3 and node.
# og.jpg and og-realtors.jpg (the pictures for shared links) and touch-icon.png are made by hand and stay as they are.
set -e
cd "$(dirname "$0")"
python3 build.py final-preview.html ../public https://kbp-agency.pages.dev
node pages.mjs ../public https://kbp-agency.pages.dev
