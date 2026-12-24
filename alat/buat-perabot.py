# Perabot empuk (kasur, sofa, bantal, kloset, motor, kulkas, mesin cuci) dibuat di Blender, selimut memakai simulasi kain.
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
# ---------- motor, kulkas, mesin cuci ----------
def badan(pot, mat, n=36, langkah=8):
    """Badan mulus dari potongan sepanjang y: (y, x, z, setengah lebar, setengah tinggi, pangkat). Pangkat 2 = bulat, 4 = agak kotak."""
    def cr(a, b_, c, d, t): return .5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3)
    P = []
    for i in range(len(pot) - 1):
        q = [pot[max(0, i - 1)], pot[i], pot[i + 1], pot[min(len(pot) - 1, i + 2)]]
        P += [tuple(cr(*(w[k] for w in q), t / langkah) for k in range(6)) for t in range(langkah)]
    P.append(tuple(pot[-1])); v = []; f = []
    for y, x, z, w, h, p in P:
        for i in range(n):
            t = i / n * 2 * math.pi; c, d = math.cos(t), math.sin(t); k = (abs(c) ** p + abs(d) ** p) ** (-1 / p); v.append((x + c * k * max(w, .001), y, z + d * k * max(h, .001)))
    for j in range(len(P) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    f += [tuple(range(n))[::-1], tuple((len(P) - 1) * n + i for i in range(n))]
    return objek('b', v, f, mat)
def putaran(prof, pusat, mat, n=48, sumbu='x', busur=(0, 360)):
    """Benda putar: prof = [(jari-jari, geser sepanjang sumbu)]."""
    penuh = busur[1] - busur[0] >= 360; m = n if penuh else n + 1; v = []; f = []; K = len(prof)
    for i in range(m):
        t = math.radians(busur[0] + (busur[1] - busur[0]) * i / n)
        for r, g in prof:
            a, b_ = r * math.cos(t), r * math.sin(t); v.append(Vector(pusat) + Vector((g, a, b_) if sumbu == 'x' else (a, g, b_) if sumbu == 'y' else (a, b_, g)))
    for i in range(n):
        for k in range(K - 1): f.append((i * K + k, i * K + k + 1, ((i + 1) % m) * K + k + 1, ((i + 1) % m) * K + k))
    o = objek('p', v, f, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def bola(x, y, z, a, b_, c, mat): return badan([(y - b_ * math.cos(i / 10 * math.pi), x, z, a * math.sin(i / 10 * math.pi), c * math.sin(i / 10 * math.pi), 2) for i in range(11)], mat, 28, 2)
def roda(y, z, R, lebar, cakram):
    e = lebar / 2; putaran([(R - .062, -e * .62), (R - .045, -e), (R - .018, -e * .96), (R - .004, -e * .5), (R, 0), (R - .004, e * .5), (R - .018, e * .96), (R - .045, e), (R - .062, e * .62)], (0, y, z), 'karet', 56)
    for s in (-1, 1): putaran([(R - .05, s * e * .72), (R - .062, s * e * .8), (R - .075, s * e * .5), (R - .085, s * e * .3)], (0, y, z), 'logam', 56)
    putaran([(R - .085, -.03), (R - .078, 0), (R - .085, .03)], (0, y, z), 'hitam', 48); putaran([(0, -.05), (.036, -.05), (.04, -.035), (.04, .035), (.036, .05), (0, .05)], (0, y, z), 'logam', 24)
    for i in range(5):
        a = i / 5 * 2 * math.pi + .3
        for s in (-1, 1): pipa([(0, y + math.cos(a + s * .16 * (1 - t)) * (.03 + t * (R - .11)), z + math.sin(a + s * .16 * (1 - t)) * (.03 + t * (R - .11))) for t in (0, .35, .7, 1)], .0085, 'logam')
    if cakram:
        putaran([(.05, .052), (.098, .052), (.098, .056), (.05, .056), (.05, .052)], (0, y, z), 'krom', 40); kotak(.062, y - .085, z + .02, .03, .05, .08, 'hitam', .01)
def alur(pts, halus=6):
    v = [Vector(p) for p in pts]; h = []
    for i in range(len(v) - 1):
        a, b_, c, d = v[max(0, i - 1)], v[i], v[i + 1], v[min(len(v) - 1, i + 2)]
        h += [tuple(.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3)) for t in [q / halus for q in range(halus)]]
    return h + [tuple(v[-1])]
def motor():
    """Skuter matik retro: panjang 1,82 m, setang 0,66 m, tinggi 1,06 m tanpa spion. Muka ke +y."""
    baru(); C = 'motorA'; YF, YR, RR = .66, -.6, .262
    roda(YF, RR, RR, .088, True); roda(YR, RR, RR, .1, False)
    # bodi belakang, dek kaki, tameng depan
    badan([(-.93, 0, .7, .03, .03, 2), (-.9, 0, .69, .085, .07, 2.4), (-.78, 0, .655, .152, .125, 2.6), (-.58, 0, .6, .186, .165, 2.7), (-.36, 0, .56, .19, .19, 2.7), (-.16, 0, .52, .172, .2, 2.7), (-.04, 0, .47, .14, .165, 3), (.0, 0, .45, .11, .13, 3)], C)
    badan([(-.62, 0, .37, .13, .03, 3), (-.4, 0, .36, .165, .05, 3), (-.1, 0, .33, .172, .048, 4), (.12, 0, .322, .172, .042, 4), (.3, 0, .335, .165, .045, 4), (.4, 0, .37, .14, .05, 3)], 'hitam')
    kotak(0, .13, .362, .29, .3, .012, 'karet', .005); [kotak(q * .034, .13, .372, .012, .27, .006, 'karet', .002) for q in range(-3, 4)]
    v = []; f = []; NT, NS = 26, 20
    for i in range(NT + 1):
        t = i / NT; z = .33 + t * .63; y = .335 + .15 * t ** .8 - .05 * t ** 4; w = .172 + .032 * math.sin(math.pi * min(1, t * 1.12)) - .085 * t ** 3.2
        for j in range(NS + 1):
            s = j / NS * 2 - 1; v.append((s * w, y - .105 * abs(s) ** 2.3 + .012, z - .02 * abs(s) ** 3 * t))
    f = [(i * (NS + 1) + j, i * (NS + 1) + j + 1, (i + 1) * (NS + 1) + j + 1, (i + 1) * (NS + 1) + j) for i in range(NT) for j in range(NS)]
    o = objek('t', v, f, C); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .022; m.offset = 0; m = o.modifiers.new('b', 'BEVEL'); m.width = .008; m.segments = 3; m.limit_method = 'ANGLE'; terap(o)
    for s in (-1, 1): pipa([(s * (.172 + .032 * math.sin(math.pi * min(1, t * 1.12)) - .085 * t ** 3.2 + .003), .335 + .15 * t ** .8 - .05 * t ** 4 - .093, .33 + t * .63 - .02 * t) for t in [q / 20 for q in range(21)]], .0055, 'krom')
    # punggung tameng: laci dan kunci
    badan([(.2, 0, .66, .02, .05, 3), (.225, 0, .66, .115, .15, 3.4), (.3, 0, .66, .13, .19, 3.4), (.43, 0, .66, .12, .2, 3.4)], 'hitam'); kotak(0, .222, .6, .17, .012, .1, 'karetSpk', .01); putaran([(0, -.004), (.014, -.004), (.014, 0)], (.07, .218, .77), 'krom', 20, 'y')
    # hidung depan
    badan([(.42, 0, .7, .06, .19, 2.4), (.47, 0, .695, .062, .195, 2.4), (.515, 0, .68, .046, .17, 2.3), (.54, 0, .67, .02, .12, 2)], C); [kotak(0, .525 - .0035 * abs(q), .66 + q * .022, .058 - .004 * abs(q), .03, .008, 'hitam', .003) for q in range(-3, 4)]
    # garpu, sepatbor depan
    for s in (-1, 1): pipa([(s * .062, .5, .72), (s * .064, YF - .03, RR + .1), (s * .062, YF, RR)], .017, 'logam'); pipa([(s * .063, YF - .045, RR + .16), (s * .062, YF, RR - .01)], .024, 'hitam')
    R = RR + .03; prof = [(R - .045, -.078), (R - .012, -.074), (R + .008, -.055), (R + .018, -.025), (R + .02, 0), (R + .018, .025), (R + .008, .055), (R - .012, .074), (R - .045, .078)]
    o = putaran(prof, (0, YF, RR), C, 30, 'x', (8, 158)); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .006; terap(o); pipa([(0, YF + math.cos(a) * (R + .024), RR + math.sin(a) * (R + .024)) for a in [math.radians(30 + q * 5) for q in range(19)]], .004, 'krom')
    # kepala: lampu, setang, spion, panel
    pipa([(0, .5, .74), (0, .42, .98)], .03, 'hitam'); badan([(.27, 0, .995, .03, .02, 2), (.3, 0, .995, .1, .045, 2.4), (.37, 0, .992, .128, .068, 2.4), (.44, 0, .985, .112, .08, 2.2), (.485, 0, .98, .084, .08, 2)], C)
    putaran([(.084, 0), (.088, .012), (.08, .02), (.074, .016)], (0, .482, .98), 'krom', 40, 'y'); putaran([(0, .03), (.03, .028), (.055, .021), (.075, .01)], (0, .484, .98), 'lampuKaca', 40, 'y')
    bola(0, .335, 1.045, .07, .05, .016, 'layar')
    for s in (-1, 1):
        pipa(alur([(s * .08, .37, .99), (s * .17, .36, 1.0), (s * .25, .325, 1.005), (s * .33, .285, 1.0)]), .012, 'hitam'); p, q = Vector((s * .225, .338, 1.004)), Vector((s * .335, .283, 1.0)); pipa([tuple(p), tuple(q)], .0175, 'karet'); bola(*q, .02, .012, .02, 'krom')
        bola(s * .195, .355, 1.004, .03, .028, .024, 'hitam'); pipa(alur([(s * .2, .375, 1.0), (s * .26, .385, .995), (s * .33, .345, .985)]), .005, 'krom')
        pipa(alur([(s * .185, .35, 1.02), (s * .215, .345, 1.1), (s * .265, .33, 1.165)]), .0055, 'krom'); bola(s * .275, .33, 1.185, .058, .017, .038, 'hitam'); bola(s * .275, .323, 1.185, .05, .012, .031, 'cermin')
        bola(s * .098, .505, .83, .024, .02, .034, 'lampuJingga'); bola(s * .115, -.865, .705, .022, .03, .018, 'lampuJingga')
        # lis krom sisi bodi
        pipa(alur([(s * .148, -.02, .545), (s * .185, -.2, .56), (s * .199, -.4, .6), (s * .19, -.62, .65), (s * .15, -.8, .69)]), .0045, 'krom')
    # jok
    badan([(-.79, 0, .795, .06, .02, 3), (-.75, 0, .8, .115, .045, 3), (-.6, 0, .795, .142, .058, 3.2), (-.42, 0, .782, .148, .056, 3.2), (-.3, 0, .757, .145, .05, 3.2), (-.14, 0, .742, .122, .046, 3), (-.04, 0, .727, .085, .04, 3), (0, 0, .715, .03, .02, 3)], 'jok')
    pipa([(math.cos(t) * .147 * (1 if math.sin(t) > 0 else 1.0), -.4 + math.sin(t) * .39, .762 - .06 * max(0, math.sin(t)) ** 2) for t in [q / 48 * 2 * math.pi for q in range(48)]], .004, 'putih', True)
    # behel, lampu belakang, pelat, spatbor
    pipa(alur([(-.125, -.62, .775), (-.135, -.78, .8), (-.1, -.9, .82), (0, -.925, .825), (.1, -.9, .82), (.135, -.78, .8), (.125, -.62, .775)]), .0105, 'krom'); bola(0, -.918, .705, .055, .022, .032, 'lampuMerah'); badan([(-.9, 0, .6, .02, .035, 3), (-.86, 0, .59, .05, .05, 3), (-.7, 0, .56, .06, .06, 3)], 'hitam')
    o = putaran([(RR + .045, -.062), (RR + .055, -.03), (RR + .057, 0), (RR + .055, .03), (RR + .045, .062)], (0, YR, RR), 'hitam', 16, 'x', (95, 188)); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .005; terap(o)
    o = kotak(0, 0, 0, .23, .006, .1, 'plat', .003); o.rotation_euler = (math.radians(-14), 0, 0); o.location = (0, -.925, .49); pipa([(0, -.86, .58), (0, -.92, .55)], .014, 'hitam')
    # mesin kiri, knalpot kanan, suspensi, standar
    badan([(-.72, -.125, .275, .03, .06, 3), (-.66, -.128, .272, .042, .085, 3), (-.5, -.13, .275, .046, .078, 3), (-.28, -.13, .29, .046, .075, 3), (-.16, -.128, .3, .036, .06, 3)], 'besi'); [putaran([(0, 0), (.05, 0), (.052, .006), (.045, .012), (0, .012)], (-.183, y, .275), 'logam', 28) for y in (-.62, -.29)]
    badan([(-.45, 0, .32, .1, .06, 3), (-.25, 0, .32, .11, .075, 3), (-.12, 0, .32, .09, .06, 3)], 'hitam')
    pipa(alur([(.07, -.2, .27), (.13, -.26, .2), (.15, -.38, .19), (.155, -.5, .215)]), .017, 'logam'); badan([(-.86, .162, .315, .025, .03, 2), (-.84, .162, .312, .042, .05, 2.3), (-.65, .162, .27, .046, .056, 2.3), (-.5, .158, .235, .04, .045, 2.3), (-.45, .155, .222, .022, .025, 2)], 'hitam'); badan([(-.8, .178, .306, .034, .04, 2.6), (-.68, .18, .282, .036, .044, 2.6), (-.58, .177, .262, .032, .036, 2.6)], 'krom'); putaran([(.012, 0), (.018, 0), (.018, -.02), (.012, -.02)], (.162, -.862, .317), 'krom', 20, 'y')
    for s in (-1, 1):
        a, b_ = Vector((s * .115, -.56, .28)), Vector((s * .12, -.7, .57)); pipa([tuple(a), tuple(b_)], .012, 'krom'); d = b_ - a; u = Vector((1, 0, 0)); w = d.cross(u).normalized(); pipa([tuple(a + d * (.15 + .7 * q / 90) + (u * math.cos(q * .5) + w * math.sin(q * .5)) * .022) for q in range(91)], .0045, 'motorPegas')
        pipa([(s * .06, -.12, .27), (s * .115, -.2, .05)], .011, 'hitam')
    ekspor('motor')
def kulkas():
    """Dua pintu, 0,56 x 0,62 x 1,76 m."""
    baru(); W, D, H = .56, .56, 1.76; kotak(0, -.035, .035, W, D - .02, H - .035, 'bajaTua', .008, 3); kotak(0, -.02, 0, W - .04, D - .06, .05, 'hitam', .005)
    for z, h in ((.05, 1.03), (1.088, .665)):
        kotak(0, D / 2 - .038, z + .004, W - .022, .014, h - .008, 'karet', .004); kotak(0, D / 2 - .004, z, W - .004, .056, h, 'baja', .014, 5)
    # gagang cekung menyatu di sela pintu, garis bayangan, engsel, layar kecil
    for z in (1.0, 1.15): kotak(W / 2 - .062, D / 2 + .046, z if z > 1.1 else z - .47, .02, .014, .44, 'logam', .006, 4)
    for z in (1.15, 1.56, .53, .94): kotak(W / 2 - .062, D / 2 + .032, z + .005, .014, .03, .02, 'logam', .004)
    kotak(-W / 2 + .04, D / 2 - .01, H, .06, .09, .012, 'hitam', .004); kotak(0, D / 2 + .022, 1.49, .1, .004, .05, 'layar', .002); [kotak(-.03 + q * .02, D / 2 + .0245, 1.512, .006, .001, .006, 'lampuKaca', 0) for q in range(4)]
    kotak(-W / 2 + .075, D / 2 + .0245, 1.69, .07, .0012, .012, 'krom', 0)
    for s in (-1, 1): putaran([(0, 0), (.018, 0), (.018, .03), (0, .03)], (s * .22, .2, 0), 'hitam', 16, 'z')
    ekspor('kulkas')
def mesincuci():
    """Bukaan depan, 0,6 x 0,58 x 0,86 m."""
    baru(); W, D, H = .6, .54, .86; F = D / 2; kotak(0, 0, .02, W, D, H - .035, 'mesinPutih', .014, 4); kotak(0, .004, H - .022, W + .004, D + .012, .022, 'mesinPutih', .008, 3); kotak(0, 0, 0, W - .05, D - .05, .03, 'hitam', .004)
    kotak(0, F + .004, H - .137, W - .012, .018, .11, 'mesinPutih', .008, 4); kotak(-.195, F + .016, H - .125, .165, .006, .085, 'mesinPutih', .006, 3); kotak(-.195, F + .021, H - .128, .11, .008, .014, 'logam', .004)
    kotak(.155, F + .014, H - .116, .15, .004, .066, 'layar', .004); [kotak(.105 + q * .022, F + .0165, H - .088, .01, .001, .016, 'lampuKaca', 0) for q in range(3)]
    putaran([(0, .042), (.026, .042), (.032, .038), (.034, .012), (.038, .01)], (0, F, H - .083), 'logam', 40, 'y'); kotak(0, F + .042, H - .066, .003, .002, .014, 'hitam', 0)
    c = (0, F, .43); putaran([(.232, 0), (.234, .018), (.226, .034), (.2, .042), (.178, .036), (.17, .02)], c, 'logam', 72, 'y'); putaran([(.19, .043), (.186, .047), (.176, .044)], c, 'krom', 72, 'y')
    putaran([(0, .034), (.05, .033), (.1, .029), (.145, .023), (.174, .012)], c, 'kacaGelap', 64, 'y'); putaran([(.176, .02), (.168, -.0)], c, 'karet', 64, 'y')
    kotak(.215, F + .034, .385, .026, .016, .09, 'mesinPutih', .008, 4); kotak(0, F + .001, .035, W - .04, .006, .1, 'mesinPutih', .003); kotak(.2, F + .005, .05, .1, .004, .07, 'mesinPutih', .004)
    ekspor('mesin-cuci')
kerja = {'kasur1': lambda: kasur('kasur-tunggal', 1.2, 1), 'kasur2': lambda: kasur('kasur-dobel', 1.6, 2), 'sofa': lambda: (sofa('sofa-kain', 2.0, 2), sofa('sofa-tunggal', .95, 1, .86), kloset()), 'motor': motor, 'kulkas': lambda: (kulkas(), mesincuci())}
kerja[sys.argv[2]]()
