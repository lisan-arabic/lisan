"""python3 render.py модель.pkl папка вид[,вид] [ширина]  поза покоя или поза из json ({кость: [x,y,z,w, px,py,pz]})"""
import sys, pickle, json, bpy, math, numpy as np
from mathutils import Vector
src, out, views = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 700; pose = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else None
D = pickle.load(open(src, 'rb')); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
C = dict(suit=(.045, .048, .055), glove=(.018, .018, .02), boot=(.02, .02, .022), hel=(.55, .56, .58), vis=(.004, .005, .007), soft=(.01, .01, .01), carbon=(.02, .02, .022), belt=(.35, .012, .012), metal=(.5, .5, .52))
def rot(q, v): u = q[:3]; return v+2*np.cross(u, np.cross(u, v)+q[3]*v)
for i, p in enumerate(D['parts']):
    P, N = p['P'], p['N']
    if pose:
        Q, M = np.zeros_like(P), np.zeros_like(N)
        for k in range(4):
            for b in np.unique(p['I'][:, k]):
                m = p['I'][:, k] == b; a = np.array(pose[D['bones'][b]['name']]); h = np.array(D['bones'][b]['head']); w = p['W'][m, k][:, None]; Q[m] += w*(rot(a[:4], P[m]-h)+a[4:]); M[m] += w*rot(a[:4], N[m])
        P, N = Q, M/np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-9)
    me = bpy.data.meshes.new(str(i)); me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], p['T'].tolist()); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.normals_split_custom_set_from_vertices(np.c_[N[:, 0], -N[:, 2], N[:, 1]].tolist())
    c = np.array(C[p['k']]); k = np.repeat(c[None], len(P), 0)*p['C'][:, :1]
    if p['k'] in ('suit', 'glove'): g = np.clip((p['C'][:, 1:2]-.5)*12+.5, 0, 1); k = k*(1-g)+np.array([.75, .33, .03] if p['k'] == 'suit' else [.10, .10, .11])*g; b = np.clip((p['C'][:, 2:]-.45)*6, 0, 1)*.8; k = k*(1-b)+np.array([.35, .35, .35])*b
    if p['k'] == 'boot': g = p['C'][:, 1:2]; k = k*(1-g)+np.array([.5, .5, .5])*g
    a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[k, np.ones(len(k))].ravel()); m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; nt.links.new(v.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = dict(hel=.25, vis=.05, metal=.25, carbon=.3).get(p['k'], .75); b.inputs['Metallic'].default_value = 1 if p['k'] == 'metal' else 0; me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new(str(i), me))
if pose and pose.get('_extra'): # обод и пр.
    for P, F in pose['_extra']: me = bpy.data.meshes.new('e'); P = np.array(P); me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], F); m = bpy.data.materials.new('e'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .02, .02, 1); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('e', me))
def em(loc, tgt, s, e):
    l = bpy.data.lights.new('a', 'AREA'); l.size, l.energy = s, e; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
em((2.5, -3, 3), (0, 0, 1), 2, 180); em((-3, -1.5, 2), (0, 0, 1), 2, 90); em((0, 3, 2.5), (0, 0, 1), 2, 150)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .17, .19, 1); sc.world = w; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = .01
B = {b['name']: np.array(b['head']) for b in D['bones']}; h = B['wrist.L']; V = dict(front=((1.1, 1.3, 3.6), (0, .92, 0), 32), back=((-1.3, 1.4, -3.6), (0, .92, 0), 32), side=((3.9, 1.1, 0), (0, .92, 0), 32), hand=(h+[.22, .22, .28], h+[0, -.03, .06], 32), palm=(h+[-.30, .05, .22], h+[0, -.03, .06], 32), head=((.45, 1.75, .95), (0, 1.60, 0), 32), boot=((.9, .45, .8), (.2, .08, .05), 30), sit=((1.6, 1.0, .9), (.36, .55, .1), 50), sside=((2.6, .7, .15), (.36, .55, .15), 34), grip=((.10, .95, -.18), (.36, .62, .30), 46), gripL=((.62, .80, .10), (.52, .64, .28), 34), fp=((.36, .94, -.20), (.30, .66, .6), 66))
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x = W; sc.render.resolution_y = W; sc.view_settings.exposure = .4
for v in views.split(','):
    p, t, f = V[v]; q = lambda a: Vector((a[0], -a[2], a[1])); cam.location = q(p); cam.rotation_euler = (q(t)-q(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(f); sc.render.filepath = f'{out}/{v}.png'; bpy.ops.render.render(write_still=True)
