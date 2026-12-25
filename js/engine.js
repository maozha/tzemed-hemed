'use strict';
/* ---------- game engine: one device (the host) runs the rules, both draw ---------- */
const W = 1280, H = 720, GAMES = [], G = g => GAMES.push(g);
const RC = ['#2f7bff', '#ff6a3d']; // the colour of role 0 and role 1

/* ---------- sound: all synthesized ---------- */
const Snd = (() => {
  let ac = null, out = null, mus = null, musT = 0, beatN = 0, timer = 0; const S = { on: true, music: true };
  S.init = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .0; mus.connect(out); };
  const tone = (f, at, len, type, vol, slide, dst) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .2, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(dst || out); o.start(t); o.stop(t + len + .03); };
  const noise = (at, len, vol, freq, q) => { if (!ac) return; const t = ac.currentTime + at, n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || .8; const g = ac.createGain(); g.gain.value = vol || .2; s.connect(f); f.connect(g); g.connect(out); s.start(t); };
  const bank = {
    tap: () => tone(520, 0, .09, 'triangle', .16, 1.3), pop: () => { tone(420, 0, .11, 'sine', .28, 2.4); noise(0, .05, .08, 2500); },
    good: () => [659, 880, 1175].forEach((f, i) => tone(f, i * .08, .22, 'triangle', .22)), bad: () => { tone(260, 0, .2, 'sawtooth', .09, .7); tone(196, .13, .28, 'sawtooth', .09, .7); },
    star: () => [988, 1319, 1760].forEach((f, i) => tone(f, i * .055, .25, 'sine', .2)), win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * .12, .35, 'triangle', .24); tone(f / 2, i * .12, .35, 'sine', .14); }),
    lose: () => [440, 392, 349, 294].forEach((f, i) => tone(f, i * .17, .32, 'triangle', .18)), jump: () => tone(300, 0, .2, 'square', .07, 2.2), boing: () => { tone(180, 0, .32, 'sine', .32, 2.6); tone(360, .05, .2, 'sine', .1, 1.6); },
    whoosh: () => noise(0, .35, .28, 700, .6), splash: () => { noise(0, .4, .3, 900, .5); tone(500, 0, .18, 'sine', .12, .4); }, zap: () => { tone(1400, 0, .22, 'square', .07, .15); noise(0, .12, .1, 3000); },
    tick: () => tone(880, 0, .06, 'square', .06), go: () => tone(1175, 0, .35, 'triangle', .25), step: () => tone(rnd(150, 185), 0, .07, 'triangle', .18, .7), bump: () => { tone(120, 0, .16, 'sine', .4, .5); noise(0, .08, .12, 400); },
    train: () => { [523, 659, 784].forEach(f => { tone(f, 0, .22, 'triangle', .11); tone(f, .3, .5, 'triangle', .11); }); }, magic: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .045, .3, 'sine', .13)),
    water: () => { for (let i = 0; i < 6; i++) tone(rnd(500, 1100), i * .06, .09, 'sine', .1, 1.5); }, burp: () => tone(150, 0, .4, 'sawtooth', .15, .5), coin: () => { tone(988, 0, .08, 'square', .08); tone(1319, .08, .3, 'square', .08); },
    chomp: () => { noise(0, .08, .3, 800); noise(.13, .08, .3, 700); tone(200, .02, .1, 'triangle', .2, .6); }, cannon: () => { tone(110, 0, .35, 'sine', .5, .4); noise(0, .25, .3, 300, .5); }
  };
  S.play = n => { if (ac && S.on && bank[n]) bank[n](); };
  S.note = (midi, len, vol) => { if (!S.on) return; const f = 440 * Math.pow(2, (midi - 69) / 12); tone(f, 0, len || .7, 'triangle', vol || .3); tone(f * 2, 0, .3, 'sine', .08); tone(f * 4, 0, .08, 'sine', .05); };
  const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], ME = [0, 2, 1, 2, 0, 1, 2, 1];
  S.musicOn = v => { if (!ac) return; mus.gain.setTargetAtTime(v && S.on && S.music ? .5 : 0, ac.currentTime, .4); if (!timer) { musT = ac.currentTime + .1; timer = setInterval(() => { if (document.hidden || mus.gain.value < .01) { musT = ac.currentTime + .1; return; } while (musT < ac.currentTime + .5) { const b = beatN++, ch = CH[Math.floor(b / 8) % 4], at = musT - ac.currentTime, hz = m => 440 * Math.pow(2, (m - 69) / 12); if (b % 4 === 0) tone(hz(ch[0] - 12), at, .5, 'sine', .11, 0, mus); if (b % 8 !== 7) tone(hz(ch[ME[b % 8]] + 12), at, .28, 'triangle', .045, 0, mus); musT += .24; } }, 150); } };
  return S;
})();
function speak(text) {
  const s = window.speechSynthesis; if (!s) return false; s.cancel();
  const u = new SpeechSynthesisUtterance(text), v = s.getVoices().find(v => /^(he|iw)\b/i.test(v.lang)); u.lang = 'he-IL'; if (v) u.voice = v; u.rate = .95; u.pitch = 1.1; s.speak(u); return true;
}

/* ---------- drawing surface ---------- */
let cv, X, V = { x0: 0, y0: 0, x1: W, y1: H, w: W, h: H, s: 1 }, DPR = 1, layers = {}, layerN = 0;
function resize() {
  const w = innerWidth, h = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2); while (w * h * DPR * DPR > 3.2e6) DPR *= .9;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR); X.lineJoin = X.lineCap = 'round';
  const s = Math.min(w / W, h / H), ox = (w - W * s) / 2, oy = (h - H * s) / 2; V = { s, ox, oy, x0: -ox / s, y0: -oy / s, w: w / s, h: h / s }; V.x1 = V.x0 + V.w; V.y1 = V.y0 + V.h; U.V = V;
  layers = {}; layerN = 0; sprites(s * DPR);
}

/* ---------- what each game's draw() gets ---------- */
const U = {
  t: 0, dt: 0, V, loc: {}, regs: [], ptr: {}, parts: [], floats: [], shakeT: 0, _sm: {}, _thr: {}, host: false, role: 0, avs: [0, 1], down_: {},
  av: r => U.avs[r],
  sm(k, v, sp, jump) { const o = U._sm[k]; if (o == null || Math.abs(v - o) > (jump || 1e9)) return U._sm[k] = v; return U._sm[k] = o + (v - o) * (1 - Math.exp(-(sp || 14) * U.dt)); },
  send(m) { Run.input(m); },
  sendT(k, m, ms) { const q = U._thr[k] || (U._thr[k] = { at: 0 }); q.m = m; q.ms = ms || 45; if (U.t - q.at > q.ms / 1000) { q.at = U.t; q.m = null; Run.input(m); } },
  snd: n => Snd.play(n),
  /* static scenery is painted once and reused */
  bg(key, fn) { let k = layers[key]; if (!k) { if (layerN > 6) { layers = {}; layerN = 0; } const [q, c] = mk(cv.width, cv.height); c.setTransform(V.s * DPR, 0, 0, V.s * DPR, V.ox * DPR, V.oy * DPR); fn(c, V); k = layers[key] = q; layerN++; } X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(k, 0, 0); X.restore(); },
  /* darkness with holes of light: [{x,y,r}] or [{x,y,a,h,r}] for a beam */
  dark(lights, col, alpha) {
    const q = .25 * V.s, w = Math.ceil(V.w * q), h = Math.ceil(V.h * q); let k = U._dk; if (!k || k[0].width !== w || k[0].height !== h) k = U._dk = mk(w, h); const c = k[1];
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.globalAlpha = alpha; c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    c.setTransform(q, 0, 0, q, -V.x0 * q, -V.y0 * q); c.globalCompositeOperation = 'destination-out';
    lights.forEach(l => { c.beginPath(); if (l.h) { for (const e of [1, .8]) { c.beginPath(); c.moveTo(l.x, l.y); c.arc(l.x, l.y, l.r, l.a - l.h * e, l.a + l.h * e); c.closePath(); c.fillStyle = rad(c, l.x, l.y, 0, l.r, 'rgba(0,0,0,.8)', 'rgba(0,0,0,.75)', 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)'); c.fill(); } } else { c.fillStyle = rad(c, l.x, l.y, l.r * .25, l.r, 'rgba(0,0,0,' + (l.p || 1) + ')', 'rgba(0,0,0,' + (l.p || 1) * .75 + ')', 'rgba(0,0,0,0)'); c.arc(l.x, l.y, l.r, 0, TAU); c.fill(); } });
    X.drawImage(k[0], V.x0, V.y0, V.w, V.h);
  },
  hit(id, x, y, w, h, o) { o.id = id; o.x = x; o.y = y; o.w = w; o.h = h; U.regs.push(o); return !!U.down_[id]; },
  /* chunky button. o:{c,t,ts,i,is,ar,cb,hold,on,dis,r,col,icol} */
  btn(id, x, y, w, h, o) {
    const p = U.hit(id, x, y, w, h, { cb: o.dis ? null : o.cb, hold: o.dis ? null : o.hold, dis: o.dis, mute: o.mute }) && !o.dis, c = X, col = o.dis ? '#b9b3c9' : o.c || '#ffc928', dn = p || o.on ? 9 : 0, r = o.r == null ? Math.min(30, h * .3) : o.r, d = 13;
    R(c, x, y + d, w, h - d, r, shade(col, -.34), 6); R(c, x, y + dn, w, h - d, r, o.on ? shade(col, .25) : col, 6);
    c.save(); c.globalAlpha = .35; { const q = Math.max(12, r * .62); R(c, x + q, y + dn + 8, w - q * 2, Math.max(8, h * .1), 9, '#fff'); } c.restore();
    const cx = x + w / 2, cy = y + dn + (h - d) / 2;
    if (o.ar != null) arrow(c, cx, cy, o.is || Math.min(w, h) * .62, o.ar, '#fff');
    if (o.i) I(c, o.i, o.t ? (o.v ? cx : x + w - h * .48) : cx, o.t && o.v ? cy - h * .13 : cy, o.is || h * .62, { col: o.icol, a: o.dis ? .5 : 1 });
    if (o.t) T(c, o.t, o.i && !o.v ? cx - h * .3 : cx, o.i && o.v ? cy + h * .28 : cy + 2, o.ts || h * .34, o.col || '#fff', { st: INK, lw: (o.ts || h * .34) * .2, max: o.i && !o.v ? w - h * 1.05 : w - 26 });
  },
  goal(item, n, of, o) { o = o || {}; const w = 100 + of * 34, x = (o.x == null ? W / 2 : o.x) - w / 2, y = Math.max(V.y0 + 10, 8) - (V.y0 < -20 ? 0 : 0); panel(X, x, y, w, 62, { r: 31, lw: 5 }); I(X, item, x + w - 38, y + 31, 48, { col: o.col }); for (let i = 0; i < of; i++) { const px = x + w - 84 - i * 34; O(X, px, y + 31, 12, 12, i < n ? '#ffc928' : '#e9e3f5', 4); if (i < n) gloss(X, px - 3, y + 27, 4, 3); } },
  hearts(n, of) { const y = Math.max(V.y0 + 10, 8) + 31; for (let i = 0; i < of; i++) I(X, 'heart', 170 + i * 48, y, 42, i < n ? {} : { col: '#8d83a8', a: .55 }); },
  burst(x, y, cols, n, sp) { for (let i = 0; i < (n || 14); i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * (sp || 420); U.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 700, l: rnd(.5, 1), a: 1, c: pick(cols), r: rnd(6, 13), k: ri(0, 2), q: rnd(0, 6) }); } },
  confetti(n) { for (let i = 0; i < n; i++) U.parts.push({ x: rnd(V.x0, V.x1), y: V.y0 - rnd(0, 500), vx: rnd(-60, 60), vy: rnd(120, 260), g: 60, l: 4, a: 1, c: pick(['#ff4d79', '#ffc928', '#4fb8ff', '#6ad35f', '#b57bff', '#ff8a2b']), r: rnd(8, 15), k: ri(0, 2), q: rnd(0, 6) }); },
  float(x, y, s, col) { U.floats.push({ x, y, s, col: col || '#fff', l: 1.3 }); }
};
function drawParts(dt) {
  const c = X; U.parts = U.parts.filter(p => (p.l -= dt) > 0);
  U.parts.forEach(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.q += dt * 6; c.save(); c.globalAlpha = Math.min(1, p.l * 3); c.translate(p.x, p.y); c.rotate(p.q); if (p.k === 0) O(c, 0, 0, p.r * .7, p.r * .7, p.c); else if (p.k === 1) { c.fillStyle = p.c; c.fillRect(-p.r * .6, -p.r * .35, p.r * 1.2, p.r * .7); } else { starPath(c, 0, 0, p.r, p.r * .5); fs(c, p.c); } c.restore(); });
  U.floats = U.floats.filter(f => (f.l -= dt) > 0);
  U.floats.forEach(f => { f.y -= 60 * dt; c.save(); c.globalAlpha = Math.min(1, f.l * 2); T(c, f.s, f.x, f.y, 46, f.col, { st: INK, lw: 11 }); c.restore(); });
}

/* ---------- running a game ---------- */
const Run = {
  g: null, S: null, cd: 0, lastCd: 9, acc: 0, fx: [], lastS: '', sendAt: 0, endT: 0, on: false,
  start(g, lv, S, cd) {
    Run.g = g; Run.lv = lv; Run.S = S; Run.cd = cd == null ? 3.2 : cd; Run.lastCd = 9; Run.fx = []; Run.lastS = ''; Run.endT = 0; Run.on = true; Run.acc = 0;
    U.loc = {}; U._sm = {}; U._thr = {}; U.parts = []; U.floats = []; U.ptr = {}; U.down_ = {}; layers = {}; layerN = 0;
  },
  stop() { Run.on = false; Run.g = null; Run.S = null; },
  E: {
    snd(n, r) { Run.emit({ k: 's', n, r }); }, pop(x, y, col, n, r) { Run.emit({ k: 'p', x: x | 0, y: y | 0, c: col, n, r }); }, say(x, y, s, col, r) { Run.emit({ k: 'f', x: x | 0, y: y | 0, s, c: col, r }); },
    shake(r) { Run.emit({ k: 'q', r }); }, ev(n, d, r) { Run.emit({ k: 'e', n, d, r }); },
    rate: (err, a, b) => err <= a ? 3 : err <= b ? 2 : 1,
    win(stars) { if (!Run.S.over) { Run.S.over = { win: 1, stars }; Run.endT = 1.9; Run.emit({ k: 'w' }); } },
    lose() { if (!Run.S.over) { Run.S.over = { win: 0, stars: 0 }; Run.endT = 1.7; Run.emit({ k: 'l' }); } }
  },
  emit(f) { Run.fx.push(f); Run.apply(f); },
  apply(f) {
    if (f.r != null && f.r !== U.role) return;
    if (f.k === 's') Snd.play(f.n); else if (f.k === 'p') U.burst(f.x, f.y, f.c ? [].concat(f.c, '#fff') : ['#ffc928', '#ff4d79', '#4fb8ff', '#fff'], f.n);
    else if (f.k === 'f') U.float(f.x, f.y, f.s, f.c); else if (f.k === 'q') { U.shakeT = .35; if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } }
    else if (f.k === 'w') { Snd.play('win'); U.confetti(130); } else if (f.k === 'l') Snd.play('lose'); else if (f.k === 'e' && Run.g.ev) Run.g.ev(Run.S, U.role, f.n, f.d, U);
  },
  input(m) { if (!Run.S || Run.cd > 0 || Run.S.over) return; if (U.host) Run.g.act(Run.S, U.role, m, Run.E); else Net.send({ t: 'a', m }); },
  remote(m) { if (Run.S && U.host && Run.cd <= 0 && !Run.S.over) Run.g.act(Run.S, 1 - U.role, m, Run.E); },
  step(dt) { // host only
    if (Run.cd > 0) { Run.cd -= dt; return; }
    if (Run.S.over) { if (Run.endT > 0 && (Run.endT -= dt) <= 0) App.finished(Run.S.over); return; }
    Run.acc = Math.min(Run.acc + dt, .2); while (Run.acc >= 1 / 60 && !Run.S.over) { Run.acc -= 1 / 60; if (Run.g.tick) Run.g.tick(Run.S, 1 / 60, Run.E); }
  },
  snapshot(full) { const { K, ...s } = Run.S; const o = { t: 's', s, cd: +Run.cd.toFixed(2) }; if (full) { o.K = K; o.full = 1; } return o; },
  sync(now) {
    if (now - Run.sendAt < 33) return; const o = Run.snapshot(false), j = JSON.stringify(o); if (j === Run.lastS && !Run.fx.length) return;
    Run.lastS = j; Run.sendAt = now; if (Run.fx.length) { o.fx = Run.fx; Run.fx = []; } Net.send(o);
  },
  recv(m) { if (!Run.g || U.host) return; const K = m.full ? m.K : Run.S && Run.S.K; Run.S = m.s; Run.S.K = K; Run.cd = m.cd; if (m.fx) m.fx.forEach(Run.apply); },
  draw(dt) {
    const c = X, S = Run.S, g = Run.g; if (!g || !S) return; U.dt = dt; U.regs = [];
    for (const k in U._thr) { const q = U._thr[k]; if (q.m && U.t - q.at > q.ms / 1000) { const m = q.m; q.m = null; q.at = U.t; Run.input(m); } }
    c.setTransform(1, 0, 0, 1, 0, 0); let sx = 0, sy = 0; if (U.shakeT > 0) { U.shakeT -= dt; sx = rnd(-9, 9); sy = rnd(-9, 9); }
    c.setTransform(V.s * DPR, 0, 0, V.s * DPR, (V.ox + sx * V.s) * DPR, (V.oy + sy * V.s) * DPR);
    g.draw(c, S, U.role, U); drawParts(dt);
    if (Run.cd > 0) {
      const n = Math.ceil(Run.cd - .2); if (n !== Run.lastCd) { Run.lastCd = n; Snd.play(n > 0 ? 'tick' : 'go'); }
      c.fillStyle = 'rgba(40,20,80,.42)'; c.fillRect(V.x0, V.y0, V.w, V.h); const f = (Run.cd - .2) % 1, z = 1 + Math.max(0, f - .7) * 1.6; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); T(c, n > 0 ? String(n) : 'יאללה!', 0, 0, n > 0 ? 260 : 170, n > 0 ? '#ffd23f' : '#fff', { st: INK, lw: 34 }); c.restore();
    }
  }
};

/* ---------- touch ---------- */
function toStage(e) { return { x: (e.clientX - V.ox) / V.s, y: (e.clientY - V.oy) / V.s, id: e.pointerId }; }
function initInput() {
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Snd.init(); if (!Run.S || Run.cd > 0 || Run.S.over || App.paused) return; const p = toStage(e);
    try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    for (let i = U.regs.length - 1; i >= 0; i--) { const r = U.regs[i]; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { if (r.dis) return; U.ptr[e.pointerId] = { r }; U.down_[r.id] = 1; if (!r.mute) Snd.play('tap'); if (r.cb) r.cb(p); if (r.hold) r.hold(true); return; } }
    U.ptr[e.pointerId] = { g: 1 }; if (Run.g.down) Run.g.down(Run.S, U.role, p, U);
  });
  cv.addEventListener('pointermove', e => { const q = U.ptr[e.pointerId]; if (!q || !Run.S) return; if (q.g && Run.g.move) Run.g.move(Run.S, U.role, toStage(e), U); });
  const up = e => { const q = U.ptr[e.pointerId]; if (!q) return; delete U.ptr[e.pointerId]; if (q.r) { delete U.down_[q.r.id]; if (q.r.hold && Run.S) q.r.hold(false); } else if (Run.S && Run.g.up) Run.g.up(Run.S, U.role, toStage(e), U); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
}
