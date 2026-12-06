#!/bin/sh
# Builds the CodeFest submission ZIP: website files only.
# Leaves out notes/, scripts/, git files and anything secret.
# Usage:  sh scripts/make-zip.sh
set -e

cd "$(dirname "$0")/.."
mkdir -p dist
OUT="dist/2ndServes-submission.zip"
rm -f "$OUT"

zip -r "$OUT" . \
  -x ".git/*" ".claude/*" "dist/*" "notes/*" "scripts/*" "legacy/*" "*.zip" \
     ".DS_Store" "*/.DS_Store" ".env" "*.key" "secrets*" \
     "README.md" ".gitignore"

# Safety check: stop if something looks like a secret key.
if unzip -p "$OUT" | grep -Eq 'sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|sb_secret_|service_role"'; then
  echo "WARNING: the ZIP seems to contain an API key. Remove it before submitting!"
  exit 1
fi

echo "Created $OUT"
echo "Test it: unzip it into a new folder and double-click index.html (no internet needed)."
