// Membuat foto render tiap gaya untuk brief: node alat/foto.cjs → src/foto/*.jpg
const { chromium } = require('playwright'), path = require('path'), { execFileSync } = require('child_process'), os = require('os'), fs = require('fs');
const akar = path.join(__dirname, '..'), js = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'foto-')), 'f.js');
execFileSync(path.join(akar, 'node_modules/.bin/esbuild'), [path.join(__dirname, 'foto-entri.js'), '--bundle', '--outfile=' + js]);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(['tropis', 'minimalis', 'industrial', 'klasik'].map(async (g) => {
    const p = await b.newPage({ viewport: { width: 880, height: 660 } }); p.on('pageerror', (e) => console.log(g, e.message));
    await p.setContent('<body style="margin:0"><div id="w" style="position:relative;height:660px;background:linear-gradient(#a9c4dc,#f0ece4 72%)"></div><style>canvas{position:absolute;inset:0;width:100%;height:100%}</style>');
    await p.addScriptTag({ path: js }); await p.evaluate((q) => mulai(q), g); await p.waitForFunction(() => V.selesai(), null, { timeout: 150000 });
    await p.screenshot({ path: path.join(akar, 'src/foto', g + '.jpg'), type: 'jpeg', quality: 80 }); await p.close();
  }));
  await b.close();
})();
