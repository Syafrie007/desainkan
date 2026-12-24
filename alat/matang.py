# Memanggang cahaya: python alat/matang.py v1 [contoh]  → aset/cahaya/v1-peta.webp, v1-kisi.png, v1.json
import bpy, sys, os, json, math, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from adegan import *
from PIL import Image
AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ID = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 160; T = 2048
rumah = json.load(open(f'{AKAR}/kerja/{ID}.json')); sc, obs = muat(f'{AKAR}/kerja/{ID}-bangunan.glb'); bahan(); t0 = time.time()
def gabung(os_, n):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(); bpy.ops.object.join(); os_[0].name = n; return os_[0]
utama, potong = [], []
for o in list(obs):
    bag, mat = (o.name.split('|') + [''])[:2]; mat = mat.split('.')[0]
    if mat in ('daun', 'batang', 'daunTangkai') or 'pudar' in mat and False: bpy.data.objects.remove(o); continue
    if mat == 'lampu': bpy.data.objects.remove(o); continue
    if len(o.data.uv_layers) > 1 and bag.startswith(('lt', 'atap')): (potong if 'potong' in bag else utama).append(o)
U = gabung(utama, 'utama'); P = gabung(potong, 'potong')
for v in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(P, v, False)
P.data.update(); no = np.zeros(len(P.data.vertices) * 3); co = no.copy(); P.data.vertices.foreach_get('normal', no); P.data.vertices.foreach_get('co', co); P.data.vertices.foreach_set('co', co + no * .003); P.data.update()
# kisi cahaya: kubus kecil, tiap sisi 3x3 piksel
MIN, LK, N = (-3, .32, -3), (.5, .64, .5), (30, 13, 36); KT = 1024; per = KT // 3; V, F, UV = [], [], []; e = .012
SISI = [((1, 0, 0), (0, 1, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (0, 0, 1), (1, 0, 0)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (0, 1, 0), (1, 0, 0))]; k = 0
for i, (n, a, c) in enumerate(SISI):
    n, a, c = map(Vector, (n, a, c))
    for z in range(N[2]):
        for y in range(N[1]):
            for x in range(N[0]):
                p = Vector((MIN[0] + x * LK[0], MIN[1] + y * LK[1], MIN[2] + z * LK[2])); s = len(V)
                for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(b(*(p + n * e + a * u * e + c * w * e)))
                F.append((s, s + 1, s + 2, s + 3)); X, Y = k % per, k // per; UV += [((X + q) * 3 / KT, (Y + r) * 3 / KT) for q, r in ((0, 0), (1, 0), (1, 1), (0, 1))]; k += 1
me = bpy.data.meshes.new('kisi'); me.from_pydata(V, [], F); ul = me.uv_layers.new(name='a'); ul.data.foreach_set('uv', np.array(UV, dtype=np.float32).ravel()); me.materials.append(bpy.data.materials.new('kisi')); G = bpy.data.objects.new('kisi', me); sc.collection.objects.link(G)
for v in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(G, v, False)
bg = langit(sc); mt = matahari(sc); lp = lampu(sc, rumah); sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 6; sc.cycles.transparent_max_bounces = 12; sc.cycles.sample_clamp_indirect = 6; sc.cycles.samples = SPP; sc.render.bake.margin = 3; sc.render.bake.use_clear = False
def panggang(o, uk, uv):
    img = bpy.data.images.new('h', uk, uk, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; tot = None
    for q in o:
        q.data.uv_layers.active_index = uv
        for m in q.data.materials: m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    for tahap in ('langit', 'matahari'):
        s = tahap == 'matahari'; mt.hide_render = not s; bg.inputs[1].default_value = 0 if s else 1
        for l in lp: l.hide_render = s
        img.pixels.foreach_set(np.zeros(uk * uk * 4, np.float32))
        for q in o:
            bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if s else {'DIRECT', 'INDIRECT'}, use_clear=False, margin=3)
        a = np.empty(uk * uk * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(uk, uk, 4)[:, :, :3].copy(); tot = a if tot is None else tot + a; print('  ', tahap, uk, round(time.time() - t0), 'dtk', flush=True)
    return tot * math.pi
def bersihkan(a):  # peredam derau Cycles lewat bidang bercahaya
    h, w, _ = a.shape; s2 = bpy.data.scenes.new('d'); s2.render.engine = 'CYCLES'; s2.cycles.samples = 1; s2.cycles.use_denoising = True; s2.cycles.pixel_filter_type = 'BOX'; s2.cycles.filter_width = .01; s2.render.resolution_x = w; s2.render.resolution_y = h; s2.view_settings.view_transform = 'Raw'
    im = bpy.data.images.new('m', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)]).astype(np.float32).ravel()); f = f'{AKAR}/kerja/{ID}-tmp.exr'
    ms = bpy.data.meshes.new('b'); ms.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); u = ms.uv_layers.new(); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); m = bpy.data.materials.new('b'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Closest'; e_ = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0], e_.inputs[0]); nt.links.new(e_.outputs[0], ou.inputs[0]); ms.materials.append(m)
    s2.collection.objects.link(bpy.data.objects.new('b', ms)); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2; co = bpy.data.objects.new('c', c); co.location = (0, 0, 2); s2.collection.objects.link(co); s2.camera = co; s2.render.image_settings.file_format = 'OPEN_EXR'; s2.render.image_settings.color_depth = '32'; s2.render.filepath = f; bpy.ops.render.render(scene=s2.name, write_still=True)
    r = bpy.data.images.load(f); r.colorspace_settings.name = 'Non-Color'; q = np.empty(w * h * r.channels, np.float32); r.pixels.foreach_get(q); os.remove(f); return q.reshape(h, w, r.channels)[:, :, :3].copy()
kode = lambda a: (np.sqrt(np.clip(a / 8, 0, 1)) * 255 + .5).astype(np.uint8)
g = panggang([G], KT, 0); val = np.empty((6 * N[2], N[1], N[0], 3), np.float32)
for i in range(k): X, Y = i % per, i // per; val[i // (N[0] * N[1]), (i // N[0]) % N[1], i % N[0]] = g[Y * 3:Y * 3 + 3, X * 3:X * 3 + 3].mean((0, 1))
val = val.reshape(6, N[2], N[1], N[0], 3); gelap = val.max((0, 4)) < .02; print('kisi di dalam dinding:', gelap.sum(), 'dari', gelap.size)
for _ in range(6):  # titik di dalam dinding mengambil tetangganya
    if not gelap.any(): break
    isi = np.zeros_like(val); jm = np.zeros(gelap.shape)
    for ax, d in ((0, 1), (0, -1), (2, 1), (2, -1), (1, 1), (1, -1)): r = np.roll(~gelap, d, ax); isi += np.roll(val, d, ax + 1) * r[None, ..., None]; jm += r
    baru = gelap & (jm > 0); val[:, baru] = isi[:, baru] / jm[baru][None, :, None]; gelap &= ~baru
d = kode(val.reshape(-1, N[0], 3)); Image.fromarray(np.dstack([d, np.full(d.shape[:2], 255, np.uint8)])).save(f'{AKAR}/aset/cahaya/{ID}-kisi.png', optimize=True)
json.dump({'min': MIN, 'langkah': LK, 'n': N}, open(f'{AKAR}/aset/cahaya/{ID}.json', 'w'))
sc.cycles.samples = max(4, SPP // 3); a = panggang([U, P], T, 1); np.save(f'{AKAR}/kerja/{ID}-peta.npy', a.astype(np.float16)); a = bersihkan(a); Image.fromarray(kode(a)[::-1]).save(f'{AKAR}/aset/cahaya/{ID}-peta.webp', quality=88, method=6)
print(ID, 'selesai', round(time.time() - t0), 'dtk')
