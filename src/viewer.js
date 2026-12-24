// Viewer three.js umum: menerima data rumah, tidak tahu apa-apa soal klien atau pesanan.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const WARNA = { tidur: 0xe9d3ae, kumpul: 0xdfc39a, basah: 0xc3d6de, mandi: 0xa9c8d6, usaha: 0xf0cfc4, garasi: 0xc9cbcc, ibadah: 0xc5d9b9, luar: 0xd6cfc2 };
const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, ...o });
const POTONG = 1.25; // tinggi dinding saat melihat satu lantai dari luar

export function ruangDi(rumah, lantai, x, z) {
  return rumah.lantai[lantai].ruang.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
}

export function buatViewer(wadah, { rumah, putar = false, onKetuk = null, gulir = false }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const kanvas = renderer.domElement;
  wadah.append(kanvas);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
  const M = {
    kartu: mat(0xfbfaf6), potong: mat(0x2b3a5c), kaca: mat(0x9cc7ea, { transparent: true, opacity: 0.42, roughness: 0.2 }),
    pintu: mat(0xb98352), kayu: mat(0xcda06c), gelap: mat(0x3a4152), kain: mat(0x6e8fc4), putih: mat(0xffffff),
    atap: mat(0xc65b3a), daun: mat(0x5c9a55), alas: mat(0xe4ddcc), rumput: mat(0x9dbf83), paving: mat(0xcfc8b9), bata: mat(0xdab79a), karpet: mat(0xe8b7a4), sajadah: mat(0x3f8f7b), logam: mat(0xaeb6bf),
  };
  const hemi = new THREE.HemisphereLight(0xffffff, 0xc2cbe0, 1.55), dalam = new THREE.AmbientLight(0xfff1dd, 0);
  scene.add(hemi, dalam); const langit = new THREE.Color(0xcfe4f7);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.05);
  sun.position.set(13, 20, 17); sun.target.position.set(4, 0, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  scene.add(sun, sun.target);

  const balok = (g, m, x, y, z, w, h, d, bulat = 0) => {
    const jari = Math.min(bulat, w / 2.1, h / 2.1, d / 2.1);
    const o = new THREE.Mesh(jari > 0.01 ? new RoundedBoxGeometry(w, h, d, 3, jari) : new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x + w / 2, y + h / 2, z + d / 2);
    o.castShadow = m !== M.kaca; o.receiveShadow = true; g.add(o); return o;
  };

  const dedaunan = (g, x, y, z, r) => {
    for (const [a, b, c, s] of [[0, 0, 0, 1], [0.45, -0.25, 0.3, 0.7], [-0.45, -0.2, -0.15, 0.72], [0.1, 0.5, -0.2, 0.68]]) {
      const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 2), M.daun);
      o.position.set(x + a * r, y + b * r, z + c * r); o.castShadow = o.receiveShadow = true; g.add(o);
    }
  };

  function dinding(g, def, T, H, cut, dasar = 0) {
    const [x0, z0] = def.dari, [x1, z1] = def.ke, datar = z0 === z1, L = datar ? x1 - x0 : z1 - z0;
    const bl = (m, a, b, lo, hi, t = T) => {
      if (lo === 0 && m === M.kartu) lo = dasar;
      if (m === M.kartu) { a -= 0.003; b += 0.003; }
      hi = Math.min(hi, H); if (hi - lo < 0.01 || b - a < 0.01) return;
      datar ? balok(g, m, x0 + a, lo, z0 - t / 2, b - a, hi - lo, t) : balok(g, m, x0 - t / 2, lo, z0 + a, t, hi - lo, b - a);
      if (cut && m === M.kartu && hi === H) datar ? balok(g, M.potong, x0 + a, H, z0 - t / 2, b - a, 0.015, t) : balok(g, M.potong, x0 - t / 2, H, z0 + a, t, 0.015, b - a);
    };
    let s = -T / 2;
    for (const b of [...def.bukaan].sort((a, c) => a.di - c.di)) {
      const e = b.di + b.lebar;
      bl(M.kartu, s, b.di, 0, H); bl(M.kartu, b.di, e, 0, b.bawah); bl(M.kartu, b.di, e, b.atas, H);
      if (b.jenis === 'jendela' || b.jenis === 'kaca') {
        bl(M.kaca, b.di, e, b.bawah, b.atas, 0.03);
        const n = Math.max(1, Math.round(b.lebar / 0.8));
        for (let i = 0; i <= n; i++) { const q = b.di + (b.lebar * i) / n; bl(M.gelap, Math.max(b.di, q - 0.025), Math.min(e, q + 0.025), b.bawah, b.atas, 0.07); }
        bl(M.gelap, b.di, e, b.atas - 0.05, b.atas, 0.07);
      } else if (b.jenis === 'gulung') bl(M.logam, b.di, e, 1.5, b.atas, 0.05);
      else if (b.jenis === 'pintu') {
        const h = Math.min(b.atas, H), lw = b.lebar;
        // daun pintu terbuka 90° ke dalam
        if (def.luar) { bl(M.pintu, b.di + 0.03, b.di + lw - 0.03, 0, h - 0.03, 0.05); s = e; continue; }
        const arah = 1;
        if (datar) balok(g, M.pintu, x0 + b.di, 0, arah > 0 ? z0 : z0 - lw * 0.75, 0.04, h, lw * 0.75);
        else balok(g, M.pintu, arah > 0 ? x0 : x0 - lw * 0.75, 0, z0 + b.di, lw * 0.75, h, 0.04);
      }
      s = e;
    }
    bl(M.kartu, s, L + T / 2, 0, H);
  }

  const PERABOT = {
    kasur(b, w, d) {
      b(M.kayu, 0, 0.06, 0, w, 0.2, d, 0.03); b(M.putih, 0.03, 0.24, 0.03, w - 0.06, 0.24, d - 0.1, 0.09); b(M.kain, 0, 0.27, -0.02, w, 0.25, d * 0.64, 0.09); b(M.kayu, -0.04, 0, d - 0.07, w + 0.08, 0.95, 0.07, 0.03);
      const n = w > 1.3 ? 2 : 1, l = Math.min(0.68, w / n - 0.14); for (let i = 0; i < n; i++) b(M.putih, (w / n) * (i + 0.5) - l / 2, 0.45, d - 0.56, l, 0.16, 0.4, 0.08);
    },
    sofa(b, w, d) {
      b(M.kain, 0, 0.08, 0, w, 0.26, d, 0.06); b(M.kain, 0.02, 0.3, d - 0.24, w - 0.04, 0.5, 0.22, 0.09); b(M.kain, 0, 0.12, 0, 0.18, 0.46, d, 0.07); b(M.kain, w - 0.18, 0.12, 0, 0.18, 0.46, d, 0.07);
      const n = Math.round((w - 0.36) / 0.72), l = (w - 0.36) / n; for (let i = 0; i < n; i++) b(M.kain, 0.18 + l * i + 0.01, 0.3, 0.02, l - 0.02, 0.17, d - 0.26, 0.06);
      b(M.karpet, 0.24, 0.45, d - 0.36, 0.36, 0.34, 0.13, 0.06);
    },
    meja(b, w, d) { const h = w < 1 && d < 0.6 ? 0.42 : 0.74; b(M.kayu, 0, h - 0.05, 0, w, 0.05, d); for (const x of [0.03, w - 0.09]) for (const z of [0.03, d - 0.09]) b(M.kayu, x, 0, z, 0.06, h - 0.05, 0.06); },
    kursi(b, w, d) { b(M.kayu, 0, 0.4, 0, w, 0.05, d); b(M.kayu, 0, 0.45, d - 0.05, w, 0.42, 0.05); for (const x of [0, w - 0.05]) for (const z of [0, d - 0.05]) b(M.kayu, x, 0, z, 0.05, 0.4, 0.05); },
    lemari(b, w, d) { const h = d < 0.45 ? 1.1 : 2.1; b(M.kayu, 0, 0, 0, w, h, d); b(M.gelap, w / 2 - 0.01, 0.05, -0.01, 0.02, h - 0.1, 0.02); },
    dapur(b, w, d) { b(M.putih, 0, 0, 0, w, 0.84, d); b(M.gelap, 0, 0.84, 0, w, 0.05, d); b(M.logam, w * 0.2, 0.885, 0.12, 0.6, 0.02, 0.36); b(M.logam, w * 0.65, 0.89, 0.1, 0.6, 0.04, 0.4); },
    kulkas(b, w, d) { b(M.logam, 0, 0, 0, w, 1.6, d); },
    mesincuci(b, w, d) { b(M.putih, 0, 0, 0, w, 0.85, d); b(M.gelap, 0.15, 0.3, d, w - 0.3, 0.3, 0.01); },
    tv(b, w, d) { b(M.kayu, 0, 0, 0, w, 0.4, d); b(M.gelap, 0.1, 0.55, d - 0.08, w - 0.2, 0.68, 0.05); },
    kloset(b, w, d) { b(M.putih, 0.02, 0, 0.18, w - 0.04, 0.4, d - 0.18, 0.12); b(M.putih, 0, 0, 0, w, 0.75, 0.2, 0.04); },
    wastafel(b, w, d) { b(M.kayu, 0, 0, 0, w, 0.76, d); b(M.putih, -0.02, 0.76, -0.02, w + 0.04, 0.12, d + 0.04, 0.05); b(M.logam, w / 2 - 0.02, 0.88, 0.04, 0.04, 0.2, 0.04); },
    karpet(b, w, d) { b(M.karpet, 0, 0.02, 0, w, 0.015, d); },
    sajadah(b, w, d) { b(M.sajadah, 0, 0.02, 0, w, 0.015, d); },
    motor(b, w, d, g) {
      for (const z of [0.3, d - 0.3]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.06, 8, 20), M.gelap); o.rotation.y = Math.PI / 2; o.position.set(0, 0.29, z - d / 2); o.castShadow = true; g.add(o); }
      b(M.atap, w / 2 - 0.13, 0.34, 0.12, 0.26, 0.32, 0.85, 0.1); b(M.gelap, w / 2 - 0.13, 0.66, 0.15, 0.26, 0.11, 0.8, 0.05); b(M.atap, w / 2 - 0.15, 0.25, d - 0.78, 0.3, 0.72, 0.2, 0.08); b(M.atap, w / 2 - 0.1, 0.24, 0.75, 0.2, 0.12, 0.4, 0.04); b(M.gelap, 0.02, 0.95, d - 0.68, w - 0.04, 0.045, 0.045);
    },
    tanaman(b, w, d, g) { b(M.atap, 0.08, 0, 0.08, w - 0.16, 0.34, d - 0.16, 0.04); dedaunan(g, 0, 0.62, 0, w * 0.52); },
  };

  // --- bangun rumah dari data ---
  const model = new THREE.Group(); scene.add(model);
  const lt = [];
  const T = rumah.tebalDinding, FF = rumah.antarLantai;
  rumah.lantai.forEach((L, i) => {
    const g = new THREE.Group(), isi = new THREE.Group(), penuh = new THREE.Group(), cut = new THREE.Group();
    g.position.y = i * FF;
    for (const [x, z, w, d] of L.pelat) balok(isi, M.kartu, x, -0.2, z, w, 0.2, d);
    for (const r of L.ruang) balok(isi, mat(WARNA[r.jenis]), r.x, 0, r.z, r.w, 0.015, r.d).castShadow = false;
    for (const w of L.dinding) { const ds = i && w.luar ? -0.2 : 0; dinding(penuh, w, T, FF - 0.2, false, ds); dinding(cut, w, T, POTONG, true, ds); }
    for (const [[ax, az], [bx, bz]] of L.pagar) {
      const dx = Math.max(bx - ax, 0.04), dz = Math.max(bz - az, 0.04);
      balok(isi, M.gelap, ax, 0.88, az, dx, 0.04, dz);
      const n = Math.round(Math.max(dx, dz) / 0.16);
      for (let k = 0; k <= n; k++) balok(isi, M.gelap, ax + ((dx - 0.04) * k) / n, 0, az + ((dz - 0.04) * k) / n, 0.02, 0.88, 0.02);
    }
    for (const q of L.perabot) {
      const o = new THREE.Group();
      PERABOT[q.jenis]((m, x, y, z, w, h, d, b) => balok(o, m, x - q.w / 2, y, z - q.d / 2, w, h, d, b), q.w, q.d, o);
      o.position.set(q.x, 0.015, q.z); o.rotation.y = (q.putar * Math.PI) / 2; isi.add(o);
    }
    if (rumah.tangga.dariLantai === i) {
      const t = rumah.tangga, n = t.anak - 1, tr = (t.zBawah - t.zAtas) / n, r = FF / t.anak;
      for (let k = 0; k < n; k++) balok(isi, M.kayu, t.x, Math.max(0, r * (k + 1) - 0.3), t.zBawah - tr * (k + 1), t.w, Math.min(0.3, r * (k + 1)), tr);
    }
    if (i === 0) for (const [x, z] of rumah.tiang) balok(penuh, M.kartu, x - 0.1, 0, z - 0.1, 0.2, FF - 0.2, 0.2);
    g.add(isi, penuh, cut); model.add(g); lt.push({ g, penuh, cut });
  });
  const tn = rumah.tanah;
  for (const t of rumah.taman || []) {
    if (t.jenis === 'pohon') { balok(model, M.kayu, t.x - 0.06, -0.2, t.z - 0.06, 0.12, 1.3, 0.12); dedaunan(model, t.x, 1.75, t.z, t.r || 0.75); }
    else if (t.jenis === 'semak') dedaunan(model, t.x, 0.02, t.z, t.r || 0.3);
    else balok(model, M[t.jenis], t.x, -0.2, t.z, t.w, t.jenis === 'rumput' ? 0.05 : 0.035, t.d).castShadow = false;
  }
  balok(model, M.alas, tn.x, -0.32, tn.z, tn.w, 0.12, tn.d);
  const atap = new THREE.Group();
  {
    const e = rumah.atap.teritis, W = rumah.lebar + 2 * e, D = rumah.panjang + 2 * e, h = (Math.tan((rumah.atap.sudut * Math.PI) / 180) * Math.min(W, D)) / 2;
    const k = Math.max(0, W - D) / 2, l = Math.max(0, D - W) / 2;
    const a = [-W / 2, 0, -D / 2], b = [W / 2, 0, -D / 2], c = [W / 2, 0, D / 2], d = [-W / 2, 0, D / 2], p1 = [-k, h, -l], p2 = [k, h, l];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([d, c, p2, d, p2, p1, b, a, p1, b, p1, p2, c, b, p2, a, d, p1].flat(), 3));
    geo.computeVertexNormals();
    // baris genteng: u sejajar tepi atap, v ke arah bubungan
    const ps = geo.attributes.position, nm = geo.attributes.normal, uv = [];
    for (let i = 0; i < ps.count; i++) uv.push(Math.abs(nm.getX(i)) > Math.abs(nm.getZ(i)) ? ps.getZ(i) : ps.getX(i), ps.getY(i) / Math.sin((rumah.atap.sudut * Math.PI) / 180));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const gx = cv.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, 128, 128);
    for (const [y, s] of [[0, 0], [64, 32]]) { gx.fillStyle = '#c9b9b2'; gx.fillRect(0, y + 56, 128, 8); gx.fillStyle = '#e6dcd8'; for (let x = s; x < 128 + s; x += 64) gx.fillRect((x + 60) % 128, y, 4, 60); }
    const gtx = new THREE.CanvasTexture(cv); gtx.wrapS = gtx.wrapT = THREE.RepeatWrapping; gtx.repeat.set(1.4, 1.4); gtx.colorSpace = THREE.SRGBColorSpace; gtx.anisotropy = 8;
    const o = new THREE.Mesh(geo, mat(0xd0623f, { side: THREE.DoubleSide, map: gtx })); o.castShadow = o.receiveShadow = true; atap.add(o);
    balok(atap, M.kartu, -W / 2, -0.14, -D / 2, W, 0.14, D);
    atap.position.set(rumah.lebar / 2, rumah.lantai.length * FF - 0.06, rumah.panjang / 2);
    model.add(atap);
  }
  // alas potong
  const grid = new THREE.Group();
  const garis = (n, langkah, op) => { const q = new THREE.GridHelper(n * langkah, n, 0xffffff, 0xffffff); q.material.transparent = true; q.material.opacity = op; q.position.set(4, -0.33, 4.5); grid.add(q); };
  garis(40, 1, 0.13); garis(8, 5, 0.3); scene.add(grid);
  const lantaiBayang = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.28 }));
  lantaiBayang.rotation.x = -Math.PI / 2; lantaiBayang.position.y = -0.335; lantaiBayang.receiveShadow = true; scene.add(lantaiBayang);

  // --- kamera ---
  const ctl = new OrbitControls(cam, kanvas);
  ctl.enableDamping = true; ctl.maxPolarAngle = 1.5; ctl.minDistance = 5; ctl.maxDistance = 60; ctl.enablePan = !gulir;
  if (gulir) { ctl.enableZoom = false; kanvas.style.touchAction = 'pan-y'; }
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ctl.autoRotate = putar && !tenang; ctl.autoRotateSpeed = 0.7;
  ctl.addEventListener('start', () => { ctl.autoRotate = false; });
  const S = { lantai: 'utuh', mode: 'maket', ruang: null, yaw: 0, pitch: 0 };
  let jarum = [], onPos = null, kotor = true, hidup = true;

  function bingkai() {
    const cx = rumah.lebar / 2, cz = rumah.panjang / 2 + 0.6, utuh = S.lantai === 'utuh', y = utuh ? 3 : S.lantai * FF;
    const asp = cam.aspect, jauh = (utuh ? 27 : 23) * Math.max(1, (utuh ? 1.12 : 1) / asp);
    cam.fov = 32; ctl.target.set(cx, y, cz);
    if (S.mode === 'atas') { cam.position.set(cx, y + jauh * 1.02, cz + 0.01); ctl.enableRotate = false; }
    else { const v = utuh ? [0.62, 0.42, 0.95] : [0.35, 1.15, 0.75], n = Math.hypot(...v); cam.position.set(cx + (v[0] / n) * jauh, y + (v[1] / n) * jauh, cz + (v[2] / n) * jauh); ctl.enableRotate = true; }
    cam.updateProjectionMatrix(); ctl.update();
  }
  function terapkan(gantiKamera = true) {
    const masuk = S.mode === 'masuk', utuh = S.lantai === 'utuh';
    lt.forEach((l, i) => {
      l.g.visible = masuk || utuh || i <= S.lantai;
      const p = !masuk && !utuh && i === S.lantai;
      l.cut.visible = p; l.penuh.visible = !p;
    });
    atap.visible = masuk || (utuh && S.mode !== 'atas') || utuh;
    ctl.enabled = !masuk; scene.background = masuk ? langit : null; dalam.intensity = masuk ? 1.5 : 0; grid.visible = !masuk;
    if (gantiKamera) {
      if (masuk) {
        const i = S.lantai, r = rumah.lantai[i].ruang.find((q) => q.id === S.ruang) || rumah.lantai[i].ruang[1];
        S.ruang = r.id;
        const memanjang = r.d >= r.w;
        cam.fov = 72; cam.position.set(r.x + (memanjang ? r.w / 2 : r.w * 0.86), i * FF + 1.6, r.z + (memanjang ? r.d * 0.12 : r.d / 2));
        if (r.jenis === 'luar') { S.yaw = 0; cam.position.set(r.x + 0.5, i * FF + 1.6, r.z + r.d / 2); S.yaw = -Math.PI / 2; } else S.yaw = memanjang ? Math.PI : Math.PI / 2;
        if (r.balik) { S.yaw += Math.PI; memanjang ? (cam.position.z = r.z + r.d * 0.88) : (cam.position.x = r.x + r.w * 0.14); }
        S.pitch = -0.22; cam.updateProjectionMatrix();
      } else bingkai();
    }
    kotor = true;
  }

  // --- ketuk dan geser ---
  const ray = new THREE.Raycaster(); let turun = null, jari = 0;
  const kena = (e) => {
    const b = kanvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    return ray.intersectObject(model, true).find((h) => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
  };
  kanvas.addEventListener('pointerdown', (e) => { jari++; turun = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, multi: jari > 1 }; kotor = true; });
  const lepas = (e) => {
    jari = Math.max(0, jari - 1);
    if (turun && !turun.multi && e.type === 'pointerup' && onKetuk && Math.hypot(e.clientX - turun.x0, e.clientY - turun.y0) < 8) {
      const h = kena(e);
      if (h) {
        const q = h.point, lantai = S.lantai === 'utuh' ? Math.max(0, Math.min(rumah.lantai.length - 1, Math.floor((q.y + 0.1) / FF))) : S.lantai;
        const r = ruangDi(rumah, lantai, q.x, q.z);
        onKetuk({ pos: [q.x, q.y, q.z].map((n) => +n.toFixed(2)), lantai, ruang: r ? r.nama : 'Bagian luar' });
      }
    }
    turun = null;
  };
  kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas);
  kanvas.addEventListener('pointermove', (e) => {
    if (!turun || S.mode !== 'masuk') return;
    S.yaw += (e.clientX - turun.x) * 0.005; S.pitch = Math.max(-1.2, Math.min(1.1, S.pitch + (e.clientY - turun.y) * 0.005));
    turun.x = e.clientX; turun.y = e.clientY; kotor = true;
  });

  const ukur = () => {
    const w = wadah.clientWidth, h = wadah.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (S.mode !== 'masuk') bingkai(); kotor = true;
  };
  const ro = new ResizeObserver(ukur); ro.observe(wadah);
  ctl.addEventListener('change', () => { kotor = true; });
  const v = new THREE.Vector3();
  (function putarGambar() {
    if (!hidup) return; requestAnimationFrame(putarGambar);
    if (S.mode === 'masuk') cam.rotation.set(S.pitch, S.yaw, 0, 'YXZ'); else ctl.update();
    if (!kotor) return; kotor = false;
    renderer.render(scene, cam);
    if (onPos) onPos(jarum.map((j) => {
      v.set(...j.pos).project(cam);
      const tampak = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (S.lantai === 'utuh' ? S.mode !== 'masuk' : j.lantai === S.lantai);
      return { id: j.id, x: ((v.x + 1) / 2) * wadah.clientWidth, y: ((1 - v.y) / 2) * wadah.clientHeight, tampak };
    }));
  })();
  terapkan(); ukur();

  return {
    keadaan: S,
    atur(o) { Object.assign(S, o); if (S.mode === 'masuk' && S.lantai === 'utuh') S.lantai = 0; terapkan(); },
    jarum(daftar, cb) { jarum = daftar; onPos = cb; kotor = true; },
    hapus() {
      hidup = false; ro.disconnect(); ctl.dispose();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      renderer.dispose(); renderer.forceContextLoss(); kanvas.remove();
    },
  };
}
