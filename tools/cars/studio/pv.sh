#!/bin/bash
# pv.sh ширина "виды" имя ... : построить и показать рядом -> /tmp/v.jpg
cd "$(dirname "$0")"; W=$1; V=$2; shift 2; export PYTHONPATH=. OMP_NUM_THREADS=2; for c in "$@"; do (python3 run_car.py $c > /tmp/$c.log 2>&1 && python3 asm.py $c /tmp/v_$c.jpg $W 1 $V >> /tmp/$c.log 2>&1; grep -E "Error|error|line [0-9]+, in <module>" /tmp/$c.log | tail -3) & done; wait
python3 - "$@" <<'P'
import sys;from PIL import Image
im=[Image.open(f'/tmp/v_{c}.jpg') for c in sys.argv[1:]]; o=Image.new('RGB',(im[0].width,sum(i.height for i in im))); y=0
for i in im: o.paste(i,(0,y)); y+=i.height
o.save('/tmp/v.jpg',quality=88)
P
