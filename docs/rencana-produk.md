# Rencana produk Desainkan

Jasa desain konsep rumah untuk orang awam. Klien bercerita, tim merancang, hasilnya rumah 3D yang bisa dimasuki dari HP. Klien tidak berinteraksi dengan AI; tim boleh memakainya di belakang layar.

## Alur yang sudah bisa diklik di prototipe

| Sisi | Layar | Isi |
|---|---|---|
| Klien | Beranda | Maket 3D, cara kerja, paket dan harga |
| Klien | Brief | 8 langkah, maket kecil ikut berubah, tersimpan otomatis |
| Klien | Pesanan | Status ala lacak paket, sisa revisi, perkiraan tanggal |
| Klien | Draf 3D | Rumah utuh, per lantai, dari atas, masuk ruangan, jarum revisi, ganti barang dari katalog |
| Klien | Sambutan dan tur | Saat draf pertama dibuka rumahnya terbangun lantai demi lantai, lalu klien diajak keliling. Tiap ruang disambungkan dengan cerita di brief |
| Klien | Banding | Denah draf 1 dan 2 berdampingan, bagian yang berubah ditandai |
| Klien | Hasil | Foto render tiap ruang, rumah 3D, denah berukuran, volume pekerjaan |
| Tim | Antrean | Dikelompokkan: giliran tim, menunggu klien, selesai. Tenggat mepet ditandai |
| Tim | Rincian | Langkah kerja, catatan yang bisa dibuka di titik 3D-nya, balasan sekali ketuk, pesan WhatsApp siap salin, cerita tur yang sudah terisi, pemeriksaan otomatis, kirim draf |

## Keputusan teknis

- **Rumah disimpan sebagai data**, bukan kode (`src/rumah-contoh.js`). Viewer 3D, denah, pemeriksaan, dan volume semuanya dihitung dari data yang sama, jadi revisi cukup mengubah data.
- **Cahaya dipisah dari barang.** Cahaya bangunan dihitung sekali di Blender dan disimpan; perabot, tanaman, dan hiasan disinari terpisah. Klien bisa mengganti barang seketika tanpa render ulang, dan pilihannya terlihat di sisi tim.
- Jarum menyimpan titik x, y, z, lantai, dan nama ruang, sehingga tim langsung tahu lokasinya.
- Tim tidak bisa mengirim draf berikutnya sebelum semua catatan dicentang.

## Belum ada di prototipe

Akun dan masuk, server dan database, pembayaran, WhatsApp, unggah model oleh tim, PDF, RAB Excel, titik listrik, dan link pribadi per klien. Semua pesanan memakai rumah contoh yang sama. Rumah contoh ini disederhanakan, bukan salinan Desain 5.

## Tahap berikutnya

1. **Uji ke 3–5 calon klien** dengan prototipe ini. Amati di mana mereka bingung.
2. **Versi yang bisa dipakai**: server, database, login klien lewat link, login tim, simpan foto, link 3D per klien.
3. **Notifikasi dan pembayaran**: WhatsApp dan uang muka.
4. **Alat tim**: menyunting data rumah tanpa menulis kode, ekspor PDF dan RAB.

## Keputusan yang menunggu pemilik

- Harga, jumlah revisi, dan lama pengerjaan tiap paket (sekarang angka contoh di `src/data.js`).
- Kapan klien membayar: di depan, uang muka, atau setelah melihat draf 1.
- Nama dan domain final.
- Siapa arsitek atau insinyur mitra untuk klien yang butuh PBG.
