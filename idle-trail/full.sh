#!/bin/bash
# full-quality render: each film in two halves, four workers, then joined without re-encoding
cd "$(dirname "$0")"; mkdir -p out; npx esbuild src/main.js --bundle --minify --outfile=out/b.js || exit 1; rm -f out/part_*.mp4
printf '%s\n' "tree 0 .5 a" "tree .5 1 b" "goblin 0 .5 a" "goblin .5 1 b" "gorge 0 .5 a" "gorge .5 1 b" | xargs -P4 -L1 bash -c 'node filmr.cjs $0 part_$0_$3.mp4 720 1280 30 $1 $2 "&dirs=30&ty=-.1"'
for k in gorge goblin tree; do printf "file part_${k}_a.mp4\nfile part_${k}_b.mp4\n" > out/l_$k.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i out/l_$k.txt -c copy out/$k.mp4; done
for k in gorge goblin tree; do python3 sound.py $k out/$k.wav; ffmpeg -y -loglevel error -i out/$k.mp4 -i out/$k.wav -c:v libx264 -crf 27 -c:a aac -b:a 128k -movflags +faststart concepts/route-$k.mp4; done
