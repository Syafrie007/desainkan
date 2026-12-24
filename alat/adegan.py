# Dipakai matang.py dan foto.py: memuat rumah hasil ekspor.cjs dan menata cahaya yang sama dengan viewer.
import bpy, json, math
from mathutils import Vector, Matrix
ARAH = Vector((-0.52, 0.72, 0.66)).normalized(); FF = 3.2
def b(x, y, z): return Vector((x, -z, y))  # meter viewer -> Blender
def muat(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
    return sc, [o for o in bpy.data.objects if o.type == 'MESH']
def nama(m): return m.name.split('.')[0].replace('B:', '')
def langit(sc, kuat=1.0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; bg = n['Background']; t = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); m = n.new('ShaderNodeMapRange')
    m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; l.new(t.outputs['Generated'], s.inputs[0]); l.new(s.outputs[2], m.inputs[0]); l.new(m.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    e[0].position = .49; e[0].color = (.42, .4, .36, 1); e[1].position = 1; e[1].color = (.63, .75, .94, 1); q = e.new(.505); q.color = (1.05, 1.07, 1.1, 1); l.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = kuat; return bg
def matahari(sc, kuat=2.9, sudut=.03):
    d = bpy.data.lights.new('matahari', 'SUN'); d.energy = kuat; d.angle = sudut; d.color = (1, .815, .584); o = bpy.data.objects.new('matahari', d); o.rotation_euler = b(*ARAH).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
def lampu(sc, rumah, kuat=2.4, warna=(1, .84, .66)):
    hasil = []
    for i, L in enumerate(rumah['lantai']):
        for r in L['ruang']:
            luar = r['jenis'] in ('luar', 'garasi'); a = max(1, round(r['w'] / 2.4)); c = max(1, round(r['d'] / 2.4)); W = r['w'] * r['d'] * kuat * (.35 if luar else 1.5 if r['jenis'] == 'mandi' else 1) / (a * c)
            for p in range(a):
                for q in range(c):
                    x, z = r['x'] + r['w'] * (p + .5) / a, r['z'] + r['d'] * (q + .5) / c
                    if i == 0 and x < 1 and z < 5: x = 1.4
                    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'DISK'; d.size = .5; d.energy = W; d.color = warna; o = bpy.data.objects.new('lampu', d); o.location = b(x, i * FF + 2.95, z); o.visible_camera = False; o.visible_glossy = False; sc.collection.objects.link(o); hasil.append(o)
    return hasil
def bahan():
    """Kaca meneruskan cahaya, gorden tembus cahaya, lampu menyala."""
    for m in bpy.data.materials:
        n = nama(m); 
        if not m.node_tree: continue
        N, l = m.node_tree.nodes, m.node_tree.links; out = next((q for q in N if q.type == 'OUTPUT_MATERIAL'), None); bs = next((q for q in N if q.type == 'BSDF_PRINCIPLED'), None)
        if not out or not bs: continue
        if n == 'kaca':
            t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.9, .95, .95, 1); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .01; f = N.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.35; x = N.new('ShaderNodeMixShader'); l.new(f.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(g.outputs[0], x.inputs[2]); l.new(x.outputs[0], out.inputs[0])
        elif n == 'tirai':
            t = N.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (.9, .87, .8, 1); p = N.new('ShaderNodeBsdfTransparent'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.85, .82, .76, 1); a = N.new('ShaderNodeMixShader'); c = N.new('ShaderNodeMixShader'); a.inputs[0].default_value = .5; c.inputs[0].default_value = .22; l.new(d.outputs[0], a.inputs[1]); l.new(t.outputs[0], a.inputs[2]); l.new(a.outputs[0], c.inputs[1]); l.new(p.outputs[0], c.inputs[2]); l.new(c.outputs[0], out.inputs[0])
        elif n in ('lampu', 'tudung'):
            bs.inputs['Emission Color'].default_value = (1, .82, .58, 1); bs.inputs['Emission Strength'].default_value = 6 if n == 'lampu' else 1.6
        elif n == 'daun':
            a = N.new('ShaderNodeVertexColor'); g = N.new('ShaderNodeHueSaturation'); l.new(a.outputs[0], bs.inputs['Base Color']); t = N.new('ShaderNodeBsdfTranslucent'); l.new(a.outputs[0], t.inputs[0]); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .3; l.new(bs.outputs[0], x.inputs[1]); l.new(t.outputs[0], x.inputs[2]); l.new(x.outputs[0], out.inputs[0])

def latar(sc, obs, kanan=False):
    """Khusus foto: langit biru berawan tipis untuk kamera, dan deretan pohon di kejauhan."""
    w = sc.world.node_tree; N, l = w.nodes, w.links; bg = N['Background']; out = next(q for q in N if q.type == 'OUTPUT_WORLD'); lp = N.new('ShaderNodeLightPath'); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs[2], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.72, .83, .95, 1); e[1].position = .7; e[1].color = (.13, .3, .62, 1); q = e.new(.18); q.color = (.42, .62, .88, 1)
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, 5); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.7; nz.inputs['Detail'].default_value = 9; l.new(tc.outputs['Generated'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs['Vector']); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .5; cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (.75, .75, .75, 1); l.new(nz.outputs[0], cr.inputs[0])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(cr.outputs[0], mx.inputs[0]); l.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.95, .96, .98, 1); b2 = N.new('ShaderNodeBackground'); b2.inputs[1].default_value = 1.35; l.new(mx.outputs[2], b2.inputs[0]); m = N.new('ShaderNodeMixShader'); l.new(lp.outputs['Is Camera Ray'], m.inputs[0]); l.new(bg.outputs[0], m.inputs[1]); l.new(b2.outputs[0], m.inputs[2]); l.new(m.outputs[0], out.inputs[0])
    for o in list(obs):
        if 'plester:pudar' in o.name: obs.remove(o); bpy.data.objects.remove(o)
    import random, bmesh; R = random.Random(5); d = next(o for o in obs if o.name.startswith('lain|daun') and 'Tangkai' not in o.name); c = d.copy(); c.data = d.data.copy(); sc.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data); mw = c.matrix_world; p0 = b(.75, 0, 10.2)
    buang = [f for f in bm.faces if (lambda p: math.hypot(p.x - p0.x, p.y - p0.y) > 1.9 or p.z < .75)(mw @ f.calc_center_median())]; bmesh.ops.delete(bm, geom=buang, context='FACES'); bm.transform(Matrix.Translation(-p0) @ mw); bm.to_mesh(c.data); bm.free(); me = c.data; bpy.data.objects.remove(c)
    for i in range(210):
        a = R.uniform(0, 6.283); q = R.uniform(14.5, 25); x, z = 4.2 + math.cos(a) * q, 4 + math.sin(a) * q
        if 11.5 < z < 19 or (z > 11 and abs(x - 3) < 9): continue
        if math.hypot(x + 4.6, z - 21.6) < 11 or (x < 0 and z > 8 and x + 4.6 > -9): continue
        if kanan and x > 3 and z > 6: continue  # foto gaya diambil dari kanan depan
        o = bpy.data.objects.new('ph', me); s = R.uniform(1.3, 2.6); o.scale = (s * R.uniform(.9, 1.4), s * R.uniform(.9, 1.4), s); o.rotation_euler.z = R.uniform(0, 6.28); o.location = b(x, -.4 - s * R.uniform(.5, .9), z); sc.collection.objects.link(o)
    g = bpy.data.materials.new('tanah'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.13, .16, .06, 1); g.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; bpy.ops.mesh.primitive_plane_add(size=300, location=(4, -4, -.45)); bpy.context.object.data.materials.append(g)
    # halaman samping dan belakang berumput
    for x, z, w_, d_ in ((-15, -4, 28, 32.7), (24.3, -4, 30, 32.7), (4.3, -16.2, 90, 30.2)): bpy.ops.mesh.primitive_plane_add(size=1, location=b(x, -.355 if d_ > 31 else -.375, z)); o = bpy.context.object; o.scale = (w_, d_, 1); o.data.materials.append(g)
