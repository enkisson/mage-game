#!/bin/bash
# tests/tiers.sh OUT "tier:time ..." [extra json] : everyday view of several tiers side by side
cd "$(dirname "$0")/.."; o=$1; L=$2; i=0; for a in $L; do t=${a%%:*}; s=${a##*:}; timeout 115 node tests/look.cjs out/t_$i.png "{\"tier\":$t,\"t\":$s,\"n\":5${3:+,$3}}" 430 932 src > out/t_$i.txt 2>&1 & i=$((i+1)); done; wait; cat out/t_?.txt | grep -v '^{' | head -5
python3 -c "
from PIL import Image
n=$i;o=Image.new('RGB',(430*n,932));[o.paste(Image.open('out/t_%d.png'%k),(430*k,0)) for k in range(n)];o.save('$o',quality=90)"
