#!/bin/bash
cd "$(dirname "$0")" && npx esbuild src/main.js --bundle --minify --outfile=out/b.js --log-level=warning && node render.cjs "$@"
