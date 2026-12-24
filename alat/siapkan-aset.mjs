// Menyiapkan aset hasil buka-aset.mjs untuk web: node alat/siapkan-aset.mjs <folder buka-aset>
// Keluaran: aset/bahan/*.webp (foto bahan, warna disetel) dan aset/model/*.glb (ringan).
import { readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplify, weld, quantize, textureCompress, dedup, prune, join, flatten } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const dari = process.argv[2]; mkdirSync('aset/bahan', { recursive: true }); mkdirSync('aset/model', { recursive: true });
// nama: [sumber, warna rata-rata tujuan atau null, kekuatan corak, putar 90°]
const BAHAN = {
  plester: ['wall.plaster-white', 0xf1ece3, 0.3], plesterAbu: ['wall.plaster-white', 0x6f6c68, 0.7], beton: ['wall.plaster-white', 0xb4b0a8, 0.95], bata: ['wall.brick-red', 0xa8674b, 0.9],
  parket: ['floor.oak', 0xbd9268, 0.9], papan: ['floor.oak', 0x92694b, 1.05, true], dek: ['floor.oak', 0x8e6a4c, 0.9], kayu: ['wall.oak', 0xc49c70, 1, true], kayuTua: ['wall.walnut', 0x70492f, 1.15, true],
  herringbone: ['floor.oak-herringbone', 0xae845c, 0.9], kain: ['fabric.linen', 0xdcdcdc, 1.6], beludru: ['fabric.velvet', 0xd6d6d6, 1.2], kulit: ['fabric.leather', 0xd2d2d2, 1.6], karpet: ['floor.carpet-wool', 0xd4d4d4, 1],
};
await Promise.all(Object.entries(BAHAN).map(async ([n, [src, tuju, k, putar]]) => {
  let g = sharp(`${dari}/tex/${src}.warna.png`).removeAlpha().resize(512, 512, { fit: 'fill' }); if (putar) g = sharp(await g.png().toBuffer()).rotate(90);
  const { data } = await g.raw().toBuffer({ resolveWithObject: true }), rata = [0, 0, 0]; for (let i = 0; i < data.length; i++) rata[i % 3] += data[i] / (data.length / 3);
  const t = [tuju >> 16, (tuju >> 8) & 255, tuju & 255], abu = tuju >= 0xd00000 && t[0] === t[1];
  for (let i = 0; i < data.length; i += 3) { const l = (data[i] + data[i + 1] + data[i + 2] - rata[0] - rata[1] - rata[2]) / 3; for (let q = 0; q < 3; q++) data[i + q] = Math.max(0, Math.min(255, t[q] + (abu ? l : data[i + q] - rata[q]) * k)); }
  await sharp(data, { raw: { width: 512, height: 512, channels: 3 } }).webp({ quality: 82 }).toFile(`aset/bahan/${n}.webp`);
  let nr = sharp(`${dari}/tex/${src}.normal.png`).removeAlpha().resize(512, 512, { fit: 'fill' });
  if (putar) { const r = await sharp(await nr.png().toBuffer()).rotate(90).raw().toBuffer(); for (let i = 0; i < r.length; i += 3) { const x = r[i], y = r[i + 1]; r[i] = y; r[i + 1] = 255 - x; } nr = sharp(r, { raw: { width: 512, height: 512, channels: 3 } }); } // arah relief ikut diputar
  await nr.webp({ quality: 85 }).toFile(`aset/bahan/${n}-n.webp`);
}));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); await MeshoptSimplifier.ready;
let jumlah = 0;
const daun = (x, y, r, s, w) => { let t = `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C-60 -70 -70 -190 0 -290C70 -190 60 -70 0 0Z" fill="${w}"/><path d="M0 40V-280" stroke="#f1eadc" stroke-width="5" fill="none"/>`; for (let i = 1; i < 6; i++) { const y = -i * 38, l = [0, 42, 46, 42, 32, 20][i]; t += `<path d="M0 ${y}L${-l} ${y - l * 0.8}M0 ${y}L${l} ${y - l * 0.8}" stroke="#f1eadc" stroke-width="3.5"/>`; } return t + '</g>'; };
const GAMBAR = {
  'art.frame-portrait.glb': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 594" preserveAspectRatio="none"><path fill="#f1eadc" d="M0 0h400v594H0z"/><circle cx="262" cy="180" r="92" fill="#d9803f"/>${daun(200, 520, -34, 1.05, '#7c8a55')}${daun(205, 520, 30, 1.1, '#4d6340')}${daun(200, 530, -3, 1.35, '#2f4a37')}</svg>`,
  'art.frame-landscape.glb': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 410" preserveAspectRatio="none"><path fill="#efdcc0" d="M0 0h700v410H0z"/><ellipse cx="480" cy="130" rx="66" ry="52" fill="#e39a55"/><path fill="#a9b9b4" d="M0 210C110 130 190 190 290 150S480 210 700 140V410H0Z"/><path fill="#6f8f86" d="M0 260C140 190 260 270 390 220S600 200 700 240V410H0Z"/><path fill="#3f665c" d="M0 320C170 250 270 330 430 290S640 300 700 270V410H0Z"/><path fill="#24443f" d="M0 380C200 320 380 390 700 340V410H0Z"/></svg>`,
};
for (const f of readdirSync(dari + '/glb')) {
  if (process.argv[3] && !f.startsWith(process.argv[3])) continue;
  const d = await io.read(`${dari}/glb/${f}`);
  if (f.startsWith('art.')) for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (/glass/.test(p.getMaterial()?.getName())) p.dispose(); // kaca bingkai menutupi gambarnya
  let tri = 0; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3;
  await d.transform(dedup(), flatten(), join(), weld(), ...(tri > 9000 && !f.startsWith('plant') ? [simplify({ simplifier: MeshoptSimplifier, ratio: 8000 / tri, error: 0.004 })] : []), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80 }), quantize(), prune());
  // isi bingkai diganti cetakan buatan sendiri
  if (GAMBAR[f]) for (const m of d.getRoot().listMaterials()) if (/artwork/.test(m.getName())) { m.getBaseColorTexture().setImage(await sharp(Buffer.from(GAMBAR[f])).resize(512, 512, { fit: 'fill' }).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp'); m.setBaseColorFactor([1, 1, 1, 1]).setNormalTexture(null).setMetallicRoughnessTexture(null).setRoughnessFactor(0.8).setMetallicFactor(0); }
  for (const m of d.getRoot().listMaterials()) m.setOcclusionTexture(null); await d.transform(prune());
  await io.write('aset/model/' + f, d); jumlah += statSync('aset/model/' + f).size;
}
console.log('model', Math.round(jumlah / 1024), 'KB');
