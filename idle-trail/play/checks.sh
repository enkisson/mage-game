# All checks that need no browser: sh play/checks.sh
cd "$(dirname "$0")/.." || exit 1
for f in check sim; do npx esbuild play/$f.mjs --bundle --platform=node --format=esm --outfile=out/$f.mjs --log-level=error; done
for w in 0 1 2; do node out/check.mjs $w > out/ck$w.txt 2>&1 & done; node out/sim.mjs > out/sim.txt 2>&1 & wait
for w in 0 1 2; do tail -n ${N:-12} out/ck$w.txt | cut -c1-200; done; grep purchase out/sim.txt; grep " h," out/sim.txt
