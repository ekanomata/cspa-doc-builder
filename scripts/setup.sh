#!/usr/bin/env bash
# One-time dependency install for the CSPA doc builder skill.
# Installs Node libraries into the skill directory so the scripts resolve them
# regardless of the directory you run from.
set -euo pipefail
SK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "Installing into: $SK_DIR"
cd "$SK_DIR"
if [ ! -f package.json ]; then
  npm init -y >/dev/null 2>&1
fi
npm install pdfkit pptxgenjs docx pdf-to-png-converter
echo "Done. Node deps ready in $SK_DIR/node_modules"
