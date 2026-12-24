// Gambar SVG dari data: denah 2D (dari data rumah) dan maket kecil isometrik (dari brief).
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const m = (n) => (Math.round(n * 100) / 100).toLocaleString('id-ID');

export function denah(rumah, i, { jarum = [], beda = [], ukuran = true } = {}) {
  const L = rumah.lantai[i], T = rumah.tebalDinding, o = [];
  const kotak = (x, z, w, d, c) => `<rect x="${x}" y="${z}" width="${w}" height="${d}" class="${c}"/>`;
  for (const [x, z, w, d] of L.pelat) o.push(kotak(x, z, w, d, 'dn-pelat'));
  for (const r of L.ruang) o.push(kotak(r.x, r.z, r.w, r.d, 'dn-ruang dn-' + r.jenis));
  const t = rumah.tangga;
  if (t.dariLantai === i || t.dariLantai === i - 1) for (let k = 0; k < t.anak - 1; k++) { const d = (t.zBawah - t.zAtas) / (t.anak - 1); o.push(kotak(t.x, t.zAtas + d * k, t.w, d, 'dn-perabot')); }
  for (const q of L.perabot) { const g = q.putar % 2 ? [q.d, q.w] : [q.w, q.d]; o.push(kotak(q.x - g[0] / 2, q.z - g[1] / 2, ...g, 'dn-perabot')); }
  for (const w of L.dinding) {
    const [x0, z0] = w.dari, [x1, z1] = w.ke, dt = z0 === z1, P = dt ? x1 - x0 : z1 - z0;
    const bl = (a, b, c, th = T) => { if (b - a > 0.01) o.push(dt ? kotak(x0 + a, z0 - th / 2, b - a, th, c) : kotak(x0 - th / 2, z0 + a, th, b - a, c)); };
    let s = -T / 2;
    for (const b of [...w.bukaan].sort((a, c) => a.di - c.di)) { bl(s, b.di, 'dn-dinding'); if (b.jenis !== 'lubang') bl(b.di, b.di + b.lebar, b.jenis === 'pintu' ? 'dn-pintu' : 'dn-kaca', b.jenis === 'pintu' ? 0.05 : 0.09); s = b.di + b.lebar; }
    bl(s, P + T / 2, 'dn-dinding');
  }
  for (const [[ax, az], [bx, bz]] of L.pagar) o.push(`<path d="M${ax} ${az}L${bx} ${bz}" class="dn-pagar"/>`);
  for (const r of L.ruang) {
    const baris = r.w < 2.9 ? r.nama.replace(' & ', ' &\u00a0').split(' ') : [r.nama];
    if (ukuran) baris.push(`${m(r.w)} × ${m(r.d)}`);
    const y = r.z + r.d / 2 - ((baris.length - 1) * 0.36) / 2 + 0.1;
    o.push(`<text class="dn-teks" x="${r.x + r.w / 2}">${baris.map((b, k) => `<tspan x="${r.x + r.w / 2}" y="${(y + k * 0.36).toFixed(2)}"${ukuran && k === baris.length - 1 ? ' class="dn-uk"' : ''}>${esc(b)}</tspan>`).join('')}</text>`);
  }
  for (const b of beda.filter((q) => q.lantai === i)) o.push(`<rect x="${b.x}" y="${b.z}" width="${b.w}" height="${b.d}" rx=".12" class="dn-beda"/>`);
  for (const j of jarum.filter((q) => q.lantai === i)) o.push(`<g class="dn-jarum${j.status === 'selesai' ? ' beres' : ''}"><circle cx="${j.pos[0]}" cy="${j.pos[2]}" r=".33"/><text x="${j.pos[0]}" y="${j.pos[2] + 0.13}">${j.no}</text></g>`);
  return `<svg class="denah" viewBox="-.3 -.3 9.1 10.5" role="img" aria-label="Denah ${esc(L.nama)}">${o.join('')}</svg>`;
}

const GAYA = {
  tropis: { atap: '#c65b3a', muka: '#fffdf6', sisi: '#dfd8c6', aks: '#9a6a3d', bentuk: 'limas' },
  minimalis: { atap: '#dfe3ea', muka: '#ffffff', sisi: '#d5dae4', aks: '#39435a', bentuk: 'datar' },
  industrial: { atap: '#4b5468', muka: '#c9795c', sisi: '#a65f46', aks: '#2a3040', bentuk: 'pelana' },
  klasik: { atap: '#8b4a35', muka: '#f8e7c0', sisi: '#dcc593', aks: '#3f7a5e', bentuk: 'joglo' },
};
// Maket isometrik dari isian brief. Tanah dan rumah digambar berskala.
export function maketBrief(b, { tinggi = 230, lebarSvg = 380 } = {}) {
  const c = Math.cos(Math.PI / 6), P = (x, y, z) => [(x - z) * c, (x + z) / 2 - y];
  const s = GAYA[b.gaya] || { ...GAYA.minimalis, bentuk: 'limas', atap: '#c65b3a' }, o = [], semua = [];
  const poli = (t, f, x = '') => { const q = t.map((v) => P(...v)); semua.push(...q); o.push(`<polygon points="${q.map((v) => v.map((n) => n.toFixed(2)).join()).join(' ')}" fill="${f}" ${x}/>`); };
  const kotak = (x, y, z, w, h, d, f1, f2, f3) => { poli([[x, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x, y + h, z + d]], f1); poli([[x + w, y, z + d], [x + w, y, z], [x + w, y + h, z], [x + w, y + h, z + d]], f2); poli([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f3); };
  const W = b.lebar, D = b.panjang, taman = D > 9 ? Math.min(4, D * 0.22) : 1, HD = D - taman, H = 3 * b.lantai;
  kotak(0, -0.25, 0, W, 0.25, D, '#d8d0bd', '#c4bba6', '#ece6d8');
  kotak(0, 0, 0, W, H, HD, s.muka, s.sisi, s.atap);
  const n = Math.max(1, Math.floor(W / 2.6));
  for (let l = 0; l < b.lantai; l++) {
    for (let i = 0; i < n; i++) { const w = W / n, x = w * i + w * 0.25, pt = l === 0 && i === n - 1; poli([[x, 3 * l + (pt ? 0 : 0.9), HD], [x + w * 0.5, 3 * l + (pt ? 0 : 0.9), HD], [x + w * 0.5, 3 * l + 2.2, HD], [x, 3 * l + 2.2, HD]], pt ? s.aks : '#a9cdec', `stroke="${s.aks}" stroke-width=".09"`); }
    const k = Math.max(1, Math.round(HD / 4)); for (let i = 0; i < k; i++) { const w = HD / k, z = w * i + w * 0.32; poli([[W, 3 * l + 1, z + w * 0.36], [W, 3 * l + 1, z], [W, 3 * l + 2.2, z], [W, 3 * l + 2.2, z + w * 0.36]], '#8fb6d8', `stroke="${s.aks}" stroke-width=".07"`); }
  }
  const e = 0.5, a = [-e, H, -e], q = [W + e, H, -e], r = [W + e, H, HD + e], t = [-e, H, HD + e], gelap = `fill-opacity="1"`;
  if (s.bentuk === 'datar') kotak(-0.15, H, -0.15, W + 0.3, 0.5, HD + 0.3, s.muka, s.sisi, s.atap);
  else {
    const h = (Math.min(W, HD) / 2) * (s.bentuk === 'joglo' ? 0.85 : 0.52), inset = s.bentuk === 'pelana' ? -e : Math.min(HD / 2, W / 2);
    const p1 = [W / 2, H + h, inset], p2 = [W / 2, H + h, HD - inset];
    if (s.bentuk === 'pelana') { poli([q, r, p2, p1], s.atap); poli([[0, H, HD], [W, H, HD], [W / 2, H + h * 0.95, HD]], s.muka); poli([[-e, H, HD + e], p2, p1, a], '#5d6780'); poli([t, p2, r], s.muka); }
    else { poli([a, t, p2, p1], s.atap); poli([q, r, p2, p1], s.atap, gelap + ' style="filter:brightness(.8)"'); poli([t, r, p2], s.atap); }
  }
  const k = b.kebiasaan || [];
  if (k.includes('Mobil') && taman >= 1.8) { kotak(0.4, 0.2, D - 2.1, Math.min(3.8, W - 0.8), 0.7, 1.6, '#e8503a', '#c33d2a', '#f0705c'); kotak(1.2, 0.9, D - 1.95, Math.min(1.9, W - 2), 0.55, 1.3, '#bcd9ef', '#9dbfda', '#f0705c'); }
  const pohon = (x, z) => { const [u, v] = P(x, 0, z); semua.push([u, v - 2]); o.push(`<path d="M${u} ${v}v-.9" stroke="#8a5a35" stroke-width=".2"/><circle cx="${u}" cy="${v - 1.4}" r=".75" fill="#5c9a55"/>`); };
  if (taman > 1.5) pohon(W - 0.8, D - 0.8);
  const X = semua.map((v) => v[0]), Y = semua.map((v) => v[1]), pad = 1.6, x0 = Math.min(...X) - pad, y0 = Math.min(...Y) - 0.4, w = Math.max(...X) - x0 + pad, hh = Math.max(...Y) - y0 + 1.5;
  const [ax, ay] = P(W / 2, 0, D), [bx, by] = P(W, 0, D / 2), f = Math.max(w / lebarSvg, hh / tinggi) * 14;
  const lab = b.tanpaUkuran ? '' : `<g class="iso-uk" font-size="${f.toFixed(2)}"><text x="${ax - f * 0.4}" y="${ay + f * 1.5}" text-anchor="end">${m(W)} m</text><text x="${bx + f * 0.4}" y="${by + f * 1.5}">${m(D)} m</text></g>`;
  return `<svg class="iso" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${hh.toFixed(2)}" aria-hidden="true">${o.join('')}${lab}</svg>`;
}

// Aturan yang dihitung dari data rumah, bukan tebakan.
export function periksa(rumah) {
  const h = [], tambah = (ok, teks) => h.push({ ok, teks });
  let pMin = 9, sempit = [];
  rumah.lantai.forEach((L, i) => {
    const tepi = (r, w, b) => { const c = b.di + b.lebar / 2, dt = w.dari[1] === w.ke[1], x = dt ? w.dari[0] + c : w.dari[0], z = dt ? w.dari[1] : w.dari[1] + c, e = 0.1; return x > r.x - e && x < r.x + r.w + e && z > r.z - e && z < r.z + r.d + e; };
    for (const r of L.ruang) {
      if (r.jenis === 'tidur') {
        const kaca = L.dinding.filter((w) => w.luar).flatMap((w) => w.bukaan.filter((b) => b.jenis === 'jendela' && tepi(r, w, b))).reduce((a, b) => a + b.lebar * (b.atas - b.bawah), 0), luas = r.w * r.d;
        tambah(kaca >= luas / 10, `${r.nama} (${L.nama}): jendela ${Math.round((kaca / luas) * 100)}% dari luas lantai, minimal 10%`);
      }
    }
    for (const w of L.dinding) for (const b of w.bukaan) if (b.jenis === 'pintu') { const mandi = L.ruang.some((r) => r.jenis === 'mandi' && tepi(r, w, b)); if (b.lebar < (mandi ? 0.7 : 0.8)) sempit.push(L.nama); pMin = Math.min(pMin, b.lebar); }
  });
  tambah(!sempit.length, `Lebar pintu paling kecil ${Math.round(pMin * 100)} cm (minimal 80 cm, kamar mandi 70 cm)`);
  const r = rumah.antarLantai / rumah.tangga.anak; tambah(r <= 0.19, `Tinggi anak tangga ${m(r * 100)} cm, maksimal 19 cm`);
  return h.sort((a, b) => a.ok - b.ok);
}
export function volume(rumah) {
  let luas = 0, dd = 0, pt = 0, jd = 0;
  for (const L of rumah.lantai) {
    luas += L.pelat.reduce((a, q) => a + q[2] * q[3], 0);
    for (const w of L.dinding) { dd += (Math.hypot(w.ke[0] - w.dari[0], w.ke[1] - w.dari[1])) * rumah.tinggiDinding - w.bukaan.reduce((a, b) => a + b.lebar * (b.atas - b.bawah), 0); for (const b of w.bukaan) b.jenis === 'pintu' ? pt++ : b.jenis === 'jendela' && jd++; }
  }
  const W = rumah.lebar + 2 * rumah.atap.teritis, D = rumah.panjang + 2 * rumah.atap.teritis;
  return [['Luas pelat lantai', m(+luas.toFixed(1)) + ' m²'], ['Luas dinding bersih', m(+dd.toFixed(1)) + ' m²'], ['Luas bidang atap', m(+((W * D) / Math.cos((rumah.atap.sudut * Math.PI) / 180)).toFixed(1)) + ' m²'], ['Pintu', pt + ' buah'], ['Jendela', jd + ' buah']];
}
