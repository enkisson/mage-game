#!/bin/bash
# tests/shots.sh OUT "tier:n:time ..." : the real game screen for several states side by side
cd "$(dirname "$0")/.."; i=0; for a in $2; do IFS=: read t n s <<< "$a"; timeout 115 node tests/shot.cjs out/s_$i.png $t $n $s & i=$((i+1)); done; wait
python3 -c "
from PIL import Image
n=$i;o=Image.new('RGB',(390*n,844));[o.paste(Image.open('out/s_%d.png'%k),(390*k,0)) for k in range(n)];o.save('$1',quality=92)"
