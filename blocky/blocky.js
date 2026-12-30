// Cerita Pekerja - ORIGINAL smooth blocky-toy engine (config-driven, 9:16).
// Semua geometri, wajah, warna, set dan prop digambar di file ini; tidak ada
// aset/logo/karakter game pihak ketiga. Urutan scene datang dari config
// "shots" per cerita (tanpa shots engine MENOLAK render). Pola produksi sama
// dengan engine voxel lama: ep<NN>.json, caption frasa maks 4 kata dari
// wordsData (tengah, satu font, ukuran tetap), cards opsional, end card
// VO+2.8 dtk SETIAP PEKERJA PUNYA CERITA, render GitHub Actions.
//
// Gate yang ditanam di engine (DEFECT-LOG-RICKSCLIPS.md):
// - semua karakter yang tampak bergerak + berekspresi tiap shot: idle hidup
//   (napas/kepala/tangan), gesture beat pembicara, pendengar bereaksi, blink.
// - staging lane tetap terpisah (jarak root >=1.8), wajah tidak tertutup
//   prop/lengan: dokumen/HP selalu di samping atau di bawah dagu, lengan
//   think/reaction tidak menyilang wajah.
// - snappy: punch-in/creep kamera per shot, shock tidak hold statis
//   (shake meluruh + creep jalan terus + badan bereaksi).
// - TIDAK ADA monitor di set mana pun (paling aman dari gate meja/monitor
//   2026-12-13); desk_talk = meja rendah tanpa monitor, wajah utuh.
// - prop cerita nyata (EP86): story_prop wajib, prop_cu/prop_wide menampilkan
//   bentuk bendanya; kertas 3 baris hanya story_prop=document, meja tidak
//   otomatis memunculkan dokumen generik.
// - hook 0-3 dtk: tidak ada kartu judul di engine; cards config kecil di atas
//   dan validator menolak kartu di 2.5 dtk pertama.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 1080), HH = +(Q.get('h') || 1920);
const EP = Q.get('ep') || '91';
const CFG = await (await fetch(`./ep${EP}.json`)).json();
if (!CFG.shots || !CFG.shots.length)
  throw new Error('config wajib punya "shots" per cerita - template hardcoded dilarang');
if (!CFG.dur || !CFG.wordsData || !CFG.wordsData.length)
  throw new Error('config wajib punya dur + wordsData');
const VO = CFG.dur, DUR = VO + 2.8;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const ease = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const lerp = (a, b, k) => a + (b - a) * k;
const beat = (t, ph = 0) => Math.pow(Math.max(0, Math.sin(t * 4.6 + ph)), 2);
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(clamp(v * f, 0, 255)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
const SET = CFG.set || 'office';
// Palet bawaan per set (config boleh override sky/wall/accent/floor/signCol).
const SET_PALETTES = {
  office:    { sky:'#8fd8f2', wall:'#ffe3b3', accent:'#ff7a59', floor:'#c3e2ee', sign:'#173f67' },
  workshop:  { sky:'#a8c8e8', wall:'#d8e2ea', accent:'#ffb703', floor:'#9fb3c4', sign:'#263238' },
  shop:      { sky:'#ffe8a3', wall:'#fff3d6', accent:'#ff4757', floor:'#f7d9b0', sign:'#b51f2d' },
  factory:   { sky:'#b8d4ea', wall:'#cfd8dc', accent:'#ffb703', floor:'#90a4ae', sign:'#263238' },
  warung:    { sky:'#ffd9a0', wall:'#ffe9c9', accent:'#d90429', floor:'#e8c39a', sign:'#7f1d1d' },
  warehouse: { sky:'#c3d4e0', wall:'#d9dee2', accent:'#4361ee', floor:'#a8b6bf', sign:'#1d3557' },
  hospital:  { sky:'#dff6ff', wall:'#eef9f7', accent:'#2a9d8f', floor:'#cfe8e4', sign:'#0f766e' },
  school:    { sky:'#aee3ff', wall:'#fff6d8', accent:'#ffb703', floor:'#e8d9a8', sign:'#1d6f5f' },
  market:    { sky:'#ffe3a3', wall:'#ffedc2', accent:'#2a9d8f', floor:'#e0c48f', sign:'#7c4a12' },
  port:      { sky:'#8fd0f2', wall:'#bfe3f2', accent:'#ffb703', floor:'#8fa8b8', sign:'#173f67' },
  ricefield: { sky:'#a5e3ff', wall:'#cdeeb0', accent:'#ffb703', floor:'#79c95e', sign:'#2d6a2d' },
  kitchen:   { sky:'#ffe8d6', wall:'#fff1e0', accent:'#ff7a59', floor:'#e5d3c0', sign:'#9c4221' },
  laundry:   { sky:'#d6f0ff', wall:'#eaf7ff', accent:'#4361ee', floor:'#c9e4f2', sign:'#1e3a8a' },
  security:  { sky:'#bfe3ff', wall:'#e8f2e4', accent:'#d90429', floor:'#aebfae', sign:'#263238' },
  construction:{ sky:'#cfe8f7', wall:'#e8e2d4', accent:'#ffb703', floor:'#c2b49a', sign:'#7c4a12' },
  barbershop:{ sky:'#f7e8ff', wall:'#fdf4e3', accent:'#d90429', floor:'#e3d0b8', sign:'#263238' },
  parking:   { sky:'#a8dcff', wall:'#cfe4d8', accent:'#ffd23f', floor:'#7d8a96', sign:'#173f67' },
};
const PAL = SET_PALETTES[SET] || SET_PALETTES.office;
const COL = { sky: CFG.sky || PAL.sky, wall: CFG.wall || PAL.wall,
  accent: CFG.accent || PAL.accent, floor: CFG.floor || PAL.floor,
  sign: CFG.signCol || PAL.sign };

const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH;
document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
const scene = new THREE.Scene(); scene.background = new THREE.Color(COL.sky);
const camera = new THREE.PerspectiveCamera(50, WW / HH, .05, 120);
scene.add(new THREE.HemisphereLight('#ffe7c4', '#7a4a28', 1.7));
scene.fog = new THREE.Fog('#f7d9ae', 16, 34); // kedalaman hangat latar
const sun = new THREE.DirectionalLight('#ffd9a0', 2.4);
sun.position.set(-5, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#bfe6ff', .7); fill.position.set(6, 4, 7); scene.add(fill);

const mats = {};
const mat = (c, r = .38) => mats[c + r] || (mats[c + r] =
  new THREE.MeshStandardMaterial({ color: c, roughness: Math.max(r,.82), metalness: 0, flatShading: false }));
function rbox(parent, x, y, z, sx, sy, sz, c, r = .08, rough = .38) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 4,
    Math.min(r, sx / 2.1, sy / 2.1, sz / 2.1)), typeof c === 'string' ? mat(c, rough) : c);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function box(parent, x, y, z, sx, sy, sz, c) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), typeof c === 'string' ? mat(c, .5) : c);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, x, y, z, r, h, c, seg = 28) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(c, .35));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function panel(parent, x, y, z, w, h, tex) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: .45, transparent: true }));
  m.position.set(x, y, z); parent.add(m); return m;
}
function fitFont(g, text, maxW, start, weight = 900) {
  let fs = start; g.font = `${weight} ${fs}px Arial, sans-serif`;
  while (g.measureText(text).width > maxW && fs > 18) { fs -= 4; g.font = `${weight} ${fs}px Arial, sans-serif`; }
  return fs;
}

// ---------- set: office | workshop | shop (satu set per episode) ----------
const set = new THREE.Group(); scene.add(set);
for (let x = -7; x <= 7; x++) for (let z = -4; z <= 8; z++)
  rbox(set, x * 1.02, -.09, z * 1.02 - .5, .98, .18, .98,
    (x + z) % 2 ? shade(COL.floor, 1.12) : COL.floor, .035, .55);
const OUTDOOR = ['port', 'ricefield', 'security', 'parking'].includes(SET);
if (OUTDOOR) { // langit terbuka: matahari + awan + bukit/gedung jauh
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(.85, 24, 16), mat(CFG.night ? '#f5f3ce' : '#ffd23f', .3)); // night: bulan
  sunDisc.position.set(5.4, 7.6, -6); sunDisc.scale.z = .25; set.add(sunDisc);
  for (const [cx, cy, s] of [[-4.6, 7.4, 1], [-.8, 8.1, .8], [3.2, 7.0, .7]]) {
    const cloud = new THREE.Group(); cloud.position.set(cx, cy, -5.6); set.add(cloud);
    for (const [dx, dy, r] of [[-.7, 0, .55], [0, .22, .75], [.72, 0, .5]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 12), mat(CFG.night ? '#334155' : '#ffffff', .6));
      m.position.set(dx * s, dy * s, 0); m.scale.z = .3; cloud.add(m);
    }
  }
  for (const [x, h, c] of [[-6.2, 2.6, '#7fb069'], [-3.4, 1.7, '#95c98a'], [3.8, 2.1, '#7fb069'], [6.3, 3.0, '#6aa84f']]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 12), mat(c, .6));
    hill.position.set(x, h - 2.2, -5.2); hill.scale.set(1.25, .85, .4); set.add(hill);
  }
  rbox(set, 0, .14, -3.25, 14.5, .3, .3, COL.accent, .05); // trotoar/pematang
} else {
  rbox(set, 0, 5, -3.4, 14.5, 10, .35, COL.wall, .08, .6);
  rbox(set, -6.4, 5, -.6, .35, 10, 5.8, shade(COL.wall, .92), .08, .6);
  rbox(set, 6.4, 5, -.6, .35, 10, 5.8, shade(COL.wall, .92), .08, .6);
  rbox(set, 0, .28, -3.16, 14.5, .56, .16, COL.accent, .05);
}
// sign (utuh di wide/medium; kartu overlay ditaruh di bawahnya)
{
  const label = (CFG.sign || 'KANTOR').toUpperCase();
  const tex = canvasTex(1024, 230, (g, w, h) => {
    g.fillStyle = COL.sign; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 44); g.fill();
    g.strokeStyle = '#ffd23f'; g.lineWidth = 12; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, label, w * .88, 104); g.fillText(label, w / 2, h / 2 + 4);
  });
  rbox(set, 0, 5.45, -3.1, 4.1, .92, .18, COL.sign, .14);
  panel(set, 0, 5.45, -2.99, 4.0, .9, tex);
  if (OUTDOOR) for (const x of [-1.85, 1.85])
    cyl(set, x, 2.5, -3.18, .09, 5.0, '#5b6b7a');
}
function windowUnit(x) {
  rbox(set, x, 3.8, -3.14, 2.35, 2.65, .18, '#ffffff', .12);
  rbox(set, x, 3.8, -3.02, 2.05, 2.35, .1, '#74ccec', .08, .18);
  box(set, x, 3.8, -2.94, .1, 2.35, .06, '#ffffff'); box(set, x, 3.8, -2.94, 2.05, .1, .06, '#ffffff');
  const cloud = new THREE.Group(); cloud.position.set(x - .35, 4.3, -2.9); set.add(cloud);
  for (const [cx, cy, s] of [[-.35, 0, .32], [0, .12, .42], [.38, 0, .3]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 14), mat('#ffffff', .6));
    m.position.set(cx, cy, 0); m.scale.z = .18; cloud.add(m);
  }
}
function plant(x, z) {
  cyl(set, x, .38, z, .42, .76, COL.accent); cyl(set, x, 1.05, z, .07, .7, '#5b3a29');
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), mat(i % 2 ? '#159947' : '#25c05e', .45));
    leaf.position.set(x + Math.cos(a) * .38, 1.55 + Math.sin(i * 2.3) * .22, z + Math.sin(a) * .25);
    leaf.scale.set(1.25, .55, .7); leaf.rotation.z = a * .35; leaf.castShadow = true; set.add(leaf);
  }
}
function shelf(x, z, cols) { // rak plastik + kotak/produk warna
  for (const s of [-1, 1]) rbox(set, x + s * 1.0, 1.7, z, .14, 3.4, .6, '#5b6b7a', .05);
  [0.25, 1.35, 2.45, 3.35].forEach((y, r) => {
    rbox(set, x, y, z, 2.15, .12, .68, '#eef3f6', .04);
    if (r < 3) for (let i = 0; i < 3; i++)
      rbox(set, x - .68 + i * .68, y + .42, z, .56, .72, .5, cols[(r * 3 + i) % cols.length], .07);
  });
}
// ---------- library set anti-monoton (20 Des 2026) ----------
// Aturan staging semua set: dekorasi di z <= -1.9 atau |x| >= 3.4, zona
// karakter z -0.6..2.6 bebas tabrakan/oklusi; sign tengah atas tetap utuh.
function crateStack(x, z, cols, n = 3) {
  for (let i = 0; i < n; i++) {
    const c = rbox(set, x + (i % 2) * .12, .42 + i * .82, z, 1.15, .78, .85, cols[i % cols.length], .06);
    c.rotation.y = (i - 1) * .07;
    box(set, x + (i % 2) * .12, .42 + i * .82, z + .44, 1.0, .1, .03, shade(cols[i % cols.length], .72));
  }
}
function barrel(x, z, c) {
  cyl(set, x, .62, z, .46, 1.24, c);
  cyl(set, x, .95, z, .485, .12, shade(c, .75));
  cyl(set, x, .3, z, .485, .12, shade(c, .75));
}
function coneAt(x, z) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.32, .8, 24), mat('#ff7a1a', .4));
  cone.position.set(x, .4, z); cone.castShadow = true; set.add(cone);
  cyl(set, x, .42, z, .21, .14, '#ffffff');
  rbox(set, x, .05, z, .62, .1, .62, '#e85d04', .03);
}
function lampPost(x, z, glow = '#ffd23f') {
  cyl(set, x, 2.1, z, .09, 4.2, '#3d4a57');
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), mat(glow, .25));
  bulb.position.set(x, 4.35, z); set.add(bulb);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.5, .4, 20), mat('#263238', .4));
  cap.position.set(x, 4.72, z); set.add(cap);
}
function treeAt(x, z, s = 1) {
  cyl(set, x, .9 * s, z, .16 * s, 1.8 * s, '#6b4423');
  for (const [dx, dy, r, c] of [[0, 2.5, 1.0, '#1d9e57'], [-.6, 2.1, .7, '#25c05e'], [.6, 2.15, .72, '#159947']]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 20, 14), mat(c, .5));
    m.position.set(x + dx * s, dy * s, z); m.castShadow = true; set.add(m);
  }
}
function bannerStrip(y, cols) { // bendera segitiga warung/pasar, di atas kepala
  for (let i = 0; i < 11; i++) {
    const f = box(set, -5 + i, y - Math.abs(i - 5) * .045, -2.95, .62, .5, .04, cols[i % cols.length]);
    f.rotation.z = (i % 2 ? .16 : -.16);
  }
}
function awning(y, c1, c2) { // tenda garis miring warung/pasar
  for (let i = 0; i < 8; i++) {
    const p = rbox(set, -4.2 + i * 1.2, y, -2.55, 1.22, .1, 1.7, i % 2 ? c1 : c2, .03);
    p.rotation.x = .38;
  }
}
function machineRow(xs, body, door) { // deretan mesin cuci laundry/pabrik kecil
  for (const x of xs) {
    rbox(set, x, 1.05, -2.55, 1.35, 2.1, .95, body, .1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .11, 12, 32), mat(door, .3));
    ring.position.set(x, 1.05, -2.05); set.add(ring);
    const glass = cyl(set, x, 1.05, -2.06, .4, .06, '#274156'); glass.rotation.x = Math.PI / 2;
    cyl(set, x - .42, 1.82, -2.04, .09, .08, '#263238').rotation.x = Math.PI / 2;
    rbox(set, x + .28, 1.82, -2.05, .5, .18, .05, '#7bf1a8', .02);
  }
}
const SET_BUILDERS = {
  factory() { // pabrik: pipa atas, mesin samping, palet + drum
    for (const y of [4.55, 4.15]) {
      const p = cyl(set, 0, y, -3.0, .16, 13, y > 4.3 ? '#7d93a8' : '#ffb703');
      p.rotation.z = Math.PI / 2;
    }
    for (const x of [-4.6, 4.6]) {
      rbox(set, x, 1.35, -2.5, 2.0, 2.7, 1.1, '#4361ee', .12);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(.55, .13, 12, 32), mat('#ffd23f', .35));
      wheel.position.set(x, 1.7, -1.92); set.add(wheel);
      rbox(set, x, 2.95, -2.5, 1.5, .35, .8, '#d90429', .06);
      cyl(set, x + (x < 0 ? 1.35 : -1.35), .62, -2.2, .46, 1.24, '#2a9d8f');
    }
    crateStack(-2.9, -2.5, ['#c9a35c', '#a67c52'], 2);
    crateStack(2.9, -2.5, ['#c9a35c', '#8a5a33'], 3);
    coneAt(-3.6, -1.5); coneAt(3.6, -1.5);
  },
  warung() { // warung makan: tenda, etalase kaca, bangku, galon
    awning(4.35, '#d90429', '#ffffff');
    bannerStrip(3.72, ['#ffd23f', '#ff7a59', '#2a9d8f']);
    rbox(set, -3.9, 1.15, -2.45, 2.6, 2.3, .95, '#f4a261', .08); // etalase
    rbox(set, -3.9, 1.55, -1.94, 2.35, 1.25, .06, '#bfe9ff', .03, .15);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++)
      cyl(set, -4.75 + j * .57, 1.18 + i * .42, -1.9, .17, .3, ['#ffd23f', '#ff7a59', '#25c05e', '#4361ee'][(i + j) % 4]);
    rbox(set, 3.4, .55, -2.3, 3.2, 1.1, .9, '#8a5a33', .07); // meja panjang
    for (const x of [2.3, 3.4, 4.5]) cyl(set, x, .32, -1.55, .34, .64, '#d90429');
    cyl(set, 5.3, .75, -2.5, .42, 1.5, '#74ccec'); // galon
    plant(-5.6, -2.2);
  },
  warehouse() { // gudang: rak tinggi dua sisi, palet, troli
    shelf(-4.5, -2.6, ['#c9a35c', '#8a5a33', '#4361ee']);
    shelf(4.5, -2.6, ['#8a5a33', '#c9a35c', '#2a9d8f']);
    crateStack(-2.6, -2.55, ['#c9a35c', '#a67c52', '#8a5a33'], 4);
    crateStack(2.6, -2.55, ['#a67c52', '#c9a35c'], 3);
    for (let i = 0; i < 5; i++) box(set, -1.6 + i * .8, .07, -2.2, .62, .14, 1.5, '#a67c52'); // palet
    rbox(set, 0, .62, -2.2, 2.6, .95, 1.3, '#c9a35c', .06);
    barrel(-5.7, -1.9, '#4361ee'); barrel(5.7, -1.9, '#ffb703');
  },
  hospital() { // rumah sakit/klinik: palang medis, tirai, ranjang samping
    const cross = new THREE.Group(); cross.position.set(0, 4.15, -3.05); set.add(cross);
    rbox(cross, 0, 0, 0, .42, 1.25, .14, '#d90429', .05);
    rbox(cross, 0, 0, 0, 1.25, .42, .14, '#d90429', .05);
    for (const x of [-4.7, 4.7]) { // tirai bilik
      cyl(set, x, 3.55, -2.6, .05, 2.6, '#9fb3c4').rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++)
        rbox(set, x - 1.05 + i * .53, 2.35, -2.6, .46, 2.35, .08, i % 2 ? '#a8dadc' : '#8fd0d8', .03);
    }
    rbox(set, -3.6, .72, -2.35, 2.7, .3, 1.05, '#ffffff', .07); // ranjang
    rbox(set, -4.55, .98, -2.35, .75, .28, .85, '#eef6ff', .09);
    rbox(set, -3.6, .35, -2.35, 2.4, .45, .8, '#7fb3d5', .05);
    rbox(set, 3.9, 1.0, -2.45, 1.5, 2.0, .7, '#eef3f6', .07); // lemari obat
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      cyl(set, 3.45 + j * .45, .62 + i * .55, -2.06, .13, .34, ['#ff7a59', '#ffd23f', '#2a9d8f'][(i + j) % 3]);
    plant(5.7, -2.2);
  },
  school() { // sekolah: papan tulis, bendera, bangku, rak buku
    rbox(set, 0, 3.15, -3.12, 5.6, 2.3, .16, '#8a5a33', .06);
    rbox(set, 0, 3.15, -3.0, 5.25, 1.95, .08, '#1d6f5f', .04);
    for (const [x, y, w] of [[-1.5, 3.6, 2.2], [-1.7, 3.15, 1.8], [-1.9, 2.72, 1.4]])
      box(set, x, y, -2.94, w, .07, .03, '#ffffff');
    cyl(set, 4.9, 2.2, -2.7, .06, 4.4, '#9fb3c4');
    rbox(set, 4.42, 4.05, -2.7, .95, .32, .05, '#d90429', .02);
    rbox(set, 4.42, 3.72, -2.7, .95, .32, .05, '#ffffff', .02);
    shelf(-4.9, -2.6, ['#d90429', '#4361ee', '#ffd23f', '#25c05e']);
    for (const x of [-2.9, 2.9]) {
      rbox(set, x, .78, -2.25, 1.9, .16, .85, '#c9a35c', .05);
      rbox(set, x, .38, -2.25, 1.7, .62, .65, '#8a5a33', .05);
    }
    const globe = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 18), mat('#4361ee', .35));
    globe.position.set(3.6, 1.35, -2.3); globe.castShadow = true; set.add(globe);
  },
  market() { // pasar tradisional: tenda, lapak sayur/buah, timbangan gantung
    awning(4.4, '#2a9d8f', '#ffd23f');
    bannerStrip(3.78, ['#ff7a59', '#ffd23f', '#25c05e', '#4361ee']);
    for (const [x, cols] of [[-3.8, ['#25c05e', '#7bf1a8', '#ffb703']], [3.8, ['#ff7a1a', '#d90429', '#ffd23f']]]) {
      rbox(set, x, .55, -2.35, 3.1, 1.1, 1.0, '#8a5a33', .06);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 12), mat(cols[(i + j) % 3], .45));
        m.position.set(x - 1.15 + i * .76, 1.32 + j * .34, -2.35 + (j ? -.18 : .22));
        m.castShadow = true; set.add(m);
      }
    }
    cyl(set, 0, 3.5, -2.9, .035, 1.1, '#3d4a57');
    const pan = cyl(set, 0, 2.92, -2.9, .52, .12, '#c7d2dc'); pan.scale.z = .55;
    crateStack(-5.8, -2.1, ['#c9a35c', '#25c05e'], 2);
    crateStack(5.8, -2.1, ['#c9a35c', '#ff7a1a'], 2);
  },
  port() { // pelabuhan: kontainer, crane, kapal latar, bollard
    for (const [x, y, c] of [[-3.7, .85, '#d90429'], [-3.7, 2.55, '#4361ee'], [3.9, .85, '#2a9d8f'], [3.9, 2.55, '#ffb703']]) {
      rbox(set, x, y, -2.75, 3.4, 1.65, 1.1, c, .05);
      for (let i = 0; i < 5; i++) box(set, x - 1.3 + i * .65, y, -2.17, .14, 1.45, .04, shade(c, .78));
    }
    cyl(set, 5.7, 3.4, -3.0, .14, 6.8, '#ffb703'); // tiang crane kanan
    const arm = cyl(set, 3.6, 6.75, -3.0, .11, 4.6, '#ffb703'); arm.rotation.z = Math.PI / 2 - .06;
    cyl(set, 2.6, 5.6, -3.0, .03, 2.1, '#263238');
    rbox(set, 2.6, 4.35, -3.0, .9, .55, .7, '#4361ee', .05);
    for (const x of [-2.7, 2.7]) { cyl(set, x, .42, -1.7, .3, .84, '#263238'); cyl(set, x, .88, -1.7, .38, .14, '#3d4a57'); }
    coneAt(-3.7, -1.5); coneAt(3.7, -1.5);
  },
  ricefield() { // sawah: terasering, gubuk, orang-orangan, pohon
    for (let i = 0; i < 4; i++)
      rbox(set, 0, .18 + i * .34, -3.1 + i * .12, 14.5, .36, 1.15, i % 2 ? '#57cc5e' : '#8be04e', .06);
    for (let i = 0; i < 26; i++) { // rumpun padi latar
      const x = -6.2 + (i % 13) * 1.02, z = -2.75 + Math.floor(i / 13) * .75;
      const m = new THREE.Mesh(new THREE.ConeGeometry(.2, .85, 10), mat(i % 2 ? '#2fbf4f' : '#ffd23f', .5));
      m.position.set(x, 1.05, z); set.add(m);
    }
    for (const x of [-3.95, 3.95]) { // gubuk
      for (const dx of [-.8, .8]) cyl(set, x + dx, 1.0, -2.6, .09, 2.0, '#8a5a33');
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.0, 4), mat('#c9a35c', .55));
      roof.position.set(x, 2.55, -2.6); roof.rotation.y = Math.PI / 4; roof.castShadow = true; set.add(roof);
      rbox(set, x, 1.55, -2.6, 1.9, .14, 1.25, '#a67c52', .04);
    }
    cyl(set, 0, 1.5, -2.85, .07, 3.0, '#8a5a33'); // orang-orangan tengah latar
    const armsBar = cyl(set, 0, 2.45, -2.85, .06, 1.9, '#8a5a33'); armsBar.rotation.z = Math.PI / 2;
    rbox(set, 0, 2.15, -2.85, .72, .95, .3, '#4361ee', .09);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 18, 12), mat('#f2d38a', .5));
    head.position.set(0, 2.95, -2.85); set.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(.55, .4, 20), mat('#c9a35c', .5));
    hat.position.set(0, 3.3, -2.85); set.add(hat);
    treeAt(-6.1, -2.3, 1.15); treeAt(6.1, -2.3, 1.0);
  },
  kitchen() { // dapur resto: kompor, wajan gantung, rak bumbu, kulkas
    rbox(set, -4.3, .95, -2.5, 2.9, 1.9, 1.0, '#9fb3c4', .08); // kompor
    for (const dx of [-.75, .75]) {
      cyl(set, -4.3 + dx, 1.98, -2.5, .52, .14, '#263238');
      const wok = new THREE.Mesh(new THREE.SphereGeometry(.58, 24, 12, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55),
        mat('#3d4a57', .3));
      wok.position.set(-4.3 + dx, 2.42, -2.5); wok.rotation.x = Math.PI; set.add(wok);
    }
    for (let i = 0; i < 4; i++) cyl(set, -5.25 + i * .62, 1.55, -1.97, .11, .1, '#d90429').rotation.x = Math.PI / 2;
    rbox(set, 4.7, 1.7, -2.55, 1.7, 3.4, .95, '#eef3f6', .09); // kulkas
    box(set, 4.7, 2.35, -2.05, 1.5, .06, .04, '#9fb3c4');
    rbox(set, 4.15, 1.75, -2.03, .09, .85, .06, '#7d93a8', .03);
    shelf(1.9, -2.65, ['#ff7a59', '#ffd23f', '#25c05e', '#d90429']);
    for (const x of [-1.6, -.6, .4]) { // panci gantung
      cyl(set, x, 4.15, -2.9, .03, .8, '#3d4a57');
      cyl(set, x, 3.55, -2.9, .34, .42, '#c7d2dc');
    }
  },
  laundry() { // laundry: mesin cuci deret, keranjang, jemuran
    machineRow([-4.1, -2.6, 2.6, 4.1], '#ffffff', '#4361ee');
    const line = cyl(set, 0, 4.35, -2.95, .03, 7.5, '#7d93a8'); line.rotation.z = Math.PI / 2;
    for (const [x, c] of [[-2.2, '#ff7a59'], [-1.1, '#ffd23f'], [0, '#74ccec'], [1.1, '#7bf1a8'], [2.2, '#f6c39a']])
      rbox(set, x, 3.82, -2.95, .85, 1.0, .06, c, .03);
    for (const x of [-1.5, 1.5]) {
      rbox(set, x, .45, -2.3, 1.25, .9, .9, '#4361ee', .09);
      const cloth = new THREE.Mesh(new THREE.SphereGeometry(.5, 18, 12), mat('#ffffff', .55));
      cloth.position.set(x, .98, -2.3); cloth.scale.y = .55; set.add(cloth);
    }
  },
  security() { // pos satpam: palang, pos jaga, lampu, cone
    rbox(set, -3.75, 1.6, -2.55, 2.5, 3.2, 1.1, '#f4f1de', .09); // pos
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, .95, 4), mat('#d90429', .45));
    roof.position.set(-3.75, 3.7, -2.55); roof.rotation.y = Math.PI / 4; roof.castShadow = true; set.add(roof);
    rbox(set, -3.75, 2.15, -1.97, 1.7, 1.15, .07, '#74ccec', .04, .18);
    rbox(set, -3.75, .85, -1.97, .95, 1.65, .07, '#8a5a33', .04);
    rbox(set, 3.1, .75, -2.45, .85, 1.5, .85, '#ffd23f', .09); // tiang palang
    const bar = new THREE.Group(); bar.position.set(3.1, 1.42, -2.45); bar.rotation.z = .5; set.add(bar);
    for (let i = 0; i < 6; i++) rbox(bar, -.55 - i * .72, 0, 0, .72, .24, .14, i % 2 ? '#ffffff' : '#d90429', .04);
    lampPost(5.6, -2.3); lampPost(-6.0, -2.0, '#fff3d6');
    coneAt(1.9, -1.6); coneAt(4.4, -1.6);
    treeAt(6.2, -2.7, .9);
  },
  construction() { // proyek: perancah, crane kecil, tumpukan bata/semen
    for (const x of [-5.2, -3.4, 3.4, 5.2]) cyl(set, x, 2.2, -2.75, .08, 4.4, '#ffb703');
    for (const y of [1.45, 2.9, 4.35]) for (const x of [-4.3, 4.3]) {
      const p = cyl(set, x, y, -2.75, .07, 3.7, '#ffb703'); p.rotation.z = Math.PI / 2;
      rbox(set, x, y + .12, -2.75, 3.5, .12, .8, '#c9a35c', .04);
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) // bata
      rbox(set, -2.35 + j * .58 + (i % 2) * .28, .24 + i * .44, -2.45, .52, .4, .8, '#c1443c', .04);
    for (let i = 0; i < 3; i++) { // karung semen
      const sack = rbox(set, 1.9 + (i % 2) * .95, .34 + Math.floor(i / 2) * .62, -2.45, 1.05, .6, .75, '#d8cfc0', .16);
      sack.rotation.y = (i - 1) * .12;
    }
    barrel(5.8, -1.9, '#4361ee'); coneAt(-3.5, -1.5); coneAt(3.5, -1.5);
    rbox(set, 0, 4.75, -3.0, 4.6, .5, .12, '#ffb703', .04); // papan proyek di bawah sign
  },
  barbershop() { // pangkas rambut: cermin, kursi, tiang barber
    for (const x of [-3.35, 3.35]) {
      rbox(set, x, 2.75, -3.05, 2.0, 2.5, .14, '#8a5a33', .06);
      rbox(set, x, 2.75, -2.95, 1.75, 2.25, .07, '#cfeef7', .04, .12);
      rbox(set, x, .95, -2.35, 1.25, .32, 1.05, '#d90429', .1); // kursi
      rbox(set, x, 1.62, -2.78, 1.25, 1.15, .26, '#b51f2d', .1);
      cyl(set, x, .42, -2.35, .14, .8, '#9fb3c4');
      cyl(set, x, .08, -2.35, .55, .14, '#3d4a57');
    }
    cyl(set, 0, 2.5, -2.9, .34, 2.6, '#ffffff'); // tiang barber
    for (let i = 0; i < 5; i++) {
      const band = cyl(set, 0, 1.45 + i * .52, -2.9, .355, .26, i % 2 ? '#4361ee' : '#d90429');
      band.rotation.z = .18;
    }
    shelf(-5.9, -2.6, ['#263238', '#ffd23f', '#74ccec']);
    plant(5.9, -2.2);
  },
  parking() { // parkiran: garis parkir, motor latar, lampu, pohon
    for (let i = 0; i < 6; i++) box(set, -5 + i * 2, .02, -1.15, .16, .04, 2.6, '#ffffff');
    for (const [x, c] of [[-3.55, '#d90429'], [3.55, '#4361ee']]) { // motor sederhana latar
      for (const dx of [-.75, .75]) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(.42, .13, 12, 28), mat('#263238', .4));
        w.position.set(x + dx, .45, -2.55); set.add(w);
      }
      const bodyM = rbox(set, x, .95, -2.55, 1.7, .5, .5, c, .14); bodyM.rotation.z = .08;
      rbox(set, x - .35, 1.32, -2.55, .95, .22, .48, '#263238', .09);
      const barH = cyl(set, x + .85, 1.45, -2.55, .06, .8, '#9fb3c4'); barH.rotation.x = Math.PI / 2;
    }
    lampPost(-6.0, -2.2); lampPost(6.0, -2.2);
    treeAt(-6.2, -2.9, 1.05); treeAt(6.2, -2.9, .95);
    coneAt(-2.6, -1.7); coneAt(2.6, -1.7);
  },
};

let clockMin = null;
if (SET === 'office') {
  windowUnit(-3.9); windowUnit(3.9);
  const g = new THREE.Group(); g.position.set(0, 4.35, -3.05); set.add(g);
  const rim = cyl(g, 0, 0, 0, .5, .12, COL.sign); rim.rotation.x = Math.PI / 2;
  const face = cyl(g, 0, 0, .075, .42, .05, '#ffffff'); face.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const m = box(g, Math.sin(a) * .34, Math.cos(a) * .34, .115, .035, i % 3 ? .07 : .11, .02, COL.sign);
    m.rotation.z = -a;
  }
  const hour = new THREE.Group(); hour.position.z = .13; hour.rotation.z = -2.65; g.add(hour);
  box(hour, 0, .13, 0, .055, .28, .02, COL.sign);
  clockMin = new THREE.Group(); clockMin.position.z = .145; g.add(clockMin);
  box(clockMin, 0, .18, 0, .04, .38, .02, '#ff4757');
  // meja latar rendah TANPA monitor (gate 2026-12-13) + kertas/mug/lemari
  rbox(set, 0, 1.02, -2.15, 3.6, .18, 1.0, '#ffffff', .07);
  rbox(set, -1.55, .5, -2.15, .22, .95, .8, '#2a9d8f', .06);
  rbox(set, 1.55, .5, -2.15, .22, .95, .8, '#2a9d8f', .06);
  for (let i = 0; i < 4; i++) {
    const p = rbox(set, -1.1 + i * .025, 1.14 + i * .035, -2.1, .68, .035, .5, '#ffffff', .015);
    p.rotation.y = (i - 1.5) * .08;
  }
  cyl(set, .7, 1.25, -1.95, .14, .28, '#ff4757');
  rbox(set, 1.25, 1.28, -2.3, .5, .34, .36, '#ffd23f', .05); // kotak arsip
  plant(-4.6, -2.2);
  [[4.7, .42, -2.3, '#ffd23f'], [4.7, 1.22, -2.3, '#2a9d8f'], [3.85, .42, -2.4, '#4361ee']]
    .forEach(([x, y, z, c]) => rbox(set, x, y, z, .76, .76, .7, c, .08));
} else if (SET === 'workshop') {
  // pintu gulung tengah + rak kotak + meja kerja rendah, tanpa monitor
  rbox(set, 0, 2.2, -3.18, 3.4, 4.4, .14, '#9fb3c4', .06, .5);
  for (let i = 0; i < 9; i++) box(set, 0, .35 + i * .47, -3.08, 3.4, .07, .05, '#7d93a8');
  shelf(-4.3, -2.6, ['#c9a35c', '#2a9d8f', '#ffd23f', '#4361ee']);
  shelf(4.3, -2.6, ['#ff7a59', '#c9a35c', '#4361ee', '#2a9d8f']);
  rbox(set, 0, .98, -2.2, 3.2, .16, .9, '#8a5a33', .06);
  rbox(set, -1.4, .48, -2.2, .2, .92, .7, '#5b6b7a', .05);
  rbox(set, 1.4, .48, -2.2, .2, .92, .7, '#5b6b7a', .05);
  rbox(set, -0.9, 1.22, -2.2, .7, .34, .45, '#d90429', .06); // toolbox
  cyl(set, .8, 1.22, -2.1, .22, .34, '#4361ee');
  for (const x of [-2.6, 2.6]) { // cone
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.3, .72, 24), mat('#ff7a1a', .4));
    cone.position.set(x, .36, -1.6); cone.castShadow = true; set.add(cone);
    cyl(set, x, .38, -1.6, .2, .12, '#ffffff');
  }
} else if (SET_BUILDERS[SET]) {
  SET_BUILDERS[SET]();
} else { // shop
  windowUnit(0);
  shelf(-4.2, -2.6, ['#ff4757', '#ffd23f', '#25c05e', '#4361ee', '#ff9f1a']);
  shelf(4.2, -2.6, ['#25c05e', '#4361ee', '#ff4757', '#ffd23f', '#9b5de5']);
  rbox(set, 0, .55, -2.25, 3.4, 1.1, .85, '#ffffff', .08); // counter rendah
  rbox(set, 0, 1.14, -2.25, 3.55, .1, .95, COL.accent, .04);
  rbox(set, -1.1, 1.38, -2.35, .55, .4, .4, '#263238', .06); // kasir blok (bukan monitor)
  plant(2.9, -2.2);
}

// ---------- karakter blocky orisinal ----------
const MOOD_ALIAS = { stern: 'firm', neutral: 'calm', surprised: 'shock', determined: 'firm', shy: 'worried' };
function faceTexture(mood, boss, blink = false) {
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = '#17202a';
    g.strokeStyle = ink; g.lineWidth = 17;
    const brow = { shock: [-28, 28], angry: [34, -34], firm: [18, -18],
      worried: [-22, 22], sad: [-26, 26], think: [10, -26], calm: [0, 0], happy: [-8, 8],
      relieved: [-16, 16], touched: [-24, 24], hopeful: [-20, 20], sleepy: [12, -12],
      tired: [14, -14], proud: [-12, 12], confused: [26, -6] }[mood] || [0, 0];
    g.beginPath(); g.moveTo(105, 150 + brow[0] * .35); g.lineTo(205, 150 - brow[0] * .65); g.stroke();
    g.beginPath(); g.moveTo(307, 150 - brow[1] * .65); g.lineTo(407, 150 + brow[1] * .35); g.stroke();
    for (const x of [155, 357]) {
      if (blink) {
        g.strokeStyle = ink; g.lineWidth = 15;
        g.beginPath(); g.moveTo(x - 34, 228); g.quadraticCurveTo(x, 244, x + 34, 228); g.stroke();
      } else if (mood === 'shock') {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 225, 43, 55, 0, 0, 7); g.fill();
        g.fillStyle = ink; g.beginPath(); g.ellipse(x, 232, 17, 25, 0, 0, 7); g.fill();
      } else if (mood === 'happy' || mood === 'relieved') {
        g.strokeStyle = ink; g.lineWidth = 17;
        g.beginPath(); g.arc(x, 240, 36, 1.05 * Math.PI, 1.95 * Math.PI); g.stroke();
      } else if (mood === 'touched' || mood === 'hopeful') { // mata berbinar besar
        g.fillStyle = ink; g.beginPath(); g.ellipse(x, 228, 30, 44, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 10, 212, 11, 0, 7); g.fill();
        g.beginPath(); g.arc(x - 9, 240, 6, 0, 7); g.fill();
        if (mood === 'touched') { g.fillStyle = 'rgba(120,200,255,.85)';
          g.beginPath(); g.ellipse(x + (x < 256 ? -30 : 30), 282, 9, 15, 0, 0, 7); g.fill(); }
      } else if (mood === 'sleepy') {
        g.strokeStyle = ink; g.lineWidth = 15;
        g.beginPath(); g.moveTo(x - 32, 232); g.quadraticCurveTo(x, 246, x + 32, 232); g.stroke();
      } else if (mood === 'tired') { // mata setengah + kantung mata
        g.fillStyle = ink; g.beginPath(); g.ellipse(x, 238, 26, 15, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(23,32,42,.55)'; g.lineWidth = 9;
        g.beginPath(); g.arc(x, 252, 32, .15 * Math.PI, .85 * Math.PI); g.stroke();
      } else {
        const dx = mood === 'think' ? 12 : 0;
        g.fillStyle = ink; g.beginPath(); g.ellipse(x + dx, 225, 24, 38, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + dx + 8, 211, 8, 0, 7); g.fill();
      }
    }
    if (!boss) { g.fillStyle = 'rgba(255,105,120,.38)';
      for (const x of [88, 424]) { g.beginPath(); g.ellipse(x, 315, 42, 20, 0, 0, 7); g.fill(); } }
    g.strokeStyle = ink; g.fillStyle = '#5b2027'; g.lineWidth = 16;
    if (mood === 'shock') {
      g.beginPath(); g.ellipse(256, 365, 39, 55, 0, 0, 7); g.fill();
      g.fillStyle = '#ff7b8a'; g.beginPath(); g.ellipse(256, 392, 24, 16, 0, 0, 7); g.fill();
    } else if (mood === 'angry' || mood === 'firm') {
      g.beginPath(); g.moveTo(190, 382); g.quadraticCurveTo(256, 335, 322, 382); g.stroke();
    } else if (mood === 'worried' || mood === 'sad') {
      g.beginPath(); g.moveTo(198, 380); g.quadraticCurveTo(256, 344, 314, 380); g.stroke();
    } else if (mood === 'tired') { // menguap kecil
      g.beginPath(); g.ellipse(256, 372, 30, 38, 0, 0, 7); g.fill();
    } else if (mood === 'proud') { // senyum miring percaya diri
      g.beginPath(); g.moveTo(198, 362); g.quadraticCurveTo(268, 402, 322, 348); g.stroke();
    } else if (mood === 'confused') { // mulut gelombang
      g.beginPath(); g.moveTo(205, 372);
      g.quadraticCurveTo(232, 348, 256, 372);
      g.quadraticCurveTo(280, 396, 307, 372); g.stroke();
    } else if (mood === 'think') {
      g.beginPath(); g.moveTo(212, 368); g.lineTo(300, 360); g.stroke();
    } else if (mood === 'relieved') { // senyum lega lembut terbuka kecil
      g.beginPath(); g.arc(256, 332, 52, .1 * Math.PI, .9 * Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#ff7b8a'; g.beginPath(); g.ellipse(256, 372, 26, 13, 0, 0, 7); g.fill();
    } else if (mood === 'touched') { // senyum haru bergetar
      g.beginPath(); g.moveTo(204, 366);
      g.quadraticCurveTo(230, 392, 256, 376);
      g.quadraticCurveTo(282, 392, 308, 366); g.stroke();
    } else if (mood === 'hopeful') {
      g.beginPath(); g.arc(256, 334, 56, .12 * Math.PI, .88 * Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(212, 334, 88, 18);
    } else if (mood === 'sleepy') {
      g.beginPath(); g.ellipse(256, 374, 26, 34, 0, 0, 7); g.fill();
    } else if (mood === 'happy') {
      g.beginPath(); g.arc(256, 330, 62, .08 * Math.PI, .92 * Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(208, 330, 96, 20);
    } else { g.beginPath(); g.arc(256, 335, 58, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  });
}
const GOLD_ACC = new THREE.MeshStandardMaterial({ color: '#f2c531', roughness: .25, metalness: .8 });
const DEFAULT_CAST = [
  { name: 'Sari', skin: '#f2b183', shirt: '#00a99d', pants: '#173f67', shoes: '#ff4757', hair: '#24151d', hairStyle: 'long' },
  { name: 'Pak Darma', skin: '#e8a06f', shirt: '#253c78', pants: '#20263a', shoes: '#151923', hair: '#c9ced6', boss: true },
  { name: 'Bimo', skin: '#c68642', shirt: '#ffd23f', pants: '#374151', shoes: '#263238', hair: '#17120e', hairStyle: 'short' },
  { name: 'Rina', skin: '#f6c39a', shirt: '#9b5de5', pants: '#2b2d42', shoes: '#ffffff', hair: '#3a2415', hairStyle: 'bun' },
];
function makeCharacter(raw, idx) {
  const o = { ...DEFAULT_CAST[idx % 4], ...raw };
  // Default cast hanya pengisi warna: identitas boss/rambut abu Pak Darma
  // tidak boleh bocor ke karakter lain yang tidak memintanya (QA 20 Des).
  if (raw && raw.boss === undefined) delete o.boss;
  if (raw && raw.hair === undefined && (raw.hairStyle || raw.accessory)) o.hair = '#24151d';
  // kompatibilitas config voxel lama: jacket -> shirt
  if (raw && raw.jacket && !raw.shirt) o.shirt = raw.jacket;
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * .27, 1.24, 0); body.add(hip);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.21, .62, 6, 16), mat(o.pants, .85));
    leg.position.set(0, -.52, 0); leg.scale.z = 1.12; leg.castShadow = true; hip.add(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(.27, 20, 14), mat(o.shoes, .7));
    shoe.position.set(0, -1.08, .13); shoe.scale.set(1, .52, 1.55); shoe.castShadow = true; hip.add(shoe);
    const sole = new THREE.Mesh(new THREE.SphereGeometry(.27, 20, 12), mat('#ffffff', .8));
    sole.position.set(0, -1.19, .15); sole.scale.set(1.04, .3, 1.6); hip.add(sole);
    legs.push(hip);
  }
  const hips = new THREE.Mesh(new THREE.SphereGeometry(.56, 24, 18), mat(o.pants, .85));
  hips.position.set(0, 1.32, 0); hips.scale.set(1.05, .62, .78); hips.castShadow = true; body.add(hips);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(.66, 28, 22), mat(o.shirt, .85));
  torso.position.set(0, 2.02, 0); torso.scale.set(1.02, 1.02, .72); torso.castShadow = true; body.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 18), mat(shade(o.shirt, 1.06), .85));
  belly.position.set(0, 1.84, .1); belly.scale.set(.84, .88, .55); if (o.outfit !== 'apron') body.add(belly);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.3, .085, 12, 28), mat(shade(o.shirt, .8), .85));
  collar.position.set(0, 2.58, .05); collar.rotation.x = Math.PI / 2 - .25; body.add(collar);
  const tag = (o.name || '').replace(/^Pak |^Bu /, '').split(' ')[0].toUpperCase().slice(0, 8);
  const clothes = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (o.boss) {
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(176, 0); g.lineTo(256, 190); g.lineTo(336, 0); g.closePath(); g.fill();
      g.fillStyle = o.tie || '#d90429';
      g.beginPath(); g.moveTo(232, 18); g.lineTo(280, 18); g.lineTo(270, 82); g.lineTo(292, 330);
      g.lineTo(256, 390); g.lineTo(220, 330); g.lineTo(242, 82); g.closePath(); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(382, 150, 62, 18);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(55, 330, 105, 22); g.fillRect(352, 330, 105, 22);
    } else {
      if (o.outfit === 'batik') { // motif batik sederhana: lingkaran + titik
        g.fillStyle = shade(o.shirt, .9); g.fillRect(0, 0, w, h);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
          g.strokeStyle = o.accent || '#ffd23f'; g.lineWidth = 7;
          g.beginPath(); g.arc(58 + i * 102, 58 + j * 102, 30, 0, 7); g.stroke();
          g.fillStyle = '#ffffff';
          g.beginPath(); g.arc(58 + i * 102, 58 + j * 102, 9, 0, 7); g.fill();
        }
      } else if (o.outfit === 'stripes') {
        for (let i = 0; i < 6; i++) {
          g.fillStyle = i % 2 ? shade(o.shirt, .82) : o.shirt;
          g.fillRect(i * 86, 0, 86, h);
        }
      } else if (o.outfit === 'apron') { // celemek warung/dapur
        g.fillStyle = o.apronCol || '#f4f1de';
        g.beginPath(); g.moveTo(150, 40); g.lineTo(362, 40); g.lineTo(402, 512);
        g.lineTo(110, 512); g.closePath(); g.fill();
        g.fillStyle = shade(o.apronCol || '#f4f1de', .85); g.fillRect(186, 330, 140, 110);
        g.strokeStyle = o.accent || '#d90429'; g.lineWidth = 12;
        g.beginPath(); g.moveTo(150, 40); g.lineTo(362, 40); g.stroke();
      } else if (o.outfit === 'safety') { // rompi safety menyala
        g.fillStyle = o.vest || '#c8f542'; g.fillRect(18, 30, 150, 482); g.fillRect(344, 30, 150, 482);
        g.fillStyle = '#e8edf2'; g.fillRect(18, 250, 150, 44); g.fillRect(344, 250, 150, 44);
        g.fillRect(18, 420, 150, 36); g.fillRect(344, 420, 150, 36);
      }
      g.fillStyle = shade(o.shirt, .78); g.fillRect(0, 0, w, 58);
      g.fillStyle = o.accent || '#ffd23f'; g.fillRect(0, 58, w, 22);
      if (o.vest) { g.fillStyle = o.vest; g.fillRect(30, 80, 120, 432); g.fillRect(362, 80, 120, 432);
        g.fillStyle = '#e8edf2'; g.fillRect(30, 300, 120, 34); g.fillRect(362, 300, 120, 34); }
      if (tag) {
        g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(322, 140, 150, 80, 14); g.fill();
        g.fillStyle = '#173f67'; g.textAlign = 'center'; g.textBaseline = 'middle';
        fitFont(g, tag, 132, 44); g.fillText(tag, 397, 184);
      }
      g.fillStyle = '#ffffff';
      for (const y of [150, 245, 340]) { g.beginPath(); g.arc(256, y, 13, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(256, 80); g.lineTo(256, 512); g.stroke();
    }
  });
  panel(body, 0, 2.04, .48, 1.12, 1.05, clothes);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .62, 2.42, 0); body.add(sh);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 14), mat(o.shirt, .85));
    ball.castShadow = true; sh.add(ball);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.185, .4, 6, 16), mat(o.shirt, .85));
    upper.position.set(s * .05, -.36, 0); upper.castShadow = true; sh.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.155, .3, 6, 16), mat(o.skin, .85));
    fore.position.set(s * .06, -.78, .02); fore.castShadow = true; sh.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.19, 18, 14), mat(o.skin, .85));
    hand.position.set(s * .06, -1.08, .04); hand.scale.set(.92, 1.08, .92); hand.castShadow = true; sh.add(hand);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 9), mat(o.skin, .85));
    thumb.position.set(s * -.08, -1.02, .16); sh.add(thumb);
    arms.push(sh);
  }
  const headG = new THREE.Group(); headG.position.y = 2.56; body.add(headG);
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(.61, 30, 24), mat(o.skin, .85));
  headBall.position.set(0, .52, 0); headBall.scale.set(.98, 1.03, .94); headBall.castShadow = true; headG.add(headBall);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), mat(o.skin, .85));
    ear.position.set(sx * .59, .5, 0); ear.scale.set(.55, 1, .8); headG.add(ear); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), mat(shade(o.skin, .9), .85));
  nose.position.set(0, .45, .58); nose.scale.set(1, .85, .8); headG.add(nose);
  const faces = {}, blinks = {};
  for (const m of ['shock', 'angry', 'firm', 'worried', 'calm', 'happy', 'sad', 'think', 'tired', 'proud', 'confused', 'relieved', 'touched', 'hopeful', 'sleepy']) {
    faces[m] = faceTexture(m, o.boss); blinks[m] = faceTexture(m, o.boss, true);
  }
  const face = panel(headG, 0, .55, .545, .92, .92, faces.calm);
  const hair = o.hair || '#24151d', style = o.boss ? 'boss' : (o.hairStyle || 'short');
  if (style === 'boss') {
    rbox(headG, 0, 1.02, -.04, 1.04, .24, .9, hair, .1);
    rbox(headG, -.52, .76, -.02, .14, .62, .82, hair, .06);
    rbox(headG, .52, .76, -.02, .14, .62, .82, hair, .06);
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .025, 10, 28), mat('#17202a', .25));
      ring.position.set(s * .22, .58, .49); headG.add(ring);
    }
    box(headG, 0, .62, .49, .12, .035, .03, '#17202a');
    rbox(headG, 0, .13, .43, .52, .1, .08, hair, .05);
  } else if (style === 'long') {
    rbox(headG, 0, 1.03, -.05, 1.06, .3, .94, hair, .13);
    rbox(headG, 0, .92, .34, 1.02, .24, .24, hair, .1);
    rbox(headG, -.53, .62, -.03, .16, .82, .82, hair, .07);
    rbox(headG, .53, .62, -.03, .16, .82, .82, hair, .07);
    const pony = rbox(headG, .42, .48, -.58, .3, .95, .3, hair, .13); pony.rotation.x = .18;
    const band = new THREE.Mesh(new THREE.TorusGeometry(.17, .055, 10, 24), mat(o.accent || '#ffd23f'));
    band.position.set(.42, .92, -.48); band.rotation.x = 1.1; headG.add(band);
  } else if (style === 'bun') {
    rbox(headG, 0, 1.03, -.05, 1.06, .3, .94, hair, .13);
    rbox(headG, 0, .94, .34, 1.02, .2, .24, hair, .1);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(.27, 20, 14), mat(hair, .45));
    bun.position.set(0, 1.22, -.3); bun.castShadow = true; headG.add(bun);
  } else if (style === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.64, 28, 16, 0, Math.PI * 2, 0, Math.PI * .52), mat(o.capCol || COL.accent, .85));
    dome.position.set(0, .66, -.03); dome.scale.set(1, .9, .96); dome.castShadow = true; headG.add(dome);
    const brim = new THREE.Mesh(new THREE.SphereGeometry(.5, 24, 14), mat(shade(o.capCol || COL.accent, .88), .85));
    brim.position.set(0, 1.02, .5); brim.scale.set(.88, .11, .66); brim.rotation.x = .1; brim.castShadow = true; headG.add(brim);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 9), mat('#ffffff', .8));
    btn.position.set(0, 1.18, -.03); headG.add(btn);
    for (const sx of [-1, 1]) rbox(headG, sx * .56, .72, -.08, .14, .42, .6, hair, .07); // rambut samping
  } else if (style !== 'hijab') { // short
    rbox(headG, 0, 1.04, -.04, 1.05, .28, .92, hair, .12);
    rbox(headG, 0, .95, .36, 1.0, .18, .2, hair, .08);
    rbox(headG, -.52, .82, -.02, .13, .45, .8, hair, .06);
    rbox(headG, .52, .82, -.02, .13, .45, .8, hair, .06);
  }
  // ---- variasi karakter tambahan (20 Des 2026) ----
  let drape = null;
  if (style === 'hijab') {
    const hc = o.hijabCol || o.accent || '#2a9d8f';
    const shell = new THREE.Mesh(new THREE.SphereGeometry(.67, 30, 24), mat(hc, .88));
    shell.position.set(0, .58, -.17); shell.scale.set(1, 1.1, .98); shell.castShadow = true; headG.add(shell);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(.5, .1, 14, 36), mat(shade(hc, 1.08), .88));
    frame.position.set(0, .55, .4); frame.scale.set(.94, 1.14, 1); headG.add(frame);
    drape = new THREE.Mesh(new THREE.CylinderGeometry(.42, .6, .74, 26), mat(hc, .88));
    drape.position.set(0, 2.44, .02); drape.scale.set(1.05, 1, .76); drape.castShadow = true; body.add(drape);
    const brooch = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), GOLD_ACC);
    brooch.position.set(.3, 2.42, .52); body.add(brooch);
  } else if (style === 'ponytail') {
    rbox(headG, 0, 1.04, -.04, 1.05, .3, .92, hair, .13);
    rbox(headG, 0, .94, .36, 1.0, .2, .22, hair, .09);
    const pony = rbox(headG, 0, .42, -.62, .34, 1.15, .34, hair, .15); pony.rotation.x = .22;
    const band = new THREE.Mesh(new THREE.TorusGeometry(.19, .06, 10, 24), mat(o.accent || '#ff4757'));
    band.position.set(0, .98, -.5); band.rotation.x = 1.15; headG.add(band);
  } else if (style === 'curly') {
    for (const [x, y, z, r] of [[-.38, 1.08, .18, .3], [0, 1.2, .05, .36], [.38, 1.08, .18, .3],
        [-.5, .86, -.1, .27], [.5, .86, -.1, .27], [0, 1.08, -.38, .32], [-.28, 1.18, -.2, .28], [.28, 1.18, -.2, .28]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(hair, .5));
      m.position.set(x, y, z); m.castShadow = true; headG.add(m);
    }
  } else if (style === 'bald') {
    const shine = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), mat('#ffffff', .25));
    shine.position.set(-.24, .94, .3); shine.scale.set(1, .45, .4); headG.add(shine);
    rbox(headG, -.52, .68, -.05, .13, .4, .7, hair, .06);
    rbox(headG, .52, .68, -.05, .13, .4, .7, hair, .06);
  } else if (style === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(.17, .55, 10), mat(hair, .45));
      spike.position.set(-.4 + i * .2, 1.22, -.02 + (i % 2) * .14);
      spike.rotation.z = (i - 2) * -.16; spike.castShadow = true; headG.add(spike);
    }
    rbox(headG, 0, .98, -.04, 1.05, .26, .92, hair, .12);
  }
  const acc = o.accessory || '';
  if (acc === 'glasses' && !o.boss) {
    for (const sd of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .028, 10, 28), mat('#17202a', .25));
      ring.position.set(sd * .25, .62, .56); headG.add(ring);
    }
    box(headG, 0, .66, .56, .14, .04, .03, '#17202a');
  } else if (acc === 'mask') { // masker di dagu/bawah hidung, mulut tetap terbaca sebagian
    rbox(headG, 0, .22, .44, .72, .34, .1, '#a8dadc', .09);
    for (const sd of [-1, 1]) {
      const strap = cyl(headG, sd * .48, .34, .3, .025, .5, '#ffffff');
      strap.rotation.z = sd * .9; strap.rotation.x = .5;
    }
  } else if (acc === 'safety_helmet') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.62, 26, 14, 0, Math.PI * 2, 0, Math.PI * .55),
      mat(o.helmetCol || '#ffd23f', .32));
    dome.position.y = .88; dome.scale.set(1, .92, .95); dome.castShadow = true; headG.add(dome);
    cyl(headG, 0, .9, 0, .68, .09, o.helmetCol || '#ffd23f');
    rbox(headG, 0, 1.32, 0, .2, .16, .95, shade(o.helmetCol || '#ffd23f', .85), .05);
  } else if (acc === 'chef_hat') {
    cyl(headG, 0, 1.12, 0, .5, .34, '#ffffff');
    for (const [x, z, r] of [[0, 0, .52], [-.34, .1, .36], [.34, .1, .36], [0, -.3, .38]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat('#ffffff', .5));
      puff.position.set(x, 1.48, z); puff.castShadow = true; headG.add(puff);
    }
  } else if (acc === 'peci') {
    const capM = cyl(headG, 0, 1.08, -.02, .54, .34, '#263238'); capM.scale.z = .88;
    rbox(headG, 0, .94, .4, .95, .1, .18, '#263238', .04);
  } else if (acc === 'headband') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(.56, .09, 10, 28, Math.PI), mat(o.accent || '#ff4757', .4));
    band.position.set(0, .82, 0); band.rotation.z = 0; band.scale.z = .9; headG.add(band);
    rbox(headG, .55, .62, -.1, .14, .5, .06, o.accent || '#ff4757', .04);
  } else if (acc === 'beard') {
    rbox(headG, 0, .1, .36, .78, .42, .3, hair, .14);
    rbox(headG, -.44, .34, .18, .18, .62, .5, hair, .08);
    rbox(headG, .44, .34, .18, .18, .62, .5, hair, .08);
  } else if (acc === 'mustache' && !o.boss) {
    rbox(headG, 0, .27, .55, .54, .11, .09, hair, .05);
  } else if (acc === 'earrings') {
    for (const sd of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.11, .032, 8, 20), GOLD_ACC);
      ring.position.set(sd * .52, .34, .05); ring.rotation.y = Math.PI / 2; headG.add(ring);
    }
  }
  if (o.accessory2 === 'earrings') { // EP155: kacamata + anting sekaligus
    for (const sd of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.11, .032, 8, 20), GOLD_ACC);
      ring.position.set(sd * .52, .34, .05); ring.rotation.y = Math.PI / 2; headG.add(ring);
    }
  }
  if (o.accessory2 === 'tie') { // EP155: dasi cokelat bata Rama
    rbox(body, 0, 2.48, .53, .17, .16, .06, o.tie || '#a0522d', .03);
    const tie = rbox(body, 0, 2.08, .55, .19, .68, .05, o.tie || '#a0522d', .03);
    tie.rotation.x = .05;
  }
  if (o.boss) root.scale.setScalar(1.05);
  if (o.height) root.scale.multiplyScalar(o.height);
  return { root, body, headG, arms, legs, face, faces, blinks, opt: o, mood: 'calm', torso, headBall, drape, phase: idx * 1.73,
    setMood(m, blink = false) {
      m = MOOD_ALIAS[m] || m; if (!faces[m]) m = 'calm'; this.mood = m;
      face.material.map = blink && m !== 'shock' ? blinks[m] : faces[m];
      face.material.needsUpdate = true;
    } };
}
const cast = (CFG.cast && CFG.cast.length ? CFG.cast : DEFAULT_CAST.slice(0, 2))
  .slice(0, 4).map((c, i) => makeCharacter(c, i));

// ---------- prop dari config: dokumen + HP + meja + aksen ----------
const DOC = CFG.doc || { title: 'DOKUMEN', lines: [['Perihal', 'Kerja']], stamp: '' };
const docTex = canvasTex(512, 640, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = COL.sign; g.fillRect(0, 0, w, 104);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, (DOC.title || 'DOKUMEN').toUpperCase(), w * .9, 58);
  g.fillText((DOC.title || 'DOKUMEN').toUpperCase(), w / 2, 54);
  (DOC.lines || []).slice(0, 4).forEach((ln, i) => {
    const [a, b] = Array.isArray(ln) ? ln : [ln, ''];
    const y = 175 + i * 82, hot = DOC.highlight === i;
    g.textAlign = 'left'; g.fillStyle = '#52616f'; g.font = '700 34px Arial, sans-serif';
    g.fillText(String(a).slice(0, 18), 38, y);
    g.textAlign = 'right'; g.fillStyle = hot ? '#d90429' : '#17202a';
    g.font = `${hot ? 900 : 700} ${hot ? 44 : 36}px Arial, sans-serif`;
    g.fillText(String(b).slice(0, 14), 474, y);
    if (hot) { g.strokeStyle = '#d90429'; g.lineWidth = 9;
      g.beginPath(); g.ellipse(360, y, 140, 46, -.04, 0, 7); g.stroke(); }
  });
  g.strokeStyle = '#c7d2dc'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(38, 520); g.lineTo(474, 520); g.stroke();
  if (DOC.stamp) {
    g.save(); g.translate(w / 2, 578); g.rotate(-.05);
    g.strokeStyle = '#d90429'; g.lineWidth = 7;
    g.beginPath(); g.roundRect(-190, -38, 380, 76, 14); g.stroke();
    g.fillStyle = '#d90429'; g.textAlign = 'center';
    fitFont(g, DOC.stamp.toUpperCase(), 350, 52); g.fillText(DOC.stamp.toUpperCase(), 0, 2);
    g.restore();
  }
});
function mkProp(build) { const g = new THREE.Group(); g.visible = false; scene.add(g); build(g); return g; }
const doc = mkProp(g => { rbox(g, 0, 0, 0, .82, 1.02, .035, '#ffffff', .025); panel(g, 0, 0, .025, .78, .98, docTex); });
const PH = CFG.phone || { title: 'GRUP KERJA', lines: ['Pengumuman baru'] };
const phoneTex = canvasTex(360, 640, (g, w, h) => {
  g.fillStyle = '#e9f6ef'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#087f5b'; g.fillRect(0, 0, w, 84);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fitFont(g, (PH.title || 'CHAT').toUpperCase(), w * .9, 42);
  g.fillText((PH.title || 'CHAT').toUpperCase(), w / 2, 44);
  (PH.lines || []).slice(0, 4).forEach((ln, i) => {
    const y = 130 + i * 122, right = i % 2 === 1;
    g.fillStyle = right ? '#c9f2d8' : '#ffffff';
    g.beginPath(); g.roundRect(right ? 90 : 22, y, 248, 96, 22); g.fill();
    g.fillStyle = '#17202a'; g.textAlign = 'left'; g.font = '700 30px Arial, sans-serif';
    const words = String(ln).split(' '); let line = '', yy = y + 32;
    for (const wd of words) {
      if (g.measureText(line + ' ' + wd).width > 210 && line) { g.fillText(line, (right ? 90 : 22) + 18, yy); yy += 36; line = wd; }
      else line = line ? line + ' ' + wd : wd;
    }
    if (line && yy < y + 96) g.fillText(line, (right ? 90 : 22) + 18, yy);
  });
});
const phone = mkProp(g => {
  rbox(g, 0, 0, 0, .58, 1.04, .07, '#17202a', .09);
  panel(g, 0, 0, .045, .5, .94, phoneTex);
});
const table = mkProp(g => {
  rbox(g, 0, 1.04, 0, 1.5, .14, .85, '#ffffff', .06);
  rbox(g, -.62, .5, 0, .16, .98, .65, '#2a9d8f', .05);
  rbox(g, .62, .5, 0, .16, .98, .65, '#2a9d8f', .05);
});
const sparks = [];
for (let i = 0; i < 10; i++) { const m = rbox(scene, 0, 0, 0, .07, .32, .07, i % 2 ? '#ffd23f' : '#ff4757', .03); m.visible = false; sparks.push(m); }
const qMark = mkProp(g => {
  const tex = canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 200px Arial, sans-serif'; c.lineWidth = 22; c.strokeStyle = '#173f67';
    c.strokeText('?', 128, 134); c.fillStyle = '#ffd23f'; c.fillText('?', 128, 134);
  });
  panel(g, 0, 0, 0, .72, .72, tex);
});
// ---------- prop cerita NYATA (gate EP86) ----------
// Benda utama judul/narasi wajib tampil BENTUKNYA. Kertas 3 baris hanya untuk
// cerita yang bendanya memang surat/slip/kontrak/jadwal tertulis; cincin,
// sepeda, mesin dll TIDAK boleh diganti kertas bertuliskan namanya. Semua
// geometri di bawah orisinal, origin = dasar prop di permukaan.
const metal = c => new THREE.MeshStandardMaterial({ color: c, roughness: .22, metalness: .85 });
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m, .38) : m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
const torus = (p, x, y, z, R, tb, m) =>
  mesh(p, new THREE.TorusGeometry(R, tb, 18, 48), m, x, y, z);
const ball = (p, x, y, z, r, m) => mesh(p, new THREE.SphereGeometry(r, 24, 18), m, x, y, z);
function tube(p, a, b, r, m) { // silinder dari titik a ke b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), o = mesh(p, new THREE.CylinderGeometry(r, r, d.length(), 14), m);
  o.position.copy(A).addScaledVector(d, .5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o;
}
const GOLD = metal('#f2c531'), STEEL = metal('#c7d2dc'), DARKMETAL = metal('#3d4a57');

const insertBackdrop = mkProp(g => { // latar insert polos, set tidak mengganggu
  const tex = canvasTex(512, 512, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h * .42, 40, w / 2, h / 2, w * .75);
    gr.addColorStop(0, '#2a6f8e'); gr.addColorStop(1, '#122c46');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  panel(g, 0, 3.4, -1.7, 9, 7.5, tex);
});
const insertSurface = mkProp(g => {
  rbox(g, 0, 1.22, .35, 6.2, .36, 3.4, '#8a5a33', .07, .5); // permukaan meja, atas y=1.4
  rbox(g, 0, 1.42, .35, 6.2, .05, 3.4, '#b07a45', .02, .5);
});

const ringProp = mkProp(g => { // cincin kawin emas polos + kilau
  const r = torus(g, 0, .74, 0, .62, .125, GOLD); r.rotation.y = .28; r.rotation.x = .06;
  const inner = torus(g, 0, .74, 0, .62, .07, metal('#c98f12'));
  inner.rotation.y = .28; inner.rotation.x = .06;
  ball(g, -.42, 1.28, .18, .055, '#ffffff'); // titik kilau
});
const drawerProp = mkProp(g => { // meja dengan laci TERBUKA ke kamera
  rbox(g, 0, 2.34, -.35, 3.1, .16, 1.5, '#a9713f', .05, .5); // daun meja
  for (const s of [-1, 1]) rbox(g, s * 1.42, 1.12, -.35, .18, 2.3, 1.35, '#7c5228', .05, .5);
  rbox(g, 0, 2.02, -.95, 2.7, .55, .12, '#6b451f', .04, .5); // rongga gelap di belakang laci
  // baki laci yang ditarik keluar: dasar, dua sisi, belakang, panel depan+gagang
  rbox(g, 0, 1.62, .35, 2.45, .1, 1.9, '#c99a63', .03, .5);
  for (const s of [-1, 1]) rbox(g, s * 1.18, 1.86, .35, .1, .55, 1.9, '#a9713f', .03, .5);
  rbox(g, 0, 1.86, -.55, 2.45, .55, .1, '#a9713f', .03, .5);
  rbox(g, 0, 1.72, 1.34, 2.75, .82, .14, '#8a5a33', .05, .5);
  const h = torus(g, 0, 1.72, 1.46, .2, .035, DARKMETAL); h.rotation.x = .25;
  rbox(g, -.8, 1.78, -.15, .55, .2, .4, '#4361ee', .04); // isi laci lain, kecil
  cyl(g, .85, 1.8, -.2, .09, .26, '#ff4757');
});
const envelopeProp = mkProp(g => {
  const tex = canvasTex(640, 420, (c, w, h) => {
    c.fillStyle = '#f6e7c8'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#c9a35c'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * .58); c.lineTo(w, 0); c.stroke();
    c.beginPath(); c.moveTo(0, h); c.lineTo(w * .38, h * .48); c.stroke();
    c.beginPath(); c.moveTo(w, h); c.lineTo(w * .62, h * .48); c.stroke();
    c.fillStyle = '#2a9d8f'; c.fillRect(w - 118, 26, 84, 100);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w - 76, 76, 28, 0, 7); c.fill();
    c.fillStyle = '#d90429'; c.beginPath(); c.arc(w / 2, h * .58, 34, 0, 7); c.fill();
  });
  const e = new THREE.Group(); e.rotation.x = -.1; e.position.y = .66; g.add(e);
  rbox(e, 0, 0, 0, 2.0, 1.3, .07, '#f6e7c8', .03, .55);
  panel(e, 0, 0, .045, 1.96, 1.26, tex);
});
const bicycleProp = mkProp(g => {
  const RED = '#d90429';
  for (const cx of [-1.08, 1.08]) {
    torus(g, cx, .66, 0, .62, .055, '#20263a');
    torus(g, cx, .66, 0, .55, .022, STEEL);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
      tube(g, [cx, .66, 0], [cx + Math.cos(a) * .54, .66 + Math.sin(a) * .54, 0], .012, STEEL); }
    ball(g, cx, .66, 0, .07, DARKMETAL);
  }
  const seat = [-.58, 1.62, 0], head = [.8, 1.58, 0], bb = [-.08, .66, 0];
  tube(g, seat, head, .05, RED); tube(g, head, bb, .05, RED); tube(g, bb, seat, .05, RED);
  tube(g, seat, [-1.08, .66, 0], .035, RED); tube(g, bb, [-1.08, .66, 0], .035, RED);
  tube(g, head, [1.08, .66, 0], .04, RED);
  tube(g, seat, [-.64, 1.82, 0], .035, STEEL);
  const sd = rbox(g, -.68, 1.88, 0, .52, .12, .3, '#20263a', .06); sd.rotation.z = .06;
  tube(g, head, [.72, 1.86, 0], .035, STEEL);
  tube(g, [.72, 1.86, -.34], [.72, 1.86, .34], .035, DARKMETAL); // setang
  for (const s of [-1, 1]) tube(g, [.72, 1.86, s * .26], [.72, 1.86, s * .38], .055, '#20263a');
  torus(g, -.08, .66, .07, .17, .03, DARKMETAL); // gir
  tube(g, [-.08, .66, .1], [.12, .42, .1], .03, DARKMETAL);
  rbox(g, .16, .38, .1, .3, .06, .16, '#20263a', .02); // pedal
  rbox(g, .95, 1.28, 0, .5, .42, .42, '#c99a63', .05, .55); // keranjang depan
});
const machineProp = mkProp(g => { // mesin pabrik: badan, panel, tombol, gir, tuas
  rbox(g, 0, 1.0, 0, 1.9, 2.0, 1.0, '#1f7a8c', .1, .35);
  rbox(g, 0, 2.08, 0, 2.0, .18, 1.08, '#155e6e', .06, .35);
  for (const s of [-1, 1]) rbox(g, s * .8, .08, .35, .3, .16, .3, '#20263a', .04);
  const tex = canvasTex(420, 300, (c, w, h) => {
    c.fillStyle = '#0d2b33'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#37e08b'; c.font = '900 74px Arial, sans-serif'; c.textAlign = 'center';
    c.fillText('128', w / 2, 105);
    for (let i = 0; i < 6; i++) { c.fillStyle = i < 4 ? '#37e08b' : '#ffd23f';
      c.fillRect(38 + i * 60, h - 40 - (40 + (i * 37) % 90), 40, 40 + (i * 37) % 90); }
  });
  rbox(g, -.32, 1.58, .52, 1.05, .78, .08, '#20263a', .05);
  panel(g, -.32, 1.58, .57, .95, .68, tex);
  const stop = cyl(g, .62, 1.72, .55, .17, .12, '#d90429'); stop.rotation.x = Math.PI / 2;
  const go = cyl(g, .62, 1.28, .55, .12, .12, '#25c05e'); go.rotation.x = Math.PI / 2;
  const gear = new THREE.Group(); gear.position.set(-.45, .62, .55); g.add(gear);
  torus(gear, 0, 0, 0, .3, .09, STEEL);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
    const tth = rbox(gear, Math.cos(a) * .42, Math.sin(a) * .42, 0, .15, .15, .1, STEEL, .03);
    tth.rotation.z = a; }
  ball(gear, 0, 0, .05, .1, DARKMETAL);
  tube(g, [.55, .55, .5], [.85, 1.05, .62], .04, DARKMETAL); // tuas
  ball(g, .87, 1.1, .63, .11, '#20263a');
  const pipe = cyl(g, .7, 2.45, -.2, .13, .6, '#c7d2dc');
  ball(g, .7, 2.82, -.2, .17, '#ffffff'); ball(g, .86, 3.0, -.2, .13, '#ffffff'); // uap
});

const microwaveProp = mkProp(g => { // microwave kantin: pintu kaca, piring putar,
  // panel kontrol + dial. BUKAN mesin pabrik (defect stills EP105 18 Des 2026:
  // story_prop machine tampil gir/pipa, tidak dikenali sebagai microwave).
  rbox(g, 0, .72, 0, 2.35, 1.38, 1.18, '#e8edf2', .09, .3); // badan
  rbox(g, 0, 1.44, 0, 2.35, .08, 1.18, '#c7d2dc', .04, .3); // tutup atas
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    rbox(g, sx * .95, .04, sz * .42, .22, .09, .22, '#20263a', .03); // kaki
  // pintu kaca kiri: bingkai gelap, kaca tembus pandang ke piring + mangkuk
  const glass = canvasTex(520, 420, (c, w, h) => {
    c.fillStyle = '#1b2733'; c.fillRect(0, 0, w, h);
    const gr = c.createRadialGradient(w/2, h*.58, 30, w/2, h*.58, w*.55);
    gr.addColorStop(0, '#5b4632'); gr.addColorStop(1, '#1b2733');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f4f6f8'; c.beginPath(); c.ellipse(w/2, h*.82, w*.36, h*.09, 0, 0, 7); c.fill(); // piring putar
    c.fillStyle = '#d90429'; c.beginPath(); c.ellipse(w/2, h*.68, w*.24, h*.17, 0, 0, Math.PI); c.fill(); // mangkuk
    c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(w/2, h*.68, w*.24, h*.07, 0, 0, 7); c.fill(); // isi bekal
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.beginPath(); c.moveTo(w*.12, h); c.lineTo(w*.42, 0); c.lineTo(w*.62, 0); c.lineTo(w*.32, h); c.fill(); // pantulan kaca
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i*w/8, 0); c.lineTo(i*w/8, h); c.stroke(); }
  });
  rbox(g, -.34, .74, .6, 1.52, 1.18, .07, '#20263a', .05, .3); // bingkai pintu
  panel(g, -.34, .74, .645, 1.34, 1.0, glass);
  tube(g, [.52, .28, .72], [.52, 1.2, .72], .045, STEEL); // gagang pintu vertikal
  tube(g, [.44, 1.2, .62], [.52, 1.2, .72], .04, STEEL);
  tube(g, [.44, .28, .62], [.52, .28, .72], .04, STEEL);
  // panel kontrol kanan: layar waktu, dial, tombol
  const ctrl = canvasTex(240, 520, (c, w, h) => {
    c.fillStyle = '#2b3440'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0d2b33'; c.fillRect(22, 24, w - 44, 78);
    c.fillStyle = '#37e08b'; c.font = '900 58px Arial, sans-serif'; c.textAlign = 'center';
    c.fillText('2:00', w / 2, 84);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      c.fillStyle = '#48545f'; c.beginPath();
      c.roundRect(26 + i * 64, 132 + r * 58, 52, 44, 9); c.fill(); }
    c.fillStyle = '#25c05e'; c.beginPath(); c.roundRect(26, 316, 84, 52, 10); c.fill();
    c.fillStyle = '#d90429'; c.beginPath(); c.roundRect(130, 316, 84, 52, 10); c.fill();
  });
  rbox(g, .88, .74, .6, .58, 1.18, .07, '#20263a', .05, .3);
  panel(g, .88, .74, .645, .5, 1.08, ctrl);
  const dial = cyl(g, .88, .3, .66, .17, .1, '#c7d2dc', 28); dial.rotation.x = Math.PI / 2;
  ball(g, .88, .42, .72, .035, '#d90429'); // penanda dial
  for (let i = 0; i < 4; i++) rbox(g, -.7 + i * .42, 1.5, -.2, .3, .03, .5, '#9fb2c1', .01, .4); // ventilasi atas
});
const boxProp = mkProp(g => { // kardus terbuka
  rbox(g, 0, .55, 0, 1.7, 1.1, 1.2, '#c99a63', .05, .6);
  rbox(g, 0, 1.08, 0, 1.5, .08, 1.0, '#5b3a29', .03, .6); // rongga
  const f1 = rbox(g, 0, 1.32, -.78, 1.7, .06, .62, '#dcb37e', .02, .6); f1.rotation.x = -.7;
  const f2 = rbox(g, 0, 1.26, .8, 1.7, .06, .62, '#dcb37e', .02, .6); f2.rotation.x = .85;
  for (const s of [-1, 1]) { const f = rbox(g, s * 1.02, 1.28, 0, .55, .06, 1.2, '#d3a96e', .02, .6);
    f.rotation.z = s * -.75; }
  rbox(g, 0, .55, .62, .18, 1.1, .03, '#a9713f', .01, .6); // lakban
  ball(g, -.35, 1.22, 0, .24, '#4361ee'); rbox(g, .35, 1.2, .05, .45, .35, .4, '#ffd23f', .05);
});
const walletProp = mkProp(g => { // dompet kulit + lembaran uang menyembul wajar
  // Uang kertas STILISASI generik (bukan tiruan mata uang asli): lembaran
  // lebar mendatar di belakang dompet, hanya pita atasnya yang tampak.
  const note = (bg, ink, denom) => canvasTex(512, 224, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
    c.lineWidth = 2; c.strokeRect(30, 30, w - 60, h - 60);
    c.beginPath(); c.ellipse(w / 2, h / 2, 74, 62, 0, 0, 7); c.stroke();
    c.beginPath(); c.ellipse(w / 2, h / 2, 48, 40, 0, 0, 7); c.stroke();
    c.fillStyle = ink; c.font = '900 52px Arial, sans-serif'; c.textBaseline = 'middle';
    c.textAlign = 'left'; c.fillText(denom, 44, 58); c.fillText(denom, 44, h - 54);
    c.textAlign = 'right'; c.fillText(denom, w - 44, 58); c.fillText(denom, w - 44, h - 54);
    c.globalAlpha = .35;
    for (let i = 0; i < 9; i++) { c.beginPath();
      c.moveTo(40, 40 + i * 18); c.bezierCurveTo(160, 20 + i * 18, 350, 60 + i * 18, w - 40, 40 + i * 18); c.stroke(); }
    c.globalAlpha = 1;
  });
  [['#e8a7a0', '#9c2b2e', '100', -.07, 1.22, -.14, -.045],
   ['#a9c8e8', '#274b73', '50', .05, 1.16, -.09, .03],
   ['#f0c9c2', '#9c2b2e', '100', -.02, 1.1, -.045, -.012]].forEach(([bg, ink, d, x, y, z, rz]) => {
    const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.z = rz; g.add(b);
    rbox(b, 0, 0, 0, 1.72, .74, .018, bg, .015, .6);
    panel(b, 0, 0, .012, 1.7, .72, note(bg, ink, d));
  });
  // badan dompet lebih lebar dari tinggi, lipatan + jahitan + kantong kartu
  const leather = canvasTex(640, 400, (c, w, h) => {
    c.fillStyle = '#6f4226'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7c4a28'; c.fillRect(0, 0, w, 46);
    c.strokeStyle = '#d9a05b'; c.lineWidth = 5; c.setLineDash([14, 10]);
    c.beginPath(); c.roundRect(22, 22, w - 44, h - 44, 26); c.stroke();
    c.setLineDash([]); c.strokeStyle = '#4c2a15'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w / 2, h - 8); c.stroke(); // lipatan tengah
    c.fillStyle = '#5b3319'; c.beginPath(); c.roundRect(w * .58, h * .3, w * .34, h * .52, 16); c.fill();
    c.strokeStyle = '#d9a05b'; c.lineWidth = 4; c.setLineDash([12, 9]);
    c.beginPath(); c.roundRect(w * .58 + 12, h * .3 + 12, w * .34 - 24, h * .52 - 24, 12); c.stroke();
  });
  rbox(g, 0, .5, .06, 1.9, 1.0, .26, '#5b3319', .09, .55);
  panel(g, 0, .5, .2, 1.84, .94, leather);
  // koin tergeletak rata di permukaan, bukan berdiri
  cyl(g, -.68, .03, .62, .17, .05, '#f2c531');
  cyl(g, -.34, .03, .78, .14, .05, '#c7d2dc');
  cyl(g, .72, .03, .66, .15, .05, '#e0b02a');
});
const keyProp = mkProp(g => { // kunci TERGELETAK rata di permukaan (bidang XZ)
  const k = new THREE.Group(); k.rotation.y = -.38; g.add(k);
  const bow = torus(k, -.72, .09, 0, .4, .085, GOLD); bow.rotation.x = Math.PI / 2;
  tube(k, [-.38, .09, 0], [1.02, .09, 0], .08, GOLD);
  const collar = cyl(k, -.18, .09, 0, .15, .18, '#c98f12'); collar.rotation.z = Math.PI / 2;
  rbox(k, .72, .07, .2, .15, .09, .34, GOLD, .03); // gigi kunci rata
  rbox(k, .98, .07, .16, .15, .09, .26, GOLD, .03);
  const ring2 = torus(k, -1.18, .06, -.34, .3, .032, STEEL); // gantungan, ikut rata
  ring2.rotation.x = Math.PI / 2;
});
const mugProp = mkProp(g => {
  cyl(g, 0, .55, 0, .52, 1.1, '#ff4757', 36);
  cyl(g, 0, 1.08, 0, .46, .06, '#4a2a16', 36); // kopi
  torus(g, 0, 1.12, 0, .5, .045, '#ffffff').rotation.x = Math.PI / 2;
  torus(g, .62, .58, 0, .3, .075, '#ff4757'); // gagang
  cyl(g, 0, .05, 0, .72, .07, '#ffffff', 36); // tatakan
  for (const x of [-.18, .16]) for (let i = 0; i < 3; i++)
    ball(g, x + Math.sin(i * 2) * .09, 1.38 + i * .22, 0, .09 - i * .015, '#ffffff'); // uap
});
const tumblerProp = mkProp(g => { // tumbler handle stainless, tutup + sedotan
  const body = cyl(g, 0, .82, 0, .48, 1.64, '#d7e3ea', 40);
  body.scale.z = .92;
  cyl(g, 0, .08, 0, .43, .16, '#8fa6b5', 40); // alas
  cyl(g, 0, 1.66, 0, .5, .16, '#263238', 40); // tutup
  cyl(g, 0, 1.78, 0, .42, .1, '#37474f', 40);
  tube(g, [.12, 1.78, 0], [.34, 2.28, 0], .055, '#ff4757'); // sedotan miring
  tube(g, [.34, 2.28, 0], [.52, 2.36, 0], .055, '#ff4757');
  // handle besar di sisi kanan, menyatu ke badan atas-bawah
  tube(g, [.45, 1.42, 0], [.82, 1.28, 0], .075, '#263238');
  tube(g, [.82, 1.28, 0], [.82, .62, 0], .075, '#263238');
  tube(g, [.82, .62, 0], [.45, .48, 0], .075, '#263238');
  // label kapasitas + embun supaya terbaca tumbler dingin, tanpa logo brand
  const label = canvasTex(320, 320, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#0ea5e9'; c.beginPath(); c.roundRect(38, 72, 244, 176, 34); c.fill();
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 72px Arial, sans-serif'; c.fillText('900', 160, 140);
    c.font = '900 44px Arial, sans-serif'; c.fillText('ml', 160, 205);
  });
  panel(g, 0, .88, .455, .72, .72, label);
  for (const [x,y,r] of [[-.3,1.32,.045],[-.38,.62,.055],[.3,1.18,.04],[.36,.42,.05],[-.18,.3,.04]])
    ball(g, x, y, .43, r, '#bfe9ff');
});
const bagProp = mkProp(g => { // ransel kerja
  rbox(g, 0, .85, 0, 1.35, 1.7, .72, '#253c78', .24, .5);
  rbox(g, 0, .62, .42, .95, .95, .24, '#4361ee', .14, .5);
  rbox(g, 0, 1.02, .56, .95, .09, .05, '#ffd23f', .03); // ritsleting
  for (const s of [-1, 1]) {
    rbox(g, s * .38, .95, .4, .16, 1.35, .08, '#17294f', .04, .5);
    rbox(g, s * .38, .72, .47, .22, .18, .06, '#c7d2dc', .03);
    cyl(g, s * .78, .42, .1, .17, .62, '#2a9d8f'); // botol samping
  }
  const hd = torus(g, 0, 1.78, 0, .26, .05, '#17294f'); hd.scale.y = .7;
});
const helmetProp = mkProp(g => { // helm proyek kuning: rusuk tengah, alur,
  // pet depan, band dalam gelap, tali dagu menjuntai, stiker K3
  const h = new THREE.Group(); h.rotation.y = -.42; g.add(h); // 3/4, pet terbaca
  const dome = mesh(h, new THREE.SphereGeometry(.82, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    '#ffd23f', 0, .2, 0);
  dome.scale.set(.94, .88, 1.1);
  const brim = cyl(h, 0, .19, .04, .96, .07, '#f2b705', 40); brim.scale.set(.98, 1, 1.16);
  const peak = rbox(h, 0, .17, 1.06, .92, .06, .42, '#f2b705', .03); peak.rotation.x = .1;
  const band = cyl(h, 0, .1, 0, .78, .17, '#20263a', 36); band.scale.set(.95, 1, 1.1);
  // rusuk tengah depan-belakang: kapsul memanjang menyatu dengan kubah,
  // bukan balok/stik yang menonjol lepas (defect stills ronde 2)
  const ridge = mesh(h, new THREE.SphereGeometry(1, 28, 18), '#f2b705', 0, .82, 0);
  ridge.scale.set(.17, .18, .78);
  for (const s of [-1, 1]) { // slot aksesori (alur terpisah dihapus: nongol kayak sirip)
    rbox(h, s * .8, .3, .08, .08, .16, .42, '#20263a', .03);
    // tali dagu menjuntai dari sisi ke bawah depan
    tube(h, [s * .74, .16, .18], [s * .52, .05, .62], .035, '#20263a');
    tube(h, [s * .52, .05, .62], [s * .12, .06, .86], .035, '#20263a');
  }
  rbox(h, 0, .04, .88, .26, .1, .12, '#39434d', .04); // gesper tali
  const sticker = canvasTex(200, 200, (c, w, hh) => {
    c.clearRect(0, 0, w, hh); c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(100, 100, 92, 0, 7); c.fill();
    c.fillStyle = '#1f7a4d'; c.beginPath(); c.arc(100, 100, 78, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 62px Arial, sans-serif'; c.fillText('K3', 100, 104);
  });
  const st = panel(h, 0, .58, .9, .4, .4, sticker); st.rotation.x = -.38;
});
const clockProp = mkProp(g => { // jam weker
  const tex = canvasTex(420, 420, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(210, 210, 198, 0, 7); c.fill();
    c.fillStyle = '#17202a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 62px Arial, sans-serif';
    [[12, 210, 58], [3, 362, 210], [6, 210, 364], [9, 58, 210]]
      .forEach(([n, x, y]) => c.fillText(String(n), x, y));
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
      c.save(); c.translate(210 + Math.sin(a) * 172, 210 - Math.cos(a) * 172);
      c.rotate(a); c.fillRect(-5, -14, 10, 28); c.restore(); }
    c.strokeStyle = '#17202a'; c.lineCap = 'round'; c.lineWidth = 20;
    c.beginPath(); c.moveTo(210, 210); c.lineTo(128, 150); c.stroke(); // jarum jam
    c.lineWidth = 13; c.beginPath(); c.moveTo(210, 210); c.lineTo(210, 66); c.stroke();
    c.strokeStyle = '#d90429'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(210, 210); c.lineTo(300, 290); c.stroke();
    c.fillStyle = '#d90429'; c.beginPath(); c.arc(210, 210, 18, 0, 7); c.fill();
  });
  const body = cyl(g, 0, .88, 0, .78, .3, '#ff4757', 40); body.rotation.x = Math.PI / 2;
  panel(g, 0, .88, .17, 1.42, 1.42, tex);
  for (const s of [-1, 1]) {
    const bell = mesh(g, new THREE.SphereGeometry(.3, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      STEEL, s * .58, 1.66, 0); bell.rotation.z = s * -.5;
    tube(g, [s * .3, 1.5, 0], [s * .58, 1.66, 0], .035, DARKMETAL);
    tube(g, [s * .45, .3, 0], [s * .66, 0, .08], .045, DARKMETAL); // kaki
  }
  const hd = torus(g, 0, 1.78, 0, .3, .035, DARKMETAL); hd.scale.y = .75;
});
const laptopProp = mkProp(g => { // laptop spreadsheet, insert tanpa karakter
  // Isi layar dari config CFG.laptop {title, headers[], rows[][], highlight:[r,c]};
  // default NETRAL supaya cerita non-stok tidak memunculkan "LAPORAN STOK".
  const L = CFG.laptop || {};
  const headers = (L.headers && L.headers.length ? L.headers : ['No', 'Data', 'Status']).slice(0, 5);
  const rows = (L.rows && L.rows.length ? L.rows
    : [[1, 'Berkas A', 'Selesai'], [2, 'Berkas B', 'Selesai'], [3, 'Berkas C', 'Proses']]).slice(0, 5);
  const sheet = canvasTex(640, 420, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1f7a4d'; c.fillRect(0, 0, w, 62);
    c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
    fitFont(c, String(L.title || 'DATA KERJA').toUpperCase(), w - 48, 36);
    c.fillText(String(L.title || 'DATA KERJA').toUpperCase(), 24, 33);
    const cw = w / headers.length;
    c.strokeStyle = '#c7d2dc'; c.lineWidth = 3;
    for (let i = 0; i <= headers.length; i++) { c.beginPath(); c.moveTo(i * cw, 62); c.lineTo(i * cw, h); c.stroke(); }
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(0, 62 + i * 52); c.lineTo(w, 62 + i * 52); c.stroke(); }
    c.fillStyle = '#e4f3e9'; c.fillRect(0, 62, w, 52);
    c.fillStyle = '#17202a'; c.font = '700 29px Arial, sans-serif';
    headers.forEach((s2, i) => c.fillText(String(s2).slice(0, 12), 16 + i * cw, 89));
    c.font = '700 31px Arial, sans-serif';
    const hl = Array.isArray(L.highlight) ? L.highlight : null;
    rows.forEach((r, j) => (Array.isArray(r) ? r : [r]).slice(0, headers.length).forEach((v, i) => {
      c.fillStyle = hl && hl[0] === j && hl[1] === i ? '#d90429' : '#17202a';
      c.fillText(String(v).slice(0, 14), 16 + i * cw, 141 + j * 52); }));
    if (hl) { c.strokeStyle = '#d90429'; c.lineWidth = 7;
      c.strokeRect(hl[1] * cw + 6, 62 + (hl[0] + 1) * 52 + 5, cw - 12, 42); }
  });
  const keys = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#2b3440'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) {
      c.fillStyle = '#48545f'; c.beginPath();
      c.roundRect(18 + i * 41, 16 + r * 46, 34, 38, 7); c.fill(); }
    c.fillStyle = '#48545f'; c.beginPath(); c.roundRect(150, 212, 212, 38, 7); c.fill();
    c.fillStyle = '#39434d'; c.beginPath(); c.roundRect(186, 262, 140, 48, 8); c.fill();
  });
  rbox(g, 0, .07, .12, 2.25, .13, 1.45, '#39434d', .05, .3);
  const kb = panel(g, 0, .145, .12, 2.05, 1.28, keys); kb.rotation.x = -Math.PI / 2;
  const scr = new THREE.Group(); scr.position.set(0, .12, -.56); scr.rotation.x = -.14; g.add(scr);
  rbox(scr, 0, .78, 0, 2.25, 1.55, .09, '#20263a', .06, .3);
  panel(scr, 0, .78, .055, 2.05, 1.35, sheet);
});

// cam/h = framing insert (benda mengisi frame, dasar di atas zona caption
// ~76% HH); wide = skala vs karakter ~3,7 unit di prop_wide (cincin kecil
// di meja + kilau, sepeda ~62% tinggi orang), camY = tinggi kamera insert.
// ---------- library prop cerita nyata tambahan (20 Des 2026) ----------
const wrenchProp = mkProp(g => { // kunci inggris
  const h = rbox(g, 0, .75, 0, .34, 1.5, .2, STEEL, .08); h.rotation.z = .12;
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(.42, .17, 12, 28, 4.4), STEEL);
  jaw.position.set(.1, 1.72, 0); jaw.rotation.z = 2.2; jaw.castShadow = true; g.add(jaw);
  cyl(g, -.08, .18, 0, .24, .22, DARKMETAL).rotation.x = Math.PI / 2;
});
const broomProp = mkProp(g => { // sapu lidi
  const stick = cyl(g, 0, 1.25, 0, .07, 2.0, '#c9a35c'); stick.rotation.z = .1;
  for (let i = 0; i < 9; i++) {
    const s = cyl(g, -.34 + i * .085, .28, 0, .028, .72, i % 2 ? '#a67c52' : '#c9a35c');
    s.rotation.z = (-4 + i) * .07;
  }
  rbox(g, .02, .68, 0, .5, .18, .3, '#d90429', .05);
});
const bucketProp = mkProp(g => { // ember + air
  cyl(g, 0, .55, 0, .62, 1.1, '#4361ee');
  cyl(g, 0, 1.08, 0, .56, .1, '#74ccec');
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 10, 28, Math.PI), DARKMETAL);
  handle.position.y = 1.1; g.add(handle);
});
const sackProp = mkProp(g => { // karung beras/semen
  const s = rbox(g, 0, .58, 0, 1.45, 1.16, .9, '#e0cfa8', .3); s.rotation.z = .05;
  const tie = cyl(g, 0, 1.24, 0, .34, .3, '#c9b183'); tie.scale.z = .75;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), mat('#a67c52', .5));
  knot.position.y = 1.44; knot.scale.y = .7; g.add(knot);
  rbox(g, 0, .68, .42, .85, .55, .05, '#2a9d8f', .04);
  for (let i = 0; i < 3; i++) box(g, 0, .55 + i * .16, .46, .6 - i * .12, .06, .03, '#ffffff');
});
const crateProp = mkProp(g => { // krat botol/sayur
  rbox(g, 0, .5, 0, 1.5, 1.0, 1.05, '#d90429', .06);
  for (let i = 0; i < 4; i++) box(g, -.55 + i * .37, .5, .54, .16, .8, .04, '#8f1d2c');
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    cyl(g, -.45 + i * .45, 1.22, -.25 + j * .5, .16, .5, '#25c05e');
    cyl(g, -.45 + i * .45, 1.55, -.25 + j * .5, .07, .2, '#159947');
  }
});
const gasTankProp = mkProp(g => { // tabung gas hijau
  const body = new THREE.Mesh(new THREE.SphereGeometry(.68, 28, 20), mat('#159947', .35));
  body.position.y = .78; body.scale.y = 1.08; body.castShadow = true; g.add(body);
  cyl(g, 0, 1.62, 0, .2, .3, '#0f7a38');
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.2, .055, 10, 24), mat('#d90429', .35));
  wheel.position.y = 1.86; wheel.rotation.x = Math.PI / 2; g.add(wheel);
  cyl(g, 0, .1, 0, .5, .2, '#0f7a38');
});
const riceCookerProp = mkProp(g => {
  cyl(g, 0, .55, 0, .72, 1.1, '#ffffff');
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.72, 28, 14, 0, Math.PI * 2, 0, Math.PI * .5), mat('#ff7a59', .35));
  lid.position.y = 1.08; lid.castShadow = true; g.add(lid);
  rbox(g, 0, 1.52, 0, .45, .16, .3, '#263238', .06);
  rbox(g, 0, .62, .7, .5, .34, .08, '#263238', .04);
  cyl(g, 0, .62, .76, .09, .06, '#ff4757').rotation.x = Math.PI / 2;
});
const sewingProp = mkProp(g => { // mesin jahit
  rbox(g, 0, .18, 0, 1.9, .3, .95, '#8a5a33', .05);
  rbox(g, -.72, .85, 0, .42, 1.15, .55, '#263238', .09);
  rbox(g, 0, 1.32, 0, 1.75, .42, .55, '#263238', .1);
  rbox(g, .78, .92, 0, .34, .85, .5, '#263238', .08);
  cyl(g, .78, .42, 0, .035, .5, STEEL);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.34, .08, 12, 28), STEEL);
  wheel.position.set(-1.02, 1.05, 0); wheel.rotation.y = Math.PI / 2; g.add(wheel);
  const cloth = rbox(g, .35, .38, .1, 1.1, .08, .8, '#74ccec', .03); cloth.rotation.y = .12;
  cyl(g, -.35, 1.72, 0, .09, .34, '#d90429'); // benang
});
const scaleProp = mkProp(g => { // timbangan duduk
  rbox(g, 0, .32, 0, 1.25, .64, .95, '#2a9d8f', .09);
  cyl(g, 0, 1.05, -.18, .07, .95, STEEL);
  const dial = cyl(g, 0, 1.72, -.18, .48, .16, '#ffffff'); dial.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.48, .06, 10, 32), STEEL);
  rim.position.set(0, 1.72, -.08); g.add(rim);
  const needle = box(g, .12, 1.86, -.06, .05, .42, .03, '#d90429'); needle.rotation.z = -.7;
  cyl(g, 0, .78, .18, .55, .12, STEEL);
  for (const [x, c] of [[-.25, '#ff7a1a'], [.22, '#ffb703'], [0, '#d90429']]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 12), mat(c, .4));
    m.position.set(x, 1.02, .18); g.add(m);
  }
});
const basketProp = mkProp(g => { // keranjang belanja anyaman
  cyl(g, 0, .5, 0, .72, 1.0, '#c9a35c');
  for (let i = 0; i < 4; i++) cyl(g, 0, .18 + i * .24, 0, .74, .09, '#a67c52');
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.66, .06, 10, 28, Math.PI), mat('#8a5a33', .45));
  handle.position.y = 1.0; g.add(handle);
  for (const [x, c] of [[-.3, '#25c05e'], [.28, '#ff7a1a'], [0, '#d90429']]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 12), mat(c, .45));
    m.position.set(x, 1.12, 0); g.add(m);
  }
});
const umbrellaProp = mkProp(g => {
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.25, .62, 24), mat('#4361ee', .4));
  canopy.position.y = 1.95; canopy.castShadow = true; g.add(canopy);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), mat('#ffd23f', .4));
    tip.position.set(Math.cos(a) * 1.22, 1.66, Math.sin(a) * 1.22); g.add(tip);
  }
  cyl(g, 0, 1.0, 0, .05, 1.9, DARKMETAL);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 10, 20, Math.PI), DARKMETAL);
  hook.position.set(.2, .12, 0); hook.rotation.z = Math.PI; g.add(hook);
});
const idCardProp = mkProp(g => { // kartu identitas + tali
  const strapL = cyl(g, -.32, 1.75, 0, .045, 1.15, '#d90429'); strapL.rotation.z = .28;
  const strapR = cyl(g, .32, 1.75, 0, .045, 1.15, '#d90429'); strapR.rotation.z = -.28;
  rbox(g, 0, .82, 0, 1.05, 1.45, .09, '#ffffff', .07);
  rbox(g, 0, 1.38, .06, 1.05, .34, .04, '#4361ee', .03);
  const photo = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14), mat('#f2b183', .4));
  photo.position.set(0, .92, .08); photo.scale.z = .35; g.add(photo);
  rbox(g, 0, .58, .07, .62, .34, .04, '#2a9d8f', .05);
  for (let i = 0; i < 2; i++) box(g, 0, .34 - i * .16, .07, .68 - i * .18, .07, .03, '#52616f');
});
const cashProp = mkProp(g => { // gepokan uang
  for (let i = 0; i < 5; i++) {
    const bill = rbox(g, (i - 2) * .035, .14 + i * .13, 0, 1.55, .11, .82, i % 2 ? '#7bf1a8' : '#57cc5e', .03);
    bill.rotation.y = (i - 2) * .05;
  }
  rbox(g, 0, .42, 0, .34, .72, .88, '#ffd23f', .04);
  const coin = cyl(g, .95, .1, .45, .24, .09, GOLD);
  const coin2 = cyl(g, .82, .1, -.5, .2, .09, GOLD);
});
const calculatorProp = mkProp(g => {
  const body = rbox(g, 0, .78, 0, 1.15, 1.6, .22, '#263238', .09); body.rotation.x = -.1;
  rbox(g, 0, 1.32, .13, .92, .38, .05, '#b8f1cc', .03);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
    rbox(g, -.39 + j * .26, .92 - i * .27, .13, .2, .2, .05,
      j === 3 ? '#ff7a1a' : (i === 3 && j === 2 ? '#d90429' : '#eef3f6'), .04);
});
const attendanceProp = mkProp(g => { // mesin absensi sidik jari
  rbox(g, 0, 1.0, 0, 1.05, 2.0, .42, '#263238', .12);
  rbox(g, 0, 1.55, .23, .82, .62, .05, '#74ccec', .04);
  box(g, 0, 1.62, .27, .58, .09, .03, '#ffffff');
  box(g, -.08, 1.42, .27, .42, .09, .03, '#ffffff');
  const sensor = cyl(g, 0, .82, .23, .27, .08, '#7bf1a8'); sensor.rotation.x = Math.PI / 2;
  const print = new THREE.Mesh(new THREE.TorusGeometry(.15, .035, 8, 24), mat('#159947', .35));
  print.position.set(0, .82, .29); g.add(print);
  cyl(g, -.32, .32, .23, .08, .06, '#ff4757').rotation.x = Math.PI / 2;
  cyl(g, .32, .32, .23, .08, .06, '#ffd23f').rotation.x = Math.PI / 2;
});
const toolboxProp = mkProp(g => {
  rbox(g, 0, .52, 0, 1.7, 1.0, .95, '#d90429', .09);
  rbox(g, 0, 1.12, 0, 1.78, .24, 1.0, '#b51f2d', .07);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.48, .07, 10, 24, Math.PI), DARKMETAL);
  handle.position.y = 1.24; g.add(handle);
  for (const x of [-.55, .55]) rbox(g, x, .92, .5, .3, .34, .07, '#ffd23f', .04);
  const driver = cyl(g, .95, .75, .35, .06, 1.1, STEEL); driver.rotation.z = -.5;
  cyl(g, 1.22, .28, .35, .13, .5, '#ffb703').rotation.z = -.5;
});
const ladderProp = mkProp(g => { // tangga lipat
  for (const s of [-1, 1]) {
    const rail = rbox(g, s * .48, 1.35, 0, .14, 2.9, .14, '#ffb703', .04);
    rail.rotation.x = .1;
    const back = rbox(g, s * .48, 1.35, -.72, .14, 2.9, .14, '#e85d04', .04);
    back.rotation.x = -.22;
  }
  for (let i = 0; i < 5; i++) rbox(g, 0, .42 + i * .55, .14 - i * .055, 1.05, .1, .42, '#9fb3c4', .03);
  rbox(g, 0, 2.86, -.28, 1.15, .14, .85, '#263238', .04);
});
const trolleyProp = mkProp(g => { // troli gudang + kardus
  rbox(g, 0, .42, 0, 2.0, .16, 1.15, '#4361ee', .05);
  for (const [x, z] of [[-.82, -.42], [.82, -.42], [-.82, .42], [.82, .42]]) {
    const w = cyl(g, x, .2, z, .2, .14, '#263238'); w.rotation.x = Math.PI / 2;
  }
  for (const z of [-.45, .45]) {
    const post = cyl(g, -1.05, 1.05, z, .06, 1.5, STEEL); post.rotation.z = .18;
  }
  const grip = cyl(g, -1.2, 1.82, 0, .06, 1.0, '#d90429'); grip.rotation.x = Math.PI / 2;
  rbox(g, .18, 1.0, 0, 1.45, 1.0, 1.0, '#c9a35c', .06);
  rbox(g, .18, 1.72, 0, 1.15, .45, .85, '#a67c52', .05);
});
const motorcycleProp = mkProp(g => { // motor bebek orisinal
  for (const dx of [-1.05, 1.05]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(.52, .16, 14, 32), mat('#263238', .4));
    w.position.set(dx, .55, 0); w.castShadow = true; g.add(w);
    cyl(g, dx, .55, 0, .16, .2, STEEL).rotation.x = Math.PI / 2;
  }
  const body = rbox(g, -.05, 1.12, 0, 1.95, .55, .55, '#d90429', .18); body.rotation.z = .05;
  rbox(g, -.62, 1.5, 0, 1.15, .26, .52, '#263238', .1); // jok
  const shield = rbox(g, .92, 1.42, 0, .42, .95, .58, '#d90429', .14); shield.rotation.z = -.22;
  const barH = cyl(g, .78, 2.02, 0, .055, .95, STEEL); barH.rotation.x = Math.PI / 2;
  cyl(g, 1.12, 1.55, 0, .17, .12, '#fff3d6').rotation.z = Math.PI / 2; // lampu
  rbox(g, -1.28, 1.28, 0, .55, .62, .62, '#263238', .1); // box belakang
  const exhaust = cyl(g, -.55, .42, .34, .11, 1.25, STEEL); exhaust.rotation.z = Math.PI / 2 - .08;
});
const scissorsProp = mkProp(g => { // gunting pangkas
  for (const s of [-1, 1]) {
    const blade = rbox(g, s * .22, 1.25, 0, .2, 1.35, .07, STEEL, .04);
    blade.rotation.z = s * .22;
    const grip = new THREE.Mesh(new THREE.TorusGeometry(.3, .075, 10, 24), mat('#d90429', .35));
    grip.position.set(s * .42, .32, 0); g.add(grip);
    const arm = cyl(g, s * .3, .72, 0, .06, .65, STEEL); arm.rotation.z = s * .25;
  }
  cyl(g, 0, .98, .06, .1, .1, GOLD).rotation.x = Math.PI / 2;
});
const stethoscopeProp = mkProp(g => {
  const tubeM = new THREE.Mesh(new THREE.TorusGeometry(.62, .075, 12, 36, Math.PI * 1.25), mat('#263238', .35));
  tubeM.position.y = 1.45; tubeM.rotation.z = Math.PI * .87; g.add(tubeM);
  for (const s of [-1, 1]) {
    cyl(g, s * .62, 2.02, 0, .06, .42, STEEL).rotation.z = s * .25;
    const bud = new THREE.Mesh(new THREE.SphereGeometry(.13, 14, 10), mat('#eef3f6', .4));
    bud.position.set(s * .72, 2.26, 0); g.add(bud);
  }
  const drop = cyl(g, .45, .72, 0, .06, .85, '#263238'); drop.rotation.z = .3;
  const chest = cyl(g, .62, .3, 0, .34, .16, STEEL); chest.rotation.x = Math.PI / 2;
  cyl(g, .62, .3, .1, .24, .05, '#74ccec').rotation.x = Math.PI / 2;
});
const bookProp = mkProp(g => { // buku catatan tebal
  const cover = rbox(g, 0, .82, 0, 1.2, 1.6, .34, '#4361ee', .06); cover.rotation.z = .04;
  rbox(g, .07, .82, .05, 1.08, 1.46, .3, '#ffffff', .04);
  rbox(g, -.48, .82, .22, .2, 1.6, .06, '#2b3a8f', .03);
  for (let i = 0; i < 4; i++) box(g, .12, 1.25 - i * .28, .22, .72 - (i % 2) * .2, .07, .03, '#52616f');
  const ribbon = rbox(g, .34, .18, .2, .12, .55, .03, '#d90429', .02); ribbon.rotation.z = .12;
});
const lunchboxProp = mkProp(g => { // rantang / kotak bekal susun
  for (let i = 0; i < 3; i++) {
    cyl(g, 0, .32 + i * .58, 0, .68, .54, ['#ff7a59', '#ffd23f', '#2a9d8f'][i]);
    cyl(g, 0, .6 + i * .58, 0, .71, .09, '#eef3f6');
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.55, .055, 10, 28, Math.PI), STEEL);
  handle.position.y = 1.95; g.add(handle);
});
const gallonProp = mkProp(g => { // galon air
  cyl(g, 0, .85, 0, .62, 1.7, '#74ccec');
  for (const y of [.45, .95, 1.45]) cyl(g, 0, y, 0, .65, .13, '#4aa8d8');
  const neck = cyl(g, 0, 1.88, 0, .3, .42, '#74ccec');
  cyl(g, 0, 2.14, 0, .22, .14, '#4361ee');
});
const fanProp = mkProp(g => { // kipas angin berdiri
  cyl(g, 0, .12, 0, .55, .2, '#4361ee');
  cyl(g, 0, .95, 0, .09, 1.6, '#9fb3c4');
  const cage = new THREE.Mesh(new THREE.TorusGeometry(.78, .06, 10, 40), mat('#7d93a8', .35));
  cage.position.set(0, 2.05, .12); g.add(cage);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 10), mat('#bfe9ff', .3));
    const a = i / 3 * Math.PI * 2;
    blade.position.set(Math.cos(a) * .36, 2.05 + Math.sin(a) * .36, .1);
    blade.scale.set(1, .55, .18); blade.rotation.z = a + .7; g.add(blade);
  }
  cyl(g, 0, 2.05, .16, .18, .14, '#4361ee').rotation.x = Math.PI / 2;
});
const chairProp = mkProp(g => { // kursi plastik
  rbox(g, 0, .92, 0, 1.15, .16, 1.05, '#4361ee', .06);
  const back = rbox(g, 0, 1.72, -.48, 1.15, 1.35, .16, '#4361ee', .07); back.rotation.x = -.08;
  for (let i = 0; i < 3; i++) box(g, 0, 1.42 + i * .36, -.38 - i * .03, .9, .13, .05, '#2b3a8f');
  for (const [x, z] of [[-.48, -.42], [.48, -.42], [-.48, .42], [.48, .42]])
    cyl(g, x, .45, z, .09, .92, '#2b3a8f');
});
const coneProp = mkProp(g => { // traffic cone
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.55, 28), mat('#ff7a1a', .4));
  cone.position.y = .85; cone.castShadow = true; g.add(cone);
  cyl(g, 0, .88, 0, .36, .3, '#ffffff');
  rbox(g, 0, .08, 0, 1.15, .16, 1.15, '#e85d04', .04);
});
const padlockProp = mkProp(g => { // gembok besar
  rbox(g, 0, .72, 0, 1.25, 1.35, .5, '#f2c531', .16);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(.44, .13, 12, 28, Math.PI), STEEL);
  shackle.position.y = 1.4; g.add(shackle);
  cyl(g, 0, .86, .27, .17, .08, '#263238').rotation.x = Math.PI / 2;
  rbox(g, 0, .58, .27, .14, .38, .06, '#263238', .05);
  for (const x of [-.42, .42]) cyl(g, x, .28, .26, .07, .06, '#b8860b').rotation.x = Math.PI / 2;
});
const photoFrameProp = mkProp(g => { // bingkai foto keluarga (siluet orisinal)
  rbox(g, 0, 1.0, 0, 1.55, 1.95, .16, '#8a5a33', .05);
  rbox(g, 0, 1.0, .1, 1.32, 1.72, .06, '#bfe9ff', .03);
  const sunM = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), mat('#ffd23f', .4));
  sunM.position.set(-.42, 1.58, .16); sunM.scale.z = .3; g.add(sunM);
  for (const [x, c, s] of [[-.32, '#4361ee', 1], [.3, '#d90429', .92], [0, '#ffd23f', .62]]) {
    const head = new THREE.Mesh(new THREE.SphereGeometry(.21 * s, 16, 10), mat('#f2b183', .4));
    head.position.set(x, .95 * s + .18, .17); head.scale.z = .35; g.add(head);
    rbox(g, x, .52 * s + .12, .16, .44 * s, .62 * s, .05, c, .08);
  }
  const stand = rbox(g, 0, .28, -.42, .16, .85, .08, '#6b4423', .03); stand.rotation.x = .5;
});
const mirrorProp = mkProp(g => { // cermin berdiri
  rbox(g, 0, 1.45, 0, 1.25, 2.7, .16, '#8a5a33', .07);
  rbox(g, 0, 1.45, .1, 1.05, 2.5, .06, '#cfeef7', .05, .1);
  const shine = box(g, -.22, 1.8, .15, .2, 1.7, .03, '#ffffff'); shine.rotation.z = .32;
  for (const x of [-.5, .5]) cyl(g, x, .12, .18, .08, .5, '#6b4423').rotation.x = .5;
});
const washingProp = mkProp(g => { // mesin cuci bukaan depan
  rbox(g, 0, 1.15, 0, 1.85, 2.3, 1.25, '#ffffff', .12);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .15, 14, 36), mat('#4361ee', .3));
  ring.position.set(0, 1.05, .66); g.add(ring);
  cyl(g, 0, 1.05, .64, .6, .08, '#274156').rotation.x = Math.PI / 2;
  const cloth = new THREE.Mesh(new THREE.SphereGeometry(.4, 18, 12), mat('#ff7a59', .5));
  cloth.position.set(-.12, .88, .68); cloth.scale.z = .3; g.add(cloth);
  cyl(g, -.62, 2.02, .66, .13, .1, '#263238').rotation.x = Math.PI / 2;
  rbox(g, .35, 2.02, .65, .75, .26, .06, '#7bf1a8', .03);
});
const fishProp = mkProp(g => { // ikan segar di atas es
  rbox(g, 0, .22, 0, 2.1, .42, 1.15, '#bfe9ff', .08);
  for (let i = 0; i < 7; i++) {
    const ice = rbox(g, -.85 + i * .28, .48, (i % 2 ? .3 : -.3), .24, .16, .24, '#ffffff', .05);
    ice.rotation.y = i * .5;
  }
  const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 16), mat('#7fb3d5', .3));
  body.position.set(-.15, .78, 0); body.scale.set(1.65, .62, .5); body.castShadow = true; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.42, .7, 4), mat('#4361ee', .35));
  tail.position.set(-1.28, .82, 0); tail.rotation.z = Math.PI / 2; tail.scale.z = .35; g.add(tail);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), mat('#17202a', .3));
  eye.position.set(.62, .92, .3); g.add(eye);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(.26, .5, 4), mat('#4361ee', .35));
  fin.position.set(-.1, 1.22, 0); fin.scale.z = .3; g.add(fin);
});
const vegetableProp = mkProp(g => { // sayur segar: wortel + kubis + cabai
  rbox(g, 0, .3, 0, 1.9, .55, 1.1, '#a67c52', .06);
  for (let i = 0; i < 3; i++) {
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(.17, .95, 14), mat('#ff7a1a', .4));
    carrot.position.set(-.62 + i * .34, .95, -.22); carrot.rotation.z = Math.PI + (i - 1) * .18; g.add(carrot);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), mat('#25c05e', .45));
    leaf.position.set(-.62 + i * .34, 1.48, -.22); leaf.scale.y = 1.4; g.add(leaf);
  }
  const cabbage = new THREE.Mesh(new THREE.SphereGeometry(.48, 22, 16), mat('#7bf1a8', .45));
  cabbage.position.set(.52, .92, .18); cabbage.castShadow = true; g.add(cabbage);
  for (let i = 0; i < 3; i++) {
    const chili = new THREE.Mesh(new THREE.ConeGeometry(.11, .62, 12), mat('#d90429', .35));
    chili.position.set(.18 + i * .3, .72, .48); chili.rotation.z = 1.9 + i * .25; g.add(chili);
  }
});
const trophyProp = mkProp(g => { // piala karyawan terbaik
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.62, .34, .95, 28), GOLD);
  cup.position.y = 1.62; cup.castShadow = true; g.add(cup);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(.34, .08, 10, 24, Math.PI), GOLD);
    ear.position.set(s * .62, 1.72, 0); ear.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(ear);
  }
  cyl(g, 0, 1.02, 0, .14, .35, GOLD);
  rbox(g, 0, .72, 0, .85, .3, .85, '#263238', .05);
  rbox(g, 0, .36, 0, 1.05, .45, 1.0, '#8a5a33', .05);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.24), GOLD);
  star.position.set(0, 1.68, .52); star.scale.z = .4; g.add(star);
});

const STORY_PROPS = {
  ring:     { g: ringProp,     cam: 4.1, h: 1.5, wide: .44 },
  drawer:   { g: drawerProp,   cam: 7.0, h: 2.5, large: true, wide: 1.0 },
  envelope: { g: envelopeProp, cam: 4.9, h: 1.35, wide: .72 },
  bicycle:  { g: bicycleProp,  cam: 7.0, h: 2.0, large: true, wide: 1.16 },
  machine:  { g: machineProp,  cam: 5.7, h: 3.1, large: true, wide: 1.05 },
  microwave:{ g: microwaveProp,cam: 5.3, h: 1.55, wide: .82 },
  box:      { g: boxProp,      cam: 5.8, h: 1.6, wide: .9 },
  wallet:   { g: walletProp,   cam: 4.7, h: 1.65, wide: .68 },
  key:      { g: keyProp,      cam: 4.4, h: .35, wide: .5, camY: 2.3, flat: true },
  mug:      { g: mugProp,      cam: 4.1, h: 1.9, wide: .6 },
  tumbler:  { g: tumblerProp,  cam: 4.6, h: 2.35, wide: .62 },
  bag:      { g: bagProp,      cam: 4.9, h: 2.0, wide: .95 },
  helmet:   { g: helmetProp,   cam: 4.7, h: 1.1, wide: .78, camY: 1.35 },
  clock:    { g: clockProp,    cam: 4.9, h: 2.1, wide: .7 },
  laptop:   { g: laptopProp,   cam: 5.2, h: 1.8, wide: .85 },
  phone:    { g: phone,        cam: 4.8, h: 1.9, scale: 1.85, center: .52, wide: .45 },
  wrench:   { g: wrenchProp,   cam: 4.6, h: 2.1, wide: .62 },
  broom:    { g: broomProp,    cam: 5.2, h: 2.3, wide: .8 },
  bucket:   { g: bucketProp,   cam: 4.7, h: 1.7, wide: .8 },
  sack:     { g: sackProp,     cam: 5.0, h: 1.6, wide: .95 },
  crate:    { g: crateProp,    cam: 5.2, h: 1.8, wide: .95 },
  gas_tank: { g: gasTankProp,  cam: 4.9, h: 2.05, wide: .85 },
  rice_cooker:{ g: riceCookerProp, cam: 4.9, h: 1.75, wide: .85 },
  sewing:   { g: sewingProp,   cam: 5.4, h: 1.95, wide: .95 },
  scale:    { g: scaleProp,    cam: 5.2, h: 2.25, wide: .9 },
  basket:   { g: basketProp,   cam: 5.0, h: 1.9, wide: .9 },
  umbrella: { g: umbrellaProp, cam: 5.4, h: 2.6, wide: .85 },
  id_card:  { g: idCardProp,   cam: 4.8, h: 2.35, wide: .6 },
  cash:     { g: cashProp,     cam: 4.7, h: 1.0, wide: .8 },
  calculator:{ g: calculatorProp, cam: 4.6, h: 1.7, wide: .65 },
  attendance:{ g: attendanceProp, cam: 5.0, h: 2.1, wide: .8 },
  toolbox:  { g: toolboxProp,  cam: 5.2, h: 1.7, wide: .95 },
  ladder:   { g: ladderProp,   cam: 6.2, h: 3.0, large: true, wide: 1.0 },
  trolley:  { g: trolleyProp,  cam: 6.0, h: 2.1, large: true, wide: 1.0 },
  motorcycle:{ g: motorcycleProp, cam: 7.2, h: 2.3, large: true, wide: 1.12 },
  scissors: { g: scissorsProp, cam: 4.5, h: 1.95, wide: .6 },
  stethoscope:{ g: stethoscopeProp, cam: 4.9, h: 2.45, wide: .62 },
  book:     { g: bookProp,     cam: 4.8, h: 1.7, wide: .7 },
  lunchbox: { g: lunchboxProp, cam: 4.9, h: 2.3, wide: .75 },
  gallon:   { g: gallonProp,   cam: 5.2, h: 2.3, wide: .9 },
  fan:      { g: fanProp,      cam: 5.8, h: 2.9, large: true, wide: .95 },
  chair:    { g: chairProp,    cam: 5.6, h: 2.5, large: true, wide: .95 },
  cone:     { g: coneProp,     cam: 5.2, h: 1.7, large: true, wide: .9 },
  padlock:  { g: padlockProp,  cam: 4.6, h: 1.95, wide: .7 },
  photo_frame:{ g: photoFrameProp, cam: 5.2, h: 2.1, wide: .85 },
  mirror:   { g: mirrorProp,   cam: 6.0, h: 2.9, large: true, wide: .95 },
  washing_machine:{ g: washingProp, cam: 5.8, h: 2.5, large: true, wide: 1.0 },
  fish:     { g: fishProp,     cam: 5.2, h: 1.5, wide: .95 },
  vegetables:{ g: vegetableProp, cam: 5.2, h: 1.7, wide: .95 },
  trophy:   { g: trophyProp,   cam: 4.9, h: 2.2, wide: .72 },
  document: { g: doc,          cam: 5.2, h: 1.8, scale: 1.75, center: .51, wide: .55 },
};
function showStoryProp(name, x, surfaceY, z, mul = 1, ry = 0, tilt = 0) {
  const m = STORY_PROPS[name]; if (!m) return null;
  const s = (m.scale || 1) * mul;
  m.g.visible = true; m.g.scale.setScalar(s);
  // tilt (rad, rotasi z): prop miring seperti cone penanda EP124; angkat
  // sedikit supaya tepi alas tetap menyentuh lantai, tidak tembus.
  m.g.position.set(x, surfaceY + (m.center || 0) * s + Math.abs(Math.sin(tilt)) * .42 * s, z);
  m.g.rotation.set(0, ry, tilt);
  return m;
}
// Sudut miring prop per shot: prop_tilt tetap, atau animasi
// prop_tilt_from -> prop_tilt_to (derajat) selama shot berjalan.
function tiltOf(s, lt) {
  const d = Math.PI / 180;
  if (s.prop_tilt_from != null && s.prop_tilt_to != null)
    return lerp(s.prop_tilt_from, s.prop_tilt_to, smooth(clamp(lt / 2.2))) * d;
  return (s.prop_tilt || 0) * d;
}
// Meja TIDAK otomatis memunculkan dokumen generik (gate EP86): hanya prop
// yang disebut shot, atau dokumen bila story_prop memang document.
function showTableProp(s, x, z) {
  const name = s.prop || (CFG.story_prop === 'document' ? 'document' : null);
  if (!name || !STORY_PROPS[name] || STORY_PROPS[name].large) return;
  if (name === 'document') { // surat rebah rata (gate EP81)
    doc.visible = true; doc.position.set(x, 1.16, z);
    doc.rotation.set(-Math.PI / 2 + .06, 0, -.04); doc.scale.setScalar(.9); return;
  }
  showStoryProp(name, x, 1.11, z, .62, -.12);
}

const PROPS = [doc, phone, table, qMark, insertBackdrop, insertSurface,
  ...Object.values(STORY_PROPS).map(m => m.g)];

// ---------- acting: idle hidup + gesture (semua yang tampak) ----------
function reset(c) {
  c.root.visible = true; c.root.rotation.set(0, 0, 0);
  c.body.position.set(0, 0, 0); c.body.rotation.set(0, 0, 0);
  c.headG.rotation.set(0, 0, 0);
  c.arms.forEach(a => a.rotation.set(0, 0, 0));
  c.legs.forEach(a => a.rotation.set(0, 0, 0));
}
function idle(c, t, ph = 0) {
  const br = Math.sin(t * 2.4 + ph); // napas
  c.body.position.set(Math.sin(t * 1.15 + ph) * .035, 0, 0); // pindah berat badan, sol tetap di lantai
  c.body.rotation.z = Math.sin(t * 1.15 + ph) * .038;
  c.body.rotation.y = Math.sin(t * .8 + ph) * .07;
  if (c.torso) c.torso.scale.set(1.02 + br * .018, 1.02 + br * .026, .72 + br * .02);
  if (c.headBall) c.headBall.scale.set(.98 - br * .008, 1.03 + br * .014, .94);
  if (c.drape) c.drape.rotation.z = Math.sin(t * 1.9 + ph) * .025;
  c.headG.position.y = 2.56 + br * .022;
  c.headG.rotation.y = Math.sin(t * .95 + ph * 2) * .2; // menoleh-noleh
  c.headG.rotation.x = Math.sin(t * 1.7 + ph) * .06;
  c.headG.rotation.z = Math.sin(t * 1.35 + ph) * .07;
  c.arms[0].rotation.x = Math.sin(t * 2.4 + ph) * .2 - .1;
  c.arms[1].rotation.x = -Math.sin(t * 2.4 + ph) * .2 - .1;
  c.arms[0].rotation.z = -.16 - Math.sin(t * 1.15 + ph) * .07;
  c.arms[1].rotation.z = .16 + Math.sin(t * 1.15 + ph) * .07;
  c.legs[0].rotation.z = Math.sin(t * 1.15 + ph) * .035;
  c.legs[1].rotation.z = Math.sin(t * 1.15 + ph) * .035;
}
function talk(c, t, ph = 0, side = 1) { // gesture bicara hidup dua tangan
  idle(c, t, ph);
  const b = beat(t, ph), b2 = beat(t, ph + 2.4);
  c.arms[side].rotation.x = -.85 - b * .75;
  c.arms[side].rotation.z = (side ? 1 : -1) * (.22 + b * .3);
  c.arms[1 - side].rotation.x = -.4 - b2 * .65;
  c.arms[1 - side].rotation.z = (side ? -1 : 1) * (.2 + b2 * .24);
  c.headG.rotation.x += Math.sin(t * 4.6 + ph) * .085;
  c.headG.rotation.z += Math.sin(t * 2.3 + ph) * .06;
  c.body.rotation.x = .05 + b * .045;
}
function listen(c, t, ph = 0) { // pendengar bereaksi: angguk, miring, tangan ikut
  idle(c, t, ph);
  c.headG.rotation.x += beat(t, ph + 1.2) * .14;
  c.headG.rotation.z += Math.sin(t * 1.8 + ph) * .05;
  c.arms[0].rotation.x -= beat(t, ph + 3) * .5;
  c.arms[1].rotation.x -= beat(t, ph + 4.4) * .38;
  c.body.rotation.x = .035 + beat(t, ph + 1.2) * .03;
}
function point(c, t, ph, side, inward = true) {
  idle(c, t, ph);
  c.arms[side].rotation.x = -1.35 - beat(t, ph) * .18;
  c.arms[side].rotation.z = (side ? 1 : -1) * (inward ? -.3 : .3);
  c.body.rotation.x = .06;
}
function armsUp(c, t, ph = 0, amt = 1) {
  idle(c, t, ph);
  c.arms[0].rotation.set(-2.2 * amt - Math.sin(t * 7 + ph) * .12, 0, -.55 * amt);
  c.arms[1].rotation.set(-2.2 * amt + Math.sin(t * 7 + ph) * .12, 0, .55 * amt);
}
function recoil(c, t, ph, k) {
  idle(c, t, ph);
  const a = smooth(clamp(k * 3));
  c.body.rotation.x = -.1 * a; c.body.rotation.z += .05 * a;
  c.arms[0].rotation.set(-.6 * a, 0, -.22 * a);
  c.arms[1].rotation.set(-.55 * a - beat(t, ph) * .12, 0, .22 * a);
  c.headG.rotation.x = -.12 * a;
}
function walkPose(c, t, ph, amt) {
  idle(c, t, ph);
  const st = Math.sin(t * 8.6 + ph);
  c.legs[0].rotation.x = st * .78 * amt;
  c.legs[1].rotation.x = -st * .78 * amt;
  c.arms[0].rotation.x = -st * .68 * amt - .08;
  c.arms[1].rotation.x = st * .68 * amt - .08;
  c.body.position.y = Math.abs(Math.cos(t * 8.6 + ph)) * .055 * amt;
  c.body.rotation.x = .1 * amt; c.body.rotation.z = st * .055 * amt;
  c.headG.rotation.y = st * .08; c.headG.position.y = 2.56 + Math.abs(st) * .035 * amt;
}
function holdSide(c, t, ph, side) { // pegang prop di samping badan, wajah bebas
  idle(c, t, ph);
  c.arms[side].rotation.x = -1.05 + Math.sin(t * 3 + ph) * .06;
  c.arms[side].rotation.z = (side ? 1 : -1) * .3;
  c.arms[1 - side].rotation.x = -.3 - beat(t, ph) * .45;
}
function wave(c, t, ph) {
  idle(c, t, ph);
  c.arms[1].rotation.set(-2.6, 0, .5 + Math.sin(t * 8 + ph) * .35);
  c.arms[0].rotation.x = -.4 - beat(t, ph) * .3;
  c.body.position.y += Math.abs(Math.sin(t * 4 + ph)) * .05;
}
function place(c, x, z, ry = 0) { c.root.position.set(x, 0, z); c.root.rotation.y = ry; }
function only(list) { cast.forEach(c => c.root.visible = list.includes(c)); }
function showDoc(x, y, z, s = 1, t = 0, ry = .08) {
  doc.visible = true; doc.position.set(x, y + Math.sin(t * 3) * .025, z);
  doc.rotation.set(-.05 + Math.sin(t * 3) * .02, ry, Math.sin(t * 4.2) * .035);
  doc.scale.setScalar(s);
}
function burst(cx, cy, cz, amt) {
  sparks.forEach((m, i) => {
    const a = i / sparks.length * Math.PI * 2 + .3, r = .88 + amt * .3;
    m.visible = amt > .05;
    m.position.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .85, cz);
    m.rotation.z = a - Math.PI / 2; m.scale.setScalar(.7 + amt * .7);
  });
}
const ROW = { 2: [-1.3, 1.3], 3: [-2.0, 0, 2.0], 4: [-2.7, -.9, .9, 2.7] };
const GROUP_Z = { 2: 9.8, 3: 11.8, 4: 14.4 };

// Gesture per beat dari config shot.gesture (diterapkan ke karakter fokus
// sesudah shot dasar; gesture = isi kalimat, bukan gerakan generik).
function applyGesture(c, name, t, ph = 0) {
  const b = beat(t, ph), b2 = beat(t, ph + 2.2);
  switch (name) {
    case 'bow': // membungkuk hormat/minta maaf
      c.body.rotation.x = .38 + Math.sin(t * 2.2 + ph) * .05;
      c.headG.rotation.x = .3; c.arms[0].rotation.x = -.25; c.arms[1].rotation.x = -.25;
      break;
    case 'wipe_sweat': // usap keringat / lega capek
      c.arms[1].rotation.set(-2.35 + Math.sin(t * 5 + ph) * .22, 0, .75);
      c.arms[0].rotation.x = -.35; c.headG.rotation.z = .12; c.body.rotation.x = .08;
      break;
    case 'carry': // mengangkat/membawa beban di depan
      c.arms[0].rotation.set(-1.25 - b * .08, 0, -.32);
      c.arms[1].rotation.set(-1.25 - b2 * .08, 0, .32);
      c.body.rotation.x = .13; c.legs[0].rotation.x = Math.sin(t * 7 + ph) * .22;
      c.legs[1].rotation.x = -Math.sin(t * 7 + ph) * .22;
      break;
    case 'push': // mendorong troli/benda berat
      c.arms[0].rotation.set(-1.45, 0, -.28); c.arms[1].rotation.set(-1.45, 0, .28);
      c.body.rotation.x = .3 + Math.sin(t * 6 + ph) * .04;
      c.legs[0].rotation.x = .45; c.legs[1].rotation.x = -.4;
      break;
    case 'sweep': // menyapu
      c.arms[0].rotation.set(-.95 + Math.sin(t * 4.4 + ph) * .35, 0, -.4);
      c.arms[1].rotation.set(-1.15 + Math.sin(t * 4.4 + ph) * .35, 0, .25);
      c.body.rotation.x = .2; c.body.rotation.y = Math.sin(t * 4.4 + ph) * .16;
      c.headG.rotation.x = .3;
      break;
    case 'type': // mengetik / kerja di meja
      c.arms[0].rotation.set(-1.05 - beat(t * 2.2, ph) * .22, 0, -.3);
      c.arms[1].rotation.set(-1.05 - beat(t * 2.2, ph + 1.6) * .22, 0, .3);
      c.headG.rotation.x = .26; c.body.rotation.x = .1;
      break;
    case 'count_money': // menghitung uang/kertas di tangan
      c.arms[0].rotation.set(-1.15, 0, -.42);
      c.arms[1].rotation.set(-1.3 - b * .3, 0, .18);
      c.headG.rotation.x = .34; c.headG.rotation.y = Math.sin(t * 4.6 + ph) * .1;
      break;
    case 'salute': // hormat satpam/apel
      c.arms[1].rotation.set(-2.5, 0, .95); c.arms[0].rotation.x = -.08;
      c.body.rotation.x = -.04; c.headG.rotation.x = -.08;
      break;
    case 'shrug': // angkat bahu bingung
      c.arms[0].rotation.set(-.65 - b * .15, 0, -.55);
      c.arms[1].rotation.set(-.65 - b * .15, 0, .55);
      c.headG.rotation.z = .16; c.body.position.y += b * .05;
      break;
    case 'clap': // tepuk tangan apresiasi
      c.arms[0].rotation.set(-1.35, 0, -.18 - Math.abs(Math.sin(t * 7 + ph)) * .3);
      c.arms[1].rotation.set(-1.35, 0, .18 + Math.abs(Math.sin(t * 7 + ph)) * .3);
      c.body.position.y += Math.abs(Math.sin(t * 7 + ph)) * .05;
      break;
    case 'phone_call': // telepon di telinga (tanpa prop ke wajah)
      c.arms[1].rotation.set(-2.15, 0, 1.05); c.arms[0].rotation.x = -.4 - b * .3;
      c.headG.rotation.z = .14; c.headG.rotation.x += Math.sin(t * 4.6 + ph) * .04;
      break;
    case 'cover_mouth': // kaget tutup mulut (tangan di bawah dagu, wajah bebas)
      c.arms[1].rotation.set(-1.3, 0, .16); c.arms[0].rotation.set(-1.05, 0, -.16); // EP124: lama lengan melebar horizontal
      c.body.rotation.x = -.07; c.headG.rotation.x = -.1;
      break;
    case 'scratch_head': // garuk kepala mikir
      c.arms[1].rotation.set(-2.6 + Math.sin(t * 6 + ph) * .14, 0, .8);
      c.arms[0].rotation.x = -.3; c.headG.rotation.z = -.14;
      break;
    case 'hands_hips': // tangan di pinggang tegas
      c.arms[0].rotation.set(-.35, 0, -1.05); c.arms[1].rotation.set(-.35, 0, 1.05);
      c.body.rotation.x = -.05; c.headG.rotation.x = -.06;
      break;
    case 'pray_thanks': // tangan menyatu syukur (di dada)
      c.arms[0].rotation.set(-1.25, 0, -.14); c.arms[1].rotation.set(-1.25, 0, .14);
      c.headG.rotation.x = .2; c.body.rotation.x = .07;
      break;
    case 'thumbs_up':
      c.arms[1].rotation.set(-1.75 - b * .14, 0, .42); c.arms[0].rotation.x = -.3;
      c.body.position.y += b * .04;
      break;
    case 'wave': wave(c, t, ph); break;
    case 'point': point(c, t, ph, 1); break;
    case 'arms_up': armsUp(c, t, ph, 1); break;
    case 'hold': holdSide(c, t, ph, 1); break;
    case 'insert_coin': // ambil koin lalu masukkan ke mesin/toples
      c.arms[1].rotation.set(-1.5 - Math.sin(t * 2.6 + ph) * .38, 0, .28);
      c.arms[0].rotation.set(-.95 - b2 * .25, 0, -.3);
      c.headG.rotation.x = .3; c.body.rotation.x = .12 + Math.sin(t * 2.6 + ph) * .04;
      break;
    case 'fold': // melipat pakaian di meja
      c.arms[0].rotation.set(-1.15 + Math.sin(t * 3.4 + ph) * .34, 0, -.34);
      c.arms[1].rotation.set(-1.15 - Math.sin(t * 3.4 + ph) * .34, 0, .34);
      c.headG.rotation.x = .34; c.body.rotation.x = .14;
      c.body.rotation.y = Math.sin(t * 3.4 + ph) * .09;
      break;
    case 'sweep_floor':
      c.arms[0].rotation.set(-.9 + Math.sin(t * 4.2 + ph) * .4, 0, -.42);
      c.arms[1].rotation.set(-1.2 + Math.sin(t * 4.2 + ph) * .4, 0, .22);
      c.body.rotation.x = .22; c.body.rotation.y = Math.sin(t * 4.2 + ph) * .2;
      c.headG.rotation.x = .32;
      break;
    case 'open_hands': // tangan terbuka lega/menjelaskan
      c.arms[0].rotation.set(-.95 - b * .22, 0, -.72);
      c.arms[1].rotation.set(-.95 - b2 * .22, 0, .72);
      c.headG.rotation.x = -.05; c.body.rotation.x = -.03;
      break;
  }
}
const GESTURES = ['bow', 'wipe_sweat', 'carry', 'push', 'sweep', 'type',
  'count_money', 'salute', 'shrug', 'clap', 'phone_call', 'cover_mouth',
  'scratch_head', 'hands_hips', 'pray_thanks', 'thumbs_up', 'wave', 'point',
  'arms_up', 'hold', 'insert_coin', 'fold', 'sweep_floor', 'open_hands'];

// Kamera per shot: [pos awal, look awal, pos akhir, look akhir]; creep ease.
function cam(k, p0, l0, p1, l1, shake = 0, t = 0) {
  const e = ease(k);
  camera.position.set(lerp(p0[0], p1[0], e) + Math.sin(t * 55) * shake,
    lerp(p0[1], p1[1], e) + Math.cos(t * 47) * shake, lerp(p0[2], p1[2], e));
  camera.lookAt(lerp(l0[0], l1[0], e), lerp(l0[1], l1[1], e), lerp(l0[2], l1[2], e));
}

// Zoom punch beneran (kartu shotcraft camera/crash-zoom-punch, wiring
// 23 Des 2026 atas perintah Avenir): field per shot
//   "zoom_punch": true
//   "zoom_punch": {"at": 0.8, "zoom": 2.2, "mode": "rebound"|"impact"}
// at = detik sejak shot mulai saat punch mulai; zoom target 1.4-2.8.
// Gerakan: antisipasi mundur 3% (6-8f) -> punch 6f ease-in cubic ke target
// (rebound: overshoot +4% lalu settle 5f; impact: berhenti keras + shake meluruh,
// tanpa rebound) -> hold di target sisa shot. Diterapkan sebagai FOV
// kamera (zoom optik), bukan ganti jenis shot/label. Maks 2x/episode
// (validator check_blocky.py). Tanpa field ini FOV tetap 50 seperti lama.
const BASE_FOV = 50;
function zoomPunchSpec(s) {
  const z = s && s.zoom_punch;
  if (!z) return null;
  const o = z === true ? {} : z;
  return { at: o.at ?? .8, zoom: o.zoom ?? 1.9, mode: o.mode || 'rebound' };
}
function zoomPunchAt(s, lt) { // faktor zoom pada lt detik sejak shot mulai
  const sp = zoomPunchSpec(s);
  if (!sp) return 1;
  const { at, zoom, mode } = sp, PUNCH = .25; // 6 frame @24fps
  if (lt < at - .29) return 1;
  if (lt < at) return lerp(1, .97, smooth((lt - (at - .29)) / .29)); // antisipasi
  if (lt < at + PUNCH) { // punch ease-in cubic
    const u = (lt - at) / PUNCH, e = u * u * u;
    const peak = mode === 'rebound' ? zoom * 1.04 : zoom;
    return lerp(.97, peak, e);
  }
  if (mode === 'rebound' && lt < at + PUNCH + .21) // settle 5f
    return lerp(zoom * 1.04, zoom, smooth((lt - at - PUNCH) / .21));
  return zoom; // hold close-up sisa shot
}
window.__zoomPunchAt = zoomPunchAt; // buat QA numerik
function applyZoomPunch(s, lt, t) {
  const sp = zoomPunchSpec(s);
  const zoom = sp ? zoomPunchAt(s, lt) : 1;
  camera.fov = 2 * Math.atan(Math.tan(BASE_FOV * Math.PI / 360) / zoom) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  if (sp && sp.mode === 'impact') { // impact: shake meluruh ~6f sesudah mendarat
    const dt = lt - (sp.at + .25);
    if (dt >= 0 && dt < .3) {
      const amp = .05 * Math.exp(-dt / .075);
      camera.position.x += Math.sin(t * 90) * amp;
      camera.position.y += Math.cos(t * 83) * amp;
    }
  }
}

// ---------- shot library (fokus/other dari config, default 0/1) ----------
const SHOTS = {
  hook_doc(t, k, lt, s, A, B) { // OVER-SHOULDER pembaca (gate EP81): A membelakangi
    // kamera di sisi kamera meja, sisi baca surat menghadap A+kamera, B di seberang.
    // Tidak ada tangan menyentuh surat, tidak ada wajah di belakang prop.
    only([A, B]); place(A, -1.3, 2.3, Math.PI - .3); place(B, 1.35, -.55, -.18);
    listen(A, t, 0); A.headG.rotation.x = .22; // menunduk membaca surat
    A.arms[0].rotation.x = -.15; A.arms[1].rotation.x = -.15;
    point(B, t, 2, 0); B.headG.rotation.y = -.25;
    table.visible = true; table.position.set(.1, 0, .85); table.rotation.y = 0; table.scale.setScalar(1.5);
    doc.visible = true; doc.position.set(.25, 1.71, .85);
    doc.rotation.set(-1.5, -.06, .02); doc.scale.setScalar(1.2);
    const p = smooth(clamp(lt / .45));
    cam(k, [.5, 3.6, lerp(12.2, 11.0, p)], [0, 2.15, 0], [.35, 3.45, 10.5], [0, 2.1, 0],
      Math.max(0, .04 - lt * .04), t);
  },
  walk_in(t, k, lt, s, A, B) {
    only([A, B]);
    const a = smooth(clamp(lt / 1.25));
    place(A, lerp(-3.4, -1.35, a), .45, lerp(.7, .2, a));
    if (a < 1) walkPose(A, t, 0, 1);
    else if (s.narration) { listen(A, t, 0); A.headG.rotation.y = .3; } // narator bicara: A tiba lalu dengar/reaksi, bukan gestur ngomong
    else talk(A, t, 0, 1);
    place(B, 1.4, .1, -.2); listen(B, t, 2); B.headG.rotation.y = -.3;
    cam(k, [-.5, 3.3, 11.6], [-.3, 2.3, 0], [0, 3.0, 10.2], [0, 2.3, 0]);
  },
  phone_cu(t, k, lt, s, A) { // INSERT layar HP saja (gate EP81): tanpa karakter,
    // tanpa tangan; layar menghadap kamera karena ini insert pesan, bukan shot baca.
    only([]);
    table.visible = true; table.position.set(0, 0, .4); table.rotation.y = 0; table.scale.setScalar(1.6);
    phone.visible = true;
    phone.position.set(0, 2.78, .6);
    phone.rotation.set(-.1, -.06, .01); phone.scale.setScalar(1.9);
    cam(k, [.25, 3.5, 6.8], [0, 2.6, 0], [0, 3.4, 6.2], [0, 2.58, 0]);
  },
  shock_cu(t, k, lt, s, A) { // punch-in + shake meluruh, creep jalan (bukan hold)
    only([A]); place(A, 0, .3, 0);
    if (lt < .7) armsUp(A, t, 0, smooth(lt / .25)); else recoil(A, t, 0, 1);
    burst(0, 3.35, .1, Math.max(.25, 1 - lt / 1.6));
    const p = smooth(clamp(lt / .35));
    cam(k, [0, 3.2, lerp(8.6, 6.4, p)], [0, 2.7, 0], [.12, 3.05, 5.9], [0, 2.65, 0],
      Math.max(0, .06 - lt * .06), t);
  },
  reaction_cu(t, k, lt, s, A, B) {
    const F = cast[s.focus ?? 1] || B;
    only([F]); place(F, .15, .3, -.12); recoil(F, t, 1, clamp(lt / .6 + .3));
    cam(k, [.5, 3.1, 7.4], [.1, 2.6, 0], [.25, 3.0, 6.5], [.1, 2.6, 0]);
  },
  conflict(t, k, lt, s, A, B) {
    only([A, B]); place(A, -1.28, .4, .3); place(B, 1.28, .2, -.3);
    const turn = s.talk != null ? cast[s.talk] === A : Math.sin(t * 1.6) > 0;
    if (s.narration) { listen(A, t, 0); listen(B, t, 2); } // narator bicara: tidak ada yang gestur ngomong
    else if (turn) { point(A, t, 0, 1); listen(B, t, 2); B.body.rotation.x = -.05; }
    else { listen(A, t, 0); A.body.rotation.x = -.05; point(B, t, 2, 0); }
    A.headG.rotation.y = .3; B.headG.rotation.y = -.3;
    cam(k, [-.35, 3.0, 9.9], [0, 2.35, 0], [.35, 2.9, 9.1], [0, 2.3, 0]);
  },
  paper_cu(t, k, lt, s, A) { // INSERT surat di meja saja (gate EP81): tanpa
    // karakter/tangan, kamera miring dari atas sisi pembaca, isi surat terbaca.
    only([]);
    table.visible = true; table.position.set(0, 0, .3); table.rotation.y = 0; table.scale.setScalar(1.9);
    doc.visible = true; doc.position.set(0, 2.15, .25);
    doc.rotation.set(-1.52, -.04, .015); doc.scale.setScalar(1.5);
    cam(k, [.3, 7.4, 4.7], [0, 1.75, 0], [0, 7.1, 4.3], [0, 1.75, 0]);
  },
  desk_talk(t, k, lt, s, A, B) { // meja rendah tanpa monitor, dokumen di meja
    only([A, B]); place(A, -1.55, .15, .28); place(B, 1.55, .15, -.28);
    table.visible = true; table.position.set(0, 0, .65); table.rotation.y = 0;
    if (s.narration) { listen(A, t, 0); listen(B, t, 2); }
    else if (s.talk != null && cast[s.talk] === B) { listen(A, t, 0); talk(B, t, 2, 0); }
    else { talk(A, t, 0, 1); listen(B, t, 2); }
    A.headG.rotation.y = .28; B.headG.rotation.y = -.28;
    showTableProp(s, 0, .7); // tanpa dokumen generik otomatis (gate EP86)
    cam(k, [0, 3.4, 10.6], [0, 2.2, 0], [-.2, 3.2, 9.8], [0, 2.2, 0]);
  },
  think_cu(t, k, lt, s, A) {
    only([A]); place(A, -.25, .3, .1); idle(A, t, 0);
    A.headG.rotation.z = .14; A.headG.rotation.x = .1; A.headG.rotation.y = .25;
    A.arms[0].rotation.x = -.55; A.arms[0].rotation.z = .25; // tangan di dada, bukan wajah
    A.arms[1].rotation.x = -.45 - beat(t, 1) * .15; A.arms[1].rotation.z = -.2;
    A.body.rotation.z = Math.sin(t * 1.4) * .04;
    qMark.visible = true;
    qMark.position.set(.85, 4.25 + Math.sin(t * 3.2) * .09, .4);
    qMark.rotation.z = Math.sin(t * 3.2) * .12;
    cam(k, [-.3, 3.2, 7.6], [0, 2.7, 0], [-.1, 3.1, 6.8], [0, 2.68, 0]);
  },
  present(t, k, lt, s, A, B) { // surat rebah di meja, bukan dipegang ke kamera (EP81)
    only([A, B]); place(A, -1.55, .15, .25); place(B, 1.55, .05, -.25);
    if (s.narration) { listen(A, t, 0); listen(B, t, 2); }
    else { talk(A, t, 0, 1); listen(B, t, 2); }
    B.headG.rotation.y = -.32;
    table.visible = true; table.position.set(0, 0, .7); table.rotation.y = 0;
    showTableProp(s, 0, .75);
    cam(k, [-.2, 3.3, 10.4], [0, 2.25, 0], [0, 3.2, 9.7], [0, 2.22, 0]);
  },
  two_shot(t, k, lt, s, A, B) {
    only([A, B]); place(A, -1.32, .35, .2); place(B, 1.32, .15, -.2);
    // prop besar wajib tampil utuh (gate EP122: kursi didorong tapi tak terlihat)
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large) {
      const a = smooth(clamp(lt / 2.2));
      const x = s.gesture === 'push' ? lerp(-.6, .2, a) : 0;
      showStoryProp(s.prop, x, 0, 1.2, (STORY_PROPS[s.prop].wide || .95) * .92, .12, tiltOf(s, lt));
    }
    if (s.narration) { listen(A, t, 0); listen(B, t, 2); }
    else if (s.talk != null ? cast[s.talk] === A : Math.sin(t * 1.3) > 0) { talk(A, t, 0, 1); listen(B, t, 2); }
    else { listen(A, t, 0); talk(B, t, 2, 0); }
    cam(k, [.3, 3.05, 10.0], [0, 2.35, 0], [-.15, 2.95, 9.3], [0, 2.32, 0]);
  },
  group(t, k, lt, s) {
    const xs = ROW[cast.length] || ROW[2];
    cast.forEach((c, i) => {
      place(c, xs[i], i % 2 ? -.15 : .25, (i - (cast.length - 1) / 2) * -.08);
      if (i === 0 && !s.narration) talk(c, t, 0, 1);
      else if (i <= 1) listen(c, t, i * 2); // narasi: cast[0] dengar, bukan jatuh ke beat lengan
      else { idle(c, t, i * 1.7); if (!s.narration) c.arms[1].rotation.x = -.6 - beat(t, i * 2) * .5; c.headG.rotation.y = -.2; }
    });
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large)
      showStoryProp(s.prop, 0, 0, 1.6, (STORY_PROPS[s.prop].wide || .95) * .92, .1, tiltOf(s, lt));
    const z = GROUP_Z[cast.length] || 10;
    cam(k, [0, 3.6, z + .8], [0, 2.5, 0], [0, 3.4, z], [0, 2.45, 0]);
  },
  hero_low(t, k, lt, s, A) {
    only([A]); place(A, -.85, .3, .08); talk(A, t, 0, 0);
    A.arms[1].rotation.x = -1.0; A.arms[1].rotation.z = .3;
    A.headG.rotation.x = -.06; // tanpa prop dipegang (gate EP81)
    cam(k, [-.1, 1.5, 8.2], [-.2, 2.7, 0], [-.2, 1.4, 7.5], [-.2, 2.72, 0]);
  },
  cta_cu(t, k, lt, s, A) {
    only([A]); place(A, 0, .35, 0); talk(A, t, 0, 1);
    A.arms[1].rotation.x = -1.45 - beat(t, 0) * .15; A.arms[1].rotation.z = -.15;
    A.headG.rotation.y = Math.sin(t * 1.5) * .07;
    cam(k, [0, 3.1, 7.0], [0, 2.6, 0], [0, 3.0, 6.2], [0, 2.6, 0]);
  },
  talk_cu(t, k, lt, s, A, B) { // CU pembicara (s.talk / focus), punch-in pelan
    const F = cast[s.talk ?? s.focus ?? 0] || A;
    only([F]); place(F, 0, .3, F === cast[1] ? -.1 : .1); talk(F, t, 1, F === cast[1] ? 0 : 1);
    cam(k, [.4, 3.15, 7.6], [0, 2.62, 0], [.15, 3.05, 6.7], [0, 2.6, 0]);
  },
  prop_cu(t, k, lt, s) { // INSERT benda cerita saja (gate EP86), tanpa karakter/tangan
    only([]); insertBackdrop.visible = true;
    const name = s.prop || CFG.story_prop;
    if (s.setting === 'drawer' && name !== 'drawer') {
      // benda di dalam laci terbuka, kamera tinggi melihat ke baki
      showStoryProp('drawer', 0, 0, 0, 1.15);
      if (name === 'ring') {
        // Cincin REBAH rata di baki laci, kamera tinggi: lingkaran emas utuh
        // terbaca. Upright lama ketutup panel depan laci jadi huruf C.
        const m2 = showStoryProp('ring', .15, 2.03, .95, .8);
        m2.g.rotation.x = -Math.PI / 2; // pusat torus lokal y .74 -> z -.49
      } else showStoryProp(name, 0, 1.93, .35, .7, .1);
      cam(k, [.3, 7.0, 6.1], [0, 1.68, .2], [.12, 6.7, 5.65], [0, 1.66, .2]);
      return;
    }
    const m = STORY_PROPS[name] || STORY_PROPS.ring;
    const floor = m.large;
    if (!floor) insertSurface.visible = true;
    const base = floor ? 0 : 1.45;
    showStoryProp(name, 0, base, .2, 1, Math.sin(t * .7) * .07, tiltOf(s, lt));
    if (name === 'ring')
      burst(0, base + m.h * .55, .45, .4 + Math.sin(t * 5) * .15);
    const look = base + m.h * .42, cy = m.camY || .95;
    cam(k, [.35, look + cy + .15, m.cam + .45], [0, look, 0],
      [.15, look + cy, m.cam], [0, look, 0]);
  },
  prop_wide(t, k, lt, s, A, B) { // karakter bereaksi di sisi benda cerita
    const name = s.prop || CFG.story_prop;
    const m = STORY_PROPS[name] || STORY_PROPS.ring;
    const spread = m.large ? 2.08 : 2.05;
    only([A, B]); place(A, -spread, m.large ? -.15 : .25, .3);
    place(B, spread, m.large ? -.3 : .1, -.3);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .42; B.headG.rotation.y = -.42;
    A.headG.rotation.x = .14; B.headG.rotation.x = .14;
    if (m.large) showStoryProp(name, 0, 0, .75, m.wide || .92, 0, tiltOf(s, lt));
    else {
      table.visible = true; table.position.set(0, 0, .65); table.rotation.y = 0;
      table.scale.setScalar(1.25);
      showStoryProp(name, 0, 1.39, .7, m.wide || .75, -.08);
      // benda kecil (cincin/kunci) ditandai kilau, BUKAN dibesarkan raksasa
      if (name === 'ring' || name === 'key')
        burst(0, 1.39 + m.h * (m.wide || .75) * .6 + .18, 1.0, .12 + Math.sin(t * 5) * .08);
    }
    cam(k, [0, 3.5, 11.9], [0, 2.2, 0], [-.2, 3.35, 11.2], [0, 2.18, 0]);
  },
  // ---- shot library tambahan anti-template (20 Des 2026) ----
  establishing(t, k, lt, s, A, B) { // wide set + prop konflik, hook Naraksa
    only([A, B]); place(A, -1.65, .35, .3); place(B, 1.85, -.25, -.35);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .4; B.headG.rotation.y = -.4;
    const m = STORY_PROPS[s.prop || CFG.story_prop];
    if (m) {
      if (m.large) showStoryProp(s.prop || CFG.story_prop, 0, 0, .9, m.wide || .95, 0, tiltOf(s, lt));
      else {
        table.visible = true; table.position.set(0, 0, .8); table.rotation.y = 0;
        table.scale.setScalar(1.3);
        showStoryProp(s.prop || CFG.story_prop, 0, 1.45, .85, (m.wide || .75) * 1.15, -.06);
      }
    }
    cam(k, [-.6, 3.3, 10.2], [-.4, 2.45, 0], [0, 3.9, 13.2], [0, 2.3, 0]); // hook: tokoh besar dulu, pull-back tunjukkan tempat
  },
  ots_talk(t, k, lt, s, A, B) { // over-shoulder: bahu A foreground, B bicara
    only([A, B]); place(A, -1.5, 2.15, Math.PI - .35); place(B, .75, -.35, -.22);
    listen(A, t, 0); A.headG.rotation.y = -.2;
    if (s.narration) listen(B, t, 2); else talk(B, t, 2, 0);
    B.headG.rotation.y = -.28;
    cam(k, [-.55, 3.35, 8.6], [.35, 2.55, 0], [-.35, 3.25, 8.0], [.35, 2.52, 0]);
  },
  depth_shot(t, k, lt, s, A, B) { // blocking kedalaman foreground <-> background
    only([A, B]);
    const a = smooth(clamp(lt / 2.2));
    place(A, lerp(-2.5, -1.15, a), lerp(-1.15, 1.55, a), lerp(.55, .18, a));
    if (a < 1) walkPose(A, t, 0, 1); else listen(A, t, 0);
    place(B, 1.55, -.55, -.3); listen(B, t, 2); B.headG.rotation.y = -.35;
    // prop besar wajib tampil utuh (gate EP122); gesture push = prop ikut bergeser
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large) {
      if (s.gesture === 'push')
        showStoryProp(s.prop, lerp(-1.55, -.25, a), 0, lerp(-.55, 2.05, a),
          (STORY_PROPS[s.prop].wide || .95) * .92, .15, tiltOf(s, lt));
      else showStoryProp(s.prop, 0, 0, .9, (STORY_PROPS[s.prop].wide || .95) * .92, .1, tiltOf(s, lt));
    }
    cam(k, [.4, 3.5, 11.8], [0, 2.35, 0], [-.2, 3.3, 10.9], [0, 2.3, 0]);
  },
  low_angle(t, k, lt, s, A, B) { // ancaman/otoritas dari bawah
    only([A, B]); place(A, -1.7, .75, .3); place(B, .95, -.15, -.18);
    listen(A, t, 0); A.headG.rotation.x = -.16; A.headG.rotation.y = .35;
    if (s.narration) listen(B, t, 2); else point(B, t, 2, 0);
    B.headG.rotation.y = -.25;
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large)
      showStoryProp(s.prop, .15, 0, 1.5, (STORY_PROPS[s.prop].wide || .95) * .92, .1, tiltOf(s, lt));
    cam(k, [-.7, 1.35, 11.2], [.1, 2.6, 0], [-.45, 1.25, 10.4], [.1, 2.65, 0]); // EP124: sign utuh
  },
  high_angle(t, k, lt, s, A) { // tokoh kecil sendirian di set
    only([A]); place(A, 0, .35, .12); idle(A, t, 0);
    A.headG.rotation.x = .24; A.arms[0].rotation.x = -.5; A.arms[1].rotation.x = -.5;
    cam(k, [.6, 7.6, 10.8], [0, 1.9, 0], [.3, 7.2, 10.0], [0, 1.85, 0]);
  },
  reverse_shot(t, k, lt, s, A, B) { // reverse reveal: dari belakang A ke B + prop
    only([A, B]); place(A, 1.25, 2.35, Math.PI + .3); place(B, -.85, -.4, .22);
    listen(A, t, 0);
    if (s.narration) listen(B, t, 2); else talk(B, t, 2, 1);
    B.headG.rotation.y = .3;
    const m = STORY_PROPS[s.prop || CFG.story_prop];
    if (m && !m.large) showStoryProp(s.prop || CFG.story_prop, .55, 1.05, .75, (m.wide || .75) * .9, .15);
    cam(k, [.85, 3.5, 9.0], [-.25, 2.5, 0], [.6, 3.4, 8.4], [-.25, 2.48, 0]);
  },
  track_walk(t, k, lt, s, A, B) { // kamera track mengikuti A jalan melintasi set
    only([A, B]);
    const a = smooth(clamp(lt / 2.6));
    const x = lerp(-3.1, 1.15, a);
    place(A, x, .55, .62);
    if (a < 1) walkPose(A, t, 0, 1);
    else if (s.narration) listen(A, t, 0); else talk(A, t, 0, 1);
    place(B, 2.35, -.35, -.35); listen(B, t, 2); B.headG.rotation.y = -.4;
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large)
      showStoryProp(s.prop, 1.15, 0, 1.35, (STORY_PROPS[s.prop].wide || .95) * .92, .1, tiltOf(s, lt));
    cam(k, [x * .55 - .4, 3.2, 10.6], [x * .7, 2.35, 0],
      [x * .55 + .3, 3.05, 9.9], [x * .7 + .25, 2.32, 0]);
  },
  push_in(t, k, lt, s, A) { // slow push-in MCU aturan/konflik (Naraksa)
    only([A]); place(A, 0, .3, .06);
    if (s.narration) { listen(A, t, 0); A.headG.rotation.x = .08; }
    else talk(A, t, 1, 1);
    cam(k, [.25, 3.25, 9.6], [0, 2.62, 0], [.05, 3.08, 6.1], [0, 2.6, 0]);
  },
  exit_walk(t, k, lt, s, A, B) { // A pergi menjauh, B menatap (payoff sunyi)
    only([A, B]);
    const a = smooth(clamp(lt / 2.4));
    place(A, lerp(-1.2, -3.3, a), lerp(.7, -1.25, a), lerp(-2.6, -2.9, a));
    if (a < 1) walkPose(A, t, 0, .85); else idle(A, t, 0);
    place(B, 1.6, .45, -.42); listen(B, t, 2);
    B.headG.rotation.y = -.45; B.arms[1].rotation.x = -.55;
    cam(k, [.3, 3.45, 11.6], [-.3, 2.35, 0], [.1, 3.35, 11.0], [-.3, 2.32, 0]);
  },
  foreground_prop(t, k, lt, s, A, B) { // prop besar foreground kiri, tokoh kanan
    only([A, B]); place(A, .95, .15, -.25); place(B, 2.15, -.55, -.4);
    listen(A, t, 0); A.headG.rotation.y = -.42; A.headG.rotation.x = .12;
    listen(B, t, 2); B.headG.rotation.y = -.45;
    const name = s.prop || CFG.story_prop;
    const m = STORY_PROPS[name];
    if (m) {
      if (m.large) showStoryProp(name, -1.3, 0, 1.45, (m.wide || .95) * .95, .18, tiltOf(s, lt));
      else {
        table.visible = true; table.position.set(-1.3, 0, 1.35);
        table.rotation.y = .12; table.scale.setScalar(1.25);
        showStoryProp(name, -1.3, 1.42, 1.4, (m.wide || .75) * 1.15, .12);
      }
    }
    cam(k, [.5, 3.3, 10.8], [-.15, 2.3, 0], [.3, 3.18, 10.1], [-.15, 2.28, 0]);
  },
  group_reaction(t, k, lt, s) { // semua bereaksi serempak ke prop/twist
    const xs = ROW[cast.length] || ROW[2];
    cast.forEach((c, i) => {
      place(c, xs[i], i % 2 ? -.2 : .3, (i - (cast.length - 1) / 2) * -.1);
      recoil(c, t, i * 1.6, clamp(lt / .5 + .25));
      c.headG.rotation.y = (i < cast.length / 2 ? .3 : -.3);
    });
    const z = GROUP_Z[cast.length] || 10;
    cam(k, [0, 3.7, z + 1.4], [0, 2.5, 0], [0, 3.5, z + .5], [0, 2.45, 0],
      Math.max(0, .035 - lt * .035), t);
  },
  closing(t, k, lt, s) {
    const xs = ROW[cast.length] || ROW[2];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.1 : .25, 0); wave(c, t, i * 1.4); });
    if (s.prop && STORY_PROPS[s.prop] && STORY_PROPS[s.prop].large)
      showStoryProp(s.prop, 0, 0, 1.6, (STORY_PROPS[s.prop].wide || .95) * .92, .1, tiltOf(s, lt));
    const z = GROUP_Z[cast.length] || 10;
    cam(k, [0, 3.4, z], [0, 2.45, 0], [0, 3.25, z - .7], [0, 2.42, 0]);
  },
};
const DEFAULT_MOODS = {
  hook_doc: ['shock', 'firm', 'calm', 'calm'], walk_in: ['worried', 'firm', 'calm', 'calm'],
  phone_cu: ['shock', 'calm', 'calm', 'calm'], shock_cu: ['shock', 'calm', 'calm', 'calm'],
  reaction_cu: ['calm', 'shock', 'calm', 'calm'], conflict: ['firm', 'angry', 'calm', 'calm'],
  paper_cu: ['worried', 'calm', 'calm', 'calm'], desk_talk: ['firm', 'firm', 'calm', 'calm'],
  think_cu: ['think', 'calm', 'calm', 'calm'], present: ['firm', 'worried', 'calm', 'calm'],
  two_shot: ['calm', 'calm', 'calm', 'calm'], group: ['firm', 'worried', 'calm', 'happy'],
  hero_low: ['firm', 'calm', 'calm', 'calm'], cta_cu: ['happy', 'calm', 'calm', 'calm'],
  closing: ['happy', 'calm', 'happy', 'happy'], talk_cu: ['firm', 'firm', 'calm', 'calm'],
  prop_cu: ['shock', 'calm', 'calm', 'calm'], prop_wide: ['shock', 'worried', 'calm', 'calm'],
  establishing: ['worried', 'firm', 'calm', 'calm'], ots_talk: ['worried', 'firm', 'calm', 'calm'],
  depth_shot: ['worried', 'calm', 'calm', 'calm'], low_angle: ['worried', 'firm', 'calm', 'calm'],
  high_angle: ['sad', 'calm', 'calm', 'calm'], reverse_shot: ['calm', 'firm', 'calm', 'calm'],
  track_walk: ['worried', 'calm', 'calm', 'calm'], push_in: ['firm', 'calm', 'calm', 'calm'],
  exit_walk: ['sad', 'worried', 'calm', 'calm'], foreground_prop: ['shock', 'worried', 'calm', 'calm'],
  group_reaction: ['shock', 'shock', 'worried', 'shock'],
};

// ================= REVISI HIDUP 26 Des 2026 (contoh clay saja) =================
// Feedback Avenir: lebih hidup, tempat bervariasi, ekspresi per beat,
// kamera bergerak, angle bervariasi (bird view HANYA pembuka), karakter
// khas, gerakan hidup, properti banyak berlapis, layar HP beranimasi.
const ENV_ANIM = [];
const envAnim = fn => ENV_ANIM.push(fn);
const sph = (g, x, y, z, r, c, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat(c, .85));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
};
const glowMat = c => new THREE.MeshBasicMaterial({ color: c });
function board(g, x, y, z, w, h, title, lines = [], bg = '#7f1d1d', fg = '#ffffff', accent = '#ffd23f') {
  rbox(g, x, y, z, w + .12, h + .12, .12, shade(bg, .7), .06);
  const tex = canvasTex(640, Math.round(640 * h / w), (c, W, H) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 36); c.fill();
    c.strokeStyle = accent; c.lineWidth = 10; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = fg; fitFont(c, title, W * .9, lines.length ? 92 : 110);
    c.fillText(title, W / 2, lines.length ? H * .3 : H / 2);
    c.fillStyle = accent;
    lines.forEach((ln, i) => { fitFont(c, ln, W * .88, 62); c.fillText(ln, W / 2, H * (.58 + i * .2)); });
  });
  panel(g, x, y, z + .08, w, h, tex);
}
function floorTiles(g, c1, c2, zMax = 6) {
  for (let x = -7; x <= 7; x++) for (let z = -4; z <= zMax; z++)
    rbox(g, x * 1.02, -.09, z * 1.02 - .5, .98, .18, .98, (x + z) % 2 ? c1 : c2, .035, .6);
}
function backWall(g, c, trim = '#d90429') {
  rbox(g, 0, 5, -3.4, 14.5, 10, .35, c, .08, .7);
  rbox(g, -6.4, 5, -.6, .35, 10, 5.8, shade(c, .9), .08, .7);
  rbox(g, 6.4, 5, -.6, .35, 10, 5.8, shade(c, .9), .08, .7);
  rbox(g, 0, .28, -3.16, 14.5, .56, .16, trim, .05);
}
function hangLamp(g, x, y, z, ph = 0) {
  cyl(g, x, y + .85, z, .025, 1.5, '#3d2b1f');
  const shadeM = new THREE.Mesh(new THREE.ConeGeometry(.42, .42, 24, 1, true), mat('#d90429', .7));
  shadeM.position.set(x, y + .18, z); shadeM.castShadow = true; g.add(shadeM);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 12), glowMat('#ffe9a8'));
  bulb.position.set(x, y, z); g.add(bulb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.34, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .22 }));
  halo.position.set(x, y, z); g.add(halo);
  envAnim(t => { const p = 1 + Math.sin(t * 3.1 + ph) * .06; halo.scale.setScalar(p); });
}
function redChair(g, x, z, ry = 0) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  rbox(c, 0, .62, 0, .78, .1, .72, '#e63946', .05);
  const back = rbox(c, 0, 1.18, -.34, .78, 1.0, .09, '#e63946', .05); back.rotation.x = -.1;
  rbox(c, 0, 1.32, -.3, .6, .16, .05, '#c1121f', .03);
  for (const dx of [-.32, .32]) for (const dz of [-.28, .28])
    cyl(c, dx, .3, dz, .045, .62, '#c1121f');
  return c;
}
function basket(g, x, z, c = '#4361ee', clothes = ['#ffffff', '#ffd23f', '#ff7a59']) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.62, .46, .78, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: c, roughness: .85, side: THREE.DoubleSide }));
  b.position.set(x, .4, z); b.castShadow = true; g.add(b);
  cyl(g, x, .05, z, .46, .1, shade(c, .8));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 10, 28), mat(shade(c, 1.1), .8));
  rim.position.set(x, .8, z); rim.rotation.x = Math.PI / 2; g.add(rim);
  clothes.forEach((cc, i) => sph(g, x - .28 + i * .28, .86 + (i % 2) * .1, z + (i - 1) * .14, .3, cc, 1, .62, 1));
}
function detergentRow(g, x, y, z, n = 5) {
  const cols = ['#ff7a59', '#ffd23f', '#2a9d8f', '#4361ee', '#f15bb5', '#7bf1a8'];
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * .42;
    rbox(g, bx, y + .26, z, .32, .52, .26, cols[i % cols.length], .07);
    cyl(g, bx, y + .6, z, .09, .16, '#ffffff');
    rbox(g, bx, y + .28, z + .14, .22, .26, .03, '#ffffff', .02);
  }
}
function shelfUnit(g, x, z, w = 2.4) {
  for (const s of [-1, 1]) rbox(g, x + s * w / 2, 1.7, z, .14, 3.4, .62, '#8a5a33', .05);
  [0.3, 1.4, 2.5, 3.4].forEach((y, r) => {
    rbox(g, x, y, z, w + .2, .12, .7, '#c98a4b', .04);
    if (r < 3) detergentRow(g, x, y + .06, z, Math.floor(w / .45));
  });
}
function plantPot(g, x, z, s = 1) {
  cyl(g, x, .34 * s, z, .4 * s, .68 * s, '#c1443c');
  cyl(g, x, .95 * s, z, .06 * s, .65 * s, '#5b3a29');
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const leaf = sph(g, x + Math.cos(a) * .38 * s, (1.45 + Math.sin(i * 2.3) * .2) * s,
      z + Math.sin(a) * .25 * s, .32 * s, i % 2 ? '#159947' : '#25c05e', 1.3, .55, .7);
    leaf.rotation.z = a * .3;
  }
}
function clockWall(g, x, y, z, hour = 11) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp);
  const rim = cyl(grp, 0, 0, 0, .52, .12, '#7f1d1d'); rim.rotation.x = Math.PI / 2;
  const face = cyl(grp, 0, 0, .07, .44, .05, '#fff8e7'); face.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const m = box(grp, Math.sin(a) * .35, Math.cos(a) * .35, .11, .035, i % 3 ? .08 : .12, .02, '#263238');
    m.rotation.z = -a;
  }
  const hh = new THREE.Group(); hh.position.z = .13; hh.rotation.z = -hour / 12 * Math.PI * 2; grp.add(hh);
  box(hh, 0, .13, 0, .06, .28, .02, '#263238');
  const mm = new THREE.Group(); mm.position.z = .15; grp.add(mm);
  box(mm, 0, .19, 0, .04, .4, .02, '#d90429');
  envAnim(t => { mm.rotation.z = -t * .22; });
}
function clothesLine(g, y, z, items) {
  const line = cyl(g, 0, y, z, .025, 9.5, '#7d93a8'); line.rotation.z = Math.PI / 2;
  items.forEach(([x, c, w], i) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); g.add(pivot);
    rbox(pivot, 0, -.55, 0, w, 1.05, .07, c, .05);
    rbox(pivot, -w * .32, -.04, 0, .07, .16, .07, '#ffd23f', .02);
    rbox(pivot, w * .32, -.04, 0, .07, .16, .07, '#ffd23f', .02);
    if (i % 2 === 0) { // lengan kaos
      const sl = rbox(pivot, -w / 2 - .14, -.32, 0, .3, .42, .06, c, .05); sl.rotation.z = .5;
      const sr = rbox(pivot, w / 2 + .14, -.32, 0, .3, .42, .06, c, .05); sr.rotation.z = -.5;
    }
    envAnim(t => { pivot.rotation.x = Math.sin(t * 1.6 + i * 1.3) * .09; pivot.rotation.z = Math.sin(t * 1.2 + i) * .03; });
  });
}
function machineUnit(g, x, z, num, spin = 0) {
  const m = new THREE.Group(); m.position.set(x, 0, z); g.add(m);
  rbox(m, 0, 1.12, 0, 1.7, 2.24, 1.1, '#fdfdf8', .16);
  rbox(m, 0, 2.02, .56, 1.5, .34, .06, '#e8f4f8', .04);
  cyl(m, -.55, 2.02, .6, .13, .1, '#263238').rotation.x = Math.PI / 2;
  const disp = rbox(m, .28, 2.02, .6, .72, .22, .05, '#123524', .03);
  const dispTex = canvasTex(256, 80, (c, W, H) => {
    c.fillStyle = '#123524'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#7bf1a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 52px monospace'; c.fillText(spin ? '12:40' : '0:00', W / 2, H / 2);
  });
  panel(m, .28, 2.02, .635, .68, .2, dispTex);
  // slot koin + koin emas
  rbox(m, .68, 1.62, .57, .3, .42, .05, '#c7d2dc', .03);
  box(m, .68, 1.7, .61, .05, .2, .03, '#263238');
  const coin = cyl(m, .68, 1.86, .62, .09, .035, '#f2c531'); coin.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.56, .13, 14, 40), mat('#4361ee', .55));
  ring.position.set(-.08, 1.05, .58); m.add(ring);
  const glass = cyl(m, -.08, 1.05, .55, .54, .07, '#1d3557'); glass.rotation.x = Math.PI / 2;
  const drum = new THREE.Group(); drum.position.set(-.08, 1.05, .6); m.add(drum);
  const cols = ['#ff7a59', '#ffffff', '#74ccec', '#ffd23f', '#7bf1a8'];
  cols.forEach((c, i) => {
    const a = i / cols.length * Math.PI * 2;
    sph(drum, Math.cos(a) * .3, Math.sin(a) * .3, 0, .21, c, 1, .85, .35);
  });
  sph(drum, 0, -.12, .02, .26, '#f6c39a', 1, .8, .35);
  if (spin) envAnim(t => { drum.rotation.z = t * spin; });
  // badge nomor
  const badge = canvasTex(160, 160, (c, W, H) => {
    c.fillStyle = num === 3 ? '#d90429' : '#4361ee';
    c.beginPath(); c.arc(W / 2, H / 2, 72, 0, 7); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 96px Arial'; c.fillText(String(num), W / 2, H / 2 + 4);
  });
  panel(m, -.62, 1.72, .6, .42, .42, badge);
  detergentRow(m, 0, 2.24, -.1, 3);
  tube(m, [.8, 1.7, -.3], [1.05, .5, -.55], .055, mat('#7d93a8', .6)); // selang
  return m;
}
function jarCoins(g, x, y, z, s = 1) {
  const jar = new THREE.Group(); jar.position.set(x, y, z); jar.scale.setScalar(s); g.add(jar);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .85, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: '#cfeef7', transparent: true, opacity: .38, roughness: .15, side: THREE.DoubleSide }));
  glass.position.y = .43; jar.add(glass);
  cyl(jar, 0, .04, 0, .4, .08, '#9fd8e8');
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = (i % 3) * .13;
    const coin = cyl(jar, Math.cos(a) * r, .14 + Math.floor(i / 4) * .11, Math.sin(a) * r, .15, .045, '#f2c531');
    coin.rotation.set((i % 3 - 1) * .25, 0, (i % 4 - 1.5) * .18);
  }
  cyl(jar, 0, .9, 0, .44, .1, '#d90429');
  sph(jar, 0, 1.0, 0, .11, '#ffd23f');
  board(jar, 0, .48, .4, .72, .34, 'KOIN TITIPAN', [], '#0f766e', '#ffffff', '#7bf1a8');
  return jar;
}
function piggy(g, x, y, z, s = 1) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p);
  sph(p, 0, .34, 0, .42, '#f4a7b9', 1.12, .88, .95);
  sph(p, .42, .32, .18, .16, '#f7c0cf', .7, .8, .9); // moncong
  for (const dx of [-.18, .18]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.13, .26, 12), mat('#f4a7b9', .85));
    ear.position.set(dx, .72, .05); ear.rotation.z = dx > 0 ? -.3 : .3; p.add(ear);
    cyl(p, dx * 1.4, .07, .18, .09, .16, '#e88ca0');
    cyl(p, dx * 1.4, .07, -.22, .09, .16, '#e88ca0');
  }
  box(p, 0, .72, 0, .3, .04, .07, '#8a4a5a'); // celah koin
  const coin = cyl(p, 0, .86, 0, .13, .04, '#f2c531'); coin.rotation.z = .2;
  sph(p, .3, .48, .34, .045, '#263238'); sph(p, .3, .48, -.05, .045, '#263238');
  return p;
}
function fanUnit(g, x, z) {
  cyl(g, x, .08, z, .42, .14, '#263238');
  cyl(g, x, 1.0, z, .07, 1.9, '#3d4a57');
  const head = new THREE.Group(); head.position.set(x, 2.15, z); g.add(head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.58, .05, 10, 36), mat('#c7d2dc', .5));
  head.add(ring);
  const blades = new THREE.Group(); head.add(blades);
  for (let i = 0; i < 3; i++) {
    const b = sph(blades, Math.cos(i * 2.1) * .3, Math.sin(i * 2.1) * .3, 0, .3, '#74ccec', 1, .55, .18);
    b.rotation.z = i * 2.1 + .6;
  }
  sph(head, 0, 0, .06, .16, '#4361ee');
  envAnim(t => { blades.rotation.z = t * 14; head.rotation.y = Math.sin(t * .9) * .45; });
}
function poster(g, x, y, z, title, sub, bg) {
  board(g, x, y, z, 1.15, 1.45, title, [sub], bg, '#ffffff', '#ffd23f');
}
function counterUnit(g, x, z, ry = 0) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  rbox(c, 0, .62, 0, 3.1, 1.24, .95, '#8a5a33', .08);
  rbox(c, 0, 1.3, 0, 3.3, .14, 1.1, '#c98a4b', .05);
  for (let i = 0; i < 4; i++) rbox(c, -1.15 + i * .76, .62, .5, .58, .85, .05, '#a9713f', .04);
  // buku kas + kalkulator + mug + pulpen di atas meja
  const book = rbox(c, -.95, 1.42, .12, .72, .09, .52, '#0f766e', .03); book.rotation.y = .18;
  rbox(c, -.95, 1.47, .12, .64, .03, .44, '#fff8e7', .02).rotation.y = .18;
  const calc = rbox(c, -.15, 1.43, .2, .42, .08, .56, '#263238', .03); calc.rotation.y = -.12;
  rbox(c, -.15, 1.48, .02, .34, .03, .16, '#7bf1a8', .02);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    cyl(c, -.27 + j * .12, 1.48, .18 + i * .13, .04, .03, '#e8edf2');
  cyl(c, .55, 1.52, -.15, .14, .3, '#d90429');
  const steam = sph(c, .55, 1.85, -.15, .09, '#ffffff', .7, 1.4, .7);
  steam.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 });
  envAnim(t => { steam.position.y = 1.82 + (t % 1.6) * .22; steam.material.opacity = .5 - (t % 1.6) * .28; });
  jarCoins(c, 1.15, 1.37, -.05, .92);
  piggy(c, .82, 1.37, .3, .72);
  return c;
}
function catSit(g, x, z) {
  const c = new THREE.Group(); c.position.set(x, 0, z); g.add(c);
  sph(c, 0, .34, 0, .34, '#f4f1de', .9, 1.05, .9);
  sph(c, 0, .82, .05, .27, '#f4f1de');
  for (const dx of [-.16, .16]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(.11, .24, 10), mat('#f4f1de', .85));
    ear.position.set(dx, 1.08, .02); c.add(ear);
  }
  sph(c, -.1, .86, .29, .035, '#263238'); sph(c, .1, .86, .29, .035, '#263238');
  sph(c, 0, .76, .31, .04, '#f4a7b9');
  const tail = tube(c, [.3, .12, -.1], [.62, .5, -.25], .06, mat('#e8dcc0', .85));
  envAnim(t => { tail.rotation.z = Math.sin(t * 2.2) * .16; c.rotation.y = Math.sin(t * .7) * .14; });
}
function motorbike(g, x, z, ry, c = '#d90429') {
  const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; g.add(m);
  for (const dx of [-.78, .78]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(.42, .13, 12, 28), mat('#263238', .6));
    w.position.set(dx, .45, 0); m.add(w);
    sph(m, dx, .45, 0, .13, '#c7d2dc');
  }
  const bodyM = rbox(m, 0, .92, 0, 1.75, .48, .46, c, .16); bodyM.rotation.z = .06;
  rbox(m, -.38, 1.3, 0, .95, .2, .44, '#263238', .09);
  tube(m, [.72, .95, 0], [.95, 1.55, 0], .06, mat('#9fb3c4', .5));
  const bar = cyl(m, .95, 1.58, 0, .05, .78, '#263238'); bar.rotation.x = Math.PI / 2;
  sph(m, .88, 1.32, 0, .14, '#ffe9a8');
  rbox(m, -1.05, 1.05, 0, .5, .42, .5, '#263238', .07); // box belakang
}

// ---------- 7 latar berbeda, properti berlapis ----------
const LOC = {};
function locGroup(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); LOC[name] = g; return g; }
{ // GANG malam: eksterior laundry dari gang
  const g = locGroup('gang');
  floorTiles(g, '#4a4e69', '#3d405b', 7);
  rbox(g, 0, 6, -4.2, 16, 12, .4, '#1d3557', .1); // langit malam
  sph(g, 4.6, 7.6, -3.9, .55, '#f5f3ce', 1, 1, .25); // bulan
  for (let i = 0; i < 26; i++) sph(g, -6 + (i * 37 % 12), 5.6 + (i * 53 % 30) / 10, -3.95, .045, '#ffffff', 1, 1, .3);
  // bangunan kiri-kanan gang
  for (const [x, c] of [[-5.6, '#6d597a'], [5.6, '#355070']]) {
    rbox(g, x, 3.4, -2.6, 3.4, 6.8, 1.6, c, .1);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) {
      const lit = (r + i + (x > 0 ? 1 : 0)) % 2 === 0;
      const win = rbox(g, x - .75 + i * 1.5, 2.2 + r * 1.9, -1.75, .95, 1.25, .08, lit ? '#ffd98a' : '#22304a', .04);
      if (lit) win.material = glowMat('#ffd98a');
      box(g, x - .75 + i * 1.5, 2.2 + r * 1.9, -1.69, .07, 1.25, .04, '#263238');
    }
  }
  // fasad laundry hangat di tengah
  rbox(g, 0, 2.9, -3.0, 6.4, 5.8, .5, '#f4a261', .1);
  rbox(g, 0, 2.15, -2.68, 5.2, 3.5, .18, '#ffe9c9', .06);
  const glassGlow = rbox(g, -1.25, 2.2, -2.55, 2.7, 2.9, .08, '#ffdf9e', .04);
  glassGlow.material = glowMat('#ffdf9e');
  machineUnit(g, -1.9, -2.95, 1, 1.6); machineUnit(g, -.55, -2.95, 2, 0);
  rbox(g, 1.75, 2.05, -2.6, 1.5, 3.6, .14, '#8a5a33', .06); // pintu
  rbox(g, 1.75, 2.75, -2.5, 1.1, 1.7, .07, '#bfe9ff', .04);
  sph(g, 1.22, 1.95, -2.45, .08, '#f2c531');
  board(g, 1.75, 4.35, -2.55, 1.5, .62, 'BUKA', [], '#0f766e', '#ffffff', '#7bf1a8');
  board(g, 0, 5.35, -2.6, 4.6, 1.0, 'LAUNDRY BERKAH', ['CUCI KOIN 7 RIBU'], '#7f1d1d');
  for (let i = 0; i < 7; i++) { // tenda garis
    const p = rbox(g, -2.7 + i * .9, 4.28, -2.15, .92, .09, 1.35, i % 2 ? '#ffffff' : '#d90429', .03);
    p.rotation.x = .42;
  }
  hangLamp(g, -2.9, 3.6, -1.7, 0); hangLamp(g, 2.9, 3.6, -1.7, 2);
  redChair(g, 3.15, -1.15, -.25); redChair(g, 3.95, -.95, -.4); redChair(g, -3.6, -1.0, .3);
  motorbike(g, -4.3, .7, .5, '#4361ee');
  basket(g, 2.7, .55, '#2a9d8f'); basket(g, -2.85, .9, '#d90429', ['#ffffff', '#74ccec']);
  plantPot(g, -3.15, -1.55, 1.05); plantPot(g, 4.55, -1.5, .9);
  catSit(g, 3.55, .35);
  clothesLine(g, 6.85, -2.2, [[-2.6, '#ff7a59', .95], [-1.2, '#ffffff', 1.05], [.3, '#74ccec', .95], [1.8, '#ffd23f', 1.0], [3.1, '#7bf1a8', .9]]);
  for (const [x, z, s] of [[-1.8, 1.9, 1.1], [1.6, 2.6, .85], [.2, 4.2, 1.3]]) { // genangan memantulkan lampu
    const pud = cyl(g, x, .025, z, .75 * s, .035, '#5b7fa6'); pud.scale.z = .55;
    pud.material = new THREE.MeshStandardMaterial({ color: '#7fa8c9', roughness: .12, metalness: .35 });
    const refl = cyl(g, x - .15, .045, z, .3 * s, .02, '#ffd98a'); refl.scale.z = .5;
    refl.material = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .55 });
  }
  crateStackGang(g);
  function crateStackGang(gg) {
    for (let i = 0; i < 3; i++) rbox(gg, -4.9, .42 + i * .8, -1.7, 1.1, .76, .85, ['#c9a35c', '#a67c52', '#8a5a33'][i], .06);
    cyl(gg, 5.0, .62, -1.8, .46, 1.24, '#2a9d8f');
  }
}
{ // KASIR: sudut kasir hangat penuh benda kecil
  const g = locGroup('kasir');
  floorTiles(g, '#e8c39a', '#dbb183');
  backWall(g, '#ffe9c9');
  board(g, 0, 5.5, -3.05, 4.3, .95, 'LAUNDRY BERKAH', ['BUKA 24 JAM'], '#7f1d1d');
  board(g, -3.7, 3.9, -3.05, 2.2, 1.35, 'CUCI KOIN', ['7 RIBU / MESIN'], '#173f67', '#ffffff', '#ffd23f');
  board(g, 3.85, 4.15, -3.05, 1.9, 1.15, 'KOIN TITIPAN', ['AMBIL SEPERLUNYA'], '#0f766e', '#ffffff', '#7bf1a8');
  clockWall(g, 1.9, 4.35, -3.1, 11);
  poster(g, -1.85, 3.75, -3.08, 'PROMO', 'SELASA HEMAT', '#9b5de5');
  shelfUnit(g, -4.55, -2.65, 2.0);
  counterUnit(g, 2.55, -1.55, -.14);
  hangLamp(g, -2.2, 4.35, -1.4, 0); hangLamp(g, .4, 4.55, -1.2, 2.1); hangLamp(g, 3.0, 4.35, -1.4, 4);
  redChair(g, -3.3, .9, .35); redChair(g, -2.45, 1.25, .15);
  basket(g, -1.55, -.7, '#4361ee'); basket(g, 4.6, -.35, '#ff7a1a', ['#ffffff', '#f6c39a']);
  fanUnit(g, 5.15, -2.3);
  plantPot(g, -5.5, -1.9, 1.1);
  // jendela malam + tirai
  rbox(g, .15, 3.55, -3.14, 1.9, 2.2, .14, '#ffffff', .08);
  const winGlow = rbox(g, .15, 3.55, -3.04, 1.65, 1.95, .07, '#1d3557', .05);
  sph(g, .55, 4.15, -2.97, .17, '#f5f3ce', 1, 1, .3);
  for (const dx of [-.82, .82]) rbox(g, .15 + dx, 3.55, -2.95, .34, 2.2, .08, '#e63946', .04);
  // sepatu anak kecil di bawah rak (tabungan Bu Rani)
  for (const dx of [-.22, .22]) {
    const shoe = sph(g, -3.55 + dx, .16, -1.75, .24, '#ff7a59', .85, .55, 1.5);
    sph(g, -3.55 + dx, .3, -1.95, .15, '#ffffff', .8, .7, .8);
  }
  board(g, -3.55, .95, -2.15, 1.25, .5, 'SEPATU BARU', [], '#7c4a12', '#ffffff', '#ffd23f');
  clothesLine(g, 6.15, -2.75, [[-2.4, '#ffffff', .9], [-1.1, '#ffd23f', .95], [.4, '#ff7a59', .9], [1.9, '#74ccec', .95]]);
}
{ // MESIN: deretan mesin nomor 1-2-3, pipa, keranjang
  const g = locGroup('mesin');
  floorTiles(g, '#cfe8e4', '#b9dcd6');
  backWall(g, '#dff3ee', '#2a9d8f');
  for (let i = 0; i < 8; i++) box(g, -5.25 + i * 1.5, 4.62, -3.18, .06, 1.7, .04, '#a8dadc'); // nat keramik
  board(g, 0, 5.65, -3.05, 4.4, .9, 'MESIN KOIN', ['2 KOIN = 1x CUCI'], '#0f766e', '#ffffff', '#7bf1a8');
  machineUnit(g, -2.55, -2.35, 1, 2.0);
  machineUnit(g, 0, -2.35, 3, 3.1);
  machineUnit(g, 2.55, -2.35, 2, 0);
  for (const y of [4.35, 4.02]) {
    const pipe = cyl(g, 0, y, -3.0, .13, 12.5, y > 4.2 ? '#7d93a8' : '#ffb703');
    pipe.rotation.z = Math.PI / 2;
  }
  for (const x of [-2.55, 0, 2.55]) tube(g, [x + .8, 4.02, -3.0], [x + .8, 2.3, -2.7], .05, mat('#7d93a8', .6));
  poster(g, -4.7, 3.6, -3.08, 'CARA PAKAI', 'MASUKKAN KOIN', '#173f67');
  poster(g, 4.7, 3.6, -3.08, 'JANGAN', 'CUCI SEPATU', '#b51f2d');
  clockWall(g, 4.65, 5.15, -3.1, 11);
  basket(g, -3.9, -.55, '#d90429'); basket(g, 3.9, -.55, '#4361ee', ['#ffffff', '#ffd23f']);
  basket(g, -1.7, .75, '#2a9d8f', ['#f6c39a', '#ffffff']);
  redChair(g, 4.75, .75, -.5); redChair(g, -4.85, .85, .45);
  hangLamp(g, -2.4, 4.7, -1.3, 1); hangLamp(g, 2.4, 4.7, -1.3, 3.4);
  cyl(g, 1.85, .42, .55, .4, .84, '#ffb703'); // ember
  sph(g, 1.85, .86, .55, .36, '#bfe9ff', 1, .35, 1);
  const mop = tube(g, [-4.35, 0, .2], [-4.75, 2.1, -.25], .045, mat('#8a5a33', .8));
  sph(g, -4.32, .18, .22, .26, '#e8edf2', .8, 1.1, .8);
  fanUnit(g, -5.35, -2.4);
  clothesLine(g, 6.3, -2.8, [[-2.2, '#74ccec', .9], [-.8, '#ffffff', 1.0], [.7, '#ffd23f', .9], [2.1, '#ff7a59', .95]]);
}
{ // LIPAT: area jemur + lipat
  const g = locGroup('lipat');
  floorTiles(g, '#f0d7ae', '#e3c491');
  backWall(g, '#fff1d6', '#ff7a1a');
  board(g, 0, 5.7, -3.05, 4.2, .9, 'LIPAT RAPI', ['WANGI TAHAN LAMA'], '#7c4a12');
  clothesLine(g, 4.85, -2.7, [[-3.3, '#e63946', 1.0], [-1.95, '#ffffff', 1.1], [-.55, '#4361ee', 1.0],
    [.85, '#ffd23f', 1.05], [2.25, '#2a9d8f', 1.0], [3.55, '#f15bb5', .95]]);
  clothesLine(g, 6.25, -2.9, [[-2.5, '#74ccec', .9], [-1.1, '#ff7a59', .95], [.4, '#ffffff', .9], [1.8, '#7bf1a8', .95]]);
  // meja lipat panjang + tumpukan pakaian warna-warni
  rbox(g, 0, 1.02, -1.95, 5.6, .16, 1.15, '#c98a4b', .05);
  for (const x of [-2.55, 2.55]) rbox(g, x, .5, -1.95, .2, 1.0, .9, '#8a5a33', .05);
  const stackCols = ['#e63946', '#ffd23f', '#2a9d8f', '#4361ee', '#f15bb5', '#ffffff', '#ff7a1a'];
  stackCols.forEach((c, i) => {
    const x = -2.3 + i * .76;
    for (let j = 0; j < 3; j++) {
      const item = rbox(g, x, 1.22 + j * .17, -1.95, .62, .15, .78, j === 1 ? '#ffffff' : c, .06);
      item.rotation.y = (j - 1) * .07;
    }
  });
  shelfUnit(g, -4.85, -2.6, 1.7);
  // papan setrika + setrika beruap
  const boardIron = rbox(g, 4.35, 1.05, -1.7, 2.0, .12, .72, '#74ccec', .05); boardIron.rotation.y = -.25;
  for (const dx of [-.7, .7]) tube(g, [4.35 + dx, 0, -1.95], [4.35 + dx * .6, 1.0, -1.55], .045, mat('#7d93a8', .6));
  const iron = rbox(g, 4.05, 1.28, -1.75, .62, .3, .4, '#e63946', .09); iron.rotation.y = -.25;
  const steam2 = sph(g, 4.0, 1.68, -1.75, .13, '#ffffff', .8, 1.5, .8);
  steam2.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45 });
  envAnim(t => { steam2.position.y = 1.62 + (t % 1.8) * .3; steam2.material.opacity = .45 - (t % 1.8) * .22; });
  basket(g, -3.6, -.35, '#4361ee'); basket(g, 3.65, -.2, '#d90429', ['#ffffff', '#7bf1a8']);
  redChair(g, -4.7, .95, .5); redChair(g, 4.85, 1.0, -.5);
  hangLamp(g, -2.3, 4.5, -1.25, .6); hangLamp(g, 2.3, 4.5, -1.25, 2.8);
  fanUnit(g, 5.45, -2.45);
  plantPot(g, -5.6, -1.8, 1.0);
  poster(g, 4.75, 3.85, -3.08, 'SETRIKA', 'PER KG 5 RIBU', '#0f766e');
  clockWall(g, -4.8, 5.0, -3.1, 11);
}
{ // PINTU: ambang pintu malam, payung basah, rak sepatu
  const g = locGroup('pintu');
  floorTiles(g, '#e8c39a', '#d9ae7c');
  backWall(g, '#ffe3b3', '#d90429');
  // lubang pintu: gelap gang + cahaya lampu jalan
  rbox(g, 0, 2.6, -3.22, 2.5, 5.2, .18, '#5b3a1e', .07);
  const night = rbox(g, 0, 2.55, -3.1, 2.15, 4.9, .1, '#1d3557', .04);
  sph(g, -.62, 4.35, -3.0, .24, '#f5f3ce', 1, 1, .3);
  for (let i = 0; i < 12; i++) sph(g, -.9 + (i * 29 % 18) / 10, 3.4 + (i * 41 % 16) / 10, -3.02, .035, '#ffffff', 1, 1, .3);
  const lampGlow = sph(g, .72, 3.5, -2.98, .3, '#ffd98a', 1, 1, .35);
  lampGlow.material = glowMat('#ffd98a');
  cyl(g, .72, 1.75, -3.02, .05, 3.5, '#263238');
  const door = rbox(g, -1.55, 2.5, -2.55, 1.35, 4.9, .12, '#a9713f', .05); door.rotation.y = .62;
  rbox(g, -1.55, 3.55, -2.48, .95, 1.7, .06, '#bfe9ff', .04).rotation.y = .62;
  board(g, 0, 5.55, -3.0, 3.6, .85, 'LAUNDRY BERKAH', [], '#7f1d1d');
  board(g, 2.15, 4.0, -3.05, 1.45, .7, 'BUKA', ['24 JAM'], '#0f766e', '#ffffff', '#7bf1a8');
  rbox(g, 0, .06, -2.15, 2.2, .1, 1.05, '#b51f2d', .04); // keset
  board(g, 0, .16, -2.15, 1.5, .42, 'SELAMAT DATANG', [], '#7f1d1d', '#ffffff', '#ffd23f')
  // rak sepatu + payung basah
  for (const y of [.35, .95]) rbox(g, -3.6, y, -2.55, 2.2, .1, .7, '#8a5a33', .04);
  for (let i = 0; i < 4; i++) for (const dx of [-.14, .14])
    sph(g, -4.35 + i * .52 + dx, .55 + (i % 2) * .6, -2.5, .17, ['#263238', '#d90429', '#4361ee', '#ffffff'][i], .8, .55, 1.45);
  cyl(g, 3.35, .55, -2.45, .34, 1.1, '#4361ee');
  const umb = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.5, 18), mat('#2a9d8f', .8));
  umb.position.set(3.35, 1.75, -2.45); umb.rotation.z = .14; g.add(umb);
  tube(g, [3.28, 2.45, -2.45], [3.42, 2.95, -2.45], .035, mat('#5b3a29', .8));
  for (let i = 0; i < 5; i++) { // tetes air payung
    const drop = sph(g, 3.05 + i * .15, 1.0, -2.3, .035, '#74ccec', .7, 1.5, .7);
    envAnim(t => { drop.position.y = 1.05 - ((t * .8 + i * .37) % 1) * .95; });
  }
  machineUnit(g, -4.85, -2.5, 1, 1.8);
  counterUnit(g, 4.35, -1.7, -.3);
  redChair(g, -2.85, .75, .3); redChair(g, 3.0, .9, -.35);
  basket(g, 2.15, -.5, '#ff7a1a');
  hangLamp(g, -2.4, 4.5, -1.35, 1.4); hangLamp(g, 2.4, 4.5, -1.35, 3.8);
  plantPot(g, -5.6, -1.6, 1.05); plantPot(g, 5.65, -1.7, .9);
  poster(g, -3.65, 3.9, -3.08, 'TITIP CUCI', 'AMBIL BESOK', '#9b5de5');
  clockWall(g, 3.85, 5.1, -3.1, 11);
}
{ // JALAN pagi: jalan pulang/pergi besoknya
  const g = locGroup('jalan');
  floorTiles(g, '#9aa5b1', '#8a95a5', 7);
  rbox(g, 0, 6.5, -4.4, 17, 13, .4, '#aee3ff', .1);
  const sunD = sph(g, -4.4, 7.8, -4.0, .75, '#ffd23f', 1, 1, .25);
  sunD.material = glowMat('#ffd23f');
  for (const [cx, cy, s, sp] of [[-1.5, 7.9, 1, .12], [2.6, 8.4, .8, .09], [5.2, 7.4, .65, .15]]) {
    const cloud = new THREE.Group(); cloud.position.set(cx, cy, -3.9); g.add(cloud);
    for (const [dx, dy, r] of [[-.7, 0, .55], [0, .22, .75], [.72, 0, .5]])
      sph(cloud, dx * s, dy * s, 0, r * s, '#ffffff', 1, .75, .35);
    envAnim(t => { cloud.position.x = cx + Math.sin(t * sp) * 1.1; });
  }
  for (let i = 0; i < 3; i++) { // burung terbang
    const bird = new THREE.Group(); g.add(bird);
    const w1 = box(bird, -.16, 0, 0, .34, .05, .1, '#263238'); w1.rotation.z = .45;
    const w2 = box(bird, .16, 0, 0, .34, .05, .1, '#263238'); w2.rotation.z = -.45;
    envAnim(t => {
      bird.position.set(-6 + ((t * .55 + i * 4.2) % 13), 6.4 + Math.sin(t * 2 + i) * .25, -3.7);
      w1.rotation.z = .45 + Math.sin(t * 9 + i) * .4; w2.rotation.z = -.45 - Math.sin(t * 9 + i) * .4;
    });
  }
  // rumah-rumah + laundry di kanan
  for (const [x, c, roof] of [[-4.9, '#ffe3b3', '#c1443c'], [-1.7, '#d8f3dc', '#2a9d8f']]) {
    rbox(g, x, 1.9, -3.0, 2.9, 3.8, .8, c, .08);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.25, 4), mat(roof, .8));
    rf.position.set(x, 4.45, -3.0); rf.rotation.y = Math.PI / 4; rf.scale.z = .55; rf.castShadow = true; g.add(rf);
    rbox(g, x - .65, 2.35, -2.55, .85, 1.1, .08, '#74ccec', .04);
    rbox(g, x + .65, 1.45, -2.55, .9, 2.5, .08, '#8a5a33', .04);
    plantPot(g, x - 1.25, -2.15, .85);
  }
  rbox(g, 3.6, 2.35, -3.05, 4.3, 4.7, .7, '#f4a261', .09);
  board(g, 3.6, 4.95, -2.6, 3.9, .9, 'LAUNDRY BERKAH', [], '#7f1d1d');
  rbox(g, 2.75, 1.95, -2.62, 1.9, 2.7, .1, '#ffdf9e', .04).material = glowMat('#ffdf9e');
  machineUnit(g, 2.35, -2.95, 3, 2.4);
  rbox(g, 4.75, 1.85, -2.62, 1.15, 3.3, .12, '#8a5a33', .05);
  board(g, 4.75, 3.95, -2.55, 1.25, .58, 'BUKA', [], '#0f766e', '#ffffff', '#7bf1a8');
  for (let i = 0; i < 5; i++) {
    const p = rbox(g, 1.85 + i * .88, 4.05, -2.3, .9, .09, 1.15, i % 2 ? '#ffffff' : '#d90429', .03);
    p.rotation.x = .42;
  }
  // jalan + marka + trotoar
  rbox(g, 0, .02, 3.1, 15, .1, 4.6, '#5b6472', .04);
  for (let i = 0; i < 7; i++) box(g, -6 + i * 2, .09, 3.1, 1.1, .03, .18, '#ffd23f');
  rbox(g, 0, .14, .55, 15, .28, .5, '#c7d2dc', .04);
  motorbike(g, -4.6, .35, .35, '#2a9d8f');
  redChair(g, 5.35, -1.15, -.4); redChair(g, 4.55, -1.35, -.2);
  basket(g, 1.65, -.75, '#4361ee');
  plantPot(g, -6.0, -1.6, 1.15); plantPot(g, 6.05, -1.55, 1.0);
  board(g, -3.35, 2.5, -2.45, 1.7, 1.0, 'KOPI 4RB', ['TEH 3RB'], '#7c4a12');
  clothesLine(g, 6.15, -2.5, [[-2.7, '#ffffff', .95], [-1.35, '#e63946', 1.0], [.05, '#ffd23f', .95], [1.45, '#74ccec', 1.0]]);
  catSit(g, -2.9, .95);
}
{ // INTERIOR: lapisan ekstra di atas set dasar (kursi merah, lampu, kipas)
  const g = locGroup('interior');
  redChair(g, -3.35, 1.65, .4); redChair(g, 3.35, 1.65, -.4);
  hangLamp(g, -2.3, 4.6, -1.2, .9); hangLamp(g, 2.3, 4.6, -1.2, 3.1);
  basket(g, -2.7, -.45, '#d90429'); basket(g, 2.7, -.45, '#2a9d8f', ['#ffffff', '#ffd23f']);
  fanUnit(g, 5.3, -2.35);
  plantPot(g, -5.55, -1.75, 1.05);
  poster(g, -4.75, 3.9, -3.02, 'CUCI KOIN', '7 RIBU', '#173f67');
  clockWall(g, 4.7, 4.6, -3.05, 11);
}

// pelanggan latar (ramai, bukan patung): melipat / menunggu
const EXTRAS = [
  { c: makeCharacter({ name: 'Mbak Sinta', skin: '#e8a06f', shirt: '#9b5de5', pants: '#2b2d42',
      shoes: '#ffffff', hair: '#3a2415', hairStyle: 'bun', height: .9 }, 5),
    locs: ['lipat', 'mesin'], x: -2.8, z: -1.15, ry: .35, gesture: 'fold' },
  { c: makeCharacter({ name: 'Pak Haji', skin: '#a96b3f', shirt: '#ffd23f', pants: '#5b3a1e',
      shoes: '#263238', hair: '#c9ced6', hairStyle: 'short', accessory: 'peci', height: .95 }, 6),
    locs: ['kasir', 'interior'], x: -3.05, z: -.35, ry: .45, gesture: 'count_money' },
];

// bundel seragam sekolah basah yang dibawa Dimas
const uniformBundle = mkProp(g => {
  rbox(g, 0, .32, 0, .95, .62, .62, '#ffffff', .14);
  rbox(g, 0, .68, 0, .88, .16, .56, '#e63946', .07); // dasi/kerah merah
  rbox(g, 0, .18, .33, .7, .3, .05, '#4361ee', .03); // celana biru
  sph(g, -.3, .78, .1, .17, '#ffffff', 1, .6, 1);
  for (let i = 0; i < 4; i++) { // tetes air hujan dari seragam
    const drop = sph(g, -.35 + i * .23, -.1, .25, .035, '#74ccec', .7, 1.6, .7);
    envAnim(t => { drop.position.y = -.05 - ((t * .9 + i * .31) % 1) * .55; });
  }
});
// tiga koin besar di meja kasir (insert)
const threeCoins = mkProp(g => {
  for (let i = 0; i < 3; i++) {
    const coin = cyl(g, -.42 + i * .42, .06 + (i === 1 ? .05 : 0), (i % 2) * .16, .19, .06, '#f2c531');
    coin.rotation.set(.12, 0, (i - 1) * .15);
    const tex = canvasTex(128, 128, (c, W, H) => {
      c.fillStyle = '#f2c531'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill();
      c.strokeStyle = '#b8860b'; c.lineWidth = 7; c.stroke();
      c.fillStyle = '#8a5a00'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 58px Arial'; c.fillText('500', 64, 66);
    });
    panel(g, -.42 + i * .42, .1 + (i === 1 ? .05 : 0), (i % 2) * .16, .34, .34, tex).rotation.x = -Math.PI / 2 + .12;
  }
});

const jarProp = mkProp(g => { jarCoins(g, 0, 0, 0, 1.18); });
const piggyProp = mkProp(g => { piggy(g, 0, 0, 0, 1.05); });

// ---------- layar HP BERANIMASI (chat masuk + notifikasi gaji) ----------
const phoneCanvas = document.createElement('canvas');
phoneCanvas.width = 420; phoneCanvas.height = 760;
const phoneCtx = phoneCanvas.getContext('2d');
const phoneLiveTex = new THREE.CanvasTexture(phoneCanvas);
phoneLiveTex.colorSpace = THREE.SRGBColorSpace;
const phoneLive = mkProp(g => {
  rbox(g, 0, 0, 0, .66, 1.22, .08, '#14181f', .1);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.58, 1.12),
    new THREE.MeshBasicMaterial({ map: phoneLiveTex }));
  screen.position.z = .05; g.add(screen);
  sph(g, 0, .55, .05, .025, '#3d4a57');
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.5),
    new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: .05 }));
  glow.position.z = .03; glow.scale.set(.72, .82, 1); g.add(glow);
});
function drawPhoneScreen(lt) {
  const c = phoneCtx, W = 420, H = 760;
  c.fillStyle = '#e9f6ef'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#075e54'; c.fillRect(0, 0, W, 92);
  c.fillStyle = '#25d366'; c.beginPath(); c.arc(52, 46, 30, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 34px Arial'; c.fillText('B', 52, 48);
  c.textAlign = 'left'; c.font = '900 31px Arial'; c.fillText('Bos Laundry', 98, 34);
  c.font = '700 23px Arial'; c.fillStyle = '#b9f5d2';
  c.fillText(lt < 1.1 ? 'mengetik...' : 'online', 98, 66);
  c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '700 24px Arial';
  c.fillText('23:0' + Math.min(9, Math.floor(lt * 2)), W - 22, 46);
  const bubble = (x, y, w, h, fill) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, 20); c.fill();
  };
  const pop = start => { const k = clamp((lt - start) / .32); return k * k * (3 - 2 * k); };
  // pesan Dimas (kanan) muncul duluan
  let k = pop(.15);
  if (k > 0) {
    c.save(); c.translate(0, (1 - k) * 26); c.globalAlpha = k;
    bubble(118, 122, 278, 104, '#d9fdd3');
    c.fillStyle = '#17202a'; c.textAlign = 'left'; c.font = '700 29px Arial';
    c.fillText('Bu, gaji saya', 140, 156); c.fillText('turun besok 🙏', 140, 194);
    c.fillStyle = '#53bdeb'; c.font = '900 24px Arial'; c.textAlign = 'right';
    c.fillText(lt > .8 ? '✓✓' : '✓', 382, 212);
    c.restore();
  }
  // indikator mengetik (titik melompat)
  if (lt > .55 && lt < 1.55) {
    bubble(24, 252, 118, 58, '#ffffff');
    for (let i = 0; i < 3; i++) {
      const dy = Math.abs(Math.sin(lt * 9 - i * 1.1)) * 9;
      c.fillStyle = '#8a9a8e'; c.beginPath(); c.arc(56 + i * 30, 286 - dy, 9, 0, 7); c.fill();
    }
  }
  // balasan bos
  k = pop(1.55);
  if (k > 0) {
    c.save(); c.translate(0, (1 - k) * 26); c.globalAlpha = k;
    bubble(24, 252, 300, 104, '#ffffff');
    c.fillStyle = '#17202a'; c.textAlign = 'left'; c.font = '700 29px Arial';
    c.fillText('Iya Mas, besok pagi', 46, 286); c.fillText('langsung ditransfer', 46, 324);
    c.restore();
  }
  // notifikasi bank meluncur turun
  k = pop(2.15);
  if (k > 0) {
    c.save(); c.translate(0, -(1 - k) * 130); c.globalAlpha = Math.min(1, k * 1.6);
    c.fillStyle = 'rgba(20,24,31,.94)'; c.beginPath(); c.roundRect(18, 104, W - 36, 96, 24); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(66, 152, 28, 0, 7); c.fill();
    c.fillStyle = '#17202a'; c.textAlign = 'center'; c.font = '900 32px Arial'; c.fillText('Rp', 66, 154);
    c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '900 27px Arial';
    c.fillText('Saldo e-wallet', 108, 134);
    c.fillStyle = '#ffd23f'; c.font = '900 34px Arial';
    c.fillText('Rp0', 108, 174);
    c.fillStyle = '#b9c4cc'; c.font = '700 22px Arial'; c.textAlign = 'right';
    c.fillText('baru saja', W - 38, 172);
    c.restore();
  }
  // kartu gaji besok berdenyut
  k = pop(2.7);
  if (k > 0) {
    const pulse = 1 + Math.sin(lt * 5) * .018;
    c.save(); c.translate(W / 2, 478); c.scale(pulse * k, pulse * k); c.globalAlpha = k;
    c.fillStyle = '#173f67'; c.beginPath(); c.roundRect(-176, -86, 352, 172, 26); c.fill();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#bfe9ff'; c.font = '800 27px Arial';
    c.fillText('GAJI MASUK', 0, -42);
    c.fillStyle = '#ffd23f'; c.font = '900 54px Arial'; c.fillText('BESOK PAGI', 0, 14);
    c.fillStyle = '#fff'; c.font = '700 26px Arial'; c.fillText('sabar ya, Mas Dimas', 0, 58);
    c.restore();
  }
  // kolom ketik + kursor berkedip
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(18, H - 78, W - 110, 56, 28); c.fill();
  c.fillStyle = '#8a9a8e'; c.textAlign = 'left'; c.font = '700 26px Arial';
  c.fillText('Ketik pesan', 42, H - 49);
  if (Math.floor(lt * 2.4) % 2 === 0) { c.fillStyle = '#075e54'; c.fillRect(196, H - 66, 4, 34); }
  c.fillStyle = '#25d366'; c.beginPath(); c.arc(W - 48, H - 50, 30, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 30px Arial'; c.fillText('➤', W - 48, H - 48);
  phoneLiveTex.needsUpdate = true;
}

// ---------- shot clay: angle + kamera bergerak, bird view hanya pembuka ----------
Object.assign(SHOTS, {
  clay_bird(t, k, lt, s, A, B) { // BIRD VIEW satu-satunya: establishing gang malam
    only([A, B]);
    const a = smooth(clamp(lt / 3.4));
    place(A, -.85, -1.05, .35); // Bu Rani menyapu depan laundry
    listen(A, t, 0);
    place(B, lerp(2.9, 1.65, a), lerp(3.2, 1.0, a), lerp(-2.4, -2.75, a)); // Dimas datang dari gang
    if (a < 1) walkPose(B, t, 2, 1); else listen(B, t, 2);
    uniformBundle.visible = true;
    uniformBundle.position.set(B.root.position.x - .15, 1.45 + Math.abs(Math.sin(t * 8.6)) * .06, B.root.position.z + .55);
    uniformBundle.rotation.y = -.4;
    cam(k, [0, 12.6, 5.6], [0, .5, -.9], [.25, 9.4, 10.4], [.1, 1.6, -.6]); // turun dari bird view ke wide
  },
  clay_count_cu(t, k, lt, s, A, B) { // close-up kasir, push-in pelan
    only([A, B]); place(A, -.55, .15, .22); place(B, 2.15, -.75, -.4);
    listen(A, t, 0); listen(B, t, 2); B.headG.rotation.y = -.4;
    table.visible = true; table.position.set(-.05, 0, 1.2); table.rotation.y = .06; table.scale.setScalar(1.18);
    threeCoins.visible = true; threeCoins.position.set(-.1, 1.3, 1.2); threeCoins.rotation.y = .2;
    cam(k, [-.95, 3.25, 7.6], [-.45, 2.65, 0], [-.55, 3.05, 6.15], [-.45, 2.6, 0]);
  },
  clay_door_walk(t, k, lt, s, A, B) { // Dimas masuk pintu, kamera track pan
    only([A, B]);
    const a = smooth(clamp(lt / 2.6));
    place(A, lerp(-3.1, -1.05, a), lerp(1.7, .45, a), lerp(.85, .3, a));
    if (a < 1) walkPose(A, t, 0, 1); else listen(A, t, 0);
    A.headG.rotation.y = .3;
    place(B, 1.45, -.35, -.32); listen(B, t, 2); B.headG.rotation.y = -.38;
    uniformBundle.visible = true;
    uniformBundle.position.set(A.root.position.x + .25, 1.5 + Math.abs(Math.sin(t * 8.6)) * .05, A.root.position.z + .5);
    uniformBundle.rotation.y = .25;
    cam(k, [lerp(-1.5, -.3, a), 3.15, 10.6], [lerp(-1.2, 0, a), 2.35, 0],
      [lerp(-.7, .25, a), 2.95, 9.7], [lerp(-.5, .2, a), 2.3, 0]);
  },
  clay_machine_two(t, k, lt, s, A, B) { // eye-level depan mesin, pan lateral
    only([A, B]); place(A, -1.45, .35, .3); place(B, 1.45, .1, -.3);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .35; B.headG.rotation.y = -.35;
    uniformBundle.visible = true;
    uniformBundle.position.set(A.root.position.x + .3, 1.42, A.root.position.z + .55);
    uniformBundle.rotation.y = .3;
    cam(k, [-.85, 3.0, 10.1], [-.35, 2.35, 0], [.75, 2.9, 9.6], [.3, 2.32, 0]);
  },
  clay_machine_ecu(t, k, lt, s) { // insert ECU mesin nomor tiga
    only([]);
    cam(k, [.55, 2.35, 4.6], [0, 1.55, -2.2], [.18, 2.1, 3.35], [0, 1.5, -2.2]);
  },
  clay_reaction_cu(t, k, lt, s, A, B) { // close-up ekspresi Dimas
    const F = cast[s.focus ?? 1] || B;
    only([F]); place(F, .1, .3, -.14); listen(F, t, 1);
    cam(k, [.75, 3.2, 7.3], [.05, 2.7, 0], [.3, 3.02, 5.95], [.05, 2.66, 0]);
  },
  clay_phone_show(t, k, lt, s, A, B) { // over-shoulder -> push ke layar HP beranimasi
    only([A, B]);
    place(A, -1.65, 2.35, Math.PI - .32); // bahu Bu Rani foreground
    listen(A, t, 0); A.headG.rotation.y = -.25; A.headG.rotation.x = .18;
    place(B, .95, -.15, -.3); listen(B, t, 2); B.headG.rotation.y = -.3; B.headG.rotation.x = .22;
    B.arms[0].rotation.set(-1.28, 0, -.22); // tangan memegang HP ke arah Bu Rani/kamera
    B.arms[1].rotation.set(-.55 - beat(t, 2) * .3, 0, .3);
    phoneLive.visible = true;
    phoneLive.position.set(.28, 2.32 + Math.sin(t * 2.2) * .025, .78);
    phoneLive.rotation.set(-.06 + Math.sin(t * 1.7) * .025, -.34 + Math.sin(t * 1.3) * .04, .03);
    phoneLive.scale.setScalar(1.28);
    drawPhoneScreen(lt);
    const a = smooth(clamp((lt - .55) / 1.7));
    cam(k, [-.75, 3.45, 8.9], [.35, 2.5, 0],
      [lerp(-.35, .05, a), lerp(3.3, 2.95, a), lerp(8.2, 5.15, a)],
      [lerp(.3, .28, a), lerp(2.48, 2.34, a), .4]);
  },
  clay_think_cu(t, k, lt, s, A, B) { // Bu Rani mikir, kamera arc pelan, celengan terlihat
    only([A, B]); place(A, -.35, .25, .18); place(B, 2.3, -.9, -.45);
    idle(A, t, 0); A.headG.rotation.x = .3; A.headG.rotation.y = .42; A.headG.rotation.z = .1;
    A.arms[0].rotation.set(-.95, 0, -.28); A.arms[1].rotation.set(-.7 - beat(t, 1) * .25, 0, .3);
    listen(B, t, 2); B.headG.rotation.y = -.42;
    table.visible = true; table.position.set(.75, 0, 1.05); table.rotation.y = -.1; table.scale.setScalar(1.05);
    piggyProp.visible = true; piggyProp.position.set(.75, 1.16, 1.05); piggyProp.rotation.y = -.5;
    cam(k, [1.05, 3.2, 7.2], [-.3, 2.62, 0], [-1.0, 3.05, 6.7], [-.3, 2.6, 0]);
  },
  clay_fold_wide(t, k, lt, s, A, B) { // area lipat eye-level, pan menyusuri meja
    only([A, B]); place(A, -.85, .55, .28); place(B, 1.85, -.55, -.4);
    listen(A, t, 0); listen(B, t, 2); B.headG.rotation.y = -.4;
    cam(k, [-1.25, 3.25, 10.9], [-.7, 2.3, 0], [.95, 3.05, 10.2], [.45, 2.28, 0]);
  },
  clay_coin_insert(t, k, lt, s, A, B) { // medium close aksi ambil koin celengan
    only([A, B]); place(A, -.75, .35, .3); place(B, 1.85, -.65, -.42);
    listen(A, t, 0); listen(B, t, 2); B.headG.rotation.y = -.42;
    table.visible = true; table.position.set(.35, 0, 1.1); table.rotation.y = .05; table.scale.setScalar(1.12);
    piggyProp.visible = true; piggyProp.position.set(.1, 1.23, 1.1); piggyProp.rotation.y = -.45;
    jarProp.visible = true; jarProp.position.set(.72, 1.23, 1.05); jarProp.scale.setScalar(.82);
    cam(k, [-1.15, 3.15, 8.6], [-.45, 2.45, 0], [-.55, 2.95, 7.15], [-.35, 2.4, 0]);
  },
  clay_machine_wide(t, k, lt, s, A, B) { // pull-back reveal mesin berputar + dua tokoh lega
    only([A, B]); place(A, -2.05, .3, .38); place(B, 2.05, .05, -.38);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .45; B.headG.rotation.y = -.45;
    cam(k, [0, 3.05, 8.4], [0, 2.3, 0], [-.25, 3.55, 11.7], [0, 2.25, 0]);
  },
  clay_thanks_two(t, k, lt, s, A, B) { // two-shot pintu, push-in hangat
    only([A, B]); place(A, -1.35, .35, .3); place(B, 1.35, .1, -.3);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .36; B.headG.rotation.y = -.36;
    cam(k, [.45, 3.1, 10.3], [0, 2.38, 0], [-.2, 2.95, 9.0], [0, 2.34, 0]);
  },
  clay_smile_cu(t, k, lt, s, A, B) { // close-up senyum Bu Rani
    const F = cast[s.focus ?? 0] || A;
    only([F]); place(F, 0, .3, .1); listen(F, t, 0);
    cam(k, [-.65, 3.18, 7.15], [0, 2.72, 0], [-.2, 3.0, 5.85], [0, 2.68, 0]);
  },
  clay_hero_low(t, k, lt, s, A, B) { // low angle hero Bu Rani di gang berlampu
    only([A, B]); place(A, -.8, .45, .18); place(B, 1.55, -.35, -.35);
    listen(A, t, 0); A.headG.rotation.x = -.08;
    listen(B, t, 2); B.headG.rotation.y = -.4;
    cam(k, [-.55, 1.35, 9.6], [-.25, 2.75, 0], [-.3, 1.55, 8.55], [-.2, 2.78, 0]);
  },
  clay_morning_walk(t, k, lt, s, A, B) { // jalan pagi, kamera track mundur
    only([A, B]);
    const a = smooth(clamp(lt / 2.5));
    place(A, lerp(-2.85, -1.0, a), lerp(-.5, .85, a), lerp(.95, .35, a));
    if (a < 1) walkPose(A, t, 0, 1); else listen(A, t, 0);
    A.headG.rotation.y = .32;
    place(B, 2.65, -1.05, -.45); listen(B, t, 2); B.headG.rotation.y = -.45;
    threeCoins.visible = a > .72;
    threeCoins.position.set(A.root.position.x + .42, 1.78, A.root.position.z + .55);
    threeCoins.scale.setScalar(.8);
    cam(k, [lerp(-1.7, -.55, a), 3.2, 10.9], [lerp(-1.5, -.2, a), 2.35, 0],
      [lerp(-1.0, .15, a), 3.0, 10.0], [lerp(-.8, .35, a), 2.32, 0]);
  },
  clay_coins_cu(t, k, lt, s, A, B) { // Dimas menghitung tiga koin, tilt-down ringan (bukan bird)
    only([A, B]); place(A, -.7, .3, .28); place(B, 1.75, -.6, -.4);
    listen(A, t, 0); listen(B, t, 2); B.headG.rotation.y = -.42;
    table.visible = true; table.position.set(.05, 0, 1.25); table.rotation.y = -.05; table.scale.setScalar(1.18);
    threeCoins.visible = true; threeCoins.position.set(.05, 1.3, 1.25); threeCoins.rotation.y = -.15;
    cam(k, [-.85, 3.65, 8.3], [-.3, 2.35, 0], [-.45, 3.25, 7.0], [-.25, 2.3, 0]);
  },
  clay_jar_two(t, k, lt, s, A, B) { // Dimas menunjuk toples, pan ke Bu Rani
    only([A, B]); place(A, -1.45, .35, .32); place(B, 1.45, .05, -.32);
    listen(A, t, 0); listen(B, t, 2);
    A.headG.rotation.y = .38; B.headG.rotation.y = -.38;
    table.visible = true; table.position.set(0, 0, 1.25); table.rotation.y = 0; table.scale.setScalar(1.15);
    jarProp.visible = true; jarProp.position.set(0, 1.27, 1.25);
    cam(k, [.8, 3.05, 10.0], [.35, 2.35, 0], [-.7, 2.92, 9.35], [-.3, 2.32, 0]);
  },
  clay_jar_wide(t, k, lt, s, A, B) { // pull-back toples di kasir + tokoh
    only([A, B, cast[2]]); place(A, -1.85, .3, .35); place(B, .15, -.25, -.05); place(cast[2], 1.95, .2, -.35);
    listen(A, t, 0); listen(B, t, 2); listen(cast[2], t, 4);
    A.headG.rotation.y = .4; cast[2].headG.rotation.y = -.4;
    table.visible = true; table.position.set(.95, 0, 1.35); table.rotation.y = -.08; table.scale.setScalar(1.1);
    jarProp.visible = true; jarProp.position.set(.95, 1.22, 1.35);
    cam(k, [0, 3.0, 8.7], [0, 2.35, 0], [.2, 3.5, 11.9], [0, 2.3, 0]);
  },
  clay_group_lipat(t, k, lt, s) { // grup area lipat, push-in
    const xs = [-2.0, 0, 2.0];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.15 : .3, (i - 1) * -.12); listen(c, t, i * 1.7); });
    cam(k, [-.5, 3.45, 12.2], [0, 2.45, 0], [.2, 3.2, 10.9], [0, 2.4, 0]);
  },
  clay_group_kasir(t, k, lt, s) { // grup kasir tepuk tangan, pan
    const xs = [-2.0, 0, 2.0];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.2 : .3, (i - 1) * -.1); listen(c, t, i * 1.6); });
    cam(k, [.85, 3.4, 12.0], [.3, 2.45, 0], [-.6, 3.2, 11.2], [-.2, 2.42, 0]);
  },
  clay_closing_gang(t, k, lt, s) { // grup depan laundry malam, push-in
    const xs = [-2.0, 0, 2.0];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.3 : .15, (i - 1) * -.1); listen(c, t, i * 1.5); });
    cam(k, [0, 3.35, 12.3], [0, 2.5, 0], [0, 3.1, 10.6], [0, 2.45, 0]);
  },
  clay_closing_pull(t, k, lt, s) { // pull-back reveal gang + sign, semua melambai
    const xs = [-2.0, 0, 2.0];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.35 : .1, (i - 1) * -.08); wave(c, t, i * 1.4); });
    cam(k, [0, 3.15, 10.4], [0, 2.55, 0], [.3, 4.15, 14.2], [0, 2.6, -.6]);
  },
});


// ================= EP155_AMPLP: 8 latar office Balikpapan sore + envelope 3 state =================
// Staging Clara-Vale v2: fg/mg/bg berlapis, lighting hangat malam ember,
// kamera medium-close push-in + roll kecil, lantai gelap hangat (bukan salju).
function glow155(g, x, y, z, r, col, op = .18) {
  const h = sph(g, x, y, z, r, col, 1, 1, .45);
  h.material = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op });
  envAnim(t => { const s = 1 + Math.sin(t * 2.6 + x) * .07; h.scale.set(s, s, .45); });
  return h;
}
function dust155(g, x, y, z, n = 9) { // debu halus diterpa cahaya amber (primitif engine)
  for (let i = 0; i < n; i++) {
    const d = sph(g, x + (i % 3 - 1) * .55, y + (i % 4) * .34, z + (i % 2) * .3,
      .035, '#ffe9a8');
    d.material = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .55 });
    envAnim(t => {
      d.position.x = x + (i % 3 - 1) * .55 + Math.sin(t * .7 + i * 1.7) * .22;
      d.position.y = y + (i % 4) * .34 + Math.sin(t * .55 + i * 2.3) * .16;
      d.material.opacity = .3 + .3 * Math.abs(Math.sin(t * .9 + i));
    });
  }
}
function fileStack155(g, x, y, z, cols, w = .82) {
  cols.forEach((c, i) => {
    const f = rbox(g, x + (i % 2 ? .035 : -.035), y + .09 + i * .17, z, w, .16, .6, c, .035);
    f.rotation.y = (i % 2 ? 1 : -1) * .06;
    rbox(g, x, y + .09 + i * .17, z + .31, w * .7, .07, .02, '#fff8e7', .01);
  });
}
function binderShelf155(g, x, z, w = 2.5) {
  for (const s of [-1, 1]) rbox(g, x + s * w / 2, 1.8, z, .15, 3.6, .66, '#4e3d2f', .05);
  const cols = ['#7f1d2d', '#b45309', '#155e75', '#3f6212', '#713f12', '#9a3412'];
  [0.32, 1.42, 2.52, 3.55].forEach((y, r) => {
    rbox(g, x, y, z, w + .24, .12, .74, '#6b5138', .04);
    if (r < 3) for (let i = 0; i < 7; i++) {
      const b = rbox(g, x - w / 2 + .28 + i * (w - .5) / 6, y + .52, z,
        .26, .92, .5, cols[(i + r * 2) % cols.length], .03);
      b.rotation.z = (i === 6 ? -.09 : 0);
      rbox(g, x - w / 2 + .28 + i * (w - .5) / 6, y + .78, z + .26, .17, .2, .02, '#fff8e7', .01);
    }
  });
}
function deskLamp155(g, x, y, z, ph = 0) {
  cyl(g, x, y + .05, z, .2, .09, '#263238');
  tube(g, [x, y + .08, z], [x + .22, y + .62, z + .08], .04, mat('#263238', .5));
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.3, .34, 22, 1, true), mat('#b45309', .6));
  sh.position.set(x + .3, y + .72, z + .1); sh.rotation.z = -.5; sh.castShadow = true; g.add(sh);
  const bulb = sph(g, x + .38, y + .62, z + .12, .11, '#ffe9a8');
  bulb.material = glowMat('#ffe9a8');
  glow155(g, x + .4, y + .62, z + .16, .42, '#ffd98a', .22);
}
function mug155(g, x, y, z, c = '#d90429') {
  cyl(g, x, y + .16, z, .15, .32, c);
  cyl(g, x, y + .31, z, .13, .03, '#5b3a29');
  const h = new THREE.Mesh(new THREE.TorusGeometry(.11, .032, 8, 20), mat(c, .6));
  h.position.set(x + .17, y + .17, z); g.add(h);
  const st = sph(g, x, y + .48, z, .07, '#ffffff', .7, 1.5, .7);
  st.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .4 });
  envAnim(t => { st.position.y = y + .45 + (t % 1.5) * .18; st.material.opacity = .42 - (t % 1.5) * .24; });
}
function monitor155(g, x, y, z, ry = 0) {
  const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; g.add(m);
  rbox(m, 0, .62, 0, 1.28, .82, .08, '#17202a', .04);
  const scr = rbox(m, 0, .62, .05, 1.14, .68, .03, '#bfe9ff', .02);
  scr.material = glowMat('#cfe8f5');
  for (let i = 0; i < 4; i++) rbox(m, -.22 + (i % 2) * .18, .86 - i * .16, .075,
    .62 - (i % 2) * .2, .07, .015, i === 1 ? '#f2c531' : '#7d93a8', .01);
  cyl(m, 0, .14, -.05, .06, .3, '#263238');
  rbox(m, 0, .03, 0, .62, .06, .42, '#263238', .02);
  const kb = rbox(m, 0, .045, .52, 1.0, .07, .36, '#374151', .025); kb.rotation.x = .06;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++)
    rbox(m, -.42 + i * .12, .09, .42 + r * .11, .085, .025, .07, '#e8edf2', .008);
  return m;
}
function officeDesk155(g, x, z, w = 3.2, ry = 0, col = '#7c5228') {
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
  rbox(d, 0, 1.12, 0, w, .15, 1.35, col, .05);
  rbox(d, 0, 1.22, 0, w + .08, .06, 1.42, shade(col, 1.22), .025);
  for (const s of [-1, 1]) rbox(d, s * (w / 2 - .32), .54, 0, .52, 1.08, 1.12, shade(col, .82), .05);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    rbox(d, s * (w / 2 - .32), .78 - i * .42, .58, .4, .3, .04, shade(col, 1.05), .02);
    sph(d, s * (w / 2 - .32), .78 - i * .42, .62, .045, '#f2c531');
  }
  return d;
}
function officeChair155(g, x, z, ry = 0, c = '#374151') {
  const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry; g.add(ch);
  const seat = rbox(ch, 0, .78, 0, .98, .18, .92, c, .08);
  const back = rbox(ch, 0, 1.62, -.46, .94, 1.35, .16, c, .09); back.rotation.x = -.1;
  rbox(ch, 0, 1.78, -.38, .66, .5, .07, shade(c, 1.25), .05).rotation.x = -.1;
  for (const s of [-1, 1]) {
    tube(ch, [s * .52, .82, -.3], [s * .56, 1.12, -.28], .045, mat('#263238', .5));
    rbox(ch, s * .57, 1.15, .02, .13, .08, .72, '#263238', .035);
  }
  cyl(ch, 0, .42, 0, .07, .62, '#9fb3c4');
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    tube(ch, [0, .14, 0], [Math.cos(a) * .52, .1, Math.sin(a) * .52], .04, mat('#263238', .5));
    sph(ch, Math.cos(a) * .56, .09, Math.sin(a) * .56, .09, '#17202a');
  }
  return ch;
}
function amberWindow155(g, x, y, z, w = 3.4, h = 3.6, city = true) {
  rbox(g, x, y, z - .06, w + .24, h + .24, .14, '#4e3d2f', .05);
  const sky = rbox(g, x, y, z, w, h, .06, '#f7a54b', .03);
  sky.material = glowMat('#f2a65a');
  const sun = sph(g, x + w * .26, y + h * .22, z + .05, .42, '#ffe9a8', 1, 1, .25);
  sun.material = glowMat('#ffe9a8');
  glow155(g, x + w * .26, y + h * .22, z + .1, .85, '#ffd98a', .3);
  if (city) for (const [dx, bh, c] of [[-.38, .52, '#7c4a2d'], [-.16, .72, '#6b3f27'],
      [.08, .44, '#8a5a33'], [.3, .62, '#5f3a24'], [.44, .38, '#7c4a2d']]) {
    rbox(g, x + dx * w, y - h / 2 + bh * h / 2, z + .05, w * .17, bh * h, .05, c, .02);
    for (let r = 0; r < 4; r++) {
      const wn = rbox(g, x + dx * w, y - h / 2 + .3 + r * bh * h / 4.4, z + .09,
        .14, .17, .02, '#ffe9a8', .01);
      wn.material = glowMat('#ffe9a8');
    }
  }
  for (const s of [-1, 0, 1]) rbox(g, x + s * w / 3, y, z + .07, .09, h, .05, '#4e3d2f', .02);
  rbox(g, x, y, z + .07, w, .09, .05, '#4e3d2f', .02);
  // tirai venetian separuh di sisi atas
  for (let i = 0; i < 5; i++) {
    const sl = rbox(g, x, y + h / 2 - .22 - i * .17, z + .14, w * .96, .11, .04, '#e8dcc8', .02);
    sl.rotation.x = .55;
  }
}
function glassPanel155(g, x, y, z, w, h, ry = 0) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p);
  const gl = rbox(p, 0, 0, 0, w, h, .05, '#bfe9ff', .02);
  gl.material = new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: .16 });
  for (const s of [-1, 1]) rbox(p, s * w / 2, 0, 0, .11, h + .1, .1, '#9fb3c4', .03);
  rbox(p, 0, h / 2, 0, w + .1, .11, .1, '#9fb3c4', .03);
  rbox(p, 0, -h / 2, 0, w + .1, .11, .1, '#9fb3c4', .03);
  rbox(p, 0, 0, 0, .07, h, .07, '#9fb3c4', .02);
  const shine = rbox(p, -w * .22, .2, .045, .16, h * .72, .015, '#ffffff', .01);
  shine.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28 });
  shine.rotation.z = .22;
  return p;
}
function snakePlant155(g, x, z, s = 1) {
  cyl(g, x, .34 * s, z, .42 * s, .68 * s, '#7c4a2d');
  cyl(g, x, .7 * s, z, .46 * s, .1 * s, '#9a3412');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9 - .5) * 1.5;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.11 * s, (1.25 + (i % 3) * .3) * s, 8),
      mat(i % 2 ? '#1d7a4f' : '#25a05e', .8));
    leaf.position.set(x + Math.sin(a) * .3 * s, (1.3 + (i % 3) * .15) * s, z + (i % 2 - .5) * .24 * s);
    leaf.rotation.z = -a * .42; leaf.scale.z = .42; leaf.castShadow = true; g.add(leaf);
  }
}
function mailBasket155(g, x, y, z) {
  const b = new THREE.Group(); b.position.set(x, y, z); g.add(b);
  rbox(b, 0, .06, 0, 1.05, .1, .72, '#5b6b7a', .03);
  for (let i = 0; i < 5; i++) {
    rbox(b, -.48 + i * .24, .34, .36, .07, .62, .05, '#7d93a8', .02);
    rbox(b, -.48 + i * .24, .34, -.36, .07, .62, .05, '#7d93a8', .02);
  }
  rbox(b, 0, .64, .36, 1.08, .08, .06, '#9fb3c4', .02);
  rbox(b, 0, .64, -.36, 1.08, .08, .06, '#9fb3c4', .02);
  fileStack155(b, -.16, .1, 0, ['#e8dcc8', '#f2c531', '#b45309'], .72);
  const env = rbox(b, .3, .52, .08, .58, .42, .06, '#c98a4b', .025); env.rotation.z = .18;
}
{ // MEJA MANAJER: sore amber, kursi kosong, amplop di bawah kursi
  const g = locGroup('meja_manajer');
  floorTiles(g, '#8a6a48', '#75563a', 7);
  backWall(g, '#d9a05b', '#7f1d2d');
  board(g, -.35, 5.55, -3.05, 4.0, .92, 'KANTOR MAJU BALIKPAPAN', [], '#173f67', '#ffffff', '#ffd23f');
  amberWindow155(g, 3.55, 3.35, -3.12, 3.1, 3.7);
  const d = officeDesk155(g, -3.35, -1.55, 3.3, .1);
  monitor155(g, -3.75, 1.25, -1.85, .22);
  fileStack155(g, -2.35, 1.25, -1.35, ['#7f1d2d', '#b45309', '#e8dcc8']);
  deskLamp155(g, -4.55, 1.25, -1.25, .4);
  mug155(g, -2.85, 1.25, -1.05, '#155e75');
  officeChair155(g, .62, .28, -.32, '#4a2c3a'); // kursi manajer kosong (mg)
  officeChair155(g, -1.85, -.95, .5, '#374151');
  binderShelf155(g, 5.15, -2.0, 2.1);
  snakePlant155(g, -2.35, 2.75, 1.05); // fg kiri
  const fg = officeDesk155(g, 2.65, 3.15, 2.1, -.22, '#6b4a33'); // fg meja sudut
  fileStack155(g, 2.45, 1.25, 3.05, ['#b45309', '#e8dcc8', '#7f1d2d'], .9);
  mug155(g, 3.25, 1.25, 3.35, '#d90429');
  hangLamp(g, -.6, 4.5, .5, .8); glow155(g, -.6, 4.45, .55, 1.05, '#ffd98a', .15);
  dust155(g, 1.7, 2.2, -1.2, 8);
}
{ // KUBIKEL RAMA: biru-abu redup, lampu meja hangat, sekat kaca buram
  const g = locGroup('kubikel_rama');
  floorTiles(g, '#7a7264', '#665e52', 7);
  backWall(g, '#93a7b8', '#b45309');
  board(g, -.25, 5.6, -3.05, 3.95, .9, 'DIVISI OPERASIONAL', [], '#173f67', '#ffffff', '#ffd23f');
  glassPanel155(g, -3.7, 2.35, -1.2, 2.6, 4.3, .5);
  glassPanel155(g, 3.85, 2.35, -1.35, 2.5, 4.3, -.5);
  const d = officeDesk155(g, -2.75, -1.5, 3.4, .14, '#5f4b3a');
  monitor155(g, -3.25, 1.25, -1.8, .3);
  fileStack155(g, -1.75, 1.25, -1.25, ['#155e75', '#e8dcc8', '#b45309', '#7f1d2d']);
  deskLamp155(g, -4.25, 1.25, -1.1, 1.6);
  officeChair155(g, -2.45, -.15, .35, '#263238');
  binderShelf155(g, 4.9, -2.05, 2.3);
  const d2 = officeDesk155(g, 3.15, -1.35, 2.7, -.18, '#54483c');
  monitor155(g, 3.45, 1.25, -1.65, -.25);
  fileStack155(g, 2.35, 1.25, -1.1, ['#3f6212', '#e8dcc8']);
  // fg: tepi meja + cangkir + lampu kecil
  rbox(g, -2.55, .95, 3.05, 2.3, .14, 1.15, '#6b5138', .05);
  rbox(g, -3.35, .46, 3.05, .18, .92, .95, '#4e3d2f', .04);
  mug155(g, -2.15, 1.02, 3.2, '#b45309');
  fileStack155(g, -3.05, 1.02, 2.95, ['#e8dcc8', '#155e75'], .78);
  snakePlant155(g, 2.5, 2.8, .95);
  hangLamp(g, 1.15, 4.55, -.5, 2.2); glow155(g, 1.15, 4.5, -.45, .9, '#ffd98a', .13);
  dust155(g, -.8, 2.4, -.8, 7);
}
{ // KORIDOR KACA: lorong biru-abu, pilar aluminium fg, lidah mertua
  const g = locGroup('koridor_kaca');
  floorTiles(g, '#7a6248', '#66503a', 7);
  backWall(g, '#86a3b8', '#b45309');
  board(g, 0, 5.6, -3.05, 3.7, .9, 'KORIDOR BARAT', [], '#173f67', '#ffffff', '#ffd23f');
  glassPanel155(g, -3.55, 2.4, -1.5, 3.0, 4.4, .42);
  glassPanel155(g, 3.65, 2.4, -1.6, 2.9, 4.4, -.42);
  amberWindow155(g, 0, 3.15, -3.14, 2.7, 3.3, false);
  for (const x of [-2.15, 2.15]) { // pintu ruang staf
    rbox(g, x, 2.0, -3.18, 1.35, 4.0, .12, '#4e3d2f', .05);
    const gl = rbox(g, x, 2.75, -3.1, .95, 2.1, .05, '#ffe9c9', .03);
    gl.material = new THREE.MeshBasicMaterial({ color: '#ffe9c9', transparent: true, opacity: .75 });
    sph(g, x + .48, 1.95, -3.02, .06, '#f2c531');
  }
  for (let i = 0; i < 5; i++) { // marka lantai amber memantul
    const m = rbox(g, 0, .035, 2.5 - i * 1.25, 2.5 - i * .22, .045, .3, '#c98a4b', .02);
    m.material = new THREE.MeshBasicMaterial({ color: '#c98a4b', transparent: true, opacity: .5 - i * .06 });
  }
  snakePlant155(g, -2.3, 2.75, 1.15); // fg kiri
  rbox(g, 2.42, 2.5, 2.85, .34, 5.0, .34, '#9fb3c4', .05); // pilar aluminium fg kanan
  rbox(g, 2.42, 4.85, 2.85, .5, .22, .5, '#7d93a8', .04);
  hangLamp(g, -1.5, 4.6, .6, .2); hangLamp(g, 1.6, 4.6, -.9, 2.8);
  glow155(g, 0, 4.45, .2, 1.15, '#ffd98a', .12);
}
{ // RUANG RAPAT: meja panjang amber, jam, jendela sore emas
  const g = locGroup('ruang_rapat');
  floorTiles(g, '#8a6238', '#75502e', 7);
  backWall(g, '#e0aa62', '#7f1d2d');
  board(g, .55, 5.6, -3.05, 3.0, .9, 'RUANG RAPAT', [], '#7f1d2d', '#ffffff', '#ffd23f');
  amberWindow155(g, -3.6, 3.3, -3.12, 3.0, 3.7);
  clockWall(g, 4.35, 4.45, -3.08, 4);
  const t = officeDesk155(g, 0, -1.75, 5.6, 0, '#7c5228');
  fileStack155(g, -2.15, 1.25, -1.7, ['#e8dcc8', '#155e75']);
  fileStack155(g, 2.25, 1.25, -1.8, ['#7f1d2d', '#e8dcc8']);
  mug155(g, -1.25, 1.25, -1.45, '#155e75'); mug155(g, 1.45, 1.25, -1.5, '#b45309');
  cyl(g, .85, 1.42, -1.55, .13, .34, '#263238'); // tempat pulpen
  for (let i = 0; i < 4; i++) tube(g, [.8 + i * .045, 1.5, -1.55], [.74 + i * .07, 1.92, -1.5],
    .022, mat(['#d90429', '#155e75', '#f2c531', '#3f6212'][i], .5));
  officeChair155(g, -2.5, -.55, .35, '#374151');
  officeChair155(g, 2.55, -.6, -.35, '#4a2c3a');
  officeChair155(g, .1, -2.85, Math.PI, '#263238');
  // fg: tatakan kayu + pulpen di tepi bawah frame
  rbox(g, -2.35, .82, 3.15, 1.7, .13, .95, '#8a5a33', .05);
  rbox(g, -2.95, .4, 3.15, .16, .82, .8, '#5f3a24', .04);
  tube(g, [-2.7, .95, 3.3], [-2.05, .95, 3.05], .035, mat('#d90429', .5));
  mug155(g, -2.0, .89, 3.35, '#7f1d2d');
  snakePlant155(g, 2.5, 2.8, .9);
  hangLamp(g, .4, 4.55, .3, 1.1); glow155(g, .4, 4.5, .35, 1.1, '#ffd98a', .16);
  dust155(g, -1.6, 2.5, -1.4, 8);
}
{ // PANTRY SORE: termos + teh hangat fg, tirai venetian
  const g = locGroup('pantry_sore');
  floorTiles(g, '#7d6a52', '#6a5942', 7);
  backWall(g, '#a8b8a8', '#b45309');
  board(g, -1.25, 5.6, -3.05, 3.05, .9, 'AREA REHAT', [], '#0f766e', '#ffffff', '#ffd23f');
  amberWindow155(g, 3.35, 3.35, -3.12, 3.0, 3.6, false);
  const counter = officeDesk155(g, -3.1, -1.6, 3.6, .08, '#6b5138');
  const thermos = cyl(g, -3.85, 1.62, -1.7, .24, .78, '#c7d2dc');
  cyl(g, -3.85, 2.06, -1.7, .17, .14, '#d90429');
  mug155(g, -3.15, 1.25, -1.35, '#0f766e'); mug155(g, -2.55, 1.25, -1.75, '#f2c531');
  binderShelf155(g, 5.0, -2.0, 2.0);
  const small = officeDesk155(g, 1.95, -1.15, 2.2, -.2, '#7c5228');
  officeChair155(g, 1.35, .05, .55, '#374151');
  officeChair155(g, -1.95, -.7, -.4, '#4a2c3a');
  // fg termos + gelas teh
  rbox(g, 2.45, .88, 3.1, 1.8, .14, 1.0, '#8a5a33', .05);
  rbox(g, 3.1, .44, 3.1, .16, .88, .85, '#5f3a24', .04);
  cyl(g, 2.75, 1.32, 3.05, .2, .72, '#9fb3c4');
  cyl(g, 2.75, 1.72, 3.05, .14, .12, '#b45309');
  mug155(g, 2.15, .95, 3.3, '#d90429');
  snakePlant155(g, -2.45, 2.8, 1.0);
  hangLamp(g, -.4, 4.55, .2, 2.6); glow155(g, -.4, 4.5, .25, .95, '#ffd98a', .15);
}
{ // SEKAT ALDI: kaca transparan, rak arsip, keranjang surat fg
  const g = locGroup('sekat_aldi');
  floorTiles(g, '#7d6850', '#6a5740', 7);
  backWall(g, '#8fb0c0', '#155e75');
  board(g, -1.45, 5.6, -3.05, 2.95, .9, 'MEJA REKAN', [], '#155e75', '#ffffff', '#ffd23f');
  binderShelf155(g, -4.55, -2.05, 2.5);
  binderShelf155(g, 4.75, -2.05, 2.3);
  const d = officeDesk155(g, 1.55, -2.15, 3.4, 0, '#5f4b3a');
  monitor155(g, 1.15, 1.25, -2.4, .12);
  fileStack155(g, 2.55, 1.25, -2.0, ['#b45309', '#e8dcc8', '#155e75']);
  deskLamp155(g, .35, 1.25, -2.05, .9);
  glassPanel155(g, 1.35, 2.45, -.85, 3.1, 4.5); // sekat kaca Aldi di belakangnya
  officeChair155(g, -2.7, -.85, .5, '#374151');
  // fg paket berkas + keranjang surat
  rbox(g, -2.5, .55, 2.95, 1.35, 1.1, .95, '#b07a45', .06);
  rbox(g, -2.5, 1.13, 2.95, 1.42, .09, 1.0, '#c98a4b', .03);
  tube(g, [-3.05, 1.18, 2.6], [-1.95, 1.18, 3.3], .03, mat('#7f1d2d', .6));
  mailBasket155(g, 2.5, .72, 3.0);
  rbox(g, 2.5, .36, 3.0, 1.25, .72, .9, '#6b5138', .05);
  hangLamp(g, -.7, 4.55, .4, 1.9); glow155(g, -.7, 4.5, .45, .95, '#ffd98a', .14);
}
{ // SUDUT JENDELA (payoff): meja baru, siluet kota senja Balikpapan
  const g = locGroup('sudut_jendela');
  floorTiles(g, '#8a6238', '#75502e', 7);
  backWall(g, '#e8b06a', '#7f1d2d');
  board(g, 1.55, 5.65, -3.05, 2.4, .88, 'TIM BARU', [], '#0f766e', '#ffffff', '#ffd23f');
  amberWindow155(g, -1.55, 3.35, -3.12, 4.6, 3.9);
  const d = officeDesk155(g, -.35, -1.85, 3.9, 0, '#7c5228');
  monitor155(g, -1.55, 1.25, -2.1, .2);
  fileStack155(g, 1.05, 1.25, -1.95, ['#0f766e', '#f2c531', '#e8dcc8']);
  deskLamp155(g, -2.35, 1.25, -1.75, .2);
  mug155(g, .35, 1.25, -1.55, '#d90429');
  officeChair155(g, 2.35, -.7, -.3, '#374151');
  binderShelf155(g, 4.95, -2.05, 2.2);
  snakePlant155(g, -2.45, 2.75, 1.05); // fg tanaman
  rbox(g, 2.55, .9, 3.05, 1.65, .14, .95, '#8a5a33', .05); // fg tepi meja
  rbox(g, 3.15, .45, 3.05, .16, .9, .8, '#5f3a24', .04);
  mug155(g, 2.35, .97, 3.25, '#0f766e');
  fileStack155(g, 2.85, .97, 2.9, ['#f2c531', '#e8dcc8'], .72);
  hangLamp(g, 1.5, 4.55, .3, 3.0); glow155(g, 1.5, 4.5, .35, 1.15, '#ffd98a', .18);
  dust155(g, -.9, 2.6, -1.5, 10);
}
{ // LOBI SENJA (closing): pintu kaca amber, langit oranye Balikpapan
  const g = locGroup('lobi_senja');
  floorTiles(g, '#4e4038', '#41352e', 7);
  rbox(g, 0, 6, -4.3, 16, 12, .4, '#e8843c', .1); // langit senja oranye
  const sun = sph(g, -4.4, 6.3, -4.0, .66, '#ffe9a8', 1, 1, .25); sun.material = glowMat('#ffe9a8');
  glow155(g, -4.4, 6.3, -3.9, 1.35, '#ffd98a', .3);
  for (const [x, h, c] of [[-6.0, 3.9, '#8a5a33'], [6.0, 4.5, '#7c4a2d'], [4.7, 3.0, '#9a6b45']]) {
    rbox(g, x, h / 2, -3.75, 1.9, h, .55, c, .07);
    for (let r = 0; r < 3; r++) for (let cc = 0; cc < 2; cc++) {
      const wn = rbox(g, x - .42 + cc * .84, .95 + r * 1.05, -3.45, .52, .68, .05, '#ffe9a8', .03);
      wn.material = glowMat('#ffe9a8');
    }
  }
  rbox(g, 0, 2.75, -3.2, 6.4, 5.5, .35, '#e8dcc8', .08); // fasad kantor
  board(g, 0, 5.95, -2.98, 5.4, 1.35, 'KANTOR MAJU', ['BALIKPAPAN'], '#173f67', '#ffffff', '#ffd23f');
  for (const dx of [-1.35, 1.35]) { // pintu kaca utama
    rbox(g, dx, 2.15, -3.0, 2.15, 4.3, .14, '#4e3d2f', .05);
    const gl = rbox(g, dx, 2.15, -2.92, 1.9, 4.05, .06, '#ffe9c9', .03);
    gl.material = new THREE.MeshBasicMaterial({ color: '#ffdfae', transparent: true, opacity: .82 });
    rbox(g, dx + (dx < 0 ? .82 : -.82), 2.05, -2.84, .09, 1.15, .07, '#c7d2dc', .03);
  }
  rbox(g, 0, .05, 1.35, 2.7, .09, 1.35, '#7f1d2d', .03); // keset lobi
  rbox(g, 0, .11, 1.35, 2.3, .035, 1.0, '#b45309', .02);
  const rec = officeDesk155(g, -3.9, -1.35, 2.9, .25, '#6b5138');
  deskLamp155(g, -4.7, 1.25, -1.2, 1.2);
  snakePlant155(g, -2.5, 2.8, 1.1); // fg kiri
  snakePlant155(g, 2.55, 2.75, 1.0); // fg kanan
  hangLamp(g, -1.7, 4.7, .9, .5); hangLamp(g, 1.7, 4.7, .9, 2.4);
  glow155(g, 0, 4.6, .95, 1.25, '#ffd98a', .16);
  dust155(g, 0, 2.8, -.6, 7);
}
// ---- prop envelope 3 state: amplop kraft tebal bersegel merah bentuk nyata ----
function envelope155(state) {
  return mkProp(g => {
    const inner = new THREE.Group(); g.add(inner);
    const kraft = state === 'c' ? '#c98a4b' : '#b07a45';
    const dark = shade(kraft, .74), light = shade(kraft, 1.16);
    // badan amplop tebal
    rbox(inner, 0, .68, 0, 1.92, 1.28, .2, kraft, .045);
    rbox(inner, 0, .68, .105, 1.8, 1.16, .035, light, .03);
    // lipatan samping diagonal (garis lipat fisik)
    for (const s of [-1, 1]) {
      const fold = rbox(inner, s * .66, .58, .135, .82, .06, .03, dark, .02);
      fold.rotation.z = s * .62;
      const fold2 = rbox(inner, s * .72, .98, .135, .58, .05, .03, dark, .02);
      fold2.rotation.z = -s * .5;
    }
    rbox(inner, 0, .1, .13, 1.84, .07, .03, dark, .02); // lipatan bawah
    if (state === 'a') { // tertutup rapat: flap V turun + segel merah utuh
      const flapL = rbox(inner, -.47, .99, .14, 1.02, .34, .045, shade(kraft, .92), .03);
      flapL.rotation.z = -.36;
      const flapR = rbox(inner, .47, .99, .14, 1.02, .34, .045, shade(kraft, .92), .03);
      flapR.rotation.z = .36;
      const seal = cyl(inner, 0, .82, .17, .27, .09, '#c1121f'); seal.rotation.x = Math.PI / 2;
      const sealIn = cyl(inner, 0, .82, .22, .18, .05, '#e63946'); sealIn.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .028, 8, 26), mat('#f2c531', .4));
      ring.position.set(0, .82, .24); inner.add(ring);
      sph(inner, 0, .82, .26, .07, '#ffd23f', 1, 1, .5);
      board(inner, 0, .3, .16, 1.25, .4, 'RAHASIA!', [], '#c1121f', '#ffffff', '#ffd23f');
    } else if (state === 'b') { // segel terbelah, flap terbuka, kartu emas menyembul
      const flap = rbox(inner, 0, 1.52, -.1, 1.86, .62, .06, shade(kraft, .94), .03);
      flap.rotation.x = -.62;
      const card = rbox(inner, .08, 1.42, .02, 1.45, .78, .06, '#f2c531', .035);
      card.rotation.z = .05;
      rbox(inner, .08, 1.58, .06, 1.1, .12, .02, '#fff3c4', .01).rotation.z = .05;
      sph(inner, .08, 1.38, .07, .13, '#b45309', 1, 1, .4);
      for (const s of [-1, 1]) { // dua belahan segel merah
        const half = sph(inner, s * .17, .84, .18, .24, '#c1121f', .72, 1, .42);
        half.rotation.z = s * .35;
      }
      rbox(inner, 0, 1.3, .12, 1.84, .09, .04, dark, .02); // bibir amplop terbuka
      board(inner, 0, .3, .16, 1.25, .4, 'TERBUKA', [], '#b45309', '#ffffff', '#ffd23f');
    } else { // c: rapi tegak + kartu emas timbul di belakang
      const card = rbox(inner, .34, 1.5, -.14, 1.35, .95, .06, '#f2c531', .04);
      card.rotation.z = -.06;
      rbox(inner, .34, 1.72, -.1, 1.0, .14, .02, '#fff3c4', .01).rotation.z = -.06;
      sph(inner, .34, 1.42, -.09, .15, '#b45309', 1, 1, .4);
      const flapL = rbox(inner, -.47, .99, .14, 1.02, .34, .045, shade(kraft, .96), .03);
      flapL.rotation.z = -.36;
      const flapR = rbox(inner, .47, .99, .14, 1.02, .34, .045, shade(kraft, .96), .03);
      flapR.rotation.z = .36;
      const seal = cyl(inner, 0, .84, .17, .22, .09, '#c1121f'); seal.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.16, .026, 8, 26), mat('#f2c531', .4));
      ring.position.set(0, .84, .23); inner.add(ring);
      // pita emas kecil
      tube(inner, [-.55, 1.28, .15], [0, .98, .18], .035, mat('#f2c531', .5));
      tube(inner, [.55, 1.28, .15], [0, .98, .18], .035, mat('#f2c531', .5));
      board(inner, 0, .3, .16, 1.35, .42, 'PROMOSI!', [], '#0f766e', '#ffffff', '#7bf1a8');
    }
  });
}
const envA155 = envelope155('a'), envB155 = envelope155('b'), envC155 = envelope155('c');
STORY_PROPS.envelope = { g: envA155, cam: 5.6, h: 1.5, wide: .78 };
STORY_PROPS.envelope_a = { g: envA155, cam: 5.6, h: 1.5, wide: .78 };
STORY_PROPS.envelope_b = { g: envB155, cam: 5.6, h: 1.85, wide: .78 };
STORY_PROPS.envelope_c = { g: envC155, cam: 5.6, h: 2.0, wide: .78 };
PROPS.push(envA155, envB155, envC155);
function showEnv155(name, x, y, z, mul = 1, ry = .06) { return showStoryProp(name, x, y, z, mul, ry); }
// ---- tirai venetian foreground buat wipe-transitions (12 bilah) ----
function makeBlinds155() {
  const g = mkProp(gr => {
    for (let i = 0; i < 12; i++) {
      const sl = rbox(gr, 0, 4.55 - i * .38, 0, 3.9, .12, .045,
        i % 2 ? '#e8dcc8' : '#d9c9a8', .02);
      sl.userData.i = i;
    }
    for (const s of [-1.55, 1.55]) cyl(gr, s, 2.45, .05, .022, 4.5, '#8a5a33');
  });
  PROPS.push(g);
  return g;
}
const laptop155 = mkProp(g => { // laptop laporan: layar tabel + keyboard, di depan Rama mengetik
  rbox(g, 0, .06, .35, 1.55, .12, 1.0, '#374151', .04);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++)
    rbox(g, -.6 + c * .2, .14, .12 + r * .22, .15, .04, .16, '#e8dcc8', .02);
  const scr = rbox(g, 0, .78, -.22, 1.55, 1.35, .09, '#263238', .04); scr.rotation.x = -.14;
  const disp = rbox(g, 0, .78, -.16, 1.34, 1.14, .04, '#e9f6ef', .02); disp.rotation.x = -.14;
  disp.material = new THREE.MeshBasicMaterial({ color: '#e9f6ef' });
  for (let r = 0; r < 4; r++) { const bar = rbox(g, -.18 + (r % 2) * .12, 1.12 - r * .24, -.12, .85 - r * .1, .13, .03,
    ['#0f766e', '#f2c531', '#b45309', '#155e75'][r], .02); bar.rotation.x = -.14;
    bar.material = new THREE.MeshBasicMaterial({ color: ['#0f766e', '#f2c531', '#b45309', '#155e75'][r] }); }
  rbox(g, 0, -.28, .35, 2.3, .1, 1.5, '#7c5228', .04); // meja kecil penopang
});
PROPS.push(laptop155);
function showLaptop155(x, y, z, ry = .08) {
  laptop155.visible = true; laptop155.position.set(x, y, z);
  laptop155.rotation.set(0, ry, 0); laptop155.scale.setScalar(1);
}
const blindsRapat155 = makeBlinds155(), blindsJendela155 = makeBlinds155();
function showBlinds155(g, k) { // bilah berputar membuka cahaya amber (wipe-slice)
  const open = smooth(clamp(k / .30));
  g.visible = open < .98; g.position.set(open * 3.4, -.12, 4.35); g.rotation.set(0, 0, 0);
  g.children.forEach(sl => {
    if (sl.userData.i == null) return;
    const u = smooth(clamp(open * 1.5 - sl.userData.i * .045));
    sl.rotation.x = lerp(.12, 1.5, u); // tertutup -> terbuka miring
    sl.position.z = u * .12;
  });
}
// jeda redup amber cold open (tanpa black frame)
const amberDim155 = mkProp(g => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 16),
    new THREE.MeshBasicMaterial({ color: '#b45309', transparent: true, opacity: .13 }));
  p.position.set(0, 3, 0); g.add(p);
});
PROPS.push(amberDim155);
// ---- layar HP beranimasi EP155: pesan Bu Kartika + typing + balasan ----
function drawPhone155(lt) {
  const c = phoneCtx, W = 420, H = 760;
  c.fillStyle = '#e9f6ef'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#075e54'; c.fillRect(0, 0, W, 92);
  c.fillStyle = '#f2c531'; c.beginPath(); c.arc(52, 46, 30, 0, 7); c.fill();
  c.fillStyle = '#17202a'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 32px Arial'; c.fillText('K', 52, 48);
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '900 31px Arial';
  c.fillText('Bu Kartika', 98, 34);
  c.font = '700 23px Arial'; c.fillStyle = '#b9f5d2';
  c.fillText(lt > .65 && lt < 1.45 ? 'mengetik...' : 'online', 98, 66);
  c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '700 24px Arial';
  c.fillText('16:45', W - 22, 46);
  const bubble = (x, y, w, h, fill) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, 20); c.fill();
  };
  const pop = start => { const k = clamp((lt - start) / .3); return k * k * (3 - 2 * k); };
  let k = pop(.12); // pesan masuk Bu Kartika
  if (k > 0) {
    c.save(); c.translate(0, (1 - k) * 26); c.globalAlpha = k;
    bubble(24, 122, 322, 128, '#ffffff');
    c.fillStyle = '#17202a'; c.textAlign = 'left'; c.font = '700 29px Arial';
    c.fillText('Ke ruang rapat', 46, 158);
    c.fillText('sore ini ya, Rama', 46, 198);
    c.fillStyle = '#8a9a8e'; c.font = '700 21px Arial'; c.textAlign = 'right';
    c.fillText('16:45', 328, 232);
    c.restore();
  }
  if (lt > .65 && lt < 1.45) { // tiga titik mengetik
    bubble(24, 272, 118, 58, '#ffffff');
    for (let i = 0; i < 3; i++) {
      const dy = Math.abs(Math.sin(lt * 9 - i * 1.1)) * 9;
      c.fillStyle = '#8a9a8e'; c.beginPath(); c.arc(56 + i * 30, 306 - dy, 9, 0, 7); c.fill();
    }
  }
  k = pop(1.45); // balasan Rama terkirim
  if (k > 0) {
    c.save(); c.translate(0, (1 - k) * 26); c.globalAlpha = k;
    bubble(196, 272, 200, 84, '#d9fdd3');
    c.fillStyle = '#17202a'; c.textAlign = 'left'; c.font = '700 29px Arial';
    c.fillText('Siap, Bu', 220, 306);
    c.fillStyle = '#53bdeb'; c.font = '900 24px Arial'; c.textAlign = 'right';
    c.fillText(lt > 1.85 ? '✓✓' : '✓', 380, 338);
    c.restore();
  }
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(18, H - 78, W - 110, 56, 28); c.fill();
  c.fillStyle = '#8a9a8e'; c.textAlign = 'left'; c.font = '700 26px Arial';
  c.fillText('Ketik pesan', 42, H - 49);
  if (Math.floor(lt * 2.4) % 2 === 0) { c.fillStyle = '#075e54'; c.fillRect(196, H - 66, 4, 34); }
  c.fillStyle = '#25d366'; c.beginPath(); c.arc(W - 48, H - 50, 30, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 30px Arial';
  c.fillText('➤', W - 48, H - 48);
  phoneLiveTex.needsUpdate = true;
}
// ---- shot EP155 (Rama=0, Bu Kartika=1, Aldi=2) ----
Object.assign(SHOTS, {
  ep155_bird(t, k, lt, s) { // BIRD satu-satunya: cold open 1, envelope_a bawah kursi
    const R = cast[0]; only([R]); place(R, -1.55, .1, .48); listen(R, t, 0);
    R.headG.rotation.y = .52; R.headG.rotation.x = .34;
    showEnv155('envelope_a', .58, 0, .62, .92, .14);
    cam(k, [0, 11.6, 6.4], [0, .5, -.3], [.3, 6.4, 11.2], [.05, 1.85, -.2]);
  },
  ep155_ots_floor(t, k, lt, s) { // cold open 2: OTS bahu Rama menunduk ke lantai, roll 3°
    const R = cast[0]; only([R]);
    place(R, -1.36, 2.35, Math.PI - .34); listen(R, t, 0);
    R.headG.rotation.y = -.3; R.headG.rotation.x = .4;
    showEnv155('envelope_a', .55, 0, .95, .95, .1);
    cam(k, [-.55, 3.9, 9.6], [.35, 1.75, .2], [-.25, 3.55, 8.3], [.4, 1.65, .2]);
    camera.rotation.z += .052;
  },
  ep155_prop_ecu(t, k, lt, s) { // cold open 3 / payoff ECU envelope (variant c)
    only([]);
    if (s.variant === 'c') {
      showEnv155('envelope_c', 0, .92, .35, 1.02, Math.sin(t * .6) * .035);
      cam(k, [.5, 2.85, 8.1], [0, 1.95, .1], [.2, 2.68, 7.2], [0, 1.9, .1]);
      camera.rotation.z += .03;
    } else {
      showEnv155('envelope_a', -.1, .12, .55, 1.0, Math.sin(t * .6) * .035);
      cam(k, [.5, 2.55, 8.2], [0, 1.15, .2], [.2, 2.35, 7.3], [0, 1.1, .2]);
      camera.rotation.z += .04;
      if (lt > .78) { amberDim155.visible = true; amberDim155.position.set(0, 0, 5.6); }
    }
  },
  ep155_fg_prop(t, k, lt, s) { // envelope_a besar foreground, Rama pucat latar kubikel
    const R = cast[0]; only([R]); place(R, 1.5, -.5, -.42); listen(R, t, 0);
    R.headG.rotation.y = -.48; R.headG.rotation.x = .2;
    showEnv155('envelope_a', -1.08, 0, 1.55, 1.08, .16);
    cam(k, [1.15, 3.05, 10.5], [-.1, 2.15, 0], [-.75, 2.85, 9.7], [-.3, 2.1, 0]);
    camera.rotation.z += .07; // roll 4°
  },
  ep155_rama_cu(t, k, lt, s) { // CU Rama cemas di kubikel, envelope sisi frame
    const R = cast[0]; only([R]); place(R, -.78, .3, .28); listen(R, t, 1);
    R.headG.rotation.y = .38; R.headG.rotation.x = .22;
    showEnv155('envelope_a', 1.02, 0, .7, .82, -.12);
    cam(k, [-.1, 3.3, 8.1], [-.55, 2.66, 0], [-.48, 3.08, 6.95], [-.55, 2.62, 0]);
    camera.rotation.z -= .035;
  },
  ep155_high(t, k, lt, s) { // high angle: Rama lembur MENGETIK laporan di laptop (literal)
    const R = cast[0]; only([R]); place(R, -.55, .15, .22); listen(R, t, 0);
    R.headG.rotation.y = .3; R.headG.rotation.x = .34; R.body.rotation.x = .12;
    showLaptop155(-.35, 1.02, 1.28, .1);
    cam(k, [.85, 6.4, 10.8], [-.3, 1.9, -.2], [.3, 4.7, 11.2], [-.3, 2.0, -.2]);
  },
  ep155_type_cu(t, k, lt, s) { // medium-close Rama mengetik laporan, layar tabel terbaca
    const R = cast[0]; only([R]); place(R, -.95, .3, .3); listen(R, t, 0);
    R.headG.rotation.y = .38; R.headG.rotation.x = .32;
    showLaptop155(-.55, 1.02, 1.42, .12);
    showEnv155('envelope_a', 1.35, 0, .9, .72, -.1);
    cam(k, [-1.5, 3.35, 9.2], [-.55, 2.4, .2], [-1.05, 3.15, 8.0], [-.55, 2.36, .2]);
  },
  ep155_phone(t, k, lt, s) { // OTS bahu Rama -> insert HP beranimasi (baca OTS)
    const R = cast[0]; only([R]);
    place(R, -1.28, 2.45, Math.PI - .3); listen(R, t, 0);
    R.headG.rotation.y = -.26; R.headG.rotation.x = .24;
    R.arms[1].rotation.set(-1.15, 0, .3);
    phoneLive.visible = true;
    phoneLive.position.set(.28, 2.52 + Math.sin(t * 2.2) * .02, .95);
    phoneLive.rotation.set(-.05, -.16, .02);
    phoneLive.scale.setScalar(1.78);
    drawPhone155(lt);
    const a = smooth(clamp((lt - .4) / 1.5));
    cam(k, [-.7, 3.5, 9.2], [.3, 2.45, .2],
      [lerp(-.35, .0, a), lerp(3.35, 3.02, a), lerp(8.5, 4.85, a)],
      [lerp(.25, .28, a), lerp(2.45, 2.5, a), .5]);
    camera.rotation.z += .03;
  },
  ep155_reaction(t, k, lt, s) { // MCU Rama menarik napas di pantry, roll 2°
    const R = cast[0]; only([R]); place(R, -.6, .3, .26); listen(R, t, 1);
    R.headG.rotation.y = .36; R.headG.rotation.x = .16;
    cam(k, [-1.3, 3.35, 8.7], [-.5, 2.62, 0], [-.9, 3.12, 7.5], [-.5, 2.58, 0]);
    camera.rotation.z += .035;
  },
  ep155_track(t, k, lt, s) { // track lateral Rama menyusuri koridor kaca
    const R = cast[0]; only([R]);
    const a = smooth(clamp(lt / 2.1));
    place(R, lerp(-2.15, .35, a), lerp(.75, .15, a), lerp(.72, .28, a));
    if (a < 1) walkPose(R, t, 0, 1); else listen(R, t, 0);
    R.headG.rotation.y = .34;
    showEnv155('envelope_a', R.root.position.x + .95, .92 + Math.abs(Math.sin(t * 8.6)) * .04,
      R.root.position.z + .62, .72, .3);
    cam(k, [lerp(-1.6, -.1, a), 3.25, 10.9], [lerp(-1.4, .15, a), 2.35, 0],
      [lerp(-1.05, .35, a), 3.05, 10.0], [lerp(-.9, .45, a), 2.32, 0]);
  },
  ep155_depth_blinds(t, k, lt, s) { // wipe blinds membuka ruang rapat amber, Rama membungkuk
    const R = cast[0], K = cast[1]; only([R, K]);
    place(R, -1.45, .55, .42); listen(R, t, 0); R.headG.rotation.y = .44;
    place(K, 1.55, -.75, -.4); listen(K, t, 2); K.headG.rotation.y = -.42;
    showEnv155('envelope_a', -.35, 0, 1.15, .82, .1);
    showBlinds155(blindsRapat155, k);
    cam(k, [-.85, 3.4, 11.6], [-.2, 2.4, -.3], [.35, 3.18, 10.4], [.1, 2.36, -.3]);
    camera.rotation.z -= .03;
  },
  ep155_low(t, k, lt, s) { // low angle Bu Kartika + Aldi tersenyum terlihat (literal narasi)
    const R = cast[0], K = cast[1], A = cast[2]; only([R, K, A]);
    place(K, -1.05, .2, .34); listen(K, t, 2); K.headG.rotation.y = .42;
    place(A, 1.55, -.35, -.4); listen(A, t, 4); A.headG.rotation.y = -.44;
    A.arms[1].rotation.set(-2.2, 0, .5); // jempol semangat Aldi
    place(R, .25, 1.15, .1); listen(R, t, 0); R.headG.rotation.y = .3;
    showEnv155('envelope_a', .1, 0, 1.95, .78, .08);
    cam(k, [.7, 1.5, 11.2], [0, 2.65, -.3], [.25, 1.9, 10.2], [-.05, 2.7, -.3]);
  },
  ep155_two_glass(t, k, lt, s) { // Aldi jempol dari balik sekat kaca, Rama di depan
    const R = cast[0], A = cast[2]; only([R, A]);
    place(R, -1.65, .45, .44); listen(R, t, 0); R.headG.rotation.y = .48;
    place(A, 1.82, -1.75, -.34); listen(A, t, 4); A.headG.rotation.y = -.4;
    showEnv155('envelope_a', -.55, 0, 1.25, .8, .12);
    cam(k, [.75, 3.4, 11.8], [0, 2.42, -.4], [.15, 3.2, 10.7], [-.05, 2.38, -.4]);
  },
  ep155_prop_wide(t, k, lt, s) { // meja rapat: envelope_b terbuka kartu emas
    const R = cast[0], K = cast[1]; only([R, K]);
    place(R, -2.15, -.05, .44); listen(R, t, 0);
    R.headG.rotation.y = .48; R.headG.rotation.x = .3;
    place(K, 2.15, -.2, -.44); listen(K, t, 2);
    K.headG.rotation.y = -.48; K.headG.rotation.x = .26;
    showEnv155('envelope_b', 0, 1.25, -1.55, .98, .04);
    cam(k, [-1.2, 3.55, 12.6], [0, 2.3, -.5], [.8, 3.32, 11.8], [.1, 2.26, -.5]);
    camera.rotation.z += .03;
  },
  ep155_reverse(t, k, lt, s) { // reverse reveal wajah Rama berbinar (zoom rebound)
    const R = cast[0], K = cast[1]; only([R, K]);
    place(R, -.72, .3, .3); listen(R, t, 0);
    R.headG.rotation.y = .4; R.headG.rotation.x = .1;
    place(K, 1.85, -.65, -.42); listen(K, t, 2); K.headG.rotation.y = -.44;
    showEnv155('envelope_b', .72, 1.25, -1.5, .84, -.06);
    cam(k, [-1.25, 3.38, 9.7], [-.5, 2.7, 0], [-.85, 3.18, 8.5], [-.5, 2.66, 0]);
    camera.rotation.z -= .04;
  },
  ep155_ots_kartika(t, k, lt, s) { // OTS bahu Rama ke Bu Kartika tersenyum tulus
    const R = cast[0], K = cast[1]; only([R, K]);
    place(R, -1.4, 2.45, Math.PI - .3); listen(R, t, 0); R.headG.rotation.y = -.2;
    place(K, .95, -.35, -.36); listen(K, t, 2); K.headG.rotation.y = -.42;
    showEnv155('envelope_b', 2.35, 1.25, -1.6, .8, -.14);
    cam(k, [-1.0, 3.5, 9.7], [.4, 2.5, 0], [-.5, 3.32, 8.5], [.4, 2.46, 0]);
  },
  ep155_group(t, k, lt, s) { // bertiga tapal kuda sudut jendela emas
    const R = cast[0], K = cast[1], A = cast[2]; only([R, K, A]);
    place(R, -1.95, .1, .34); listen(R, t, 0); R.headG.rotation.y = .38;
    place(K, .05, -.55, .04); listen(K, t, 2);
    place(A, 1.95, .05, -.34); listen(A, t, 4); A.headG.rotation.y = -.38;
    showEnv155('envelope_c', -.15, 0, 1.45, .9, .06);
    cam(k, [-.9, 3.45, 11.6], [-.1, 2.45, -.35], [.75, 3.24, 10.8], [.15, 2.42, -.35]);
  },
  ep155_rama_happy(t, k, lt, s) { // CU Rama mata berbinar, envelope_c sisi frame
    const R = cast[0]; only([R]); place(R, -.72, .3, .28); listen(R, t, 0);
    R.headG.rotation.y = .4; R.headG.rotation.x = .08;
    showEnv155('envelope_c', .78, .95, .75, .84, -.08);
    cam(k, [-1.3, 3.32, 8.8], [-.5, 2.64, 0], [-.9, 3.12, 7.6], [-.5, 2.6, 0]);
  },
  ep155_two_blinds(t, k, lt, s) { // wipe blinds kedua: Rama + Aldi cahaya emas penuh
    const R = cast[0], A = cast[2]; only([R, A]);
    place(R, -1.45, .25, .4); listen(R, t, 0); R.headG.rotation.y = .44;
    place(A, 1.5, -.15, -.4); listen(A, t, 4); A.headG.rotation.y = -.44;
    showEnv155('envelope_c', .05, 1.25, -1.75, .84, .03);
    showBlinds155(blindsJendela155, k);
    cam(k, [.8, 3.4, 11.4], [.15, 2.42, -.35], [-.55, 3.2, 10.5], [-.15, 2.38, -.35]);
  },
  ep155_group2(t, k, lt, s) { // bertiga hangat sisi lain sudut jendela (arc berlawanan)
    const R = cast[0], K = cast[1], A = cast[2]; only([R, K, A]);
    place(R, -1.95, -.15, .4); listen(R, t, 0); R.headG.rotation.y = .42;
    place(K, .1, -.65, .08); listen(K, t, 2); K.headG.rotation.y = .2;
    place(A, 1.95, -.1, -.4); listen(A, t, 4); A.headG.rotation.y = -.42;
    showEnv155('envelope_c', .15, 0, 1.5, .9, -.05);
    cam(k, [.9, 3.45, 11.5], [.15, 2.45, -.35], [-.7, 3.24, 10.7], [-.15, 2.42, -.35]);
  },
  ep155_payoff(t, k, lt, s) { // beat sunyi: pull-back senja emas, envelope_c berkilau
    const R = cast[0], K = cast[1], A = cast[2]; only([R, K, A]);
    place(R, -1.8, -.1, .42); idle(R, t, 0); R.headG.rotation.y = .44;
    place(K, .05, -.7, .06); idle(K, t, 2); K.headG.rotation.y = .18;
    place(A, 1.85, -.05, -.4); idle(A, t, 4); A.headG.rotation.y = -.42;
    showEnv155('envelope_c', 0, 0, 1.55, .95, .05);
    cam(k, [0, 3.25, 10.8], [0, 2.45, -.4], [.3, 4.1, 14.6], [0, 2.55, -.6]);
  },
  ep155_exit(t, k, lt, s) { // Rama melangkah ringan di lobi menuju pintu senja
    const R = cast[0], A = cast[2]; only([R, A]);
    const a = smooth(clamp(lt / 2.3));
    place(R, lerp(-1.5, .45, a), lerp(1.25, -.85, a), lerp(.55, -.12, a));
    if (a < 1) walkPose(R, t, 0, 1); else listen(R, t, 0);
    R.headG.rotation.y = .3;
    place(A, 2.15, -.55, -.42); listen(A, t, 4); A.headG.rotation.y = -.44;
    showEnv155('envelope_c', R.root.position.x + .92, .95 + Math.abs(Math.sin(t * 8.6)) * .04,
      R.root.position.z + .55, .7, .32);
    cam(k, [-.65, 3.35, 11.6], [-.2, 2.45, -.4], [.3, 3.12, 10.5], [.15, 2.42, -.55]);
  },
  ep155_closing(t, k, lt, s) { // hold penutup fasad KANTOR MAJU BALIKPAPAN amber
    const R = cast[0], K = cast[1], A = cast[2]; only([R, K, A]);
    place(R, -1.55, .1, .3); listen(R, t, 0); R.headG.rotation.y = .34;
    place(K, .15, -.4, .02); listen(K, t, 2);
    place(A, 1.75, -.05, -.3); listen(A, t, 4); A.headG.rotation.y = -.34;
    showEnv155('envelope_c', 1.95, 0, 1.15, .8, -.14);
    cam(k, [0, 3.25, 11.0], [0, 2.52, -.4], [.3, 4.4, 15.2], [0, 2.65, -.7]);
  },
});

const PLAN = CFG.shots;
PLAN.forEach(s => { if (!SHOTS[s.type]) throw new Error('shot tidak dikenal: ' + s.type); });
const TOTAL_W = PLAN.reduce((a, s) => a + (s.w || 1), 0);
let acc = 0;
const TIMELINE = PLAN.map(s => { const a = acc / TOTAL_W; acc += (s.w || 1);
  return { ...s, a, b: acc / TOTAL_W }; });
window.SHOT_PLAN = TIMELINE.map(s => ({ type: s.type, a: +s.a.toFixed(4), b: +s.b.toFixed(4) }));
// QA per shot: awal/tengah/akhir (kamera creep + prop bisa baru cacat di ujung shot)
window.STILL_TIMES = [...TIMELINE.flatMap(s => {
    const a = s.a * VO, b = s.b * VO, d = b - a;
    const times = [a + Math.min(.2, d * .1), (a + b) / 2, b - Math.min(.2, d * .1)];
    const sp = zoomPunchSpec(s); // QA zoom punch: sebelum/tengah/sesudah punch
    if (sp) times.push(a + Math.max(.05, sp.at - .35), a + sp.at + .12,
      Math.min(b - .05, a + sp.at + .55));
    return times.map(x => +x.toFixed(2));
  }), +(VO + 1.4).toFixed(2)];

// ---------- caption wordsData + penanda pembicara opsional + cards + end card ----------
// Speaker (dialog 2 suara): field "speaker" per kata di wordsData, ATAU
// config.turns [{speaker,start,end}] (rentang detik). Tanpa data speaker
// tampilan persis seperti narasi biasa. Font/posisi caption tidak berubah;
// nama kecil di atas pill, warna per karakter (config.speakerColors atau
// warna shirt cast yang namanya cocok).
function speakerAt(w) {
  if (w.speaker) return w.speaker;
  const tr = (CFG.turns || []).find(x => w.start >= x.start && w.start < x.end);
  return tr ? tr.speaker : null;
}
const PHRASES = [];
{
  let cur = [];
  const fix = CFG.fix || {};
  for (const w0 of CFG.wordsData) {
    const w = { ...w0, speaker: speakerAt(w0) };
    let word = w.word; const low = word.toLowerCase().replace(/[^a-z]/g, '');
    if (fix[low]) word = word.replace(new RegExp(low, 'i'), fix[low]);
    if (cur.length && cur[0].speaker !== w.speaker) { PHRASES.push(cur); cur = []; }
    cur.push({ ...w, word });
    if (cur.length >= 3 || /[.!?]$/.test(w0.word)) { PHRASES.push(cur); cur = []; }
  }
  if (cur.length) PHRASES.push(cur);
}
function speakerColor(name) {
  if (CFG.speakerColors && CFG.speakerColors[name]) return CFG.speakerColors[name];
  const c = cast.find(x => x.opt.name === name ||
    x.opt.name.replace(/ /g, '') === String(name).replace(/ /g, ''));
  return c ? shade(c.opt.shirt, .85) : '#173f67';
}
let CUR = null;
const ov = document.createElement('canvas'); ov.width = WW; ov.height = HH;
const og = ov.getContext('2d');
function overlay(t) {
  og.clearRect(0, 0, WW, HH);
  const p = t / VO;
  if (t >= VO) { // end card ciri khas; karakter tetap hidup samar di belakang
    const k = clamp((t - VO) / .35);
    og.fillStyle = `rgba(16,24,40,${.9 * k})`; og.fillRect(0, 0, WW, HH);
    og.textAlign = 'center'; og.textBaseline = 'middle';
    og.fillStyle = '#f2c531'; og.font = `bold ${Math.round(WW * .045)}px sans-serif`;
    og.fillText(CFG.endBrand || 'CERITA PEKERJA', WW / 2, HH * .40);
    og.fillStyle = '#fff'; og.font = `bold ${Math.round(WW * .082)}px sans-serif`;
    const endLines = CFG.endLines || ['SETIAP PEKERJA', 'PUNYA CERITA'];
    og.fillText(endLines[0], WW / 2, HH * .475);
    if (endLines[1]) og.fillText(endLines[1], WW / 2, HH * .545);
    if (CFG.endSub) { og.fillStyle = '#f2c531';
      og.font = `bold ${Math.round(WW * .036)}px sans-serif`;
      og.fillText(CFG.endSub, WW / 2, HH * .655); }
    const w = WW * (.34 + Math.sin(t * 2.4) * .025);
    og.fillStyle = '#f2c531'; og.fillRect(WW / 2 - w / 2, HH * .60, w, WW * .012);
    return;
  }
  const card = (CFG.cards || []).find(c => p >= c[1] && p < c[2]);
  if (card) {
    const fs = Math.round(WW * .052);
    og.font = `bold ${fs}px sans-serif`; og.textAlign = 'center'; og.textBaseline = 'middle';
    const w = Math.min(WW * .92, og.measureText(card[0]).width + WW * .09);
    og.fillStyle = 'rgba(10,12,20,.78)';
    // kartu selalu di pita atas frame, di atas sign+jam (defect EP81/EP91 r1:
    // .185 menimpa sign persis di present/closing)
    const cy = HH * .035;
    og.beginPath(); og.roundRect((WW - w) / 2, cy, w, WW * .105, WW * .03); og.fill();
    og.fillStyle = card[3] || '#ffe36b';
    og.fillText(card[0], WW / 2, cy + WW * .054);
  }
  const ph = PHRASES.find(g => t >= g[0].start && t < g[g.length - 1].end + .12);
  if (ph) {
    const text = ph.map(w => w.word).join(' ').replace(/\s-/g, '-');
    // gaya highlight referensi: teks besar putih outline hitam, 1-3 kata,
    // tengah-bawah, tanpa pill; kata yang sedang diucapkan kuning.
    let fs = Math.round(WW * .072);
    og.textAlign = 'center'; og.textBaseline = 'middle';
    const setF = () => { og.font = `900 ${fs}px Arial, sans-serif`; };
    setF();
    while (og.measureText(text).width > WW * .92 && fs > 30) { fs -= 4; setF(); }
    const cy = HH * .795, total = og.measureText(text).width;
    let cx = WW / 2 - total / 2;
    og.lineJoin = 'round';
    ph.forEach((w, i) => {
      const word = w.word + (i < ph.length - 1 ? ' ' : '');
      const ww = og.measureText(word).width;
      const active = t >= w.start && t < w.end;
      og.strokeStyle = '#14100c'; og.lineWidth = Math.max(8, fs * .16);
      og.strokeText(word.trim(), cx + ww / 2 - og.measureText(' ').width / 2 * (i < ph.length - 1 ? 1 : 0), cy);
      og.fillStyle = active ? '#ffd23f' : '#ffffff';
      og.fillText(word.trim(), cx + ww / 2 - og.measureText(' ').width / 2 * (i < ph.length - 1 ? 1 : 0), cy);
      cx += ww;
    });
    const by = cy - fs * .75;
    const sp = ph[0].speaker;
    if (sp) { // penanda pembicara kecil di atas pill; caption tidak digeser
      const label = String(sp).toUpperCase();
      og.font = `bold ${Math.round(WW * .030)}px sans-serif`;
      const w = og.measureText(label).width + WW * .055, h = WW * .058;
      og.fillStyle = speakerColor(sp);
      og.beginPath(); og.roundRect(WW / 2 - w / 2, by - h - WW * .012, w, h, h / 2); og.fill();
      og.fillStyle = '#fff';
      og.fillText(label, WW / 2, by - h / 2 - WW * .012);
    }
  }
  // caption bahasa kedua opsional (tes dwibahasa Inggris+Indo 23 Des 2026):
  // pill kecil di bawah caption utama, teks dari CFG.altCaptions
  const alt = (CFG.altCaptions || []).find(c => t >= c.start && t < c.end);
  if (alt) {
    const fs = Math.round(WW * .034);
    og.font = `bold ${fs}px sans-serif`; og.textAlign = 'center'; og.textBaseline = 'middle';
    const words = alt.text.split(' '); const lines = []; let line = '';
    for (const w of words) { const test = line ? line + ' ' + w : w;
      if (og.measureText(test).width > WW * .82 && line) { lines.push(line); line = w; } else line = test; }
    if (line) lines.push(line);
    const lh = fs * 1.3, bh = lines.length * lh + WW * .03, by = HH * .935 - bh / 2;
    og.fillStyle = 'rgba(10,12,20,.66)';
    og.beginPath(); og.roundRect(WW * .07, by, WW * .86, bh, WW * .024); og.fill();
    og.fillStyle = '#ffe36b';
    lines.forEach((l, i) => og.fillText(l, WW / 2, by + WW * .015 + lh * (i + .5)));
  }
}

function frame(t) {
  const p = clamp(t / VO);
  cast.forEach(reset);
  PROPS.forEach(g => { g.visible = false; g.scale.setScalar(1); });
  uniformBundle.visible = false; phoneLive.visible = false;
  jarProp.visible = false; piggyProp.visible = false;
  threeCoins.visible = false; threeCoins.scale.setScalar(1);
  sparks.forEach(m => m.visible = false);
  const shot = TIMELINE.find(s => p >= s.a && p < s.b) || TIMELINE[TIMELINE.length - 1];
  const k = clamp((p - shot.a) / (shot.b - shot.a)), lt = t - shot.a * VO;
  CUR = { type: shot.type, k, lt };
  const moods = shot.moods || DEFAULT_MOODS[shot.type] || [];
  const moods2 = shot.moods2 || moods;
  const moodK = shot.mood_at != null ? k >= shot.mood_at : false;
  cast.forEach((c, i) => c.setMood((moodK ? moods2[i] : moods[i]) || 'calm',
    ((t + i * .71) % 2.7) < .13));
  // tempat bervariasi per shot (feedback Avenir: jangan itu-itu saja)
  const locName = shot.loc || 'interior';
  set.visible = locName === 'interior';
  for (const [ln, lg] of Object.entries(LOC)) lg.visible = ln === locName;
  ENV_ANIM.forEach(fn => fn(t)); // drum berputar, jemuran goyang, kipas, lampu, burung
  EXTRAS.forEach(ex => {
    const show = ex.locs.includes(locName) && shot.extras !== false;
    ex.c.root.visible = show;
    if (show) {
      reset(ex.c); ex.c.root.visible = true;
      place(ex.c, ex.x, ex.z, ex.ry);
      listen(ex.c, t, ex.c.phase);
      if (ex.gesture && GESTURES.includes(ex.gesture)) applyGesture(ex.c, ex.gesture, t, ex.c.phase);
    }
  });
  if (clockMin) clockMin.rotation.z = -t * .05;
  const A = cast[shot.focus ?? 0] || cast[0];
  const B = cast[shot.other ?? (cast.indexOf(A) === 1 ? 0 : 1)] || cast[1] || cast[0];
  SHOTS[shot.type](t, k, lt, shot, A, B);
  if (shot.gesture && GESTURES.includes(shot.gesture))
    applyGesture(cast[shot.gesture_on ?? shot.focus ?? 0] || A, shot.gesture, t, 0);
  applyZoomPunch(shot, lt, t); // FOV reset tiap frame; tanpa zoom_punch = 50
  renderer.render(scene, camera);
  overlay(t);
  const out = document.createElement('canvas'); out.width = WW; out.height = HH;
  const g = out.getContext('2d'); g.drawImage(canvas, 0, 0); g.drawImage(ov, 0, 0);
  return out.toDataURL('image/jpeg', .92);
}
window.DUR = DUR; window.frame = frame; window.ready = true;
