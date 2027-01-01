"""Быстрая проверка: грубая сетка трёх поверхностей -> /tmp/pv.npz"""
from body import *
M = Mesh()
def g(S, u, v, mask=None, k='paint'):
    U, V_ = np.meshgrid(u, v, indexing='ij'); q = np.c_[U.ravel(), V_.ravel()]; F = grid_faces(len(u), len(v)); P = S.p(q)
    if mask is not None: m = mask(q, P); F = F[m[F].all(1)]
    n = S.n(q); g_ = np.cross(P[F[:, 1]]-P[F[:, 0]], P[F[:, 2]]-P[F[:, 0]]); fl = np.einsum('ij,ij->i', g_, n[F[:, 0]]) < 0; F[fl] = F[fl][:, ::-1]; M.add(P, n, F, k)
t = np.linspace(0, 1, 60); U = np.linspace(0, AL, 420)
S2 = Surf(lambda a, k: fw(a, .13+(ys(a)-.13)*k))
S2.flip = S2.n([[S_(0), .5]])[0, 0] < 0
arch = lambda q, P: ~(((P[:, 2]-ZF)**2+(P[:, 1]-WR)**2 < .405**2) | ((P[:, 2]-ZR)**2+(P[:, 1]-WR-.008)**2 < .412**2))
g(S2, U, t, arch)
hw = PchipInterpolator(*[np.r_[x] for x in zip(*sorted({round(z, 6): x for x, y, z in SP}.items()))])
S3 = Surf(lambda z, k: ft(z, hw(z)*k)); S3.flip = S3.n([[0, .5]])[0, 1] < 0
zz = np.linspace(SP[-1, 2], SP[0, 2], 340); inC = lambda q, P: np.ones(len(q), bool)
g(S3, zz, np.linspace(0, 1, 90))
g(CAN, np.linspace(-1.9, 1.1, 250), np.linspace(0, SC_, 70), None, 'glass')
M.mirror(); import pickle; pickle.dump(M.parts, open('/tmp/pv.pkl', 'wb')); print(M.tris())
