import { buatViewer } from './viewer.js';
import { versiRumah } from './rumah-contoh.js';
import { denah, maketBrief, periksa, volume, esc, m } from './gambar.js';
import { KATALOG, golongan, pilihan as pilihanBarang } from './katalog.js';
import { tur, pesanWa } from './cerita.js';
import tropis from './foto/tropis.jpg';
import minimalis from './foto/minimalis.jpg';
import industrial from './foto/industrial.jpg';
import klasik from './foto/klasik.jpg';
import { PAKET, TAHAP, KEBIASAAN, GAYA, BUDGET, briefKosong, benih, tambahHari } from './data.js';

const FOTO = { tropis, minimalis, industrial, klasik };
const KUNCI = 'desainkan-prototipe-1';
let S;
try { S = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* penyimpanan ditutup */ }
if (!S?.pesanan) S = benih();
const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(S)); } catch { /* tetap jalan tanpa simpan */ } };
self.claude?.hot?.snapshot?.(() => S);

const app = document.getElementById('app'), $ = (q, a = app) => a.querySelector(q);
const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
const tgl = (t) => new Date(t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
const paket = (id) => PAKET.find((q) => q.id === id);
const aktif = () => S.pesanan.find((q) => q.id === S.aktif) || S.pesanan[0];
// barang yang diganti klien: { idBarang: idPilihan }, terpisah untuk rumah contoh dan tiap pesanan
const tukarDari = (o) => (o ? (o.tukar ??= {}) : (S.tukar ??= {}));
const cariBarang = (r, id) => { for (const [i, l] of r.lantai.entries()) { const q = l.perabot.find((e) => e.id === id); if (q) return { q, i, ruang: l.ruang.find((e) => q.x >= e.x && q.x <= e.x + e.w && q.z >= e.z && q.z <= e.z + e.d) }; } };
const diganti = (r, t) => Object.entries(t || {}).map(([id, v]) => { const b = cariBarang(r, id); return b && { ...b, id, gol: KATALOG[golongan(b.q)], baru: pilihanBarang(b.q, v), lama: pilihanBarang(b.q) }; }).filter(Boolean);
const galeri = (v, isi) => `<div class="galeri" tabindex="0" role="group" aria-label="Foto ruangan">${isi.map(([f, n]) => `<figure><img src="aset/foto/${v}-${f}.webp" alt="${n}" loading="lazy" width="1200" height="800"><figcaption>${n}</figcaption></figure>`).join('')}</div>`;
let viewer = null, UI = {}, timPilih = null;

const I = (d) => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const IK = {
  balik: I('M15 5l-7 7 7 7'), jarum: I('M12 14v7M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'), cek: I('M5 12.5l4.5 4.5L19 7.5'), tutup: I('M6 6l12 12M18 6L6 18'), rumah: I('M4 11l8-7 8 7v9H4zM10 20v-6h4v6'),
  paket: I('M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'), tim: I('M4 5h16v14H4zM9 5v14M9 10h11'), putar: I('M8 5l11 7-11 7z'), jeda: I('M8 5v14M16 5v14'), salin: I('M9 9h11v11H9zM5 15H4V4h11v1'), kunci: I('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'), foto: I('M4 7h4l1.5-2h5L16 7h4v12H4zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z'),
};

function kabar(t) { const e = document.getElementById('kabar'); e.textContent = t; e.classList.add('ada'); clearTimeout(kabar.t); kabar.t = setTimeout(() => e.classList.remove('ada'), 3600); }

const kepala = (kini) => `<header class="kepala"><a class="logo" href="#beranda"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2453b4"/><path d="M6 17l10-8 10 8v9H6z" fill="#fff"/><path d="M16 16v7" stroke="#172440" stroke-width="1.8"/><circle cx="16" cy="15.5" r="4" fill="#ffc933" stroke="#172440" stroke-width="1.6"/></svg>desainkan</a><nav aria-label="Menu utama">${[['beranda', 'Beranda', IK.rumah], ['pesanan', 'Pesanan', IK.paket], ['tim', 'Sisi tim', IK.tim]].map(([h, n, i]) => `<a href="#${h}"${kini === h ? ' aria-current="page"' : ''}>${i}<span>${n}</span></a>`).join('')}</nav></header>`;
const kakiHal = `<footer class="kaki"><p>Desainkan membuat desain konsep. Gambar kerja untuk izin PBG dan hitungan struktur tetap dibuat arsitek atau insinyur berizin.</p><p class="kecil">Prototipe. Nama, pesanan, dan harga di sini contoh. Data hanya tersimpan di browser ini, dan WhatsApp belum terhubung. <button class="teks" data-a="ulang">Kembalikan ke data contoh</button></p></footer>`;

const LAYAR = {
  beranda() {
    const adaDraf = S.brief.nama || S.langkah > 0;
    app.innerHTML = kepala('beranda') + `<main>
    <section class="hero alas"><div class="hero-teks"><h1>Masuki rumahmu sebelum dibangun</h1><p>Ceritakan tanah dan kebiasaan keluargamu. Tim kami mengirim rumah 3D yang bisa kamu jelajahi dari HP, lengkap dengan perabotnya.</p>
      <div class="baris"><a class="btn kuning" href="#brief">${adaDraf ? 'Lanjutkan ceritamu' : 'Ceritakan rumahmu'}</a><a class="btn garis" href="#jelajah">Masuk ke rumah contoh</a></div></div>
      <div class="hero-maket" id="maket" role="img" aria-label="Maket 3D rumah contoh dua lantai, bisa diputar"></div></section>
    <section class="isi"><h2>Dari cerita sampai jadi rumah 3D</h2><ol class="alur">
      <li><div class="gbr alas">${maketBrief({ ...briefKosong(), lebar: 8, panjang: 13, lantai: 1, kebiasaan: ['Mobil'], tanpaUkuran: true })}</div><h3>Kamu bercerita</h3><p>Delapan pertanyaan bergambar, sekitar lima menit. Boleh berhenti dan lanjut besok.</p></li>
      <li><div class="gbr alas">${denah(versiRumah(1), 1, { ukuran: false })}</div><h3>Tim merancang</h3><p>Tim kami merancang dan memeriksa tiap ruang. Kemajuannya kelihatan seperti melacak paket.</p></li>
      <li><div class="gbr alas dekat">${denah(versiRumah(1), 1, { ukuran: false, jarum: aktifContoh(), bingkai: "-.3 5.5 4.9 3.7" })}<p>Jendelanya kekecilan, kamar jadi gelap</p></div><h3>Kamu tancapkan jarum</h3><p>Ada yang kurang pas? Ketuk bagiannya di rumah 3D, tulis maunya, kirim.</p></li></ol></section>
    <section class="isi"><h2>Lihat hasilnya sampai ke perabot</h2><p>Setiap ruang dikirim sebagai foto dan ruang 3D. Sofa, TV, tanaman, sampai hiasan dinding bisa kamu ganti sendiri.</p>${galeri('v2', [['tamu', 'Ruang tamu'], ['keluarga', 'Ruang keluarga'], ['utama', 'Kamar utama'], ['dapur', 'Dapur dan ruang makan']])}</section>
    <section class="isi" id="paket"><h2>Harga jelas dari awal</h2><div class="paket">${PAKET.map((q) => `<article${q.saran ? ' class="saran"' : ''}><h3>${q.nama}</h3><p class="harga">${rp(q.harga)}</p><p class="syarat">${q.revisi} kali revisi, draf pertama ${q.hari} hari kerja</p><ul>${q.isi.map((t) => `<li>${IK.cek}${t}</li>`).join('')}</ul><button class="btn ${q.saran ? 'kuning' : 'tinta'}" data-a="pilih-paket" data-v="${q.id}">Pilih ${q.nama}</button></article>`).join('')}</div><p class="kecil">Harga contoh, belum final.</p></section>
    </main>` + kakiHal;
    viewer = buatViewer($('#maket'), { rumah: versiRumah(2), geser: innerWidth > 820 ? 0.4 : 0, gulir: true });
  },

  brief() {
    const b = S.brief, n = S.langkah, akhir = LANGKAH.length - 1, L = LANGKAH[n];
    app.innerHTML = `<div class="tanya"><header class="kepala-t"><button class="bulat" data-a="mundur" aria-label="${n ? 'Pertanyaan sebelumnya' : 'Kembali ke beranda'}">${IK.balik}</button><div class="ukur" role="progressbar" aria-label="Kemajuan" aria-valuemin="1" aria-valuemax="${akhir + 1}" aria-valuenow="${n + 1}"><i style="width:${((n + 1) / (akhir + 1)) * 100}%"></i></div><span>${n + 1} dari ${akhir + 1}</span></header>
    <div class="tanya-isi"><aside class="alas" id="iso">${sampingBrief()}</aside><main><h1>${L.judul}</h1><p class="bantu">${L.bantu}</p><form id="f" novalidate>${L.isi(b)}</form></main></div>
    <footer class="kaki-t"><span class="kecil" id="salah" role="alert">Jawaban tersimpan otomatis</span><button class="btn kuning" data-a="maju">${n === akhir ? 'Kirim ke tim' : 'Lanjut'}</button></footer></div>`;
  },

  pesanan() {
    const o = aktif(), q = paket(o.brief.paket), terkirim = o.catatan.filter((c) => c.status !== 'konsep');
    const info = [
      ['Tim akan membaca brief kamu', `Perkiraan draf pertama ${tgl(o.tenggat)}.`],
      ['Rumahmu sedang dirancang', `Perkiraan draf pertama ${tgl(o.tenggat)}.`],
      [`Draf ${o.versi} siap dilihat`, `Masuk ke rumahnya, lalu tancapkan jarum di bagian yang mau diubah. Sisa revisi ${o.sisa} kali.`],
      ['Tim sedang merevisi', `${terkirim.filter((c) => c.versi === o.versi && c.status === 'selesai').length} dari ${terkirim.filter((c) => c.versi === o.versi).length} catatan sudah dikerjakan. Perkiraan draf ${o.versi + 1} siap ${tgl(o.tenggat)}.`],
      ['Desain rumahmu selesai', 'Link 3D, denah, dan daftar volume bisa dibuka kapan saja.'],
    ][o.status];
    const jejak = o.status === 3 || o.versi > 1 ? [0, 1, 2, 3, 4] : [0, 1, 2, 4];
    const lewat = (i) => (o.status === 2 && o.versi > 1 ? i <= 3 && i !== 2 : i < o.status);
    const urut = o.status === 2 && o.versi > 1 ? [0, 1, 3, 2, 4] : jejak;
    const ket = { 0: tgl(o.masuk), 1: 'Paket ' + q.nama, 2: o.versi ? `Draf ${o.versi}` : '', 3: terkirim.length ? `${terkirim.length} catatan dikirim` : '', 4: '' };
    app.innerHTML = kepala('pesanan') + `<main class="isi pesanan">
      <div class="atas"><div><h1>${info[0]}</h1><p>${info[1]}</p></div>${S.pesanan.filter((x) => !x.contoh).length ? `<label class="pilih">Pesanan<select id="ganti" data-c="ganti">${S.pesanan.filter((x) => !x.contoh || x.id === 'DK-014').map((x) => `<option value="${x.id}"${x === o ? ' selected' : ''}>${x.id}, ${esc(x.brief.nama)}</option>`).join('')}</select></label>` : ''}</div>
      <div class="dua"><div class="kartu-draf alas">${o.versi ? '<div class="maket" id="maket" role="img" aria-label="Maket 3D rumahmu, bisa diputar"></div>' : maketBrief(o.brief)}
        <div class="baris">${o.status === 4 ? '<a class="btn kuning" href="#hasil">Buka hasil akhir</a>' : o.versi ? `<a class="btn kuning" href="#draf">Masuk ke draf ${o.versi}</a>` : ''}${o.versi > 1 ? '<a class="btn garis" href="#banding">Bandingkan versi</a>' : ''}</div></div>
      <div><ol class="lacak">${urut.map((i) => `<li class="${i === o.status ? 'kini' : lewat(i) ? 'lewat' : ''}"${i === o.status ? ' aria-current="step"' : ''}><i>${lewat(i) || o.status === 4 ? IK.cek : ''}</i><div><b>${TAHAP[i]}</b>${(lewat(i) || i === o.status) && ket[i] ? `<span>${ket[i]}</span>` : ''}</div></li>`).join('')}</ol>
      <p class="wa">Setiap tahap berganti, kabarnya dikirim ke WhatsApp ${esc(o.brief.wa)}.</p></div></div>
      <details class="lipat"><summary>Brief yang kamu kirim</summary>${ringkas(o.brief)}</details></main>` + kakiHal;
    if (o.versi) viewer = buatViewer($('#maket'), { rumah: versiRumah(o.versi), gulir: true });
  },

  draf() { layar3D(aktif(), false); },
  tinjau() { const o = S.pesanan.find((q) => q.id === timPilih); if (!o) return pergi('tim'); layar3D(o, false, true); },
  jelajah() { layar3D(null, true); },

  banding() {
    const o = aktif(); if (o.versi < 2) return pergi('pesanan');
    const a = versiRumah(1), b = versiRumah(2);
    app.innerHTML = kepala('pesanan') + `<main class="isi"><a class="kembali" href="#pesanan">${IK.balik}Pesanan</a><h1>Yang berubah di draf 2</h1><ol class="ubah">${b.perubahan.map((q) => `<li>${esc(q.teks)}</li>`).join('')}</ol>
    ${b.lantai.map((_, i) => b.lantai.length - 1 - i).map((i) => `<h2>${b.lantai[i].nama}</h2><div class="sanding"><figure><figcaption>Draf 1</figcaption>${denah(a, i, { ukuran: false })}</figure><figure><figcaption>Draf 2</figcaption>${denah(b, i, { ukuran: false, beda: b.perubahan })}</figure></div>`).join('')}
    <div class="baris"><a class="btn kuning" href="#draf">Masuk ke draf ${o.versi}</a></div></main>` + kakiHal;
  },

  hasil() {
    const o = aktif(); if (o.status !== 4) return pergi('pesanan');
    const r = versiRumah(o.versi), q = o.brief.paket;
    app.innerHTML = kepala('pesanan') + `<main><section class="hero alas"><div class="hero-teks"><h1>Rumah ${esc(o.brief.nama)}</h1><p>Tunjukkan ke keluarga dan tukang. Semua bisa dibuka tanpa memasang aplikasi.</p>
      <div class="baris"><a class="btn kuning" href="#jelajah">Masuk ke rumah 3D</a><button class="btn garis" data-a="salin">Salin link rumah</button></div></div><div class="hero-maket" id="maket" role="img" aria-label="Maket 3D rumah, bisa diputar"></div></section>
      <div class="isi hasil"><h2>Foto ruangan</h2>${diganti(r, o.tukar).length ? '<p>Foto memakai barang bawaan draf. Barang pilihanmu tampil di rumah 3D.</p>' : ''}${galeri('v' + o.versi, FOTO_RUANG)}<h2>Denah</h2><div class="sanding">${r.lantai.map((l, i) => `<figure><figcaption>${l.nama}</figcaption>${denah(r, i)}</figure>`).join('')}</div>
      <h2>Volume pekerjaan</h2><p>Dihitung dari model 3D. ${q === 'konsep' ? 'Rencana biaya tidak termasuk paket Konsep 3D.' : 'Tim memakai angka ini untuk menyusun RAB.'}</p><dl class="vol">${volume(r).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></main>` + kakiHal;
    viewer = buatViewer($('#maket'), { rumah: r, tukar: tukarDari(o), geser: innerWidth > 820 ? 0.4 : 0, gulir: true });
  },

  tim() {
    const o = S.pesanan.find((q) => q.id === timPilih), urut = [...S.pesanan].sort((a, b) => (a.status === 4) - (b.status === 4) || a.tenggat - b.tenggat);
    const giliran = (q) => [0, 1, 3].includes(q.status), kel = [['Giliran tim', urut.filter(giliran)], ['Menunggu klien', urut.filter((q) => q.status === 2)], ['Selesai', urut.filter((q) => q.status === 4)]];
    app.innerHTML = kepala('tim') + `<main class="tim${o ? ' buka' : ''}"><section class="antre"><h1>Antrean</h1>${kel.map(([n, isi]) => (isi.length ? `<h2>${n}<span>${isi.length}</span></h2>` : '') + isi.map((q) => {
      const hari = Math.ceil((q.tenggat - Date.now()) / 864e5), mepet = giliran(q) && hari <= 2;
      return `<button class="kerja" data-a="buka" data-v="${q.id}"${q === o ? ' aria-current="true"' : ''}><b>${esc(q.brief.nama)}</b><span class="st s${q.status}">${TAHAP[q.status]}</span><span>${q.id}, ${paket(q.brief.paket).nama}</span><span${mepet ? ' class="mepet"' : ''}>${q.status === 4 ? 'Tuntas' : !giliran(q) ? `Draf ${q.versi}` : hari < 0 ? `Lewat ${-hari} hari` : hari === 0 ? 'Hari ini' : `${hari} hari lagi`}</span></button>`;
    }).join('')).join('')}</section><section class="rinci">${o ? rinci(o) : '<p class="kosong">Pilih pesanan untuk melihat brief dan catatan revisinya.</p>'}</section></main>`;
  },
};
const aktifContoh = () => [{ no: 1, lantai: 1, pos: [1.4, 4, 8.2] }];

const ringkas = (b) => `<dl class="ringkas">${[
  ['Tanah', `${m(b.lebar)} × ${m(b.panjang)} m, ${b.posisi.toLowerCase()}`, 0], ['Rumah', `${b.lantai} lantai, ${b.kamar} kamar tidur, ${b.mandi} kamar mandi`, 1], ['Kebiasaan', [b.kebiasaan.join(', '), b.cerita].filter(Boolean).join('. ') || 'Belum diisi', 2],
  ['Gaya', GAYA.find((g) => g[0] === b.gaya)?.[1] || 'Terserah tim', 3], ['Foto', b.foto.length ? `${b.foto.length} foto` : 'Tidak ada', 4], ['Dana bangun', b.budget || 'Belum tahu', 5], ['Paket', `${paket(b.paket).nama}, ${rp(paket(b.paket).harga)}`, 6],
].map(([k, v, l]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd><button type="button" class="teks" data-a="ke" data-v="${l}" aria-label="Ubah ${k}">Ubah</button></div>`).join('')}</dl>${b.foto.length ? `<div class="fotos">${b.foto.map((f) => `<img src="${f}" alt="Foto kiriman">`).join('')}</div>` : ''}`;

// ---------- brief ----------
const angka = (k, label, min, max, langkah, sat) => `<div class="angka"><label for="${k}">${label}</label><div><button type="button" data-a="tambah" data-k="${k}" data-v="${-langkah}" aria-label="Kurangi ${label}">−</button><input id="${k}" data-k="${k}" type="text" inputmode="decimal" value="${m(S.brief[k])}" data-min="${min}" data-max="${max}"><span>${sat}</span><button type="button" data-a="tambah" data-k="${k}" data-v="${langkah}" aria-label="Tambah ${label}">+</button></div></div>`;
const pilihan = (k, arr) => `<div class="pilihan">${arr.map((t, i) => `<label><input type="radio" name="${k}" id="${k}${i}" data-k="${k}" value="${esc(t)}"${S.brief[k] === t ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;
const LANGKAH = [
  { judul: 'Seberapa besar tanahnya?', bantu: 'Perkiraan dulu tidak apa-apa. Tim akan memastikan ulang.', isi: () => angka('lebar', 'Lebar depan', 4, 30, 0.5, 'm') + angka('panjang', 'Panjang ke belakang', 6, 50, 0.5, 'm') + '<h2>Letak tanahnya</h2>' + pilihan('posisi', ['Diapit rumah lain', 'Di pojok jalan', 'Berdiri sendiri']) },
  { judul: 'Rumahnya mau seperti apa?', bantu: 'Hitung juga kamar untuk anak atau tamu nanti.', isi: () => angka('lantai', 'Lantai', 1, 2, 1, 'lantai') + angka('kamar', 'Kamar tidur', 1, 8, 1, 'kamar') + angka('mandi', 'Kamar mandi', 1, 6, 1, 'kamar') },
  { judul: 'Apa yang ada di keseharianmu?', bantu: 'Pilih sebanyak yang cocok. Ini yang membuat rumahmu tidak sama dengan rumah orang.', isi: (b) => `<div class="pilihan">${KEBIASAAN.map((t, i) => `<label><input type="checkbox" id="keb${i}" data-k="kebiasaan" value="${t}"${b.kebiasaan.includes(t) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div><label class="kolom" for="cerita">Ada cerita lain?<textarea id="cerita" data-k="cerita" rows="3" placeholder="Misalnya: ibu susah naik tangga, jadi kamarnya di bawah">${esc(b.cerita)}</textarea></label>` },
  { judul: 'Mana yang paling kamu suka?', bantu: 'Lihat bentuk dan bahannya saja. Ukuran dan denahnya nanti mengikuti tanahmu.', isi: (b) => `<div class="gaya">${GAYA.map(([id, n, k]) => `<label><input type="radio" name="gaya" id="g-${id}" data-k="gaya" value="${id}"${b.gaya === id ? ' checked' : ''}><span><img src="${FOTO[id]}" alt=""><b>${n}</b><small>${k}</small></span></label>`).join('')}</div>` },
  { judul: 'Punya sketsa atau foto lokasi?', bantu: 'Coretan tangan di kertas pun sangat membantu. Boleh dilewati.', isi: (b) => `<label class="unggah" for="foto">${IK.foto}<b>Pilih foto</b><span>Maksimal 6 foto</span><input type="file" id="foto" accept="image/*" multiple></label><div class="fotos">${b.foto.map((f, i) => `<div><img src="${f}" alt="Foto ${i + 1}"><button type="button" class="bulat" data-a="buang-foto" data-v="${i}" aria-label="Hapus foto ${i + 1}">${IK.tutup}</button></div>`).join('')}</div>` },
  { judul: 'Berapa dana untuk membangun?', bantu: 'Supaya rancangannya masuk akal untuk dibangun. Ini bukan biaya jasa desain.', isi: () => pilihan('budget', BUDGET) },
  { judul: 'Pilih paket, lalu ke mana kabarnya dikirim?', bantu: 'Harga contoh. Kamu bisa ganti paket sebelum mengirim.', isi: (b) => `<div class="pilih-paket">${PAKET.map((q) => `<label><input type="radio" name="paket" id="p-${q.id}" data-k="paket" value="${q.id}"${b.paket === q.id ? ' checked' : ''}><span><b>${q.nama}</b><em>${rp(q.harga)}</em><small>${q.revisi} kali revisi, draf pertama ${q.hari} hari kerja</small></span></label>`).join('')}</div><label class="kolom" for="nama">Nama<input id="nama" data-k="nama" autocomplete="name" value="${esc(b.nama)}"></label><label class="kolom" for="wa">Nomor WhatsApp<input id="wa" data-k="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890" value="${esc(b.wa)}"></label>` },
  { judul: 'Sudah pas semua?', bantu: 'Periksa sebentar sebelum dikirim ke tim.', isi: (b) => ringkas(b) },
];
const cekLangkah = (n) => {
  const b = S.brief;
  if (n === 0 && !(b.lebar >= 4 && b.lebar <= 30)) return ['lebar', 'Lebar tanah antara 4 dan 30 m'];
  if (n === 0 && !(b.panjang >= 6 && b.panjang <= 50)) return ['panjang', 'Panjang tanah antara 6 dan 50 m'];
  if (n === 6 && !b.nama.trim()) return ['nama', 'Isi nama supaya tim tahu memanggil siapa'];
  if (n === 6 && !/^(\+?62|0)8\d{7,11}$/.test(b.wa.replace(/[\s-]/g, ''))) return ['wa', 'Nomor WhatsApp diawali 08 atau 62, contohnya 0812 3456 7890'];
};
function ubahAngka(k, v) {
  const el = document.getElementById(k), min = +el.dataset.min, max = +el.dataset.max;
  S.brief[k] = Math.min(max, Math.max(min, Math.round(v * 100) / 100)); el.value = m(S.brief[k]); gambarIso();
}
const ukIso = () => (innerWidth > 820 ? { lebarSvg: 620, tinggi: 520 } : { lebarSvg: 380, tinggi: 190 });
const sampingBrief = () => (S.langkah === 3 && S.brief.gaya ? `<img src="${FOTO[S.brief.gaya]}" alt="Rumah gaya ${GAYA.find((g) => g[0] === S.brief.gaya)[1]}">` : maketBrief(S.brief, ukIso()));
const gambarIso = () => { simpan(); const e = document.getElementById('iso'); if (e) e.innerHTML = sampingBrief(); };

const FOTO_RUANG = [['luar', 'Tampak depan'], ['tamu', 'Ruang tamu'], ['tv', 'Ruang TV'], ['dapur', 'Dapur dan ruang makan'], ['usaha', 'Ruang usaha'], ['keluarga', 'Ruang keluarga'], ['utama', 'Kamar utama'], ['kamar3', 'Kamar 3'], ['kamar2', 'Kamar 2'], ['km2', 'Kamar mandi']];

// ---------- layar 3D ----------
function layar3D(o, bebas, tim = false) {
  if (!bebas && !o.versi && !tim) return pergi('pesanan');
  const selesai = !bebas && o.status === 4, sewaktu = aktif();
  const versi = bebas ? (sewaktu.status === 4 ? sewaktu.versi : 2) : tim ? UI.versiTim || o.versi || 1 : (UI.versi = Math.min(UI.versi || o.versi, o.versi));
  const r = versiRumah(versi), bisa = !bebas && !tim && o.status === 2 && versi === o.versi;
  const cat = () => (bebas ? [] : o.catatan.filter((c) => c.versi === versi && !(tim && c.status === 'konsep')));
  const milik = bebas ? (sewaktu.status === 4 ? sewaktu : null) : o, henti = tur(r, milik?.brief, milik?.tur);
  const tukar = tukarDari(bebas ? null : o), bolehTukar = bebas || bisa;
  UI = { ...UI, tandai: false, baru: null, barang: null };
  app.innerHTML = `<div class="d3"><header><a class="bulat" href="#${bebas ? (sewaktu.status === 4 ? 'hasil' : 'beranda') : tim ? 'tim' : 'pesanan'}" aria-label="Kembali">${IK.balik}</a><h1>${bebas ? (milik ? `Rumah ${esc(milik.brief.nama)}` : 'Rumah contoh') : `Draf ${versi}${tim ? ', ' + esc(o.brief.nama) : ''}`}</h1>${!bebas && !tim && o.versi > 1 ? `<div class="segmen kcl" role="group" aria-label="Versi">${Array.from({ length: o.versi }, (_, i) => `<button data-a="versi" data-v="${i + 1}" aria-pressed="${versi === i + 1}">Draf ${i + 1}</button>`).join('')}</div>` : ''}</header>
    <div class="panggung alas" id="p3"><div id="jarum"></div><div class="lift" role="group" aria-label="Bagian rumah">${[['utuh', 'Utuh', 'Rumah utuh'], ...r.lantai.map((l, i) => [i, 'Lt ' + (i + 1), l.nama]).reverse()].map(([v, n, a]) => `<button data-a="lantai" data-v="${v}" aria-label="${a}">${n}</button>`).join('')}</div><p class="petunjuk" id="petunjuk"></p><button class="keliling" id="keliling" data-a="keliling">${IK.putar}Ajak keliling</button><div id="tur"></div></div>
    <div class="kendali"><div class="segmen" role="group" aria-label="Cara melihat">${[['maket', 'Maket'], ['atas', 'Dari atas'], ['masuk', 'Masuk']].map(([v, n]) => `<button data-a="mode" data-v="${v}">${n}</button>`).join('')}</div>
      <div class="ruangan" id="ruangan"></div></div>
    ${bebas ? `<aside class="catatan bebas" id="catatan"><div class="daftar">${r.lantai.map((l, i) => `<h2>${l.nama}</h2>${l.ruang.map((q) => `<button class="ruang-b" data-a="masuki" data-l="${i}" data-v="${q.id}"><span>${esc(q.nama)}</span><span>${m(q.w)} × ${m(q.d)} m</span></button>`).join('')}`).reverse().join('')}</div><div class="aksi"><a class="btn kuning" href="#brief">Ceritakan rumahmu</a></div></aside>` : `<aside class="catatan" id="catatan"></aside>`}</div>`;
  let jm = []; const isiBebas = bebas ? $('#catatan').innerHTML : '';
  const taruh = (pos) => { for (const p of pos) { const e = document.getElementById('j-' + p.id); if (e) { e.style.transform = `translate(${p.x}px,${p.y}px)`; e.hidden = !p.tampak; } } };
  const segar = () => {
    if (!viewer) return;
    const k = viewer.keadaan;
    app.querySelectorAll('[data-a=lantai]').forEach((b) => b.setAttribute('aria-pressed', String(k.lantai) === b.dataset.v));
    app.querySelectorAll('[data-a=mode]').forEach((b) => b.setAttribute('aria-pressed', k.mode === b.dataset.v));
    $('#ruangan').innerHTML = k.mode === 'masuk' ? r.lantai[k.lantai].ruang.map((q) => `<button data-a="ruang" data-v="${q.id}" aria-pressed="${q.id === k.ruang}">${esc(q.nama)}</button>`).join('') : '';
    $('#petunjuk').textContent = UI.tur || UI.sambut ? '' : UI.tandai ? 'Ketuk bagian yang mau diubah' : UI.barang ? '' : k.mode === 'masuk' ? (bolehTukar ? 'Geser menengok, ketuk untuk ganti' : 'Geser untuk menengok') : bolehTukar && k.lantai !== 'utuh' ? 'Ketuk barang untuk menggantinya' : '';
    $('.d3').classList.toggle('menandai', !!UI.tandai);
    jm = [...cat(), ...(UI.baru ? [UI.baru] : [])];
    $('#jarum').innerHTML = jm.map((c) => `<button class="jarum ${c.status}" id="j-${c.id}" data-a="lihat" data-v="${c.id}" hidden aria-label="Catatan ${c.no}, ${esc(c.ruang)}"><span>${c.no}</span></button>`).join('');
    viewer.jarum(jm, taruh); $('#keliling').hidden = !!(UI.tur || UI.tandai || UI.baru || UI.barang || UI.sambut); gambarTur(); $('.d3').classList.toggle('bertur', !!(UI.tur || UI.sambut)); $('.d3').classList.toggle('disambut', !!UI.sambut);
    const C0 = $('#catatan'), brg = UI.barang && cariBarang(r, UI.barang); viewer.sorot(brg ? UI.barang : null); C0.classList.toggle('memilih', !!brg);
    if (brg) {
      const g = KATALOG[golongan(brg.q)], kini = pilihanBarang(brg.q, tukar[UI.barang]), asli = pilihanBarang(brg.q);
      C0.innerHTML = `<div class="judul-b"><div><h2>${g.n}</h2><p class="kecil">${brg.ruang ? esc(brg.ruang.nama) : 'Bagian luar'}</p></div><button class="bulat" data-a="tutup-barang" aria-label="Tutup pilihan barang">${IK.tutup}</button></div><div class="rak" role="group" aria-label="Pilihan ${g.n.toLowerCase()}">${g.isi.map((e) => `<button data-a="pilih-barang" data-v="${e.id}" aria-pressed="${e === kini}">${e.id === 'kosong' ? `<i>${IK.tutup}</i>` : `<img src="aset/katalog/${e.id}.webp" alt="" width="200" height="160" loading="lazy">`}<span>${e.n}</span></button>`).join('')}</div>${kini !== asli ? '<button class="btn polos" data-a="barang-asli">Kembalikan ke semula</button>' : ''}`;
      return;
    }
    if (bebas) { if (!$('.daftar')) C0.innerHTML = isiBebas; return; }
    const baru = cat().filter((c) => c.status === 'konsep'), C = $('#catatan');
    if (UI.baru) {
      C.innerHTML = `<form id="f-catat"><label class="kolom" for="isi-catat">Apa yang mau diubah di ${esc(UI.baru.ruang)}?<textarea id="isi-catat" rows="3" placeholder="Misalnya: jendelanya kurang besar">${esc(UI.baru.teks)}</textarea></label><div class="baris"><button class="btn kuning">Simpan catatan</button><button type="button" class="btn polos" data-a="batal-catat">Batal</button></div></form>`;
      $('#isi-catat').focus({ preventScroll: true });
    } else C.innerHTML = `<div class="daftar">${cat().length ? cat().map((c) => `<div class="butir${UI.sorot === c.id ? ' sorot' : ''}"><button class="ke" data-a="lihat" data-v="${c.id}"><i class="no ${c.status}">${c.no}</i><span><b>${esc(c.ruang)}</b>${esc(c.teks)}${c.balasan ? `<small>Tim: ${esc(c.balasan)}</small>` : ''}</span></button>${c.status === 'konsep' ? `<button class="bulat" data-a="hapus-catat" data-v="${c.id}" aria-label="Hapus catatan ${c.no}">${IK.tutup}</button>` : ''}</div>`).join('') : `<p>${bisa ? 'Ada yang kurang pas? Tancapkan jarum di situ. Perabot bisa langsung kamu ganti dengan mengetuknya.' : 'Tidak ada catatan di draf ini.'}</p>`}</div>
      ${bisa ? `<div class="aksi"><button class="btn ${UI.tandai || baru.length ? 'polos' : 'kuning'}" data-a="tandai">${UI.tandai ? 'Batal menandai' : IK.jarum + 'Tancapkan jarum'}</button>${baru.length ? `<button class="btn kuning" data-a="kirim-revisi">Kirim ${baru.length} catatan</button>` : '<button class="btn polos" data-a="setuju">Setujui desain</button>'}</div>` : `<p class="kecil">${selesai ? 'Desain ini sudah disetujui.' : tim ? 'Tampilan tim. Klien tidak melihat halaman ini.' : versi < o.versi ? 'Ini draf lama. Catatan baru ditulis di draf terbaru.' : 'Catatan sudah di tangan tim. Kamu bisa menandai lagi di draf berikutnya.'}</p>`}`;
  };
  viewer = buatViewer($('#p3'), {
    rumah: r, tukar,
    onKetuk: (h) => { if (UI.sambut) return; if (UI.tur) { UI.tur.jeda = true; return gambarTur(); } if (!UI.tandai) { const ada = bolehTukar && !UI.baru && h.barang; if (ada || UI.barang) { UI.barang = ada ? h.barang : null; segar(); $('.rak [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } return; } UI.tandai = false; UI.baru = { id: 'c' + Date.now(), no: Math.max(0, ...cat().map((c) => c.no)) + 1, versi, ...h, teks: '', status: 'konsep' }; segar(); },
  });
  UI.tur = null; UI.henti = henti; UI.sambut = null; UI.bisa = bisa;
  if (!bebas && !tim && o.status === 2 && !o.dibuka) { UI.sambut = 'bangun'; UI.lewati = viewer.bangun(() => { if (UI.sambut) { UI.sambut = 'siap'; segar(); $('#tur .kuning')?.focus({ preventScroll: true }); } }); if (matchMedia('(prefers-reduced-motion:reduce)').matches) UI.lewati(); }
  UI.segar = segar; UI.tukar = tukar; UI.r = r; UI.cat = cat; UI.o = o; segar();
  if (tim && UI.sorotTim) { const id = UI.sorotTim; UI.sorotTim = null; A.lihat(id); }
}

// ---------- sambutan dan tur keliling ----------
const LAMA_TUR = 9000; let jamTur = 0;
const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function gambarTur() {
  const e = $('#tur'); if (!e) return; const t = UI.tur;
  if (UI.sambut) { const k = UI.sambut === 'siap'; e.innerHTML = `<div class="sambut${k ? ' siap' : ''}"><p class="sapa">${k ? 'Selamat datang di rumahmu,' : 'Rumahmu sedang disiapkan'}</p>${k ? `<h2>${esc(UI.o.brief.nama)}</h2><div class="baris"><button class="btn kuning" data-a="keliling">${IK.putar}Ajak saya keliling</button><button class="btn garis" data-a="sendiri">Lihat sendiri</button></div>` : '<button class="btn garis" data-a="lewati">Lewati</button>'}</div>`; return; }
  if (!t) { e.innerHTML = ''; return; }
  const n = UI.henti.length, akhir = t.i >= n, q = UI.henti[t.i];
  e.innerHTML = `<div class="kartu-tur" role="group" aria-label="Tur keliling rumah"><div class="titik" aria-hidden="true">${UI.henti.map((_, i) => `<i class="${i < t.i ? 'lewat' : i === t.i ? 'kini' + (t.jeda ? ' jeda' : '') : ''}"></i>`).join('')}</div>
    ${akhir ? `<h2>Begitulah rumahmu${UI.o && !UI.bisa ? '' : UI.o ? ', ' + esc(UI.o.brief.nama) : ' nanti'}</h2><p>${UI.bisa ? 'Ada yang kurang pas? Tancapkan jarum di situ. Kalau sudah cocok, desainnya bisa kamu setujui.' : 'Kamu bisa masuk ke ruang mana saja dan menengok sendiri.'}</p><div class="baris"><button class="btn kuning" data-a="tutup-tur">Lihat-lihat sendiri</button><button class="btn garis" data-a="keliling">Ulangi</button></div>`
      : `<div class="kepala-tur"><h2>${esc(q.nama)}</h2><span>${q.ukuran}</span><button class="bulat" data-a="tutup-tur" aria-label="Tutup tur">${IK.tutup}</button></div><p aria-live="polite">${esc(q.teks)}</p><div class="baris"><button class="btn garis kotak" data-a="jeda-tur" aria-label="${t.jeda ? 'Jalankan tur' : 'Jeda tur'}">${t.jeda ? IK.putar : IK.jeda}</button>${UI.bisa ? '<button class="btn garis" data-a="ubah-ini">Ubah di sini</button>' : ''}<button class="btn kuning" data-a="lanjut-tur">${t.i === n - 1 ? 'Selesai' : 'Lanjut'}</button></div>`}</div>`;
}
function langkahTur(i) {
  clearTimeout(jamTur); const t = UI.tur, V0 = viewer; if (!t) return; t.i = i; const q = UI.henti[i], tirai = $('#p3');
  tirai.classList.add('gelap');
  setTimeout(() => {
    if (viewer !== V0 || UI.tur !== t || t.i !== i) return;
    if (q) V0.tengok(q.lantai, q.id, tenang()); else V0.atur({ mode: 'maket', lantai: 'utuh', ruang: null });
    UI.segar(); $(`[data-a=ruang][aria-pressed=true]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); setTimeout(() => tirai.classList.remove('gelap'), 120); if (q && !t.jeda) jamTur = setTimeout(maju, LAMA_TUR);
    function maju() { if (viewer === V0 && UI.tur === t && t.i === i && !t.jeda) langkahTur(i + 1); }
  }, tenang() ? 0 : 280);
}
const sudahiTur = () => { clearTimeout(jamTur); if (UI.sambut) { UI.o.dibuka = Date.now(); simpan(); } UI.sambut = null; UI.tur = null; viewer?.diam(); $('#p3')?.classList.remove('gelap'); };

// ---------- sisi tim ----------
const BALASAN = ['Sudah diperbaiki', 'Sudah digeser', 'Sudah dibesarkan', 'Belum bisa, terhalang struktur'];
const langkahKerja = (o) => {
  const c = o.catatan.filter((q) => q.versi === o.versi && q.status !== 'konsep'), beres = c.filter((q) => q.status === 'selesai').length, awas = periksa(versiRumah(o.versi + 1)).filter((h) => !h.ok).length, l = o.langkah || {};
  const hal = o.status === 1 ? [{ id: 'brief', n: 'Baca brief', k: o.brief.cerita ? esc(o.brief.cerita) : 'Klien tidak menulis cerita tambahan.' }, { id: 'denah', n: 'Susun denah', k: `Tanah ${m(o.brief.lebar)} × ${m(o.brief.panjang)} m, ${o.brief.lantai} lantai, ${o.brief.kamar} kamar tidur` }, { id: 'isi', n: 'Isi perabot dan bahan', k: 'Gaya ' + (GAYA.find((g) => g[0] === o.brief.gaya)?.[1].toLowerCase() || 'terserah tim') }]
    : [{ id: 'catatan', n: 'Kerjakan catatan klien', ok: beres === c.length, oto: `${beres} dari ${c.length} dicentang` }];
  return [...hal, { id: 'periksa', n: 'Ukuran lolos pemeriksaan', ok: !awas, oto: awas ? `${awas} hal perlu dilihat` : 'Dicek otomatis' }, { id: 'keliling', n: `Keliling draf ${o.versi + 1} di 3D`, k: 'Masuk ke tiap ruang seperti klien' }].map((q) => ({ ...q, ok: q.oto ? q.ok : !!l[q.id] }));
};
function rinci(o) {
  const c = o.catatan.filter((q) => q.versi === o.versi && q.status !== 'konsep'), sisa = c.filter((q) => q.status !== 'selesai').length, r = o.versi ? versiRumah(o.versi) : null, digarap = [1, 3].includes(o.status), depan = digarap ? versiRumah(o.versi + 1) : null, L = digarap ? langkahKerja(o) : [];
  const aksi = { 0: ['mulai', 'Mulai kerjakan'], 1: ['kirim-draf', 'Kirim draf 1 ke klien'], 3: ['kirim-draf', `Kirim draf ${o.versi + 1} ke klien`] }[o.status];
  return `<button class="kembali" data-a="tutup-rinci">${IK.balik}Antrean</button><div class="atas"><div><h2>${esc(o.brief.nama)}</h2><p>${o.id}, ${esc(o.brief.wa)}. ${o.status === 4 ? 'Selesai.' : `Tenggat ${tgl(o.tenggat)}.`}</p></div>${aksi ? `<button class="btn kuning" data-a="${aksi[0]}" data-v="${o.id}"${sisa ? ' disabled' : ''}>${aksi[1]}</button>` : ''}</div>
  ${sisa ? `<p class="kecil">Selesaikan ${sisa} catatan dulu sebelum mengirim draf berikutnya.</p>` : ''}
  ${digarap ? `<h3>Langkah kerja<span>${L.filter((q) => q.ok).length} dari ${L.length}</span></h3><ol class="langkah">${L.map((q) => `<li class="${q.ok ? 'ok' : ''}">${q.oto ? `<i>${q.ok ? IK.cek : IK.tutup}</i><span>${q.n}<small>${q.oto}</small></span>` : `<label><input type="checkbox" id="l-${q.id}" data-c="langkah" data-o="${o.id}" data-v="${q.id}"${q.ok ? ' checked' : ''}><span>${q.n}${q.k ? `<small>${q.k}</small>` : ''}</span></label>`}</li>`).join('')}</ol><div class="baris"><button class="btn polos" data-a="tinjau" data-v="${o.versi + 1}">Lihat draf ${o.versi + 1} di 3D</button></div>` : ''}
  ${o.status === 3 ? `<h3>Catatan revisi draf ${o.versi}</h3><div class="revisi"><div>${c.map((q) => `<div class="tugas"><label><input type="checkbox" id="t-${q.id}" data-c="beres" data-o="${o.id}" data-v="${q.id}"${q.status === 'selesai' ? ' checked' : ''}><i class="no ${q.status}">${q.no}</i><span><b>${esc(q.ruang)}, ${r.lantai[q.lantai].nama.toLowerCase()}</b>${esc(q.teks)}</span></label><div class="cepat"><button data-a="tinjau-titik" data-v="${q.id}">Lihat di 3D</button>${BALASAN.map((t) => `<button data-a="balas-cepat" data-v="${q.id}" data-t="${t}">${t}</button>`).join('')}</div><input class="balas" id="b-${q.id}" data-c="balas" data-o="${o.id}" data-v="${q.id}" placeholder="Balasan untuk klien" aria-label="Balasan catatan ${q.no}" value="${esc(q.balasan || '')}"></div>`).join('')}</div><div class="peta">${r.lantai.map((_, i) => i).filter((i) => c.some((q) => q.lantai === i)).map((i) => denah(r, i, { jarum: c, ukuran: false })).join('')}</div></div>` : ''}
  ${r && diganti(r, o.tukar).length ? `<h3>Barang pilihan klien</h3><ul class="tukar">${diganti(r, o.tukar).map((b) => `<li><b>${b.gol.n}, ${esc(b.ruang?.nama || 'luar').toLowerCase()} ${r.lantai[b.i].nama.toLowerCase()}</b><span>${b.lama.n} diganti ${b.baru.n.toLowerCase()}</span></li>`).join('')}</ul>` : ''}
  <h3>Pesan WhatsApp untuk klien</h3><div class="pesan-wa"><p>${esc(pesanWa(o, paket(o.brief.paket), tgl))}</p><button class="btn polos" data-a="salin-wa" data-v="${o.id}">${IK.salin}Salin pesan</button></div>
  ${digarap ? `<details class="lipat"${UI.lipatTur ? ' open' : ''} id="lipat-tur"><summary>Cerita tur keliling</summary><p>Kalimat ini muncul saat klien diajak berkeliling. Sudah diisi dari brief, ubah kalau perlu.</p>${tur(depan, o.brief, o.tur).map((q) => `<label class="kolom" for="tr-${q.id}"><span>${esc(q.nama)}${q.minta ? '<em>dari brief</em>' : ''}</span><textarea id="tr-${q.id}" rows="2" data-c="tur" data-o="${o.id}" data-v="${q.id}">${esc(q.teks)}</textarea></label>`).join('')}</details>` : ''}
  <div class="dua"><div><h3>Brief</h3>${ringkas(o.brief)}</div><div><h3>${depan || r ? 'Pemeriksaan draf ' + (depan ? o.versi + 1 : o.versi) : 'Tanah dan bentuk'}</h3>${depan || r ? `<ul class="periksa">${periksa(depan || r).map((h) => `<li class="${h.ok ? 'ok' : 'awas'}">${h.ok ? IK.cek : IK.tutup}<span>${esc(h.teks)}</span></li>`).join('')}</ul>` : `<div class="alas iso-tim">${maketBrief(o.brief)}</div>`}</div></div>
  ${o.versi ? '' : '<p class="kecil">Di prototipe ini semua draf memakai rumah contoh yang sama, jadi pemeriksaannya belum mengikuti brief.</p>'}`;
}

// ---------- aksi ----------
const cariPes = (id) => S.pesanan.find((q) => q.id === id);
const A = {
  ulang() { S = benih(); UI = {}; timPilih = null; simpan(); buka(); kabar('Data contoh dikembalikan'); },
  'pilih-paket'(v) { S.brief.paket = v; simpan(); pergi('brief'); },
  mundur() { if (!S.langkah) return pergi('beranda'); S.langkah--; simpan(); buka(); },
  ke(v) { S.langkah = +v; simpan(); buka(); },
  maju() {
    const s = cekLangkah(S.langkah);
    if (s) { const e = $('#salah'); e.textContent = s[1]; e.classList.add('merah'); const i = document.getElementById(s[0]); i.setAttribute('aria-invalid', 'true'); return i.focus(); }
    if (S.langkah < LANGKAH.length - 1) { S.langkah++; simpan(); return buka(); }
    const q = paket(S.brief.paket), id = 'DK-0' + (14 + S.pesanan.length);
    S.pesanan.push({ id, status: 0, versi: 0, sisa: q.revisi, masuk: Date.now(), tenggat: tambahHari(Date.now(), q.hari), brief: S.brief, catatan: [] });
    S.aktif = id; S.brief = briefKosong(); S.langkah = 0; UI = {}; simpan(); pergi('pesanan'); kabar('Brief terkirim ke tim');
  },
  tambah(v, el) { ubahAngka(el.dataset.k, (S.brief[el.dataset.k] || 0) + +v); },
  'buang-foto'(v) { S.brief.foto.splice(+v, 1); simpan(); buka(); },
  lantai(v) { sudahiTur(); UI.barang = null; viewer.atur({ lantai: v === 'utuh' ? v : +v, ruang: null, ...(v === 'utuh' && viewer.keadaan.mode === 'masuk' ? { mode: 'maket' } : {}) }); UI.segar(); },
  mode(v) { sudahiTur(); viewer.atur({ mode: v, ...(v === 'atas' && viewer.keadaan.lantai === 'utuh' ? { lantai: versiRumah(1).lantai.length - 1 } : {}) }); UI.segar(); },
  ruang(v) { sudahiTur(); UI.barang = null; viewer.atur({ mode: 'masuk', ruang: v }); UI.segar(); $(`[data-a=ruang][data-v="${v}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); },
  masuki(v, el) { sudahiTur(); viewer.atur({ mode: 'masuk', lantai: +el.dataset.l, ruang: v }); UI.segar(); $(`#ruangan [data-v="${v}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); },
  versi(v) { UI.versi = +v; buka(); },
  'pilih-barang'(v) { const q = cariBarang(UI.r, UI.barang).q; if (pilihanBarang(q).id === v) delete UI.tukar[UI.barang]; else UI.tukar[UI.barang] = v; simpan(); viewer.ganti(UI.barang); const g = $('.rak')?.scrollLeft; UI.segar(); const k = $('.rak'); if (k) { k.scrollLeft = g; k.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } },
  'barang-asli'() { delete UI.tukar[UI.barang]; simpan(); viewer.ganti(UI.barang); UI.segar(); },
  'tutup-barang'() { UI.barang = null; UI.segar(); },
  tandai() { sudahiTur(); UI.barang = null; UI.tandai = !UI.tandai; UI.sorot = null; if (UI.tandai && viewer.keadaan.lantai === 'utuh') viewer.atur({ lantai: versiRumah(1).lantai.length - 1 }); UI.segar(); },
  'batal-catat'() { UI.baru = null; UI.segar(); },
  'hapus-catat'(v) { UI.o.catatan = UI.o.catatan.filter((c) => c.id !== v); UI.o.catatan.filter((c) => c.status === 'konsep').forEach((c) => { c.no = UI.o.catatan.filter((x) => x.versi === c.versi).indexOf(c) + 1; }); simpan(); UI.segar(); },
  lihat(v) { const c = UI.cat().find((q) => q.id === v); if (!c) return; sudahiTur(); UI.sorot = v; if (viewer.keadaan.lantai !== c.lantai || viewer.keadaan.mode === 'masuk') viewer.atur({ lantai: c.lantai, mode: 'maket' }); UI.segar(); $('.sorot')?.scrollIntoView({ block: 'nearest' }); },
  'kirim-revisi'() {
    const o = UI.o; if (o.sisa < 1) return kabar('Jatah revisi sudah habis. Hubungi tim untuk menambah.');
    o.catatan.forEach((c) => { if (c.status === 'konsep') c.status = 'dikirim'; }); o.status = 3; o.sisa--; o.tenggat = tambahHari(Date.now(), 3); simpan(); pergi('pesanan'); kabar('Catatan terkirim ke tim');
  },
  setuju(v, el) { if (!UI.yakin) { UI.yakin = true; el.textContent = 'Ya, setujui'; return kabar('Setelah disetujui, desain tidak bisa direvisi lagi'); } UI.yakin = false; document.getElementById('kabar').classList.remove('ada'); UI.o.status = 4; simpan(); pergi('hasil'); },
  salin() { const u = location.href.split('#')[0] + '#jelajah'; Promise.resolve(navigator.clipboard?.writeText(u)).then(() => kabar(navigator.clipboard ? 'Link disalin' : u), () => kabar(u)); },
  buka(v) { timPilih = v; buka(); scrollTo(0, 0); },
  'tutup-rinci'() { timPilih = null; buka(); },
  mulai(v) { const o = cariPes(v); o.status = 1; simpan(); buka(); kabar('Klien melihat status: sedang dikerjakan'); },
  keliling() { sudahiTur(); UI.barang = null; UI.baru = null; UI.tandai = false; UI.tur = { i: 0, jeda: tenang() }; langkahTur(0); },
  sendiri() { sudahiTur(); UI.segar(); },
  lewati() { UI.lewati(); },
  'lanjut-tur'() { UI.tur.jeda = tenang(); langkahTur(UI.tur.i + 1); },
  'jeda-tur'() { const t = UI.tur; t.jeda = !t.jeda; if (t.jeda) { clearTimeout(jamTur); viewer.diam(); gambarTur(); } else langkahTur(t.i + 1); $('[data-a=jeda-tur]')?.focus(); },
  'tutup-tur'() { sudahiTur(); UI.segar(); },
  'ubah-ini'() { sudahiTur(); UI.tandai = true; UI.segar(); },
  tinjau(v) { UI = { versiTim: +v }; pergi('tinjau'); },
  'tinjau-titik'(v) { const o = cariPes(timPilih); UI = { versiTim: o.versi, sorotTim: v }; pergi('tinjau'); },
  'balas-cepat'(v, el) { const c = cariPes(timPilih).catatan.find((q) => q.id === v); c.balasan = el.dataset.t; if (!c.balasan.startsWith('Belum')) c.status = 'selesai'; simpan(); buka(); $(`[data-a=balas-cepat][data-v="${v}"][data-t="${el.dataset.t}"]`)?.focus(); },
  'salin-wa'(v) { const o = cariPes(v), t = pesanWa(o, paket(o.brief.paket), tgl), gagal = () => { getSelection().selectAllChildren($('.pesan-wa p')); kabar('Belum bisa disalin otomatis. Teksnya sudah dipilih, tinggal salin.'); }; navigator.clipboard ? navigator.clipboard.writeText(t).then(() => kabar('Pesan disalin, tinggal tempel di WhatsApp'), gagal) : gagal(); },
  'kirim-draf'(v, el) { const o = cariPes(v), kurang = langkahKerja(o).filter((q) => !q.ok).length; if (kurang && !UI.yakin) { UI.yakin = true; el.textContent = 'Tetap kirim'; return kabar(`Masih ada ${kurang} langkah yang belum dicentang`); } UI.yakin = false; o.langkah = {}; o.versi++; o.status = 2; if (!o.contoh || v === 'DK-014') S.aktif = v; UI = {}; simpan(); buka(); kabar(`Draf ${o.versi} terkirim`); },
};
document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) document.getElementById('kabar').classList.remove('ada'); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a !== 'setuju' && b.dataset.a !== 'kirim-draf') UI.yakin = false; A[b.dataset.a]?.(b.dataset.v, b); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'f') return A.maju();
  if (e.target.id === 'f-catat') { const t = $('#isi-catat').value.trim(); if (!t) { kabar('Tulis dulu apa yang mau diubah'); return $('#isi-catat').focus(); } UI.baru.teks = t; UI.o.catatan.push(UI.baru); UI.sorot = UI.baru.id; UI.baru = null; simpan(); UI.segar(); }
});
document.addEventListener('input', (e) => {
  const t = e.target, k = t.dataset.k;
  if (t.id === 'isi-catat') { UI.baru.teks = t.value; return; }
  if (t.dataset.c === 'tur') { const o = cariPes(t.dataset.o); (o.tur ??= {})[t.dataset.v] = t.value; return simpan(); }
  if (t.dataset.c === 'balas') { cariPes(t.dataset.o).catatan.find((c) => c.id === t.dataset.v).balasan = t.value; return simpan(); }
  if (!k) return;
  t.removeAttribute('aria-invalid');
  if (k === 'kebiasaan') S.brief.kebiasaan = [...app.querySelectorAll('[data-k=kebiasaan]:checked')].map((q) => q.value);
  else if (t.dataset.min) { const n = parseFloat(t.value.replace(',', '.')); if (n >= +t.dataset.min && n <= +t.dataset.max) { S.brief[k] = n; gambarIso(); } return; }
  else S.brief[k] = t.value;
  gambarIso();
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.min) { const n = parseFloat(t.value.replace(',', '.')); ubahAngka(t.dataset.k, t.dataset.k === 'lebar' || t.dataset.k === 'panjang' ? n || S.brief[t.dataset.k] : Math.round(n) || S.brief[t.dataset.k]); }
  else if (t.dataset.c === 'ganti') { S.aktif = t.value; UI = {}; simpan(); buka(); }
  else if (t.dataset.c === 'langkah') { (cariPes(t.dataset.o).langkah ??= {})[t.dataset.v] = t.checked; simpan(); buka(); document.getElementById(t.id)?.focus(); }
  else if (t.dataset.c === 'beres') { cariPes(t.dataset.o).catatan.find((c) => c.id === t.dataset.v).status = t.checked ? 'selesai' : 'dikirim'; simpan(); buka(); document.getElementById(t.id)?.focus(); }
  else if (t.id === 'foto') {
    for (const f of [...t.files].slice(0, 6 - S.brief.foto.length)) {
      try { const g = await createImageBitmap(f), s = Math.min(1, 640 / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = g.width * s; c.height = g.height * s; c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); S.brief.foto.push(c.toDataURL('image/jpeg', 0.72)); } catch { kabar('Foto itu tidak bisa dibuka. Pakai JPG atau PNG.'); }
    }
    simpan(); if (rute() === 'brief') buka();
  }
});

// ---------- rute ----------
const rute = () => (LAYAR[location.hash.slice(1)] ? location.hash.slice(1) : 'beranda');
function pergi(h) { if (location.hash === '#' + h) buka(); else location.hash = h; }
let terakhir = '';
function buka() {
  clearTimeout(jamTur); UI.lipatTur = $('#lipat-tur')?.open; viewer?.hapus(); viewer = null;
  const r = rute(), geser = scrollY; document.body.dataset.layar = r;
  try { LAYAR[r](); } catch (e) {
    if (!/WebGL/i.test(e.message)) throw e;
    const w = $('#maket') || $('#p3'); if (w) w.innerHTML = '<p class="tanpa3d">Browser ini belum bisa menampilkan 3D. Coba buka di Chrome atau Safari terbaru.</p>';
  }
  self.DK_VIEWER = viewer; // dipakai tes untuk menunggu gambar selesai
  scrollTo(0, r === terakhir && r !== 'brief' ? geser : 0); terakhir = r;
}
addEventListener('hashchange', buka);
const mulai = (d) => { if (d?.pesanan) S = d; buka(); };
self.claude?.hot?.ready ? self.claude.hot.ready(mulai) : mulai();
