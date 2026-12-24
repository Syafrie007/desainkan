// Pustaka bahan: foto bahan asli (aset/bahan, CC0 Poly Haven) dan beberapa yang dihitung di sini.
// Koordinat UV memakai meter, jadi ukuran ubin, bata, dan papan selalu berskala benar.
import * as THREE from 'three';
import { muatGambar, sinari } from './cahaya.js';

const acak = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
// derau berulang: px, py = banyak petak sebelum berulang
function derau(x, y, px, py, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = mod(ix, px), x1 = mod(ix + 1, px), y0 = mod(iy, py), y1 = mod(iy + 1, py);
  const a = acak(x0, y0, s), b = acak(x1, y0, s), c = acak(x0, y1, s), d = acak(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const lapis = (u, v, px, py, okt, s) => { let a = 0, k = 0.5, t = 0; for (let i = 0; i < okt; i++) { a += derau(u * px, v * py, px, py, s + i) * k; t += k; k *= 0.5; px *= 2; py *= 2; } return a / t; };
const campur = (a, b, t) => a + (b - a) * t;
const warna = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const cw = (a, b, t) => [campur(a[0], b[0], t), campur(a[1], b[1], t), campur(a[2], b[2], t)];
const kali = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// fn(u,v) → [warna, tinggi dalam meter]
function tekstur(N, lebar, tinggi, fn, relief = 1) {
  const rgb = new Uint8Array(N * N * 4), H = new Float32Array(N * N), nor = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, [c, h] = fn((i + 0.5) / N, (j + 0.5) / N);
    for (let q = 0; q < 3; q++) rgb[k * 4 + q] = Math.max(0, Math.min(255, c[q] * 255));
    rgb[k * 4 + 3] = 255; H[k] = h * relief;
  }
  const sx = N / lebar / 2, sy = N / tinggi / 2;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (H[j * N + ((i + 1) % N)] - H[j * N + ((i + N - 1) % N)]) * sx, dy = (H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]) * sy, l = 1 / Math.hypot(dx, dy, 1), k = (j * N + i) * 4;
    nor[k] = (-dx * l * 0.5 + 0.5) * 255; nor[k + 1] = (-dy * l * 0.5 + 0.5) * 255; nor[k + 2] = (l * 0.5 + 0.5) * 255; nor[k + 3] = 255;
  }
  return [rgb, nor].map((d, q) => {
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; t.repeat.set(1 / lebar, 1 / tinggi); if (!q) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  });
}

const RESEP = {
  batu: () => {
    const R = 14, brs = Array.from({ length: R }, (_, r) => { const p = [0]; while (p[p.length - 1] < 0.86) p.push(p[p.length - 1] + 0.1 + acak(p.length, r, 5) * 0.2); return p; });
    return [tekstur(512, 1.8, 1.26, (u, v) => {
      const r = Math.min(R - 1, Math.floor(v * R)), fv = v * R - r, p = brs[r], x = mod(u + acak(r, 1, 6), 1); let k = p.length - 1; while (p[k] > x) k--;
      const kn = p[k + 1] ?? 1, tepi = Math.min(Math.min(fv, 1 - fv) * 0.09, Math.min(x - p[k], kn - x) * 1.8), id = acak(k, r, 8), g = halus(0, 0.012, tepi), n = lapis(u, v, 18, 14, 5, 11);
      const c = cw(cw(warna(0x4a4b4d), warna(0x7d7a74), id), warna(0x8c7a66), acak(k, r, 9) > 0.8 ? 0.45 : 0);
      return [kali(c, (0.66 + n * 0.66) * campur(0.22, 1, g)), g * (0.014 + id * 0.016) + n * 0.014];
    }), 0.88];
  },
  genteng: () => [tekstur(512, 1.32, 1.36, (u, v) => {
    const r = Math.floor(v * 4), fv = v * 4 - r, x = mod(u * 4 + (r % 2) / 2, 4), k = Math.floor(x), fu = x - k, id = acak(k, r, 41), n = lapis(u, v, 20, 20, 4, 43), sela = halus(0.006, 0.022, Math.min(fu, 1 - fu)), bibir = halus(0, 0.05, fv);
    return [kali(cw(warna(0x4b4f55), warna(0x6b6c6d), id), (0.76 + n * 0.42) * campur(0.4, 1, sela) * campur(0.45, 1, bibir)), (1 - fv) * 0.028 * bibir + sela * 0.006 + n * 0.0015];
  }, 1.3), 0.72],
  gentengMerah: () => [tekstur(512, 0.96, 1.2, (u, v) => {
    const r = Math.floor(v * 4), fv = v * 4 - r, x = u * 4, k = Math.floor(x), fu = x - k, id = acak(k, r, 51), n = lapis(u, v, 16, 16, 4, 53), l = Math.sin(fu * Math.PI), bibir = halus(0, 0.06, fv);
    return [kali(cw(warna(0xa24f33), warna(0xc87550), id), (0.7 + n * 0.45) * campur(0.5, 1, bibir) * (0.72 + l * 0.32)), l * 0.045 + (1 - fv) * 0.03 * bibir];
  }), 0.82],
  ubin: () => [tekstur(512, 1.2, 1.2, (u, v) => { const x = u * 2, y = v * 2, i = Math.floor(x), j = Math.floor(y), id = acak(i, j, 101), tepi = Math.min(x - i, i + 1 - x, y - j, j + 1 - y) * 0.6, g = halus(0.0008, 0.0026, tepi), n = lapis(mod(u + id, 1), v, 4, 10, 5, 103); return [kali(cw(warna(0xd9d0c1), warna(0xf1ebdf), n), (0.96 + id * 0.05) * campur(0.68, 1, g)), g * 0.0016]; }), 0.42],
  batuTulis: () => [tekstur(512, 1.2, 1.2, (u, v) => { const y = v * 4, j = Math.floor(y), x = mod(u * 2 + (j % 2) / 2, 2), i = Math.floor(x), id = acak(i, j, 111), tepi = Math.min(Math.min(x - i, i + 1 - x) * 0.6, Math.min(y - j, j + 1 - y) * 0.3), g = halus(0.001, 0.0035, tepi), n = lapis(u, v, 8, 14, 5, 113); return [kali(cw(warna(0x6d7274), warna(0x999b98), n), (0.88 + id * 0.18) * campur(0.6, 1, g)), g * 0.002 + n * 0.0022]; }), 0.55],
  jari: () => [tekstur(256, 0.4, 0.4, (u, v) => { const x = u * 16, i = Math.floor(x), y = mod(v * 4 + acak(i, 0, 121) * 4, 4), j = Math.floor(y), id = acak(i, j, 122), fx = x - i, g = halus(0.0006, 0.002, Math.min(Math.min(fx, 1 - fx) * 0.025, Math.min(y - j, j + 1 - y) * 0.1)); return [kali(cw(warna(0xb9c9c2), warna(0xe3ebe4), id), campur(0.72, 1, g)), g * (0.0016 + 0.0012 * Math.sin(fx * Math.PI))]; }), 0.18],
  marmer: () => [tekstur(256, 1.6, 1.6, (u, v) => { const n = lapis(u, v, 3, 3, 5, 131), t = Math.abs(Math.sin((u * 2 + v + n * 1.7) * 6.2832)); return [cw(warna(0x8f8d8b), warna(0xf2f0ec), halus(0, 0.28, t) * 0.6 + 0.4), 0]; }), 0.18],
  rumput: () => [tekstur(512, 2.4, 2.4, (u, v) => { const n = lapis(u, v, 6, 6, 4, 161), h = derau(u * 200, v * 200, 200, 200, 163); return [kali(cw(warna(0x5c6b3a), warna(0x8b9759), n), 0.55 + h * 0.65), h * 0.012]; }), 1],
  aspal: () => [tekstur(256, 1.2, 1.2, (u, v) => { const n = derau(u * 110, v * 110, 110, 110, 171), m = lapis(u, v, 3, 3, 3, 173); return [kali(warna(0x77787a), 0.78 + n * 0.22 + m * 0.18), n * 0.003]; }), 0.95],
  kerikil: () => [tekstur(256, 0.6, 0.6, (u, v) => {
    const x = u * 22, y = v * 22, i = Math.floor(x), j = Math.floor(y); let d1 = 9, id = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = mod(i + a, 22), q = mod(j + b, 22), d = Math.hypot(x - i - a - acak(p, q, 181), y - j - b - acak(p, q, 182)); if (d < d1) { d1 = d; id = acak(p, q, 183); } }
    const h = Math.sqrt(Math.max(0, 1 - d1 * d1 * 1.5)); return [kali(cw(warna(0xa39a8c), warna(0xe9e4da), id), 0.3 + h * 0.72), h * 0.012];
  }), 0.9],
};

// nama: [lebar foto dalam meter, kekasaran, warna sementara sebelum foto termuat, kuat relief]
const FOTO = { plester: [2, 0.93, 0xf1ece3, 0.35], plesterAbu: [2, 0.92, 0x6f6c68, 0.7], beton: [2.2, 0.8, 0xb4b0a8, 0.8], bata: [1, 0.9, 0xa8674b, 1.2], parket: [1.3, 0.46, 0xbd9268, 0.8], herringbone: [1.4, 0.45, 0xae845c, 0.8], papan: [1.1, 0.6, 0x92694b, 1], dek: [1.1, 0.66, 0x8e6a4c, 1.1], kayu: [1.2, 0.52, 0xc49c70, 0.7], kayuTua: [1.1, 0.45, 0x70492f, 0.7], kain: [0.55, 0.96, 0xdcdcdc, 1.2], beludru: [0.8, 0.8, 0xd6d6d6, 1], kulit: [0.7, 0.42, 0xd2d2d2, 0.9], karpet: [0.7, 1, 0xd4d4d4, 1.6] };
const cacheResep = new Map(), resep = (n) => { if (!cacheResep.has(n)) cacheResep.set(n, RESEP[n]()); return cacheResep.get(n); };
const cacheFoto = new Map();
const ambilFoto = (n) => { if (!cacheFoto.has(n)) cacheFoto.set(n, Promise.all([n, n + '-n'].map((f, q) => muatGambar(`bahan/${f}.webp`).then((g) => { const t = new THREE.Texture(g); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / FOTO[n][0], 1 / FOTO[n][0]); if (!q) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })))); return cacheFoto.get(n); };
function berfoto(m, n, warna) { // warna = pengali untuk foto netral (kain, kulit, karpet)
  const [, , c, k] = FOTO[n]; m.color.set(warna ?? c);
  ambilFoto(n).then(([a, b]) => { m.color.set(warna ?? 0xffffff); if (warna !== undefined) m.color.multiplyScalar(1.32); m.map = a; m.normalMap = b; m.normalScale.set(k, k); m.needsUpdate = true; }).catch(() => {}); return m;
}
const cache = new Map();
function buat(nama) {
  let m;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const foto = (n, w, o) => berfoto(std({ roughness: FOTO[n][1], ...o }), n, w), kain = (c) => foto('kain', c);
  const POLOS = {
    hitam: () => std({ color: 0x24262a, roughness: 0.5, metalness: 0.35 }), logam: () => std({ color: 0xb9bdc1, roughness: 0.28, metalness: 0.9 }), kuningan: () => std({ color: 0xc39a55, roughness: 0.3, metalness: 0.9 }),
    krem: () => foto('plester', 0xe6d3ae), krem2: () => kain(0xd8c9b0), putih2: () => kain(0xf0ece4), kulitTan: () => foto('kulit', 0x9a5f38), beludruBiru: () => foto('beludru', 0x2f4a6b),
    besi: () => std({ color: 0x5b5e61, roughness: 0.55, metalness: 0.3 }), daunTangkai: () => std({ color: 0x5d7538, roughness: 0.8 }), 
    putih: () => std({ color: 0xf6f4ef, roughness: 0.42 }), porselen: () => std({ color: 0xffffff, roughness: 0.12 }), potong: () => std({ color: 0x33363c, roughness: 1 }), layar: () => std({ color: 0x0b0d10, roughness: 0.12 }),
    kaca: () => std({ color: 0xb8d2dc, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 1.6 }), cermin: () => std({ color: 0xe8eef0, roughness: 0.03, metalness: 1 }),
    lampu: () => std({ color: 0xfff1d6, emissive: 0xffdca0, emissiveIntensity: 1.7, roughness: 0.6 }), tembikar: () => std({ color: 0xb8694a, roughness: 0.85 }), pot: () => std({ color: 0xdcd7cd, roughness: 0.8 }), tanahPot: () => std({ color: 0x3b2c22, roughness: 1 }), batang: () => std({ color: 0x7b6450, roughness: 1 }),
    zaitun2: () => std({ color: 0x6f7863, roughness: 0.55 }), terakota: () => std({ color: 0xc4552d, roughness: 0.7 }), tudung: () => std({ color: 0xf4e6cc, emissive: 0xffd9a0, emissiveIntensity: 0.55, roughness: 0.9 }), kainHitam: () => kain(0x2a2b2e), karetSpk: () => std({ color: 0x33343a, roughness: 0.6 }), linen: () => kain(0xe9e2d5), abu: () => kain(0x8f918f), biru: () => kain(0x47607c), bata2: () => kain(0xb96f50), zaitun: () => kain(0x7d8462), tirai: () => { const t = kain(0xf4efe6); t.side = THREE.DoubleSide; t.transparent = true; t.opacity = 0.92; return t; },
    permadani: () => foto('karpet', 0xdccfba), permadani2: () => foto('karpet', 0xa8694f), permadaniAbu: () => foto('karpet', 0x85878a), permadaniBiru: () => foto('karpet', 0x3c5572), sajadah: () => foto('karpet', 0x2c6254),
    krom: () => std({ color: 0xe3e5e8, roughness: 0.1, metalness: 1 }), baja: () => std({ color: 0xb4b7ba, roughness: 0.34, metalness: 0.85 }), bajaTua: () => std({ color: 0x55585c, roughness: 0.5, metalness: 0.5 }), jok: () => foto('kulit', 0x3a2a21), mesinPutih: () => std({ color: 0xf3f3f1, roughness: 0.3 }),
    kacaGelap: () => std({ color: 0x14181d, roughness: 0.05, metalness: 0.3 }), lampuKaca: () => std({ color: 0xf4f4ee, roughness: 0.08 }), lampuMerah: () => std({ color: 0xa01512, roughness: 0.12 }), lampuJingga: () => std({ color: 0xe88a1e, roughness: 0.15 }), plat: () => std({ color: 0x17181a, roughness: 0.45 }), motorPegas: () => std({ color: 0xd0d2d4, roughness: 0.3, metalness: 0.6 }),
    motorHitam: () => std({ color: 0x1c1d20, roughness: 0.2, metalness: 0.2 }), motorKrem: () => std({ color: 0xe9dfc8, roughness: 0.22, metalness: 0.05 }), motorHijau: () => std({ color: 0x5f7f72, roughness: 0.22, metalness: 0.1 }), kulkasMerah: () => std({ color: 0x9c2f26, roughness: 0.25, metalness: 0.1 }),
    ...Object.fromEntries([0x54585e, 0x5f6369, 0x6d6f72, 0x4a4d53].map((c, i) => ['gentengBeton' + i, () => foto('beton', c)])), ...Object.fromEntries([0xb05a3b, 0xc06c49, 0xa04c31, 0xb9653f].map((c, i) => ['gentengTanah' + i, () => foto('beton', c)])),
    motorA: () => std({ color: 0xa92f22, roughness: 0.22, metalness: 0.2 }), motorB: () => std({ color: 0x2b3b57, roughness: 0.22, metalness: 0.2 }), karet: () => std({ color: 0x1b1b1d, roughness: 0.9 }),
    daun: () => std({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide }),
  };
  if (POLOS[nama]) m = POLOS[nama](); else if (FOTO[nama]) m = foto(nama);
  else { const [[map, normalMap], roughness] = resep(nama); m = std({ map, normalMap, roughness }); }
  return m;
}
export function B(nama) { if (cache.has(nama)) return cache.get(nama); const m = buat(nama); m.name = nama; sinari(m, false); cache.set(nama, m); return m; }
// Bahan yang sama untuk bentuk bangunan yang punya peta cahaya. Foto yang termuat belakangan ikut disalin.
export function Bpeta(nama) {
  const kunci = nama + ':peta'; if (cache.has(kunci)) return cache.get(kunci);
  const m = buat(nama); m.name = nama; sinari(m, true); cache.set(kunci, m); return m;
}
// Bahan tanah yang memudar ke latar pada jarak tertentu dari pusat rumah.
export function memudar(nama, cx, cz, r0, r1) {
  const kunci = nama + ':pudar'; if (cache.has(kunci)) return cache.get(kunci);
  const m = buat(nama); m.transparent = true; m.name = kunci;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTanah;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTanah = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTanah;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.a *= 1. - smoothstep(${r0.toFixed(1)}, ${r1.toFixed(1)}, distance(vTanah, vec2(${cx.toFixed(2)}, ${cz.toFixed(2)})));`);
  };
  sinari(m, false); cache.set(kunci, m); return m;
}
export const SERAT = new Set(['kayu', 'kayuTua']);
