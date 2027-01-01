"""Плитка скалы 1024: пласты, трещины, сколы. Пишет assets/n-rock.webp (цвет) и n-rockn.webp (нормаль xy, высота)."""
import numpy as np; from relief import *; from PIL import Image; from scipy.ndimage import gaussian_filter as G; from scipy.spatial import cKDTree
N = 1024; y, x = np.meshgrid(np.arange(N)/N, np.arange(N)/N, indexing='ij'); rng = np.random.RandomState(4)
def cells(n, sx, sy, warp, s):
    p = rng.rand(n, 2); q = np.vstack([p+[i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])*[sy, sx]; X = (x+warp*fbm(x*4, y*4, s, 4, 4)) ; Y = (y+warp*fbm(x*4, y*4, s+9, 4, 4)); d, i = cKDTree(q).query(np.c_[(Y*sy).ravel(), (X*sx).ravel()], k=2); return (d[:, 1]-d[:, 0]).reshape(N, N), (i[:, 0] % n).reshape(N, N)
e1, i1 = cells(46, 1, 2.3, .05, 20); e2, i2 = cells(380, 1, 1.9, .03, 40); t1, t2 = rng.rand(46), rng.rand(380); a1, a2 = rng.rand(46, 2)-.5, rng.rand(380, 2)-.5
lay = y*9+.55*fbm(x*3, y*3, 60, 4, 3); st = abs((lay % 1)-.5)*2; h = .50*t1[i1]+.20*t2[i2]+.12*np.clip(e1*16, 0, 1)+.09*np.clip(e2*26, 0, 1)+.16*np.clip(st*2.2, 0, 1)+.20*fbm(x*5, y*9, 70, 7, 5 if False else None) if False else 0
n = 0.34*fbm(x*6, y*6, 70, 7, 6, .55); facet = (a1[i1, 0]*np.sin(2*np.pi*x)+a1[i1, 1]*np.sin(2*np.pi*y))*.5+(a2[i2, 0]*np.sin(6*np.pi*x)+a2[i2, 1]*np.sin(6*np.pi*y))*.16
h = .46*t1[i1]+.20*t2[i2]+.10*np.clip(e1*14, 0, 1)**.6+.045*np.clip(e2*24, 0, 1)**.6+.14*np.clip(st*2.4, 0, 1)+n+facet; h = G(h, .7, mode='wrap'); h = (h-h.min())/(h.max()-h.min())
k = 42; gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; l = np.sqrt(gx*gx+gy*gy+1)
ao = np.clip(1+(h-G(h, 9, mode='wrap'))*4.2+(h-G(h, 40, mode='wrap'))*1.3, .25, 1.35); tone = .5+.16*(t1[i1]-.5)+.14*(t2[i2]-.5)+.18*fbm(x*3, y*3, 90, 5, 3)+.10*fbm(x*24, y*24, 95, 4, 24)
c = np.array([.47, .445, .415])*(1+(tone-.5)*1.1)[..., None]+np.array([.07, .035, -.01])*np.clip(fbm(x*4, y*4, 110, 4, 4), 0, 1)[..., None]; lich = np.clip(fbm(x*16, y*16, 130, 4, 16)*2-.8, 0, 1)*np.clip(1.4*h-.3, 0, 1); c = c*(1-.35*lich[..., None])+np.array([.56, .57, .47])*.35*lich[..., None]; c = np.clip(c*ao[..., None]*1.05, 0, 1)
A = '../../assets/'; Image.fromarray((c*255).astype('uint8')).save(A+'n-rock.webp', quality=80, method=6); Image.fromarray((np.stack([gx/l*-.5+.5, gy/l*.5+.5, h], 2)*255).clip(0, 255).astype('uint8')).save(A+'n-rockn.webp', quality=82, method=6)
Image.fromarray((c*(.35+.75*np.clip((-gx*.5-gy*.6+1)/l, 0, 1.2))[..., None]*255).clip(0, 255).astype('uint8')).resize((512, 512)).save('/tmp/rock.png')
