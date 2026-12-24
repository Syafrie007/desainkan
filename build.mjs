// Menghasilkan dist/index.html: satu berkas mandiri (CSS, font, three.js, data di dalamnya).
import { build } from 'esbuild';
import { readFileSync as baca, writeFileSync, mkdirSync, cpSync } from 'node:fs';
const r = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', charset: 'utf8', loader: { '.jpg': 'dataurl' } });
const font = baca('node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2').toString('base64');
const css = baca('src/gaya.css', 'utf8').replace('FONT', () => 'data:font/woff2;base64,' + font);
const html = baca('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script'));
mkdirSync('dist', { recursive: true }); cpSync('aset', 'dist/aset', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('dist/index.html', Math.round(html.length / 1024) + ' KB');
