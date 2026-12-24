# Desainkan

Prototipe aplikasi jasa desain rumah. Rencana produknya ada di `docs/rencana-produk.md`.

```bash
npm install
npm run build   # menghasilkan dist/index.html, satu berkas mandiri
npm test        # uji alur penuh di 3 ukuran layar (butuh Playwright dan Chromium)
```

| Berkas | Isi |
|---|---|
| `src/data.js` | Paket, harga, pertanyaan brief, pesanan contoh |
| `src/rumah-contoh.js` | Data rumah draf 1 dan draf 2 |
| `src/viewer.js` | Viewer 3D dari data rumah, termasuk cahaya bertahap |
| `src/bahan.js`, `src/perabot.js` | Tekstur (dihitung, tanpa berkas gambar) dan perabot |
| `src/gaya-rumah.js`, `alat/foto.cjs` | Empat gaya rumah dan pembuat foto rendernya (`node alat/foto.cjs`) |
| `src/gambar.js` | Denah, maket brief, pemeriksaan, volume |
| `src/app.js`, `src/gaya.css` | Layar dan tampilan |
