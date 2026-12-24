// Uji alur penuh di HP dan desktop: brief → tim → draf → jarum → revisi → banding → setuju → hasil.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const out = process.env.FOTO || path.join(__dirname, 'foto'); fs.mkdirSync(out, { recursive: true });
const { layani } = require('../alat/server.cjs');
(async () => {
  const sv = await layani(), url = sv.url;
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let gagal = 0;
  for (const [n, w, h, tema] of [['hp', 390, 844, 'light'], ['desktop', 1360, 850, 'dark'], ['kecil', 360, 640, 'light']].filter((q) => !process.argv[2] || q[0] === process.argv[2])) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, colorScheme: tema, hasTouch: n !== 'desktop' }), p = await ctx.newPage();
    p.setDefaultTimeout(20000);
    const cek = (ok, t) => { if (!ok) { gagal++; console.log('GAGAL', n, t); } };
    p.on('pageerror', (e) => cek(false, 'pageerror ' + e.message)); p.on('console', (m) => m.type() === 'error' && cek(false, 'console ' + m.text()));
    const foto = async (t) => { await p.waitForTimeout(700); const lebih = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); cek(lebih <= 0, `${t}: melebar ${lebih}px`); if (n !== 'kecil') await p.screenshot({ path: `${out}/${n}-${t}.png` }); };
    const penuh = async (t) => { await foto(t); if (n !== 'kecil') await p.screenshot({ path: `${out}/${n}-${t}-penuh.png`, fullPage: true }); };
    const a = (s, v) => p.click(`[data-a="${s}"]${v !== undefined ? `[data-v="${v}"]` : ''}`), h1 = () => p.textContent('h1');
    p.on('response', (r) => cek(r.status() < 400, `berkas ${r.status()} ${r.url()}`));
    // ketuk barang di titik tengahnya, dihitung dari kamera viewer
    const ketukBarang = async (id) => {
      await p.waitForFunction((q) => { const V = self.DK_VIEWER; return V?.barang.find((b) => b.q.id === q)?.g; }, id);
      const t = await p.evaluate((q) => self.DK_VIEWER.titik(q), id); const b = await p.locator('canvas').boundingBox(); await p.mouse.click(b.x + t[0], b.y + t[1]);
    };
    try {
      await p.goto(url); await penuh('beranda');
      await a('pilih-paket', 'rab');
      await p.fill('#lebar', '99'); await p.press('#lebar', 'Tab'); cek(await p.inputValue('#lebar') === '30', 'batas lebar');
      await p.fill('#lebar', '8,5'); await a('maju'); await foto('brief-ruang');
      await a('tambah', '1'); await a('maju');
      await p.click('text=Mobil'); await foto('brief-kebiasaan'); await p.reload(); cek(await p.isChecked('#keb3'), 'jawaban tersimpan setelah muat ulang');
      await a('maju'); for (const g of ['Tropis', 'Minimalis', 'Jawa klasik', 'Industrial']) { await p.click('text=' + g); if (n === 'desktop') await foto('gaya-' + g.split(' ')[0]); } await foto('brief-gaya'); await a('maju');
      await p.setInputFiles('#foto', { name: 'sketsa.png', mimeType: 'image/png', buffer: await p.screenshot() }); await p.waitForSelector('.fotos img'); await a('maju');
      await p.click('text=Rp400–700 juta'); await a('maju'); await a('maju'); cek((await p.textContent('#salah')).includes('nama'), 'nama wajib');
      await p.fill('#nama', 'Budi <b>'); await p.fill('#wa', '123'); await a('maju'); cek((await p.textContent('#salah')).includes('WhatsApp'), 'wa dicek');
      await p.fill('#wa', '0812 3456 7890'); await foto('brief-paket'); await a('maju'); await foto('brief-periksa'); await a('maju');
      await p.waitForSelector('.lacak'); cek((await h1()).includes('membaca'), 'status awal'); await foto('pesanan-baru');
      await p.click('nav a[href="#tim"]'); await foto('tim-antrean'); await a('buka', 'DK-017'); await foto('tim-brief');
      await a('mulai'); await penuh('tim-langkah'); await p.check('#l-brief'); await p.click('#lipat-tur summary'); await p.fill('#tr-tamu', 'Tamu langsung <b> duduk di sini'); await a('salin-wa');
      await a('tinjau', '1'); await p.waitForSelector('canvas'); await foto('tim-tinjau'); cek(!(await p.locator('[data-a=tandai]').count()), 'tim tidak menandai'); await p.click('.d3 header a'); cek(await p.isChecked('#l-brief'), 'langkah tersimpan');
      await a('kirim-draf'); cek((await p.textContent('[data-a=kirim-draf]')) === 'Tetap kirim', 'ditanya saat langkah kurang'); await a('kirim-draf'); await penuh('tim-draf');
      await p.goto(url + '#pesanan'); await penuh('pesanan-draf'); await p.click('.kartu-draf a'); await p.waitForSelector('canvas'); if (n === 'kecil') await a('lewati'); else await foto('sambut-bangun');
      await p.waitForSelector('.sambut.siap', { timeout: 60000 }); await foto('sambut-siap'); await p.click('.sambut [data-a=keliling]'); await p.waitForSelector('.kepala-tur'); await a('jeda-tur'); await p.waitForTimeout(900); await foto('tur');
      cek((await p.textContent('.kartu-tur p')).includes('Tamu langsung <b>'), 'cerita tim dipakai'); let k = 0; while (await p.locator('[data-a=lanjut-tur]').count() && k++ < 9) { const j = await p.textContent('.kartu-tur h2'); await a('lanjut-tur'); await p.waitForFunction((q) => document.querySelector('.kartu-tur h2')?.textContent !== q, j); }
      cek(k === await p.locator('.titik i').count(), 'jumlah perhentian ' + k); await foto('tur-akhir'); await p.click('.kartu-tur [data-a=keliling]'); await p.waitForSelector('[data-a=ubah-ini]'); await a('ubah-ini'); cek((await p.textContent('[data-a=tandai]')).includes('Batal'), 'menandai dari tur'); await a('tandai');
      await p.reload(); await p.waitForSelector('canvas'); cek(!(await p.locator('.sambut').count()), 'sambutan hanya sekali'); await a('lantai', 'utuh'); cek(await p.$eval('#keliling', (e) => { const c = getComputedStyle(e); return c.color !== c.backgroundColor; }), 'tombol keliling terbaca'); await foto('draf-utuh');
      for (const l of ['1', '0']) { await a('lantai', l); for (const m of ['atas', 'maket']) { await a('mode', m); await foto(`draf-l${+l + 1}-${m}`); } await a('mode', 'masuk'); const rr = await p.$$eval('[data-a=ruang]', (x) => x.map((q) => q.dataset.v)); for (const r of rr) { await a('ruang', r); if (n === 'desktop' || r === 'tamu') await foto('masuk-' + r); } }
      await a('mode', 'maket');
      for (const [i, fx, fy] of [[1, 0.5, 0.5], [2, 0.62, 0.45]]) {
        await a('tandai'); const b = await p.locator('canvas').boundingBox(); await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
        await p.waitForSelector('#isi-catat'); if (i === 1) await foto('draf-menulis'); await p.fill('#isi-catat', i === 1 ? 'Meja makan dekatkan ke dapur' : 'Tambah colokan <i>'); await p.click('#f-catat .kuning');
      }
      await a('lantai', '0'); await ketukBarang('0-sofa2'); await p.waitForSelector('.rak'); await foto('ganti-sofa'); await a('pilih-barang', 'sofa-zaitun'); cek(await p.getAttribute('[data-v=sofa-zaitun]', 'aria-pressed') === 'true', 'sofa terpilih');
      await a('pilih-barang', 'kosong'); await a('barang-asli'); await a('pilih-barang', 'sofa-tan'); await a('tutup-barang');
      cek(await p.locator('.butir').count() === 2, 'dua catatan'); await p.waitForFunction(() => document.querySelectorAll('.jarum:not([hidden])').length === 2); await foto('draf-jarum');
      await a('kirim-revisi'); await foto('pesanan-revisi');
      await p.goto(url + '#tim'); await p.reload(); await a('buka', 'DK-017'); cek(await p.isDisabled('[data-a=kirim-draf]'), 'draf 2 terkunci'); cek((await p.textContent('.tukar')).includes('kulit cokelat'), 'tim melihat barang pilihan klien');
      const cb = await p.$$eval('.tugas input[type=checkbox]', (x) => x.map((q) => q.id)); await p.locator('[data-a=tinjau-titik]').first().click(); await p.waitForSelector('.butir.sorot'); await foto('tim-titik'); await p.click('.d3 header a');
      await p.locator('[data-t="Sudah digeser"]').first().click(); cek(await p.inputValue('.balas') === 'Sudah digeser', 'balasan cepat'); await penuh('tim-revisi'); for (const c of cb) await p.check('#' + c); await p.check('#l-keliling');
      await a('kirim-draf'); await p.goto(url + '#banding'); await penuh('banding');
      await p.click('main .btn.kuning'); await p.waitForSelector('canvas'); await a('versi', '1'); cek((await p.textContent('#catatan')).includes('Sudah digeser'), 'balasan tim'); await a('versi', '2'); await p.waitForFunction(() => self.DK_VIEWER?.barang.length); await a('lantai', '0');
      await a('setuju'); await a('setuju'); await p.waitForSelector('.vol'); await penuh('hasil');
      await p.goto(url + '#pesanan'); await foto('pesanan-selesai'); await a('ulang');
      await p.goto(url + '#jelajah'); await p.waitForSelector('canvas'); await foto('jelajah'); await a('mode', 'masuk'); await a('ruang', 'tv'); await p.reload(); await p.waitForSelector('canvas'); await a('lantai', '1'); await ketukBarang('1-layar1'); await p.waitForSelector('.rak'); await foto('ganti-tv'); await a('pilih-barang', 'layar-43'); await a('tutup-barang'); await a('mode', 'maket'); await a('lantai', '0'); const mtr = await p.evaluate(() => self.DK_VIEWER.barang.filter((b) => b.q.jenis === 'motor').pop().q.id); await ketukBarang(mtr); await p.waitForSelector('.rak'); await a('pilih-barang', 'motor-hijau'); await foto('ganti-motor'); await a('tutup-barang');
    } catch (e) { cek(false, e.message.split('\n').slice(0, 4).join(' | ')); await p.screenshot({ path: `${out}/${n}-gagal.png` }); }
    await ctx.close(); console.log(n, 'selesai');
  }
  await br.close(); sv.tutup(); console.log(gagal ? gagal + ' gagal' : 'semua ok'); process.exit(gagal ? 1 : 0);
})();
