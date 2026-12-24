# Foto render Cycles: python alat/foto.py ruang v2 [spp] [nama...] | gaya tropis [spp] | katalog x [spp]
import bpy, sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from adegan import *
AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); JN, ID = sys.argv[1:3]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 200; HANYA = sys.argv[4:]
sc, obs = muat(f'{AKAR}/kerja/{ID}-{"katalog" if JN == "katalog" else "penuh"}.glb'); bahan(); rumah = json.load(open(f'{AKAR}/kerja/{ID}.json'))
sc.cycles.samples = SPP; sc.cycles.max_bounces = 10; sc.cycles.diffuse_bounces = 6; sc.cycles.transparent_max_bounces = 16; sc.cycles.sample_clamp_indirect = 6; sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
KAM = {'kamar2': (2.2, 8.36, .95, 6.3)}  # sudut foto yang beda dari sudut aplikasi
cd = bpy.data.cameras.new('k'); kam = bpy.data.objects.new('k', cd); sc.collection.objects.link(kam); sc.camera = kam; sc.render.image_settings.file_format = 'PNG'
def bidik(p, ke, fov, tegak=False):
    kam.location = b(*p); d = b(*ke) - b(*p); 
    if tegak: d.z = 0   # garis dinding tetap tegak seperti foto arsitektur
    kam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cd.sensor_fit = 'HORIZONTAL'; cd.angle = math.radians(fov)
def jepret(f, w, h, ev):
    from PIL import Image
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.exposure = ev; t = f'{AKAR}/kerja/{os.path.basename(f)}.png'; sc.render.filepath = t; bpy.ops.render.render(write_still=True); os.makedirs(os.path.dirname(f), exist_ok=True); im = Image.open(t).convert('RGB'); im.save(f, quality=84); print('foto', f, flush=True)
if JN == 'katalog':
    langit(sc, .75); mt = matahari(sc, 1.6, .5); bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, .013)); al = bpy.data.materials.new('al'); al.use_nodes = True; al.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.7, .67, .62, 1); bpy.context.object.data.materials.append(al)
    mt.rotation_euler = b(-.6, 1, -.75).to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.update()
    for q in rumah['lantai'][0]['perabot']:
        if HANYA and q['pilih'] not in HANYA: continue
        pt = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box if abs((o.matrix_world @ Vector(o.bound_box[0])).x - q['x']) < 1.9]
        if not pt: print('kosong', q['pilih']); continue
        lo, hi = [Vector([f(p[i] for p in pt) for i in range(3)]) for f in (min, max)]; pu = (lo + hi) / 2; r = (hi - lo).length / 2; m = Vector((pu.x, pu.z, -pu.y)); a = Vector((.55, .1, -1) if q['jenis'] in ('lukisan', 'layar') else (.55, .5, 1) if q['jenis'] in ('kloset', 'kulkas', 'mesincuci', 'motor') else (.55, 1.1, -1) if q['jenis'] == 'karpet' else (.55, .42, -1)).normalized()
        bidik(m + a * r * (4.5 if hi.z - lo.z > 1.3 * r else 4.1), m, 34); jepret(f'{AKAR}/aset/katalog/{q["pilih"]}.webp', 300, 240, .3)
else:
    if JN == 'gaya':
        langit(sc, 1); latar(sc, obs, True); matahari(sc, 3.6); lampu(sc, rumah, 1.4); r = rumah; p = 9.2 if ID == 'klasik' else 8.7; bidik((r['lebar'] / 2 + 13.5, 3.4, r['panjang'] / 2 + 23), (r['lebar'] / 2 + .3, 3.5, r['panjang'] / 2 + 1.2), 38); jepret(f'{AKAR}/src/foto/{ID}.jpg', 960, 720, 0); sys.exit()
    langit(sc, 1.25); latar(sc, obs); mt = matahari(sc, 4.2); lp = lampu(sc, rumah, 1.5, (1, .9, .78))
    if not HANYA or 'luar' in HANYA: bidik((-4.6, 1.7, 21.6), (4.4, 1.7, 7.5), 54, True); cd.shift_y = .115; jepret(f'{AKAR}/aset/foto/{ID}-luar.webp', 1200, 800, -.15); cd.shift_y = 0
    sc.view_settings.use_white_balance = True; sc.view_settings.white_balance_temperature = 5600
    for i, L in enumerate(rumah['lantai']):
        for r in L['ruang']:
            if HANYA and r['id'] not in HANYA: continue
            k = KAM.get(r['id'], r['kam']); y = i * FF; kecil = r['w'] * r['d'] < 7
            bidik((k[0], y + 1.35, k[1]), (k[2], y + 1.35, k[3]), 84 if kecil else 76, True); cd.shift_y = -.045; jepret(f'{AKAR}/aset/foto/{ID}-{r["id"]}.webp', 1200, 800, 1.2 if r['jenis'] not in ('luar', 'garasi') else -.3); cd.shift_y = 0
