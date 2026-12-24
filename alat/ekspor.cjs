// Mengekspor rumah dari aplikasi untuk Blender: node alat/ekspor.cjs v1:bangunan v2:penuh tropis:penuh katalog:katalog → kerja/*.glb + *.json
const { chromium } = require('playwright'), path = require('path'), { execFileSync } = require('child_process'), fs = require('fs'), { layani } = require('./server.cjs');
const akar = path.join(__dirname, '..'), K = path.join(akar, 'kerja'); fs.mkdirSync(K, { recursive: true });
execFileSync(path.join(akar, 'node_modules/.bin/esbuild'), [path.join(__dirname, 'ekspor-entri.js'), '--bundle', '--loader:.jpg=empty', '--outfile=' + K + '/entri.js'], { stdio: 'ignore' });
(async () => {
  const sv = await layani(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(process.argv.slice(2).map(async (a) => {
    const [id, jenis] = a.split(':'), p = await b.newPage({ viewport: { width: 80, height: 60 } }); p.on('pageerror', (e) => console.log(a, e.message));
    await p.route('**/kosong.html', (r) => r.fulfill({ contentType: 'text/html', body: '<body><div id="w" style="height:60px"></div>' })); await p.goto(sv.url + 'kosong.html');
    await p.addScriptTag({ path: K + '/entri.js' }); await p.evaluate((q) => mulai(q), id); await p.waitForFunction(() => V.selesai(), null, { timeout: 150000 });
    const g = Buffer.from(await p.evaluate((q) => keluar(q), jenis), 'base64'); fs.writeFileSync(`${K}/${id}-${jenis}.glb`, g); fs.writeFileSync(`${K}/${id}.json`, await p.evaluate(() => JSON.stringify(R)));
    console.log(id, jenis, Math.round(g.length / 1024) + ' KB', 'atlas px/m', await p.evaluate(() => V.atlas.skala.toFixed(1) + ' kotak ' + V.atlas.isi.length)); await p.close();
  }));
  await b.close(); sv.tutup();
})();
