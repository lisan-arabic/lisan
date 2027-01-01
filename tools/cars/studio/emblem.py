"""python3 emblem.py файл.png ширина проб : металлический знак «П» с вершиной внутри"""
import sys, bpy, math, numpy as np
from mathutils import Vector
out, W, SM = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(n, c, m, r, e=0, an=0):
    a = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r; b.inputs['Anisotropic'].default_value = an
    if an: N = a.node_tree.nodes; L = a.node_tree.links; t = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 260, 1); n_ = N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value = 3; r_ = N.new('ShaderNodeMapRange'); r_.inputs[3].default_value, r_.inputs[4].default_value = r-.07, r+.10; L.new(t.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n_.inputs['Vector']); L.new(n_.outputs[0], r_.inputs[0]); L.new(r_.outputs[0], b.inputs['Roughness'])
    if e: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e
    return a
def shape(pts, d, m, bv=.03, z=0):
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = d; cu.bevel_depth = bv; cu.bevel_resolution = 0; sp = cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u = True
    for p, q in zip(sp.points, pts): p.co = (q[0], q[1], 0, 1)
    o = bpy.data.objects.new('s', cu); o.location.z = z; sc.collection.objects.link(o); cu.materials.append(m); return o
steel = mat('steel', (.66, .68, .71), 1, .24, an=.5); dark = mat('dark', (.010, .0105, .012), .2, .55); red = mat('red', (.75, .012, .02), .1, .3, .5)
# буква П: скошенные плечи, внутри вырез в форме вершины
K = .14; P = [(-.92, -1.08), (-.92, .84), (-.72, 1.04), (.92, 1.04), (.92, -1.08), (.56, -1.08), (.56, .02), (.34, .26), (.22, .17), (-.10, .70), (-.56, .10), (-.56, -1.08)]
sh = lambda p: (p[0]+p[1]*K, p[1]); shape([sh(p) for p in P], .15, steel)
shape([sh(p) for p in [(-.56, -1.08), (-.56, -1.0), (.56, -1.0), (.56, -1.08)]], .05, red, .008)
bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.location.z = -.17; bpy.context.object.data.materials.append(dark)
def em(loc, sx, sy, s, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, s, col; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
em((-2.2, 3.4, 3.2), 3.5, .7, 210, (.88, .94, 1)); em((3.6, -.6, 2.4), .5, 3, 90, (.7, .82, 1)); em((-3.8, -1.6, 1.8), .4, 3, 50, (1, .9, .82))
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.018, .021, .026, 1); sc.world = w
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, -.9, 7.2); cam.rotation_euler = (Vector((0.02, -.02, 0))-cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(25)
sc.render.engine = 'CYCLES'; sc.cycles.samples = SM; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = W; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .5; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
