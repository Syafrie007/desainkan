// Viewer three.js umum: menerima data rumah, tidak tahu apa-apa soal klien atau pesanan.
// Saat digerakkan: satu gambar cepat. Saat diam: puluhan contoh arah cahaya dirata-rata,
// sehingga bayangan lembut dan sudut ruangan gelap secara wajar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { B, Bpeta, memudar, SERAT } from './bahan.js';
import { Atlas, C, alamat, muat, muatCahaya, pakaiCahaya, sinari } from './cahaya.js';
import { golongan, pilihan } from './katalog.js';
import { PERABOT } from './perabot.js';

const LANTAI = { tidur: 'parket', kumpul: 'ubin', basah: 'ubin', mandi: 'batuTulis', usaha: 'ubin', garasi: 'beton', ibadah: 'parket', luar: 'dek' };
const GANTUNG = new Set(['lampu', 'lukisan']);
// ---------- model barang ----------
const pemuat = new GLTFLoader(); pemuat.register((ps) => { ps.textureLoader = new THREE.TextureLoader(ps.options.manager); return { name: 'gambar-biasa' }; });
const model3D = new Map(), DUDUK = ['meja', 'tv', 'nakas', 'lemari'];
const ambilModel = (n) => { if (!model3D.has(n)) { const p = muat.jalan(pemuat.loadAsync(alamat(`model/${n}.glb`))).then((g) => { g.scene.traverse((o) => { if (o.isMesh && !o.material.name.startsWith('B:') && !o.material.userData.dk) { o.material.userData.dk = 1; sinari(o.material, false); } }); return g.scene; }); p.catch(() => model3D.delete(n)); model3D.set(n, p); } return model3D.get(n); };
const POTONG = 1.25; // tinggi dinding saat melihat satu lantai dari luar
const dadu = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function ruangDi(rumah, lantai, x, z) {
  return rumah.lantai[lantai].ruang.find((r) => x >= r.x && x <= r.x + r.w && z >= r.z && z <= r.z + r.d);
}

// Mengumpulkan bentuk per bahan lalu menggabungnya, supaya HP cukup menggambar sedikit objek.
class Kumpulan {
  constructor(alias, atlas) { this.isi = new Map(); this.alias = alias || {}; this.atlas = atlas; this.daunan = { p: [], n: [], c: [] }; }
  tambah(nama, geo, M, serat) {
    nama = this.alias[nama] || nama;
    if (geo.index) geo = geo.toNonIndexed();
    if (serat !== false) uvMeter(geo, SERAT.has(nama));
    if (M) geo.applyMatrix4(M);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (this.atlas) geo.setAttribute('uv1', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2).fill(-1), 2));
    if (!this.isi.has(nama)) this.isi.set(nama, []);
    this.isi.get(nama).push(geo); return geo;
  }
  balok(nama, x, y, z, w, h, d, r = 0, M) {
    if (w < 1e-3 || h < 1e-4 || d < 1e-3) return;
    const j = Math.min(r, w / 2.05, h / 2.05, d / 2.05), g = j > 0.004 ? new RoundedBoxGeometry(w, h, d, j > 0.03 ? 3 : 2, j) : new THREE.BoxGeometry(w, h, d);
    g.translate(x + w / 2, y + h / 2, z + d / 2); const jadi = this.tambah(nama, g, M);
    // bidang yang cukup luas mendapat tempat di peta cahaya
    if (this.atlas && !M && j <= 0.004 && Math.max(w * h, w * d, h * d) > 0.12 && nama !== 'kaca' && nama !== 'potong') [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([a, b], k) => this.atlas.kotak(jadi.attributes.uv1, k * 6, a, b));
  }
  silinder(nama, x, y, z, a, b, h, M) { const g = new THREE.CylinderGeometry(a, b, h, a > 0.1 ? 28 : 12); g.translate(x, y + h / 2, z); this.tambah(nama, g, M); }
  batang(nama, p, q, a, b) { const v = new THREE.Vector3().subVectors(q, p), g = new THREE.CylinderGeometry(b, a, v.length(), 8); g.applyMatrix4(new THREE.Matrix4().compose(p.clone().addScaledVector(v, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1))); this.tambah(nama, g); }
  jadi(induk, bayang = true) {
    for (const [nama, gs] of this.isi) {
      const satu = gs.length > 1 ? mergeGeometries(gs) : gs[0]; if (this.atlas) { let k = 0; for (const g of gs) { g.attributes.uv1.tujuan = [satu.attributes.uv1, k]; k += g.attributes.uv1.count; } }
      const m = new THREE.Mesh(satu, typeof nama === 'string' ? (this.atlas ? Bpeta : B)(nama) : nama); m.name = typeof nama === 'string' ? nama : nama.name;
      m.castShadow = bayang && !['kaca', 'lampu', 'tirai'].includes(nama); m.receiveShadow = nama !== 'kaca'; if (nama === 'kaca') m.renderOrder = 2; induk.add(m);
    }
    const D = this.daunan;
    if (D.p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(D.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(D.c, 3));
      const mt = B('daun'); mt.vertexColors = true; const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; induk.add(m);
    }
  }
}
function uvMeter(g, serat) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  g.computeBoundingBox(); const b = g.boundingBox, L = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], o = serat ? [(b.min.x * 3.7 + b.min.y * 1.3) % 1, (b.min.z * 5.1 + b.min.y * 2.7) % 1] : [0, 0];
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)), c = Math.abs(n.getY(i)), d = Math.abs(n.getZ(i)); let s, t;
    if (a >= c && a >= d) [s, t] = [2, 1]; else if (c >= d) [s, t] = [0, 2]; else [s, t] = [0, 1];
    if (serat && L[t] > L[s]) [s, t] = [t, s];
    const q = [p.getX(i), p.getY(i), p.getZ(i)]; uv[i * 2] = q[s] + o[0]; uv[i * 2 + 1] = q[t] + o[1];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---------- tanaman: setiap daun bentuk sungguhan ----------
const HIJAU = [[0.20, 0.33, 0.11], [0.29, 0.43, 0.15], [0.38, 0.52, 0.2], [0.24, 0.39, 0.17]];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function daun(D, p, arah, panjang, lebar, warna, normal, lengkung = 0.15) {
  const a = arah.clone().normalize(), s = V(a.z + 0.01, 0, -a.x).normalize(), k = new THREE.Vector3().crossVectors(s, a);
  const t = (l, w, o) => p.clone().addScaledVector(a, l * panjang).addScaledVector(s, w * panjang).addScaledVector(k, o * panjang);
  const P = [t(0, 0, 0), t(0.45, -lebar, 0.05), t(0.5, 0, -0.03), t(0.45, lebar, 0.05), t(1, 0, -lengkung)];
  for (const [i, j, l] of [[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3]]) for (const q of [i, j, l]) { D.p.push(P[q].x, P[q].y, P[q].z); D.n.push(normal.x, normal.y, normal.z); const g = q === 2 ? 0.86 : 1; D.c.push(warna[0] * g, warna[1] * g, warna[2] * g); }
}
const TANAM = {
  gerombol(K, c, r, n, ukur, R, tua = 1) {
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, f = R() * 6.283, q = Math.sqrt(1 - u * u), o = V(q * Math.cos(f), u, q * Math.sin(f)), l = r * (0.55 + 0.45 * Math.sqrt(R()));
      const h = HIJAU[(R() * 4) | 0], k = (0.62 + 0.5 * R()) * (0.72 + 0.28 * (l / r)) * tua;
      daun(K.daunan, c.clone().addScaledVector(o, l), V(o.x + (R() - 0.5) * 1.3, o.y * 0.4 + (R() - 0.65), o.z + (R() - 0.5) * 1.3), ukur * (0.7 + R() * 0.6), 0.24, h.map((e) => e * k), V(o.x, o.y + 0.55, o.z).normalize());
    }
  },
  pohon(K, x, y, z, r, R) {
    const h = r * 2.1, p0 = V(x, y, z), p1 = V(x + (R() - 0.5) * 0.25, y + h * 0.5, z + (R() - 0.5) * 0.25); K.batang('batang', p0, p1, r * 0.085, r * 0.06);
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + R(), t = i ? 0.62 : 0, q = V(x + Math.cos(a) * r * t, y + h * (0.88 + R() * 0.42) + (i ? 0 : r * 0.35), z + Math.sin(a) * r * t); K.batang('batang', p1, q, r * 0.045, r * 0.015); TANAM.gerombol(K, q, r * (0.42 + R() * 0.12), 210, 0.17, R); }
  },
  semak(K, x, y, z, r, R) { TANAM.gerombol(K, V(x, y + r * 0.55, z), r, 230, r * 0.36, R, 0.95); },
  lidah(K, x, y, z, r, R) { for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = R() * r * 0.28, g = 0.7 + R() * 0.5; daun(K.daunan, V(x + Math.cos(a) * d, y, z + Math.sin(a) * d), V(Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22), r * (1 + R() * 0.7), 0.055, [0.27 * g, 0.4 * g, 0.2 * g], V(Math.cos(a), 0.7, Math.sin(a)).normalize(), 0); } },
  lebar(K, x, y, z, r, R) { for (let i = 0; i < 17; i++) { const a = i * 2.4, t = 0.35 + (i / 17) * 0.95, e = V(x + Math.cos(a) * r * 0.42 * (1.25 - t * 0.6), y + r * t * 1.05, z + Math.sin(a) * r * 0.42 * (1.25 - t * 0.6)); K.batang('daunTangkai', V(x, y, z), e, 0.008, 0.005); const g = 0.7 + R() * 0.45; daun(K.daunan, e, V(Math.cos(a), 0.35 - R() * 0.4, Math.sin(a)), r * 0.52, 0.31, HIJAU[i % 4].map((c) => c * g), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(), 0.22); } },
  palem(K, x, y, z, r, R) {
    const h = r * 1.5, u = V(x + 0.12, y + h, z); K.batang('batang', V(x, y, z), u, 0.075, 0.05);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399, n = 0.35 + R() * 0.75, dx = Math.cos(a), dz = Math.sin(a); let q0 = u;
      for (let k = 1; k <= 15; k++) { const t = k / 15, q = V(u.x + dx * r * t * 1.15, u.y + r * (n * t - 1.05 * t * t), u.z + dz * r * t * 1.15); if (k % 3 === 0) { K.batang('daunTangkai', q0, q, 0.012, 0.009); q0 = q; } for (const s of [-1, 1]) { const g = 0.75 + R() * 0.45; daun(K.daunan, q, V(-dz * s + dx * 0.75, -0.25, dx * s + dz * 0.75), r * 0.42 * Math.sin(0.35 + t * 2.5), 0.05, [0.28 * g, 0.44 * g, 0.16 * g], V(dx * 0.3, 1, dz * 0.3).normalize(), 0.3); } }
    }
  },
  rumput(K, q, y, R) { const n = Math.round(q.w * q.d * 330); for (let i = 0; i < n; i++) { const g = 0.75 + R() * 0.55, a = R() * 6.283, h = 0.035 + R() * 0.045; daun(K.daunan, V(q.x + R() * q.w, y, q.z + R() * q.d), V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5), h, 0.09, [0.33 * g, 0.41 * g, 0.17 * g], V(0, 1, 0), 0.1); } },
};

// ---------- keluaran warna ----------
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const adukan = () => new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, t: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec2 u;uniform sampler2D a,b;uniform float t;void main(){gl_FragColor=mix(texture2D(a,u),texture2D(b,u),t);}', depthTest: false, depthWrite: false });
const cetakan = () => new THREE.ShaderMaterial({
  uniforms: { a: { value: null }, b: { value: null }, t: { value: 0 }, e: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false,
  fragmentShader: `varying vec2 u;uniform sampler2D a,b;uniform float t;uniform vec3 e;
  vec3 nada(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));const float s=.72;if(p<s)return c;float d=1.-s,n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
  void main(){vec4 c=mix(texture2D(a,u),texture2D(b,u),t);float k=clamp(c.a,0.,1.);if(k<.002){gl_FragColor=vec4(0.);return;}vec3 r=nada(c.rgb/k*e);r=mix(r*12.92,1.055*pow(max(r,vec3(.0031308)),vec3(.41667))-.055,step(.0031308,r));gl_FragColor=vec4(r*k,k);}`,
});

export function buatViewer(wadah, { rumah, geser = 0, onKetuk = null, gulir = false, tukar = {} }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
  const kanvas = renderer.domElement; wadah.append(kanvas);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
  const cx = rumah.lebar / 2, cz = rumah.panjang / 2, FF = rumah.antarLantai, T = rumah.tebalDinding, HD = rumah.tinggiDinding;

  // langit untuk pantulan
  {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), c = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 10, a = h > 0 ? [1.05 - h * 0.42, 1.07 - h * 0.32, 1.1 - h * 0.16] : [0.42 + h * 0.15, 0.4 + h * 0.15, 0.36 + h * 0.15]; c.push(...a); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); g.dispose();
  }
  const lampu = (w, uk) => { const l = new THREE.DirectionalLight(w, 1); l.castShadow = true; l.shadow.mapSize.set(uk, uk); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.025; Object.assign(l.shadow.camera, { left: -12.5, right: 12.5, top: 12.5, bottom: -12.5, near: 1, far: 70 }); l.target.position.set(cx, 1.5, cz + 1); scene.add(l, l.target); return l; };
  const sun = lampu(0xffe9c9, 2048), langit = lampu(0xe3edff, 1024), ARAH = V(-0.52, 0.72, 0.66).normalize();
  const MATAHARI = 2.9, langitEnv = scene.environment;

  const alias = rumah.bahan || {};
  const luarArah = (def) => { const dt = def.dari[1] === def.ke[1]; return dt ? (def.dari[1] > 0 ? 1 : -1) : def.dari[0] > 0 ? 1 : -1; };
  // ---------- dinding dengan bukaan, kusen, daun pintu, gorden ----------
  // Panjang lebih di tiap ujung supaya dua dinding tidak pernah menempati permukaan yang sama:
  // sudut diisi dinding mendatar (sejajar x), dinding lain berhenti di mukanya.
  function ujung(semua, w, [x, z]) {
    const dt = w.dari[1] === w.ke[1], dekat = (a, b) => Math.abs(a - b) < 0.01;
    let lurus = false, tegak = false, tembus = false;
    for (const o of semua) {
      if (o === w) continue; const od = o.dari[1] === o.ke[1], [p, a, b, q, c] = od ? [x, o.dari[0], o.ke[0], z, o.dari[1]] : [z, o.dari[1], o.ke[1], x, o.dari[0]];
      if (!dekat(q, c) || p < a - 0.01 || p > b + 0.01) continue; if (od === dt) lurus = true; else { tegak = true; if (!dekat(p, a) && !dekat(p, b)) tembus = true; }
    }
    return tembus || (!dt && tegak) ? 0.002 - T / 2 : lurus ? 0 : T / 2;
  }
  function dinding(K, def, H, cut, dasar, semua) {
    const u0 = ujung(semua, def, def.dari), u1 = ujung(semua, def, def.ke);
    const [x0, z0] = def.dari, [x1, z1] = def.ke, dt = z0 === z1, L = dt ? x1 - x0 : z1 - z0, lua = luarArah(def);
    // a..b sepanjang dinding, o = jarak dari as dinding (positif = arah luar), t = tebal
    const bl = (m, a, b, lo, hi, t = T, o = 0, r = 0) => { hi = Math.min(hi, H); if (hi - lo < 0.004 || b - a < 0.003) return; const c = (def.luar ? lua : 1) * o; dt ? K.balok(m, x0 + a, lo, z0 + c - t / 2, b - a, hi - lo, t, r) : K.balok(m, x0 + c - t / 2, lo, z0 + a, t, hi - lo, b - a, r); };
    const buk = [...def.bukaan].sort((a, c) => a.di - c.di);
    const bidang = (m, a0, b0, lo0, hi0, t, o) => {
      let s = a0;
      for (const b of buk) { const e = b.di + b.lebar, p = Math.max(b.di, a0), q = Math.min(e, b0); if (q <= p) continue; bl(m, s, p, lo0, hi0, t, o); bl(m, p, q, lo0, Math.min(b.bawah, hi0), t, o); bl(m, p, q, Math.max(b.atas, lo0), hi0, t, o); s = q; }
      bl(m, s, b0, lo0, hi0, t, o);
    };
    bidang('plester', -u0, L + u1, dasar, H, T, 0);
    if (cut) { let s = -u0; for (const b of buk) { if (b.atas > H && b.bawah < H) { bl2(s, b.di); s = b.di + b.lebar; } } bl2(s, L + u1); }
    function bl2(a, b) { if (b - a < 0.01) return; dt ? K.balok('potong', x0 + a, H, z0 - T / 2 - 0.002, b - a, 0.012, T + 0.004) : K.balok('potong', x0 - T / 2 - 0.002, H, z0 + a, T + 0.004, 0.012, b - a); }
    for (const l of def.lapis || []) { const t = l.tebal || 0.035; bidang(l.bahan, l.a, l.b, l.bawah ?? 0, l.atas ?? HD, t, l.sisi * (T / 2 + t / 2) * (def.luar ? 1 : 1)); }
    if (!def.luar) bidang('putih', 0, L, 0, 0.09, T + 0.024, 0); else bidang('putih', T, L - T, 0, 0.09, 0.012, -(T / 2 + 0.006));
    for (const b of buk) {
      const e = b.di + b.lebar, km = 'kusen';
      if (b.jenis === 'jendela' || b.jenis === 'kaca') {
        const f = 0.05, n = Math.max(1, Math.round(b.lebar / 0.85)), dl = 0.09;
        bl(km, b.di, b.di + f, b.bawah, b.atas, dl); bl(km, e - f, e, b.bawah, b.atas, dl); bl(km, b.di, e, b.atas - f, b.atas, dl); bl(km, b.di, e, b.bawah, b.bawah + f, dl);
        for (let i = 1; i < n; i++) { const q = b.di + (b.lebar * i) / n; bl(km, q - 0.03, q + 0.03, b.bawah, b.atas, 0.06); }
        bl('kaca', b.di + f, e - f, b.bawah + f, b.atas - f, 0.012);
        if (b.jenis === 'jendela' && b.bawah > 0.3) bl('beton', b.di - 0.05, e + 0.05, b.bawah - 0.05, b.bawah, T + 0.12, 0.05);
        if (b.jenis === 'kaca') bl('hitam', b.di + b.lebar / 2 - 0.08, b.di + b.lebar / 2 - 0.055, 0.85, 1.25, 0.12);
        if (b.bingkai) { const p = b.bingkai, o = T / 2 + p / 2, t = 0.06; bl(km, b.di - t, b.di, b.bawah - t, b.atas + t, p, o); bl(km, e, e + t, b.bawah - t, b.atas + t, p, o); bl(km, b.di, e, b.atas, b.atas + t, p, o); bl(km, b.di, e, b.bawah - t, b.bawah, p, o); }
        if (!cut && def.luar && b.lebar >= 1 && b.bawah < 1.05 && !b.tanpaGorden) {
          const y1 = Math.min(b.atas + 0.16, HD - 0.05), dalam = -lua * (T / 2 + 0.09), lb = b.lebar * 0.2 + 0.12;
          bl('hitam', b.di - 0.16, e + 0.16, y1, y1 + 0.025, 0.025, -(T / 2 + 0.09));
          for (const a of [b.di - 0.14, e + 0.14 - lb]) {
            const n2 = 48, g = new THREE.PlaneGeometry(lb, y1 - 0.03, n2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / lb) * 44) * 0.028); g.computeVertexNormals(); g.translate(a + lb / 2, 0.03 + (y1 - 0.03) / 2, 0);
            K.tambah('tirai', g, dt ? new THREE.Matrix4().makeTranslation(x0, 0, z0 + dalam) : new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x0 + dalam, 0, z0));
          }
        }
      } else if (b.jenis === 'gulung') { for (let y = 0; y < b.atas - 0.01; y += 0.1) bl('besi', b.di, e, y + 0.008, y + 0.1, 0.035); bl(km, b.di - 0.05, b.di, 0, b.atas, 0.1, 0.03); bl(km, e, e + 0.05, 0, b.atas, 0.1, 0.03); bl(km, b.di - 0.05, e + 0.05, b.atas, b.atas + 0.05, 0.1, 0.03); }
      else if (b.jenis === 'pintu') {
        for (const [p, q] of [[b.di, b.di + 0.035], [e - 0.035, e]]) bl('kayuTua', p, q, 0, b.atas, T + 0.03); bl('kayuTua', b.di, e, b.atas - 0.035, b.atas, T + 0.03);
        if (def.luar) { const n = Math.round(b.lebar / 0.1); for (let i = 0; i < n; i++) { const w = (b.lebar - 0.07) / n; bl('kayuTua', b.di + 0.035 + w * i + 0.002, b.di + 0.035 + w * (i + 1) - 0.002, 0.01, b.atas - 0.04, 0.05); } bl('kuningan', e - 0.16, e - 0.135, 0.75, 1.65, 0.025, 0.06); }
        else {
          const lw = b.lebar - 0.08, h = Math.min(b.atas - 0.04, H), px = b.di + 0.04;
          const P = (m, a, w, y, hh, o, t) => { if (y >= H) return; hh = Math.min(hh, H - y); dt ? K.balok(m, x0 + px + o, y, z0 + a, t, hh, w) : K.balok(m, x0 + a, y, z0 + px + o, w, hh, t); };
          P('kayu', 0, lw, 0.01, h - 0.01, 0, 0.038); P('hitam', lw - 0.1, 0.045, 1.02, 0.02, -0.035, 0.108); for (const y of [0.5, 1.1, 1.7]) P('kayuTua', 0.05, lw - 0.1, y, 0.008, -0.002, 0.042);
        }
      }
    }
  }

  // ---------- bangun rumah dari data ----------
  let kotor = true, hidup = true;
  const model = new THREE.Group(), atlas = new Atlas(), barang = []; scene.add(model);
  const alasBarang = (L, q) => L.perabot.find((o) => DUDUK.includes(o.jenis) && Math.abs(q.x - o.x) <= (o.putar % 2 ? o.d : o.w) / 2 + 0.03 && Math.abs(q.z - o.z) <= (o.putar % 2 ? o.w : o.d) / 2 + 0.03);
  const dasarBarang = (L, q) => { const a = ['layar', 'suara', 'hiasan'].includes(q.jenis) && alasBarang(L, q); if (!a) return 0; const t = pilihan(a, tukar[a.id])?.t; return t === undefined ? 0.8 : t; }; // null = tempatnya tidak ada lagi
  // satu barang dari bentuk parametrik; Kt(y) menentukan kumpulan untuk bagian setinggi y
  function bentuk(q, o, Kt, dasar = 0) {
    if (o && !o.p && !PERABOT[o.m === 'kasur' ? 'kasur' : golongan(q)]) return;
    const jn = o?.p || golongan(q) || q.jenis; if (o?.id === 'kosong' || !PERABOT[jn]) return;
    const tengah = ['lampu', 'layar', 'suara', 'hiasan'].includes(jn), ganti = (m, asal) => { const w = o?.warna || {}; return w[m] || (asal ? w[asal] || asal : m); };
    const M = new THREE.Matrix4().makeRotationY((q.putar * Math.PI) / 2).setPosition(q.x, 0.014 + dasar, q.z), mm = tengah ? M : M.clone().multiply(new THREE.Matrix4().makeTranslation(-q.w / 2, 0, -q.d / 2));
    PERABOT[jn]({
      ganti, b: (m, x, y, z, w, h, d, r) => Kt(y).balok(ganti(m), x, y, z, w, h, d, r, mm), s: (m, x, y, z, a, b, h) => Kt(y).silinder(ganti(m), x, y, z, a, b, h, mm),
      g: (m, x, y, z, r) => { const e = new THREE.SphereGeometry(r, 16, 12); e.translate(x, y, z); Kt(y).tambah(ganti(m), e, mm); },
      c: (m, x, y, z, r, h, sx) => { const e = new THREE.CylinderGeometry(r, r, h, 32); sx ? e.rotateZ(Math.PI / 2) : e.rotateX(Math.PI / 2); e.translate(x, y, z); Kt(y).tambah(ganti(m), e, mm); },
      t: (m, x, y, z, r, s) => { const e = new THREE.TorusGeometry(r, s, 10, 28); e.rotateY(Math.PI / 2); e.translate(x, y, z); Kt(y).tambah(m, e, mm); },
      daun: (j, x, y, z, r) => TANAM[j](Kt(y), q.x + x, y + 0.014 + dasar, q.z + z, r, dadu(11)),
    }, q.w, q.d, { ...q, dasar }, o);
  }
  const lt = [], R = dadu(7);
  const bagian = (K, e, y = 0) => {
    if (e.jenis === 'kisi') { const [k, w] = e.arah === 'z' ? ['z', 'd'] : e.arah === 'y' ? ['y', 'h'] : ['x', 'w']; for (let i = 0; i * e.jarak <= e[w] - e.tebal + 1e-6; i++) { const q = { ...e, [k]: e[k] + i * e.jarak, [w]: e.tebal }; K.balok(e.bahan, q.x, y + q.y, q.z, q.w, q.h, q.d); } }
    else if (e.jenis === 'silinder') K.silinder(e.bahan, e.x, y + e.y, e.z, e.r, e.r2 || e.r, e.h);
    else K.balok(e.bahan, e.x, y + e.y, e.z, e.w, e.h, e.d, e.sudut || 0);
  };
  rumah.lantai.forEach((L, i) => {
    const g = new THREE.Group(), isi = new THREE.Group(), penuh = new THREE.Group(), cut = new THREE.Group(), Ki = new Kumpulan(alias, atlas), Kp = new Kumpulan(alias, atlas), Kc = new Kumpulan(alias, atlas), Kb = new Kumpulan(alias), Kbt = new Kumpulan(alias);
    g.position.y = i * FF;
    for (const [x, z, w, d] of L.pelat) { Ki.balok('plester', x, -0.2, z, w, 0.2, d); Ki.balok('ubin', x, 0, z, w, 0.008, d); }
    for (const r of L.ruang) Ki.balok(r.lantai || LANTAI[r.jenis], r.x, 0, r.z, r.w, 0.014, r.d);
    for (const w of L.dinding) { const ds = i && w.luar ? -0.2 : 0; dinding(Kp, w, HD, false, ds, L.dinding); dinding(Kc, w, POTONG, true, ds, L.dinding); }
    for (const [[ax, az], [bx, bz], jenis] of L.pagar) {
      const dx = bx - ax, dz = bz - az, P = Math.max(dx, dz), pada = (m, s, e, y, h, t, r) => (dx > dz ? Ki.balok(m, ax + s, y, az - t / 2, e - s, h, t, r) : Ki.balok(m, ax - t / 2, y, az + s, t, h, e - s, r));
      pada('hitam', 0, P, 0.92, 0.035, 0.05);
      if (jenis === 'kaca') { pada('hitam', 0, P, 0.02, 0.05, 0.05); const n = Math.max(1, Math.round(P / 1.3)); for (let k = 0; k < n; k++) pada('kaca', (P / n) * k + 0.02, (P / n) * (k + 1) - 0.02, 0.07, 0.85, 0.014); for (let k = 0; k <= n; k++) pada('hitam', Math.max(0, (P / n) * k - 0.018), Math.min(P, (P / n) * k + 0.018), 0.02, 0.9, 0.04); }
      else for (let k = 0, n = Math.round(P / 0.11); k <= n; k++) pada('hitam', Math.max(0, (P * k) / n - 0.007), Math.min(P, (P * k) / n + 0.007), 0, 0.92, 0.014);
    }
    for (const q of L.perabot) { if (!gulir && golongan(q)) barang.push({ q, i }); else bentuk(q, pilihan(q, tukar[q.id]), (y) => (y >= 1.3 || GANTUNG.has(q.jenis) ? Kbt : Kb), dasarBarang(L, q)); }
    if (rumah.tangga.dariLantai === i) {
      const t = rumah.tangga, n = t.anak - 1, tr = (t.zBawah - t.zAtas) / n, r = FF / t.anak, sud = Math.atan2(r, tr), pj = Math.hypot(r * n, tr * n);
      for (let k = 0; k < n; k++) Ki.balok('kayu', t.x, r * (k + 1) - 0.05, t.zBawah - tr * (k + 1) - 0.01, t.w, 0.05, tr + 0.025, 0.006);
      const miring = (m, x, y, w, h, l = pj) => { const g2 = new THREE.BoxGeometry(w, h, l); const M = new THREE.Matrix4().makeRotationX(sud).setPosition(x, y + (r * n) / 2, (t.zBawah + t.zAtas) / 2); Ki.tambah(m, g2, M); };
      miring('hitam', t.x + 0.05, -0.02, 0.03, 0.2); miring('hitam', t.x + t.w - 0.05, -0.02, 0.03, 0.2); miring('hitam', t.x + t.w - 0.02, 1.02, 0.045, 0.035);
      for (let k = 0; k < n; k++) for (const f of [0.25, 0.75]) Ki.balok('hitam', t.x + t.w - 0.027, r * (k + 1), t.zBawah - tr * (k + f) - 0.007, 0.014, 1.02 - r * (1 - f), 0.014);
    }
    for (const e of L.fasad || []) bagian(e.tetap ? Ki : Kp, e);
    if (i === 0) for (const [x, z] of rumah.tiang) Kp.balok('kusen', x - 0.05, 0, z - 0.05, 0.1, FF - 0.2, 0.1);
    // lampu tanam di plafon
    for (const r of L.ruang) if (r.jenis !== 'luar' && r.jenis !== 'garasi') { const a = Math.max(1, Math.round(r.w / 1.7)), b = Math.max(1, Math.round(r.d / 1.9)); for (let p = 0; p < a; p++) for (let q = 0; q < b; q++) { const x = r.x + (r.w * (p + 0.5)) / a, z = r.z + (r.d * (q + 0.5)) / b; if (i === 0 && x < 1 && z > 0.9 && z < 5) continue; Kp.silinder('putih', x, HD - 0.012, z, 0.065, 0.065, 0.011); Kp.silinder('lampu', x, HD - 0.016, z, 0.045, 0.045, 0.006); } }
    Ki.jadi(isi); Kp.jadi(penuh); Kc.jadi(cut); [isi, penuh, cut].forEach((k, n) => { k.name = `lt${i}-${['isi', 'penuh', 'potong'][n]}`; k.traverse((o) => { o.userData.bangunan = true; }); }); const tetap = new THREE.Group(), tinggi = new THREE.Group(); Kb.jadi(tetap); Kbt.jadi(tinggi); for (const k of [tetap, tinggi]) k.traverse((o) => { o.userData.bangunan = true; }); g.add(isi, penuh, cut, tetap, tinggi); model.add(g); lt.push({ g, penuh, cut, tinggi });
  });

  // ---------- atap ----------
  const atap = new THREE.Group();
  {
    const K = new Kumpulan(alias, atlas), A = rumah.atap, W = rumah.lebar, D = rumah.panjang, y0 = (rumah.lantai.length - 1) * FF + HD;
    const bidang = (m, p, uv) => { const g = new THREE.BufferGeometry(), id = p.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]; g.setAttribute('position', new THREE.Float32BufferAttribute(id.flatMap((k) => p[k]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(id.flatMap((k) => uv[k]), 2)); g.computeVertexNormals(); K.tambah(m, g, null, false); };
    // Genteng keping demi keping di atas bidang atap p-q (tepi bawah) dan s-r (tepi atas). Baris bergeser setengah keping.
    const rupa = { genteng: ['gentengBeton', 0.33, 0.34], gentengMerah: ['gentengTanah', 0.24, 0.3] }[alias.genteng || 'genteng'], dg = dadu(23);
    const genteng = (p, q, r, s) => {
      const P0 = V(...p), Q0 = V(...q), R0 = V(...r), S0 = V(...s), U = Q0.clone().sub(P0).normalize(), Nn = U.clone().cross(S0.clone().sub(P0)).normalize(); if (Nn.y < 0) Nn.negate();
      const W0 = Nn.clone().cross(U).normalize(); if (W0.y < 0) W0.negate(); const L = R0.clone().sub(Q0).dot(W0), a1 = S0.clone().sub(P0).dot(U), b0 = Q0.clone().sub(P0).dot(U), b1 = R0.clone().sub(P0).dot(U), kanan = U.clone().cross(W0).dot(Nn) > 0;
      if (!rupa) { for (let x = 0.4; x < b0; x += 0.45) { const v0 = 0, v1 = L; const g = new THREE.BoxGeometry(0.03, 0.05, v1 - v0); g.applyMatrix4(new THREE.Matrix4().makeBasis(U, Nn, U.clone().cross(Nn)).setPosition(P0.clone().addScaledVector(U, x).addScaledVector(W0, L / 2).addScaledVector(Nn, 0.02))); K.tambah('genteng', g); } return; }
      const [nm, lb, tg] = rupa, ombak = nm === 'gentengTanah', n = ombak ? 6 : 1, isi = [0, 1, 2, 3].map(() => ({ p: [], n: [], u: [] }));
      const titik = (x, v, h) => P0.clone().addScaledVector(U, x).addScaledVector(W0, v).addScaledVector(Nn, h);
      for (let k = 0, v = -0.03; v < L - 0.03; k++, v += tg) {
        const v1 = Math.min(v + tg * 1.12, L), f = Math.max(0, Math.min(1, (v + tg / 2) / L)), lo = a1 * f, hi = b0 + (b1 - b0) * f;
        for (let x = lo - (ombak ? 0 : (k % 2) * lb * 0.5); x < hi - 0.01; x += lb) {
          const xa = Math.max(lo, x) + 0.003, xb = Math.min(hi, x + lb) - 0.003; if (xb - xa < 0.02) continue; const t = isi[Math.floor(dg() * 4)], ang = 0.03 + dg() * 0.004, du = dg() * 2, dv = dg() * 2;
          const lk = (z) => (ombak ? 0.034 * (0.5 - 0.5 * Math.cos(((z - x) / lb) * 2 * Math.PI)) : 0), nr = (z) => (ombak ? Nn.clone().addScaledVector(U, -((0.034 * Math.PI) / lb) * Math.sin(((z - x) / lb) * 2 * Math.PI)).normalize() : Nn);
          const muka = (A4, N4, uv) => { for (const i of kanan ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { t.p.push(...A4[i].toArray()); t.n.push(...N4[i].toArray()); t.u.push(...uv[i]); } }, W1 = W0.clone().negate();
          for (let i = 0; i < n; i++) {
            const c = xa + ((xb - xa) * i) / n, d = xa + ((xb - xa) * (i + 1)) / n, a = titik(c, v, ang + lk(c)), b = titik(d, v, ang + lk(d)), e = titik(d, v1, 0.006 + lk(d)), g = titik(c, v1, 0.006 + lk(c));
            muka([a, b, e, g], [nr(c), nr(d), nr(d), nr(c)], [[c + du, dv], [d + du, dv], [d + du, dv + v1 - v], [c + du, dv + v1 - v]]);
            muka([titik(c, v, ombak ? ang + lk(c) - 0.016 : 0), titik(d, v, ombak ? ang + lk(d) - 0.016 : 0), b, a], [W1, W1, W1, W1], [[c + du, dv], [d + du, dv], [d + du, dv + 0.03], [c + du, dv + 0.03]]);
          }
        }
      }
      isi.forEach((t, i) => { if (!t.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2)); K.tambah(nm + i, g, null, false); });
    };
    // nok: genteng bubungan setengah tabung, bertumpuk sepanjang garis p-q
    const nok = (p, q, rj) => { if (!rupa) return; const a = V(...p), b = V(...q), d = b.clone().sub(a), J = d.length(), n = Math.max(1, Math.round(J / 0.34)), at = d.clone().normalize(), sm = V(0, 1, 0).cross(at).normalize(), ts = at.clone().cross(sm).normalize(), kiri = sm.clone().negate(); for (let k = 0; k < n; k++) { const g = new THREE.CylinderGeometry(rj * 0.94, rj * 1.06, (J / n) * 1.1, 12, 1, false, -Math.PI / 2, Math.PI); g.applyMatrix4(new THREE.Matrix4().makeBasis(kiri, at, ts)); g.translate(...a.clone().addScaledVector(at, (J / n) * (k + 0.5)).toArray()); K.tambah(rupa[0] + (k % 4), g); } };
    if (A.jenis !== 'datar') K.balok('plester', 0, y0, 0, W, 0.05, D);
    if (A.jenis === 'pelana') {
      const px = A.puncakX, n = A.naik, zb = -A.belakang, zf = D + A.depan, tb = 0.17;
      for (const [xe, s] of [[-A.samping, 1], [W + A.samping, -1]]) {
        const kj = n / (s > 0 ? px : W - px), ye = y0 - kj * A.samping, yp = y0 + n, L = Math.hypot(px - xe, yp - ye), P = zf - zb, nx = (-(yp - ye) * s) / L * tb, ny = (Math.abs(px - xe) / L) * tb, up = tb / (Math.abs(px - xe) / L);
        const a = [xe, ye, zb], b = [xe, ye, zf], c = [px, yp, zf], d = [px, yp, zb], a2 = [xe + nx, ye + ny, zb], b2 = [xe + nx, ye + ny, zf], c2 = [px, yp + up, zf], d2 = [px, yp + up, zb], bal = (q) => (s > 0 ? q : [...q].reverse());
        bidang('genteng', bal([a2, b2, c2, d2]), bal([[0, 0], [P, 0], [P, L], [0, L]])); genteng(a2, b2, c2, d2); bidang('papan', bal([d, c, b, a]), bal([[0, L], [P, L], [P, 0], [0, 0]].map(([u, v]) => [v, u])));
        const uk = [[0, 0], [1, 0], [1, 0.2], [0, 0.2]]; bidang('kusen', bal([a, b, b2, a2]), uk); bidang('kusen', bal([b, c, c2, b2]), uk); bidang('kusen', bal([d, a, a2, d2]), uk);
        K.balok('kusen', s > 0 ? xe - 0.1 : xe, ye + 0.02, zb, 0.1, 0.11, P);
      }
      K.balok('kusen', px - 0.09, y0 + n + 0.16, zb, 0.18, 0.05, zf - zb, 0.02); nok([px, y0 + n + 0.14, zb], [px, y0 + n + 0.14, zf], 0.125);
      for (const [z, m, s] of [[D + T / 2, 'segitiga', 1], [-T / 2, 'plester', -1]]) { const p = [[-T / 2, y0, z], [W + T / 2, y0, z], [px, y0 + n, z]], u = p.map((q) => [q[0], q[1]]); bidang(m, s > 0 ? p : p.reverse(), s > 0 ? u : u.reverse()); }
      if (A.kisi) for (let x = 0.35; x < W; x += 0.32) { const h = x < px ? (n * x) / px : (n * (W - x)) / (W - px); K.balok('papan', x - 0.02, y0, D + T / 2, 0.04, h, 0.05); }
    } else if (A.jenis === 'datar') {
      const o = A.teritis; K.balok('plester', -o, y0, -o, W + 2 * o, 0.26, D + 2 * o + (A.depan || 0)); K.balok('beton', -T / 2, y0 + 0.26, -T / 2, W + T, 0.02, D + T);
      for (const [x, z, w, d] of [[-T / 2, -T / 2, W + T, 0.14], [-T / 2, D + T / 2 - 0.14, W + T, 0.14], [-T / 2, 0, 0.14, D], [W + T / 2 - 0.14, 0, 0.14, D]]) K.balok('plester', x, y0 + 0.26, z, w, 0.22, d);
      K.balok('kusen', -o - 0.01, y0 + 0.19, -o - 0.01, W + 2 * o + 0.02, 0.08, D + 2 * o + (A.depan || 0) + 0.02);
    } else {
      let a = [-A.teritis, -A.teritis, W + A.teritis, D + A.teritis + (A.depan || 0)], y = y0 - 0.12;
      K.balok('papan', a[0], y - 0.04, a[1], a[2] - a[0], 0.05, a[3] - a[1]); K.balok('kusen', a[0] - 0.05, y - 0.02, a[1] - 0.05, a[2] - a[0] + 0.1, 0.14, a[3] - a[1] + 0.1);
      for (const [masuk, kj] of A.tingkat) {
        const i = Math.min(masuk, (a[2] - a[0]) / 2, (a[3] - a[1]) / 2), h = i * kj, b = [a[0] + i, a[1] + i, a[2] - i, a[3] - i], yy = y + 0.12, L = Math.hypot(i, h);
        const S = [[[a[0], a[3]], [a[2], a[3]], [b[2], b[3]], [b[0], b[3]], 0], [[a[2], a[3]], [a[2], a[1]], [b[2], b[1]], [b[2], b[3]], 1], [[a[2], a[1]], [a[0], a[1]], [b[0], b[1]], [b[2], b[1]], 0], [[a[0], a[1]], [a[0], a[3]], [b[0], b[3]], [b[0], b[1]], 1]];
        for (const [p, q, r2, s2] of S) genteng([p[0], yy, p[1]], [q[0], yy, q[1]], [r2[0], yy + h, r2[1]], [s2[0], yy + h, s2[1]]);
        for (const [p, q, r2, s2, sb] of S) bidang('genteng', [[p[0], yy, p[1]], [q[0], yy, q[1]], [r2[0], yy + h, r2[1]], [s2[0], yy + h, s2[1]]], [[p[sb], 0], [q[sb], 0], [r2[sb], L], [s2[sb], L]]);
        for (const [p, q] of [[[a[0], a[1]], [b[0], b[1]]], [[a[2], a[1]], [b[2], b[1]]], [[a[2], a[3]], [b[2], b[3]]], [[a[0], a[3]], [b[0], b[3]]]]) K.batang('genteng', V(p[0], yy + 0.02, p[1]), V(q[0], yy + h + 0.02, q[1]), 0.07, 0.07), nok([p[0], yy + 0.02, p[1]], [q[0], yy + h + 0.02, q[1]], 0.1);
        a = b; y = yy + h - 0.12;
      }
      K.batang('genteng', V(a[0], y + 0.15, a[1]), V(a[2] + 0.001, y + 0.15, a[3] + 0.001), 0.1, 0.1);
    }
    for (const e of A.fasad || []) bagian(K, e, y0);
    K.jadi(atap); atap.name = 'atap'; atap.traverse((o) => { o.userData.bangunan = true; }); model.add(atap);
  }

  // ---------- tapak ----------
  {
    const K = new Kumpulan(alias), t = rumah.tanah, y = -0.2, S = new Kumpulan(), R2 = dadu(21); K.balok('beton', t.x, -0.36, t.z, t.w, 0.12, t.d);
    for (const q of rumah.taman) {
      if (TANAM[q.jenis] && q.r) TANAM[q.jenis](K, q.x, (q.y ?? y) + 0.02, q.z, q.r, R2);
      else if (q.jenis === 'permukaan') { K.balok(q.bahan, q.x, -0.24, q.z, q.w, 0.24 + y + (q.naik || 0.02), q.d); if (q.bahan === 'rumput') TANAM.rumput(K, q, y + 0.02, R2); }
      else bagian(K, q);
    }
    K.jadi(model);
    const jl = t.z + t.d, lebar = 60, bd = (m, z, d, yy) => { const g = new THREE.PlaneGeometry(lebar, d); g.rotateX(-Math.PI / 2); g.translate(cx, yy, z + d / 2); S.tambah(memudar(m, cx, cz + 1.5, 10, 21), g); };
    bd('plester', -30, 30 + jl, -0.365); bd('beton', jl, 1.3, -0.34); bd('aspal', jl + 1.3, 30, -0.4);
    const tepi = new THREE.BoxGeometry(lebar, 0.12, 0.14); tepi.translate(cx, -0.37, jl + 1.3); S.tambah(memudar('beton', cx, cz + 1.5, 10, 21), tepi);
    S.jadi(model, false);
  }
  atlas.susun(); model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.geometry.attributes.uv1) o.geometry.attributes.uv1.needsUpdate = true; } });
  // ---------- barang yang bisa ditukar ----------
  const bebas = (g) => g.traverse((o) => { if (o.isMesh && !o.userData.pinjam) o.geometry.dispose(); });
  async function pasang(b) {
    const { i } = b, L = rumah.lantai[i], o = pilihan(b.q, tukar[b.q.id]); let q = b.q;
    if (q.jenis === 'hiasan') { const a = alasBarang(L, q), m = a && pilihan(a, tukar[a.id])?.muat; if (m) q = { ...q, x: a.x + (q.x - a.x) * m, z: a.z + (q.z - a.z) * m }; }
    const putaran = (b.urut = (b.urut || 0) + 1), tinggi = dasarBarang(L, b.q), dasar = tinggi || 0, baru = new THREE.Group(); let ganti = null;
    if (tinggi === null) ganti = baru; else if (o.m) {
      try {
        const kasur = o.m === 'kasur', asal = await ambilModel(kasur ? (q.w > 1.45 ? 'kasur-dobel' : 'kasur-tunggal') : o.m); if (!hidup || b.urut !== putaran) return;
        const g = asal.clone(), s = o.s || (o.lebar ? Math.min(1, q.w / o.lebar + 0.02) : 1); g.scale.set(kasur ? q.w / (q.w > 1.45 ? 1.6 : 1.2) : s, o.sy || s, s);
        const h = new THREE.Group(); h.add(g); h.rotation.y = ((q.putar + (o.r || 0)) * Math.PI) / 2; h.position.set(q.x, (o.gantung ? HD - o.gantung * s : o.y || 0) + (o.gantung ? 0 : 0.014) + dasar, q.z);
        h.traverse((e) => { if (e.isMesh) { e.userData.pinjam = true; const n = e.material.name; if (n.startsWith('B:')) { const m = n.slice(2).split('.')[0]; e.material = B(o.warna?.[m] || m); } e.castShadow = e.receiveShadow = true; } }); baru.add(h); ganti = h;
      } catch { /* model gagal dimuat: pakai bentuk sederhana di bawah */ }
    }
    if (!ganti) { const K = new Kumpulan(alias); bentuk(q, o, () => K, dasar); K.jadi(baru); }
    if (b.g) { b.g.removeFromParent(); bebas(b.g); }
    // tanaman rimbun digeser supaya daunnya tidak menembus dinding
    if (q.jenis === 'tanaman') { const r = L.ruang.find((e) => q.x >= e.x && q.x <= e.x + e.w && q.z >= e.z && q.z <= e.z + e.d); if (r) { const k = new THREE.Box3().setFromObject(baru), geser = (a, z, lo, hi) => (z - a > hi - lo ? 0 : Math.max(0, lo - a) + Math.min(0, hi - z)); if (!k.isEmpty()) { baru.position.x = geser(k.min.x, k.max.x, r.x + 0.09, r.x + r.w - 0.09); baru.position.z = geser(k.min.z, k.max.z, r.z + 0.09, r.z + r.d - 0.09); } } }
    baru.userData.barang = q.id; baru.traverse((e) => { e.frustumCulled = true; }); b.g = baru; (GANTUNG.has(q.jenis) ? lt[i].tinggi : lt[i].g).add(baru); kotor = true; tandaiBarang();
  }
  const kotakPilih = new THREE.Box3Helper(new THREE.Box3(), 0xffc933); kotakPilih.visible = false; scene.add(kotakPilih); let terpilih = null;
  function tandaiBarang() { const b = barang.find((e) => e.q.id === terpilih); kotakPilih.visible = !!b?.g?.children.length; if (kotakPilih.visible) { b.g.updateWorldMatrix(true, true); kotakPilih.box.setFromObject(b.g).expandByScalar(0.03); } kotor = true; }
  const puncak = new THREE.Box3().setFromObject(atap).max.y; // rumah lebih tinggi → kamera lebih mundur

  // ---------- kamera ----------
  const ctl = new OrbitControls(cam, kanvas);
  ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.maxPolarAngle = 1.52; ctl.minDistance = 5; ctl.maxDistance = 60; ctl.enablePan = !gulir;
  if (gulir) { ctl.enableZoom = false; kanvas.style.touchAction = 'pan-y'; }
  let ruangEnv = null, kunciEnv = '-', matang = false;
  const S = { lantai: 'utuh', mode: 'maket', ruang: null, yaw: 0, pitch: 0 };
  let jarum = [], onPos = null, lebarK = 0, tinggiK = 0;

  function bingkai() {
    const utuh = S.lantai === 'utuh', y = utuh ? puncak * 0.36 : S.lantai * FF + 0.3, asp = cam.aspect * (1 - geser), fov = utuh ? 26 : 30;
    const jauh = (utuh ? 27.5 * Math.max(0.9, puncak / 8.7) : 24.5) * Math.max(1, (utuh ? 1.28 : 1.02) / asp);
    cam.fov = fov; ctl.target.set(cx + (utuh ? 0.2 : 0), y, cz + (utuh ? 1.4 : 0.7));
    if (S.mode === 'atas') { cam.position.set(cx, y + jauh * 1.02, cz + 0.71); ctl.enableRotate = false; }
    else { const v = utuh ? [0.62, 0.2, 1] : [0.35, 1.15, 0.75], n = Math.hypot(...v); cam.position.copy(ctl.target).add(V(...v).multiplyScalar(jauh / n)); ctl.enableRotate = true; }
    ctl.update();
  }
  function terapkan(gantiKamera = true) {
    const masuk = S.mode === 'masuk', utuh = S.lantai === 'utuh';
    lt.forEach((l, i) => { l.g.visible = masuk || utuh || i <= S.lantai; const p = !masuk && !utuh && i === S.lantai; l.cut.visible = p; l.penuh.visible = l.tinggi.visible = !p; });
    atap.visible = masuk || utuh; ctl.enabled = !masuk;
    if (gantiKamera) {
      if (masuk) {
        const i = S.lantai, r = rumah.lantai[i].ruang.find((q) => q.id === S.ruang) || rumah.lantai[i].ruang[1], bd = r.kam;
        S.ruang = r.id; cam.fov = cam.aspect < 0.8 ? 78 : 62;
        if (bd) { cam.position.set(bd[0], i * FF + (bd[4] || 1.5), bd[1]); S.yaw = Math.atan2(cam.position.x - bd[2], cam.position.z - bd[3]); }
        else { const m = r.d >= r.w; cam.position.set(r.x + (m ? r.w / 2 : r.w * 0.88), i * FF + 1.5, r.z + (m ? r.d * 0.1 : r.d / 2)); S.yaw = m ? Math.PI : Math.PI / 2; }
        S.pitch = -0.13;
      } else bingkai();
    }
    kotor = true;
  }

  // ---------- ketuk dan geser ----------
  const ray = new THREE.Raycaster(); let turun = null, jari = 0;
  const kena = (e) => {
    const b = kanvas.getBoundingClientRect(); lihat(0, 0);
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    return ray.intersectObject(model, true).filter((h) => !['kaca', 'tirai'].includes(h.object.name)).find((h) => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
  };
  kanvas.addEventListener('pointerdown', (e) => { jari++; turun = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, multi: jari > 1 }; });
  const lepas = (e) => {
    jari = Math.max(0, jari - 1);
    if (turun && !turun.multi && e.type === 'pointerup' && onKetuk && Math.hypot(e.clientX - turun.x0, e.clientY - turun.y0) < 8) {
      const h = kena(e);
      if (h) {
        const q = h.point, lantai = S.lantai === 'utuh' ? Math.max(0, Math.min(rumah.lantai.length - 1, Math.floor((q.y + 0.1) / FF))) : S.lantai, r = ruangDi(rumah, lantai, q.x, q.z);
        let g = h.object; while (g && !g.userData.barang) g = g.parent; onKetuk({ barang: g?.userData.barang || null, pos: [q.x, q.y, q.z].map((n) => +n.toFixed(2)), lantai, ruang: r ? r.nama : 'Bagian luar' });
      }
    }
    turun = null;
  };
  kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas);
  kanvas.addEventListener('pointermove', (e) => {
    if (!turun || S.mode !== 'masuk') return;
    S.yaw += (e.clientX - turun.x) * 0.005; S.pitch = Math.max(-1.2, Math.min(1.1, S.pitch + (e.clientY - turun.y) * 0.005)); turun.x = e.clientX; turun.y = e.clientY; kotor = true;
  });
  muat.kabar = () => { if (hidup) { kotor = true; kunciEnv = ''; } };
  ctl.addEventListener('change', () => { kotor = true; });

  // ---------- gambar ----------
  const opsi = { type: THREE.HalfFloatType, depthBuffer: false }, rtDasar = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }), rtContoh = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  let rtA = new THREE.WebGLRenderTarget(1, 1, opsi), rtB = new THREE.WebGLRenderTarget(1, 1, opsi);
  const aduk = new FullScreenQuad(adukan()), cetak = new FullScreenQuad(cetakan());
  function lihat(jx, jy) { cam.setViewOffset(lebarK, tinggiK, -geser * lebarK * 0.5 + jx, jy, lebarK, tinggiK); }
  const ukur = () => {
    const w = wadah.clientWidth, h = wadah.clientHeight; if (!w || !h || (w === lebarK && h === tinggiK)) return;
    lebarK = w; tinggiK = h; const pr = renderer.getPixelRatio();
    renderer.setSize(w, h, false); for (const r of [rtDasar, rtContoh, rtA, rtB]) r.setSize(Math.round(w * pr), Math.round(h * pr));
    cam.aspect = w / h; if (S.mode !== 'masuk') bingkai(); kotor = true;
  };
  const ro = new ResizeObserver(ukur); ro.observe(wadah);
  const arahSun = (a, b) => { const r = 0.028 * Math.sqrt(a), f = b * 6.283; sun.position.copy(sun.target.position).addScaledVector(V(ARAH.x + r * Math.cos(f), ARAH.y + r * Math.sin(f) * 0.6, ARAH.z - r * Math.cos(f)).normalize(), 32); };
  const tampil = (t) => { const u = cetak.material.uniforms; u.a.value = rtDasar.texture; u.b.value = rtA.texture; u.t.value = t; const m = S.mode === 'masuk' && matang; u.e.value.set(...(m ? [1.55, 1.84, 2.45] : [1.02, 1.02, 1.02])); renderer.setRenderTarget(null); cetak.render(renderer); };
  // Bayangan dari langit hanya milik barang: bayangan bangunan sudah ada di peta cahaya.
  const pelempar = []; let daftarLama = 0;
  const saring = (hanyaBarang) => { for (const o of pelempar) o.castShadow = !hanyaBarang; };
  const um = sun.shadow.updateMatrices;
  sun.shadow.updateMatrices = function (l) { saring(false); um.call(this, l); };
  langit.shadow.updateMatrices = function (l) { saring(matang || S.mode === 'masuk'); um.call(this, l); };
  langit.intensity = 0;
  const gambar = (rt, mode) => {
    const potong = S.mode !== 'masuk' && S.lantai !== 'utuh'; if (!daftarLama) { daftarLama = 1; model.traverse((o) => { if (o.isMesh && o.castShadow && o.userData.bangunan) pelempar.push(o); }); }
    sun.intensity = MATAHARI; C.dkTeduh.value = mode === 'dasar' ? 0.6 : 1.4; C.dkBuka.value = potong ? 0.55 : 0;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); saring(false);
  };
  const campurkan = (n) => { const u = aduk.material.uniforms; u.a.value = rtA.texture; u.b.value = rtContoh.texture; u.t.value = 1 / n; renderer.setRenderTarget(rtB); aduk.render(renderer); [rtA, rtB] = [rtB, rtA]; };
  // Pantulan lantai, cermin, dan logam di dalam ruangan memakai potret ruangan itu sendiri.
  const potret = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), kamKubus = new THREE.CubeCamera(0.05, 80, potret); scene.add(kamKubus);
  function potretRuang() {
    const k = S.mode === 'masuk' ? S.lantai + S.ruang : ''; if (k === kunciEnv) return; kunciEnv = k; C.dkDalam.value = 0; scene.environment = langitEnv;
    if (ruangEnv) { ruangEnv.dispose(); ruangEnv = null; } if (!k || lambat) return;
    kamKubus.position.copy(cam.position); arahSun(0, 0); sun.intensity = MATAHARI; scene.background = warnaLangit; kamKubus.update(renderer, scene); scene.background = null;
    const pm = new THREE.PMREMGenerator(renderer); ruangEnv = pm.fromCubemap(potret.texture); pm.dispose(); scene.environment = ruangEnv.texture; C.dkDalam.value = 1;
  }
  const warnaLangit = new THREE.Color(1.0, 1.08, 1.2);
  let gerak = null; // animasi yang sedang berjalan: rumah terbangun atau menengok pelan
  const lembut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const N = 48; let n = 0, waktu = 0, lambat = false; const v = V(0, 0, 0);
  (function putaran(kini) {
    if (!hidup) return; requestAnimationFrame(putaran);
    if (!lebarK) return ukur();
    gerak?.(kini);
    if (S.mode === 'masuk') cam.rotation.set(S.pitch, S.yaw, 0, 'YXZ'); else ctl.update();
    if (kotor) {
      kotor = false; n = 0; potretRuang(); lihat(0, 0); arahSun(0, 0); langit.position.copy(langit.target.position).add(V(1.5, 32, 2)); gambar(rtDasar, 'dasar'); tampil(0);
      if (onPos) onPos(jarum.map((j) => {
        v.set(...j.pos).project(cam); const tampak = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && (S.lantai === 'utuh' ? S.mode !== 'masuk' : j.lantai === S.lantai);
        return { id: j.id, x: ((v.x + 1) / 2) * wadah.clientWidth, y: ((1 - v.y) / 2) * wadah.clientHeight, tampak };
      })); return;
    }
    if (n >= N || turun || muat.sisa || (lambat && !self.DK_PENUH)) return;
    // perangkat yang terlalu lambat berhenti di gambar cepat
    if (n === 1) waktu = kini; if (n === 5 && kini - waktu > 900 && !self.DK_PENUH) { lambat = true; tampil(0); return; }
    n++;
    const a = (n * 0.7548776662) % 1, b = (n * 0.5698402909) % 1; lihat(a - 0.5, b - 0.5);
    arahSun(a, b);
    const u = (n - 0.5) / N, f = n * 2.399963, r = Math.sqrt(u); langit.position.copy(langit.target.position).add(V(r * Math.cos(f), Math.sqrt(1 - u) + 0.06, r * Math.sin(f)).normalize().multiplyScalar(32));
    gambar(rtContoh, 'contoh'); campurkan(n);
    // urutan spiral dari atas ke cakrawala baru seimbang di akhir, jadi hasilnya dimunculkan perlahan
    const t = n / N; tampil(t * t * (3 - 2 * t));
  })(0);
  barang.forEach(pasang); terapkan(); ukur();
  pakaiCahaya(null); if (rumah.cahaya) muatCahaya(rumah.cahaya).then((d) => { if (!hidup || !d) return; pakaiCahaya(d); matang = true; kunciEnv = ''; kotor = true; });

  return {
    keadaan: S, kanvas, model, scene, barang, atlas,
    selesai: () => !muat.sisa && !kotor && (n >= N || lambat),
    ganti(id) { const b = barang.find((e) => e.q.id === id); if (!b) return; pasang(b); for (const c of barang) if (c !== b && c.i === b.i && ['layar', 'suara', 'hiasan'].includes(c.q.jenis)) pasang(c); },
    titik(id) { const b = barang.find((e) => e.q.id === id), c = new THREE.Box3().setFromObject(b.g).getCenter(V(0, 0, 0)); lihat(0, 0); cam.updateMatrixWorld(); c.project(cam); return [((c.x + 1) / 2) * wadah.clientWidth, ((1 - c.y) / 2) * wadah.clientHeight]; },
    sorot(id) { terpilih = id; tandaiBarang(); },
    atur(o) { Object.assign(S, o); if (S.mode === 'masuk' && S.lantai === 'utuh') S.lantai = 0; terapkan(); },
    // Rumah terbangun: lantai demi lantai turun ke tempatnya, lalu atap, sambil kamera memutar.
    bangun(usai) {
      const bag = [...lt.map((l) => l.g), atap], jeda = 850, lama = 1300; let t0 = 0, t = 0; S.lantai = 'utuh'; S.mode = 'maket'; terapkan();
      const tuju = cam.position.clone().sub(ctl.target), tegak = V(0, 1, 0), dasar = bag.map((g) => g.position.y), henti = () => { bag.forEach((g, i) => { g.position.y = dasar[i]; g.visible = true; }); gerak = null; ctl.enabled = S.mode !== 'masuk'; if (S.lantai === 'utuh') cam.position.copy(ctl.target).add(tuju); kotor = true; usai?.(); };
      ctl.enabled = false; bag.forEach((g) => { g.visible = false; });
      gerak = (kini) => {
        if (muat.sisa && !t0) return; t += Math.min(100, kini - (t0 || kini)); t0 = kini; // langkah dibatasi supaya HP lambat tetap melihat geraknya
        bag.forEach((g, i) => { const a = (t - 400 - i * jeda) / lama; g.visible = a > 0; g.position.y = dasar[i] + (1 - lembut(a)) * (i ? 4.5 : -0.6); });
        cam.position.copy(ctl.target).add(tuju.clone().applyAxisAngle(tegak, (1 - lembut(t / (400 + bag.length * jeda + lama))) * -0.9)); kotor = true;
        if (t > 400 + (bag.length - 1) * jeda + lama + 100) henti();
      };
      return henti;
    },
    // Masuk ruang lalu menengok pelan; berhenti begitu disentuh.
    tengok(lantai, ruang, diam) {
      gerak = null; this.atur({ mode: 'masuk', lantai, ruang }); if (diam) return; const y = S.yaw, lebar = 0.42; let t0 = 0; S.yaw = y - lebar;
      gerak = (kini) => { if (turun) { gerak = null; return; } t0 ||= kini; const t = (kini - t0) / 4200, e = t * t * (3 - 2 * t); S.yaw = y - lebar * (1 - Math.min(1, e)); kotor = true; if (t >= 1) { S.yaw = y; gerak = null; } };
    },
    diam() { gerak = null; },
    jarum(daftar, cb) { jarum = daftar; onPos = cb; kotor = true; },
    hapus() {
      hidup = false; ro.disconnect(); ctl.dispose(); ruangEnv?.dispose(); potret.dispose(); model.traverse((o) => { if (!o.userData.pinjam) o.geometry?.dispose(); });
      for (const r of [rtDasar, rtContoh, rtA, rtB]) r.dispose(); scene.environment.dispose(); renderer.dispose(); renderer.forceContextLoss(); kanvas.remove();
    },
  };
}
