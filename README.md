# Desainkan

Prototipe aplikasi jasa desain rumah. Rencana produknya ada di `docs/rencana-produk.md`.

```bash
npm install
npm run build   # menghasilkan dist/index.html dan dist/aset/
node alat/server.cjs 8080   # buka http://localhost:8080 (model dan foto butuh server, bukan file://)
npm test        # uji alur penuh di 3 ukuran layar (butuh Playwright dan Chromium)
```

| Berkas | Isi |
|---|---|
| `src/data.js` | Paket, harga, pertanyaan brief, pesanan contoh |
| `src/rumah-contoh.js` | Data rumah draf 1 dan draf 2 |
| `src/viewer.js` | Viewer 3D dari data rumah, termasuk cahaya bertahap |
| `src/cahaya.js` | Peta cahaya matang, kisi cahaya untuk barang, tambalan shader |
| `src/bahan.js`, `src/perabot.js` | Bahan (foto asli dan hitungan) dan perabot parametrik |
| `src/katalog.js` | Pilihan barang yang bisa ditukar klien, per golongan |
| `src/gaya-rumah.js` | Empat gaya rumah untuk brief |
| `src/gambar.js` | Denah, maket brief, pemeriksaan, volume |
| `src/app.js`, `src/gaya.css` | Layar dan tampilan |

## Aset dan render

Semua keluaran di bawah sudah tersimpan di `aset/`, jadi langkah ini hanya perlu diulang kalau **bangunan** berubah. Mengganti atau menambah barang tidak perlu render ulang. Butuh Python 3.13 dengan `pip install bpy==5.3.1 pillow`.

```bash
node alat/ekspor.cjs v1:bangunan v2:bangunan v1:penuh v2:penuh katalog:katalog tropis:penuh
python alat/matang.py v1 120        # cahaya matang → aset/cahaya
python alat/foto.py ruang v1 160    # foto tiap ruang → aset/foto
python alat/foto.py gaya tropis 128 # foto gaya untuk brief → src/foto
python alat/foto.py katalog katalog 48 # gambar kecil katalog → aset/katalog
```

Jalankan `npm run build` sebelum `ekspor.cjs`, karena ekspor memakai `dist/`.

Menambah barang: taruh model `.glb` di `aset/model/` (muka menghadap -z, alas di y=0, satuan meter), tambahkan satu baris di `src/katalog.js`, lalu buat gambar kecilnya.

Model dan foto bahan berasal dari Poly Haven (CC0) lewat paket npm `fitout-assets`, daftar pembuatnya di `aset/LISENSI.md`. Kasur, sofa kain, dan kloset dibuat dengan `alat/buat-perabot.py`.
