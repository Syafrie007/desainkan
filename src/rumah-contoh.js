// Rumah = DATA murni (bisa di-JSON.stringify), tidak ada kode gambar di sini.
// Satuan meter. x: kiri→kanan, z: belakang→depan. Bukaan: di = jarak dari titik `dari` dinding.
const buka = (jenis, di, lebar, bawah, atas) => ({ jenis, di, lebar, bawah, atas });
const pintu = (di, lebar = 0.8) => buka('pintu', di, lebar, 0, 2.1);
const jendela = (di, lebar, bawah = 0.9, atas = 2.2) => buka('jendela', di, lebar, bawah, atas);
const dinding = (dari, ke, bukaan = [], luar = false) => ({ dari, ke, bukaan, luar });
// kam: [x, z, lihat x, lihat z] = titik berdiri dan arah pandang untuk "Masuk"
const ruang = (id, nama, jenis, x, z, w, d, kam) => ({ id, nama, jenis, x, z, w, d, kam });
const p = (jenis, x, z, w, d, putar = 0) => ({ jenis, x, z, w, d, putar });

const pil = (pilih, x, z, putar = 0) => ({ ...p('hiasan', x, z, 0.2, 0.2, putar), pilih });
// tiap barang punya id tetap supaya pilihan klien tidak tertukar saat denah direvisi
const beriId = (r) => r.lantai.forEach((l, i) => { const ada = new Set(l.perabot.map((q) => q.id)); for (const q of l.perabot) if (!q.id) { let k = 1; while (ada.has(`${i}-${q.jenis}${k}`)) k++; q.id = `${i}-${q.jenis}${k}`; ada.add(q.id); } });

const v1 = {
  skema: 1,
  nama: 'Rumah contoh 8,5 × 8,5 m',
  lebar: 8.5, panjang: 8.5, tinggiDinding: 3, antarLantai: 3.2, tebalDinding: 0.12,
  bahan: { kusen: 'hitam', segitiga: 'papan' }, // bagian → bahan; gaya lain cukup mengganti peta ini
  tanah: { x: -0.6, z: -1, w: 9.9, d: 13.4 },
  atap: { jenis: 'pelana', puncakX: 5.6, naik: 2.3, samping: 0.75, depan: 1.75, belakang: 0.5, kisi: true },
  tangga: { dariLantai: 0, x: 0.06, w: 0.86, zBawah: 4.95, zAtas: 0.9, anak: 17 },
  tiang: [[3.1, 9.78], [5.4, 9.78]],
  lantai: [
    {
      nama: 'Lantai 1',
      pelat: [[0, 0, 8.5, 8.5], [3, 8.5, 5.5, 1.4]],
      ruang: [
        ruang('dapur', 'Dapur & ruang makan', 'basah', 0, 0, 5.1, 1.65, [4.7, 2.6, 1.2, 0.2]),
        ruang('tv', 'Ruang TV', 'kumpul', 0, 1.65, 5.1, 4.1, [4.85, 2, 0.9, 5]),
        ruang('kamar1', 'Kamar depan', 'tidur', 0, 5.75, 3, 2.75, [2.8, 5.95, 0.6, 8.2]),
        ruang('usaha', 'Ruang usaha', 'usaha', 3, 5.75, 2.1, 2.75, [4.9, 5.95, 3.7, 8.3]),
        ruang('km1', 'Kamar mandi', 'mandi', 5.1, 0, 1.6, 2.5, [6.5, 1.5, 5.3, 0.2]),
        ruang('garasi', 'Garasi motor', 'garasi', 6.7, 0, 1.8, 2.5, [6.85, 2.38, 7.8, 0.6]),
        ruang('tamu', 'Ruang tamu', 'kumpul', 5.1, 2.5, 3.4, 6, [5.4, 2.8, 7.3, 7.6]),
        ruang('teras', 'Teras', 'luar', 3, 8.5, 5.5, 1.4, [3.2, 9.7, 7, 8.7]),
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
        p('dapur', 1.95, 0.36, 2.5, 0.6), p('kulkas', 0.36, 0.36, 0.56, 0.6),
        p('meja', 2.6, 2.45, 1.4, 0.75), p('kursi', 2.25, 2, 0.4, 0.4, 2), p('kursi', 2.95, 2, 0.4, 0.4, 2), p('kursi', 2.25, 2.9, 0.4, 0.4), p('kursi', 2.95, 2.9, 0.4, 0.4),
        p('karpet', 2.9, 4.6, 1.9, 1.4), p('sofa', 4.55, 4.55, 1.9, 0.8, 1), p('meja', 3.35, 4.55, 0.9, 0.55, 1), p('hiasan', 3.35, 4.7, 0.2, 0.2), p('tv', 1.15, 4.4, 1.4, 0.3, 3), p('layar', 1.13, 4.4, 1.3, 0.2, 3), p('suara', 1.15, 4.4, 1.3, 0.2, 3), pil('hias-buah', 2.6, 2.45), 
        p('lampu', 2.6, 2.45, 0.4, 0.4), p('lampu', 6.9, 5.2, 0.4, 0.4), p('lukisan', 5.18, 7.1, 1.3, 0.03, 3), { ...p('lukisan', 3.1, 5.67, 1.1, 0.03), pilih: 'luk-tegak' },
        p('kasur', 0.85, 7.4, 1.2, 2, 2), p('lemari', 2.62, 7.9, 1, 0.55, 1),
        p('meja', 4.16, 7.2, 1.2, 0.5), p('kursi', 4.16, 6.75, 0.4, 0.4, 2), p('lemari', 3.35, 6.95, 1.6, 0.35, 3), pil('hias-laptop', 4.0, 7.2, 2), pil('hias-lampu', 4.56, 7.22), pil('hias-buku', 3.35, 7.35, 3), pil('hias-sukulen', 3.35, 6.5),
        p('kloset', 5.55, 0.5, 0.4, 0.65), p('wastafel', 6.4, 0.45, 0.5, 0.42),
        p('motor', 7.25, 1.2, 0.6, 1.8), { ...p('motor', 7.98, 1.2, 0.6, 1.8), pilih: 'motor-krem' },
        p('karpet', 6.9, 5.2, 1.9, 1.7), p('sofa', 8, 5.2, 2, 0.8, 1), p('meja', 6.9, 5.2, 0.9, 0.55, 1), pil('hias-vas', 6.9, 5.4), p('kursi', 5.7, 5.7, 0.6, 0.6, 3), p('tanaman', 8.05, 8.05, 0.45, 0.45), p('tanaman', 3.4, 9.5, 0.45, 0.45),
      ],
    },
    {
      nama: 'Lantai 2',
      pelat: [[0, 0, 8.5, 0.9], [0.9, 0.9, 7.6, 4.05], [0, 4.95, 8.5, 3.55], [3, 8.5, 5.5, 1.4]],
      ruang: [
        ruang('cuci', 'Cuci & wudu', 'basah', 2.3, 0, 2.8, 1.65, [4.9, 1.5, 3, 0.3]),
        ruang('keluarga', 'Ruang keluarga', 'kumpul', 0.9, 1.65, 4.2, 4.1, [4.85, 5.5, 1.8, 2.2]),
        ruang('km2', 'Kamar mandi', 'mandi', 5.1, 0, 3.4, 1.7, [5.3, 1.5, 7.6, 0.4]),
        ruang('kamar3', 'Kamar 3', 'tidur', 5.1, 1.7, 3.4, 3.4, [5.3, 4.3, 7.9, 2.3]),
        ruang('utama', 'Kamar utama', 'tidur', 5.1, 5.1, 3.4, 3.4, [5.35, 8.25, 7.9, 6.4]),
        ruang('kamar2', 'Kamar 2', 'tidur', 0, 5.75, 3, 2.75, [2.8, 5.95, 0.6, 8.2]),
        ruang('mushola', 'Mushola', 'ibadah', 3, 5.75, 2.1, 2.75, [4.9, 5.95, 3.7, 8.5]),
        ruang('balkon', 'Balkon', 'luar', 3, 8.5, 5.5, 1.4, [4.95, 9.5, 8.4, 8.9]),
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
      pagar: [[[0.97, 0.9], [0.97, 4.95]], [[0.06, 4.95], [0.97, 4.95]], [[4.78, 9.84], [8.32, 9.84], 'kaca'], [[3.04, 8.6], [3.04, 9.8], 'kaca']],
      perabot: [
        p('mesincuci', 2.75, 0.4, 0.6, 0.6), p('wastafel', 4.68, 0.35, 0.6, 0.45),
        p('karpet', 2.9, 3.9, 2, 1.6), { ...p('sofa', 2.9, 5.2, 2, 0.8), pilih: 'sofa-krem' }, { ...p('meja', 2.9, 4.1, 0.9, 0.55), pilih: 'mt-marmer' }, pil('hias-sukulen', 2.9, 4.1), p('tv', 2.9, 2.24, 1.6, 0.3, 2), { ...p('layar', 2.9, 2.2, 1.3, 0.2, 2), pilih: 'layar-65' }, { ...p('suara', 2.9, 2.24, 1.3, 0.2, 2), pilih: 'suara-lantai' }, p('partisi', 2.9, 1.95, 2.9, 0.06), { ...p('tanaman', 4.7, 2.5, 0.42, 0.42), pilih: 'tnm-tinggi' }, p('lampu', 2.9, 3.9, 0.4, 0.4),
        p('kloset', 7.9, 0.5, 0.4, 0.65), p('wastafel', 6.2, 0.35, 0.6, 0.45),
        { ...p('kasur', 7.26, 2.75, 1.4, 2, 1), pilih: 'kasur-zaitun' }, p('nakas', 8.2, 3.75, 0.42, 0.38, 1), pil('hias-lampu', 8.22, 3.75), p('karpet', 6.6, 2.9, 1.5, 2, 0), p('lemari', 6.6, 4.7, 1.6, 0.55),
        p('kasur', 7.26, 7.1, 1.6, 2, 1), p('nakas', 8.22, 5.98, 0.36, 0.36, 1), p('nakas', 8.22, 8.22, 0.36, 0.36, 1), pil('hias-lampu', 8.22, 5.98), pil('hias-lampu', 8.22, 8.22), p('karpet', 6.6, 7.1, 1.6, 2.2, 0), { ...p('lukisan', 5.18, 7.88, 0.9, 0.03, 3), pilih: 'luk-tegak' }, p('lemari', 7.3, 5.48, 2, 0.55, 2),
        p('kasur', 0.85, 7.35, 1.2, 2, 2), p('meja', 2.55, 7.6, 0.9, 0.5, 1), pil('hias-lampu', 2.55, 7.87), pil('hias-laptop', 2.55, 7.4, 1),
        p('sajadah', 3.55, 7, 0.6, 1.1), p('sajadah', 4.35, 7, 0.6, 1.1),
        p('kursi', 6.4, 9.2, 0.55, 0.55), p('tanaman', 8, 9.4, 0.45, 0.45), p('tanaman', 3.5, 9.4, 0.45, 0.45),
      ],
    },
  ],
  perubahan: [],
};

// ---------- kulit bangunan: pelapis dinding, fasad, taman ----------
{
  const [L1, L2] = v1.lantai, D1 = L1.dinding, D2 = L2.dinding;
  const lapis = (bahan, a, b, sisi, bawah = 0, atas = 3, tebal = 0.035) => ({ bahan, a, b, sisi, bawah, atas, tebal });
  const kotak = (bahan, x, y, z, w, h, d, o) => ({ jenis: 'kotak', bahan, x, y, z, w, h, d, ...o });
  const kisi = (bahan, arah, x, y, z, w, h, d, jarak, tebal, o) => ({ jenis: 'kisi', bahan, arah, x, y, z, w, h, d, jarak, tebal, ...o });
  // luar: sisi 1 = keluar, -1 = ke dalam ruangan. Sekat dalam: 1 = arah x+/z+
  D1[1].lapis = [lapis('batu', -0.1, 3, 1, 0, 3, 0.07)];
  D1[2].lapis = [lapis('batu', 5.75, 8.6, 1, 0, 3, 0.07)];
  D1[3].lapis = [lapis('aksen', 2.35, 6.1, 1, -0.2, 3, 0.03)];
  D1[0].lapis = [lapis('jari', 0.1, 3.3, -1, 0.9, 1.55, 0.012), lapis('batuTulis', 5.16, 6.64, -1, 0, 2.4, 0.012)];
  D1[6].lapis = [lapis('batuTulis', 0.06, 2.44, 1, 0, 2.4, 0.012), lapis('kayuTua', 5.9, 8.4, 1, 0, 1.05, 0.02)];
  D1[8].lapis = [lapis('jari', 0.06, 2.44, -1, 0, 2.4, 0.012)];
  D2[1].lapis = [lapis('papan', 3.06, 8.44, 1, 0, 3, 0.03)];
  D2[3].lapis = [lapis('aksen', 2.35, 6.1, 1, -0.2, 3, 0.03), lapis('papan', 5.16, 8.44, -1, 0, 1.25, 0.03)];
  D2[0].lapis = [lapis('jari', 2.6, 5, -1, 0.85, 1.6, 0.012), lapis('batuTulis', 5.16, 8.44, -1, 0, 2.4, 0.012)];
  D2[7].lapis = [lapis('batuTulis', 0.06, 1.64, 1, 0, 2.4, 0.012)];
  D2[8].lapis = [lapis('jari', 0.06, 3.34, -1, 0, 2.4, 0.012)];
  D1[1].bukaan[0].bingkai = 0.3; D2[1].bukaan[0].bingkai = 0.35; D1[3].bukaan[1].bingkai = 0.18; D2[3].bukaan[0].bingkai = 0.18;
  D1[1].bukaan[1].tanpaGorden = D2[0].bukaan[1].tanpaGorden = D2[0].bukaan[0].tanpaGorden = D1[0].bukaan[0].tanpaGorden = true;
  const lampuDinding = (x, y, z) => [kotak('hitam', x - 0.05, y, z, 0.1, 0.26, 0.09), kotak('lampu', x - 0.035, y - 0.006, z + 0.012, 0.07, 0.008, 0.065), kotak('lampu', x - 0.035, y + 0.258, z + 0.012, 0.07, 0.008, 0.065)];
  L1.fasad = [
    kotak('plester', 8.36, -0.2, 8.56, 0.2, 3.2, 1.36), ...lampuDinding(5.28, 1.75, 8.56), ...lampuDinding(6.9, 1.75, 8.56),
    kotak('dek', 5.2, -0.1, 9.9, 1.8, 0.1, 0.36, { tetap: true }), kotak('beton', 5.1, -0.2, 9.9, 2, 0.1, 0.72, { tetap: true }),
    kotak('kayu', 7.1, 0.38, 8.75, 1.15, 0.05, 0.36, { tetap: true }), kotak('hitam', 7.2, 0, 8.8, 0.04, 0.38, 0.26, { tetap: true }), kotak('hitam', 8.1, 0, 8.8, 0.04, 0.38, 0.26, { tetap: true }),
  ];
  L2.fasad = [
    kotak('kusen', 2.98, -0.24, 9.88, 5.6, 0.28, 0.06, { tetap: true }), kotak('kusen', 2.94, -0.24, 8.56, 0.06, 0.28, 1.38, { tetap: true }), kotak('papan', 3, -0.225, 8.56, 5.36, 0.02, 1.32, { tetap: true }),
    kotak('plester', 8.36, -0.2, 8.56, 0.2, 3.02, 1.36), kotak('kusen', 3, 2.72, 9.78, 5.4, 0.1, 0.12),
    kisi('papan', 'x', 3.02, 0.04, 9.8, 1.72, 2.68, 0.09, 0.115, 0.035), kotak('kusen', 3, 0.02, 9.79, 1.76, 0.04, 0.11),
    ...lampuDinding(5.1, 1.75, 8.6),
    ...[3.9, 5.3, 6.7, 7.9].map((x) => ({ jenis: 'silinder', bahan: 'lampu', x, y: -0.232, z: 9.2, r: 0.05, h: 0.008, tetap: true })),
  ];
  const tapak = (bahan, x, z, w, d, naik) => ({ jenis: 'permukaan', bahan, x, z, w, d, naik }), t = (jenis, x, z, r) => ({ jenis, x, z, r });
  v1.taman = [
    tapak('rumput', -0.5, 8.72, 3.3, 2.1), tapak('kerikil', 2.86, 9.95, 2.2, 2.35), tapak('rumput', 7.15, 9.95, 2.05, 2.35), tapak('kerikil', -0.5, 10.85, 3.3, 1.45), tapak('beton', 8.7, -0.9, 0.55, 10.8),
    ...[0, 1, 2].map((i) => tapak('beton', 5.15, 10.68 + i * 0.56, 1.9, 0.48, 0.05)), ...[0, 1, 2, 3].map((i) => tapak('batuTulis', 3.2, 10.1 + i * 0.55, 1.5, 0.42, 0.045)),
    kotak('beton', -0.6, -0.24, 12.15, 5.6, 0.62, 0.2), kotak('batu', 7.2, -0.24, 12.15, 2.1, 1.15, 0.2), kotak('beton', 7.15, 0.91, 12.11, 2.2, 0.05, 0.28), kotak('hitam', 7.55, 0.42, 12.355, 0.5, 0.18, 0.015), kotak('hitam', 8.35, 0.35, 12.355, 0.3, 0.34, 0.04),
    kisi('hitam', 'x', -0.55, 0.38, 12.23, 5.5, 0.62, 0.03, 0.12, 0.018), kotak('hitam', -0.6, 1, 12.22, 5.6, 0.04, 0.05),
    t('pohon', 0.75, 10.2, 1.05), t('palem', 8.75, 11.35, 0.8), t('semak', 2.35, 9.25, 0.34), t('semak', 1.75, 11.6, 0.33), t('semak', 2.3, 11.75, 0.27), t('semak', 0.1, 11.7, 0.36), t('lidah', -0.2, 9, 0.5), t('lidah', 0.25, 8.95, 0.42), t('lidah', 1.3, 11.55, 0.4),
    t('semak', 7.6, 11.75, 0.3), t('semak', 8.9, 11.7, 0.34), t('semak', 7.45, 10.35, 0.26), t('lidah', 8.95, 10.35, 0.5),
  ];
  v1.bahan.aksen = 'plesterAbu';
}


beriId(v1); v1.cahaya = 'v1';
const v2 = JSON.parse(JSON.stringify(v1)); v2.cahaya = 'v2';
v2.lantai[1].dinding[1].bukaan[0] = { ...jendela(0.7, 1.6, 0.7), bingkai: 0.35 };
v2.lantai[1].dinding.splice(5, 1); // sekat mushola dibuka
{
  const f = v2.lantai[0].perabot;
  const i = f.findIndex((q) => q.jenis === 'meja');
  f.splice(i, 5, p('meja', 2.3, 2.15, 1.6, 0.7), p('kursi', 1.85, 2.68, 0.4, 0.4), p('kursi', 2.7, 2.68, 0.4, 0.4), p('lemari', 4.75, 2.4, 1.2, 0.4, 1));
  Object.assign(f.find((q) => q.jenis === 'lampu'), { x: 2.3, z: 2.15 }); Object.assign(f.find((q) => q.pilih === 'hias-buah'), { x: 2.3, z: 2.15 }); beriId(v2);
}
v2.perubahan = [
  { lantai: 1, x: 0.4, z: 7.95, w: 2.2, d: 0.8, teks: 'Jendela Kamar 2 dilebarkan dari 60 cm jadi 160 cm' },
  { lantai: 1, x: 2.95, z: 5.45, w: 2.2, d: 0.6, teks: 'Sekat mushola dibuka, menyatu dengan ruang keluarga' },
  { lantai: 0, x: 1.3, z: 1.7, w: 3.75, d: 1.4, teks: 'Meja makan digeser ke dapur, ditambah lemari di dinding kanan' },
];

export const RUMAH = [v1, v2];
export const versiRumah = (n) => RUMAH[Math.min(n, RUMAH.length) - 1];
