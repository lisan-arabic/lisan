"""Шум, эрозия водой (модель труб) и осыпание. Всё своё, без чужих данных."""
import numpy as np
def nz(x, y, s=0, per=None):
    g = np.random.RandomState(s).rand(512, 512)*2*np.pi; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); xf, yf = x-xi, y-yi; m = (lambda v: v % per) if per else (lambda v: v % 512); f = lambda t: t**3*(t*(t*6-15)+10)
    d = lambda i, j: np.cos(g[m(xi+i), m(yi+j)])*(xf-i)+np.sin(g[m(xi+i), m(yi+j)])*(yf-j); u, v = f(xf), f(yf); return ((d(0, 0)*(1-u)+d(1, 0)*u)*(1-v)+(d(0, 1)*(1-u)+d(1, 1)*u)*v)*1.45
def fbm(x, y, s, n=6, per=None, gain=.5):
    r, a = 0, 1.
    for i in range(n): r = r+a*nz(x, y, s+i, per); a *= gain; x, y = x*2, y*2; per = per*2 if per else None
    return r
def ridged(x, y, s, n=7):
    r, a, w = 0, .5, 1.
    for i in range(n): q = (1-abs(nz(x, y, s+i)))**2*w; w = np.clip(q*1.5, 0, 1); r = r+q*a; a *= .5; x, y = x*1.72-y*1.05+3.1, x*1.05+y*1.72+1.7
    return r
def erode(h, cell, it=260, rain=.012, K=.9, tal=.9):
    """h в метрах; возвращает рельеф и карту стока"""
    H = h.copy().astype(np.float32)/cell; w = np.zeros_like(H); s = np.zeros_like(H); F = np.zeros((4,)+H.shape, np.float32); flow = np.zeros_like(H); sh = [(0, 1), (0, -1), (1, 1), (1, -1)]; dt = .12; rng = np.random.RandomState(1)
    for t in range(it):
        w += dt*rain*(.5+rng.rand(*H.shape).astype(np.float32)); L = H+w
        for k, (ax, d) in enumerate(sh): F[k] = np.maximum(0, F[k]*.98+dt*9.8*(L-np.roll(L, -d, ax)))
        F[0, :, -1] *= 1; F[0][-1] = F[1][0] = 0; F[2][:, -1] = F[3][:, 0] = 0; tot = F.sum(0); F *= np.minimum(1, w/(tot*dt+1e-6)); inn = sum(np.roll(F[k], d, ax) for k, (ax, d) in enumerate(sh)); w2 = np.maximum(0, w+dt*(inn-F.sum(0)))
        vx = (np.roll(F[0], 1, 0)-F[0]+F[1]-np.roll(F[1], -1, 0))*-.5; vy = (np.roll(F[2], 1, 1)-F[2]+F[3]-np.roll(F[3], -1, 1))*-.5; v = np.hypot(vx, vy); wm = (w+w2)/2+.004; sp = np.minimum(v/wm, 6); gx, gy = np.gradient(H); sl = np.hypot(gx, gy); C = K*np.clip(sl, .03, 1.5)*np.minimum(v, .6); d = C-s; e = np.where(d > 0, d*.30, d*.35); e = np.clip(e, -.03, .03); H -= e; s += e
        X, Y = np.meshgrid(np.arange(H.shape[0]), np.arange(H.shape[1]), indexing='ij'); ux, uy = np.clip(vx/wm*dt, -1, 1), np.clip(vy/wm*dt, -1, 1); i, j = np.clip(X-ux, 0, H.shape[0]-1.001), np.clip(Y-uy, 0, H.shape[1]-1.001); a, b = i.astype(int), j.astype(int); fa, fb = i-a, j-b; s = s[a, b]*(1-fa)*(1-fb)+s[a+1, b]*fa*(1-fb)+s[a, b+1]*(1-fa)*fb+s[a+1, b+1]*fa*fb; w = w2*.985; flow += v
        if t % 3 == 0:
            for ax in (0, 1): df = np.diff(H, axis=ax); ex = np.sign(df)*np.maximum(abs(df)-tal, 0)*.3; A = [slice(None)]*2; B = [slice(None)]*2; A[ax] = slice(None, -1); B[ax] = slice(1, None); H[tuple(A)] += ex; H[tuple(B)] -= ex
    return H*cell, flow/it
