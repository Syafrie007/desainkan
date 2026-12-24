# Rangkuman Sesi: Model 3D Rumah 2 Lantai (Desain 5) & Ide Aplikasi Jasa Desain Rumah

Dokumen ini untuk melanjutkan pekerjaan di sesi Claude Code. Bahasa komunikasi dengan pengguna: **Bahasa Indonesia** (pengguna memanggil asisten "bang").

---

## 1. Ringkasan singkat

- Berawal dari sketsa tangan denah lantai atas → dijadikan model 3D interaktif (three.js) di browser.
- **Desain 1–4** sudah disimpan (khusus lantai atas) dan **tidak boleh diubah** kecuali diminta.
- **Desain 5** = versi kerja saat ini, sudah menjadi **rumah utuh 2 lantai** (Lantai 1 + Lantai 2) dengan tombol lantai, mode tampilan, jalan-jalan per ruang, instalasi listrik per lantai, daftar ukuran, catatan desain, ekspor GLB, dan RAB (Excel, baru lantai atas).
- Di akhir sesi muncul ide produk: **aplikasi jasa desain rumah untuk orang awam** (lihat bagian 7).

Aturan kerja yang diminta pengguna: *"jangan ada bug, pastikan semua ok"* → setiap perubahan dibangun ulang, semua tombol di semua pilihan lantai diuji (tanpa page error), GLB diekspor dan divalidasi.

---

## 2. Struktur file (workspace sesi ini)

```
b/
  app5.js        ← SUMBER UTAMA Desain 5 (three.js, ±82 KB, satu file)
  elec.py        → elec.json + elec.html  (instalasi listrik lantai 2)
  elec1.py       → elec1.json + elec1.html (instalasi listrik lantai 1)
  exp.b.js       ← skrip ekspor GLB (dipanggil lewat window exp() di halaman)
  v.cjs          ← validator GLB (gltf-validator), cek "err 0 warn 0"
  package.json   ← three@0.160, esbuild, gltf-validator
  app5.vNN.js    ← cadangan bertahap (terakhir v44)
desain-5/
  site/index.html   ← halaman (CSS + markup UI + tabel Ukuran/Listrik/Catatan)
  site/app.js       ← hasil bundle esbuild dari b/app5.js
  Rumah 2 lantai - Desain 5.html  ← versi mandiri (app.js di-inline)
  Rumah 2 lantai - Desain 5.glb   ← ekspor 3D
  *.png             ← denah & foto ruangan
rab/build.py → "RAB Lantai Atas - Desain 5.xlsx" (AHSP SNI, belum termasuk lantai 1, masih lebar 8 m)
sim/kasur.py   ← simulasi jalur kasur 180×200 ke kamar utama
```

### Perintah build & uji
```bash
cd b
npx esbuild app5.js --bundle --minify --outfile=../desain-5/site/app.js
python3 elec.py; python3 elec1.py        # lalu tempel elec*.html ke blok Listrik di index.html
# uji: Playwright + Chrome (swiftshader), klik semua tombol tiap lantai [data-lvb=1,2,0,3], cek pageerror
# ekspor: add_script_tag exp.b.js → base64 exp() → .glb ; node v.cjs
# HTML mandiri: ganti <script src="app.js"> dengan isi app.js (escape </script)
```

---

## 3. Arsitektur kode `app5.js`

- **Koordinat (meter):** x = 0..B kiri→kanan, z = 0..D belakang→depan, y ke atas.
  - `B0=8` (lebar lama), **`B=8.5`** (lebar sekarang), `DX=B-B0`, `D=8.5`, `A=5.1` (garis dinding pemisah kiri/kanan), `W=.12` dinding (`w=.06`), `H=3` tinggi dinding, `FF=3.2` lantai-ke-lantai.
  - Lantai 2 di y=0; grup `lt1` di y=−FF.
  - `R1=B+.8` bibir samping 0,8 m; `F=9.3` bibir depan; `F2=9.5` ujung balkon.
  - Tangga: `r=FF/18`, `tr=3/11`, `ZB=2.75`, `ZT=ZB+6*tr`; `ZE=0` (perpanjangan belakang lantai 1 sudah dihapus).
- **Fungsi `MX(x,z,lv)`:** perabot/label ditulis pada koordinat lebar lama (8 m) lalu digeser ke lebar baru. Objek kiri tetap, yang menempel dinding kanan bergeser +0,5 m, yang di tengah bergeser proporsional. Ada blok "geser perabot dan instalasi listrik" (cluster perabot per kotak pembatas) sebelum blok atap.
- **Dinding:** array `DEF` (lantai 2) dan `DEF1` (lantai 1): `['x'|'z', c, a, b, [[s,e,lo,hi,g,vent], ...]]`.
  - g: 0 lubang, 1 kaca mati, 3 jendela 1 daun engsel bawah buka keluar, 5 dua daun; vent `[y0,y1]` = kisi.
  - Jendela + ventilasi atas berbagi satu kusen.
  - `parseDEF` → `{WL,GL,VN}`; `buildW` generik; `U2` / `U1` dengan `extra` (pintu kaca balkon; pintu lipat kaca ruko + rolling door garasi + `clad()` batu alam).
  - Indeks dinding 0–5 = luar; >5 = sekat dalam (disembunyikan oleh "Kosongkan ruang").
- **Grup:** `walls, floors, furn, dim, det, roof, rdet, elec` (lt2); `lt1{floors1,walls1,furn1,cols1,SLAB1}, dim1, det1, elec1`; caption `cap0`.
- **State `st`:** `{mode:'orbit'|'top'|'walk', h, furn, dim, det, roof, empty, elec, lv}`; lv: 1=Lantai 1, 2=Lantai 2, 0=Semua lantai (berdampingan), 3=Rumah utuh (bertumpuk).
- **Kamera jalan:** `ROOMS2`, `ROOMS1`, `R0()`, `R3` → `[nama,x,z,y,pitch,yBase]`.
- **Helper:** `f()` balok perabot, `box()`, `fl()` lantai, `chip()` / `text()` label (pakai `LVL` untuk MX), `dimH/dimV`, `pic()`, `lathe()`, `chair()`, `moto()`.
- **UI (index.html):** id yang dipakai kode: `c, msg, stage, ttl, hint, ui, rooms, hl, h, ho, furn, dim, det, roof, empty, elec`, tombol `[data-lvb]`, `[data-m]`, `[data-r]`, blok `[data-lv]` di tabel.

---

## 4. Kondisi desain terakhir (Desain 5)

**Ukuran rumah:** 8,5 × 8,5 m (+ bibir samping kanan 0,8 m, teras/balkon depan 2 m). Atap limas 25°, 10,2 × 10,4 m, puncak 5,6 m.

### Lantai 2
| Ruang | As ke as |
|---|---|
| Kamar utama (dinding lurus segaris lorong) | 3,28 × 3,4 |
| Kamar 2 | 4,1 × 1,65 |
| Kamar 3 | 3,28 × 2,6 |
| Mushola + tempat kerja (tanpa sekat, pintu berhadapan kamar utama) | 3 × 3 |
| Ruang keluarga (sound system) | 5,1 × 2,75 |
| Lorong (bersih 1 m) | 1,12 × 4,25 |
| Cuci & wudu | 2 × 1,5 |
| Toilet (tanpa jendela, pakai ventilasi) | 2,4 × 1,5 |
| Balkon | 4,2 × 2 |

- Jendela kamar engsel bawah buka keluar (setengah terbuka); tiang depan batu alam + kisi kayu + lampu up-down.
- Kasur 180×200 bisa masuk kamar utama lewat bukaan mushola.

### Lantai 1
- **Ruang tamu** 3,4 × 6 (pintu utama ganda 1,2 m).
- **Kamar** 3 × 2,75 di pojok kiri depan, taman batu kali di depannya.
- **Ruko salon** 2,1 × 2,75 (pintu lipat kaca).
- **Ruang TV** di tengah:
  - TV gantung tepat di tengah bawah tangga, tanpa perabot lain di sana.
  - Bawah tangga terbuka total, tanpa gudang dan tanpa sekat.
  - Sofa menghadap TV.
- **Dapur + ruang makan** 5,1 × 1,65 (dinding belakang segaris lantai 2):
  - Kitchen set L: 1,4 m di dinding belakang (bak cuci) + 1,6 m di dinding kiri sampai batas tangga (kompor + hood di ujung dekat tangga).
  - Kabinet atas satu lemari bentuk L.
  - Kulkas rapat kiri kusen pintu belakang.
  - Pintu belakang 0,8 m.
  - Meja makan 1,4 × 0,6 di kanan pintu: bangku tanam bersandaran + 2 dingklik, 5 orang.
  - Sisi tangga yang menghadap dapur dibuat lemari 4 pintu mengikuti undakan.
- **Garasi motor** 3,4 × 1,5, rolling door 1,3 m di dinding samping kanan.
- **Tangga:** naik dari dapur 10 anak tangga → bordes pojok (1,96 m) → belok kiri 6 anak tangga sampai ±setengah ruang TV → datar setinggi lantai 2 (±1,4 m) menuju ruang keluarga. Teralis besi hitam 90 cm.
- **Samping kanan** (bawah bibir lantai atas): lantai batu kali kotak hitam-putih ±37 × 40 cm.
- **Dinding luar lantai 1:** batu alam setinggi **1 m** keliling + lis putih. *Pengguna menolak versi fasad penuh ("jelek").*

### UI terbaru (sudah diterapkan)
- Gaya krem hangat + aksen terakota, model di kartu bersudut bulat, header ber-ikon.
- Segmented control untuk lantai & mode (Maket / Dari atas / Masuk).
- Chip ber-ikon yang bisa digeser untuk Perabot, Ukuran, Detail, Atap, Kosongkan ruang, Listrik, dan daftar ruang.
- Pil kaca buram untuk Ukuran / Listrik / Catatan.
- Tombol bulat ber-ikon mata untuk sembunyikan UI.
- Mode gelap otomatis; diuji di HP 390 px dan desktop.

---

## 5. Artifact & deliverable

- Artifact Desain 5 (claude.ai), slug `3a065da3-5862-4ced-b49e-8d56b4c793bf`, versi terakhir `1797842945-4c79`. Judul masih "Denah lantai atas - Desain 5".
- Deliverable: `Rumah 2 lantai - Desain 5.html` (mandiri), `.glb` (validator err 0), PNG denah/ruangan, `RAB Lantai Atas - Desain 5.xlsx`.

## 6. Tawaran yang belum diambil / pekerjaan terbuka

- RAB perlu dihitung ulang untuk lebar 8,5 m dan ditambah lantai 1.
- Tawaran lain yang belum dijawab:
  - pintu kamar dinaikkan jadi 2,2 m
  - kasur kamar utama 180×200
  - lekukan 12 cm di samping pintu balkon diluruskan
  - pintu dapur ke garasi
- Ganti perabot kotak dengan aset GLB CC0 (Kenney, Quaternius, Poly Haven, Sketchfab CC0/CC-BY). Pengguna yang mengunduh, karena jaringan sesi terbatas.
- Video walkthrough: **tidak jadi** ("g usah dibuat video").
- Pelajaran dari salah tafsir selama sesi:
  - "kamar satu" ternyata kamar utama
  - bentuk tangga butuh 2× klarifikasi
  - batu alam maksudnya hanya 1 m

  → selalu konfirmasi bila instruksi ambigu.

---

## 7. Ide produk: Aplikasi Jasa Desain Rumah untuk Orang Awam

**Keputusan pengguna:**
- Model bisnis **jasa**. Pengguna akhir **tidak berinteraksi langsung dengan AI**.
- Aplikasi hanya penyedia jasa: tempat memesan, memantau, dan menerima hasil.
- Eksekusi desain dikerjakan tim pemilik (boleh dibantu AI di belakang layar).
- Hasil akhir untuk klien: **halaman web interaktif 3D** seperti Desain 5.
- Prioritas pertama: **UI/UX bagus, elegan, modern, nyaman di HP**.

**Alur pengguna yang diusulkan:**
1. **Brief bergambar langkah demi langkah:** ukuran tanah, foto sketsa/lokasi, jumlah lantai/kamar, kebiasaan keluarga (mushola, usaha, kendaraan), selera gaya (pilih foto), budget. Bisa disimpan dan dilanjutkan.
2. **Paket & harga jelas di depan:** Konsep 3D / 3D + RAB / + Listrik, jumlah revisi, perkiraan waktu.
3. **Status pesanan ala lacak paket:** brief diterima → dikerjakan → draf siap → revisi → selesai, dengan notifikasi WhatsApp.
4. **Draf berupa link 3D interaktif** (momen "wow").
5. **Revisi dengan menandai langsung di model** (ketuk titik + catatan) → masuk ke tim sebagai daftar rapi.
6. **Riwayat versi**, bisa dibandingkan berdampingan.
7. **Hasil akhir:** link 3D permanen, denah PDF, RAB, tombol bagikan ke keluarga/tukang.

**Sisi tim (dasbor kerja):** antrean pesanan, brief lengkap, catatan revisi per titik, unggah versi baru, tenggat.

**Rekomendasi teknis:**
- Simpan rumah sebagai **data JSON** (ruang, dinding, bukaan, perabot dari katalog), dipisahkan dari viewer three.js. Pelajaran dari sesi ini: semua tertulis langsung di kode sehingga setiap revisi = edit kode.
- Mesin aturan untuk cek otomatis: lebar lorong, arah bukaan pintu, kasur bisa lewat, tinggi bordes.
- Web app / PWA, model ringan untuk HP.
- **Batas legal:** posisikan sebagai *desain konsep*. Gambar kerja PBG dan struktur tetap dari arsitek/insinyur (bisa jadi mitra paket lanjutan).

**MVP yang disarankan:** rumah persegi 1–2 lantai, brief lewat formulir, satu link 3D per klien, revisi lewat penanda di model, dasbor tim sederhana. Desain 5 dipakai sebagai contoh portofolio.

**Langkah berikutnya yang ditawarkan:** mockup layar utama (beranda, brief, status pesanan, draf 3D + penanda revisi, dasbor tim) atau dokumen rencana produk.
