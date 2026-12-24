// Isi yang gampang diganti pemilik: paket, pilihan brief, tahapan. Harga masih CONTOH.
export const PAKET = [
  { id: 'konsep', nama: 'Konsep 3D', harga: 750000, revisi: 2, hari: 5, isi: ['Rumah 3D yang bisa dimasuki dari HP', 'Denah berukuran tiap lantai'] },
  { id: 'rab', nama: '3D + RAB', harga: 1500000, revisi: 3, hari: 8, isi: ['Semua isi Konsep 3D', 'Rencana biaya per pekerjaan (Excel)'], saran: true },
  { id: 'lengkap', nama: '3D + RAB + Listrik', harga: 2250000, revisi: 4, hari: 12, isi: ['Semua isi 3D + RAB', 'Titik lampu, saklar, dan stop kontak'] },
];
export const TAHAP = ['Brief diterima', 'Sedang dikerjakan', 'Draf siap dilihat', 'Sedang direvisi', 'Selesai'];
export const KEBIASAAN = ['Mushola', 'Usaha di rumah', 'Motor', 'Mobil', 'Orang tua tinggal bersama', 'Kerja dari rumah', 'Sering kumpul keluarga', 'Tempat jemur', 'Dapur kotor', 'Hewan peliharaan'];
export const GAYA = [['tropis', 'Tropis', 'Kayu, batu alam, atap miring yang teduh'], ['minimalis', 'Minimalis', 'Garis lurus, warna polos, atap datar'], ['industrial', 'Industrial', 'Bata ekspos, beton, besi hitam'], ['klasik', 'Jawa klasik', 'Atap joglo genteng merah, kusen kayu']];
export const BUDGET = ['Di bawah Rp200 juta', 'Rp200–400 juta', 'Rp400–700 juta', 'Rp700 juta–1 miliar', 'Di atas Rp1 miliar', 'Belum tahu'];
export const briefKosong = () => ({ lebar: 8, panjang: 12, posisi: 'Diapit rumah lain', lantai: 1, kamar: 3, mandi: 2, kebiasaan: [], cerita: '', gaya: '', foto: [], budget: '', paket: 'rab', nama: '', wa: '' });

export const tambahHari = (dari, n) => { const d = new Date(dari); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d.getTime(); };
export function benih() {
  const h = 864e5, kini = Date.now();
  const b = (o) => ({ ...briefKosong(), ...o });
  return {
    aktif: 'DK-014', langkah: 0, brief: briefKosong(),
    pesanan: [
      { id: 'DK-014', contoh: true, status: 2, versi: 1, sisa: 3, masuk: kini - 6 * h, tenggat: tambahHari(kini, 4),
        brief: b({ lebar: 8.5, panjang: 12.5, lantai: 2, kamar: 4, mandi: 2, kebiasaan: ['Mushola', 'Usaha di rumah', 'Motor'], cerita: 'Istri buka salon kecil di depan. Kami sering kumpul keluarga, jadi butuh ruang yang lega.', gaya: 'tropis', budget: 'Rp400–700 juta', nama: 'Ibu Sari', wa: '0812 0000 0014' }),
        catatan: [{ id: 'c1', no: 1, versi: 1, lantai: 1, ruang: 'Kamar 2', pos: [1.4, 1.2 + 3.2, 8.5], teks: 'Jendelanya kekecilan, kamar ini jadi gelap.', status: 'konsep' }] },
      { id: 'DK-015', contoh: true, status: 1, versi: 0, sisa: 2, masuk: kini - 3 * h, tenggat: tambahHari(kini, 2), brief: b({ lebar: 6, panjang: 12, kamar: 2, mandi: 1, kebiasaan: ['Motor', 'Tempat jemur'], gaya: 'minimalis', budget: 'Rp200–400 juta', paket: 'konsep', nama: 'Pak Dimas', wa: '0813 0000 0015' }), catatan: [] },
      { id: 'DK-016', contoh: true, status: 0, versi: 0, sisa: 4, masuk: kini - h / 3, tenggat: tambahHari(kini, 12), brief: b({ lebar: 10, panjang: 15, lantai: 2, kamar: 4, mandi: 3, kebiasaan: ['Mobil', 'Orang tua tinggal bersama', 'Dapur kotor'], cerita: 'Kamar orang tua harus di lantai bawah, dekat kamar mandi.', gaya: 'klasik', budget: 'Belum tahu', paket: 'lengkap', nama: 'Keluarga Halim', wa: '0815 0000 0016' }), catatan: [] },
    ],
  };
}
