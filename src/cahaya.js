// Cahaya matang: dihitung sekali di Blender (alat/matang.py), dipakai semua bahan.
// peta  = cahaya di permukaan bangunan (dinding, lantai, plafon), satu gambar per versi rumah
// kisi  = cahaya di udara tiap ±0,5 m untuk 6 arah, menyinari barang yang bisa ditukar
// Matahari langsung dan bayangan barang tetap dihitung di perangkat.
import * as THREE from 'three';
const SKALA = 8; // nilai tersimpan = akar(E / SKALA)
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const TERBUKA = [[2.3, 2.35, 2.45], [2.3, 2.35, 2.45], [3.1, 3.3, 3.6], [1.35, 1.3, 1.2], [2.3, 2.35, 2.45], [2.3, 2.35, 2.45]];
function tekstur3D(d, x, y, z) { const t = new THREE.Data3DTexture(d, x, y, z * 6); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
const kosong = tekstur3D(new Uint8Array(TERBUKA.flatMap((c) => [...c.map((e) => Math.sqrt(e / SKALA) * 255), 255])), 1, 1, 1);
const putih = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); putih.needsUpdate = true;
export const C = { dkPeta: { value: putih }, dkAda: { value: 0 }, dkKisi: { value: kosong }, dkMin: { value: V3(0, 0, 0) }, dkLangkah: { value: V3(1, 1, 1) }, dkN: { value: V3(1, 1, 1) }, dkBuka: { value: 0 }, dkTeduh: { value: 0.5 }, dkDalam: { value: 0 } };

// ---------- antrean muat: viewer menunggu ini sebelum menyatakan gambar selesai ----------
export const muat = { sisa: 0, kabar: null, jalan(p) { muat.sisa++; const ok = () => { muat.sisa--; muat.kabar?.(); }; return p.then((v) => { ok(); return v; }, (e) => { ok(); throw e; }); } };
const ALAMAT = 'aset/';
export const alamat = (n) => ALAMAT + n;
const gambar = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('gagal memuat ' + n)); i.src = alamat(n); });
export const muatGambar = (n) => muat.jalan(gambar(n));

const siap = new Map();
export function muatCahaya(id) {
  if (!siap.has(id)) siap.set(id, muat.jalan(Promise.all([gambar(`cahaya/${id}-peta.webp`), gambar(`cahaya/${id}-kisi.png`), fetch(alamat(`cahaya/${id}.json`)).then((r) => { if (!r.ok) throw new Error('cahaya'); return r.json(); })]).then(([p, k, info]) => {
    const peta = new THREE.Texture(p); peta.flipY = false; peta.generateMipmaps = false; peta.minFilter = THREE.LinearFilter; peta.needsUpdate = true;
    const c = document.createElement('canvas'), [x, y, z] = info.n; c.width = k.width; c.height = k.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(k, 0, 0);
    return { peta, kisi: tekstur3D(new Uint8Array(g.getImageData(0, 0, k.width, k.height).data.buffer).slice(0, x * y * z * 24), x, y, z), info };
  })).catch(() => null));
  return siap.get(id);
}
export function pakaiCahaya(d) {
  C.dkPeta.value = d ? d.peta : putih; C.dkAda.value = d ? 1 : 0; C.dkKisi.value = d ? d.kisi : kosong;
  C.dkMin.value.set(...(d ? d.info.min : [0, 0, 0])); C.dkLangkah.value.set(...(d ? d.info.langkah : [1, 1, 1])); C.dkN.value.set(...(d ? d.info.n : [1, 1, 1]));
}

// ---------- tambalan shader untuk semua bahan ----------
const awal = THREE.ShaderChunk.lights_fragment_begin, a0 = awal.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), a1 = awal.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
const MULAI = awal.slice(0, a0) + `
  float dkAo = 1.;
  #if NUM_DIR_LIGHTS > 1
  { getDirectionalLightInfo( directionalLights[0], directLight );
    #ifdef USE_SHADOWMAP
    directLight.color *= receiveShadow ? getShadow( directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0] ) : 1.;
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
  #ifdef USE_SHADOWMAP
  if ( receiveShadow ) { float o = 1. - getShadow( directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1] );
    dkAo = 1. - dkTeduh * o * max( dot( geometryNormal, directionalLights[1].direction ), 0. ); }
  #endif
  #endif
` + awal.slice(a1);
const PETA = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `
    vec3 dkE = dkCahaya( inverseTransformDirection( geometryNormal, viewMatrix ) ); irradiance += dkE * dkAo;`) + `
  #ifdef USE_ENVMAP
  radiance *= mix( clamp( dot( dkE, vec3(.33) ) * .4, .04, 1. ), 1., dkDalam ) * clamp( dkAo, .3, 1. );
  #endif
`;
const KEPALA = `
uniform sampler2D dkPeta; uniform highp sampler3D dkKisi; uniform vec3 dkMin, dkLangkah, dkN; uniform float dkAda, dkBuka, dkTeduh, dkDalam; varying vec3 vDk, vDkN;
#ifdef DK_PETA
varying vec2 vPeta;
#endif
vec3 dkAmbil( vec3 g, float i ) { vec3 c = texture( dkKisi, vec3( ( g.xy + .5 ) / dkN.xy, ( g.z + .5 + i * dkN.z ) / ( 6. * dkN.z ) ) ).rgb; return c * c * ${SKALA}.; }
vec3 dkUdara( vec3 n, vec3 ng ) { vec3 g = clamp( ( vDk + ng * .22 - dkMin ) / dkLangkah, vec3( 0. ), dkN - 1. ), q = n * n; return q.x * dkAmbil( g, n.x > 0. ? 0. : 1. ) + q.y * dkAmbil( g, n.y > 0. ? 2. : 3. ) + q.z * dkAmbil( g, n.z > 0. ? 4. : 5. ); }
vec3 dkCahaya( vec3 n ) {
  vec3 ng = normalize( vDkN ) * ( gl_FrontFacing ? 1. : -1. ), e = dkUdara( n, ng );
  #ifdef DK_PETA
  if ( dkAda > .5 && vPeta.x >= 0. ) { vec3 p = texture2D( dkPeta, vPeta ).rgb, r = e / max( dkUdara( ng, ng ), vec3( .02 ) ); e = p * p * ${SKALA}. * clamp( r, .55, 1.6 ); }
  #endif
  float h = n.y * .5 + .5; return mix( e, vec3( 1.9, 1.95, 2.05 ) * ( .5 + .65 * h ), dkBuka );
}
`;
// peta = true untuk bentuk bangunan yang punya koordinat peta cahaya (atribut uv1)
export function sinari(m, peta) {
  const lama = m.onBeforeCompile; if (peta) m.defines = { ...m.defines, DK_PETA: 1 };
  m.onBeforeCompile = (s, r) => {
    lama?.call(m, s, r); Object.assign(s.uniforms, C);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDk, vDkN;\n#ifdef DK_PETA\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vPeta;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDk = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vDkN = mat3( modelMatrix ) * objectNormal;\n#ifdef DK_PETA\nvPeta = uv1;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KEPALA).replace('#include <lights_fragment_begin>', MULAI).replace('#include <lights_fragment_maps>', PETA);
  };
  const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => 'dk' + (peta ? 1 : 0) + k; return m;
}

// ---------- atlas peta cahaya: tata letaknya selalu sama untuk data rumah yang sama ----------
export class Atlas {
  constructor(ukuran = 2048) { this.n = ukuran; this.isi = []; }
  kotak(attr, awal, w, h) { this.isi.push({ attr, awal, w, h, i: this.isi.length }); }
  susun() {
    const T = this.n, P = 2; let s = 60, ok = false;
    for (; !ok && s > 5; s *= 0.97) {
      for (const k of this.isi) { let a = Math.max(2, Math.ceil(k.w * s)), b = Math.max(2, Math.ceil(k.h * s)); k.putar = b > a; if (k.putar) [a, b] = [b, a]; k.a = a; k.b = b; }
      const U = [...this.isi].sort((p, q) => q.b - p.b || q.a - p.a || p.i - q.i); let x = 0, y = 0, t = 0; ok = true;
      for (const k of U) { if (x + k.a + 2 * P > T) { x = 0; y += t; t = 0; } if (k.a + 2 * P > T || y + k.b + 2 * P > T) { ok = false; break; } k.x = x + P; k.y = y + P; x += k.a + 2 * P; t = Math.max(t, k.b + 2 * P); }
    }
    this.skala = s;
    // enam titik per sisi, urutannya mengikuti BoxGeometry tanpa indeks
    const S6 = [[0, 1], [0, 0], [1, 1], [0, 0], [1, 0], [1, 1]];
    for (const k of this.isi) S6.forEach(([u, v], j) => { if (k.putar) [u, v] = [v, u]; k.attr.tujuan[0].setXY(k.attr.tujuan[1] + k.awal + j, (k.x + u * k.a) / T, (k.y + v * k.b) / T); });
  }
}
