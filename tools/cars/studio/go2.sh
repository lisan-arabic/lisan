#!/bin/bash
# go2.sh машина виды ширина проб варианты
cd "$(dirname "$0")"; mkdir -p /tmp/pv; PYTHONPATH=. python3 run_car.py "$1" ${5:-} || exit 1; rm -f /tmp/pv/*.png; python3 shot.py /tmp/car.pkl /tmp/pv "$2" ${3:-800} ${4:-16} 2>&1 | grep -iE "error|Trace"; python3 - "$2" <<'P'
import sys;from PIL import Image
v=sys.argv[1].split(',');im=[Image.open(f'/tmp/pv/{n}.png').convert('RGB') for n in v];w,h=im[0].size;c=min(2,len(im));r=-(-len(im)//c);o=Image.new('RGB',(w*c,h*r))
for i,a in enumerate(im):o.paste(a,(i%c*w,i//c*h))
o.save('/tmp/pv/s.jpg',quality=88)
P
