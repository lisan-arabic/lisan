import numpy as np, random
from PIL import Image, ImageDraw, ImageFilter
k=np.asarray(Image.open('/tmp/car_k.png').convert('RGB')).astype(float);w=np.asarray(Image.open('/tmp/car_w.png').convert('RGB')).astype(float)
a=np.clip(255-(w-k).mean(2),0,255); rgb=np.where(a[...,None]>2,np.clip(k*255/np.maximum(a[...,None],1),0,255),0)
car=Image.fromarray(np.dstack([rgb,a]).astype('uint8'),'RGBA'); car=car.crop(car.getbbox()); print(car.size); car.save('android/car.png')
S=1024
def lerp(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
bg=Image.new('RGB',(S,S)); d=ImageDraw.Draw(bg)
stops=[(0,(44,28,92)),(.28,(150,48,110)),(.5,(247,112,62)),(.68,(255,206,110)),(1,(255,214,130))]
for y in range(S):
    t=y/S
    for (p,c),(q,e) in zip(stops,stops[1:]):
        if p<=t<=q: d.line([(0,y),(S,y)],fill=lerp(c,e,(t-p)/(q-p))); break
g=Image.new('L',(S,S),0); ImageDraw.Draw(g).ellipse([600,250,860,510],fill=255)
bg.paste((255,236,170),(0,0),g.filter(ImageFilter.GaussianBlur(70))); ImageDraw.Draw(bg).ellipse([650,300,810,460],fill=(255,246,205))
def ridge(pts,c,snow=None):
    d=ImageDraw.Draw(bg); d.polygon([(0,S),*pts,(S,S)],fill=c)
def peak(x,y,wd,base,c,shade,sn,ss):
    d=ImageDraw.Draw(bg); d.polygon([(x-wd,base),(x,y),(x+wd,base)],fill=c); d.polygon([(x,y),(x+wd,base),(x+wd*.12,base)],fill=shade)
    h=(base-y)*.36; f=h/(base-y); L=(x-wd*f,y+h); R=(x+wd*f,y+h)
    d.polygon([(x,y),L,(x-wd*f*.5,y+h*.78),(x-wd*f*.2,y+h*1.12),(x+wd*f*.12,y+h*.8)],fill=sn)
    d.polygon([(x,y),(x+wd*f*.12,y+h*.8),(x+wd*f*.5,y+h*1.1),R],fill=ss)
peak(250,215,430,760,(96,62,118),(70,42,96),(255,240,236),(226,178,196)); peak(790,335,400,780,(120,66,112),(88,46,92),(255,232,220),(230,168,176)); 
ridge([(0,640),(170,585),(330,650),(520,600),(700,665),(870,600),(S,650)],(66,38,72))
d=ImageDraw.Draw(bg); ridge([(0,735),(250,700),(520,722),(800,695),(S,735)],(150,84,48))
rnd=random.Random(4)
im=np.asarray(bg).astype(float); yy=np.arange(S)[:,None]; n=np.asarray(Image.fromarray((np.random.RandomState(2).rand(60,220)*255).astype('uint8')).resize((S,S),Image.BICUBIC)).astype(float)/255
m=(yy>715)[...,None]*1.; im=im*(1-m)+m*im*(.74+.5*n[...,None])*(1-.25*np.clip((yy-715)/309,0,1))[...,None]; bg=Image.fromarray(np.clip(im,0,255).astype('uint8'))
def compose(width,cy):
    c=car.resize((width,int(car.height*width/car.width)),Image.LANCZOS); L=Image.new('RGBA',(S,S),(0,0,0,0)); x=(S-width)//2; y=cy-c.height//2
    sh=Image.new('L',(S,S),0); ImageDraw.Draw(sh).ellipse([x+width*.03,y+c.height*.80,x+width*.99,y+c.height*1.05],fill=205); sh=sh.filter(ImageFilter.GaussianBlur(20))
    L.paste((20,8,14,255),(0,0),sh); L.alpha_composite(c,(x,y)); return L
import os
full=bg.convert('RGBA'); full.alpha_composite(compose(900,640)); full.save('android/icon-full.png')
def rounded(im,r):
    m=Image.new('L',(S,S),0); ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],int(S*r),fill=255); o=im.copy(); o.putalpha(m); return o
R=rounded(full,.22)
for name,px in dict(mdpi=48,hdpi=72,xhdpi=96,xxhdpi=144,xxxhdpi=192).items():
    os.makedirs(f'android/res/mipmap-{name}',exist_ok=True); R.resize((px,px),Image.LANCZOS).save(f'android/res/mipmap-{name}/ic_launcher.png')
os.makedirs('android/res/mipmap-xxxhdpi',exist_ok=True)
# адаптивная: видна середина 66 процентов
sm=bg.resize((720,720),Image.LANCZOS); pad=Image.new('RGB',(S,S)); big=bg.resize((S,S)); pad=big.filter(ImageFilter.GaussianBlur(0))
bg.resize((432,432),Image.LANCZOS).save('android/res/mipmap-xxxhdpi/ic_bg.png'); compose(590,590).resize((432,432),Image.LANCZOS).save('android/res/mipmap-xxxhdpi/ic_fg.png')
for px in (180,192,512): full.convert('RGB').resize((px,px),Image.LANCZOS).save(f'assets/icon-{px}.png')
ad=bg.convert('RGBA'); ad.alpha_composite(compose(590,590)); ad=ad.crop((171,171,853,853)).resize((S,S)); m=Image.new('L',(S,S),0); ImageDraw.Draw(m).ellipse([0,0,S,S],fill=255); ad.putalpha(m)
P=Image.new('RGB',(1500,560),(40,60,80)); P.paste(R.resize((480,480)),(30,40),R.resize((480,480))); P.paste(ad.resize((480,480)),(540,40),ad.resize((480,480))); q=R.resize((96,96),Image.LANCZOS); P.paste(q,(1100,100),q); q=ad.resize((96,96),Image.LANCZOS); P.paste(q,(1250,100),q); P.save('/tmp/ic.png')
