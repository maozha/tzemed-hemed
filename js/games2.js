'use strict';
/* ============ 6. lighthouse ============ */
function rockArt(c, x, y, r, i) { c.save(); c.translate(x, y); c.rotate(i * 1.3); c.scale(r / 50, r / 50); D(c, 'M-48 12C-54 -14 -30 -44 -4 -46C22 -50 50 -26 48 4C48 34 24 48 -4 46C-28 46 -44 34 -48 12Z', '#8a86a8', 6); D(c, 'M-30 -8C-26 -26 -14 -34 0 -34M10 14L24 6M-14 22L0 26', null, 6, '#b9b5d3'); c.restore(); }
G({
  id: 'light', n: 'המגדלור', c: '#1c5fc4', r: [['שומר המגדלור', 'סובבו את האור עם האצבע. אתם רואים את הסלעים ואת החיות שמחכות להצלה – האירו לסירה את הדרך!'], ['רב החובל', 'גררו את האצבע כדי להפליג. רואים רק מה שהאור מאיר! אספו את כל החיות וחזרו לנמל. היזהרו מסלעים.']],
  init(lv) {
    const port = [120, 610], rocks = [], pets = [], far = (x, y, d) => Math.hypot(x - 640, y - 370) > 130 + d && Math.hypot(x - port[0], y - port[1]) > 150 + d && rocks.every(q => Math.hypot(x - q[0], y - q[1]) > q[2] + d + 72) && pets.every(q => Math.hypot(x - q[0], y - q[1]) > 110 + d);
    let g = 0; while (pets.length < 3 + lv && g++ < 4000) { const x = ri(90, 1190), y = ri(130, 640); if (far(x, y, 20) && Math.hypot(x - port[0], y - port[1]) > 330 && pets.every(q => Math.hypot(x - q[0], y - q[1]) > 260)) pets.push([x, y, ri(0, 7)]); }
    g = 0; while (rocks.length < [9, 13, 17][lv] && g++ < 4000) { const x = ri(60, 1220), y = ri(110, 670), r = ri(30, 46); if (far(x, y, r)) rocks.push([x, y, r]); }
    return { K: { port, rocks, pets, lv, hw: [.3, .26, .22][lv] }, x: 150, y: 560, vx: 0, vy: 0, a: 0, t: null, an: 2.4, got: [], err: 0, inv: 0 };
  },
  act(S, r, m) { if (r === 0 && m.a === 'an') S.an = m.v; if (r === 1 && m.a === 'to') S.t = m.p; },
  tick(S, dt, E) {
    const K = S.K; S.inv = Math.max(0, S.inv - dt); if (S.t) { const dx = S.t[0] - S.x, dy = S.t[1] - S.y, d = Math.hypot(dx, dy); if (d > 24) { const f = 330 * Math.min(1, d / 120); S.vx += dx / d * f * dt; S.vy += dy / d * f * dt; let a = Math.atan2(dy, dx) - S.a; while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; S.a += a * Math.min(1, dt * 4); } }
    S.vx *= Math.exp(-1.7 * dt); S.vy *= Math.exp(-1.7 * dt); S.x = clamp(S.x + S.vx * dt, 40, 1240); S.y = clamp(S.y + S.vy * dt, 90, 680);
    for (const q of K.rocks.concat([[640, 370, 82]])) { const d = Math.hypot(S.x - q[0], S.y - q[1]), m = q[2] + 30; if (d < m) { const nx = (S.x - q[0]) / (d || 1), ny = (S.y - q[1]) / (d || 1); S.x = q[0] + nx * m; S.y = q[1] + ny * m; const v = S.vx * nx + S.vy * ny; S.vx -= 1.7 * v * nx; S.vy -= 1.7 * v * ny; if (S.inv <= 0 && v < -40) { S.err++; S.inv = 1.2; E.snd('bump'); E.shake(1); E.say(S.x, S.y - 50, 'אוי!', '#fff', 1); } } }
    K.pets.forEach((p, i) => { if (!S.got.includes(i) && Math.hypot(S.x - p[0], S.y - p[1]) < 72) { S.got.push(i); E.snd('star'); E.pop(p[0], p[1], '#ffd23f', 18); } });
    if (S.got.length === K.pets.length && Math.hypot(S.x - K.port[0], S.y - K.port[1]) < 105) E.win(E.rate(S.err, 3, 8));
  },
  down(S, r, p, U) { this.move(S, r, p, U); },
  move(S, r, p, U) { if (r === 0) { U.loc.an = Math.atan2(p.y - 370, p.x - 640); U.sendT('an', { a: 'an', v: +U.loc.an.toFixed(3) }, 35); } else U.sendT('to', { a: 'to', p: [p.x | 0, p.y | 0] }, 60); },
  up(S, r, p, U) { if (r === 1) U.send({ a: 'to', p: null }); },
  draw(c, S, r, U) {
    const K = S.K; U.bg('sea', (c, V) => { full(c, V, rad(c, 640, 370, 60, 900, '#2f9fe0', '#1f6fc4', '#164a9a')); const q = seeded(5); for (let i = 0; i < 90; i++) { const x = V.x0 + q() * V.w, y = V.y0 + q() * V.h; c.beginPath(); c.moveTo(x - 22, y); c.quadraticCurveTo(x - 11, y - 9, x, y); c.quadraticCurveTo(x + 11, y - 9, x + 22, y); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.2)'; c.stroke(); } const P = K.port; D(c, 'M-300 590C-100 520 60 510 90 560C110 600 80 640 60 760L-300 760Z', '#ffe2a1', 6); c.save(); c.translate(P[0], P[1]); R(c, -90, -16, 150, 44, 6, '#c98652', 6); L(c, [-60, -14, -60, 26], 4); L(c, [-20, -14, -20, 26], 4); L(c, [20, -14, 20, 26], 4); c.restore(); I(c, 'house', 84, 536, 116); K.rocks.forEach((q, i) => { O(c, q[0], q[1] + 7, q[2] + 13, q[2] + 9, 'rgba(255,255,255,.4)'); rockArt(c, q[0], q[1], q[2], i); }); });
    const an = r === 0 && U.loc.an != null ? U.loc.an : U.sm('an', S.an, 20, 3), bx = U.sm('bx', S.x), by = U.sm('by', S.y);
    K.pets.forEach((p, i) => { if (S.got.includes(i)) return; O(c, p[0], p[1] + 20, 54, 28, '#ffe2a1', 5); creature(c, p[0], p[1] + 24, 78, p[2], { t: U.t, arms: 'up', mood: 'wow' }); if (r === 0) { const b = Math.sin(U.t * 6 + i) * 4; R(c, p[0] - 45, p[1] - 108 + b, 90, 36, 16, '#fff', 4); T(c, 'הצילו!', p[0], p[1] - 89 + b, 24); } });
    const boat = () => { c.save(); c.translate(bx, by); for (let i = 1; i < 4; i++) { const z = (U.t + i / 3) % 1; O(c, -Math.cos(S.a) * (34 + z * 50), -Math.sin(S.a) * (34 + z * 50) + 16, 10 + z * 20, 5 + z * 10, null, 4, `rgba(255,255,255,${(1 - z) * .5 * Math.min(1, Math.hypot(S.vx, S.vy) / 60)})`); } c.rotate(Math.sin(U.t * 2.2) * .06); const fl = Math.cos(S.a) < 0; S.got.forEach((g, i) => creature(c, (fl ? 1 : -1) * (20 + i * 15) - (fl ? 8 : -8), 6 - i % 2 * 5, 38, K.pets[g][2], { t: U.t + i, noShadow: 1 })); creature(c, fl ? -12 : 12, 8, 66, U.av(1), { t: U.t, noShadow: 1, flip: fl }); c.scale(fl ? -1 : 1, 1); D(c, 'M-52 -4L56 -8C50 26 34 32 16 32L-24 32C-40 32 -50 20 -52 -4Z', '#ff4b4b', 6); D(c, 'M-46 8L50 5', null, 6, '#fff'); c.restore(); };
    const beam = { x: 640, y: 318, a: an, h: K.hw, r: 660 }, lit = () => { let d = Math.atan2(by - 318, bx - 640) - an; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.abs(d) < K.hw + .06; };
    if (r === 1) { boat(); U.dark([beam, { x: bx, y: by, r: 105, p: .85 }, { x: 640, y: 330, r: 130 }, { x: K.port[0], y: K.port[1], r: 170, p: .75 }], '#071038', .968); }
    else { if (lit()) boat(); U.dark([beam, { x: 640, y: 330, r: 130 }], '#0c1a5c', .5); }
    // lighthouse
    c.save(); c.globalAlpha = .28; c.beginPath(); c.moveTo(640, 318); c.arc(640, 318, 660, an - K.hw, an + K.hw); c.closePath(); c.fillStyle = rad(c, 640, 318, 10, 660, '#fff3a0', 'rgba(255,243,160,0)'); c.fill(); c.restore();
    O(c, 640, 406, 100, 46, '#8a86a8', 6); O(c, 640, 396, 84, 34, '#7ccf6a', 5); D(c, 'M606 400L616 336L664 336L674 400Z', '#fff', 6); D(c, 'M611 378L614 356L666 356L669 378Z', '#ff4b4b', 5); R(c, 612, 300, 56, 38, 8, '#ffe85a', 6); D(c, 'M606 302L640 270L674 302Z', '#ff4b4b', 6); O(c, 640, 319, 10 + Math.sin(U.t * 6) * 1.5, 11, '#fff');
    if (r === 0) { const hx = 640 + Math.cos(an) * 210, hy = 318 + Math.sin(an) * 210; O(c, hx, hy, 34, 34, 'rgba(255,255,255,.92)', 6, '#ffb52e'); I(c, 'bulb', hx, hy, 50, { plain: 1 }); }
    if (r === 1 && S.t) O(c, S.t[0], S.t[1], 22 + Math.sin(U.t * 8) * 4, 22, null, 5, 'rgba(255,255,255,.7)');
    if (S.got.length === K.pets.length) T(c, 'חוזרים לנמל!', 640, 120, 46, '#ffd23f', { st: INK }); U.goal('heart', S.got.length, K.pets.length);
  },
  thumb(c) { full(c, tV, '#123c86'); c.beginPath(); c.moveTo(74, 62); c.lineTo(340, 60); c.lineTo(340, 210); c.lineTo(220, 210); c.closePath(); c.fillStyle = lin(c, 74, 62, 320, 170, '#fff3a0', 'rgba(255,243,160,.12)'); c.fill(); O(c, 74, 180, 70, 28, '#8a86a8', 5); D(c, 'M50 178L58 82L90 82L98 178Z', '#fff', 5); D(c, 'M54 142L57 112L91 112L94 142Z', '#ff4b4b', 4); R(c, 54, 46, 40, 36, 6, '#ffe85a', 5); D(c, 'M48 48L74 22L100 48Z', '#ff4b4b', 5); I(c, 'boat', 236, 122, 108); rockArt(c, 162, 174, 26, 1); }
});

/* ============ 7. draw and guess ============ */
const DRAW = [['sun', 'moon', 'house', 'fish', 'tree', 'flower', 'heart', 'star', 'ball', 'balloon', 'apple', 'cloud'], ['cat_', 'car', 'boat', 'icecream', 'snowman', 'umbrella', 'banana', 'carrot', 'butterfly', 'mushroom', 'pizza', 'key', 'hat', 'glasses'], ['rocket', 'octopus', 'snail', 'turtle', 'ladybug', 'whale', 'duck', 'crown', 'cactus', 'ghost', 'cake', 'anchor', 'boot', 'bell', 'gift', 'bee']].map(a => a.filter(k => IT[k]));
const PEN = ['#33204f', '#ff4255', '#ff9f1c', '#ffd21f', '#35c24d', '#2f7bff', '#9a4dff'];
G({
  id: 'draw', n: 'ציירו ונחשו', c: '#f03e8c', r: [['הצייר הראשון', 'פעם אחד מצייר ופעם השני. מי שמצייר רואה תמונה סודית ומצייר אותה עם האצבע. בלי לגלות!'], ['המנחש הראשון', 'מי שמנחש רואה את הציור נוצר, ובוחר איזו תמונה זאת. אחר כך מתחלפים.']],
  init(lv) { const pool = DRAW[lv].concat(lv ? DRAW[lv - 1] : []), ws = shuffle(DRAW[lv]).slice(0, 4), seq = ws.map(w => ({ w, ch: shuffle([w].concat(shuffle(pool.filter(k => k !== w)).slice(0, [3, 5, 7][lv]))) })); return { K: { seq, st: [] }, i: 0, bad: [], ok: 0, tm: 0, err: 0 }; },
  act(S, r, m, E) {
    const d = S.i % 2, q = S.K.seq[S.i]; if (S.ok) return;
    if (r === d && m.a === 's' && S.K.st.length < 400) { S.K.st.push(m.s); E.ev('s', m.s); } if (r === d && m.a === 'x') { S.K.st = []; E.ev('x'); E.snd('whoosh'); }
    if (r !== d && m.a === 'g' && !S.bad.includes(m.k)) { if (m.k === q.w) { S.ok = 1; S.tm = 2.4; E.snd('good'); E.pop(640, 340, null, 34); } else { S.bad.push(m.k); S.err++; E.snd('bad'); } }
  },
  ev(S, r, n, d, U) { if (n === 'x') { if (!U.host) S.K.st = []; U.loc.pv = null; } else if (!U.host) S.K.st.push(d); },
  tick(S, dt, E) { if (S.ok && (S.tm -= dt) <= 0) { S.i++; if (S.i >= S.K.seq.length) { S.i--; E.win(E.rate(S.err, 1, 4)); return; } S.ok = 0; S.bad = []; S.K.st = []; E.ev('x'); } },
  box: { x: 190, y: 88, w: 720, h: 610 },
  down(S, r, p, U) { const B = this.box; if (r !== S.i % 2 || S.ok || p.x < B.x || p.x > B.x + B.w || p.y < B.y || p.y > B.y + B.h) return; U.loc.cur = { id: p.id, c: U.loc.col || PEN[0], w: U.loc.col === '#fff' ? 46 : 15, p: [p.x | 0, p.y | 0] }; },
  move(S, r, p, U) { const q = U.loc.cur, B = this.box; if (!q || q.id !== p.id) return; const x = clamp(p.x, B.x + 8, B.x + B.w - 8) | 0, y = clamp(p.y, B.y + 8, B.y + B.h - 8) | 0, n = q.p.length; if (Math.hypot(x - q.p[n - 2], y - q.p[n - 1]) < 5) return; q.p.push(x, y); if (q.p.length > 11) { U.send({ a: 's', s: { c: q.c, w: q.w, p: q.p } }); U.loc.cur = { id: q.id, c: q.c, w: q.w, p: [x, y] }; } },
  up(S, r, p, U) { const q = U.loc.cur; if (q && q.id === p.id) { U.send({ a: 's', s: { c: q.c, w: q.w, p: q.p } }); U.loc.cur = null; } },
  draw(c, S, r, U) {
    const d = S.i % 2, me = r === d, q = S.K.seq[S.i], B = this.box, A = U.loc;
    U.bg('art', (c, V) => { full(c, V, lin(c, V.x0, V.y0, V.x1, V.y1, '#ff7ab8', '#ff9f6b')); const q = seeded(6); for (let i = 0; i < 34; i++) { c.save(); c.globalAlpha = .28; c.translate(V.x0 + q() * V.w, V.y0 + q() * V.h); c.rotate(q() * 6); const k = Math.floor(q() * 3); if (k) O(c, 0, 0, 14 + q() * 26, null, ['#ffd23f', '#fff', '#b57bff'][k]); else { starPath(c, 0, 0, 30, 15); fs(c, '#fff'); } c.restore(); } D(c, `M${B.x + 120} ${B.y + B.h}L${B.x + 70} 800M${B.x + B.w - 120} ${B.y + B.h}L${B.x + B.w - 70} 800`, null, 26); R(c, B.x - 14, B.y - 4, B.w + 28, B.h + 18, 24, '#c98652', 7); });
    R(c, B.x, B.y + 6, B.w, B.h - 6, 14, '#fff', 5); c.save(); rr(c, B.x + 3, B.y + 9, B.w - 6, B.h - 12, 12); c.clip();
    const one = s => { if (s.p.length === 2) O(c, s.p[0], s.p[1], s.w / 2, s.w / 2, s.c); else { c.beginPath(); c.moveTo(s.p[0], s.p[1]); for (let i = 2; i < s.p.length; i += 2) c.lineTo(s.p[i], s.p[i + 1]); c.lineWidth = s.w; c.strokeStyle = s.c; c.stroke(); } }; S.K.st.forEach(one); if (A.cur) one(A.cur); c.restore();
    if (S.ok) { panel(c, 400, 180, 300, 350); I(c, q.w, 550, 320, 230 + Math.sin(U.t * 6) * 8); T(c, iname(q.w), 550, 478, 54); }
    if (me) {
      panel(c, 948, 92, 300, 270, { f: '#fff7d6' }); T(c, 'ציירו:', 1098, 126, 34, '#a0527e'); I(c, q.w, 1098, 222, 150); T(c, iname(q.w), 1098, 330, 42, INK, { max: 270 });
      PEN.forEach((k, i) => { const x = 948 + (i % 4) * 77, y = 392 + Math.floor(i / 4) * 86, on = (A.col || PEN[0]) === k; U.hit('p' + i, x, y, 74, 82, { cb: () => { A.col = k; } }); O(c, x + 37, y + 38, on ? 35 : 28, on ? 35 : 28, k, on ? 8 : 5, on ? '#fff' : INK); if (on) O(c, x + 37, y + 38, 39, 39, null, 4); }); { const x = 948 + 231, y = 478, on = A.col === '#fff'; U.hit('er', x, y, 74, 82, { cb: () => { A.col = '#fff'; } }); c.save(); c.translate(x + 37, y + 38); c.rotate(-.5); R(c, -30, -19, 60, 38, 9, '#ff9fcf', on ? 7 : 5); R(c, -30, -19, 24, 38, 9, '#fff', on ? 7 : 5); c.restore(); }
      U.btn('clr', 960, 584, 276, 104, { c: '#ff4b5c', t: 'מתחילים מחדש', ts: 36, mute: 1, cb: () => U.send({ a: 'x' }) }); creature(c, 96, 690, 150, U.av(r), { t: U.t, hat: 'hat' });
    } else {
      const n = q.ch.length, cw = n > 4 ? 158 : 300, ch = n > 4 ? Math.min(150, 600 / Math.ceil(n / 2)) : 146; q.ch.forEach((k, i) => { const two = n > 4, x = two ? 938 + (i % 2) * 164 : 948, y = 92 + (two ? Math.floor(i / 2) : i) * (ch + 5), x0 = S.bad.includes(k); U.btn('g' + k, x, y, cw, ch, { c: x0 ? '#cfc8dd' : '#fff7d6', dis: x0 || S.ok, mute: 1, cb: () => U.send({ a: 'g', k }) }); I(c, k, x + cw / 2, y + ch / 2 - 6, Math.min(cw, ch) * .72, { a: x0 ? .3 : 1 }); if (x0) cross(c, x + cw / 2, y + ch / 2 - 6, 90); });
      creature(c, 96, 690, 150, U.av(r), { t: U.t, look: [1, -.4], mood: S.ok ? 'laugh' : 'happy', arms: S.ok ? 'up' : null }); if (!S.K.st.length) T(c, 'החבר מתחיל לצייר…', B.x + B.w / 2, 380, 44, '#c9bfdc');
    }
    U.goal('star', S.i + S.ok, S.K.seq.length, { x: 550 });
  },
  thumb(c) { full(c, tV, lin(c, 0, 0, 320, 200, '#ff7ab8', '#ff9f6b')); D(c, 'M96 160L76 210M224 160L244 210', null, 12); R(c, 72, 18, 176, 148, 12, '#c98652', 5); R(c, 82, 28, 156, 128, 8, '#fff', 4); D(c, 'M112 128L112 88L146 58L180 88L180 128Z', null, 8, '#ff4255'); O(c, 210, 56, 13, 13, null, 7, '#ffb52e'); D(c, 'M96 138C130 130 190 146 226 134', null, 8, '#35c24d'); c.save(); c.translate(204, 112); c.rotate(.7); R(c, -9, -62, 18, 62, 5, '#2f7bff', 5); D(c, 'M-9 0L0 22L9 0Z', '#ffe2a1', 5); c.restore(); creature(c, 34, 192, 82, 1); creature(c, 288, 192, 82, 2, { mood: 'wow' }); }
});

/* ============ 8. who stole the cake ============ */
G({
  id: 'thief', n: 'מי גנב את העוגה?', c: '#e8590c', r: [['העד', 'ראיתם את הגנב! תארו אותו לבלש: באיזה צבע הוא? כמה עיניים? מה יש לו על הראש?'], ['הבלש', 'לפניכם כל החשודים. שאלו את העד שאלות, ותפסו את מי שגנב את העוגה.']],
  init(lv) {
    const N = [8, 10, 12][lv], rounds = []; const F = { c: 5, s: 2, e: 3, t: 3, m: 3, p: 3 }, key = m => Object.values(m).join('');
    for (let q = 0; q < 3 + lv; q++) { const th = randMon(), li = [th], seen = { [key(th)]: 1 }; let g = 0; while (li.length < N && g++ < 900) { let m; if (g < 700 && Math.random() < [.5, .75, .92][lv]) { m = Object.assign({}, pick(li.slice(0, 4))); const ks = shuffle(Object.keys(F)).slice(0, lv === 2 ? 1 : 2); ks.forEach(k => m[k] = k === 'e' ? ri(1, 3) : ri(0, F[k])); } else m = randMon(); if (!seen[key(m)]) { seen[key(m)] = 1; li.push(m); } } const o = shuffle(li); rounds.push({ li: o, th: o.indexOf(th), nose: ri(0, 2) }); }
    return { K: { rounds, N, lv }, i: 0, bad: [], ok: 0, tm: 0, err: 0, g: [640, 380] };
  },
  act(S, r, m, E) { if (S.ok || r !== 1 || S.bad.includes(m.k)) return; if (m.k === S.K.rounds[S.i].th) { S.ok = 1; S.tm = 2.2; E.snd('good'); E.pop(640, 360, null, 30); } else { S.bad.push(m.k); S.err++; E.snd('bad'); const p = this.pos(m.k, S.K.N); E.say(p[0], p[1] - 110, 'לא אני!', '#fff', 1); E.say(640, 200, 'זה לא הגנב', '#fff', 0); } },
  tick(S, dt, E) { if (S.ok && (S.tm -= dt) <= 0) { if (S.i + 1 >= S.K.rounds.length) { E.win(E.rate(S.err, 1, 4)); return; } S.i++; S.ok = 0; S.bad = []; } },
  pos(i, N) { const cols = N / 2, w = 1200 / cols; return [40 + (i % cols + .5) * w, i < cols ? 372 : 672]; },
  down(S, r, p, U) { if (r === 0) U.loc.g = [p.x, p.y]; }, move(S, r, p, U) { if (r === 0) U.loc.g = [p.x, p.y]; },
  draw(c, S, r, U) {
    const Q = S.K.rounds[S.i], th = Q.li[Q.th];
    if (r === 1) {
      U.bg('line', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#ffd9a8', '#ffc07a')); for (let y = 100; y < 700; y += 50) { c.fillStyle = 'rgba(140,60,20,.13)'; c.fillRect(V.x0, y, V.w, 5); } [386, 686].forEach(y => { c.fillStyle = '#b8622e'; c.fillRect(V.x0, y - 8, V.w, 40); L(c, [V.x0, y - 8, V.x1, y - 8], 6); }); });
      Q.li.forEach((m, i) => { const p = this.pos(i, S.K.N), w = 1200 / (S.K.N / 2), x = S.bad.includes(i), hit = S.ok && i === Q.th; U.hit('m' + i, p[0] - w / 2 + 4, p[1] - 262, w - 8, 270, { cb: () => U.send({ k: i }), mute: 1 }); c.save(); if (x || (S.ok && !hit)) c.globalAlpha = .32; monster(c, p[0], p[1] + (hit ? -Math.abs(Math.sin(U.t * 9)) * 24 : 0), 206, m, { t: U.t + i * .7, mood: x ? 'sad' : 0, open: hit ? .5 : null }); c.restore(); if (hit) I(c, 'cake', p[0] + 62, p[1] - 36, 84); if (x) cross(c, p[0], p[1] - 100, 110); });
    } else {
      U.bg('kit' + Q.nose, (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#7a4bd0', '#a56be8')); for (let x = Math.floor(V.x0 / 90) * 90; x < V.x1; x += 90) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, V.y0, 45, V.h); } c.fillStyle = '#5a2fa8'; c.fillRect(V.x0, 626, V.w, V.y1 - 626); L(c, [V.x0, 626, V.x1, 626], 7); R(c, 372, 96, 536, 552, 34, 'rgba(30,10,70,.4)'); R(c, 372, 84, 536, 552, 34, '#ffc928', 8); R(c, 402, 114, 476, 492, 22, '#fff6dc', 6); [[400, 112], [880, 112], [400, 608], [880, 608]].forEach(p => O(c, p[0], p[1], 11, 11, '#e08a1c', 4)); });
      monster(c, 640, 588, 370, th, { t: U.t });
      if (S.K.lv === 2) { const g = U.loc.g || [640, 360]; c.save(); c.beginPath(); c.rect(405, 117, 470, 486); c.arc(g[0], g[1], 120, 0, TAU, true); c.clip(); c.fillStyle = '#2a1660'; c.fillRect(405, 117, 470, 486); T(c, '?', 640, 360, 260, 'rgba(255,255,255,.16)'); c.restore(); L(c, [g[0] + 86, g[1] + 86, g[0] + 160, g[1] + 160], 34); L(c, [g[0] + 86, g[1] + 86, g[0] + 160, g[1] + 160], 20, '#ff6a3d'); O(c, g[0], g[1], 122, 122, null, 22); O(c, g[0], g[1], 122, 122, null, 11, '#c5cbe0'); }
      creature(c, 1080, 680, 230, U.av(0), { t: U.t, look: [-1, -.3], flip: 1, mood: S.ok ? 'laugh' : 'wow', arms: S.ok ? 'up' : null });
      const q = ['איזה צבע?', 'כמה עיניים?', 'מה על הראש?'][Math.floor(U.t / 3) % 3]; if (!S.ok) { bubble(c, 928, 212, 320, 116, 1080, 420); T(c, q, 1088, 270, 44); } I(c, 'cake', 180, 540, 210, { a: S.ok ? 1 : .3 }); if (!S.ok) T(c, '?', 180, 540, 130, '#fff', { st: INK });
    }
    U.goal('cake', S.i + S.ok, S.K.rounds.length);
  },
  thumb(c) { full(c, tV, lin(c, 0, 0, 0, 200, '#ffd9a8', '#ffb86a')); c.fillStyle = '#b8622e'; c.fillRect(0, 170, 320, 40); L(c, [0, 170, 320, 170], 5); [{ c: 1, s: 0, e: 2, t: 1, m: 0, p: 1 }, { c: 4, s: 1, e: 1, t: 2, m: 1, p: 0 }, { c: 2, s: 2, e: 3, t: 3, m: 2, p: 2 }].forEach((m, i) => monster(c, 60 + i * 100, 174, 122, m, { t: i })); O(c, 160, 98, 46, 46, 'rgba(180,235,255,.35)', 14); O(c, 160, 98, 46, 46, null, 6, '#c5cbe0'); L(c, [194, 132, 226, 164], 20); L(c, [194, 132, 226, 164], 11, '#ff4b5c'); }
});

/* ============ 9. pizzeria ============ */
const PT = { mush: ['פטריות'], olive: ['זיתים'], tom: ['עגבניות'], corn: ['תירס'], pep: ['פלפל'], leaf: ['בזיליקום'] };
function topping(c, k, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s / 40, s / 40); if (k === 'mush') { D(c, 'M-6 2L-5 16L5 16L6 2Z', '#fff0d8', 3.5); D(c, 'M-18 4C-18 -20 18 -20 18 4Z', '#d9a878', 3.5); } else if (k === 'olive') { O(c, 0, 0, 12, 12, '#4a7a35', 3.5); O(c, 0, 0, 4.5, 4.5, '#ffe9a8', 2.5); } else if (k === 'tom') { O(c, 0, 0, 16, 16, '#ff4b4b', 3.5); O(c, 0, 0, 10, 10, '#ff8a7a'); [[-4, -3], [4, -3], [0, 5]].forEach(p => O(c, p[0], p[1], 1.8, 2.6, '#ffe9a8')); } else if (k === 'corn') { [[-9, -4], [6, -8], [0, 7], [11, 5]].forEach(p => O(c, p[0], p[1], 7.5, 7, '#ffd21f', 2.4)); } else if (k === 'pep') { D(c, 'M-16 -6C-14 14 14 14 16 -6M-9 -7C-8 5 8 5 9 -7', null, 9); D(c, 'M-15 -5C-13 12 13 12 15 -5', null, 6.5, '#35c24d'); } else { D(c, 'M-16 8C-14 -14 10 -16 18 -10C16 10 -4 16 -16 8Z', '#2f9e4b', 3.5); D(c, 'M-10 5L10 -6', null, 2.5, '#8fe07a'); } c.restore(); }
const PSP = [[0, -44], [40, -14], [24, 36], [-26, 34], [-42, -12], [0, 2], [20, -58], [58, 18], [-4, 60], [-58, 22], [-24, -56], [46, -46], [-50, -44]];
function pizzaArt(c, x, y, s, tp, o) { o = o || {}; c.save(); c.translate(x, y); c.scale(s / 180, s / 180); O(c, 0, 0, 88, 88, o.raw ? '#f6dcae' : '#e0a052', 6); O(c, 0, 0, 72, 72, '#ff6a4a', 4); O(c, 0, 0, 67, 66, o.raw ? '#fff0b8' : '#ffd757'); (tp || []).forEach((k, i) => PSP.forEach((p, j) => { if (j % tp.length === i && j < 6 * Math.max(1, tp.length * .7)) topping(c, k, p[0], p[1], tp.length > 2 ? 28 : 36, j); })); c.restore(); }
G({
  id: 'pizza', n: 'פיצה, פיצה!', c: '#e03131', r: [['המלצר', 'אתם רואים מה הלקוחות הזמינו. אמרו לטבח אילו תוספות לשים, וכשהפיצה מוכנה – הקישו על הלקוח הנכון.'], ['הטבח', 'שאלו את המלצר מה הזמינו. שימו תוספות על הבצק והכניסו לתנור!']],
  init(lv) { return { K: { lv, N: [5, 7, 9][lv], tk: [['mush', 'olive', 'tom', 'corn'], ['mush', 'olive', 'tom', 'corn', 'pep'], ['mush', 'olive', 'tom', 'corn', 'pep', 'leaf']][lv] }, cu: [null, null, null], sp: .2, n: 0, err: 0, tp: [], bk: 0, pz: null, id: 0 }; },
  act(S, r, m, E) {
    if (r === 1) { if (m.a === 't' && !S.bk) { const i = S.tp.indexOf(m.k); if (i >= 0) S.tp.splice(i, 1); else if (S.tp.length < 3) S.tp.push(m.k); E.snd('pop', 1); } if (m.a === 'o' && !S.bk && !S.pz) { S.bk = 1.6; E.snd('whoosh'); } }
    if (r === 0) { if (m.a === 'c' && S.pz) { const q = S.cu[m.i]; if (!q || q.ok) return; if (q.w.slice().sort().join() === S.pz.slice().sort().join()) { q.ok = 1.5; S.pz = null; S.n++; E.snd('coin'); E.pop(210 + m.i * 330, 330, '#ffc928', 18, 0); E.say(640, 300, 'טעים!', '#ffd23f', 1); if (S.n >= S.K.N) E.win(E.rate(S.err, 1, 4)); } else { S.err++; q.no = 1; E.snd('bad'); E.say(210 + m.i * 330, 220, 'לא הזמנתי את זה', '#fff', 0); } } if (m.a === 'x' && S.pz) { S.pz = null; E.snd('whoosh'); } }
  },
  tick(S, dt, E) {
    const lv = S.K.lv; if (S.bk) { S.bk -= dt; if (S.bk <= 0) { S.bk = 0; S.pz = S.tp; S.tp = []; E.snd('good'); } }
    S.sp -= dt; const max = [2, 3, 3][lv], act = S.cu.filter(Boolean).length; if (S.sp <= 0 && act < max && S.n + S.cu.filter(q => q && !q.ok).length < S.K.N) { const fr = shuffle([0, 1, 2].filter(i => !S.cu[i]))[0]; const n = [ri(1, 2), ri(1, 3), ri(2, 3)][lv], T0 = [70, 60, 52][lv]; let w, g = 0; do { w = shuffle(S.K.tk).slice(0, n); } while (g++ < 9 && S.cu.some(q => q && q.w.slice().sort().join() === w.slice().sort().join())); S.cu[fr] = { w, m: randMon(), t: T0, T: T0, ok: 0, no: 0, id: S.id++ }; S.sp = [7, 6, 5][lv]; E.snd('pop', 0); }
    S.cu.forEach((q, i) => { if (!q) return; q.no = Math.max(0, q.no - dt); if (q.ok) { q.ok -= dt; if (q.ok <= 0) S.cu[i] = null; return; } q.t -= dt; if (q.t <= 0) { S.cu[i] = null; S.err++; S.sp = 1; E.snd('lose'); E.say(210 + i * 330, 260, 'נמאס לי לחכות!', '#fff', 0); } });
  },
  draw(c, S, r, U) {
    const K = S.K; if (r === 0) {
      U.bg('rest', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#ffe3b0', '#ffcf8a')); for (let i = Math.floor(V.x0 / 100); i < V.x1 / 100 + 1; i++) { D3(c, i * 100, V.y0 - 4, 100, Math.max(60, 76 - V.y0), i % 2 ? '#ff4b4b' : '#fff'); } c.fillStyle = '#c96f3a'; c.fillRect(V.x0, 556, V.w, V.y1 - 556); c.fillStyle = '#e08e52'; c.fillRect(V.x0, 540, V.w, 40); L(c, [V.x0, 540, V.x1, 540], 7); L(c, [V.x0, 582, V.x1, 582], 5); for (let x = Math.floor(V.x0 / 160) * 160; x < V.x1; x += 160) L(c, [x, 588, x, V.y1], 4, 'rgba(51,32,79,.25)'); });
      S.cu.forEach((q, i) => { if (!q) return; const x = 210 + i * 330, a = U.sm('c' + q.id, 1, 6) || 1, o = U.loc['o' + q.id] = Math.min(1, (U.loc['o' + q.id] || 0) + U.dt * 2.4); monster(c, x, 566 + (1 - o) * 200, 230, q.m, { t: U.t + i, mood: q.no > 0 || q.t < 12 ? 'sad' : 0, open: q.ok ? .5 + Math.sin(U.t * 14) * .5 : null }); c.fillStyle = '#e08e52'; });
      c.fillStyle = '#e08e52'; c.fillRect(U.V.x0, 543, U.V.w, 36); L(c, [U.V.x0, 540, U.V.x1, 540], 7); L(c, [U.V.x0, 582, U.V.x1, 582], 5);
      S.cu.forEach((q, i) => { if (!q || q.ok) return; const x = 210 + i * 330, w = q.w.length > 2 ? 300 : 236; bubble(c, x - w / 2, 92, w, 190, x + 20, 322, { f: q.no > 0 ? '#ffd5d5' : '#fff' }); q.w.forEach((k, j) => { const tx = x + (j - (q.w.length - 1) / 2) * 92; topping(c, k, tx, 156, 76); T(c, PT[k][0], tx, 214, 26, INK, { max: 90 }); }); const f = q.t / q.T; R(c, x - w / 2 + 20, 246, w - 40, 16, 8, '#e9e3f5'); R(c, x + w / 2 - 20 - (w - 40) * f, 246, Math.max(16, (w - 40) * f), 16, 8, f > .5 ? '#35c24d' : f > .25 ? '#ffb52e' : '#ff4b5c'); U.hit('cu' + i, x - 150, 92, 300, 470, { cb: () => U.send({ a: 'c', i }) }); });
      creature(c, 1180, 556, 190, U.av(0), { t: U.t, flip: 1, look: [1, 0], arms: S.pz ? 'up' : null });
      if (S.pz) { const y = 636 + Math.sin(U.t * 5) * 6; O(c, 640, y + 26, 150, 36, 'rgba(40,20,70,.3)'); O(c, 640, y, 124, 72, '#e8ecf8', 6); c.save(); c.translate(640, y - 6); c.scale(1, .72); pizzaArt(c, 0, 0, 186, S.pz); c.restore(); T(c, 'למי הפיצה הזאת?', 350, 640, 42, '#fff', { st: INK }); U.btn('x', 1060, 600, 180, 96, { c: '#9d94b8', t: 'לזרוק', ts: 36, cb: () => U.send({ a: 'x' }) }); } else T(c, S.bk ? 'הפיצה בתנור…' : 'אמרו לטבח מה להכין', 640, 648, 44, '#fff', { st: INK });
    } else {
      U.bg('kitch', (c, V) => { full(c, V, '#bfe8f2'); for (let y = Math.floor(V.y0 / 70) * 70; y < 470; y += 70) for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) R(c, x + 3, y + 3, 64, 64, 8, (x / 70 + y / 70) % 2 ? '#d5f2f8' : '#caecf5'); c.fillStyle = '#e9b36c'; c.fillRect(V.x0, 460, V.w, V.y1 - 460); L(c, [V.x0, 460, V.x1, 460], 7); // oven
        R(c, 40, 120, 340, 350, 40, '#c4553a', 8); for (let i = 0; i < 5; i++) L(c, [44, 180 + i * 62, 376, 180 + i * 62], 4, 'rgba(51,32,79,.25)'); D(c, 'M90 430L90 320C90 210 330 210 330 320L330 430Z', '#3b2038', 8); });
      const hot = S.bk > 0; c.fillStyle = rad(c, 210, 400, 10, 130, hot ? '#ffd23f' : '#ff8a2b', 'rgba(255,90,30,0)'); c.save(); c.clip(P2('M94 426L94 320C94 214 326 214 326 320L326 426Z')); c.fillRect(80, 220, 260, 210); if (hot) { c.save(); c.translate(210, 400); c.scale(1, .5); pizzaArt(c, 0, 0, 170, S.tp); c.restore(); } for (let i = 0; i < 6; i++) { const h = (hot ? 74 : 36) + Math.sin(U.t * 9 + i * 2) * 14; c.beginPath(); c.moveTo(100 + i * 40, 430); c.quadraticCurveTo(104 + i * 40, 430 - h * .6, 118 + i * 40, 430 - h); c.quadraticCurveTo(134 + i * 40, 430 - h * .5, 138 + i * 40, 430); fs(c, i % 2 ? '#ff6a3d' : '#ffb52e'); } c.restore();
      creature(c, 1140, 470, 210, U.av(1), { t: U.t, flip: 1, mood: hot ? 'wow' : 'happy' }); D(c, 'M1096 268C1070 240 1090 204 1118 214C1126 184 1164 186 1170 212C1200 204 1214 240 1186 266L1182 288L1100 288Z', '#fff', 6);
      O(c, 700, 338, 226, 142, '#c98652', 7); O(c, 700, 322, 226, 142, '#e0a86c', 7); if (!hot) { c.save(); c.translate(700, 316); c.scale(1, .78); pizzaArt(c, 0, 0, 320, S.tp, { raw: 1 }); c.restore(); }
      const n = K.tk.length, bw = Math.min(200, 960 / n - 12); K.tk.forEach((k, i) => { const x = 1262 - (i + 1) * (bw + 12), on = S.tp.includes(k); U.btn('t' + k, x, 520, bw, 184, { c: on ? '#ffc928' : '#fff7e0', on, mute: 1, dis: hot, cb: () => U.send({ a: 't', k }) }); topping(c, k, x + bw / 2, 584 + (on ? 9 : 0), 92); T(c, PT[k][0], x + bw / 2, 664 + (on ? 9 : 0), 32, INK, { max: bw - 14 }); });
      U.btn('oven', 24, 520, 236, 184, { c: '#ff4b4b', t: S.pz ? 'המלצר עסוק' : 'לתנור!', ts: 44, dis: hot || !!S.pz || !S.tp.length, mute: 1, cb: () => U.send({ a: 'o' }) });
    }
    U.goal('pizza', S.n, K.N);
  },
  thumb(c) { full(c, tV, '#ffd9a0'); for (let i = 0; i < 8; i++) D3(c, i * 42, -4, 42, 44, i % 2 ? '#ff4b4b' : '#fff'); c.fillStyle = '#c96f3a'; c.fillRect(0, 160, 320, 50); L(c, [0, 160, 320, 160], 5); monster(c, 58, 164, 104, { c: 1, s: 0, e: 1, t: 2, m: 0, p: 0 }, { open: .6 }); creature(c, 268, 164, 100, 4, { arms: 'up' }); pizzaArt(c, 164, 116, 126, ['tom', 'olive', 'mush']); }
});
function D3(c, x, y, w, h, col) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - w * .3); c.quadraticCurveTo(x + w / 2, y + h + w * .3, x, y + h - w * .3); c.closePath(); fs(c, col, 5); }

/* ============ 10. animal orchestra ============ */
const SONGS = [ // [name, [scale degree, beats]...]  traditional tunes
  ['יונתן הקטן', '4-1 2-1 2-2 3-1 1-1 1-2 0-1 1-1 2-1 3-1 4-1 4-1 4-2 4-1 2-1 2-2 3-1 1-1 1-2 0-1 2-1 4-1 4-1 0-3'],
  ['כוכב קטן', '0-1 0-1 4-1 4-1 5-1 5-1 4-2 3-1 3-1 2-1 2-1 1-1 1-1 0-2 4-1 4-1 3-1 3-1 2-1 2-1 1-2 4-1 4-1 3-1 3-1 2-1 2-1 1-2 0-1 0-1 4-1 4-1 5-1 5-1 4-2 3-1 3-1 2-1 2-1 1-1 1-1 0-2'],
  ['שיר השמחה', '2-1 2-1 3-1 4-1 4-1 3-1 2-1 1-1 0-1 0-1 1-1 2-1 2-1.5 1-.5 1-2 2-1 2-1 3-1 4-1 4-1 3-1 2-1 1-1 0-1 0-1 1-1 2-1 1-1.5 0-.5 0-2']];
const DEG = [60, 62, 64, 65, 67, 69], OC = ['#ff4b5c', '#ff9f1c', '#ffd21f', '#35c24d', '#2f7bff', '#a56bff'], OA = [2, 0, 7, 3, 5, 6];
G({
  id: 'music', n: 'תזמורת החיות', c: '#9c36b5', quiet: 1, r: [['נגני הצלילים הנמוכים', 'כל אחד מנגן חצי מהשיר! כשהתו מגיע לחיה שלכם – הקישו עליה. ביחד יוצא שיר שלם.'], ['נגני הצלילים הגבוהים', 'כל אחד מנגן חצי מהשיר! כשהתו מגיע לחיה שלכם – הקישו עליה. ביחד יוצא שיר שלם.']],
  init(lv) { let b = 0; const nt = SONGS[lv][1].split(' ').map(s => { const [d, l] = s.split('-').map(Number), q = { d, b, l }; b += l; return q; }); return { K: { lv, nm: SONGS[lv][0], nt, bps: [2, 1.7, 2][lv], end: b }, t: -3, hit: nt.map(() => 0), i: 0, ok: 0 }; },
  own: d => d < 3 ? 0 : 1,
  act(S, r, m, E) { const K = S.K; if (m.a !== 'n' || this.own(m.d) !== r) return; const bt = S.t * K.bps; let j = -1; K.nt.forEach((n, i) => { if (!S.hit[i] && n.d === m.d && (K.lv === 0 ? i === S.i : Math.abs(n.b - bt) < .85) && j < 0) j = i; }); if (j >= 0) { S.hit[j] = 1; S.ok++; E.ev('h', j); if (K.lv === 0) S.i = j + 1; } },
  ev(S, r, n, d, U) { if (n === 'h' && this.own(S.K.nt[d].d) === r) { const x = this.lane(S.K.nt[d].d); U.burst(x, 470, [OC[S.K.nt[d].d], '#fff'], 10); } },
  tick(S, dt, E) {
    const K = S.K; if (K.lv === 0) { const tb = S.i < K.nt.length ? K.nt[S.i].b : K.end; S.t = Math.min(S.t + dt * 1.6, tb / K.bps); if (S.i >= K.nt.length && S.t >= K.end / K.bps - .02) E.win(3); return; }
    S.t += dt; const bt = S.t * K.bps; K.nt.forEach((n, i) => { if (!S.hit[i] && n.b < bt - .9) S.hit[i] = 2; }); if (bt > K.end + .6) { const f = S.ok / K.nt.length; if (f < .35) E.lose(); else E.win(f > .85 ? 3 : f > .6 ? 2 : 1); }
  },
  lane: d => 1280 - (213 + (d % 3) * 427),
  draw(c, S, r, U) {
    const K = S.K, A = U.loc; U.bg('stage', (c, V) => { full(c, V, lin(c, 0, V.y0, 0, V.y1, '#5a1a8c', '#b03fb0')); for (let i = 0; i < 3; i++) { const x = this.lane(r * 3 + i); c.beginPath(); c.moveTo(x - 60, V.y0); c.lineTo(x + 60, V.y0); c.lineTo(x + 170, 560); c.lineTo(x - 170, 560); c.fillStyle = 'rgba(255,240,180,.13)'; c.fill(); } c.fillStyle = '#e08e52'; c.fillRect(V.x0, 560, V.w, V.y1 - 560); for (let x = Math.floor(V.x0 / 130) * 130; x < V.x1; x += 130) L(c, [x, 560, x - (640 - x) * .12, V.y1], 4, 'rgba(51,32,79,.25)'); L(c, [V.x0, 560, V.x1, 560], 7); const e = V.x0, f = V.x1; D(c, `M${e - 10} ${V.y0 - 10}L${e + 110} ${V.y0 - 10}C${e + 130} 200 ${e + 30} 330 ${e + 60} 590L${e - 10} 590ZM${f + 10} ${V.y0 - 10}L${f - 110} ${V.y0 - 10}C${f - 130} 200 ${f - 30} 330 ${f - 60} 590L${f + 10} 590Z`, '#ff4b6e', 7); });
    const t = A.t = A.t == null || Math.abs(A.t - S.t) > .5 ? S.t : lerp(A.t + (K.lv ? U.dt : 0), S.t, .12), bt = t * K.bps, sp = 190;
    for (let i = 0; i < 3; i++) { const d = r * 3 + i, x = this.lane(d), j = A['j' + d] = Math.max(0, (A['j' + d] || 0) - U.dt * 4); const near = K.lv === 0 && S.i < K.nt.length && K.nt[S.i].d === d; U.hit('k' + d, x - 205, 130, 410, 600, { mute: 1, cb: () => { A['j' + d] = 1; Snd.note(DEG[d], .8); U.send({ a: 'n', d }); } });
      O(c, x, 480, 62, 62, 'rgba(255,255,255,.16)', 7, near ? '#fff' : 'rgba(255,255,255,.55)'); O(c, x, 700, 168, 46, OC[d], 7); O(c, x, 690, 168, 46, shade(OC[d], .25), 7); creature(c, x, 696 - Math.sin(j * Math.PI) * 60, near ? 194 + Math.sin(U.t * 8) * 6 : 186, OA[d], { t: U.t + d, arms: j > .1 || near ? 'up' : null, mood: j > .1 ? 'laugh' : 'happy' }); }
    K.nt.forEach((n, i) => { if (S.hit[i] === 1 || this.own(n.d) !== r) return; const y = 480 - (n.b - bt) * sp; if (y < -80 || y > 560) return; const x = this.lane(n.d), a = S.hit[i] === 2 ? .3 : 1; c.save(); c.globalAlpha = a; D(c, `M${x + 34} ${y}L${x + 34} ${y - 78}C${x + 60} ${y - 70} ${x + 66} ${y - 50} ${x + 56} ${y - 34}`, null, 13); O(c, x, y, 47, 40, OC[n.d], 7, INK, -.25); gloss(c, x - 14, y - 14, 12, 7, -.4); c.restore(); });
    if (K.lv === 0 && S.i < K.nt.length && this.own(K.nt[S.i].d) !== r) { panel(c, 470, 180, 340, 84, { r: 40 }); T(c, 'תור החבר לנגן', 640, 224, 42); }
    const f = clamp(bt / K.end, 0, 1); panel(c, 390, Math.max(8, U.V.y0 + 10), 500, 62, { r: 31, lw: 5 }); R(c, 874 - 468 * f, Math.max(8, U.V.y0 + 10) + 42, Math.max(10, 468 * f), 10, 5, '#ff4b6e'); T(c, K.nm, 640, Math.max(8, U.V.y0 + 10) + 25, 32);
  },
  thumb(c) { full(c, tV, lin(c, 0, 0, 0, 200, '#5a1a8c', '#c44fc0')); D(c, 'M-5 -5L46 -5C54 60 14 110 26 170L-5 170ZM325 -5L274 -5C266 60 306 110 294 170L325 170Z', '#ff4b6e', 5); c.fillStyle = '#e08e52'; c.fillRect(0, 164, 320, 40); L(c, [0, 164, 320, 164], 5); [[86, 2, '#ff4b5c'], [160, 3, '#35c24d'], [234, 6, '#2f7bff']].forEach((p, i) => { creature(c, p[0], 176, 88, p[1], { arms: 'up', t: i }); const y = 48 + i % 2 * 18; D(c, `M${p[0] + 13} ${y}L${p[0] + 13} ${y - 32}C${p[0] + 26} ${y - 28} ${p[0] + 26} ${y - 18} ${p[0] + 22} ${y - 12}`, null, 6); O(c, p[0], y, 18, 15, p[2], 5, INK, -.25); }); }
});
