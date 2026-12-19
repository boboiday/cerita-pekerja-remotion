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
const COL = { sky: CFG.sky || '#8fd8f2', wall: CFG.wall || '#ffe3b3',
  accent: CFG.accent || '#ff7a59', floor: CFG.floor || '#c3e2ee',
  sign: CFG.signCol || '#173f67' };

const canvas = document.createElement('canvas'); canvas.width = WW; canvas.height = HH;
document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(WW, HH, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene(); scene.background = new THREE.Color(COL.sky);
const camera = new THREE.PerspectiveCamera(50, WW / HH, .05, 120);
scene.add(new THREE.HemisphereLight('#ffffff', '#5d7f9a', 1.7));
const sun = new THREE.DirectionalLight('#fff3d6', 2.6);
sun.position.set(-5, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#bfe6ff', .7); fill.position.set(6, 4, 7); scene.add(fill);

const mats = {};
const mat = (c, r = .38) => mats[c + r] || (mats[c + r] =
  new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 }));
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
const SET = CFG.set || 'office';
const set = new THREE.Group(); scene.add(set);
for (let x = -7; x <= 7; x++) for (let z = -4; z <= 8; z++)
  rbox(set, x * 1.02, -.09, z * 1.02 - .5, .98, .18, .98,
    (x + z) % 2 ? shade(COL.floor, 1.12) : COL.floor, .035, .55);
rbox(set, 0, 5, -3.4, 14.5, 10, .35, COL.wall, .08, .6);
rbox(set, -6.4, 5, -.6, .35, 10, 5.8, shade(COL.wall, .92), .08, .6);
rbox(set, 6.4, 5, -.6, .35, 10, 5.8, shade(COL.wall, .92), .08, .6);
rbox(set, 0, .28, -3.16, 14.5, .56, .16, COL.accent, .05);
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
const MOOD_ALIAS = { stern: 'firm', neutral: 'calm' };
function faceTexture(mood, boss, blink = false) {
  return canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = '#17202a';
    g.strokeStyle = ink; g.lineWidth = 17;
    const brow = { shock: [-28, 28], angry: [34, -34], firm: [18, -18],
      worried: [-22, 22], sad: [-26, 26], think: [10, -26], calm: [0, 0], happy: [-8, 8] }[mood] || [0, 0];
    g.beginPath(); g.moveTo(105, 150 + brow[0] * .35); g.lineTo(205, 150 - brow[0] * .65); g.stroke();
    g.beginPath(); g.moveTo(307, 150 - brow[1] * .65); g.lineTo(407, 150 + brow[1] * .35); g.stroke();
    for (const x of [155, 357]) {
      if (blink) {
        g.strokeStyle = ink; g.lineWidth = 15;
        g.beginPath(); g.moveTo(x - 34, 228); g.quadraticCurveTo(x, 244, x + 34, 228); g.stroke();
      } else if (mood === 'shock') {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 225, 43, 55, 0, 0, 7); g.fill();
        g.fillStyle = ink; g.beginPath(); g.ellipse(x, 232, 17, 25, 0, 0, 7); g.fill();
      } else if (mood === 'happy') {
        g.strokeStyle = ink; g.lineWidth = 16;
        g.beginPath(); g.arc(x, 238, 34, 1.08 * Math.PI, 1.92 * Math.PI); g.stroke();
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
    } else if (mood === 'think') {
      g.beginPath(); g.moveTo(212, 368); g.lineTo(300, 360); g.stroke();
    } else if (mood === 'happy') {
      g.beginPath(); g.arc(256, 330, 62, .08 * Math.PI, .92 * Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(208, 330, 96, 20);
    } else { g.beginPath(); g.arc(256, 335, 58, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  });
}
const DEFAULT_CAST = [
  { name: 'Sari', skin: '#f2b183', shirt: '#00a99d', pants: '#173f67', shoes: '#ff4757', hair: '#24151d', hairStyle: 'long' },
  { name: 'Pak Darma', skin: '#e8a06f', shirt: '#253c78', pants: '#20263a', shoes: '#151923', hair: '#c9ced6', boss: true },
  { name: 'Bimo', skin: '#c68642', shirt: '#ffd23f', pants: '#374151', shoes: '#263238', hair: '#17120e', hairStyle: 'short' },
  { name: 'Rina', skin: '#f6c39a', shirt: '#9b5de5', pants: '#2b2d42', shoes: '#ffffff', hair: '#3a2415', hairStyle: 'bun' },
];
function makeCharacter(raw, idx) {
  const o = { ...DEFAULT_CAST[idx % 4], ...raw };
  // kompatibilitas config voxel lama: jacket -> shirt
  if (raw && raw.jacket && !raw.shirt) o.shirt = raw.jacket;
  const root = new THREE.Group(); scene.add(root);
  const body = new THREE.Group(); root.add(body);
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * .29, 1.38, 0); body.add(hip);
    rbox(hip, 0, -.56, 0, .46, 1.12, .52, o.pants, .11);
    rbox(hip, 0, -1.2, .1, .52, .24, .78, o.shoes, .09);
    rbox(hip, 0, -1.31, .13, .55, .09, .82, '#ffffff', .04);
    legs.push(hip);
  }
  rbox(body, 0, 1.43, 0, 1.08, .28, .62, o.pants, .1);
  rbox(body, 0, 2.08, 0, 1.22, 1.18, .66, o.shirt, .16);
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
  panel(body, 0, 2.08, .345, 1.14, 1.1, clothes);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .69, 2.55, 0); body.add(sh);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14), mat(o.shirt));
    ball.castShadow = true; sh.add(ball);
    rbox(sh, s * .04, -.34, 0, .38, .72, .42, o.shirt, .13);
    rbox(sh, s * .04, -.82, 0, .34, .42, .38, o.skin, .12);
    rbox(sh, s * .04, -1.08, .02, .38, .24, .4, o.skin, .1);
    arms.push(sh);
  }
  const headG = new THREE.Group(); headG.position.y = 2.72; body.add(headG);
  rbox(headG, 0, .5, 0, .98, .96, .86, o.skin, .18, .32);
  const faces = {}, blinks = {};
  for (const m of ['shock', 'angry', 'firm', 'worried', 'calm', 'happy', 'sad', 'think']) {
    faces[m] = faceTexture(m, o.boss); blinks[m] = faceTexture(m, o.boss, true);
  }
  const face = panel(headG, 0, .5, .442, .9, .9, faces.calm);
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
    rbox(headG, 0, 1.0, -.03, 1.06, .32, .92, o.capCol || COL.accent, .13);
    rbox(headG, 0, .88, .52, .9, .08, .42, o.capCol || COL.accent, .04);
  } else { // short
    rbox(headG, 0, 1.04, -.04, 1.05, .28, .92, hair, .12);
    rbox(headG, 0, .95, .36, 1.0, .18, .2, hair, .08);
    rbox(headG, -.52, .82, -.02, .13, .45, .8, hair, .06);
    rbox(headG, .52, .82, -.02, .13, .45, .8, hair, .06);
  }
  if (o.boss) root.scale.setScalar(1.05);
  return { root, body, headG, arms, legs, face, faces, blinks, opt: o, mood: 'calm',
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
  document: { g: doc,          cam: 5.2, h: 1.8, scale: 1.75, center: .51, wide: .55 },
};
function showStoryProp(name, x, surfaceY, z, mul = 1, ry = 0) {
  const m = STORY_PROPS[name]; if (!m) return null;
  const s = (m.scale || 1) * mul;
  m.g.visible = true; m.g.scale.setScalar(s);
  m.g.position.set(x, surfaceY + (m.center || 0) * s, z);
  m.g.rotation.set(0, ry, 0);
  return m;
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
  c.body.position.y = Math.sin(t * 2.3 + ph) * .022;
  c.body.rotation.z = Math.sin(t * 1.7 + ph) * .018;
  c.headG.rotation.y = Math.sin(t * 1.3 + ph * 2) * .1;
  c.headG.rotation.x = Math.sin(t * 2.1 + ph) * .035;
  c.headG.rotation.z = Math.sin(t * 1.9 + ph) * .03;
  c.arms[0].rotation.x = Math.sin(t * 2.3 + ph) * .1 - .06;
  c.arms[1].rotation.x = -Math.sin(t * 2.3 + ph) * .1 - .06;
  c.arms[0].rotation.z = -.1 - Math.sin(t * 1.7 + ph) * .03;
  c.arms[1].rotation.z = .1 + Math.sin(t * 1.7 + ph) * .03;
}
function talk(c, t, ph = 0, side = 1) { // gesture beat pembicara, tangan di bawah dagu
  idle(c, t, ph);
  const b = beat(t, ph), b2 = beat(t, ph + 2.4);
  c.arms[side].rotation.x = -.75 - b * .55;
  c.arms[side].rotation.z = (side ? 1 : -1) * (.18 + b * .22);
  c.arms[1 - side].rotation.x = -.25 - b2 * .4;
  c.headG.rotation.x += Math.sin(t * 4.6 + ph) * .05;
  c.body.position.y += b * .035;
}
function listen(c, t, ph = 0) { // pendengar bereaksi: angguk + kepala ke pembicara
  idle(c, t, ph);
  c.headG.rotation.x += beat(t, ph + 1.2) * .09;
  c.arms[0].rotation.x -= beat(t, ph + 3) * .3;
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
  c.arms[0].rotation.set(-1.5 * a, 0, -.6 * a);
  c.arms[1].rotation.set(-1.3 * a - beat(t, ph) * .2, 0, .6 * a);
  c.headG.rotation.x = -.12 * a;
}
function walkPose(c, t, ph, amt) {
  idle(c, t, ph);
  c.legs[0].rotation.x = Math.sin(t * 9.5 + ph) * .6 * amt;
  c.legs[1].rotation.x = -Math.sin(t * 9.5 + ph) * .6 * amt;
  c.arms[0].rotation.x = -Math.sin(t * 9.5 + ph) * .5 * amt;
  c.arms[1].rotation.x = Math.sin(t * 9.5 + ph) * .5 * amt;
  c.body.position.y = Math.abs(Math.sin(t * 9.5 + ph)) * .07 * amt;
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

// Kamera per shot: [pos awal, look awal, pos akhir, look akhir]; creep ease.
function cam(k, p0, l0, p1, l1, shake = 0, t = 0) {
  const e = ease(k);
  camera.position.set(lerp(p0[0], p1[0], e) + Math.sin(t * 55) * shake,
    lerp(p0[1], p1[1], e) + Math.cos(t * 47) * shake, lerp(p0[2], p1[2], e));
  camera.lookAt(lerp(l0[0], l1[0], e), lerp(l0[1], l1[1], e), lerp(l0[2], l1[2], e));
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
    showStoryProp(name, 0, base, .2, 1, Math.sin(t * .7) * .07);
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
    if (m.large) showStoryProp(name, 0, 0, .75, m.wide || .92);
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
  closing(t, k, lt, s) {
    const xs = ROW[cast.length] || ROW[2];
    cast.forEach((c, i) => { place(c, xs[i], i % 2 ? -.1 : .25, 0); wave(c, t, i * 1.4); });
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
};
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
    return [a + Math.min(.2, d * .1), (a + b) / 2, b - Math.min(.2, d * .1)]
      .map(x => +x.toFixed(2));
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
    if (cur.length >= 4 || /[.!?]$/.test(w0.word)) { PHRASES.push(cur); cur = []; }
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
    og.fillText('CERITA PEKERJA', WW / 2, HH * .40);
    og.fillStyle = '#fff'; og.font = `bold ${Math.round(WW * .082)}px sans-serif`;
    og.fillText('SETIAP PEKERJA', WW / 2, HH * .475);
    og.fillText('PUNYA CERITA', WW / 2, HH * .545);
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
    const fs = Math.round(WW * .050); // satu font, ukuran tetap (gate caption)
    og.font = `bold ${fs}px sans-serif`; og.textAlign = 'center'; og.textBaseline = 'middle';
    const words = text.split(' '); const lines = []; let line = '';
    for (const w of words) { const test = line ? line + ' ' + w : w;
      if (og.measureText(test).width > WW * .80 && line) { lines.push(line); line = w; } else line = test; }
    if (line) lines.push(line);
    const lh = fs * 1.28, bh = lines.length * lh + WW * .045, by = HH * .815 - bh / 2;
    og.fillStyle = 'rgba(10,12,20,.74)';
    og.beginPath(); og.roundRect(WW * .07, by, WW * .86, bh, WW * .028); og.fill();
    og.fillStyle = '#fff';
    lines.forEach((l, i) => og.fillText(l, WW / 2, by + WW * .022 + lh * (i + .5)));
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
}

function frame(t) {
  const p = clamp(t / VO);
  cast.forEach(reset);
  PROPS.forEach(g => { g.visible = false; g.scale.setScalar(1); });
  sparks.forEach(m => m.visible = false);
  const shot = TIMELINE.find(s => p >= s.a && p < s.b) || TIMELINE[TIMELINE.length - 1];
  const k = clamp((p - shot.a) / (shot.b - shot.a)), lt = t - shot.a * VO;
  CUR = { type: shot.type, k, lt };
  const moods = shot.moods || DEFAULT_MOODS[shot.type] || [];
  cast.forEach((c, i) => c.setMood(moods[i] || 'calm', ((t + i * .71) % 2.7) < .13));
  if (clockMin) clockMin.rotation.z = -t * .05;
  const A = cast[shot.focus ?? 0] || cast[0];
  const B = cast[shot.other ?? (cast.indexOf(A) === 1 ? 0 : 1)] || cast[1] || cast[0];
  SHOTS[shot.type](t, k, lt, shot, A, B);
  renderer.render(scene, camera);
  overlay(t);
  const out = document.createElement('canvas'); out.width = WW; out.height = HH;
  const g = out.getContext('2d'); g.drawImage(canvas, 0, 0); g.drawImage(ov, 0, 0);
  return out.toDataURL('image/jpeg', .92);
}
window.DUR = DUR; window.frame = frame; window.ready = true;
