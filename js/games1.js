'use strict';
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // 0 up, 1 right, 2 down, 3 left
const tV = { x0: 0, y0: 0, x1: 320, y1: 200, w: 320, h: 200 };
function dpad(id, x, y, s, c, fn) { for (let d = 0; d < 4; d++) U.btn(id + d, x + DX[d] * s * 1.04 - s / 2, y + DY[d] * s * .98 - s / 2, s, s, { c, ar: d, mute: 1, hold: on => fn(d, on), r: 30 }); }
function flask(c, x, y, s, col, o) {
  o = o || {}; c.save(); c.translate(x, y); c.scale(s / 100, s / 100); if (o.rot) c.rotate(o.rot);
  D(c, 'M-13 -44L13 -44L13 -18C36 -8 42 12 38 26C34 44 18 48 0 48C-18 48 -34 44 -38 26C-42 12 -36 -8 -13 -18Z', 'rgba(255,255,255,.85)', 0);
  D(c, 'M-36 6C-24 0 -12 12 0 6C12 0 24 12 37 5C42 14 40 20 38 26C34 44 18 48 0 48C-18 48 -34 44 -38 26C-40 20 -40 14 -36 6Z', col);
  O(c, -12, 24, 4, 4, 'rgba(255,255,255,.7)'); O(c, 10, 32, 3, 3, 'rgba(255,255,255,.7)'); O(c, 4, 16, 2.6, 2.6, 'rgba(255,255,255,.7)');
  D(c, 'M-13 -44L13 -44L13 -18C36 -8 42 12 38 26C34 44 18 48 0 48C-18 48 -34 44 -38 26C-42 12 -36 -8 -13 -18Z', null, 5); R(c, -18, -52, 36, 12, 5, '#d79a5b', 4.5); D(c, 'M-24 4C-22 -4 -18 -7 -14 -9', null, 5, 'rgba(255,255,255,.9)'); c.restore();
}

/* ============ 1. dark maze ============ */
function mazeDist(K, from) { const d = new Array(K.cols * K.rows).fill(-1), q = [from]; d[from] = 0; while (q.length) { const i = q.shift(); for (let k = 0; k < 4; k++) if (K.open[i] >> k & 1) { const j = i + DX[k] + DY[k] * K.cols; if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } } } return d; }
function doorArt(c, x, y, s, open) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); D(c, 'M-34 44L-34 -8C-34 -52 34 -52 34 -8L34 44Z', '#7a4a2c', 6); if (open) { D(c, 'M-24 44L-24 -6C-24 -38 24 -38 24 -6L24 44Z', '#fff3a8', 4); O(c, 0, 8, 12, 12, '#fff'); } else { D(c, 'M-24 44L-24 -6C-24 -38 24 -38 24 -6L24 44Z', '#c97b45', 4); D(c, 'M-8 -30L-8 44M8 -30L8 44', null, 3, 'rgba(51,32,79,.35)'); O(c, 0, 8, 10, 10, '#ffc928', 4); O(c, 0, 7, 3, 3, INK); L(c, [0, 8, 0, 13], 4); } c.restore(); }
function mazeWalls(c, K, ox, oy, cs, w1, w2, col, x0, x1, y0, y1) {
  for (const p of [0, 1, 2]) {
    c.beginPath(); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = K.open[y * K.cols + x], X0 = ox + x * cs, Y0 = oy + y * cs; if (!(o & 1)) { c.moveTo(X0, Y0); c.lineTo(X0 + cs, Y0); } if (!(o & 8)) { c.moveTo(X0, Y0); c.lineTo(X0, Y0 + cs); } if (!(o & 4) && y === K.rows - 1) { c.moveTo(X0, Y0 + cs); c.lineTo(X0 + cs, Y0 + cs); } if (!(o & 2) && x === K.cols - 1) { c.moveTo(X0 + cs, Y0); c.lineTo(X0 + cs, Y0 + cs); } }
    if (p === 2) { c.save(); c.translate(0, -w2 * .22); } c.lineWidth = p === 0 ? w1 : p === 1 ? w2 : w2 * .3; c.strokeStyle = p === 0 ? INK : p === 1 ? col : shade(col, .45); c.stroke(); if (p === 2) c.restore();
  }
}
G({
  id: 'maze', n: 'המבוך החשוך', c: '#6a4fe0', r: [['שומר המפה', 'רק אתם רואים את כל המפה! הסבירו לחבר לאן ללכת. נגיעה במפה שולחת גחלילית שמאירה את הדרך.'], ['ההרפתקן', 'חשוך כאן! הקשיבו לשומר המפה, לכו עם החצים, קחו את המפתח והגיעו לדלת.']],
  init(lv) {
    const cols = [7, 9, 11][lv], rows = [4, 5, 6][lv], n = cols * rows, open = new Array(n).fill(0), seen = new Array(n).fill(0), st = [ri(0, n - 1)]; seen[st[0]] = 1;
    const nb = (i, k) => { const x = i % cols + DX[k], y = Math.floor(i / cols) + DY[k]; return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x; };
    while (st.length) { const i = st[st.length - 1], o = [0, 1, 2, 3].filter(k => nb(i, k) >= 0 && !seen[nb(i, k)]); if (!o.length) { st.pop(); continue; } const k = pick(o), j = nb(i, k); open[i] |= 1 << k; open[j] |= 1 << (k + 2) % 4; seen[j] = 1; st.push(j); }
    for (let e = 0; e < 3 + lv * 2; e++) { const i = ri(0, n - 1), k = ri(0, 3), j = nb(i, k); if (j >= 0) { open[i] |= 1 << k; open[j] |= 1 << (k + 2) % 4; } }
    const K = { cols, rows, open, lv }; K.start = (rows - 1) * cols; const d = mazeDist(K, K.start); K.key = d.indexOf(Math.max(...d)); const e = mazeDist(K, K.key), m = d.map((v, i) => i === K.key || i === K.start ? -1 : Math.min(v, e[i])); K.door = m.indexOf(Math.max(...m));
    const S = { K, x: 0, y: rows - 1, fx: 0, fy: rows - 1, p: 1, hd: -1, q: -1, has: false, gh: [], fl: [], fc: 0, err: 0, dir: 1 };
    for (let g = 0; g < lv; g++) { const c = pick(d.map((v, i) => v > 4 ? i : -1).filter(i => i >= 0)); S.gh.push({ x: c % cols, y: Math.floor(c / cols), fx: c % cols, fy: Math.floor(c / cols), p: 1, d: 0 }); }
    return S;
  },
  act(S, r, m, E) {
    if (r === 1 && m.a === 'h') { if (m.on) { S.hd = m.d; S.q = m.d; } else if (S.hd === m.d) S.hd = -1; }
    if (r === 0 && m.a === 'f' && S.fc <= 0) { S.fl.push({ x: m.x, y: m.y, t: 5 }); S.fc = 3; E.snd('magic'); }
  },
  tick(S, dt, E) {
    const K = S.K; S.fc = Math.max(0, S.fc - dt); S.fl.forEach(f => f.t -= dt); S.fl = S.fl.filter(f => f.t > 0);
    if (S.p < 1) { S.p = Math.min(1, S.p + dt / .24); if (S.p === 1) { const i = S.y * K.cols + S.x; if (i === K.key && !S.has) { S.has = true; E.snd('star'); E.say(640, 300, 'יש מפתח!', '#ffd23f'); } if (i === K.door) { if (S.has) E.win(E.rate(S.err, 1, 4)); else { E.snd('bad'); E.say(640, 300, 'צריך מפתח!', '#fff'); } } } }
    else { const d = S.q >= 0 ? S.q : S.hd; S.q = -1; if (d >= 0) { S.dir = d; if (K.open[S.y * K.cols + S.x] >> d & 1) { S.fx = S.x; S.fy = S.y; S.x += DX[d]; S.y += DY[d]; S.p = 0; E.snd('step', 1); } else if (!S.bk) { S.bk = .35; E.snd('bump', 1); } } }
    if (S.bk) S.bk = Math.max(0, S.bk - dt);
    const px = lerp(S.fx, S.x, S.p), py = lerp(S.fy, S.y, S.p);
    S.gh.forEach(g => {
      if (g.p < 1) g.p = Math.min(1, g.p + dt / 1.3); else { const o = [0, 1, 2, 3].filter(k => K.open[g.y * K.cols + g.x] >> k & 1), f = o.filter(k => k !== (g.d + 2) % 4); g.d = pick(f.length ? f : o); g.fx = g.x; g.fy = g.y; g.x += DX[g.d]; g.y += DY[g.d]; g.p = 0; }
      if (dist(lerp(g.fx, g.x, g.p), lerp(g.fy, g.y, g.p), px, py) < .55) { S.x = S.fx = K.start % K.cols; S.y = S.fy = Math.floor(K.start / K.cols); S.p = 1; S.hd = -1; S.err += 1; E.snd('bad'); E.shake(); E.say(640, 300, 'בוּוּ! חזרה להתחלה', '#fff'); }
    });
  },
  down(S, r, p, U) { if (r !== 0) return; const m = this.geo(S.K), x = Math.floor((p.x - m.ox) / m.cs), y = Math.floor((p.y - m.oy) / m.cs); if (x >= 0 && y >= 0 && x < S.K.cols && y < S.K.rows) U.send({ a: 'f', x, y }); },
  geo(K) { const cs = Math.min(1140 / K.cols, 580 / K.rows); return { cs, ox: (W - cs * K.cols) / 2, oy: 100 + (590 - cs * K.rows) / 2 }; },
  draw(c, S, r, U) {
    const K = S.K, px = U.sm('px', lerp(S.fx, S.x, S.p), 22, 3), py = U.sm('py', lerp(S.fy, S.y, S.p), 22, 3), has = S.has;
    if (r === 0) {
      const g = this.geo(K), cs = g.cs, at = (x, y) => [g.ox + (x + .5) * cs, g.oy + (y + .5) * cs];
      U.bg('map', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#4a35b8', '#7b4fd0')); starfield(c, V, 90, 5); const w = cs * K.cols, h = cs * K.rows; R(c, g.ox - 34, g.oy - 24, w + 68, h + 62, 30, 'rgba(30,10,70,.4)'); R(c, g.ox - 34, g.oy - 34, w + 68, h + 62, 30, '#ffb84d', 7); for (let y = 0; y < K.rows; y++) for (let x = 0; x < K.cols; x++) { c.fillStyle = (x + y) % 2 ? '#fff6dc' : '#ffedc0'; c.fillRect(g.ox + x * cs, g.oy + y * cs, cs + 1, cs + 1); } mazeWalls(c, K, g.ox, g.oy, cs, 21, 12, '#9468f0', 0, K.cols, 0, K.rows); });
      S.fl.forEach(f => { const [x, y] = at(f.x, f.y); c.fillStyle = rad(c, x, y, 4, cs * .7, 'rgba(255,220,60,.9)', 'rgba(255,220,60,0)'); c.fillRect(x - cs, y - cs, cs * 2, cs * 2); I(c, 'bee', x, y + Math.sin(U.t * 5) * 6, cs * .42); });
      const dr = at(K.door % K.cols, Math.floor(K.door / K.cols)); doorArt(c, dr[0], dr[1], cs * .82, has);
      if (!has) { const k = at(K.key % K.cols, Math.floor(K.key / K.cols)); I(c, 'key', k[0], k[1] + Math.sin(U.t * 4) * 4, cs * .62); }
      const a = at(px, py); creature(c, a[0], a[1] + cs * .33, cs * .62, U.av(1), { t: U.t, walk: S.p < 1 ? U.t * 14 : null, hat: null });
      S.gh.forEach((q, i) => { const p = at(U.sm('gx' + i, lerp(q.fx, q.x, q.p)), U.sm('gy' + i, lerp(q.fy, q.y, q.p))); I(c, 'ghost', p[0], p[1] + Math.sin(U.t * 3 + i) * 5, cs * .66); });
      if (S.fc <= 0) I(c, 'bee', 1200, 660 + Math.sin(U.t * 5) * 6, 76); else { c.save(); c.globalAlpha = .35; I(c, 'bee', 1200, 660, 76); c.restore(); }
    } else {
      const cs = 236, ox = W / 2 - (px + .5) * cs - 60, oy = H / 2 + 20 - (py + .5) * cs; full(c, U.V, '#2a1c58');
      const x0 = clamp(Math.floor((U.V.x0 - ox) / cs), 0, K.cols), x1 = clamp(Math.ceil((U.V.x1 - ox) / cs), 0, K.cols), y0 = clamp(Math.floor((U.V.y0 - oy) / cs), 0, K.rows), y1 = clamp(Math.ceil((U.V.y1 - oy) / cs), 0, K.rows);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const X0 = ox + x * cs, Y0 = oy + y * cs, q = (x * 7 + y * 13) % 9; c.fillStyle = (x + y) % 2 ? '#9c86ee' : '#8d76e2'; c.fillRect(X0, Y0, cs + 1, cs + 1); if (q === 2) I(c, 'mushroom', X0 + 58, Y0 + 180, 50); if (q === 5) I(c, 'flower', X0 + 184, Y0 + 176, 54, { col: '#6fd3ff' }); if (q === 7) { O(c, X0 + 70, Y0 + 66, 14, 9, 'rgba(51,32,79,.16)'); O(c, X0 + 96, Y0 + 76, 8, 5, 'rgba(51,32,79,.16)'); } }
      const dx = ox + (K.door % K.cols + .5) * cs, dy = oy + (Math.floor(K.door / K.cols) + .5) * cs; doorArt(c, dx, dy, 170, has); if (!has) I(c, 'key', ox + (K.key % K.cols + .5) * cs, oy + (Math.floor(K.key / K.cols) + .5) * cs + Math.sin(U.t * 4) * 8, 100);
      S.gh.forEach((q, i) => I(c, 'ghost', ox + (U.sm('gx' + i, lerp(q.fx, q.x, q.p)) + .5) * cs, oy + (U.sm('gy' + i, lerp(q.fy, q.y, q.p)) + .5) * cs + Math.sin(U.t * 3) * 8, 130));
      mazeWalls(c, K, ox, oy, cs, 44, 30, '#5a45c0', x0, x1, y0, y1);
      const cx = ox + (px + .5) * cs, cy = oy + (py + .5) * cs; creature(c, cx, cy + 58, 124, U.av(1), { t: U.t, walk: S.p < 1 ? U.t * 14 : null, flip: S.dir === 3 });
      const li = [{ x: cx, y: cy - 6, r: 215 + Math.sin(U.t * 5) * 6 }]; S.fl.forEach(f => li.push({ x: ox + (f.x + .5) * cs, y: oy + (f.y + .5) * cs, r: 210 * Math.min(1, f.t) })); U.dark(li, '#120638', .975);
      S.fl.forEach(f => I(c, 'bee', ox + (f.x + .5) * cs + Math.cos(U.t * 3) * 22, oy + (f.y + .5) * cs + Math.sin(U.t * 4) * 18, 62));
      dpad('m', 1058, 506, 134, '#ff9f1c', (d, on) => U.send({ a: 'h', d, on }));
    }
    U.goal('key', has ? 1 : 0, 1);
  },
  thumb(c) { full(c, tV, '#2a1660'); c.fillStyle = '#8d76e2'; c.fillRect(0, 0, 320, 200); L(c, [40, -10, 40, 120, 130, 120], 30, INK); L(c, [40, -10, 40, 120, 130, 120], 20, '#5a45c0'); L(c, [270, 210, 270, 60, 190, 60], 30, INK); L(c, [270, 210, 270, 60, 190, 60], 20, '#5a45c0'); I(c, 'ghost', 78, 60, 62); c.fillStyle = rad(c, 165, 118, 50, 150, 'rgba(18,6,56,0)', 'rgba(18,6,56,.93)'); c.fillRect(0, 0, 320, 200); creature(c, 165, 172, 100, 0, { mood: 'wow' }); I(c, 'key', 236, 118, 62, { rot: -.3 }); }
});

/* ============ 2. potion lab ============ */
const PC = { R: ['#ff4255', 'אדום'], Y: ['#ffd21f', 'צהוב'], B: ['#2f7bff', 'כחול'], W: ['#ffffff', 'לבן'], K: ['#3b3350', 'שחור'] };
const PMIX = { RR: ['#ff4255', 'אדום'], YY: ['#ffd21f', 'צהוב'], BB: ['#2f7bff', 'כחול'], RY: ['#ff8f1f', 'כתום'], BY: ['#35c24d', 'ירוק'], BR: ['#9a4dff', 'סגול'], RW: ['#ff9fcf', 'ורוד'], BW: ['#8fdcff', 'תכלת'], WY: ['#fff3a0', 'צהוב בהיר'], KW: ['#a8a3ba', 'אפור'], KR: ['#94203f', 'בורדו'], BK: ['#1f2f86', 'כחול כהה'], KY: ['#8a8a2a', 'ירוק זית'], WW: ['#ffffff', 'לבן'], KK: ['#3b3350', 'שחור'] };
const pkey = (a, b) => [a, b].sort().join('');
G({
  id: 'potion', n: 'מעבדת השיקויים', c: '#12b886', r: [['מקבל ההזמנות', 'רק אתם רואים איזה צבע המפלצת מבקשת. ספרו לחבר, ובחרו בקבוק אחד לסיר.'], ['שומר ספר הקסמים', 'רק אצלכם הספר שמגלה איך מערבבים כל צבע. אמרו לחבר איזה בקבוק לבחור, ובחרו גם אתם.']],
  init(lv) {
    const bot = [['R', 'Y', 'B'], ['R', 'Y', 'B', 'W'], ['R', 'Y', 'B', 'W', 'K']][lv], pool = [['RY', 'BY', 'BR'], ['RY', 'BY', 'BR', 'RW', 'BW'], ['RY', 'BY', 'BR', 'RW', 'BW', 'KW', 'KR', 'BK']][lv];
    let seq = shuffle(pool); while (seq.length < 5 + lv) seq = seq.concat(shuffle(pool)); seq = seq.slice(0, 5 + lv); return { K: { bot, pool: shuffle(pool), seq, mon: seq.map(randMon) }, i: 0, p: [null, null], st: 'pick', tm: 0, err: 0, res: '' };
  },
  act(S, r, m, E) { if (S.st !== 'pick' || m.a !== 'b') return; S.p[r] = S.p[r] === m.k ? null : m.k; E.snd('water', r); if (S.p[0] && S.p[1]) { S.st = 'mix'; S.tm = 1.3; S.res = pkey(S.p[0], S.p[1]); E.snd('water'); } },
  tick(S, dt, E) {
    if (S.st === 'pick') return; S.tm -= dt; if (S.tm > 0) return;
    if (S.st === 'mix') { if (S.res === S.K.seq[S.i]) { S.st = 'ok'; S.tm = 1.6; E.snd('good'); E.pop(640, 350, PMIX[S.res][0], 24); } else { S.st = 'bad'; S.tm = 1.7; S.err++; E.snd('burp'); E.shake(); E.say(640, 270, 'יצא ' + PMIX[S.res][1] + '!', '#fff'); } }
    else { if (S.st === 'ok') { S.i++; if (S.i >= S.K.seq.length) { E.win(E.rate(S.err, 1, 4)); return; } } S.st = 'pick'; S.p = [null, null]; S.res = ''; }
  },
  draw(c, S, r, U) {
    const K = S.K, tgt = K.seq[Math.min(S.i, K.seq.length - 1)];
    U.bg('lab', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#0f6e62', '#1da583')); const q = seeded(4); for (let y = V.y0; y < 560; y += 62) for (let x = V.x0 - (Math.round(y / 62) % 2) * 60; x < V.x1; x += 120) R(c, x + 4, y + 4, 112, 54, 10, q() > .5 ? 'rgba(255,255,255,.055)' : 'rgba(0,30,40,.07)'); full(c, { x0: V.x0, y0: 560, w: V.w, h: V.y1 - 560 }, '#a5673f'); c.fillStyle = '#c98652'; c.fillRect(V.x0, 545, V.w, 30); L(c, [V.x0, 545, V.x1, 545], 6); L(c, [V.x0, 577, V.x1, 577], 5); [[880, 190, 360]].forEach(s => { R(c, s[0], s[1], s[2], 20, 6, '#c98652', 5); ['#ff8fd0', '#6fd3ff', '#ffd23f', '#b57bff'].forEach((k, i) => flask(c, s[0] + 55 + i * 84, s[1] - 38, 74, k)); }); R(c, 880, 372, 360, 20, 6, '#c98652', 5); I(c, 'book', 940, 335, 84, { col: '#ff4b6e' }); I(c, 'mushroom', 1040, 332, 84); I(c, 'moon', 1130, 326, 70); I(c, 'cactus', 1198, 330, 80); });
    // cauldron
    const mix = S.st !== 'pick', col = mix ? (S.st === 'mix' && S.tm > .65 ? PC[S.p[0]][0] : PMIX[S.res][0]) : '#8ff0c8', wob = S.st === 'mix' ? Math.sin(U.t * 30) * 6 : 0;
    c.save(); c.translate(640 + wob, 430); D(c, 'M-60 96L-84 130M60 96L84 130', null, 16); D(c, 'M-150 -46C-176 92 -92 124 0 124C92 124 176 92 150 -46Z', '#4a3f6b', 7); D(c, 'M-126 0C-128 60 -98 88 -70 96', null, 12, 'rgba(255,255,255,.22)'); O(c, 0, -48, 158, 34, '#5d5088', 7); O(c, 0, -46, 132, 23, col, 5);
    for (let i = 0; i < 7; i++) { const q = (U.t * (.35 + i * .06) + i * .37) % 1, bx = Math.sin(i * 2.4) * 96; O(c, bx, -48 - q * 90, 7 + i % 3 * 4 * (1 - q), 7 + i % 3 * 4 * (1 - q), col, 3.5); } if (S.st === 'bad') for (let i = 0; i < 5; i++) puff(c, Math.sin(i * 2) * 60, -120 - i * 34 - (1.7 - S.tm) * 30, .7, '#7d7894', .7); c.restore();
    if (mix && S.st === 'mix' && S.tm > .6) { flask(c, 520, 290, 120, PC[S.p[0]][0], { rot: 1.9 }); flask(c, 760, 290, 120, PC[S.p[1]][0], { rot: -1.9 }); }
    creature(c, 1130, 562, 150, U.av(r), { t: U.t, flip: 1, mood: S.st === 'bad' ? 'wow' : 'happy', arms: S.st === 'ok' ? 'up' : null, hat: 'hat' });
    if (r === 0) {
      monster(c, 190, 572, 250, Object.assign({}, K.mon[Math.min(S.i, K.mon.length - 1)], S.st === 'ok' ? { hex: PMIX[tgt][0] } : {}), { t: U.t, mood: S.st === 'bad' ? 'sad' : 0, open: S.st === 'ok' ? .6 + Math.sin(U.t * 12) * .4 : null });
      bubble(c, 230, 104, 230, 196, 230, 345); flask(c, 345, 176, 118, PMIX[tgt][0]); T(c, PMIX[tgt][1], 345, 266, 40);
    } else {
      c.save(); c.translate(40, 96); R(c, -8, 12, 420, 462, 20, 'rgba(20,10,50,.35)'); R(c, -14, -8, 428, 466, 20, '#7a3fd0', 7); R(c, 4, 6, 392, 436, 12, '#fff8e6', 4); const n = K.pool.length, two = n > 5, rh = two ? 104 : Math.min(110, 424 / n);
      K.pool.forEach((k, i) => { const x = two ? (i % 2 ? 12 : 206) : 60, y = 14 + (two ? Math.floor(i / 2) : i) * rh + rh / 2 + (n === 3 ? 36 : 0), s = two ? 58 : n > 3 ? 70 : 84; if (two) { flask(c, x + 158, y, s, PC[k[0]][0]); T(c, '+', x + 122, y, 28); flask(c, x + 90, y, s, PC[k[1]][0]); T(c, '=', x + 58, y, 28); O(c, x + 26, y, 23, 23, PMIX[k][0], 4.5); } else { flask(c, x + 240, y, s, PC[k[0]][0]); T(c, '+', x + 190, y, 42); flask(c, x + 140, y, s, PC[k[1]][0]); T(c, '=', x + 88, y, 42); O(c, x + 30, y, 34, 34, PMIX[k][0], 5); } }); c.restore();
    }
    const n = K.bot.length, bw = 150, x0 = 640 - (n * (bw + 16) - 16) / 2; K.bot.forEach((k, i) => { const x = x0 + (n - 1 - i) * (bw + 16), on = S.p[r] === k; U.btn('b' + k, x, 582, bw, 132, { c: on ? '#ffc928' : '#fff3dc', on, dis: mix && !on, mute: 1, cb: () => U.send({ a: 'b', k }) }); flask(c, x + bw / 2, 640 + (on ? 9 : 0), 92, PC[k][0]); });
    if (S.p[1 - r] && !mix) { creature(c, 60, 700, 90, U.av(1 - r), { t: U.t }); check(c, 112, 640, 50); }
    U.goal('star', S.i, K.seq.length);
  },
  thumb(c) { full(c, tV, lin(c, 0, 0, 0, 200, '#0f6e62', '#25b892')); c.fillStyle = '#a5673f'; c.fillRect(0, 164, 320, 40); L(c, [0, 164, 320, 164], 5); c.save(); c.translate(160, 118); c.scale(.62, .62); D(c, 'M-150 -46C-176 92 -92 124 0 124C92 124 176 92 150 -46Z', '#4a3f6b', 8); O(c, 0, -48, 158, 34, '#5d5088', 8); O(c, 0, -46, 132, 23, '#ff8f1f', 6); [[-60, -90, 14], [10, -120, 18], [60, -84, 11]].forEach(p => O(c, p[0], p[1], p[2], p[2], '#ff8f1f', 5)); c.restore(); flask(c, 66, 58, 76, '#ff4255', { rot: .9 }); flask(c, 254, 58, 76, '#ffd21f', { rot: -.9 }); }
});

/* ============ 3. friends' train ============ */
const TS = 183, TY = 118, TCOL = 7, TROW = 3;
const tconn = t => t[0] === 's' ? (t[1] % 2 ? [0, 2] : [1, 3]) : [t[1], (t[1] + 1) % 4];
function tpos(c, r, a, b, p) { // position while crossing a cell from side a to side b
  const cx = c * TS + TS / 2, cy = TY + r * TS + TS / 2, h = TS / 2, ax = cx + DX[a] * h, ay = cy + DY[a] * h, bx = cx + DX[b] * h, by = cy + DY[b] * h;
  if ((a + 2) % 4 === b) return [lerp(ax, bx, p), lerp(ay, by, p), Math.atan2(by - ay, bx - ax)];
  const ox = cx + (DX[a] + DX[b]) * h, oy = cy + (DY[a] + DY[b]) * h; let a0 = Math.atan2(ay - oy, ax - ox), a1 = Math.atan2(by - oy, bx - ox), d = a1 - a0; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const q = a0 + d * p; return [ox + Math.cos(q) * h, oy + Math.sin(q) * h, q + (d > 0 ? 1 : -1) * Math.PI / 2];
}
function trackTile(c, t, live) {
  const h = TS / 2; R(c, -h + 5, -h + 5, TS - 10, TS - 10, 24, live ? '#fff1cf' : '#a9e07c', 5, live ? INK : 'rgba(51,32,79,.18)'); if (live) R(c, -h + 13, -h + 13, TS - 26, TS - 26, 17, '#ffe2a1');
  c.save(); c.rotate(t[1] * Math.PI / 2); const path = t[0] === 's' ? `M${-h} 0L${h} 0` : `M0 ${-h}A${h} ${h} 0 0 0 ${h} 0`;
  c.save(); c.setLineDash([11, 17]); D(c, path, null, 58, '#a5673f'); c.restore(); c.setLineDash([]);
  if (t[0] === 's') { L(c, [-h, -15, h, -15], 13); L(c, [-h, 15, h, 15], 13); L(c, [-h, -15, h, -15], 6, '#c5cbe0'); L(c, [-h, 15, h, 15], 6, '#c5cbe0'); }
  else for (const [w, k] of [[13, INK], [6, '#c5cbe0']]) for (const q of [-15, 15]) { c.beginPath(); c.arc(h, -h, h + q, Math.PI, Math.PI / 2, true); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
  c.restore();
}
G({
  id: 'train', n: 'רכבת החברים', c: '#ff922b', side: 1, r: [['פסים – צד שמאל', 'הניחו את המכשירים זה ליד זה. הקישו על פסים כדי לסובב אותם. במפה הקטנה רואים איפה הנוסעים מחכים אצל החבר – ספרו לו!'], ['פסים – צד ימין', 'הרכבת מגיעה אליכם מהמכשיר של החבר. סובבו את הפסים, וספרו לחבר איפה הנוסעים שמחכים אצלו.']],
  init(lv) {
    const N = TCOL * 2, cells = [], tiles = []; let r = ri(0, 2); const r0 = r; const map = {};
    for (let x = 0; x < N; x++) { let q = r; if (x > 0 && x < N - 1 && x !== TCOL && x !== TCOL - 1) { q = ri(0, 2); if (Math.random() < .35) q = r; } const st = Math.sign(q - r); if (!st) { map[x + ',' + r] = ['s', 0]; cells.push([x, r]); } else { map[x + ',' + r] = ['c', st > 0 ? 2 : 3]; cells.push([x, r]); for (let y = r + st; y !== q; y += st) { map[x + ',' + y] = ['s', 1]; cells.push([x, y]); } map[x + ',' + q] = ['c', st > 0 ? 0 : 1]; cells.push([x, q]); r = q; } }
    // passengers: 1-2 on each side, on the route
    const pas = []; for (const s of [0, 1]) { const o = cells.filter(p => Math.floor(p[0] / TCOL) === s && p[0] % TCOL > 0 && p[0] % TCOL < 6); shuffle(o).slice(0, lv ? 2 : 1).forEach(p => pas.push([p[0], p[1], ri(0, 7)])); }
    for (let x = 0; x < N; x++) for (let y = 0; y < TROW; y++) { const m = map[x + ',' + y]; let t; if (m) { t = m.slice(); t[2] = 1; } else if (lv > 0 && Math.random() < (lv === 1 ? .45 : .75)) t = [pick(['s', 'c', 'c']), ri(0, 3), 1]; else t = ['x', ri(0, 3), 0]; tiles.push(t); }
    const idx = p => p[0] * TROW + p[1]; for (const s of [0, 1]) { const o = shuffle(cells.filter(p => Math.floor(p[0] / TCOL) === s)), n = lv === 0 ? 4 : o.length; o.forEach((p, i) => { const t = tiles[idx(p)]; if (i < n) t[1] = (t[1] + (t[0] === 's' ? 1 : ri(1, 3))) % 4; else t[2] = 0; }); }
    return { K: { cells, r0, r1: r, lv }, tl: tiles, pas, got: [], go: [0, 0], run: 0, tr: { c: -1, r: r0, a: 3, b: 1, p: .92 }, tail: [], err: 0, stuck: 0 };
  },
  act(S, r, m, E) {
    if (m.a === 'w' && !S.run) { S.go[r] = 1; E.snd('train', r); if (S.go[0] && S.go[1]) { S.run = 1; E.snd('train'); } }
    if (m.a === 't') { const i = m.x * TROW + m.y, t = S.tl[i]; if (!t || !t[2] || Math.floor(m.x / TCOL) !== r) return; const T0 = S.tr; if (S.run && ((T0.c === m.x && T0.r === m.y) || S.tail.slice(-2).some(q => q[0] === m.x && q[1] === m.y))) return; t[1] = (t[1] + 1) % (t[0] === 's' ? 2 : 4); E.snd('pop', r); }
  },
  tick(S, dt, E) {
    if (!S.run) return; const T0 = S.tr, sp = [.75, .85, 1][S.K.lv];
    if (T0.p < 1) { T0.p = Math.min(1, T0.p + dt * sp); const k = S.pas.findIndex((q, i) => q[0] === T0.c && q[1] === T0.r && !S.got.includes(i)); if (k >= 0 && T0.p > .45) { S.got.push(k); E.snd('star'); E.say((T0.c % TCOL) * TS + 90, TY + T0.r * TS, 'עלינו!', '#ffd23f', Math.floor(T0.c / TCOL)); } return; }
    const nx = T0.c + DX[T0.b], ny = T0.r + DY[T0.b], inn = (T0.b + 2) % 4;
    if (nx === TCOL * 2) { if (S.got.length === S.pas.length || S.lap) { E.win(S.got.length < S.pas.length ? 1 : E.rate(S.err, 0, 2)); return; } this.back(S, E, 'שכחנו נוסעים!'); return; }
    if (nx < 0 || ny < 0 || ny >= TROW) { this.back(S, E, 'אופס! מתחילים שוב'); return; }
    const t = S.tl[nx * TROW + ny], cn = t[0] === 'x' ? [] : tconn(t);
    if (cn.includes(inn)) { S.tail.push([T0.c, T0.r, T0.a, T0.b]); if (S.tail.length > 4) S.tail.shift(); S.tr = { c: nx, r: ny, a: inn, b: cn[0] === inn ? cn[1] : cn[0], p: 0 }; S.stuck = 0; } else { if (!S.stuck) E.snd('train'); S.stuck = 1; }
  },
  back(S, E, msg) { S.err++; S.run = 0; S.go = [0, 0]; S.tr = { c: -1, r: S.K.r0, a: 3, b: 1, p: .92 }; S.tail = []; S.stuck = 0; E.snd('bad'); E.say(640, 360, msg, '#fff'); },
  down(S, r, p, U) { const x = Math.floor(p.x / TS), y = Math.floor((p.y - TY) / TS); if (x >= 0 && x < TCOL && y >= 0 && y < TROW) { U.loc.sp = U.loc.sp || {}; U.loc.sp[x + ',' + y] = 1; U.send({ a: 't', x: x + r * TCOL, y }); } },
  draw(c, S, r, U) {
    const off = r * TCOL * TS; U.bg('land', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#8fe07a', '#5cc26a')); grassTufts(c, V, V.y0 + 30, 70, 'rgba(30,120,60,.35)', 8 + r); });
    for (let x = 0; x < TCOL; x++) for (let y = 0; y < TROW; y++) {
      const t = S.tl[(x + r * TCOL) * TROW + y], cx = x * TS + TS / 2, cy = TY + y * TS + TS / 2; c.save(); c.translate(cx, cy);
      if (t[0] === 'x') { const q = (x * 5 + y * 3 + t[1]) % 5; if (q < 2) roundTree(c, 0, 62, .92, q ? '#46b85a' : '#7ccf4a'); else if (q === 2) bush(c, 0, 40, .85); else if (q === 3) { I(c, 'flower', -26, 10, 70, { col: '#ff7ab8' }); I(c, 'flower', 30, 24, 60, { col: '#ffd23f' }); } else pine(c, 0, 62, 1); }
      else { const k = x + ',' + y, tgt = t[1]; let a = U.sm('r' + k, tgt, 18); if (Math.abs(a - tgt) > 1.5) a = U._sm['r' + k] = tgt - 1; const img = cached('trk' + t[0] + t[2], TS, TS, q => trackTile(q, [t[0], 0], t[2])); c.rotate(a * Math.PI / 2); c.drawImage(img, -TS / 2, -TS / 2, TS, TS); }
      c.restore();
    }
    // passengers appear only on the partner's little map until the train is close
    S.pas.forEach((q, i) => { if (S.got.includes(i) || Math.floor(q[0] / TCOL) !== r) return; if (S.run && dist(q[0], q[1], S.tr.c, S.tr.r) <= 1.5) creature(c, (q[0] % TCOL) * TS + 40, TY + q[1] * TS + 172, 84, q[2], { t: U.t, arms: 'up' }); });
    if (r === 0) { R(c, -90, TY + S.K.r0 * TS + 20, 96, 140, 16, '#ff4b6e', 6); }
    else { const y = TY + S.K.r1 * TS + 92; I(c, 'house', 1250, y - 12, 150, { col: '#ff4b6e' }); }
    // train: engine + wagons along the tail
    const seg = S.tail.concat([[S.tr.c, S.tr.r, S.tr.a, S.tr.b]]), at = d => { let i = seg.length - 1, p = S.tr.p - d; while (p < 0 && i > 0) { i--; p += 1; } if (p < 0) { const s = seg[0], q = tpos(s[0], s[1], s[2], s[3], 0); return [q[0] + DX[s[2]] * -p * TS, q[1] + DY[s[2]] * -p * TS, Math.atan2(-DY[s[2]], -DX[s[2]])]; } return tpos(seg[i][0], seg[i][1], seg[i][2], seg[i][3], p); };
    const cars = [0].concat(S.pas.map((_, i) => i + 1)); for (let k = cars.length - 1; k >= 0; k--) {
      const q = at(k * .62), x = q[0] - off, y = q[1]; if (x < -160 || x > 1440) continue; c.save(); c.translate(x, y); c.rotate(q[2]); const bb = S.run && !S.stuck ? Math.sin(U.t * 22 + k) * 1.5 : 0;
      if (k === 0) { R(c, -52, -34 + bb, 104, 68, 18, '#ff4b4b', 6); R(c, -46, -28, 40, 56, 10, '#ffc928', 5); O(c, 30, 0, 14, 14, '#4a3f6b', 5); O(c, 56, -18, 7, 7, '#fff3a8', 4); O(c, 56, 18, 7, 7, '#fff3a8', 4); } else R(c, -46, -31 + bb, 92, 62, 14, ['#4fb8ff', '#6ad35f', '#b57bff', '#ffb52e'][k - 1], 6), R(c, -36, -21, 72, 42, 8, 'rgba(51,32,79,.22)');
      c.restore(); if (k === 0) { creature(c, x - 4, y + 16, 66, U.av(Math.floor(U.t / 3) % 2), { t: U.t, noShadow: 1 }); if (S.run) for (let i = 0; i < 3; i++) { const z = (U.t * .9 + i / 3) % 1; puff(c, x + Math.sin(i * 4) * 10 + z * 14, y - 40 - z * 70, .16 + z * .3, S.stuck ? '#8d86a3' : '#fff', 1 - z); } } else if (S.got[k - 1] != null) creature(c, x, y + 18, 62, S.pas[S.got[k - 1]][2], { t: U.t + k, noShadow: 1, arms: 'up' });
    }
    // partner's map
    const mw = 34, mx = 640 - TCOL * mw / 2, my = 10; panel(c, mx - 74, my - 4, TCOL * mw + 88, TROW * mw + 12 - 8, { r: 18, lw: 5 }); creature(c, mx - 38, my + 90, 68, U.av(1 - r), { t: U.t, noShadow: 1 });
    for (let x = 0; x < TCOL; x++) for (let y = 0; y < TROW; y++) R(c, mx + x * mw + 1.5, my + y * 32 + 1, mw - 3, 29, 7, '#e2f7d2'); S.K.cells.forEach(p => { if (Math.floor(p[0] / TCOL) === 1 - r && S.K.lv < 2) R(c, mx + (p[0] % TCOL) * mw + 1.5, my + p[1] * 32 + 1, mw - 3, 29, 7, '#ffcf70'); });
    S.pas.forEach((q, i) => { if (Math.floor(q[0] / TCOL) === 1 - r && !S.got.includes(i)) { const s = 1 + Math.sin(U.t * 5) * .1; O(c, mx + (q[0] % TCOL + .5) * mw, my + q[1] * 32 + 15, 12 * s, 12 * s, '#ff4b6e', 4); } });
    if (!S.run) U.btn('go', 806, 12, 250, 98, { c: S.go[r] ? '#8fd66a' : '#2fbf5b', t: S.go[r] ? 'מחכים לחבר' : 'יוצאים!', ts: S.go[r] ? 32 : 44, on: S.go[r], mute: 1, cb: () => U.send({ a: 'w' }) });
    else if (S.stuck) T(c, 'תקנו את הפסים!', 960, 58, 42, '#fff', { st: INK });
  },
  thumb(c) { full(c, tV, '#7ad977'); for (let i = 0; i < 3; i++) { c.save(); c.translate(38 + i * 122, 128); c.scale(.67, .67); trackTile(c, ['s', 0], 1); c.restore(); } roundTree(c, 52, 66, .5); roundTree(c, 282, 62, .46, '#a5d84a'); [['#4fb8ff', 78], ['#6ad35f', 158]].forEach((k, i) => { R(c, k[1] - 34, 92, 66, 52, 12, k[0], 5); creature(c, k[1], 128, 66, [1, 3][i], { arms: 'up', noShadow: 1 }); }); R(c, 200, 88, 84, 58, 14, '#ff4b4b', 5); O(c, 264, 117, 11, 11, '#4a3f6b', 4); creature(c, 228, 128, 72, 2, { noShadow: 1 }); puff(c, 268, 54, .38, '#fff'); }
});

/* ============ 4. spaceship control ============ */
const SPB = [['star', 'הכוכב'], ['heart', 'הלב'], ['moon', 'הירח'], ['flower', 'הפרח'], ['cloud', 'הענן'], ['candy', 'הסוכרייה'], ['bell', 'הפעמון'], ['crown', 'הכתר']];
const SPL = [['#ff4b5c', 'האדומה'], ['#2f7bff', 'הכחולה'], ['#ffc928', 'הצהובה'], ['#35c24d', 'הירוקה'], ['#a56bff', 'הסגולה'], ['#ff8a2b', 'הכתומה']];
const SPD = [['fish', 'הדג'], ['duck', 'הברווז'], ['snail', 'השבלול'], ['whale', 'הלווייתן'], ['turtle', 'הצב'], ['bee', 'הדבורה']];
function spCtl(c, q, x, y, w, h, val, t) { // draws a control showing value val
  if (q.k === 'btn') { O(c, x, y + 10, h * .36, h * .36, shade(q.col, -.35), 6); O(c, x, y + (val ? 8 : -2), h * .36, h * .36, q.col, 6); I(c, q.ic, x, y + (val ? 8 : -2), h * .44); }
  else if (q.k === 'lev') { R(c, x - 17, y - h * .36, 34, h * .72, 17, '#4a3f6b', 6); const yy = y + (val ? -1 : 1) * h * .23; L(c, [x, y, x, yy], 16, INK); L(c, [x, y, x, yy], 8, '#c5cbe0'); O(c, x, yy, h * .19, h * .19, q.col, 6); gloss(c, x - h * .06, yy - h * .07, h * .05, h * .035, -.5); }
  else { O(c, x, y, h * .37, h * .37, '#fff', 6); for (let i = 0; i < 4; i++) { const a = -Math.PI * .75 + i * Math.PI / 2; T(c, String(i + 1), x + Math.cos(a) * h * .27, y + Math.sin(a) * h * .27, h * .15, val === i ? '#ff4b5c' : INK); } c.save(); c.translate(x, y); c.rotate(-Math.PI / 4 + val * Math.PI / 2); D(c, `M0 ${-h * .22}L${h * .07} 0L${-h * .07} 0Z`, '#ff4b5c', 4); c.restore(); O(c, x, y, h * .13, h * .13, '#ffe27a', 5); I(c, q.ic, x, y, h * .2, { plain: 1 }); }
}
G({
  id: 'space', n: 'פיקוד החללית', c: '#3b5bdb', r: [['קפטן שמאל', 'למעלה מופיעה פקודה – אבל הכפתור נמצא אצל החבר! אמרו לו בקול מה לעשות, והקשיבו גם לפקודות שלו.'], ['קפטן ימין', 'למעלה מופיעה פקודה – אבל הכפתור נמצא אצל החבר! אמרו לו בקול מה לעשות, והקשיבו גם לפקודות שלו.']],
  init(lv) {
    const n = [4, 6, 6][lv], B = shuffle(SPB), Lv = shuffle(SPL), Dd = shuffle(SPD), cl = shuffle(['#ff6b8b', '#4fb8ff', '#ffb52e', '#6ad35f', '#b57bff', '#5fd0c8', '#ff8a5c', '#ffd23f']); let b = 0, l = 0, d = 0; const mkp = () => shuffle((n === 4 ? ['btn', 'btn', 'lev', 'lev'] : ['btn', 'btn', 'lev', 'lev', 'dial', 'dial'])).map(k => k === 'btn' ? { k, ic: B[b][0], nm: B[b][1], col: cl[b++] } : k === 'lev' ? { k, col: Lv[l][0], nm: Lv[l++][1] } : { k, ic: Dd[d][0], nm: Dd[d++][1] });
    const ct = [mkp(), mkp()], S = { K: { ct, lv, N: [10, 14, 18][lv] }, v: ct.map(p => p.map(q => q.k === 'dial' ? ri(0, 3) : 0)), cmd: [null, null], n: 0, hp: 5, sp: 1, gap: [.3, 1.5] }; return S;
  },
  next(S, r) { const K = S.K, o = K.lv === 2 && Math.random() < .25 ? r : 1 - r, other = S.cmd[1 - r]; let i, v, g = 0; do { i = ri(0, K.ct[o].length - 1); } while (g++ < 30 && ((other && other.o === o && other.i === i) || S.lastI === o * 10 + i)); S.lastI = o * 10 + i; const q = K.ct[o][i]; v = q.k === 'btn' ? 1 : q.k === 'lev' ? 1 - S.v[o][i] : pick([0, 1, 2, 3].filter(k => k !== S.v[o][i])); const T0 = [18, 14, 11][K.lv]; S.cmd[r] = { o, i, v, t: T0, T: T0 }; },
  act(S, r, m, E) {
    const q = S.K.ct[r][m.i]; if (!q) return; if (q.k === 'btn') { S.v[r][m.i] = m.on ? 1 : 0; if (!m.on) return; } else if (q.k === 'lev') S.v[r][m.i] = 1 - S.v[r][m.i]; else S.v[r][m.i] = (S.v[r][m.i] + 1) % 4; E.snd(q.k === 'btn' ? 'pop' : 'tick', r);
    for (const k of [0, 1]) { const cm = S.cmd[k]; if (cm && cm.o === r && cm.i === m.i && S.v[r][m.i] === cm.v) { S.n++; S.sp = 3; E.snd('good'); E.pop(640, 130, '#6fd3ff', 16, k); S.cmd[k] = null; S.gap[k] = .7; if (S.n >= S.K.N) E.win(S.hp >= 5 ? 3 : S.hp >= 3 ? 2 : 1); return; } }
  },
  tick(S, dt, E) { S.sp += (1 - S.sp) * dt * 1.2; for (const r of [0, 1]) { if (!S.cmd[r]) { S.gap[r] -= dt; if (S.gap[r] <= 0) this.next(S, r); } else if ((S.cmd[r].t -= dt) <= 0) { S.cmd[r] = null; S.gap[r] = 1; S.hp--; E.snd('zap'); E.shake(); E.say(640, 300, 'בום! אסטרואיד', '#fff'); if (S.hp <= 0) { E.lose(); return; } } } },
  txt(q, v) { return q.k === 'btn' ? 'לחצו על ' + q.nm : q.k === 'lev' ? (v ? 'הרימו את הידית ' : 'הורידו את הידית ') + q.nm : 'סובבו את ' + q.nm + ' למספר ' + (v + 1); },
  draw(c, S, r, U) {
    const K = S.K, V = U.V; U.bg('sp', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, 380, '#17105a', '#3a2aa8')); starfield(c, V, 70, 9); });
    const L0 = U.loc; L0.st = L0.st || Array.from({ length: 34 }, () => [rnd(0, 1), rnd(0, 1), rnd(.3, 1)]); L0.st.forEach(s => { s[0] = (s[0] - U.dt * s[2] * .12 * S.sp + 1) % 1; const x = V.x0 + s[0] * V.w, y = V.y0 + s[1] * (380 - V.y0); L(c, [x, y, x + 14 * s[2] * S.sp, y], 3 * s[2], 'rgba(255,255,255,.7)'); });
    // journey line, planet and ship
    const pr = U.sm('pr', S.n / K.N, 4), sx = lerp(120, 1010, pr); O(c, 1190, 292, 92, 92, '#ff8fd0', 6); D(c, 'M1100 292C1150 330 1230 330 1282 288M1112 252C1160 280 1220 282 1268 250', null, 9, '#ffb8e2'); O(c, 1190, 292, 92, 92, null, 6); c.save(); c.translate(1190, 292); c.rotate(-.3); D(c, 'M-96 -6C-150 22 -120 40 0 26C120 12 160 -26 96 -22', null, 13); D(c, 'M-96 -6C-150 22 -120 40 0 26C120 12 160 -26 96 -22', null, 6, '#ffe27a'); c.restore();
    I(c, 'rocket', sx, 296 + Math.sin(U.t * 2.4) * 9, 146, { rot: Math.PI / 2 }); O(c, sx - 74 - Math.random() * 16, 296 + Math.sin(U.t * 2.4) * 9, 16 * S.sp, 10, '#ffb52e');
    // console
    const py = 384; c.fillStyle = lin(c, 0, py, 0, 720, '#6d5fc4', '#4a3f94'); c.beginPath(); c.moveTo(V.x0 - 10, V.y1 + 10); c.lineTo(V.x0 - 10, py + 26); c.quadraticCurveTo(640, py - 22, V.x1 + 10, py + 26); c.lineTo(V.x1 + 10, V.y1 + 10); c.closePath(); c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke();
    const n = K.ct[r].length, cols = n === 4 ? 4 : 6, cw = 1240 / cols; K.ct[r].forEach((q, i) => { const x = 20 + (cols - 1 - i) * cw, y = 432, h = 262; R(c, x + 7, y + 8, cw - 14, h, 24, 'rgba(20,10,60,.4)'); R(c, x + 7, y, cw - 14, h, 24, '#f3efff', 6); U.hit('c' + i, x, y, cw, h, { mute: 1, hold: q.k === 'btn' ? on => U.send({ i, on }) : null, cb: q.k === 'btn' ? null : () => U.send({ i }) }); const v = q.k === 'dial' ? U.sm('d' + i, S.v[r][i], 16, 1.5) : S.v[r][i]; spCtl(c, q, x + cw / 2, y + h / 2 - 2, cw, Math.min(230, cw * 1.12), q.k === 'dial' ? (Math.abs(v - S.v[r][i]) < .02 ? S.v[r][i] : v) : v); });
    // command card
    const cm = S.cmd[r]; if (cm) { const q = K.ct[cm.o][cm.i], y = 88; panel(c, 210, y, 860, 134, { f: '#fff' }); const f = cm.t / cm.T; R(c, 232, y + 110, 816, 13, 6, '#e9e3f5'); R(c, 1048 - 816 * f, y + 110, Math.max(12, 816 * f), 13, 6, f > .5 ? '#35c24d' : f > .25 ? '#ffb52e' : '#ff4b5c'); spCtl(c, q, 990, y + 55, 90, 104, cm.v); if (q.k === 'lev') arrow(c, 916, y + 54 + Math.sin(U.t * 8) * 5, 58, cm.v ? 0 : 2, '#ffc928', 9); T(c, this.txt(q, cm.v), q.k === 'lev' ? 550 : 580, y + 56, 48, INK, { max: q.k === 'lev' ? 640 : 700 }); if (cm.o === r) T(c, 'אצלכם!', 300, y - 4, 30, '#ff4b5c', { st: '#fff' }); }
    U.hearts(S.hp, 5); R(c, 470, 26, 560, 26, 13, 'rgba(255,255,255,.25)', 5); R(c, 470, 26, Math.max(26, 560 * pr), 26, 13, '#ffc928', 5); I(c, 'star', 1050, 38, 52);
  },
  thumb(c) { full(c, tV, lin(c, 0, 0, 0, 200, '#17105a', '#4a3ac0')); starfield(c, tV, 40, 3); O(c, 268, 52, 32, 32, '#ff8fd0', 5); I(c, 'rocket', 150, 70, 112, { rot: 1.1 }); R(c, -10, 136, 340, 80, 20, '#6d5fc4', 5); [['btn', '#ff4b5c', 56], ['lev', '#ffc928', 126], ['btn', '#35c24d', 196], ['lev', '#4fb8ff', 266]].forEach((k, i) => spCtl(c, { k: k[0], col: k[1], ic: i ? 'heart' : 'star' }, k[2], 170, 60, 62, i === 1)); }
});

/* ============ 5. hot-air balloon ============ */
function hotAir(c, x, y, s, t, avs, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * 1.4) * .04); L(c, [-36, 46, -46, 104], 4); L(c, [36, 46, 46, 104], 4); D(c, 'M0 -96C58 -96 82 -52 74 -12C68 22 44 40 34 52L-34 52C-44 40 -68 22 -74 -12C-82 -52 -58 -96 0 -96Z', col || '#ff4b6e', 6); D(c, 'M0 -96C22 -80 30 -40 26 -8C24 22 18 40 14 52L-14 52C-18 40 -24 22 -26 -8C-30 -40 -22 -80 0 -96Z', '#ffd23f', 5); D(c, 'M-62 -44C-56 -66 -42 -80 -26 -86', null, 9, 'rgba(255,255,255,.6)');
  creature(c, -21, 130, 62, avs[0], { t, noShadow: 1 }); creature(c, 21, 130, 62, avs[1], { t: t + 1, noShadow: 1, flip: 1 }); D(c, 'M-50 102L50 102L42 142C14 149 -14 149 -42 142Z', '#c98652', 5); D(c, 'M-47 115L47 115M-44 129L44 129', null, 3.5, 'rgba(51,32,79,.35)'); c.restore();
}
G({
  id: 'balloon', n: 'הכדור הפורח', c: '#22b8cf', r: [['אחראי הלהבה', 'אתם מעלים ומורידים את הכדור. רק אתם רואים את הכוכבים! אמרו לחבר לאן לטוס כדי לאסוף אותם.'], ['אחראי הרוח', 'אתם מזיזים את הכדור ימינה ושמאלה. רק אתם רואים את ענני הסערה! הזהירו את החבר.']],
  init(lv) { return { K: { lv, N: [8, 11, 14][lv] }, x: 340, y: 340, vx: 0, vy: 0, h: [0, 0, 0, 0], it: [], id: 0, sp: 1.5, n: 0, hp: 5, inv: 0, dst: 0, cy: 0 }; },
  act(S, r, m) { if (m.a === 'h') { const ok = r === 0 ? [0, 2] : [1, 3]; if (ok.includes(m.d)) S.h[m.d] = m.on ? 1 : 0; } },
  tick(S, dt, E) {
    const lv = S.K.lv, ac = 900; S.vx += (S.h[1] - S.h[3]) * ac * dt; S.vy += (S.h[2] - S.h[0]) * ac * dt; S.vx *= Math.exp(-2.4 * dt); S.vy *= Math.exp(-2.4 * dt); S.x = clamp(S.x + S.vx * dt, 90, 1190); S.y = clamp(S.y + S.vy * dt, 130, 560); S.dst += dt; S.inv = Math.max(0, S.inv - dt);
    const v = [150, 185, 220][lv]; S.it.forEach(i => { i.x -= v * dt; if (i.k === 'b') i.y += Math.sin(S.dst * 1.6 + i.id) * 22 * dt * lv; });
    S.sp -= dt; if (S.sp <= 0) { S.sp = [1.25, 1.05, .9][lv]; S.cy++; const star = S.cy % 2 === 0, y = clamp(S.y + rnd(-260, 260), 130, 560), z = S.it.filter(i => i.x > 1150 && Math.abs(i.y - y) < 150); if (!z.length) S.it.push({ id: S.id++, k: star ? 's' : 'b', x: 1400, y: +y.toFixed(0), a: ri(0, 3) }); }
    S.it = S.it.filter(i => { if (i.x < -140) return false; const d = Math.hypot((i.x - S.x) / 1, (i.y - S.y - 6) / 1.12); if (i.k === 's' && d < 112) { S.n++; E.snd('star'); E.pop(i.x, i.y, '#ffd23f', 14); if (S.n >= S.K.N) E.win(S.hp >= 4 ? 3 : S.hp >= 2 ? 2 : 1); return false; } if (i.k === 'b' && d < 108 && S.inv <= 0) { S.hp--; S.inv = 1.6; S.vx -= 260; E.snd('zap'); E.shake(); E.pop(i.x, i.y, '#8d86c9', 14); if (S.hp <= 0) E.lose(); return false; } return true; });
  },
  draw(c, S, r, U) {
    const V = U.V; U.bg('sky', (c, V) => { sky(c, V, '#3fb6f0', '#9fe3f7', '#fff0c9'); O(c, 1090, 120, 62, 62, '#ffe27a'); O(c, 1090, 120, 84, 84, 'rgba(255,240,170,.35)'); });
    const s = U.sm('d', S.dst, 10); for (let i = 0; i < 6; i++) { const w = V.w + 400, x = V.x0 - 200 + ((i * 317 - s * (18 + i * 5)) % w + w) % w; puff(c, x, 90 + i * 67 % 330, .8 + (i % 3) * .3, '#fff', .75); }
    [[.0028, 610, 34, 170, '#86d08c', 26], [.004, 660, 26, 120, '#4fb56b', 60]].forEach((h, i) => hill(c, V, h[1], h[2], h[3], s * h[5] / h[3] + i * 2, h[4]));
    S.it.forEach(i => { const x = U.sm('x' + i.id, i.x, 25), y = i.y; if (i.k === 's' && r === 0) { I(c, 'star', x, y + Math.sin(U.t * 4 + i.id) * 6, 104); } if (i.k === 'b' && r === 1) { I(c, 'cloud', x, y, 168, { col: '#6b6596' }); const b = (U.t * 2 + i.id) % 1 < .5; if (b) D2(c, x, y + 62); face(c, x - 4, y + 2, 1.5, 'sad'); } });
    const x = U.sm('bx', S.x), y = U.sm('by', S.y); if (!(S.inv > 0 && Math.floor(U.t * 12) % 2)) hotAir(c, x, y, 1, U.t, U.avs);
    if (r === 0) { U.btn('u', 1070, 396, 176, 138, { c: '#ff6a3d', ar: 0, hold: on => U.send({ a: 'h', d: 0, on }) }); U.btn('d', 1070, 552, 176, 138, { c: '#2f7bff', ar: 2, hold: on => U.send({ a: 'h', d: 2, on }) }); }
    else { U.btn('l', 34, 552, 176, 138, { c: '#12b886', ar: 3, hold: on => U.send({ a: 'h', d: 3, on }) }); U.btn('r', 1070, 552, 176, 138, { c: '#12b886', ar: 1, hold: on => U.send({ a: 'h', d: 1, on }) }); }
    U.hearts(S.hp, 5); U.goal('star', S.n, S.K.N, { x: 760 });
  },
  thumb(c) { sky(c, tV, '#3fb6f0', '#c4f0fa'); puff(c, 60, 50, .5); puff(c, 262, 130, .6); hill(c, tV, 176, 9, 50, 1, '#5cc26a'); hotAir(c, 156, 86, .74, .4, [0, 5]); I(c, 'star', 262, 52, 60); I(c, 'cloud', 48, 122, 70, { col: '#6b6596' }); }
});
function D2(c, x, y) { c.save(); c.translate(x, y); D(c, 'M6 -22L-16 8L-2 8L-8 34L18 -2L4 -2L12 -22Z', '#ffd23f', 5); c.restore(); }
