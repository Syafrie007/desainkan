import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buatViewer } from '../src/viewer.js';
import { versiRumah } from '../src/rumah-contoh.js';
import { rumahGaya } from '../src/gaya-rumah.js';
import { KATALOG, golongan } from '../src/katalog.js';
self.DK_PENUH = true;
const b64 = async (b) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
self.mulai = (id, barang) => {
  let rumah = /^v\d$/.test(id) ? versiRumah(+id[1]) : id === 'katalog' ? versiRumah(1) : rumahGaya(id);
  if (id === 'katalog') { // semua pilihan dijajarkan 4 meter untuk gambar kecil katalog
    rumah = JSON.parse(JSON.stringify(rumah)); const contoh = {}; for (const l of rumah.lantai) for (const q of l.perabot) contoh[golongan(q)] ??= q; rumah.lantai.forEach((l) => { l.perabot = []; });
    let i = 0; for (const [g, k] of Object.entries(KATALOG)) for (const o of k.isi) if (o.id !== 'kosong') { rumah.lantai[0].perabot.push({ ...contoh[g], id: 'K' + o.id, x: 100 + i++ * 4, z: 100, putar: 0, pilih: o.id }); }
  }
  rumah.cahaya = null; self.R = rumah; self.V = buatViewer(document.getElementById('w'), { rumah });
};
self.keluar = async (jenis) => {
  const g = V.model; V.atur({ lantai: 'utuh', mode: 'maket' });
  g.traverse((o) => { if (!o.isMesh) return; const r = []; let k = o; let barang = null; while (k && k !== g) { if (/^(lt\d-|atap)/.test(k.name)) r.push(k.name); if (k.userData.barang) barang = k.userData.barang; k = k.parent; } o.name = (r[0] || (barang ? 'barang-' + barang : 'lain')) + '|' + o.material.name; });
  if (jenis === 'bangunan') { g.traverse((o) => { o.visible = true; }); V.barang.forEach((b) => { b.g.visible = false; }); }
  if (jenis === 'katalog') { g.children.forEach((c) => { c.visible = false; }); g.traverse((o) => { if (/^(lt\d-|atap)/.test(o.name)) o.visible = false; }); V.barang.forEach((b) => { let k = b.g; while (k) { k.visible = true; k = k.parent; } }); }
  return b64(await new GLTFExporter().parseAsync(g, { binary: true, onlyVisible: true, maxTextureSize: 1024 }));
};
