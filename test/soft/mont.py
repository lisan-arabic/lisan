import sys,glob
from PIL import Image
p,cols,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; s=float(sys.argv[4]) if len(sys.argv)>4 else .6
f=sorted(glob.glob(p+'[0-9][0-9].jpg')); im=[Image.open(x) for x in f]; w,h=int(im[0].width*s),int(im[0].height*s)
M=Image.new('RGB',(w*cols,h*((len(f)+cols-1)//cols)))
for i,a in enumerate(im): M.paste(a.resize((w,h)),(i%cols*w,i//cols*h))
M.save(out,quality=88)
