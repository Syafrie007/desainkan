// Pustaka bahan: semua tekstur dan relief dihitung di sini, tanpa berkas gambar.
// Koordinat UV memakai meter, jadi ukuran ubin, bata, dan papan selalu berskala benar.
import * as THREE from 'three';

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

const serat = (u, v, a, b, s) => { // serat kayu memanjang ke arah u
  const g = derau(u * 3, v * 5, 3, 5, s) * 1.6, cincin = 0.5 + 0.5 * Math.sin((v * 9 + g * 2.2) * 6.2832), halusan = derau(u * 10, v * 190, 10, 190, s + 3), pori = derau(u * 26, v * 260, 26, 260, s + 5);
  const t = cincin * 0.4 + halusan * 0.42 + lapis(u, v, 4, 18, 3, s + 8) * 0.18;
  return [kali(cw(a, b, t), pori > 0.83 ? 0.86 : 1), -(pori > 0.83 ? 0.0006 : 0) + halusan * 0.0004];
};
const papanan = (N, panjang, lebar, brs, kolom, a, b, celah, s, tegak = false) => tekstur(N, tegak ? brs * lebar : panjang, tegak ? panjang : brs * lebar, (p, q) => {
  const u = tegak ? q : p, v = tegak ? p : q, r = Math.floor(v * brs), geser = acak(r, 7, s), x = mod(u * kolom + geser * kolom, kolom), k = Math.floor(x), fv = v * brs - r, fu = x - k, id = acak(r, k, s + 1);
  const tepi = Math.min(Math.min(fv, 1 - fv) * lebar, Math.min(fu, 1 - fu) * (panjang / kolom)), [c, h] = serat(u, mod(v + id, 1), a, b, s + 10), g = halus(0, celah, tepi);
  return [kali(c, (0.82 + id * 0.3) * campur(0.25, 1, g)), h + g * celah * 0.8];
});

const RESEP = {
  plester: () => [tekstur(256, 1.6, 1.6, (u, v) => { const n = lapis(u, v, 60, 60, 2, 1), b = lapis(u, v, 3, 3, 3, 9); return [kali(warna(0xf3efe7), 0.95 + b * 0.045 + n * 0.02), n * 0.0035]; }), 0.93],
  plesterAbu: () => [tekstur(256, 1.6, 1.6, (u, v) => { const n = lapis(u, v, 60, 60, 2, 21), b = lapis(u, v, 3, 3, 3, 29); return [kali(warna(0x6d6a66), 0.86 + b * 0.25 + n * 0.04), n * 0.0035]; }), 0.92],
  beton: () => [tekstur(512, 2.4, 2.4, (u, v) => { const n = lapis(u, v, 5, 5, 5, 3), p = derau(u * 90, v * 90, 90, 90, 4), sb = Math.min(mod(u * 2, 1), 1 - mod(u * 2, 1), mod(v * 2, 1), 1 - mod(v * 2, 1)); const g = halus(0.001, 0.005, sb); return [kali(warna(0xb8b4ac), (0.8 + n * 0.36) * (p > 0.9 ? 0.86 : 1) * campur(0.6, 1, g)), g * 0.004 - (p > 0.9 ? 0.0015 : 0) + n * 0.001]; }), 0.8],
  batu: () => {
    const R = 14, brs = Array.from({ length: R }, (_, r) => { const p = [0]; while (p[p.length - 1] < 0.86) p.push(p[p.length - 1] + 0.1 + acak(p.length, r, 5) * 0.2); return p; });
    return [tekstur(512, 1.8, 1.26, (u, v) => {
      const r = Math.min(R - 1, Math.floor(v * R)), fv = v * R - r, p = brs[r], x = mod(u + acak(r, 1, 6), 1); let k = p.length - 1; while (p[k] > x) k--;
      const kn = p[k + 1] ?? 1, tepi = Math.min(Math.min(fv, 1 - fv) * 0.09, Math.min(x - p[k], kn - x) * 1.8), id = acak(k, r, 8), g = halus(0, 0.012, tepi), n = lapis(u, v, 18, 14, 5, 11);
      const c = cw(cw(warna(0x4a4b4d), warna(0x7d7a74), id), warna(0x8c7a66), acak(k, r, 9) > 0.8 ? 0.45 : 0);
      return [kali(c, (0.66 + n * 0.66) * campur(0.22, 1, g)), g * (0.014 + id * 0.016) + n * 0.014];
    }), 0.88];
  },
  bata: () => [tekstur(512, 0.92, 0.6, (u, v) => {
    const r = Math.floor(v * 8), fv = v * 8 - r, x = mod(u * 4 + (r % 2) / 2, 4), k = Math.floor(x), fu = x - k, tepi = Math.min(Math.min(fv, 1 - fv) * 0.075, Math.min(fu, 1 - fu) * 0.23), g = halus(0.003, 0.0085, tepi), id = acak(k, r, 31), n = lapis(u, v, 24, 16, 4, 33);
    return [cw(kali(warna(0xb3aca2), 0.85 + n * 0.3), kali(cw(warna(0x8c4a35), warna(0xb56a4b), id), 0.72 + n * 0.5), g), g * 0.007 + n * 0.0035];
  }), 0.9],
  genteng: () => [tekstur(512, 1.32, 1.36, (u, v) => {
    const r = Math.floor(v * 4), fv = v * 4 - r, x = mod(u * 4 + (r % 2) / 2, 4), k = Math.floor(x), fu = x - k, id = acak(k, r, 41), n = lapis(u, v, 20, 20, 4, 43), sela = halus(0.006, 0.022, Math.min(fu, 1 - fu)), bibir = halus(0, 0.05, fv);
    return [kali(cw(warna(0x4b4f55), warna(0x6b6c6d), id), (0.76 + n * 0.42) * campur(0.4, 1, sela) * campur(0.45, 1, bibir)), (1 - fv) * 0.028 * bibir + sela * 0.006 + n * 0.0015];
  }, 1.3), 0.72],
  gentengMerah: () => [tekstur(512, 0.96, 1.2, (u, v) => {
    const r = Math.floor(v * 4), fv = v * 4 - r, x = u * 4, k = Math.floor(x), fu = x - k, id = acak(k, r, 51), n = lapis(u, v, 16, 16, 4, 53), l = Math.sin(fu * Math.PI), bibir = halus(0, 0.06, fv);
    return [kali(cw(warna(0xa24f33), warna(0xc87550), id), (0.7 + n * 0.45) * campur(0.5, 1, bibir) * (0.72 + l * 0.32)), l * 0.045 + (1 - fv) * 0.03 * bibir];
  }), 0.82],
  papan: () => [papanan(512, 2.4, 0.12, 10, 1, warna(0x8a552f), warna(0xc58a55), 0.006, 61, true), 0.62],
  dek: () => [papanan(512, 2.4, 0.14, 10, 1, warna(0x7a5236), warna(0xad7d55), 0.006, 65), 0.7],
  parket: () => [papanan(512, 2.4, 0.18, 9, 2, warna(0xa9794d), warna(0xd9b083), 0.0025, 71), 0.5],
  kayu: () => [tekstur(512, 1.4, 0.7, (u, v) => serat(u, v, warna(0xb0804f), warna(0xd8ad79), 81)), 0.55],
  kayuTua: () => [tekstur(512, 1.4, 0.7, (u, v) => serat(u, v, warna(0x5a3a26), warna(0x8f6242), 91)), 0.5],
  ubin: () => [tekstur(512, 1.2, 1.2, (u, v) => { const x = u * 2, y = v * 2, i = Math.floor(x), j = Math.floor(y), id = acak(i, j, 101), tepi = Math.min(x - i, i + 1 - x, y - j, j + 1 - y) * 0.6, g = halus(0.0008, 0.0026, tepi), n = lapis(mod(u + id, 1), v, 4, 10, 5, 103); return [kali(cw(warna(0xd9d0c1), warna(0xf1ebdf), n), (0.96 + id * 0.05) * campur(0.68, 1, g)), g * 0.0016]; }), 0.42],
  batuTulis: () => [tekstur(512, 1.2, 1.2, (u, v) => { const y = v * 4, j = Math.floor(y), x = mod(u * 2 + (j % 2) / 2, 2), i = Math.floor(x), id = acak(i, j, 111), tepi = Math.min(Math.min(x - i, i + 1 - x) * 0.6, Math.min(y - j, j + 1 - y) * 0.3), g = halus(0.001, 0.0035, tepi), n = lapis(u, v, 8, 14, 5, 113); return [kali(cw(warna(0x6d7274), warna(0x999b98), n), (0.88 + id * 0.18) * campur(0.6, 1, g)), g * 0.002 + n * 0.0022]; }), 0.55],
  jari: () => [tekstur(256, 0.4, 0.4, (u, v) => { const x = u * 16, i = Math.floor(x), y = mod(v * 4 + acak(i, 0, 121) * 4, 4), j = Math.floor(y), id = acak(i, j, 122), fx = x - i, g = halus(0.0006, 0.002, Math.min(Math.min(fx, 1 - fx) * 0.025, Math.min(y - j, j + 1 - y) * 0.1)); return [kali(cw(warna(0xb9c9c2), warna(0xe3ebe4), id), campur(0.72, 1, g)), g * (0.0016 + 0.0012 * Math.sin(fx * Math.PI))]; }), 0.18],
  marmer: () => [tekstur(256, 1.6, 1.6, (u, v) => { const n = lapis(u, v, 3, 3, 5, 131), t = Math.abs(Math.sin((u * 2 + v + n * 1.7) * 6.2832)); return [cw(warna(0x8f8d8b), warna(0xf2f0ec), halus(0, 0.28, t) * 0.6 + 0.4), 0]; }), 0.18],
  kain: () => [tekstur(256, 0.16, 0.16, (u, v) => { const a = Math.sin(u * 32 * 6.2832), b = Math.sin(v * 32 * 6.2832), s = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? a : b, n = lapis(u, v, 20, 20, 3, 141); return [kali([1, 1, 1], 0.8 + s * 0.06 + n * 0.2), s * 0.00035 + n * 0.0003]; }), 0.96],
  karpet: () => [tekstur(256, 0.5, 0.5, (u, v) => { const n = derau(u * 90, v * 90, 90, 90, 151), m = lapis(u, v, 8, 8, 3, 153); return [kali([1, 1, 1], 0.66 + n * 0.24 + m * 0.16), n * 0.004]; }), 1],
  rumput: () => [tekstur(512, 2.4, 2.4, (u, v) => { const n = lapis(u, v, 6, 6, 4, 161), h = derau(u * 200, v * 200, 200, 200, 163); return [kali(cw(warna(0x5c6b3a), warna(0x8b9759), n), 0.55 + h * 0.65), h * 0.012]; }), 1],
  aspal: () => [tekstur(256, 1.2, 1.2, (u, v) => { const n = derau(u * 110, v * 110, 110, 110, 171), m = lapis(u, v, 3, 3, 3, 173); return [kali(warna(0x77787a), 0.78 + n * 0.22 + m * 0.18), n * 0.003]; }), 0.95],
  kerikil: () => [tekstur(256, 0.6, 0.6, (u, v) => {
    const x = u * 22, y = v * 22, i = Math.floor(x), j = Math.floor(y); let d1 = 9, id = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = mod(i + a, 22), q = mod(j + b, 22), d = Math.hypot(x - i - a - acak(p, q, 181), y - j - b - acak(p, q, 182)); if (d < d1) { d1 = d; id = acak(p, q, 183); } }
    const h = Math.sqrt(Math.max(0, 1 - d1 * d1 * 1.5)); return [kali(cw(warna(0xa39a8c), warna(0xe9e4da), id), 0.3 + h * 0.72), h * 0.012];
  }), 0.9],
};

const cache = new Map();
export function B(nama) {
  if (cache.has(nama)) return cache.get(nama);
  let m;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const kain = (c) => { const k = B('kain'); return std({ color: c, map: k.map, normalMap: k.normalMap, roughness: 0.96 }); };
  const POLOS = {
    hitam: () => std({ color: 0x24262a, roughness: 0.5, metalness: 0.35 }), logam: () => std({ color: 0xb9bdc1, roughness: 0.28, metalness: 0.9 }), kuningan: () => std({ color: 0xc39a55, roughness: 0.3, metalness: 0.9 }),
    krem: () => { const k = B('plester'); return std({ color: 0xf6e6c6, map: k.map, normalMap: k.normalMap, roughness: 0.93 }); },
    besi: () => std({ color: 0x5b5e61, roughness: 0.55, metalness: 0.3 }), daunTangkai: () => std({ color: 0x5d7538, roughness: 0.8 }), 
    putih: () => std({ color: 0xf6f4ef, roughness: 0.42 }), porselen: () => std({ color: 0xffffff, roughness: 0.12 }), potong: () => std({ color: 0x33363c, roughness: 1 }), layar: () => std({ color: 0x0b0d10, roughness: 0.12 }),
    kaca: () => std({ color: 0xb8d2dc, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false, envMapIntensity: 1.6 }), cermin: () => std({ color: 0xe8eef0, roughness: 0.03, metalness: 1 }),
    lampu: () => std({ color: 0xfff1d6, emissive: 0xffdca0, emissiveIntensity: 1.7, roughness: 0.6 }), tembikar: () => std({ color: 0xb8694a, roughness: 0.85 }), pot: () => std({ color: 0xdcd7cd, roughness: 0.8 }), tanahPot: () => std({ color: 0x3b2c22, roughness: 1 }), batang: () => std({ color: 0x7b6450, roughness: 1 }),
    zaitun2: () => std({ color: 0x6f7863, roughness: 0.55 }), linen: () => kain(0xe9e2d5), abu: () => kain(0x8f918f), biru: () => kain(0x47607c), bata2: () => kain(0xb96f50), zaitun: () => kain(0x7d8462), tirai: () => { const t = kain(0xf4efe6); t.side = THREE.DoubleSide; t.transparent = true; t.opacity = 0.92; return t; },
    permadani: () => { const k = B('karpet'); return std({ color: 0xe6dccb, map: k.map, normalMap: k.normalMap, roughness: 1 }); }, permadani2: () => { const k = B('karpet'); return std({ color: 0xb4735a, map: k.map, normalMap: k.normalMap, roughness: 1 }); }, sajadah: () => { const k = B('karpet'); return std({ color: 0x2f7564, map: k.map, normalMap: k.normalMap, roughness: 1 }); },
    motorA: () => std({ color: 0xa92f22, roughness: 0.22, metalness: 0.2 }), motorB: () => std({ color: 0x2b3b57, roughness: 0.22, metalness: 0.2 }), karet: () => std({ color: 0x1b1b1d, roughness: 0.9 }),
    daun: () => std({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide }),
  };
  if (POLOS[nama]) m = POLOS[nama]();
  else { const [[map, normalMap], roughness] = RESEP[nama](); m = std({ map, normalMap, roughness }); }
  m.name = nama; cache.set(nama, m); return m;
}
// Bahan tanah yang memudar ke latar pada jarak tertentu dari pusat rumah.
export function memudar(nama, cx, cz, r0, r1) {
  const kunci = nama + ':pudar'; if (cache.has(kunci)) return cache.get(kunci);
  const m = B(nama).clone(); m.transparent = true; m.name = kunci; if (nama === 'plester') m.color.set(0xd6cfc2);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTanah;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTanah = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTanah;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.a *= 1. - smoothstep(${r0.toFixed(1)}, ${r1.toFixed(1)}, distance(vTanah, vec2(${cx.toFixed(2)}, ${cz.toFixed(2)})));`);
  };
  cache.set(kunci, m); return m;
}
export const SERAT = new Set(['kayu', 'kayuTua']);
