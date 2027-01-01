"""Деревья: ствол, мутовки ветвей, хвоя и листья настоящей геометрией -> спрайты 2048x1024 (8 штук по 512x512) assets/n-trees.webp"""
import bpy, math, numpy as np
from mathutils import Vector
from PIL import Image
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def mat(n, ca, cb, tr=0, r=.8):
    m = bpy.data.materials.new(n); m.use_nodes = True; T = m.node_tree; B = T.nodes['Principled BSDF']; B.inputs['Roughness'].default_value = r; B.inputs['Specular IOR Level'].default_value = .2; v = T.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; mx = T.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*ca, 1); mx.inputs[7].default_value = (*cb, 1); T.links.new(v.outputs[0], mx.inputs[0]); T.links.new(mx.outputs[2], B.inputs['Base Color'])
    if tr: t = T.nodes.new('ShaderNodeBsdfTranslucent'); T.links.new(mx.outputs[2], t.inputs[0]); s = T.nodes.new('ShaderNodeMixShader'); s.inputs[0].default_value = tr; T.links.new(B.outputs[0], s.inputs[1]); T.links.new(t.outputs[0], s.inputs[2]); T.links.new(s.outputs[0], T.nodes['Material Output'].inputs[0])
    return m
def put(V, F, c, m): me = bpy.data.meshes.new('q'); me.from_pydata(V.tolist(), [], F.tolist()); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.repeat(c[:, None], 3, 1), np.ones(len(c))].ravel()); me.materials.append(m); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o)
U = lambda v: v/(np.linalg.norm(v, axis=-1, keepdims=True)+1e-9)
def leaves(P, D, L, W, rng, m): # плоские хвоинки или листья: точка, направление, длина, ширина
    s = U(np.cross(D, U(rng.normal(size=D.shape)))); V = np.stack([P-s*W[:, None]*.35, P+D*L[:, None]*.5-s*W[:, None], P+D*L[:, None], P+D*L[:, None]*.5+s*W[:, None], P+s*W[:, None]*.35], 1).reshape(-1, 3); k = np.arange(len(P))[:, None]*5; put(V, k+np.arange(5), np.repeat(np.clip(rng.normal(.5, .24, len(P)), 0, 1), 5), m)
def tubes(segs, m, n=6): # отрезки a,b,ra,rb
    a, b, ra, rb = [np.array(x) for x in zip(*segs)]; d = U(b-a); u = U(np.cross(d, np.where(abs(d[:, 2:]) < .9, [[0, 0, 1.]], [[1., 0, 0]]))); w = np.cross(d, u); t = np.arange(n)*2*np.pi/n; ring = lambda p, r: p[:, None]+r[:, None, None]*(u[:, None]*np.cos(t)[None, :, None]+w[:, None]*np.sin(t)[None, :, None]); V = np.concatenate([ring(a, ra), ring(b, rb)], 1).reshape(-1, 3); k = np.arange(len(a))[:, None, None]*2*n; i = np.arange(n); F = (k+np.stack([i, (i+1) % n, (i+1) % n+n, i+n], 1)[None]).reshape(-1, 4); put(V, F, np.repeat(np.random.RandomState(1).rand(len(a)), 2*n), m)
def conifer(seed, H, R, droop, dens, crown=.06, gap=0., pw=.8, needle=.11, bare=0):
    g = np.random.RandomState(seed); bark = mat('b', (.050, .036, .026), (.135, .095, .065)); leaf = mat('l', (.010, .030, .014), (.055, .105, .034), .25); S = []; P, D = [], []; z = np.linspace(0, H, 24); cx = np.cumsum(g.normal(0, .012, (24, 2)), 0)*H/10; tr = np.c_[cx, z]; rad = lambda q: .022*H*(1-q/H)**.9+.012
    for a, b in zip(tr, tr[1:]): S.append((a, b, rad(a[2]), rad(b[2])))
    n = int(H*dens)
    for i in range(n):
        q = crown+(1-crown)*(i/n); 
        if g.rand() < gap: continue
        zz = q*H; L = R*(1-q)**pw*(.62+.5*g.rand())+.10; a = i*2.4+g.rand()*.9; up = .42*(q-.35)-droop; o = np.array([np.interp(zz, z, tr[:, 0]), np.interp(zz, z, tr[:, 1]), zz]); dr = np.array([math.cos(a), math.sin(a), up]); pts = [o+dr*L*t+np.array([0, 0, -droop*L*.5*t*t+.10*L*t**4]) for t in np.linspace(0, 1, 7)]
        for j, (p, r) in enumerate(zip(pts, pts[1:])): S.append((p, r, .018*L*(1-j/6)+.004, .018*L*(1-(j+1)/6)+.003))
        if bare: 
            if g.rand() > .12: continue
        side = np.array([-dr[1], dr[0], 0])
        for t in np.linspace(.12, 1, max(5, int(L*11))):
            j = min(5, int(t*6)); c = np.array(pts[j])+(np.array(pts[j+1])-pts[j])*(t*6-j)
            for s in (-1, 1):
                tl = (.42*L*(1-t)**.7*(.35+.8*min(1, t*3))+.07)*(.7+.5*g.rand()); td = U(side*s*.8+dr*.62+np.array([0, 0, -.28-.4*droop])); m = max(4, int(tl*34)); k = np.linspace(0, 1, m); b = c+td*tl*k[:, None]; S.append((c, c+td*tl, .005, .002))
                for _ in range(3): P.append(b+g.normal(0, .008, b.shape)); D.append(U(td+g.normal(0, .75, b.shape)))
    P, D = np.vstack(P), np.vstack(D); leaves(P, D, needle*(.7+.6*g.rand(len(P))), np.full(len(P), .0105*(needle/.11)), g, leaf); tubes(S, bark); return H
def broad(seed, H, R, birch=True, dense=1.):
    g = np.random.RandomState(seed); bark = mat('b', (.045, .04, .036), (.52, .50, .46)) if birch else mat('b', (.05, .04, .03), (.13, .10, .08)); leaf = mat('l', (.030, .066, .012), (.14, .20, .035), .4) if birch else mat('l', (.018, .045, .010), (.085, .135, .028), .35); S, P, D = [], [], []
    def grow(p, d, L, r, lv):
        q = p
        for k in range(4): d = U(d+g.normal(0, .13, 3)+np.array([0, 0, .05 if lv < 2 else -.05])); e = q+d*L/4; S.append((q, e, r*(1-k*.16), r*(1-(k+1)*.16))); q = e; (lv < 4) and (k > 0 or lv > 0) and [grow(q, U(d*(.75 if lv else .5)+U(g.normal(0, 1, 3)*[1, 1, .45])*.9), L*(.50+.2*g.rand()), r*.5, lv+1) for _ in range(2 if lv < 3 else 1)]
        if lv >= 3: n = int(26*dense); P.append(q+g.normal(0, .17, (n, 3))); D.append(U(g.normal(0, 1, (n, 3))-[0, 0, .6]))
    grow(np.zeros(3), np.array([0, 0, 1.]), H*.62, .017*H, 0); P, D = np.vstack(P), np.vstack(D); leaves(P, D, .085*(.7+.6*g.rand(len(P))), .030*(.8+.5*g.rand(len(P))), g, leaf); tubes(S, bark); return max(H*.5, float(P[:, 2].max()))
def bush(seed):
    g = np.random.RandomState(seed); bark = mat('b', (.05, .04, .03), (.12, .09, .07)); leaf = mat('l', (.020, .050, .012), (.10, .15, .035), .35); S, P, D = [], [], []
    for i in range(46): a = g.rand()*6.3; d = U(np.array([math.cos(a)*.9, math.sin(a)*.9, .5+g.rand()])); L = .6+.7*g.rand(); S.append((np.zeros(3), d*L, .012, .004)); n = 190; t = g.rand(n)**.5; P.append(d*L*t[:, None]+g.normal(0, .12, (n, 3))*[1, 1, .8]); D.append(U(g.normal(0, 1, (n, 3))+[0, 0, .4]))
    P, D = np.vstack(P), np.vstack(D); leaves(P, D, .07+.05*g.rand(len(P)), np.full(len(P), .024), g, leaf); tubes(S, bark); return 2.7
import sys
ONLY = None
K = [lambda: conifer(3, 15, 2.5, .32, 9), lambda: conifer(8, 13, 3.1, .40, 8, gap=.08), lambda: conifer(21, 11, 2.0, .22, 10, pw=.65), lambda: conifer(5, 15, 3.4, .02, 5.5, crown=.46, gap=.1, pw=.42, needle=.19), lambda: broad(4, 11, 3), lambda: broad(12, 9, 3, False, 1.5), lambda: conifer(9, 12, 1.9, .30, 6, gap=.35, bare=1), lambda: bush(2)]
AT = Image.new('RGBA', (2048, 1024)); Hs = []
for i, f in enumerate(K):
    sc = scene(); H = f(); l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.6; l.angle = .5; l.color = (1, .96, .90); q = bpy.data.objects.new('s', l); q.rotation_euler = (math.radians(38), 0, math.radians(-25)); sc.collection.objects.link(q); w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .90, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .95; sc.world = w
    S = H*1.03; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = S; q = bpy.data.objects.new('c', c); q.location = (0, -60, S/2-.02*H); q.rotation_euler = (math.pi/2, 0, 0); sc.collection.objects.link(q); sc.camera = q; c.clip_end = 200; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 1024; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = '/tmp/tree.png'; bpy.ops.render.render(write_still=True)
    im = Image.open('/tmp/tree.png').convert('RGBA'); A = np.asarray(im).astype(float)/255; p = A.copy(); p[..., :3] *= p[..., 3:]; p = p.reshape(512, 2, 512, 2, 4).mean((1, 3)); al = p[..., 3]; rgb = p[..., :3]/np.maximum(al, 1e-3)[..., None]
    from scipy.ndimage import distance_transform_edt as E; idx = E(al < .2, return_distances=False, return_indices=True); rgb = rgb[idx[0], idx[1]] # цвет тянется за край, чтобы не было светлой каймы
    AT.paste(Image.fromarray((np.dstack([rgb, np.clip(al*1.35, 0, 1)])*255).clip(0, 255).astype('uint8')), (i % 4*512, i//4*512)); Hs.append(round(H, 1))
import io
AT.save('../../assets/n-trees.webp', quality=80, alpha_quality=80, method=6, exact=True); print(Hs); b = Image.new('RGBA', AT.size, (150, 170, 190, 255)); b.alpha_composite(AT); b.convert('RGB').resize((1400, 700)).save('/tmp/trees.jpg')
