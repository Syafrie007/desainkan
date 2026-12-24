// Rumah = DATA murni (bisa di-JSON.stringify), tidak ada kode gambar di sini.
// Satuan meter. x: kiri→kanan, z: belakang→depan. Bukaan: di = jarak dari titik `dari` dinding.
const buka = (jenis, di, lebar, bawah, atas) => ({ jenis, di, lebar, bawah, atas });
const pintu = (di, lebar = 0.8) => buka('pintu', di, lebar, 0, 2.1);
const jendela = (di, lebar, bawah = 0.9, atas = 2.2) => buka('jendela', di, lebar, bawah, atas);
const dinding = (dari, ke, bukaan = [], luar = false) => ({ dari, ke, bukaan, luar });
// balik: kamera "Masuk" berdiri di sisi seberang
const ruang = (id, nama, jenis, x, z, w, d, balik = false) => ({ id, nama, jenis, x, z, w, d, balik });
const p = (jenis, x, z, w, d, putar = 0) => ({ jenis, x, z, w, d, putar });

const v1 = {
  skema: 1,
  nama: 'Rumah contoh 8,5 × 8,5 m',
  lebar: 8.5, panjang: 8.5, tinggiDinding: 3, antarLantai: 3.2, tebalDinding: 0.12,
  tanah: { x: -0.4, z: -0.8, w: 9.9, d: 12.6 },
  taman: [
    { jenis: 'rumput', x: -0.4, z: 8.7, w: 3.2, d: 3.1 }, { jenis: 'rumput', x: 7.4, z: 10, w: 2.1, d: 1.8 },
    { jenis: 'paving', x: 5.2, z: 9.95, w: 1.8, d: 1.85 }, { jenis: 'bata', x: 3, z: 9.95, w: 2.1, d: 1.85 },
    { jenis: 'pohon', x: 0.7, z: 10.6, r: 0.8 }, { jenis: 'semak', x: 2.2, z: 11.2 }, { jenis: 'semak', x: 2.35, z: 10.5, r: 0.24 }, { jenis: 'semak', x: 8.9, z: 11.2, r: 0.34 }, { jenis: 'semak', x: 8.2, z: 11.3, r: 0.24 },
  ],
  atap: { jenis: 'limas', sudut: 25, teritis: 0.8 },
  tangga: { dariLantai: 0, x: 0.06, w: 0.86, zBawah: 4.95, zAtas: 0.9, anak: 17 },
  tiang: [[3.12, 9.75], [5.7, 9.75], [8.38, 9.75]],
  lantai: [
    {
      nama: 'Lantai 1',
      pelat: [[0, 0, 8.5, 8.5], [3, 8.5, 5.5, 1.4]],
      ruang: [
        ruang('dapur', 'Dapur & ruang makan', 'basah', 0, 0, 5.1, 1.65),
        ruang('tv', 'Ruang TV', 'kumpul', 0, 1.65, 5.1, 4.1),
        ruang('kamar1', 'Kamar depan', 'tidur', 0, 5.75, 3, 2.75),
        ruang('usaha', 'Ruang usaha', 'usaha', 3, 5.75, 2.1, 2.75),
        ruang('km1', 'Kamar mandi', 'mandi', 5.1, 0, 1.6, 2.5, true),
        ruang('garasi', 'Garasi motor', 'garasi', 6.7, 0, 1.8, 2.5, true),
        ruang('tamu', 'Ruang tamu', 'kumpul', 5.1, 2.5, 3.4, 6),
        ruang('teras', 'Teras', 'luar', 3, 8.5, 5.5, 1.4),
      ],
      dinding: [
        dinding([0, 0], [8.5, 0], [jendela(1.3, 1.2, 1.1), pintu(3.4), jendela(5.6, 0.6, 1.9, 2.4)], true),
        dinding([0, 8.5], [8.5, 8.5], [jendela(0.8, 1.4), buka('kaca', 3.2, 1.7, 0, 2.3), pintu(5.5, 1.2), jendela(7.1, 1, 0.5)], true),
        dinding([0, 0], [0, 8.5], [], true),
        dinding([8.5, 0], [8.5, 8.5], [buka('gulung', 0.45, 1.6, 0, 2.2), jendela(4.4, 1.6)], true),
        dinding([0, 5.75], [5.1, 5.75], [pintu(1.5), pintu(3.9)]),
        dinding([3, 5.75], [3, 8.5]),
        dinding([5.1, 0], [5.1, 8.5], [pintu(1.6, 0.7), buka('lubang', 3.3, 1.8, 0, 2.4)]),
        dinding([5.1, 2.5], [8.5, 2.5], [pintu(2.2)]),
        dinding([6.7, 0], [6.7, 2.5]),
      ],
      pagar: [],
      perabot: [
        p('dapur', 1.75, 0.36, 2.9, 0.6), p('kulkas', 0.36, 0.36, 0.56, 0.6),
        p('meja', 2.6, 2.45, 1.4, 0.75), p('kursi', 2.25, 2, 0.4, 0.4, 2), p('kursi', 2.95, 2, 0.4, 0.4, 2), p('kursi', 2.25, 2.9, 0.4, 0.4), p('kursi', 2.95, 2.9, 0.4, 0.4),
        p('karpet', 2.9, 4.6, 1.9, 1.4), p('sofa', 4.55, 4.55, 1.9, 0.8, 1), p('tv', 1.15, 4.4, 1.4, 0.3, 3),
        p('kasur', 0.85, 7.4, 1.2, 2, 2), p('lemari', 2.62, 7.9, 1, 0.55, 1),
        p('meja', 4.1, 7.2, 1.2, 0.5), p('kursi', 4.1, 6.75, 0.4, 0.4, 2), p('lemari', 3.35, 6.95, 1.6, 0.35, 1),
        p('kloset', 5.55, 0.5, 0.4, 0.65), p('wastafel', 6.4, 0.45, 0.5, 0.42),
        p('motor', 7.25, 1.2, 0.6, 1.8), p('motor', 7.98, 1.2, 0.6, 1.8),
        p('karpet', 6.9, 5.2, 1.9, 1.7), p('sofa', 8, 5.2, 2, 0.8, 1), p('meja', 6.9, 5.2, 0.9, 0.55, 1), p('kursi', 5.65, 5.65, 0.6, 0.6, 3), p('tanaman', 8.1, 8.1, 0.45, 0.45), p('tanaman', 3.4, 9.5, 0.45, 0.45),
      ],
    },
    {
      nama: 'Lantai 2',
      pelat: [[0, 0, 8.5, 0.9], [0.9, 0.9, 7.6, 4.05], [0, 4.95, 8.5, 3.55], [3, 8.5, 5.5, 1.4]],
      ruang: [
        ruang('cuci', 'Cuci & wudu', 'basah', 2.3, 0, 2.8, 1.65),
        ruang('keluarga', 'Ruang keluarga', 'kumpul', 0.9, 1.65, 4.2, 4.1),
        ruang('km2', 'Kamar mandi', 'mandi', 5.1, 0, 3.4, 1.7, true),
        ruang('kamar3', 'Kamar 3', 'tidur', 5.1, 1.7, 3.4, 3.4, true),
        ruang('utama', 'Kamar utama', 'tidur', 5.1, 5.1, 3.4, 3.4),
        ruang('kamar2', 'Kamar 2', 'tidur', 0, 5.75, 3, 2.75),
        ruang('mushola', 'Mushola', 'ibadah', 3, 5.75, 2.1, 2.75),
        ruang('balkon', 'Balkon', 'luar', 3, 8.5, 5.5, 1.4),
      ],
      dinding: [
        dinding([0, 0], [8.5, 0], [jendela(0.6, 1.1), jendela(2.9, 1.4), jendela(6.4, 0.8, 1.8, 2.4)], true),
        dinding([0, 8.5], [8.5, 8.5], [jendela(1.1, 0.6), buka('kaca', 3.3, 1.5, 0, 2.3), jendela(5.9, 1.8)], true),
        dinding([0, 0], [0, 8.5], [], true),
        dinding([8.5, 0], [8.5, 8.5], [jendela(2.7, 1.4), jendela(6.2, 1.2)], true),
        dinding([0, 5.75], [3, 5.75], [pintu(1.9)]),
        dinding([3, 5.75], [5.1, 5.75], [pintu(0.6, 0.85)]),
        dinding([3, 5.75], [3, 8.5]),
        dinding([5.1, 0], [5.1, 8.5], [pintu(0.6, 0.7), pintu(2.6), pintu(6.3, 0.85)]),
        dinding([5.1, 1.7], [8.5, 1.7]),
        dinding([5.1, 5.1], [8.5, 5.1]),
      ],
      pagar: [[[0.95, 0.9], [0.95, 4.95]], [[0.06, 4.95], [0.95, 4.95]], [[3.05, 9.85], [8.45, 9.85]], [[3.05, 8.5], [3.05, 9.85]], [[8.45, 8.5], [8.45, 9.85]]],
      perabot: [
        p('mesincuci', 2.75, 0.4, 0.6, 0.6), p('wastafel', 3.6, 0.35, 0.6, 0.45),
        p('karpet', 2.9, 3.9, 2, 1.6), p('sofa', 2.9, 5.2, 2, 0.8), p('tv', 2.9, 2.2, 1.6, 0.3, 2),
        p('kloset', 7.9, 0.5, 0.4, 0.65), p('wastafel', 6.2, 0.35, 0.6, 0.45),
        p('kasur', 7.4, 2.75, 1.4, 2, 1), p('lemari', 6.6, 4.7, 1.6, 0.55),
        p('kasur', 7.35, 7.2, 1.8, 2, 1), p('lemari', 7.3, 5.48, 2, 0.55, 2),
        p('kasur', 0.85, 7.35, 1.2, 2, 2), p('meja', 2.55, 7.6, 0.9, 0.5, 1),
        p('sajadah', 3.55, 7, 0.6, 1.1), p('sajadah', 4.35, 7, 0.6, 1.1),
        p('kursi', 6.4, 9.2, 0.55, 0.55), p('tanaman', 8, 9.4, 0.45, 0.45), p('tanaman', 3.5, 9.4, 0.45, 0.45),
      ],
    },
  ],
  perubahan: [],
};

const v2 = JSON.parse(JSON.stringify(v1));
v2.lantai[1].dinding[1].bukaan[0] = jendela(0.7, 1.6, 0.7);
v2.lantai[1].dinding.splice(5, 1); // sekat mushola dibuka
{
  const f = v2.lantai[0].perabot;
  const i = f.findIndex((q) => q.jenis === 'meja');
  f.splice(i, 5, p('meja', 2.3, 2.15, 1.6, 0.7), p('kursi', 1.85, 2.68, 0.4, 0.4), p('kursi', 2.7, 2.68, 0.4, 0.4), p('lemari', 4.75, 2.4, 1.2, 0.4, 1));
}
v2.perubahan = [
  { lantai: 1, x: 0.4, z: 7.95, w: 2.2, d: 0.8, teks: 'Jendela Kamar 2 dilebarkan dari 60 cm jadi 160 cm' },
  { lantai: 1, x: 2.95, z: 5.45, w: 2.2, d: 0.6, teks: 'Sekat mushola dibuka, menyatu dengan ruang keluarga' },
  { lantai: 0, x: 1.3, z: 1.7, w: 3.75, d: 1.4, teks: 'Meja makan digeser ke dapur, ditambah lemari di dinding kanan' },
];

export const RUMAH = [v1, v2];
export const versiRumah = (n) => RUMAH[Math.min(n, RUMAH.length) - 1];
