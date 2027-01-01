"""python3 -I shot.py модель.pkl папка вид[,вид] [ширина] [проб] : рендер Cycles в студии"""
import sys, pickle, bpy, numpy as np, math
from mathutils import Vector
src, out, views = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 960; SM = int(sys.argv[5]) if len(sys.argv) > 5 else 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
K = dict(paint=((.30, .008, .01), .35, .3, 1), paint2=((.012, .012, .014), .3, .35, 1), soft=(None, 0, .6, 0), metal=(None, .9, .35, 0), chrome=(None, 1, .06, 0), accent=((.016, .016, .018), 0, .75, 0), hoodp=((.30, .008, .01), .35, .3, 1), roof=((.012, .012, .014), .3, .35, 1), piano=((.006, .006, .007), .1, .08, 1), glass=((.01, .014, .016), .1, .02, 0), rim=((.03, .03, .033), .8, .28, .8), disc=((.3, .3, .31), 1, .3, 0), tyre=(None, 0, .9, 0), caliper=((.5, .01, .01), .2, .3, 1), head=((.8, .9, 1), 0, .1, 0), stop=((1, .02, .01), 0, .2, 0), turn=((1, .4, .05), 0, .2, 0), lens=((.9, .95, 1), 0, .02, 0), alc=(None,0,.95,0),btn=(None,0,.4,0),btnred=(None,0,.4,0),thread=(None,0,.7,0),belt=(None,0,.8,0),ambient=(None,0,.4,0), optic=((.5,.62,.75),.6,.03,0), mesh=((.01, .01, .01), .4, .4, 0), alu=(None, 1, .3, 0), leather=(None, 0, .48, 0), screen=((.1, .3, .6), 0, .1, 0), plate=((.8, .8, .8), 0, .4, 0), dash=((.05, .1, .2), 0, .2, 0))
mats = {}
def mat(k):
    if k in mats: return mats[k]
    c, m, r, cc = K.get(k, ((.5, 0, .5), 0, .5, 0)); a = bpy.data.materials.new(k); a.use_nodes = True; n = a.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = cc; b.inputs['Coat Roughness'].default_value = .03
    if c: b.inputs['Base Color'].default_value = (*c, 1)
    else: v = n.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; n.links.new(v.outputs[0], b.inputs['Base Color'])
    if k in ('glass', 'lens'): b.inputs['Alpha'].default_value = .5 if k == 'glass' else .12
    if k in ('head', 'stop', 'turn', 'screen', 'dash'): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = {'head': 6, 'stop': 3}.get(k, .8)
    if k == 'ambient': n.links.new(v.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2
    mats[k] = a; return a
for i, p in enumerate(pickle.load(open(src, 'rb'))):
    me = bpy.data.meshes.new(str(i)); P = p['P']; me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], p['T'].tolist()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    n = p['N']; me.normals_split_custom_set_from_vertices(np.c_[n[:, 0], -n[:, 2], n[:, 1]].tolist()); c = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[p['c'], np.ones(len(P))].ravel())
    me.materials.append(mat(p['k'])); o = bpy.data.objects.new(str(i), me); sc.collection.objects.link(o)
def em(loc, rot, sx, sy, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, s, col; o = bpy.data.objects.new('a', l); o.location, o.rotation_euler = loc, rot; sc.collection.objects.link(o)
for x in (-3, -1, 1, 3): em((x, 0, 4.2), (0, 0, 0), .28, 9, 260)
em((-6, 0, 1.8), (0, -math.pi/2, 0), 1.6, 9, 160); em((6, 0, 1.8), (0, math.pi/2, 0), 1.6, 9, 160); em((0, -7, 2.4), (math.pi/2, 0, 0), 7, 1, 160); em((0, 7, 2.4), (-math.pi/2, 0, 0), 7, 1, 160)
bpy.ops.mesh.primitive_plane_add(size=60); f = bpy.context.object; a = bpy.data.materials.new('f'); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.07, .075, .08, 1); b.inputs['Roughness'].default_value = .3; f.data.materials.append(a)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .115, .13, 1); sc.world = w
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .02
V = dict(f34=((3.6, 1.15, 5.0), (0, .5, .25), 26), f34r=((-3.6, 1.15, 5.0), (0, .5, .25), 26), front=((0, .8, 7), (0, .55, 0), 20), side=((8, .75, 0), (0, .55, 0), 33), r34=((3.5, 1.35, -5.0), (0, .55, -.2), 27), rear=((0, .95, -7), (0, .6, 0), 20), top=((.01, 9, 0), (0, 0, 0), 32), low=((2.4, .35, 4.3), (.2, .5, .6), 28), head=((1.5, .95, 3.3), (.68, .55, 1.8), 20), wheel=((2.9, .5, 1.9), (.9, .36, 1.35), 20), tail=((1.6, 1.1, -3.9), (.4, .6, -2.1), 28), intake=((2.6, .8, .4), (.9, .55, -.65), 22), cab=((.36, .95, -.16), (.20, .66, .6), 66), cabw=((-.30, .97, -.20), (.30, .55, .45), 70), seats=((.05, 1.0, .75), (.05, .45, -.35), 62), door=((2.4, 1.3, .9), (.2, .6, .1), 34), hoodv=((1.9, 2.0, 3.6), (0, .7, 1.5), 30), eng=((1.2, 2.2, -3.3), (0, .8, -1.1), 24), front2=((.9, .55, 4.2), (.35, .38, 2.1), 24))
sc.render.engine = 'CYCLES'; sc.cycles.samples = SM; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x = W; sc.render.resolution_y = W*9//16; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .3
for q in ((.0,.95,.1),):
    l = bpy.data.lights.new('i', 'AREA'); l.size=.5; l.energy = 9 if any(x.startswith('cab') for x in views.split(',')) else 0; o = bpy.data.objects.new('i', l); o.location = (q[0], -q[2], q[1]); sc.collection.objects.link(o)
for v in views.split(','):
    p, t, fv = V[v]; c = lambda q: Vector((q[0], -q[2], q[1])); cam.location = c(p); cam.rotation_euler = (c(t)-c(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(fv*1.35); sc.render.filepath = f'{out}/{v}.png'; bpy.ops.render.render(write_still=True)
