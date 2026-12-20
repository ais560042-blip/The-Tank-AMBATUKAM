// Menyiapkan folder www/ dari game asli (THE_TANK_AMBATUKAM.html).
// Game TIDAK diubah, kecuali 2 alamat internet (CDN) diganti file lokal agar jalan offline:
//   1. Three.js r128  (cdnjs)        -> www/three.min.js
//   2. Font Russo One (Google Fonts) -> www/fonts/russo-one.woff2
const fs = require('fs');
const path = require('path');

const root = __dirname;
const srcHtml = path.join(root, 'THE_TANK_AMBATUKAM.html');
const www = path.join(root, 'www');
const fail = (m) => { console.error('ERROR: ' + m); process.exit(1); };

if (!fs.existsSync(srcHtml)) fail('THE_TANK_AMBATUKAM.html tidak ditemukan');
let html = fs.readFileSync(srcHtml, 'utf8');

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });

// --- 1. Three.js (WAJIB) ---
const THREE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
if (!html.includes(THREE_CDN)) fail('Tag script Three.js CDN tidak ditemukan di HTML game');
const threePkg = path.join(root, 'node_modules', 'three', 'package.json');
const threeJs = path.join(root, 'node_modules', 'three', 'build', 'three.min.js');
if (!fs.existsSync(threeJs)) fail('node_modules/three/build/three.min.js tidak ada (jalankan npm install)');
const threeVer = JSON.parse(fs.readFileSync(threePkg, 'utf8')).version;
if (threeVer !== '0.128.0') fail('Versi three harus 0.128.0 (= r128), ditemukan ' + threeVer);
fs.copyFileSync(threeJs, path.join(www, 'three.min.js'));
html = html.replace(THREE_CDN, 'three.min.js');

// --- 2. Font Russo One (opsional; fallback ke Impact bila tidak ada) ---
const FONT_LINK = '<link href="https://fonts.googleapis.com/css2?family=Russo+One&display=swap" rel="stylesheet">';
const fontDir = path.join(root, 'node_modules', '@fontsource', 'russo-one', 'files');
const woff = fs.existsSync(fontDir)
  ? fs.readdirSync(fontDir).find((f) => /latin-400-normal\.woff2$/.test(f))
  : null;
if (html.includes(FONT_LINK)) {
  if (woff) {
    fs.copyFileSync(path.join(fontDir, woff), path.join(www, 'fonts', 'russo-one.woff2'));
    html = html.replace(
      FONT_LINK,
      "<style>@font-face{font-family:'Russo One';font-style:normal;font-weight:400;font-display:swap;src:url(fonts/russo-one.woff2) format('woff2')}</style>"
    );
  } else {
    console.warn('PERINGATAN: file font Russo One tidak ditemukan, memakai font cadangan (Impact).');
    html = html.replace(FONT_LINK, '');
  }
} else {
  console.warn('PERINGATAN: tag font Google tidak ditemukan, dilewati.');
}

// --- Pastikan tidak ada sisa dependensi internet ---
const leftover = html.match(/(?:src|href)="https?:\/\/[^"]+"/g);
if (leftover) fail('Masih ada dependensi internet: ' + leftover.join(', '));

fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('OK: www/index.html, www/three.min.js' + (woff ? ', www/fonts/russo-one.woff2' : '') + ' siap.');
