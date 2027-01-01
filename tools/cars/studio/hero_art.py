"""python3 hero_art.py модель.pkl файл.png ширина проб [r,g,b] : вечерний кадр для иконки и обложек: машина, мокрый асфальт, хребет"""
import sys, pickle, bpy, numpy as np, math
from mathutils import Vector
src, out = sys.argv[1:3]; W = int(sys.argv[3]); SM = int(sys.argv[4]); CAR = tuple(float(x) for x in sys.argv[5].split(',')) if len(sys.argv) > 5 else (.035, .04, .047)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
K = dict(paint=((.30, .008, .01), .35, .3, 1), paint2=((.012, .012, .014), .3, .35, 1), soft=(None, 0, .6, 0), metal=(None, .9, .35, 0), chrome=(None, 1, .06, 0), accent=((.016, .016, .018), 0, .75, 0), hoodp=((.30, .008, .01), .35, .3, 1), roof=((.012, .012, .014), .3, .35, 1), piano=((.006, .006, .007), .1, .08, 1), glass=((.01, .014, .016), .1, .02, 0), rim=((.03, .03, .033), .8, .28, .8), disc=((.3, .3, .31), 1, .3, 0), tyre=(None, 0, .9, 0), caliper=((.5, .01, .01), .2, .3, 1), head=((.8, .9, 1), 0, .1, 0), stop=((1, .02, .01), 0, .2, 0), turn=((1, .4, .05), 0, .2, 0), lens=((.9, .95, 1), 0, .02, 0), alc=(None,0,.95,0),btn=(None,0,.4,0),btnred=(None,0,.4,0),thread=(None,0,.7,0),belt=(None,0,.8,0),ambient=(None,0,.4,0), optic=((.5,.62,.75),.6,.03,0), mesh=((.01, .01, .01), .4, .4, 0), alu=(None, 1, .3, 0), leather=(None, 0, .48, 0), screen=((.1, .3, .6), 0, .1, 0), plate=((.8, .8, .8), 0, .4, 0), dash=((.05, .1, .2), 0, .2, 0))
mats = {}
for k_ in ('paint', 'hoodp'): K[k_] = (CAR, .6, .26, 1)
def mat(k):
    if k in mats: return mats[k]
    c, m, r, cc = K.get(k, ((.5, 0, .5), 0, .5, 0)); a = bpy.data.materials.new(k); a.use_nodes = True; n = a.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = cc; b.inputs['Coat Roughness'].default_value = .03
    if c: b.inputs['Base Color'].default_value = (*c, 1)
    else: v = n.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; n.links.new(v.outputs[0], b.inputs['Base Color'])
    if k in ('glass', 'lens'): b.inputs['Alpha'].default_value = .5 if k == 'glass' else .12
    if k in ('head', 'stop', 'turn', 'screen', 'dash'): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = {'head': 22, 'stop': 3}.get(k, .8)
    if k == 'ambient': n.links.new(v.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2
    mats[k] = a; return a
for i, p in enumerate(pickle.load(open(src, 'rb'))):
    me = bpy.data.meshes.new(str(i)); P = p['P']; me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], p['T'].tolist()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    n = p['N']; me.normals_split_custom_set_from_vertices(np.c_[n[:, 0], -n[:, 2], n[:, 1]].tolist()); c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[p['c'], np.ones(len(P))].ravel())
    me.materials.append(mat(p['k'])); o = bpy.data.objects.new(str(i), me); sc.collection.objects.link(o)

def nz(x, y, seed): # градиентный шум
    rs = np.random.RandomState(seed); g = rs.rand(256, 256)*2*np.pi; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); xf, yf = x-xi, y-yi; f = lambda t: t**3*(t*(t*6-15)+10)
    d = lambda i, j: np.cos(g[(xi+i) % 256, (yi+j) % 256])*(xf-i)+np.sin(g[(xi+i) % 256, (yi+j) % 256])*(yf-j); u, v = f(xf), f(yf); return (d(0, 0)*(1-u)+d(1, 0)*u)*(1-v)+(d(0, 1)*(1-u)+d(1, 1)*u)*v
def ridge(x, y): # гребни с накоплением: острые хребты, сглаженные долины
    s = 0; a = .5; w = np.ones_like(x)
    for i in range(9): q = (1-abs(nz(x, y, 11+i)*1.7))**2*w; w = np.clip(q*1.7, 0, 1); s = s+q*a; a *= .46; x, y = x*1.62-y*1.2+4.1, x*1.2+y*1.62+1.3
    return s
def range_(d0, d1, h, sc_, n, seed, haze):
    a = np.linspace(-.9, .9, n*2); r = np.linspace(d0, d1, n); A, R = np.meshgrid(a, r, indexing='ij'); ang = CA+A; X, Z = np.sin(ang)*R, np.cos(ang)*R; e = np.clip((R-d0)/(d1-d0), 0, 1); H = ridge(X/sc_+seed, Z/sc_)*h*np.sin(np.clip(e*1.5, 0, 1)*np.pi/2)**1.2*(.55+.9*(nz(X/sc_/2.4+seed, Z/sc_/2.4, 5)+.5))-h*.10
    dr, da = r[1]-r[0], R*(a[1]-a[0])
    for _ in range(45): # осыпание: крутизна не больше ~50 градусов
        for ax, dd in ((0, da), (1, dr)):
            df = np.diff(H, axis=ax); lim = 1.15*(dd[1:] if ax == 0 else dd); ex = (np.sign(df)*np.maximum(abs(df)-lim, 0))*.25; z0 = np.zeros_like(H); z0[tuple(slice(None, -1) if k == ax else slice(None) for k in (0, 1))] += ex; z0[tuple(slice(1, None) if k == ax else slice(None) for k in (0, 1))] -= ex; H = H+z0
    H = H+h*(.085*(ridge(X/sc_*3.1+2, Z/sc_*3.1)-.55)+.030*(ridge(X/sc_*11, Z/sc_*11+5)-.55))*np.clip(e*6, 0, 1) # скальные рёбра поверх осыпей
    V = np.c_[X.ravel(), -Z.ravel(), H.ravel()]; k = np.arange(2*n*n).reshape(2*n, n); F = np.c_[k[:-1, :-1].ravel(), k[1:, :-1].ravel(), k[1:, 1:].ravel(), k[:-1, 1:].ravel()]; me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); o = bpy.data.objects.new('m', me); sc.collection.objects.link(o)
    gx, gr = np.gradient(H, axis=0), np.gradient(H, axis=1); sl = np.hypot(gx/(R*(a[1]-a[0])), gr/(r[1]-r[0])); rock = np.array([.045, .047, .055]); snow = np.array([.62, .68, .80]); t = np.clip((H/h-.14+.34*nz(X/sc_*6, Z/sc_*6, 3))*5, 0, 1)*np.clip((1.5-sl)*2.4, 0, 1); C = rock*(.6+.8*(nz(X/sc_*9, Z/sc_*9, 8)[..., None]+.5))*(1-t[..., None])+snow*t[..., None]; hz = np.array(haze[1]); C = C*(1-haze[0])+hz*haze[0]
    c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C.reshape(-1, 3), np.ones(C.size//3)].ravel()); m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; m.node_tree.links.new(v.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; m.node_tree.links.new(v.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = haze[0]*.55; me.materials.append(m)
P0, T0, FV = (3.3, .72, 6.3), (.10, .86, .75), 33.5; CA = math.atan2(T0[0]-P0[0], T0[2]-P0[2])
range_(30, 120, 27, 46, 460, 3.2, (.16, (.07, .10, .17))); range_(130, 420, 104, 120, 460, 9.1, (.42, (.13, .18, .28)))
# мокрый асфальт: лужи там, где шероховатость падает
bpy.ops.mesh.primitive_plane_add(size=70); f = bpy.context.object; a = bpy.data.materials.new('f'); a.use_nodes = True; N = a.node_tree.nodes; Lk = a.node_tree.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (.018, .019, .022, 1); tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .55; n1.inputs['Detail'].default_value = 6; r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .42, .60, .045, .42; Lk.new(tc.outputs['Object'], n1.inputs['Vector']); Lk.new(n1.outputs[0], r.inputs[0]); Lk.new(r.outputs[0], b.inputs['Roughness']); n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 160; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .004; Lk.new(tc.outputs['Object'], n2.inputs['Vector']); Lk.new(n2.outputs[0], bp.inputs['Height']); Lk.new(bp.outputs[0], b.inputs['Normal']); f.data.materials.append(a)
w = bpy.data.worlds.new('w'); w.use_nodes = True; N = w.node_tree.nodes; Lk = w.node_tree.links; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); cr = N.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements; E[0].position, E[0].color = .0, (.05, .07, .11, 1); E[1].position, E[1].color = 1, (.006, .011, .028, 1)
for p_, c_ in ((.03, (.40, .30, .26, 1)), (.10, (.17, .22, .33, 1)), (.30, (.035, .06, .12, 1))): e = cr.color_ramp.elements.new(p_); e.color = c_
Lk.new(tc.outputs['Generated'], sp.inputs[0]); Lk.new(sp.outputs[2], cr.inputs[0]); Lk.new(cr.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = 1.15; sc.world = w
def em(loc, tgt, sx, sy, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, s, col; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); o.visible_camera = False; o.visible_glossy = True
em((0, .2, 4.6), (0, 0, 0), 1.5, 7, 260, (.80, .88, 1)); em((7, -2, 2.0), (0, -.5, .6), 1.1, 6, 190, (.72, .84, 1)); em((-5, 5, 2.4), (0, 0, .7), 5, .5, 420, (1, .78, .60)); em((-1, -9, 1.9), (0, -1.5, .5), 5, .6, 90, (.75, .86, 1))
l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.2; l.color = (1, .74, .56); l.angle = .02; o = bpy.data.objects.new('s', l); o.rotation_euler = (math.radians(76), 0, math.radians(-120)); sc.collection.objects.link(o)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; c = lambda q: Vector((q[0], -q[2], q[1])); cam.location = c(P0); cam.rotation_euler = (c(T0)-c(P0)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(FV); cam.data.clip_end = 900
sc.render.engine = 'CYCLES'; sc.cycles.samples = SM; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x = sc.render.resolution_y = W; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .6; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
# свечение фар
from PIL import Image, ImageFilter
im = Image.open(out).convert('RGB'); A = np.asarray(im).astype(float)/255; br = np.clip((A.min(2)-.86)/.14, 0, 1)[..., None]*A; gl = sum(np.asarray(Image.fromarray((br*255).astype('uint8')).filter(ImageFilter.GaussianBlur(W*k))).astype(float)/255*q for k, q in ((.008, .7), (.03, .9), (.08, .8))); A = 1-(1-A)*(1-np.clip(gl*np.array([.80, .92, 1]), 0, .95)); Image.fromarray((np.clip(A, 0, 1)*255).astype('uint8')).save(out)
