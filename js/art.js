'use strict';
/* ---------- art library: everything in the games is drawn here, no image files ---------- */
const INK = '#33204f', TAU = Math.PI * 2;
const FONT = 'Fredoka, "Varela Round", Rubik, "Noto Sans Hebrew", "Segoe UI", Arial, sans-serif';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const seeded = s => () => { s = (s * 16807 + 11) % 2147483647; return (s & 0xfffff) / 0x100000; };

const _paths = {};
const P2 = s => _paths[s] || (_paths[s] = new Path2D(s));
function D(c, s, fill, lw, st) { const p = P2(s); if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = st || INK; c.stroke(p); } }
function fs(c, fill, lw, st) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = st || INK; c.stroke(); } }
function O(c, x, y, rx, ry, fill, lw, st, rot) { c.beginPath(); c.ellipse(x, y, rx, ry == null ? rx : ry, rot || 0, 0, TAU); fs(c, fill, lw, st); }
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function R(c, x, y, w, h, r, fill, lw, st) { rr(c, x, y, w, h, r); fs(c, fill, lw, st); }
function L(c, pts, lw, st, fill, close) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); fs(c, fill, lw, st); }
function T(c, s, x, y, sz, fill, o) {
  o = o || {}; c.direction = 'rtl'; c.textAlign = o.al || 'center'; c.textBaseline = 'middle';
  c.font = `${o.w || 700} ${sz}px ${FONT}`;
  if (o.max) { const m = c.measureText(s).width; if (m > o.max) { sz *= o.max / m; c.font = `${o.w || 700} ${sz}px ${FONT}`; } }
  if (o.st) { c.lineWidth = o.lw || sz * .24; c.strokeStyle = o.st; c.strokeText(s, x, y); }
  c.fillStyle = fill || INK; c.fillText(s, x, y);
}
function shade(hex, a) { // a<0 darker, a>0 lighter
  if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  const n = parseInt(hex.slice(1, 7), 16), f = v => Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}
function lin(c, x0, y0, x1, y1, ...st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; }
function rad(c, x, y, r0, r1, ...st) { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; }
function mk(w, h) { const k = document.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; return [k, c]; }
const gloss = (c, x, y, rx, ry, rot) => O(c, x, y, rx, ry, 'rgba(255,255,255,.6)', 0, 0, rot || 0);
function starPath(c, x, y, r, r2, n, rot) { n = n || 5; r2 = r2 || r * .5; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r2 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
function face(c, x, y, s, mood) {
  c.save(); c.translate(x, y); c.scale(s, s);
  O(c, -9, 0, 3.4, 4.6, INK); O(c, 9, 0, 3.4, 4.6, INK); O(c, -8, -1.6, 1.3, 1.6, '#fff'); O(c, 10, -1.6, 1.3, 1.6, '#fff');
  O(c, -16, 6, 4, 2.6, 'rgba(255,90,130,.45)'); O(c, 16, 6, 4, 2.6, 'rgba(255,90,130,.45)');
  D(c, mood === 'sad' ? 'M-6 11Q0 5 6 11' : 'M-6 6Q0 13 6 6', null, 2.8); c.restore();
}

/* ---------- items: [hebrew name, gender (m/f), draw(c, colour)] in a -50..50 box ---------- */
const IT = {
  sun: ['שמש', 'f', (c, k) => { for (let i = 0; i < 9; i++) { c.save(); c.rotate(i * TAU / 9); D(c, 'M-9 -28L0 -48L9 -28Z', '#ff9f1c', 4); c.restore(); } O(c, 0, 0, 29, 29, k || '#ffd23f', 5); gloss(c, -11, -14, 8, 5, -.6); face(c, 0, 2, 1); }],
  moon: ['ירח', 'm', (c, k) => { D(c, 'M12 -44A45 45 0 1 0 43 20A37 37 0 1 1 12 -44Z', k || '#ffe27a', 5); O(c, -20, 14, 5, 5, 'rgba(51,32,79,.14)'); O(c, -8, 30, 4, 4, 'rgba(51,32,79,.14)'); O(c, -26, -8, 4, 4, 'rgba(51,32,79,.14)'); }],
  star: ['כוכב', 'm', (c, k) => { starPath(c, 0, 4, 46, 23); fs(c, k || '#ffd23f', 5); gloss(c, -14, -10, 8, 4, -.7); face(c, 0, 4, .95); }],
  heart: ['לב', 'm', (c, k) => { D(c, 'M0 42C-62 2 -46 -42 -22 -40C-8 -39 0 -28 0 -22C0 -28 8 -39 22 -40C46 -42 62 2 0 42Z', k || '#ff4d79', 5); gloss(c, -23, -22, 9, 6, -.6); }],
  cloud: ['ענן', 'm', (c, k) => { D(c, 'M-30 26C-56 26 -52 -6 -30 -5C-30 -34 6 -36 11 -14C30 -24 46 -6 38 2C54 8 48 26 32 26Z', k || '#ffffff', 5); D(c, 'M-34 18C-20 24 18 24 36 18', null, 4, 'rgba(90,120,200,.35)'); }],
  tree: ['עץ', 'm', (c, k) => { D(c, 'M-8 46L-6 8L6 8L8 46Z', '#a5673f', 5); D(c, 'M-26 16C-50 14 -48 -14 -30 -16C-32 -40 -6 -50 4 -40C24 -48 42 -28 32 -14C50 -8 44 18 24 16Z', k || '#4fc35a', 5); O(c, -14, -20, 9, 7, 'rgba(255,255,255,.35)'); O(c, 14, -2, 5, 5, '#ff5a5f', 3); O(c, -12, 4, 5, 5, '#ff5a5f', 3); }],
  flower: ['פרח', 'm', (c, k) => { D(c, 'M0 10C2 26 0 36 0 48', null, 8, '#2f9e4b'); D(c, 'M0 34C14 20 26 24 28 26C22 40 8 42 0 38Z', '#5fd068', 4); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; O(c, Math.cos(a) * 20, -14 + Math.sin(a) * 20, 14, 14, k || '#ff7ab8', 4.5); } O(c, 0, -14, 13, 13, '#ffd23f', 4.5); }],
  mushroom: ['פטרייה', 'f', (c, k) => { D(c, 'M-16 0C-18 20 -20 34 -16 42C-6 48 6 48 16 42C20 34 18 20 16 0Z', '#fff0d8', 5); D(c, 'M-44 6C-46 -56 46 -56 44 6C20 14 -20 14 -44 6Z', k || '#ff4d4d', 5); O(c, -18, -18, 8, 8, '#fff'); O(c, 10, -28, 7, 7, '#fff'); O(c, 24, -8, 7, 6, '#fff'); face(c, 0, 24, .8); }],
  apple: ['תפוח', 'm', (c, k) => { D(c, 'M0 -20C-2 -34 2 -40 8 -46', null, 6, '#8a5030'); D(c, 'M0 -18C-20 -34 -46 -16 -40 12C-36 36 -16 48 0 40C16 48 36 36 40 12C46 -16 20 -34 0 -18Z', k || '#ff4b4b', 5); D(c, 'M6 -30C14 -46 32 -44 36 -40C32 -28 16 -24 6 -30Z', '#5fd068', 4); gloss(c, -22, -6, 6, 11, .3); }],
  banana: ['בננה', 'f', (c, k) => { D(c, 'M28 -44C36 -44 38 -38 34 -32C42 10 8 48 -38 34C-44 32 -44 24 -38 22C-6 20 18 0 22 -34C22 -40 24 -44 28 -44Z', k || '#ffdc3a', 5); D(c, 'M28 -26C28 6 4 30 -30 28', null, 3, 'rgba(51,32,79,.22)'); }],
  strawberry: ['תות', 'm', (c, k) => { D(c, 'M0 46C-30 34 -46 -4 -34 -18C-24 -30 24 -30 34 -18C46 -4 30 34 0 46Z', k || '#ff3f5e', 5); D(c, 'M-28 -26C-14 -18 -10 -14 0 -20C10 -14 14 -18 28 -26C16 -38 8 -34 0 -44C-8 -34 -16 -38 -28 -26Z', '#4fc35a', 4); [[-16, 0], [14, 2], [0, 16], [-8, -8], [22, -8], [-14, 20], [12, 24]].forEach(p => O(c, p[0], p[1], 2.4, 3.4, '#ffe27a')); }],
  carrot: ['גזר', 'm', (c, k) => { D(c, 'M-6 -20C-22 -40 -10 -46 -4 -34C-4 -50 10 -50 8 -32C18 -44 28 -32 10 -18Z', '#4fc35a', 4); D(c, 'M-20 -14C-10 -26 14 -26 22 -14C24 4 8 38 0 47C-8 38 -24 4 -20 -14Z', k || '#ff8a2b', 5); D(c, 'M-14 -2L0 0M18 8L6 10M-8 18L2 20', null, 3.5, 'rgba(51,32,79,.35)'); }],
  watermelon: ['אבטיח', 'm', (c, k) => { D(c, 'M-46 -12A46 46 0 0 0 46 -12Z', '#35b04a', 5); D(c, 'M-36 -12A36 36 0 0 0 36 -12Z', '#fff'); D(c, 'M-31 -12A31 31 0 0 0 31 -12Z', k || '#ff4d5e'); [[-14, -2], [0, 6], [14, -2], [-6, 12], [8, 13]].forEach(p => O(c, p[0], p[1], 2.4, 4, INK)); }],
  cheese: ['גבינה', 'f', (c, k) => { D(c, 'M-44 6L30 -34C40 -28 44 -14 44 6Z', shade(k || '#ffd23f', .3), 5); D(c, 'M-44 6L44 6L44 34L-44 34Z', k || '#ffd23f', 5); O(c, -22, 20, 7, 6, '#e9a915', 3); O(c, 12, 22, 9, 6, '#e9a915', 3); O(c, 18, -8, 7, 5, '#f3c12a', 3); }],
  cookie: ['עוגייה', 'f', (c, k) => { O(c, 0, 0, 42, 41, k || '#e0a15a', 5); O(c, -8, -10, 26, 22, 'rgba(255,255,255,.16)'); [[-18, -16], [10, -20], [22, 4], [-4, 6], [-24, 12], [8, 24]].forEach(p => O(c, p[0], p[1], 6, 5.4, '#5b3524', 2.5)); }],
  candy: ['סוכרייה', 'f', (c, k) => { D(c, 'M-22 0L-46 -18L-46 18ZM22 0L46 -18L46 18Z', shade(k || '#ff5fa2', .35), 5); O(c, 0, 0, 27, 27, k || '#ff5fa2', 5); D(c, 'M-12 -22C6 -12 6 12 -8 24M10 -22C22 -8 20 14 10 23', null, 6, 'rgba(255,255,255,.75)'); }],
  lollipop: ['סוכרייה על מקל', 'f', (c, k) => { R(c, -4, 14, 8, 34, 4, '#fff', 4); O(c, 0, -10, 33, 33, k || '#a56bff', 5); D(c, 'M0 -10C6 -18 16 -8 8 0C-4 10 -22 -4 -14 -20C-4 -36 24 -28 22 -8', null, 6, '#fff'); }],
  icecream: ['גלידה', 'f', (c, k) => { D(c, 'M-24 0L0 48L24 0Z', '#e6a85c', 5); D(c, 'M-14 6L8 32M14 6L-8 32', null, 3, 'rgba(51,32,79,.35)'); O(c, -15, -8, 18, 16, '#fff3c4', 5); O(c, 15, -8, 18, 16, '#9be7d8', 5); O(c, 0, -24, 20, 18, k || '#ff8fc0', 5); O(c, 0, -44, 6, 6, '#ff3f4f', 3.5); gloss(c, -7, -30, 5, 4); }],
  cake: ['עוגה', 'f', (c, k) => { R(c, -38, 2, 76, 40, 8, '#f0bd7a', 5); D(c, 'M-40 8C-40 -18 40 -18 40 8C36 20 26 16 24 8C20 22 8 20 6 8C2 24 -12 22 -14 8C-18 18 -36 22 -40 8Z', k || '#ff8fc0', 5); R(c, -4, -34, 8, 24, 3, '#fff', 4); D(c, 'M0 -48C8 -40 4 -34 0 -34C-4 -34 -8 -40 0 -48Z', '#ff9f1c', 3); }],
  pizza: ['פיצה', 'f', (c, k) => { D(c, 'M-42 -30C-20 -46 20 -46 42 -30L0 46Z', '#e6a85c', 5); D(c, 'M-33 -22C-16 -34 16 -34 33 -22L0 36Z', k || '#ffd23f'); O(c, -10, -16, 7, 7, '#ff4b4b', 3); O(c, 13, -14, 7, 7, '#ff4b4b', 3); O(c, 1, 6, 6, 6, '#ff4b4b', 3); }],
  egg: ['ביצה', 'f', (c, k) => { D(c, 'M0 -44C24 -44 36 -8 36 10C36 32 20 44 0 44C-20 44 -36 32 -36 10C-36 -8 -24 -44 0 -44Z', k || '#fff4dc', 5); D(c, 'M-34 0L-20 10L-8 -2L4 10L16 -2L34 8', null, 5, '#5bc8e8'); O(c, -14, 26, 5, 5, '#ff8fc0'); O(c, 12, 28, 5, 5, '#ff8fc0'); gloss(c, -12, -24, 5, 9, .4); }],
  fish: ['דג', 'm', (c, k) => { D(c, 'M18 0L46 -24C40 -8 40 8 46 24Z', shade(k || '#ff8a2b', -.12), 5); D(c, 'M-10 -20C-4 -40 14 -34 18 -20Z', shade(k || '#ff8a2b', -.12), 4); O(c, -8, 0, 36, 25, k || '#ff8a2b', 5); D(c, 'M4 -20C12 -8 12 8 4 20', null, 4, 'rgba(255,255,255,.7)'); O(c, -24, -5, 7, 7, '#fff', 3.5); O(c, -26, -5, 3, 3.6, INK); D(c, 'M-36 9Q-28 14 -22 8', null, 3); }],
  octopus: ['תמנון', 'm', (c, k) => { const q = k || '#a56bff'; D(c, 'M-28 4C-46 20 -44 40 -34 36C-28 32 -28 24 -20 20C-24 40 -14 48 -8 40C-4 34 -4 28 0 22C4 28 4 34 8 40C14 48 24 40 20 20C28 24 28 32 34 36C44 40 46 20 28 4Z', q, 5); D(c, 'M-32 6C-38 -56 38 -56 32 6C20 16 -20 16 -32 6Z', q, 5); D(c, 'M-28 5C-14 14 14 14 28 5', null, 6, q); gloss(c, -14, -30, 7, 5, -.5); face(c, 0, -10, 1.1); }],
  snail: ['שבלול', 'm', (c, k) => { D(c, 'M-44 40C-50 10 -40 -2 -30 0C-20 2 -22 22 -14 26L36 28C46 28 48 38 42 42Z', '#ffd9a0', 5); D(c, 'M-36 2L-42 -16M-28 1L-24 -16', null, 4.5); O(c, -42, -18, 4, 4, INK); O(c, -24, -18, 4, 4, INK); O(c, 12, 4, 29, 28, k || '#ff8a5c', 5); D(c, 'M12 4C18 -4 26 4 20 12C10 22 -8 12 -4 -4C2 -20 30 -18 34 2', null, 5, shade(k || '#ff8a5c', -.35)); D(c, 'M-40 16Q-36 20 -32 16', null, 3); }],
  turtle: ['צב', 'm', (c, k) => { O(c, -26, 32, 9, 9, '#8fdc6a', 4.5); O(c, 20, 32, 9, 9, '#8fdc6a', 4.5); O(c, 40, 4, 13, 14, '#8fdc6a', 5); D(c, 'M-40 26C-44 -40 32 -40 30 26Z', k || '#3aa655', 5); D(c, 'M-22 24L-14 0L6 0L12 24M-14 0L-20 -16M6 0L12 -14', null, 4, shade(k || '#3aa655', -.35)); O(c, 43, 1, 3, 4, INK); D(c, 'M38 11Q43 14 48 10', null, 3); }],
  butterfly: ['פרפר', 'm', (c, k) => { const q = k || '#5bb8ff'; D(c, 'M0 -4C-14 -48 -54 -42 -44 -10C-40 4 -20 6 0 2ZM0 -4C14 -48 54 -42 44 -10C40 4 20 6 0 2Z', q, 5); D(c, 'M0 2C-20 4 -40 14 -30 32C-20 44 -4 28 0 10ZM0 2C20 4 40 14 30 32C20 44 4 28 0 10Z', shade(q, .35), 5); O(c, -28, -18, 7, 8, '#fff'); O(c, 28, -18, 7, 8, '#fff'); O(c, 0, 4, 6, 24, INK); D(c, 'M-2 -20C-4 -34 -10 -38 -14 -38M2 -20C4 -34 10 -38 14 -38', null, 3.5); }],
  ladybug: ['חיפושית', 'f', (c, k) => { O(c, 0, -24, 18, 15, INK, 4); D(c, 'M-8 -36L-14 -46M8 -36L14 -46', null, 4); O(c, 0, 8, 37, 35, k || '#ff4b4b', 5); D(c, 'M0 -26L0 42', null, 5); [[-18, -4], [18, -4], [-20, 18], [20, 18], [-8, 32], [9, 32]].forEach(p => O(c, p[0], p[1], 6, 6, INK)); O(c, -7, -26, 4, 4.6, '#fff'); O(c, 7, -26, 4, 4.6, '#fff'); O(c, -6, -26, 2, 2.6, INK); O(c, 8, -26, 2, 2.6, INK); }],
  bee: ['דבורה', 'f', (c, k) => { O(c, -8, -26, 13, 19, 'rgba(210,240,255,.95)', 4, INK, -.4); O(c, 14, -26, 13, 19, 'rgba(210,240,255,.95)', 4, INK, .4); O(c, 0, 8, 38, 26, k || '#ffd23f', 5); D(c, 'M-2 -17C-8 0 -8 16 -2 33M16 -14C22 0 22 16 16 30', null, 9); O(c, -20, 4, 3.6, 5, INK); O(c, -27, 13, 4, 3, 'rgba(255,90,130,.5)'); D(c, 'M-28 7Q-24 12 -19 13', null, 3); D(c, 'M38 8L48 10', null, 5); }],
  duck: ['ברווז', 'm', (c, k) => { const q = k || '#ffd83d'; D(c, 'M-10 -4C-40 -10 -34 -46 -10 -44C10 -44 14 -26 8 -12C24 -8 34 -12 44 -20C48 14 28 42 -4 40C-40 40 -44 6 -10 -4Z', q, 5); D(c, 'M-32 -26C-44 -30 -50 -22 -46 -18C-44 -14 -36 -14 -30 -16Z', '#ff8a2b', 4); O(c, -14, -28, 3.8, 5, INK); D(c, 'M2 8C16 2 26 8 28 14C18 28 2 24 2 8Z', shade(q, -.12), 4); }],
  whale: ['לווייתן', 'm', (c, k) => { const q = k || '#4a9df0'; D(c, 'M-46 8C-46 -26 -6 -32 14 -10C24 0 32 -2 34 -14C24 -18 22 -32 28 -34C34 -34 38 -28 38 -24C40 -30 46 -34 50 -30C54 -20 46 -14 42 -14C44 16 24 36 -8 36C-32 36 -46 26 -46 8Z', q, 5); D(c, 'M-44 16C-30 24 -4 24 12 14C6 30 -8 34 -18 33C-34 33 -43 26 -44 16Z', '#e8f6ff'); O(c, -26, 2, 3.6, 5, INK); D(c, 'M-14 -30C-14 -42 -24 -44 -26 -38M-14 -30C-14 -42 -4 -46 -2 -38', null, 5, '#7fd6ff'); }],
  car: ['מכונית', 'f', (c, k) => { D(c, 'M-26 -6C-22 -30 -16 -32 0 -32C18 -32 24 -26 30 -6Z', '#c9f0ff', 5); D(c, 'M2 -31L2 -6', null, 5); D(c, 'M-46 20C-48 0 -42 -6 -26 -6L30 -6C44 -6 48 4 46 20Z', k || '#ff4b4b', 5); O(c, -24, 22, 12, 12, INK); O(c, 24, 22, 12, 12, INK); O(c, -24, 22, 5, 5, '#fff'); O(c, 24, 22, 5, 5, '#fff'); O(c, 41, 6, 4, 5, '#ffe27a', 3); }],
  boat: ['סירה', 'f', (c, k) => { D(c, 'M2 -46L2 14', null, 6, '#8a5030'); D(c, 'M8 -42C30 -30 36 -8 36 6L8 6Z', '#fff', 5); D(c, 'M-4 -34C-18 -22 -26 -6 -28 6L-4 6Z', k || '#ff4b6e', 5); D(c, 'M-46 14L46 14C42 34 30 42 16 42L-18 42C-32 42 -42 34 -46 14Z', '#c97b45', 5); D(c, 'M-40 26L40 26', null, 3.5, 'rgba(51,32,79,.35)'); }],
  rocket: ['חללית', 'f', (c, k) => { D(c, 'M-12 30C-14 40 -6 42 0 50C6 42 14 40 12 30Z', '#ff9f1c', 4); D(c, 'M-18 6C-34 12 -36 26 -34 36L-14 28ZM18 6C34 12 36 26 34 36L14 28Z', k || '#ff4b6e', 5); D(c, 'M0 -48C22 -30 24 4 16 32L-16 32C-24 4 -22 -30 0 -48Z', '#f5f7ff', 5); D(c, 'M0 -48C10 -40 15 -32 18 -22L-18 -22C-15 -32 -10 -40 0 -48Z', k || '#ff4b6e', 5); O(c, 0, -2, 11, 11, '#6fd3ff', 4.5); }],
  balloon: ['בלון', 'm', (c, k) => { D(c, 'M0 26C-8 34 8 40 0 50', null, 3.5); D(c, 'M0 -46C26 -46 34 -24 30 -8C26 10 10 22 0 24C-10 22 -26 10 -30 -8C-34 -24 -26 -46 0 -46Z', k || '#ff4b6e', 5); D(c, 'M-6 24L6 24L4 30L-4 30Z', k || '#ff4b6e', 4); gloss(c, -13, -26, 6, 10, .4); }],
  house: ['בית', 'm', (c, k) => { R(c, 16, -42, 12, 22, 2, '#c97b45', 4); R(c, -32, -8, 64, 52, 4, '#fff0d0', 5); D(c, 'M-44 -4L0 -42L44 -4Z', k || '#ff5a4f', 5); R(c, -9, 14, 18, 30, 6, '#8a5030', 4.5); R(c, -27, 4, 14, 14, 3, '#8fe0ff', 4); R(c, 13, 4, 14, 14, 3, '#8fe0ff', 4); O(c, 4, 30, 2, 2, '#ffd23f'); }],
  umbrella: ['מטרייה', 'f', (c, k) => { D(c, 'M0 -40L0 32C0 46 -18 46 -16 32', null, 6); D(c, 'M-46 4C-44 -50 44 -50 46 4C36 -6 24 -6 16 4C8 -6 -8 -6 -16 4C-24 -6 -36 -6 -46 4Z', k || '#a56bff', 5); D(c, 'M-16 4C-16 -18 -8 -34 0 -38C8 -34 16 -18 16 4C8 -6 -8 -6 -16 4Z', shade(k || '#a56bff', .4), 4); }],
  ball: ['כדור', 'm', (c, k) => { O(c, 0, 0, 42, 42, '#fff', 5); D(c, 'M0 0L-14 -39.5A42 42 0 0 1 28 -31ZM0 0L42 2A42 42 0 0 1 18 38ZM0 0L-16 38.6A42 42 0 0 1 -41 -8Z', k || '#ff4b4b', 4); O(c, 0, 0, 8, 8, '#ffd23f', 4); gloss(c, -18, -22, 8, 5, -.7); O(c, 0, 0, 42, 42, null, 5); }],
  key: ['מפתח', 'm', (c, k) => { const q = k || '#ffc928'; D(c, 'M-4 -6L40 -6L40 18L30 18L30 6L22 6L22 14L12 14L12 6L-4 6Z', q, 5); O(c, -22, 0, 21, 21, q, 5); O(c, -22, 0, 8, 8, '#fff', 4.5); gloss(c, -32, -12, 5, 3, -.7); }],
  crown: ['כתר', 'm', (c, k) => { D(c, 'M-40 30L-44 -20L-20 2L0 -34L20 2L44 -20L40 30Z', k || '#ffc928', 5); R(c, -40, 22, 80, 14, 5, shade(k || '#ffc928', -.12), 5); O(c, 0, -34, 6, 6, '#ff4b6e', 4); O(c, -44, -20, 5, 5, '#5bb8ff', 4); O(c, 44, -20, 5, 5, '#5bb8ff', 4); O(c, 0, 10, 6, 7, '#ff4b6e', 3.5); O(c, -20, 13, 4, 5, '#5fd068', 3); O(c, 20, 13, 4, 5, '#5fd068', 3); }],
  gift: ['מתנה', 'f', (c, k) => { D(c, 'M0 -22C-10 -46 -34 -42 -28 -28C-24 -20 -8 -20 0 -22C8 -20 24 -20 28 -28C34 -42 10 -46 0 -22Z', '#ffd23f', 5); R(c, -34, -6, 68, 48, 5, k || '#5bb8ff', 5); R(c, -40, -22, 80, 20, 5, shade(k || '#5bb8ff', .25), 5); R(c, -7, -22, 14, 64, 0, '#ffd23f', 4); }],
  hat: ['כובע', 'm', (c, k) => { D(c, 'M-28 22L-22 -34C-10 -42 10 -42 22 -34L28 22Z', k || '#7a4bff', 5); D(c, 'M-27 8L27 8L28 22L-28 22Z', '#ffd23f', 4); O(c, 0, 26, 45, 11, k || '#7a4bff', 5); gloss(c, -10, -20, 4, 9, .1); }],
  glasses: ['משקפיים', 'm', (c, k) => { D(c, 'M-44 -8L-48 -20M44 -8L48 -20M-6 -2Q0 -8 6 -2', null, 7); O(c, -25, 2, 20, 20, 'rgba(180,235,255,.95)', 8, k || '#ff4b6e'); O(c, 25, 2, 20, 20, 'rgba(180,235,255,.95)', 8, k || '#ff4b6e'); O(c, -25, 2, 24, 24, null, 3); O(c, 25, 2, 24, 24, null, 3); gloss(c, -31, -5, 6, 4, -.7); gloss(c, 19, -5, 6, 4, -.7); }],
  drum: ['תוף', 'm', (c, k) => { D(c, 'M-38 -14L-38 26C-34 44 34 44 38 26L38 -14Z', k || '#ff4b4b', 5); D(c, 'M-38 -8L-20 34L0 -2L20 34L38 -8', null, 4, '#fff'); O(c, 0, -14, 38, 13, '#fff4dc', 5); D(c, 'M-20 -18L-44 -44M18 -18L42 -44', null, 6, '#a5673f'); O(c, -20, -18, 5, 5, '#a5673f', 3); O(c, 18, -18, 5, 5, '#a5673f', 3); }],
  bell: ['פעמון', 'm', (c, k) => { O(c, 0, 34, 9, 9, '#e08a1c', 5); D(c, 'M-38 28C-26 18 -28 -4 -24 -18C-18 -40 18 -40 24 -18C28 -4 26 18 38 28Z', k || '#ffc928', 5); O(c, 0, -40, 7, 7, '#e08a1c', 4); gloss(c, -10, -14, 5, 10, .2); }],
  snowman: ['איש שלג', 'm', (c, k) => { O(c, 0, 22, 27, 25, '#fff', 5); O(c, 0, -14, 20, 19, '#fff', 5); R(c, -14, -48, 28, 18, 3, INK, 3); R(c, -20, -34, 40, 6, 3, INK, 3); D(c, 'M-18 0C-8 8 8 8 18 0L20 6C8 14 -8 14 -20 6Z', k || '#ff4b4b', 4); O(c, -6, -18, 2.6, 3.4, INK); O(c, 6, -18, 2.6, 3.4, INK); D(c, 'M-2 -13L14 -9L-2 -7Z', '#ff8a2b', 3); O(c, 0, 20, 2.6, 2.6, INK); O(c, 0, 31, 2.6, 2.6, INK); }],
  cactus: ['קקטוס', 'm', (c, k) => { D(c, 'M-26 24L26 24L20 47L-20 47Z', '#ff8a5c', 5); D(c, 'M-14 24L-14 6C-36 8 -38 -6 -36 -18C-34 -26 -24 -24 -24 -16L-24 -8L-14 -8L-14 -30C-12 -48 12 -48 14 -30L14 0L22 0L22 -8C24 -16 34 -16 36 -8C38 8 32 14 14 14L14 24Z', k || '#4fc35a', 5); D(c, 'M0 -34L0 -26M-4 2L-4 8M6 -8L6 -2', null, 3, '#fff'); O(c, 2, -44, 7, 6, '#ff7ab8', 3.5); }],
  ghost: ['רוח רפאים', 'f', (c, k) => { D(c, 'M-34 42C-38 -14 -30 -44 0 -44C30 -44 38 -14 34 42C26 48 20 34 12 40C6 46 -6 46 -12 40C-20 34 -26 48 -34 42Z', k || '#f4f0ff', 5); O(c, -11, -12, 5.5, 8, INK); O(c, 11, -12, 5.5, 8, INK); O(c, -9.5, -15, 2, 2.6, '#fff'); O(c, 12.5, -15, 2, 2.6, '#fff'); O(c, 0, 8, 6, 8, INK); O(c, -21, 2, 5, 3, 'rgba(255,90,130,.45)'); O(c, 21, 2, 5, 3, 'rgba(255,90,130,.45)'); }],
  gem: ['יהלום', 'm', (c, k) => { const q = k || '#3fd8e8'; D(c, 'M-24 -32L24 -32L46 -8L0 42L-46 -8Z', q, 5); D(c, 'M-24 -32L-14 -8L0 -32L14 -8L24 -32ZM-46 -8L-14 -8L0 42Z', shade(q, .4)); D(c, 'M-46 -8L46 -8M-14 -8L0 42L14 -8M-24 -32L-14 -8L0 -32L14 -8L24 -32', null, 3.5); }],
  book: ['ספר', 'm', (c, k) => { D(c, 'M-46 -26C-30 -36 -12 -34 0 -24C12 -34 30 -36 46 -26L46 32C30 24 12 26 0 36C-12 26 -30 24 -46 32Z', k || '#5b7cff', 5); D(c, 'M-40 -24C-28 -30 -10 -28 0 -18L0 28C-10 18 -28 18 -40 24ZM40 -24C28 -30 10 -28 0 -18L0 28C10 18 28 18 40 24Z', '#fffaf0', 4); D(c, 'M-32 -12L-10 -8M-32 0L-10 4M32 -12L10 -8M32 0L10 4', null, 3, '#b9acd6'); }],
  clock: ['שעון', 'm', (c, k) => { D(c, 'M-26 32L-34 44M26 32L34 44', null, 7); O(c, -26, -32, 12, 10, '#ffc928', 5, INK, -.7); O(c, 26, -32, 12, 10, '#ffc928', 5, INK, .7); O(c, 0, 2, 38, 38, k || '#ff4b6e', 5); O(c, 0, 2, 28, 28, '#fff', 4); D(c, 'M0 -16L0 2L13 9', null, 5); }],
  boot: ['מגף', 'm', (c, k) => { D(c, 'M-24 -40L10 -40L10 4C24 6 44 10 44 30L44 36L-24 36Z', k || '#a5673f', 5); R(c, -28, 32, 74, 11, 4, '#5b3524', 4); R(c, -29, -46, 44, 13, 5, shade(k || '#a5673f', .25), 4.5); }],
  sock: ['גרב', 'f', (c, k) => { D(c, 'M-18 -44L18 -44L18 4C20 14 42 14 42 28C42 42 26 44 10 42C-10 40 -18 28 -18 10Z', k || '#5fd0c8', 5); D(c, 'M-18 -22L18 -22M-18 -8L18 -8', null, 7, '#fff'); R(c, -21, -48, 42, 14, 5, '#ff7ab8', 4.5); }],
  bulb: ['נורה', 'f', (c, k) => { R(c, -13, 22, 26, 22, 6, '#a7a3b5', 5); D(c, 'M-12 30L12 30M-12 37L12 37', null, 3); D(c, 'M-14 22C-14 10 -34 4 -34 -16C-34 -58 34 -58 34 -16C34 4 14 10 14 22Z', k || '#ffe85a', 5); D(c, 'M-8 20L-10 -6L0 2L10 -6L8 20', null, 3.5, '#e08a1c'); gloss(c, -16, -26, 6, 9, .5); }],
  anchor: ['עוגן', 'm', (c, k) => { const q = k || '#5b7cff'; D(c, 'M0 -18L0 40M-20 -8L20 -8M-38 10C-36 34 -14 42 0 42C14 42 36 34 38 10', null, 16); D(c, 'M0 -18L0 40M-20 -8L20 -8M-38 10C-36 34 -14 42 0 42C14 42 36 34 38 10', null, 7, q); O(c, 0, -30, 11, 11, q, 5); O(c, 0, -30, 4, 4, '#fff', 3); }],
  icecube: ['קוביית קרח', 'f', (c, k) => { R(c, -34, -34, 68, 68, 14, k || '#a5e8ff', 5); D(c, 'M-22 -18L-6 -24M-22 0L10 -22', null, 6, '#fff'); face(c, 2, 8, 1); }],
  butter: ['כפתור', 'm', (c, k) => { O(c, 0, 0, 40, 40, k || '#ff9f1c', 5); O(c, 0, 0, 28, 28, null, 4, shade(k || '#ff9f1c', -.25)); [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(p => O(c, p[0], p[1], 4.5, 4.5, INK)); }],
  shark: ['כריש', 'm', (c, k) => { const q = k || '#7b93b8'; D(c, 'M-4 -18L10 -42L18 -14Z', q, 5); D(c, 'M30 0L50 -22L46 2L50 22Z', q, 5); D(c, 'M-48 2C-34 -24 14 -28 36 2C18 26 -28 28 -48 2Z', q, 5); D(c, 'M-44 6C-26 18 10 18 28 8C12 22 -26 26 -44 6Z', '#fff'); O(c, -26, -5, 4, 5, INK); D(c, 'M-40 8L-35 14L-30 8L-25 14L-20 8', null, 3.5); }],
  jelly: ['מדוזה', 'f', (c, k) => { const q = k || '#ff8fe0'; D(c, 'M-20 4C-28 18 -14 26 -20 42M-6 6C-12 20 2 28 -4 46M8 6C2 20 16 28 10 46M22 4C16 18 28 26 22 40', null, 5, q); D(c, 'M-36 6C-38 -52 38 -52 36 6C28 14 20 2 12 8C4 14 -4 14 -12 8C-20 2 -28 14 -36 6Z', q, 5); face(c, 0, -12, 1); }]
};
const ITEM_KEYS = Object.keys(IT);
const iname = k => IT[k][0];

/* sprites are rendered once at device resolution, with a white sticker border */
let SPR = {}, SPRN = 0, SPR_SCALE = 1;
function sprites(scale) { if (Math.abs(scale - SPR_SCALE) > .01) { SPR = {}; SPRN = 0; SPR_SCALE = scale; } }
function stickerize(src, b) {
  const [k, c] = mk(src.width, src.height), [m, mc] = mk(src.width, src.height);
  mc.drawImage(src, 0, 0); mc.globalCompositeOperation = 'source-in'; mc.fillStyle = '#fff'; mc.fillRect(0, 0, m.width, m.height);
  for (let i = 0; i < 20; i++) c.drawImage(m, Math.cos(i * TAU / 20) * b, Math.sin(i * TAU / 20) * b);
  c.drawImage(src, 0, 0); return k;
}
function cached(key, w, h, fn, sticker) {
  const id = key + '|' + w.toFixed(0) + 'x' + h.toFixed(0) + (sticker ? 's' + sticker : '');
  let s = SPR[id];
  if (!s) {
    if (SPRN > 420) { SPR = {}; SPRN = 0; }
    const q = SPR_SCALE, [k, c] = mk(w * q, h * q); c.scale(q, q); c.translate(w / 2, h / 2); fn(c);
    s = SPR[id] = sticker ? stickerize(k, sticker * q) : k; SPRN++;
  }
  return s;
}
/* draw an item centred on x,y.  o: {col, rot, flip, a, plain} */
function I(c, name, x, y, size, o) {
  o = o || {}; const b = o.plain ? 0 : Math.max(2.5, size * .045), box = size * 1.34;
  const s = cached('i' + name + (o.col || ''), box, box, k => { k.scale(size / 100, size / 100); IT[name][2](k, o.col); }, b);
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); if (o.s) c.scale(o.s, o.s); if (o.a != null) c.globalAlpha *= o.a;
  c.drawImage(s, -box / 2, -box / 2, box, box); c.restore();
}

/* ---------- the player characters ---------- */
const AV = [
  { k: 'cat', n: 'חתול', b: '#ff9b3d', d: '#e57a1c', l: '#ffe6c4' }, { k: 'bunny', n: 'ארנב', b: '#ff9fcb', d: '#f070ab', l: '#ffe4f1' },
  { k: 'bear', n: 'דוב', b: '#c2814f', d: '#9c5f34', l: '#f2d3ae' }, { k: 'frog', n: 'צפרדע', b: '#5fd068', d: '#38a84a', l: '#dff8c8' },
  { k: 'panda', n: 'פנדה', b: '#ffffff', d: '#4a4063', l: '#ffffff' }, { k: 'penguin', n: 'פינגווין', b: '#3f7fe8', d: '#2a5cc0', l: '#ffffff' },
  { k: 'dragon', n: 'דרקון', b: '#9b6dff', d: '#7443e0', l: '#ffe27a' }, { k: 'chick', n: 'אפרוח', b: '#ffd83d', d: '#f5ab1a', l: '#fff3b8' }];
/* x,y = between the feet, h = height.  o:{t,mood,walk,look,flip,rot,sq,arms,hat} */
function creature(c, x, y, h, i, o) {
  o = o || {}; const a = AV[(i || 0) % 8], k = a.k, t = (o.t || 0) + i * 1.7, s = h / 100, lw = 4;
  const br = Math.sin(t * 3) * .015, sq = o.sq || 0;
  c.save(); c.translate(x, y); if (!o.noShadow) O(c, 0, 1, 32 * s, 6 * s, 'rgba(40,20,70,.2)');
  if (o.rot) c.rotate(o.rot); c.scale((o.flip ? -1 : 1) * s * (1 - br + sq), s * (1 + br - sq));
  const w = o.walk, f1 = w == null ? 0 : Math.max(0, Math.sin(w)) * 10, f2 = w == null ? 0 : Math.max(0, -Math.sin(w)) * 10;
  const beak = k === 'penguin' || k === 'chick', fc = beak ? '#ff9d2e' : a.d;
  if (k === 'cat') { const q = Math.sin(t * 2) * 6; c.beginPath(); c.moveTo(28, -16); c.bezierCurveTo(56, -14, 44 + q, -50, 56 + q, -56); fs(c, null, 15); fs(c, null, 8, a.b); }
  if (k === 'dragon') { D(c, 'M26 -18C46 -16 52 -26 58 -36C62 -12 44 0 24 -6Z', a.b, lw); D(c, 'M28 -52C48 -74 62 -62 58 -50C52 -52 50 -44 48 -40C42 -44 36 -40 30 -36ZM-28 -52C-48 -74 -62 -62 -58 -50C-52 -52 -50 -44 -48 -40C-42 -44 -36 -40 -30 -36Z', '#ffb04d', lw); }
  O(c, -15, -5 - f1, 13, 7.5, fc, lw); O(c, 15, -5 - f2, 13, 7.5, fc, lw);
  // ears / tops
  if (k === 'cat') D(c, 'M-34 -70L-32 -108L-6 -90ZM34 -70L32 -108L6 -90Z', a.b, lw), D(c, 'M-28 -80L-27 -98L-15 -88ZM28 -80L27 -98L15 -88Z', '#ffb8c8');
  if (k === 'bunny') { const q = Math.sin(t * 2) * .06; c.save(); c.translate(-14, -84); c.rotate(-.14 + q); O(c, 0, -22, 10, 26, a.b, lw); O(c, 0, -20, 4.6, 17, a.l); c.restore(); c.save(); c.translate(14, -84); c.rotate(.2 - q); O(c, 0, -22, 10, 26, a.b, lw); O(c, 0, -20, 4.6, 17, a.l); c.restore(); }
  if (k === 'bear' || k === 'panda') { const e = k === 'panda' ? a.d : a.b; O(c, -26, -84, 13, 13, e, lw); O(c, 26, -84, 13, 13, e, lw); if (k === 'bear') { O(c, -26, -84, 6, 6, a.l); O(c, 26, -84, 6, 6, a.l); } }
  if (k === 'dragon') D(c, 'M-20 -84C-26 -98 -20 -106 -14 -110C-10 -100 -8 -94 -8 -88ZM20 -84C26 -98 20 -106 14 -110C10 -100 8 -94 8 -88Z', '#ffe27a', lw);
  if (k === 'chick') D(c, 'M-4 -88C-16 -102 -8 -108 -2 -98C-4 -112 8 -112 5 -98C12 -106 18 -98 6 -88Z', a.d, lw);
  if (k === 'penguin') D(c, 'M-2 -90C-8 -104 4 -106 4 -98C10 -104 14 -96 6 -90Z', a.b, lw);
  // arms
  const up = o.arms === 'up', ay = up ? -Math.abs(Math.sin(t * 7)) * 8 : 0, ac = k === 'panda' ? a.d : k === 'chick' ? a.d : a.b;
  if (up) { O(c, -40, -64 + ay, 8, 17, ac, lw, INK, -.5); O(c, 40, -64 + ay, 8, 17, ac, lw, INK, .5); }
  else { O(c, -37, -34, 8, 15, ac, lw, INK, .35 + br * 4); O(c, 37, -34, 8, 15, ac, lw, INK, -.35 - br * 4); }
  D(c, 'M0 -94C27 -94 38 -68 38 -42C38 -15 25 -5 0 -5C-25 -5 -38 -15 -38 -42C-38 -68 -27 -94 0 -94Z', a.b, lw);
  if (k === 'penguin') D(c, 'M0 -66C8 -84 30 -78 30 -56C30 -46 27 -44 27 -34C27 -14 14 -9 0 -9C-14 -9 -27 -14 -27 -34C-27 -44 -30 -46 -30 -56C-30 -78 -8 -84 0 -66Z', '#fff');
  else if (k !== 'panda') O(c, 0, -26, 21, 17, a.l);
  if (k === 'panda') { O(c, 0, -26, 21, 17, '#efeaf8'); O(c, -14, -63, 10, 12, a.d, 0, 0, .3); O(c, 14, -63, 10, 12, a.d, 0, 0, -.3); }
  if (k === 'dragon') D(c, 'M-14 -20Q0 -14 14 -20M-17 -29Q0 -22 17 -29', null, 2.6, '#f0b53c');
  if (k === 'cat') D(c, 'M-4 -92L-3 -83M4 -92L3 -83M-37 -50L-29 -48M37 -50L29 -48', null, 4, a.d);
  D(c, 'M37 -52C41 -16 25 -7 0 -7C-12 -7 -22 -9 -28 -14C2 -8 28 -20 30 -72C35 -66 36 -58 37 -52Z', 'rgba(51,32,79,.12)');
  gloss(c, -18, -80, 8, 4.5, -.6);
  // face
  const lx = (o.look ? o.look[0] : Math.sin(t * .7) * .6) * 2.2, ly = (o.look ? o.look[1] : 0) * 2.2, m = o.mood || 'happy';
  const blink = (t % 3.4) < .13 || m === 'sleep', ey = k === 'frog' ? -88 : -62, ex = k === 'frog' ? 19 : 13.5;
  if (k === 'frog') { O(c, -19, -86, 14, 14, a.b, lw); O(c, 19, -86, 14, 14, a.b, lw); D(c, 'M-30 -76C-20 -70 20 -70 30 -76L30 -66L-30 -66Z', a.b); O(c, -19, -87, 9.5, 9.5, '#fff', 2.5); O(c, 19, -87, 9.5, 9.5, '#fff', 2.5); }
  if (blink) { D(c, `M${-ex - 5} ${ey}Q${-ex} ${ey + 4} ${-ex + 5} ${ey}M${ex - 5} ${ey}Q${ex} ${ey + 4} ${ex + 5} ${ey}`, null, 3.4); }
  else { const r = m === 'wow' ? 6.6 : 5.6;[-ex, ex].forEach(q => { O(c, q + lx, ey + ly, r, r * 1.22, INK); O(c, q + lx + 1.8, ey + ly - 2.6, 2.1, 2.5, '#fff'); O(c, q + lx - 1.6, ey + ly + 2.6, 1, 1.2, '#fff'); }); }
  O(c, -25, -52, 5.5, 3.6, 'rgba(255,80,120,.42)'); O(c, 25, -52, 5.5, 3.6, 'rgba(255,80,120,.42)');
  if (beak) { D(c, m === 'sad' ? 'M-8 -52L0 -57L8 -52L0 -50Z' : 'M-9 -56C-4 -60 4 -60 9 -56C6 -48 -6 -48 -9 -56Z', '#ff9d2e', 3); if (m === 'wow' || up) D(c, 'M-6 -51C-4 -43 4 -43 6 -51Z', '#e0452e', 2.6); }
  else {
    if (k === 'bear' || k === 'panda') { if (k === 'bear') O(c, 0, -52, 11, 8.5, a.l); O(c, 0, -56, 4, 3, INK); }
    else if (k === 'cat' || k === 'bunny') D(c, 'M-3.6 -57L3.6 -57L0 -53Z', '#ff5f8a', 2);
    if (m === 'sad') D(c, 'M-6 -45Q0 -51 6 -45', null, 3);
    else if (m === 'wow') O(c, 0, -47, 4, 5, '#b3263f', 2.6);
    else if (up || m === 'laugh') D(c, 'M-9 -51C-8 -39 8 -39 9 -51Z', '#d9345a', 3), D(c, 'M-4 -44Q0 -47 4 -44', null, 3, '#ff9db4');
    else if (k === 'frog') D(c, 'M-20 -58Q0 -42 20 -58', null, 3.4);
    else D(c, 'M-8 -51Q-4 -46 0 -51Q4 -46 8 -51', null, 3);
    if (k === 'cat') D(c, 'M-24 -46L-36 -44M24 -46L36 -44', null, 2.2);
  }
  if (m === 'sleep') T(c, 'z', 34, -96 + Math.sin(t * 2) * 4, 20, '#7a6bb0');
  if (o.hat) { c.save(); c.translate(0, k === 'bunny' ? -92 : -96); c.scale(.62, .62); IT[o.hat][2](c); c.restore(); }
  c.restore();
}

/* ---------- procedural monsters (detective, cannon, potions…) ---------- */
const MC = ['#ff6b6b', '#4fb8ff', '#6ad35f', '#ffb52e', '#b57bff', '#ff8fd0'];
const MCN = ['אדום', 'כחול', 'ירוק', 'כתום', 'סגול', 'ורוד'];
function monster(c, x, y, h, m, o) { // m:{c,s,e,t,m,p}
  o = o || {}; const s = h / 100, t = (o.t || 0) + (m.c || 0) + (m.e || 0) * 2, col = m.hex || MC[m.c], br = Math.sin(t * 2.6) * .02;
  c.save(); c.translate(x, y); O(c, 0, 1, 34 * s, 6 * s, 'rgba(40,20,70,.2)'); c.scale((o.flip ? -1 : 1) * s * (1 - br), s * (1 + br));
  const dk = shade(col, -.2);
  O(c, -16, -5, 12, 7, dk, 4); O(c, 16, -5, 12, 7, dk, 4);
  const top = m.s === 1 ? -98 : m.s === 2 ? -84 : -88;
  if (m.t === 1) D(c, `M-24 ${top + 14}C-38 ${top - 2} -34 ${top - 14} -28 ${top - 18}C-26 ${top - 6} -16 ${top - 2} -10 ${top + 6}ZM24 ${top + 14}C38 ${top - 2} 34 ${top - 14} 28 ${top - 18}C26 ${top - 6} 16 ${top - 2} 10 ${top + 6}Z`, '#fff3c4', 4);
  if (m.t === 2) { D(c, `M-12 ${top + 6}C-16 ${top - 8} -20 ${top - 14} -24 ${top - 16}M12 ${top + 6}C16 ${top - 8} 20 ${top - 14} 24 ${top - 16}`, null, 4); O(c, -25, top - 18, 6, 6, '#ffd23f', 3.5); O(c, 25, top - 18, 6, 6, '#ffd23f', 3.5); }
  if (m.t === 3) D(c, `M-16 ${top + 8}C-22 ${top - 14} -12 ${top - 14} -8 ${top - 2}C-8 ${top - 22} 6 ${top - 22} 6 ${top - 2}C12 ${top - 16} 22 ${top - 12} 16 ${top + 8}Z`, dk, 4);
  O(c, -38, -36, 7, 13, col, 4, INK, .5); O(c, 38, -36, 7, 13, col, 4, INK, -.5);
  const body = m.s === 1 ? 'M0 -98C22 -98 30 -80 31 -50C32 -18 28 -6 0 -6C-28 -6 -32 -18 -31 -50C-30 -80 -22 -98 0 -98Z'
    : m.s === 2 ? 'M-24 -84L24 -84C36 -84 40 -76 40 -64L40 -24C40 -12 34 -6 22 -6L-22 -6C-34 -6 -40 -12 -40 -24L-40 -64C-40 -76 -36 -84 -24 -84Z'
      : 'M0 -88C28 -88 42 -64 42 -40C42 -16 26 -6 0 -6C-26 -6 -42 -16 -42 -40C-42 -64 -28 -88 0 -88Z';
  D(c, body, col, 4);
  if (m.p === 1) [[-22, -22], [20, -18], [-2, -16], [28, -36], [-29, -40]].forEach((p, i) => O(c, p[0], p[1], 5 - i % 2, 5 - i % 2, dk));
  if (m.p === 2) D(c, 'M-26 -14L26 -14M-27 -25L27 -25M-28 -36L28 -36', null, 5, dk);
  if (m.p === 3) O(c, 0, -23, 19, 14, shade(col, .55));
  gloss(c, -18, top + 16, 8, 4.5, -.5);
  const ey = -60, lx = Math.sin(t * .9) * 2, eye = (q, r) => { O(c, q, ey, r, r * 1.05, '#fff', 3.4); O(c, q + lx, ey + 1, r * .5, r * .56, INK); O(c, q + lx + r * .18, ey - r * .2, r * .17, r * .2, '#fff'); };
  if ((t % 4) < .13 || o.mood === 'sleep') D(c, `M-16 ${ey}Q-10 ${ey + 5} -4 ${ey}M4 ${ey}Q10 ${ey + 5} 16 ${ey}`, null, 3.6);
  else if (m.e === 1) eye(0, 15); else if (m.e === 3) { eye(-18, 8.5); eye(0, 9.5); eye(18, 8.5); } else { eye(-12, 11); eye(12, 11); }
  if (o.open != null) { const q = 4 + o.open * 14; O(c, 0, -34, 15 + o.open * 5, q, '#7d1838', 3.6); O(c, 0, -34 + q * .5, 9, q * .4, '#ff7f9f'); }
  else if (o.mood === 'sad') D(c, 'M-10 -32Q0 -42 10 -32', null, 3.6);
  else if (m.m === 1) { D(c, 'M-15 -40C-12 -26 12 -26 15 -40Z', '#7d1838', 3.4); D(c, 'M-10 -39.500L-7 -33L-3 -39.500ZM3 -39.500L7 -33L10 -39.500Z', '#fff'); }
  else if (m.m === 2) { D(c, 'M-14 -40Q0 -30 14 -40', null, 3.6); D(c, 'M1 -35L10 -37C12 -26 2 -24 1 -35Z', '#ff6f91', 3); }
  else if (m.m === 3) O(c, 0, -36, 6, 6.5, '#7d1838', 3.4);
  else D(c, 'M-13 -40Q0 -27 13 -40', null, 3.8);
  c.restore();
}
const randMon = () => ({ c: ri(0, 5), s: ri(0, 2), e: ri(1, 3), t: ri(0, 3), m: ri(0, 3), p: ri(0, 3) });

/* ---------- scenery ---------- */
const full = (c, V, f) => { c.fillStyle = f; c.fillRect(V.x0 - 2, V.y0 - 2, V.w + 4, V.h + 4); };
function sky(c, V, ...cols) { full(c, V, lin(c, 0, V.y0, 0, V.y1, ...cols)); }
function hill(c, V, y, amp, len, ph, col, edge) { c.beginPath(); c.moveTo(V.x0 - 10, V.y1 + 10); for (let x = V.x0 - 10; x <= V.x1 + 20; x += 16) c.lineTo(x, y + Math.sin(x / len + ph) * amp + Math.sin(x / len * 2.3 + ph * 2) * amp * .3); c.lineTo(V.x1 + 20, V.y1 + 10); c.closePath(); c.fillStyle = col; c.fill(); if (edge) { c.save(); c.clip(); c.lineWidth = 16; c.strokeStyle = edge; c.stroke(); c.restore(); } }
function puff(c, x, y, s, col, a) { c.save(); c.translate(x, y); c.scale(s, s); if (a != null) c.globalAlpha *= a; D(c, 'M-62 40C-84 40 -88 6 -64 2C-64 -24 -44 -36 -30 -32C-20 -54 14 -54 22 -34C44 -44 66 -22 62 0C88 0 88 40 64 40Z', col || '#fff'); c.restore(); }
function starfield(c, V, n, seed) { const q = seeded(seed || 7); for (let i = 0; i < n; i++) { const x = V.x0 + q() * V.w, y = V.y0 + q() * V.h, r = .8 + q() * 2.6; c.globalAlpha = .35 + q() * .65; O(c, x, y, r, r, q() > .8 ? '#ffe9a8' : '#fff'); } c.globalAlpha = 1; }
function bush(c, x, y, s, col) { col = col || '#3fae55'; c.save(); c.translate(x, y); c.scale(s, s); D(c, 'M-60 0C-80 -30 -50 -52 -34 -40C-28 -70 12 -72 20 -46C44 -58 74 -30 58 0Z', col, 5); D(c, 'M-40 -26C-36 -36 -28 -36 -24 -30M4 -44C10 -52 18 -50 20 -42', null, 5, shade(col, .35)); c.restore(); }
function roundTree(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); D(c, 'M-10 0L-7 -54L7 -54L10 0Z', '#9a6240', 5); D(c, 'M-34 -46C-62 -54 -56 -90 -34 -92C-34 -124 6 -132 16 -112C42 -118 58 -90 44 -74C52 -52 30 -40 14 -46C0 -36 -22 -36 -34 -46Z', col || '#46b85a', 5); D(c, 'M-26 -94C-22 -106 -12 -110 -4 -108', null, 6, 'rgba(255,255,255,.45)'); c.restore(); }
function pine(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); R(c, -7, -20, 14, 20, 2, '#8a5636', 5); const q = col || '#2f9a6a'; D(c, 'M-42 -16L0 -64L42 -16ZM-34 -46L0 -90L34 -46ZM-26 -74L0 -118L26 -74Z', q, 5); D(c, 'M0 -112L-14 -86M0 -84L-18 -60', null, 5, shade(q, .3)); c.restore(); }
function grassTufts(c, V, y, n, col, seed) { const q = seeded(seed || 3); for (let i = 0; i < n; i++) { const x = V.x0 + q() * V.w, yy = y + q() * (V.y1 - y); L(c, [x - 7, yy - 9, x, yy, x + 2, yy - 13, x + 2, yy, x + 9, yy - 8], 4, col); } }
function panel(c, x, y, w, h, o) { o = o || {}; const r = o.r == null ? 26 : o.r; R(c, x, y + 8, w, h, r, 'rgba(40,20,70,.28)'); R(c, x, y, w, h, r, o.f || '#fff', o.lw == null ? 6 : o.lw, o.st); }
function bubble(c, x, y, w, h, tx, ty, o) { o = o || {}; const cx = clamp(tx, x + 40, x + w - 40), below = ty > y + h / 2, by = below ? y + h : y; c.beginPath(); c.moveTo(cx - 22, by); c.lineTo(tx, ty); c.lineTo(cx + 22, by); fs(c, o.f || '#fff', 6); R(c, x, y, w, h, 28, o.f || '#fff', 6); c.fillStyle = o.f || '#fff'; c.fillRect(cx - 19, by - 6, 38, 12); }
function arrow(c, x, y, s, d, col, lw) { c.save(); c.translate(x, y); c.rotate(d * Math.PI / 2); c.scale(s / 100, s / 100); D(c, 'M0 -44L40 0L17 0L17 40L-17 40L-17 0L-40 0Z', col || '#fff', lw == null ? 7 : lw); c.restore(); } // d: 0 up 1 right 2 down 3 left
function check(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); D(c, 'M-34 4L-10 28L36 -26', null, 30, '#fff'); D(c, 'M-34 4L-10 28L36 -26', null, 17, col || '#2fbf5b'); c.restore(); }
function cross(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); D(c, 'M-28 -28L28 28M28 -28L-28 28', null, 30, '#fff'); D(c, 'M-28 -28L28 28M28 -28L-28 28', null, 17, col || '#ff4b5c'); c.restore(); }
