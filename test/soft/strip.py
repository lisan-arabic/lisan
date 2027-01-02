import sys,glob
from PIL import Image
# strip.py выход столбцов высота доля_ширины префиксы...
out,cols,h,cw=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]); rows=[]
for p in sys.argv[5:]:
    im=[Image.open(x) for x in sorted(glob.glob(p+'[0-9][0-9].jpg'))]; c=[]
    for a in im:
        w=int(a.height*cw); x=(a.width-w)//2; c.append(a.crop((x,0,x+w,a.height)).resize((int(h*cw),h)))
    for i in range(0,len(c),cols): rows.append(c[i:i+cols])
W=max(len(r) for r in rows)*int(h*cw); M=Image.new('RGB',(W,h*len(rows)))
for y,r in enumerate(rows):
    for x,a in enumerate(r): M.paste(a,(x*int(h*cw),y*h))
M.save(out,quality=88)
