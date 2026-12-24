// Tur keliling rumah: tiap perhentian menyambungkan ruang dengan cerita klien di brief.
// Tim boleh mengubah kalimatnya (tersimpan di pesanan.tur); kalau tidak, usulan di bawah yang dipakai.
import { m } from './gambar.js';
const URUT = ['tamu', 'usaha', 'tv', 'dapur', 'garasi', 'keluarga', 'mushola', 'utama', 'balkon'], MAKS = 6;
// kebiasaan di brief → ruang yang menjawabnya
const JAWAB = {
  usaha: ['Usaha di rumah', 'Kamu mau punya usaha di rumah. Ruangnya di depan dengan pintu kaca sendiri, jadi pelanggan tidak perlu lewat ruang keluarga.'],
  garasi: ['Motor', 'Motor masuk ke dalam rumah, dan dari sini ada pintu langsung ke ruang tamu.'],
  mushola: ['Mushola', 'Mushola yang kamu minta ada di sini, dekat tempat wudu.'],
  keluarga: ['Sering kumpul keluarga', 'Keluargamu sering kumpul, jadi lantai atas pun punya ruang bersama.'],
};
const UMUM = {
  tamu: 'Dari pintu depan kamu langsung sampai di sini.', usaha: 'Ruang depan dengan pintu kaca sendiri.', tv: 'Tempat bersantai, menyatu dengan dapur supaya terasa lega.', dapur: 'Memasak dan makan di satu ruang.',
  garasi: 'Tempat motor, dengan pintu langsung ke ruang tamu.', keluarga: 'Ruang bersama di lantai atas.', mushola: 'Tempat salat, dekat tempat wudu.', utama: 'Kamar terbesar, untuk kamu beristirahat.', balkon: 'Duduk sore sambil melihat ke jalan.',
};
const semua = (rumah) => rumah.lantai.flatMap((l, lantai) => l.ruang.map((r) => ({ ...r, lantai })));
export function tur(rumah, brief, tulisan = {}) {
  const ada = semua(rumah), minta = (id) => !!JAWAB[id] && !!brief?.kebiasaan.includes(JAWAB[id][0]);
  // ruang yang menjawab cerita klien didahulukan, sisanya diisi ruang utama, lalu diurutkan sesuai jalan masuk
  const pilih = [...URUT.filter(minta), ...URUT.filter((id) => !minta(id))].filter((id) => ada.some((r) => r.id === id)).filter((id, i) => id === 'tamu' || i < MAKS).slice(0, MAKS + 1);
  return URUT.filter((id) => pilih.includes(id)).map((id) => { const r = ada.find((q) => q.id === id); return { id, lantai: r.lantai, nama: r.nama, ukuran: `${m(r.w)} × ${m(r.d)} m`, teks: tulisan[id]?.trim() || (minta(id) ? JAWAB[id][1] : UMUM[id]), minta: minta(id) }; });
}
// Pesan WhatsApp siap salin untuk tiap tahap.
export const pesanWa = (o, paket, tgl) => [
  `Halo ${o.brief.nama}, brief rumahnya sudah kami terima. Draf pertama kami kirim paling lambat ${tgl(o.tenggat)}. Terima kasih!`,
  `Halo ${o.brief.nama}, rumahnya sedang kami rancang. Draf pertama kami kirim paling lambat ${tgl(o.tenggat)}.`,
  `Halo ${o.brief.nama}, draf ${o.versi} rumahnya sudah siap dan bisa langsung dimasuki dari HP. Kalau ada yang kurang pas, ketuk bagiannya dan tulis maunya. Sisa revisi ${o.sisa} kali.`,
  `Halo ${o.brief.nama}, catatannya sudah kami terima dan sedang dikerjakan. Draf ${o.versi + 1} kami kirim paling lambat ${tgl(o.tenggat)}.`,
  `Halo ${o.brief.nama}, desain rumahnya sudah selesai. Rumah 3D, foto ruangan, dan denahnya bisa dibuka kapan saja. Terima kasih sudah mempercayakan rumahnya ke kami!`,
][o.status];
