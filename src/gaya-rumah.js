// Empat gaya dari satu denah: yang berubah hanya atap dan peta bahan.
import { RUMAH } from './rumah-contoh.js';
const salin = () => JSON.parse(JSON.stringify(RUMAH[1]));
export function rumahGaya(id) {
  const r = salin();
  if (id === 'minimalis') { r.atap = { jenis: 'datar', teritis: 0.3, depan: 1.25 }; Object.assign(r.bahan, { batu: 'beton', aksen: 'plesterAbu', papan: 'dek' }); }
  if (id === 'industrial') { r.atap = { jenis: 'pelana', puncakX: 4.25, naik: 2.7, samping: 0.3, depan: 1.5, belakang: 0.3 }; Object.assign(r.bahan, { plester: 'bata', batu: 'beton', aksen: 'beton', papan: 'besi', segitiga: 'bata', genteng: 'besi' }); }
  if (id === 'klasik') { r.atap = { jenis: 'limas', teritis: 1, depan: 0.9, tingkat: [[2.5, 0.36], [9, 1.05]] }; Object.assign(r.bahan, { plester: 'krem', batu: 'krem', aksen: 'krem', papan: 'kayuTua', genteng: 'gentengMerah', kusen: 'kayuTua', hitam: 'kayuTua' }); }
  return r;
}
