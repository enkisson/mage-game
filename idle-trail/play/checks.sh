# All checks that need no browser: sh play/checks.sh
cd "$(dirname "$0")/.." || exit 1
for f in check sim; do npx esbuild play/$f.mjs --bundle --platform=node --format=esm --outfile=out/$f.mjs --log-level=error && node out/$f.mjs & done; wait
