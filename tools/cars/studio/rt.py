"""Лучи мастерской: тени, проверки, просмотр. python3 rt.py модель.pkl папка виды ширина проб"""
import numpy as np, ctypes as ct, os, subprocess, sys
_d = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists('/tmp/st_rays.so') or os.path.getmtime('/tmp/st_rays.so') < os.path.getmtime(_d+'/native/rays.c'): subprocess.check_call([_d+'/native/build.sh'])
R = ct.CDLL('/tmp/st_rays.so'); R.bv_new.restype = ct.c_void_p; _p = lambda a: a.ctypes.data_as(ct.c_void_p); f4 = lambda a: np.ascontiguousarray(a, np.float32); i4 = lambda a: np.ascontiguousarray(a, np.int32)
class BVH:
    def __init__(s, P, T): s.P, s.T = f4(P), i4(T); s.h = ct.c_void_p(R.bv_new(_p(s.P), _p(s.T), len(s.T)))
    def __del__(s): R.bv_free(s.h)
    def ao(s, P, N, far, K=32): P, N = f4(P), f4(N); o = np.zeros(len(P), np.float32); R.bv_ao(s.h, _p(P), _p(N), len(P), ct.c_float(far), K, _p(o)); return o
    def cast(s, O, D, far=100., tmin=0.): O, D = f4(O), f4(D); t, i = np.zeros(len(O), np.float32), np.zeros(len(O), np.int32); R.bv_cast(s.h, _p(O), _p(D), len(O), ct.c_float(tmin), ct.c_float(far), _p(t), _p(i)); return t, i
    def dist(s, P, mx=1.): P = f4(P); o = np.zeros(len(P), np.float32); R.bv_dist(s.h, _p(P), len(P), ct.c_float(mx), _p(o)); return o
N_ = (-1, 0, 0)
# цвет (-1: из вершин), металл, шероховатость, лак, свечение, плотность
K = dict(paint=((.30, .008, .01), .35, .3, 1), paint2=((.012, .012, .014), .3, .35, 1), soft=(N_, 0, .6, 0), metal=(N_, .9, .35, 0), chrome=(N_, 1, .06, 0), hoodp=((.30, .008, .01), .35, .3, 1), roof=((.30, .008, .01), .35, .3, 1), piano=((.006, .006, .007), .1, .08, 1), glass=((.01, .014, .016), .1, .02, 0, 0, .45), rim=((.03, .03, .033), .8, .28, .8), disc=((.3, .3, .31), 1, .3, 0), tyre=(N_, 0, .9, 0), caliper=((.5, .01, .01), .2, .3, 1), head=((.8, .9, 1), 0, .1, 0, 5), stop=((1, .02, .01), 0, .2, 0, 2.2), turn=((1, .4, .05), 0, .2, 0, .5), lens=((.9, .95, 1), 0, .02, 0, 0, .10), alc=(N_, 0, .95, 0), leather=(N_, 0, .48, 0), ambient=(N_, 0, .4, 0, 1.5), optic=((.5, .62, .75), .6, .03, 0), mesh=((.012, .012, .013), .3, .4, 0), alu=(N_, 1, .3, 0), screen=((.1, .3, .6), 0, .1, 0, .6), dash=((.05, .1, .2), 0, .2, 0, .3))
V = dict(f34=((3.6, 1.15, 5.0), (0, .5, .25), 35), f34r=((-3.6, 1.15, 5.0), (0, .5, .25), 35), front=((0, .8, 7), (0, .55, 0), 27), side=((8, .75, 0), (0, .55, 0), 44), r34=((3.5, 1.35, -5.0), (0, .55, -.2), 36), rear=((0, .95, -7), (0, .6, 0), 27), top=((.01, 9, 0), (0, 0, 0), 43), low=((2.4, .35, 4.3), (.2, .5, .6), 38), head=((1.5, .95, 3.3), (.68, .55, 1.8), 27), wheel=((2.9, .5, 1.9), (.9, .36, 1.35), 27), tail=((1.6, 1.1, -3.9), (.4, .6, -2.1), 38), cab=((.36, 1.05, -.16), (.20, .72, .6), 89), high=((3.2, 3.2, 4.6), (0, .5, .1), 36), bf=((5.6, 2.2, 7.6), (0, .85, .0), 35), br=((5.6, 2.5, -7.8), (0, .85, -.3), 35), bs=((12, 1.0, -.3), (0, .95, -.3), 32), cf=((4.4, 1.5, 6.2), (0, .62, .1), 35), cr=((4.4, 1.7, -6.2), (0, .62, -.1), 35), rlow=((-2.2, .35, -4.6), (0, .45, -.8), 38))
class Scene:
    def __init__(s, parts, paint=None):
        k = sorted({p['k'] for p in parts}); ix = {a: i for i, a in enumerate(k)}; M = []
        for a in k:
            c = K.get(a, ((.5, 0, .5), 0, .5, 0)); c = c+(0, 1)[len(c)-4:]; M.append([*(paint if paint and a in ('paint', 'hoodp', 'roof') else c[0]), *c[1:]])
        o = 0; P, N, C, T, m = [], [], [], [], []
        for p in parts: P.append(p['P']); N.append(p['N']); C.append(p['c']); T.append(p['T']+o); m.append(np.full(len(p['T']), ix[p['k']])); o += len(p['P'])
        s.b = BVH(np.vstack(P), np.vstack(T)); s.N, s.C, s.T, s.m, s.M = f4(np.vstack(N)), f4(np.vstack(C)), i4(np.vstack(T)), i4(np.concatenate(m)), f4(M); s.ao = s.b.ao(np.vstack(P), s.N, .22, 9)
    def view(s, view, W=900, ss=2, H=None):
        e, a, f = V[view] if isinstance(view, str) else view; cam = f4([*e, *a, f]); H = H or W*9//16; im = np.zeros((H, W, 3), np.float32); R.bv_render(s.b.h, _p(s.N), _p(s.C), _p(s.ao), _p(s.T), _p(s.m), _p(s.M), _p(cam), W, H, ss, _p(im))
        x = im*1.1; x = x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); return (np.clip(x, 0, 1)**(1/2.2)*255).astype(np.uint8)
def sheet(parts, views, out, W=900, ss=2, cols=2, paint=None):
    from PIL import Image
    S = Scene(parts, paint); join([Image.fromarray(S.view(v, W, ss)) for v in views], out, cols)
def join(im, out, cols=2):
    from PIL import Image
    W, h = im[0].size; c = min(cols, len(im)); r = -(-len(im)//c); o = Image.new('RGB', (W*c, h*r))
    for i, a in enumerate(im): o.paste(a, (i % c*W, i//c*h))
    o.save(out, quality=88)
if __name__ == '__main__':
    import pickle; a = sys.argv; sheet(pickle.load(open(a[1], 'rb')), a[3].split(','), a[2], int(a[4]) if len(a) > 4 else 900, int(a[5]) if len(a) > 5 else 2)
