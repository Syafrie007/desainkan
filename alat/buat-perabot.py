# Perabot empuk (kasur, sofa, bantal, kloset) dibuat di Blender, selimut memakai simulasi kain.
# python alat/buat-perabot.py <folder keluaran>. Nama bahan "B:..." diganti bahan aplikasi saat dimuat.
import bpy, sys, math, bmesh
from mathutils import Vector, noise
out = sys.argv[1]
def baru(): bpy.ops.wm.read_factory_settings(use_empty=True)
def bahan(n):
    m = bpy.data.materials.get('B:' + n) or bpy.data.materials.new('B:' + n); return m
def objek(n, v, f, mat, halus=True):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); me.materials.append(bahan(mat))
    for p in me.polygons: p.use_smooth = halus
    return o
def terap(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
def kotak(x, y, z, w, d, h, mat, r=.01, seg=2):  # x,y,z = pusat alas
    o = objek('k', [(x + a * w / 2, y + b * d / 2, z + c * h) for c in (0, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)
    if r: m = o.modifiers.new('b', 'BEVEL'); m.width = min(r, w / 2.1, d / 2.1, h / 2.1); m.segments = seg; m.harden_normals = False; terap(o)
    for p in o.data.polygons: p.use_smooth = True
    m = o.modifiers.new('n', 'WEIGHTED_NORMAL'); terap(o)
    return o
def lembut(x, y, z, w, d, h, mat, p=5, puncak=.03, kusut=.006, n=22, biji=0, keliling=True):
    """Bantalan duduk: kotak superelips yang menggembung, dengan kerutan halus."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=n, use_grid_fill=True)
    for v in bm.verts:
        c = v.co; q = max(abs(c.x), abs(c.y), abs(c.z)); u = c.normalized(); e = p
        k = (abs(u.x) ** e + abs(u.y) ** e + abs(u.z) ** e) ** (-1 / e); a = u * k
        gem = (1 - min(1, abs(a.x)) ** 2.5) * (1 - min(1, abs(a.y)) ** 2.5)
        P = Vector((a.x * w / 2, a.y * d / 2, a.z * (h / 2 + puncak * gem)))
        f = noise.noise(Vector((P.x * 7 + biji, P.y * 7, P.z * 9))) + .5 * noise.noise(Vector((P.x * 17, P.y * 15 + biji, P.z * 14)))
        P += u * f * kusut; v.co = P + Vector((x, y, z + h / 2))
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('l', me); bpy.context.scene.collection.objects.link(o); me.materials.append(bahan(mat))
    for q in me.polygons: q.use_smooth = True
    if keliling:  # pipa jahitan
        for s in (1, -1):
            pts = []
            for i in range(64):
                t = i / 64 * 2 * math.pi; cx, sy = math.cos(t), math.sin(t); k = (abs(cx) ** p + abs(sy) ** p) ** (-1 / p); pts.append((x + cx * k * w / 2 * .975, y + sy * k * d / 2 * .975, z + h / 2 + s * h / 2 * .72))
            pipa(pts, .0045, mat, True)
    return o
def pipa(pts, r, mat, tutup=False):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for q, p in zip(sp.points, pts): q.co = (*p, 1)
    sp.use_cyclic_u = tutup; cu.bevel_depth = r; cu.bevel_resolution = 1; o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = bpy.data.objects.new('p', me); me.materials.clear(); me.materials.append(bahan(mat)); bpy.context.scene.collection.objects.link(o)
    for q in me.polygons: q.use_smooth = True
    return o
def bantal(w, h, t, mat, lok, putar, biji=0, n=26):
    """Bantal lempar: dua sisi menggembung, sudut lancip, kerutan memancar dari sudut."""
    v = []; f = []
    for s in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = i / n * 2 - 1, j / n * 2 - 1; g = max(0, (1 - a ** 4) * (1 - b ** 4)) ** .5
                sd = abs(a * b) ** 1.5; kr = math.sin((abs(a) - abs(b)) * 16 + biji) * sd * .012 + noise.noise(Vector((a * 2.5 + biji, b * 2.5, s))) * .02
                v.append((a * w / 2 * (1 - .055 * (1 - b * b)), s * g * (t / 2 + kr), b * h / 2 * (1 - .055 * (1 - a * a))))
    m = (n + 1) ** 2
    for s in (0, 1):
        for j in range(n):
            for i in range(n):
                q = [s * m + j * (n + 1) + i, s * m + j * (n + 1) + i + 1, s * m + (j + 1) * (n + 1) + i + 1, s * m + (j + 1) * (n + 1) + i]; f.append(q[::-1] if s == 0 else q)
    o = objek('b', v, f, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.rotation_euler = putar; o.location = lok; bpy.context.view_layer.update(); o.data.transform(o.matrix_world); o.matrix_world.identity(); return o
def tubruk(o, t=.008): m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = t; o.collision.cloth_friction = 25
def selimut(w, d, x, y, z, mat, nx, ny, frm=55, lipat=0):
    v = [(x + (i / nx - .5) * w, y + (j / ny - .5) * d, z + .012 * noise.noise(Vector((i * .21, j * .17, 3)))) for j in range(ny + 1) for i in range(nx + 1)]
    o = objek('s', v, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], mat)
    c = o.modifiers.new('cl', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = 18; s.compression_stiffness = 18; s.shear_stiffness = 8; s.bending_stiffness = 1.2; s.air_damping = 2; c.collision_settings.distance_min = .008; c.collision_settings.collision_quality = 3; c.point_cache.frame_end = frm
    return o
def simulasi(obs, frm=55):
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frm
    for f in range(1, frm + 1): sc.frame_set(f)
    for o in obs: terap(o)
def tebal(o, t):
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = t; m.offset = 1; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 2; s.factor = .4; terap(o)
def ekspor(n):
    for o in list(bpy.data.objects):
        if o.type != 'MESH': continue
        o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=1, correct_aspect=False); bpy.ops.object.mode_set(mode='OBJECT'); o.name = n
    print(n, len(o.data.polygons), [round(q, 2) for q in o.dimensions]); bpy.ops.export_scene.gltf(filepath=f'{out}/{n}.glb', export_format='GLB', export_materials='EXPORT', export_yup=True, export_animations=False, export_morph=False, export_skins=False)
# Hadap: muka barang ke +y Blender (= -z glTF); kepala kasur di -y.
def kasur(n, w, jml):
    baru(); L = 2.0; H = -L / 2
    kotak(0, 0, .1, w + .06, L + .02, .13, 'kayuTua', .012); [kotak(a * (w / 2 - .07), b * (L / 2 - .08), 0, .05, .05, .1, 'hitam', .004) for a in (-1, 1) for b in (-1, 1)]
    k = lembut(0, 0, .22, w, L - .04, .23, 'linen', p=12, puncak=.006, kusut=.002, n=16)
    g = 8 if w > 1.4 else 6; lb = (w + .14) / g
    for i in range(g): lembut((i + .5) * lb - (w + .14) / 2, H - .035, .12, lb + .004, .11, .98, 'abu', p=7, puncak=0, kusut=.0015, n=9, biji=i, keliling=False)
    kotak(0, H - .075, .1, w + .14, .05, .98, 'abu', .015)
    kol = objek('kol', *[[(a * w / 2 * .985, b * (L / 2 - .03), c) for c in (0, .455) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]], 'linen'); m = kol.modifiers.new('b', 'BEVEL'); m.width = .05; m.segments = 4; terap(kol); tubruk(kol)
    a = selimut(w + .46, 1.38, 0, .31, .475, 'putih2', int((w + .46) / .026), 54); simulasi([a]); tebal(a, .022)
    lp = selimut(w + .42, .62, 0, .62, .53, 'biru', int((w + .42) / .026), 24); tubruk(a, .012); simulasi([lp]); tebal(lp, .01); bpy.data.objects.remove(kol)
    lip = lembut(0, -.36, .455, w + .02, .3, .055, 'linen', p=6, puncak=.004, kusut=.008, n=18, biji=4, keliling=False)
    for i in range(jml):
        c = (i - (jml - 1) / 2) * min(.76, w / jml); q = min(.7, w / jml - .06)
        bantal(q, .46, .19, 'putih2', (c, H + .17, .69), (math.radians(-24), 0, .03 * (i - .5)), i); bantal(q * .93, .42, .17, 'linen', (c + .01, H + .33, .66), (math.radians(-36), 0, -.04 * (i - .5)), i + 5)
    bantal(.46, .3, .13, 'bata2', (.04, H + .5, .61), (math.radians(-48), 0, .08), 9); ekspor(n)
def sofa(n, w, dud, d=.9):
    baru(); lg = .2; dl = w - 2 * lg
    for a in (-1, 1):
        lembut(a * (w - lg) / 2, 0, .11, lg, d, .5, 'abu', p=7, puncak=.012, kusut=.002, n=14, biji=a)
        for b in (-1, 1): kotak(a * (w / 2 - .09), b * (d / 2 - .09), 0, .04, .04, .13, 'kayuTua', .006)
    kotak(0, 0, .12, w - .1, d - .06, .16, 'abu', .03, 3); lembut(0, -d / 2 + .1, .14, w - .16, .2, .64, 'abu', p=7, puncak=.015, kusut=.002, n=16)
    lb = dl / dud
    for i in range(dud):
        x = (i - (dud - 1) / 2) * lb; lembut(x, .09, .26, lb - .006, d - .24, .19, 'abu', p=6, puncak=.028, kusut=.004, n=20, biji=i * 3)
        o = lembut(0, 0, 0, lb - .012, .2, .42, 'abu', p=4.5, puncak=.0, kusut=.007, n=20, biji=i * 3 + 7); m = o
        for q in [q for q in bpy.data.objects if q.name.startswith('p') and q.get('ok') is None][-2:] + [o]:
            for v in q.data.vertices: v.co = Vector((v.co.x + x, v.co.y - d / 2 + .3 - (v.co.z) * .22, v.co.z + .43))
        for q in bpy.data.objects: q['ok'] = 1
    bantal(.46, .46, .16, 'bata2', (-dl / 2 + .24, .02, .665), (math.radians(-20), .12, .35), 2); bantal(.42, .42, .15, 'linen', (dl / 2 - .24, .02, .65), (math.radians(-22), -.1, -.3), 6); ekspor(n)
def kloset():
    baru(); prof = [(.13, 0), (.135, .02), (.125, .1), (.13, .2), (.165, .3), (.188, .36), (.19, .385), (.185, .395)]; N = 40; v = []; f = []
    bentuk = lambda t, r, y0: (r * math.cos(t), y0 + r * (1.38 if math.sin(t) > 0 else 1.0) * math.sin(t))
    for r, z in prof: v += [(*bentuk(i / N * 6.28319, r, .02), z) for i in range(N)]
    for r, z in [(.14, .392), (.12, .3), (.07, .23)]: v += [(*bentuk(i / N * 6.28319, r, .03), z) for i in range(N)]
    M = len(v) // N; f = [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(M - 1) for i in range(N)] + [tuple((M - 1) * N + i for i in range(N))]; objek('m', v, f, 'porselen')
    def tutup(z, t, r):
        a = [(*bentuk(i / N * 6.28319, r * s, .02), z + h) for s, h in ((.96, 0), (1, .006), (1, t - .008), (.95, t), (.5, t + .003)) for i in range(N)]; objek('t', a, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(4) for i in range(N)] + [tuple(4 * N + i for i in range(N)), tuple(range(N))[::-1]], 'porselen')
    tutup(.397, .018, .193); tutup(.418, .02, .191); kotak(0, -.13, 0, .24, .26, .37, 'porselen', .05, 5); kotak(0, -.24, .36, .38, .17, .38, 'porselen', .035, 5); kotak(0, -.24, .742, .395, .185, .03, 'porselen', .012, 4)
    for q in (-1, 1): kotak(q * .022, -.24, .772, .036, .04, .006, 'logam', .003)
    ekspor('kloset')
kerja = {'kasur1': lambda: kasur('kasur-tunggal', 1.2, 1), 'kasur2': lambda: kasur('kasur-dobel', 1.6, 2), 'sofa': lambda: (sofa('sofa-kain', 2.0, 2), sofa('sofa-tunggal', .95, 1, .86), kloset())}
kerja[sys.argv[2]]()
