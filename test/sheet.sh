#!/bin/bash
# sheet.sh out files...
o=$1; shift; python3 -I - "$o" "$@" <<'P'
import sys
from PIL import Image
o,*f=sys.argv[1:];im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size;c=2 if len(im)>1 else 1;s=min(1,1000/w);W,H=int(w*s),int(h*s);r=(len(im)+c-1)//c
S=Image.new('RGB',(W*c,H*r))
for i,m in enumerate(im):S.paste(m.resize((W,H)),(i%c*W,i//c*H))
S.save(o,quality=88)
P
