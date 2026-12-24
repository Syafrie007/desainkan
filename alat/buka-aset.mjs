// Membuka paket fitout-assets (CC0, Poly Haven): node alat/buka-aset.mjs <folder models> <folder keluaran>
// Berkas paket hanya dibaca sebagai teks, tidak dijalankan.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dequantize } from '@gltf-transform/functions'; import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [dari, ke] = process.argv.slice(2); await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
mkdirSync(ke + '/glb', { recursive: true }); mkdirSync(ke + '/tex', { recursive: true });
for (const f of readdirSync(dari).filter((q) => q.endsWith('.js') && !(process.argv[4] !== 'lite' && q.includes('-lite')))) {
  const b64 = /["'`]([A-Za-z0-9+/=]{100,})["'`]/.exec(readFileSync(dari + '/' + f, 'utf8'))?.[1]; if (!b64) { console.log('lewat', f); continue; }
  const doc = await io.readBinary(new Uint8Array(Buffer.from(b64, 'base64'))), id = f.replace('.js', '');
  for (const e of doc.getRoot().listExtensionsUsed()) if (/meshopt/.test(e.extensionName)) e.dispose();
  await doc.transform(dequantize());
  const bahan = /^(floor|wall|fabric|timber)\./.test(id), info = [];
  let i = 0; for (const t of doc.getRoot().listTextures()) { const png = await sharp(Buffer.from(t.getImage())).png().toBuffer(), s = await sharp(png).metadata(); info.push(`${t.getName() || i}:${s.width}`); if (bahan) { const m = doc.getRoot().listMaterials()[0], j = m.getBaseColorTexture() === t ? 'warna' : m.getNormalTexture() === t ? 'normal' : 'orm'; writeFileSync(`${ke}/tex/${id}.${j}.png`, png); } else t.setImage(new Uint8Array(png)).setMimeType('image/png'); i++; }
  for (const e of doc.getRoot().listExtensionsUsed()) if (/webp/.test(e.extensionName)) e.dispose();
  if (!bahan) await io.write(`${ke}/glb/${id}.glb`, doc);
  const mats = doc.getRoot().listMaterials().map((m) => { const x = m.getBaseColorTexture() && m.getBaseColorTextureInfo().getExtension('KHR_texture_transform'); return m.getName() + (x ? JSON.stringify(x.getScale()) : ''); });
  let lo = [9, 9, 9], hi = [-9, -9, -9], tri = 0; for (const n of doc.getRoot().listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) { tri += (p.getIndices()?.getCount() || 0) / 3; const a = p.getAttribute('POSITION'), M = n.getWorldMatrix(), v = []; for (let k = 0; k < a.getCount(); k++) { a.getElement(k, v); for (let q = 0; q < 3; q++) { const w = M[q] * v[0] + M[4 + q] * v[1] + M[8 + q] * v[2] + M[12 + q]; lo[q] = Math.min(lo[q], w); hi[q] = Math.max(hi[q], w); } } }
  console.log(id, 'uk', hi.map((h, q) => (h - lo[q]).toFixed(2)).join('×'), 'y0', lo[1].toFixed(2), tri, info.join(' '), mats.join(','));
}
