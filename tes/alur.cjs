// Uji alur penuh di HP dan desktop: brief → tim → draf → jarum → revisi → banding → setuju → hasil.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const out = process.env.FOTO || path.join(__dirname, 'foto'); fs.mkdirSync(out, { recursive: true });
const url = 'file://' + path.join(__dirname, '../dist/index.html');
(async () => {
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
      await a('mulai'); await a('kirim-draf'); await penuh('tim-draf');
      await p.goto(url + '#pesanan'); await penuh('pesanan-draf'); await p.click('.kartu-draf a'); await p.waitForSelector('canvas'); await foto('draf-utuh');
      for (const l of ['1', '0']) { await a('lantai', l); for (const m of ['atas', 'maket']) { await a('mode', m); await foto(`draf-l${+l + 1}-${m}`); } await a('mode', 'masuk'); const rr = await p.$$eval('[data-a=ruang]', (x) => x.map((q) => q.dataset.v)); for (const r of rr) { await a('ruang', r); if (n === 'desktop' || r === 'tamu') await foto('masuk-' + r); } }
      await a('mode', 'maket');
      for (const [i, fx, fy] of [[1, 0.5, 0.5], [2, 0.62, 0.45]]) {
        await a('tandai'); const b = await p.locator('canvas').boundingBox(); await p.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
        await p.waitForSelector('#isi-catat'); if (i === 1) await foto('draf-menulis'); await p.fill('#isi-catat', i === 1 ? 'Meja makan dekatkan ke dapur' : 'Tambah colokan <i>'); await p.click('#f-catat .kuning');
      }
      cek(await p.locator('.butir').count() === 2, 'dua catatan'); await p.waitForFunction(() => document.querySelectorAll('.jarum:not([hidden])').length === 2); await foto('draf-jarum');
      await a('kirim-revisi'); await foto('pesanan-revisi');
      await p.goto(url + '#tim'); await p.reload(); await a('buka', 'DK-017'); cek(await p.isDisabled('[data-a=kirim-draf]'), 'draf 2 terkunci');
      const cb = await p.$$eval('.tugas input[type=checkbox]', (x) => x.map((q) => q.id)); await p.fill('.balas', 'Sudah digeser'); await penuh('tim-revisi'); for (const c of cb) await p.check('#' + c);
      await a('kirim-draf'); await p.goto(url + '#banding'); await penuh('banding');
      await p.click('main .btn.kuning'); await p.waitForSelector('canvas'); await a('versi', '1'); cek((await p.textContent('#catatan')).includes('Sudah digeser'), 'balasan tim'); await a('versi', '2');
      await a('setuju'); await a('setuju'); await p.waitForSelector('.vol'); await penuh('hasil');
      await p.goto(url + '#pesanan'); await foto('pesanan-selesai'); await a('ulang');
      await p.goto(url + '#jelajah'); await p.waitForSelector('canvas'); await foto('jelajah');
    } catch (e) { cek(false, e.message.split('\n').slice(0, 4).join(' | ')); await p.screenshot({ path: `${out}/${n}-gagal.png` }); }
    await ctx.close(); console.log(n, 'selesai');
  }
  await br.close(); console.log(gagal ? gagal + ' gagal' : 'semua ok'); process.exit(gagal ? 1 : 0);
})();
