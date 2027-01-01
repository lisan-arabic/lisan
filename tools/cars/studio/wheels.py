"""Общие колёса: шесть дисков, дорожная и грязевая шина, тормоз. Радиус 0.36, обод 0.262, ширина 0.262; игра масштабирует."""
from auto import *
W_, R_, RR = .262, .36, .262
def flip(V, F, s=1): n = np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]]); c = V[F].mean(1); c[:, 0] -= (V[:, 0].max()+V[:, 0].min())/2; return V, (F if (n*c).sum()*s > 0 else F[:, ::-1])
def rim(M, g, kind):
    h, rr = W_/2, RR; RV = lambda pr, k, col=(1, 1, 1), n=64, s=1, ang=30: solid(M, *flip(*revolve(pr, n), s), k, g, col, ang)
    RV([(h-.012, rr+.004), (h-.004, rr+.006), (h-.003, rr-.002), (h-.016, rr-.012), (h-.035, rr-.016), (h-.06, rr-.020), (-h+.03, rr-.024), (-h+.012, rr-.002), (-h+.008, rr+.005)], 'rim', n=72, s=-1); RV([(h-.0105, rr+.0045), (h-.0032, rr+.0055), (h-.0022, rr-.0015), (h-.0125, rr-.0095)], 'chrome', (.5, .51, .53), 72, -1)
    RV([(h-.10, .066), (h-.060, .066), (h-.048, .056), (h-.044, .040), (h-.052, .034)], 'rim', n=36); RV([(h-.056, .034), (h-.040, .034), (h-.036, .030), (h-.036, 1e-4)], 'rim', n=28)
    for i in range(5): a = i*2*np.pi/5+.3; V, F = revolve([(h-.056, .0085), (h-.046, .0085), (h-.044, .006), (h-.044, 1e-4)], 6); V, F = flip(V, F); solid(M, V+[0, .0505*np.cos(a), .0505*np.sin(a)], F, 'chrome', g, (.35, .35, .37), 20)
    def spoke(a0, sw, wi, wo, x0, xe, dish=.02, tw=0, dp=.030, edge=True, r0=.045, n=8):
        S, E = [], []
        for t in np.linspace(0, 1, n):
            r = r0+(rr-.019-r0)*t; an = a0+sw*t+tw*t*t; x = x0-dish*np.sin(min(1, t*1.1)*np.pi)*.7+(xe-x0)*t**2; w = wi+(wo-wi)*t; d = dp*(1-.4*t); er = np.array([0, np.cos(an), np.sin(an)]); et = np.array([0, -np.sin(an), np.cos(an)]); ex = np.array([1., 0, 0]); c = er*r; S.append([c+et*(u*w)+ex*(x+v*d) for u, v in ((-1, -.3), (-.8, -1), (.8, -1), (1, -.3), (.72, 0), (-.72, 0))]); E.append([c+et*(u*w)+ex*(x+.0006) for u in (-.68, .68)])
        V, F = loft(S); solid(M, V, F, 'rim', g, ang=35)
        if edge: V, F = loft(E, closed_v=False); solid(M, V, fixn(V, F, toward=(9, 0, 0)), 'alu', g, (.62, .63, .65), 40)
    x0, xe = h-.052, h-.012; P = 2*np.pi
    if kind == 0: [spoke(i*P/5+s*.10, s*.13, .016, .011, x0, xe) for i in range(5) for s in (-1, 1)]
    if kind == 1: [spoke(i*P/5, 0, .040, .030, x0, xe, .03, dp=.036) for i in range(5)] # пять широких
    if kind == 2: [spoke(i*P/10, 0, .012, .0075, x0, xe, .028) for i in range(10)]+[spoke(i*P/10+s*.0, s*.30, .006, .0055, x0-.006, xe-.008, .03, edge=False, r0=.12) for i in range(10) for s in (-1, 1)] # сетка
    if kind == 3: [spoke(i*P/7, .28, .020, .012, x0, xe, .026, tw=.18) for i in range(7)] # турбина
    if kind == 4: # грязевой: толстые спицы, болты по ободу
        [spoke(i*P/6, 0, .034, .038, x0-.01, xe-.008, .0, dp=.040, edge=False) for i in range(6)]; RV([(h-.016, rr-.030), (h+.004, rr-.030), (h+.006, rr-.006), (h-.006, rr+.004)], 'alu', (.30, .31, .33), 64, -1)
        for i in range(18): a = i*P/18; V, F = revolve([(h+.002, .0065), (h+.010, .0065), (h+.011, 1e-4)], 6); V, F = flip(V, F); solid(M, V+[0, (rr-.018)*np.cos(a), (rr-.018)*np.sin(a)], F, 'chrome', g, (.4, .4, .42), 20)
    if kind == 5: RV([(h-.05, .05), (h-.030, .12), (h-.022, .19), (h-.014, rr-.018), (h-.022, rr-.018), (h-.034, .19), (h-.046, .10)], 'rim', n=72); [spoke(i*P/12, .05, .010, .012, x0+.014, xe+.003, -.008, r0=.07) for i in range(12)] # аэродиск
    if kind == 6: [spoke(i*P/14, 0, .011, .008, x0, xe, .020, dp=.026) for i in range(14)] # частые
def tyre(M, g, mud=False):
    h, rr, R = W_/2, RR, R_; k = .022 if mud else 0; V, F = revolve([(-h+.030, rr-.004), (-h+.004, rr+.012), (-h, rr+.03), (-h+.002, R-.045), (-h+.016, R-.012-k), (-h+.036, R-.002-k), (0, R-k), (h-.036, R-.002-k), (h-.016, R-.012-k), (h-.002, R-.045), (h, rr+.03), (h-.004, rr+.012), (h-.03, rr-.004)], 72); V, F = flip(V, F); solid(M, V, F, 'tyre', g, (.016, .016, .017), 50)
    if mud: # настоящие грунтозацепы
        n = 22; B8 = np.array([(-1, 0), (1, 0), (1, 1), (-1, 1)])
        for i in range(n):
            for s in (-1, 1):
                a = (i+(.5 if s > 0 else 0))*2*np.pi/n; er, et = np.array([0, np.cos(a), np.sin(a)]), np.array([0, -np.sin(a), np.cos(a)]); ex = np.array([1., 0, 0])
                def blk(x0, x1, w0, w1, r0, r1, sk=0): S = [[er*r0_+et*(w*u+sk*q)+ex*x*s for u, r0_ in ((-1, rb), (1, rb), (.86, rt), (-.86, rt))] for x, w, rb, rt, q in ((x0, w0, r0-.01, r1, 0), (x1, w1, r0-.01, r1 if x1 < h-.03 else r1-.010, 1))]; V, F = loft(S); solid(M, V, F, 'tyre', g, (.018, .018, .019), 30)
                blk(.006, .058, .017, .021, R-k, R, .018); blk(.070, h-.008, .022, .026, R-k, R, .006); blk(h-.012, h+.004, .020, .016, R-.050, R-.012)
def brake(M, g):
    h = W_/2; dx = h-.155; D_ = .196; S = lambda V, F, k, c=(1, 1, 1), a=30: solid(M, V, F, k, g, c, a)
    for a, b in ((dx+.006, dx+.018), (dx-.018, dx-.006)): S(*flip(*revolve([(a, .105), (a, D_-.001), (a+.001, D_), (b-.001, D_), (b, D_-.001), (b, .105)], 56)), 'disc')
    S(*flip(*revolve([(dx-.006, D_-.004), (dx+.006, D_-.004)], 56)), 'soft', (.02, .02, .02)); S(*flip(*revolve([(dx-.01, .118), (dx+.020, .116), (dx+.045, .100), (dx+.052, .085), (h-.09, .066)], 40)), 'metal', (.03, .03, .033))
def caliper(M, g, sg):
    dx = W_/2-.155; an = np.linspace(-.60, .60, 15)+(np.pi if sg < 0 else 0); S = []
    for j, a in enumerate(an): e = 1-.10*abs(j-7)/7-(.18 if j in (0, 14) else 0)+(.03 if j % 4 == 1 else 0); o, i = .186+.040*e, .186-.062*e; er = np.array([0, np.sin(a), np.cos(a)]); hx = .046*e; S.append([er*r+np.array([dx+x, 0, 0]) for x, r in ((hx, i+.012), (hx*1.06, .19), (hx*.9, o-.006), (hx*.6, o), (-hx*.6, o), (-hx*.9, o-.006), (-hx*1.06, .19), (-hx, i+.012), (-hx+.006, i), (-.02, i), (-.02, .2), (.02, .2), (.02, i), (hx-.006, i))])
    solid(M, *loft(S), 'caliper', g, ang=28)
    for a in (an[3], an[7], an[11]): V, F = flip(*revolve([(dx+.040, .0135), (dx+.0525, .0135), (dx+.054, .011), (dx+.054, 1e-4)], 14)); solid(M, V+[0, .168*np.sin(a), .168*np.cos(a)], F, 'caliper', g, ang=25)
def build():
    M = Mesh(); [rim(M, f'rim{i}', i) for i in range(7)]; tyre(M, 'tyreS'); tyre(M, 'tyreM', True); brake(M, 'brake'); caliper(M, 'calF', -1); caliper(M, 'calR', 1); return M
