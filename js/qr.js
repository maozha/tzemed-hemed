'use strict';
/* ---------- small QR writer and reader (versions 4-9, level L, mask 0) ----------
   The reader only has to understand codes made by the writer here. It exists because
   Chrome's own BarcodeDetector may have to download a module, which fails on a plane. */
const QR = (() => {
  // version: [data codewords, error-correction codewords per block, blocks, alignment positions]
  const VER = { 4: [80, 20, 1, [6, 26]], 5: [108, 26, 1, [6, 30]], 6: [136, 18, 2, [6, 34]], 7: [156, 20, 2, [6, 22, 38]], 8: [194, 24, 2, [6, 24, 42]], 9: [232, 30, 2, [6, 26, 46]] };
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, inv = a => EXP[255 - LOG[a]];

  /* the fixed parts of a code; data cells stay null */
  const bases = {};
  function base(v) {
    if (bases[v]) return bases[v];
    const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(null));
    const set = (r, c, b) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = b ? 1 : 0; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); set(r + i, c + j, d !== 2 && d !== 4); }
    const al = VER[v][3], last = al.length - 1;
    al.forEach((r, a) => al.forEach((c, b) => { if (a === 0 && b === 0 || a === 0 && b === last || a === last && b === 0) return; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); }));
    let f = 8; for (let i = 0; i < 10; i++) f = f << 1 ^ (f >>> 9) * 0x537; f = (8 << 10 | f) ^ 0x5412; const fb = i => f >> i & 1;
    for (let i = 0; i <= 5; i++) set(i, 8, fb(i)); set(7, 8, fb(6)); set(8, 8, fb(7)); set(8, 7, fb(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, fb(i));
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, fb(i)); for (let i = 8; i < 15; i++) set(n - 15 + i, 8, fb(i)); set(n - 8, 8, 1);
    if (v >= 7) { let q = v; for (let i = 0; i < 12; i++) q = q << 1 ^ (q >>> 11) * 0x1f25; q = v << 12 | q; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, q >> i & 1); set(b, a, q >> i & 1); } }
    return bases[v] = m;
  }
  /* visits the data cells in reading order */
  function walk(v, fn) {
    const m = base(v), n = m.length; let k = 0;
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const c = right - j, r = (right + 1 & 2) === 0 ? n - 1 - i : i; if (m[r][c] === null) fn(r, c, k++); } }
  }

  function make(text) {
    const data = new TextEncoder().encode(text), v = [4, 5, 6, 7, 8, 9].find(q => data.length <= VER[q][0] - 2); if (!v) return null;
    const [dc, ec, nb] = VER[v], bits = [], put = (x, l) => { for (let i = l - 1; i >= 0; i--) bits.push(x >> i & 1); };
    put(4, 4); put(data.length, 8); data.forEach(b => put(b, 8)); put(0, Math.min(4, dc * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xec; cw.length < dc; p ^= 0xec ^ 0x11) cw.push(p);
    const gen = new Array(ec).fill(0); gen[ec - 1] = 1; for (let i = 0, root = 1; i < ec; i++, root = mul(root, 2)) for (let j = 0; j < ec; j++) { gen[j] = mul(gen[j], root); if (j + 1 < ec) gen[j] ^= gen[j + 1]; }
    const per = dc / nb, D = [], E = []; for (let b = 0; b < nb; b++) { const d = cw.slice(b * per, b * per + per), e = new Array(ec).fill(0); d.forEach(x => { const f = x ^ e.shift(); e.push(0); gen.forEach((g, i) => { e[i] ^= mul(g, f); }); }); D.push(d); E.push(e); }
    const all = []; for (let i = 0; i < per; i++) D.forEach(d => all.push(d[i])); for (let i = 0; i < ec; i++) E.forEach(e => all.push(e[i]));
    const m = base(v).map(r => r.slice()); walk(v, (r, c, k) => { m[r][c] = (k < all.length * 8 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0) ^ ((r + c) % 2 === 0 ? 1 : 0); });
    return m;
  }
  function draw(canvas, text) { const m = make(text); canvas.hidden = !m; if (!m) return; const n = m.length + 8; canvas.width = canvas.height = n; const c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, n, n); c.fillStyle = '#000'; m.forEach((r, y) => r.forEach((b, x) => { if (b) c.fillRect(x + 4, y + 4, 1, 1); })); }

  /* Reed-Solomon repair of one block, in place; false when it is beyond repair */
  function repair(b, ec) {
    const n = b.length, S = []; let bad = false; for (let i = 0; i < ec; i++) { let s = 0; for (const x of b) s = mul(s, EXP[i]) ^ x; S.push(s); if (s) bad = true; } if (!bad) return true;
    let C = [1], B = [1], L = 0, m = 1, bb = 1;
    for (let i = 0; i < ec; i++) { let d = S[i]; for (let j = 1; j <= L; j++) d ^= mul(C[j] || 0, S[i - j]); if (!d) { m++; continue; } const T = C.slice(), f = mul(d, inv(bb)); for (let j = 0; j < B.length; j++) C[j + m] = (C[j + m] || 0) ^ mul(f, B[j]); for (let j = 0; j < C.length; j++) C[j] = C[j] || 0; if (2 * L <= i) { L = i + 1 - L; B = T; bb = d; m = 1; } else m++; }
    if (L * 2 > ec) return false; const at = (P, x) => { let y = 0; for (let i = P.length - 1; i >= 0; i--) y = mul(y, x) ^ P[i]; return y; };
    const O = []; for (let i = 0; i < ec; i++) { let s = 0; for (let j = 0; j <= i && j < C.length; j++) s ^= mul(C[j], S[i - j]); O.push(s); } const dC = C.map((x, i) => i & 1 ? x : 0).slice(1); let found = 0;
    for (let p = 0; p < n; p++) { const X = EXP[p], xi = inv(X); if (at(C, xi)) continue; const den = at(dC, xi); if (!den) return false; b[n - 1 - p] ^= mul(X, mul(at(O, xi), inv(den))); found++; }
    return found === L;
  }

  /* dark/light picture, compared with the neighbourhood so shadows and glare matter less */
  function binar(g, w, h) {
    const I = new Uint32Array((w + 1) * (h + 1)), out = new Uint8Array(w * h), R = Math.max(12, Math.round(Math.max(w, h) / 14));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    for (let y = 0; y < h; y++) { const a = Math.max(0, y - R), b = Math.min(h, y + R + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - R), d = Math.min(w, x + R + 1), s = I[b * (w + 1) + d] - I[a * (w + 1) + d] - I[b * (w + 1) + c] + I[a * (w + 1) + c]; out[y * w + x] = g[y * w + x] * (b - a) * (d - c) < s * .9 ? 1 : 0; } }
    return out;
  }
  const ratio = r => { const t = r[0] + r[1] + r[2] + r[3] + r[4], u = t / 7; if (t < 14) return 0; return Math.abs(r[0] - u) < u * .7 && Math.abs(r[1] - u) < u * .7 && Math.abs(r[2] - 3 * u) < u * 1.6 && Math.abs(r[3] - u) < u * .7 && Math.abs(r[4] - u) < u * .7 ? t : 0; };
  /* measures dark-light-dark-light-dark through a point; returns [length, centre] */
  function cross(B, w, h, x, y, dx, dy, max) {
    const px = i => { const a = x + dx * i, b = y + dy * i; return a < 0 || b < 0 || a >= w || b >= h ? -1 : B[b * w + a]; }, r = [0, 0, 0, 0, 0]; if (px(0) !== 1) return null; let i = 0, j = 1;
    while (px(i) === 1) { r[2]++; i--; } while (px(i) === 0 && r[1] <= max) { r[1]++; i--; } while (px(i) === 1 && r[0] <= max) { r[0]++; i--; }
    while (px(j) === 1) { r[2]++; j++; } while (px(j) === 0 && r[3] <= max) { r[3]++; j++; } while (px(j) === 1 && r[4] <= max) { r[4]++; j++; }
    const t = ratio(r); return t ? [t, j - r[4] - r[3] - r[2] / 2 - .5] : null;
  }
  function finders(B, w, h) {
    const F = [];
    for (let y = 0; y < h; y += 2) {
      const r = [0, 0, 0, 0, 0]; let last = 0, run = 0;
      for (let x = 0; x <= w; x++) {
        const v = x < w ? B[y * w + x] : 2; if (v === last) { run++; continue; } r.shift(); r.push(run);
        if (last === 1) { const t = ratio(r); if (t) { let cx = Math.round(x - r[4] - r[3] - r[2] / 2); const a = cross(B, w, h, cx, y, 0, 1, t); if (a) { const cy = Math.round(y + a[1]), b = cross(B, w, h, cx, cy, 1, 0, t); if (b && a[0] < b[0] * 2 && b[0] < a[0] * 2) { cx += b[1]; const s = (a[0] + b[0]) / 2, f = F.find(q => Math.hypot(q.x - cx, q.y - (y + a[1])) < q.s * .35); if (f) { f.x = (f.x * f.n + cx) / (f.n + 1); f.y = (f.y * f.n + y + a[1]) / (f.n + 1); f.s = (f.s * f.n + s) / (f.n + 1); f.n++; } else F.push({ x: cx, y: y + a[1], s, n: 1 }); } } } }
        last = v; run = 1;
      }
    }
    return F.sort((a, b) => b.n - a.n).slice(0, 9);
  }
  /* cell size: from the middle of one corner square towards another it is 3.5 cells to the outer edge */
  function cell(B, w, h, p, q) { const d = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d; let ch = 0, last = 1; for (let i = 0; i < d; i += .5) { const x = Math.round(p.x + ux * i), y = Math.round(p.y + uy * i); if (x < 0 || y < 0 || x >= w || y >= h) return 0; const v = B[y * w + x]; if (v !== last) { last = v; if (++ch === 3) return i / 3.5; } } return 0; }
  /* maps the unit square to four points */
  function homo(a, b, c, d) { const dx1 = b.x - c.x, dx2 = d.x - c.x, sx = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, sy = a.y - b.y + c.y - d.y, q = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / q, k = (dx1 * sy - sx * dy1) / q; return (u, v) => { const z = g * u + k * v + 1; return [((b.x - a.x + g * b.x) * u + (d.x - a.x + k * d.x) * v + a.x) / z, ((b.y - a.y + g * b.y) * u + (d.y - a.y + k * d.y) * v + a.y) / z]; }; }
  function trial(B, w, h, tl, tr, bl, v) {
    const n = v * 4 + 17, s = n - 7, dot = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : B[y * w + x]; }, ux = (tr.x - tl.x) / s, uy = (tr.y - tl.y) / s, vx = (bl.x - tl.x) / s, vy = (bl.y - tl.y) / s, maps = [];
    const ax = tl.x + (ux + vx) * (s - 3), ay = tl.y + (uy + vy) * (s - 3); let best = 0, sx = 0, sy = 0, cnt = 0;
    for (let i = -6; i <= 6; i += .34) for (let j = -6; j <= 6; j += .34) { const x = ax + ux * i + vx * j, y = ay + uy * i + vy * j; let ok = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (dot(x + ux * a + vx * b, y + uy * a + vy * b) === (Math.max(Math.abs(a), Math.abs(b)) !== 1 ? 1 : 0)) ok++; if (ok > best) { best = ok; sx = sy = cnt = 0; } if (ok === best) { sx += x; sy += y; cnt++; } }
    const far = { x: tr.x + bl.x - tl.x, y: tr.y + bl.y - tl.y };
    if (best >= 21) { // the alignment mark sits 3 cells inside the missing fourth corner: solve for that corner
      const A = { x: sx / cnt, y: sy / cnt }, t = (s - 3) / s; let P = far; for (let k = 0; k < 12; k++) { const e = homo(tl, tr, P, bl)(t, t); P = { x: P.x + (A.x - e[0]), y: P.y + (A.y - e[1]) }; } maps.push(homo(tl, tr, P, bl));
    }
    maps.push(homo(tl, tr, { x: far.x + 1e-6, y: far.y }, bl));
    for (const M of maps) {
      const at = (r, c) => { const p = M((c - 3) / s, (r - 3) / s); return dot(p[0], p[1]); }; let ok = 0; for (let i = 8; i < n - 8; i++) ok += (at(6, i) === (i + 1) % 2) + (at(i, 6) === (i + 1) % 2); if (ok < (n - 16) * 2 * .72) continue;
      const [dc, ec, nb] = VER[v], all = new Array(dc + ec * nb).fill(0); walk(v, (r, c, k) => { if (k < all.length * 8 && (at(r, c) ^ ((r + c) % 2 === 0 ? 1 : 0))) all[k >> 3] |= 128 >> (k & 7); });
      const per = dc / nb, bl2 = Array.from({ length: nb }, () => []); all.forEach((x, i) => bl2[i % nb].push(x)); if (!bl2.every(q => repair(q, ec))) continue;
      const cw = [].concat(...bl2.map(q => q.slice(0, per))), nib = i => i & 1 ? cw[i >> 1] & 15 : cw[i >> 1] >> 4; if (nib(0) !== 4) continue; const len = nib(1) << 4 | nib(2), o = new Uint8Array(len); if (len > dc - 2) continue; for (let i = 0; i < len; i++) o[i] = nib(3 + i * 2) << 4 | nib(4 + i * 2);
      return new TextDecoder().decode(o);
    }
    return null;
  }
  /* gray: one byte per pixel */
  function read(g, w, h) {
    const B = binar(g, w, h), F = finders(B, w, h), T = [];
    for (let i = 0; i < F.length; i++) for (let j = 0; j < F.length; j++) for (let k = j + 1; k < F.length; k++) {
      if (i === j || i === k) continue; let a = F[i], b = F[j], c = F[k]; const x1 = b.x - a.x, y1 = b.y - a.y, x2 = c.x - a.x, y2 = c.y - a.y, l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2), cos = Math.abs(x1 * x2 + y1 * y2) / (l1 * l2), rt = Math.max(l1 / l2, l2 / l1), sz = Math.max(a.s, b.s, c.s) / Math.min(a.s, b.s, c.s);
      if (cos > .4 || rt > 1.7 || sz > 1.8) continue; if (x1 * y2 - y1 * x2 < 0) [b, c] = [c, b]; T.push({ a, b, c, q: cos + (rt - 1) + (sz - 1) });
    }
    T.sort((p, q) => p.q - q.q);
    for (const t of T.slice(0, 6)) {
      const e = [cell(B, w, h, t.a, t.b), cell(B, w, h, t.b, t.a), cell(B, w, h, t.a, t.c), cell(B, w, h, t.c, t.a)].filter(Boolean); if (!e.length) continue; const m = e.reduce((p, q) => p + q, 0) / e.length, d = (Math.hypot(t.b.x - t.a.x, t.b.y - t.a.y) + Math.hypot(t.c.x - t.a.x, t.c.y - t.a.y)) / 2, v0 = Math.round((d / m + 7 - 17) / 4);
      for (const v of [v0, v0 - 1, v0 + 1]) if (VER[v]) { const s = trial(B, w, h, t.a, t.b, t.c, v); if (s != null) return s; }
    }
    return null;
  }
  return { make, draw, read };
})();

/* ---------- camera ---------- */
const Scan = {
  st: null, run: 0, back: true,
  async open() { if (Scan.st && Scan.st.getVideoTracks()[0].readyState === 'live') return Scan.st; if (!navigator.mediaDevices) throw new Error('nocam'); return Scan.st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: Scan.back ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }); },
  stop() { Scan.run++; if (Scan.st) { Scan.st.getTracks().forEach(t => t.stop()); Scan.st = null; } },
  flip() { Scan.back = !Scan.back; Scan.stop(); },
  /* calls found(text) for every code seen, until it returns true */
  async start(video, found) {
    const me = ++Scan.run; const st = await Scan.open(); if (me !== Scan.run) return; video.srcObject = st; video.muted = true; await video.play().catch(() => { });
    let bd = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) bd = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { }
    const k = document.createElement('canvas'), c = k.getContext('2d', { willReadFrequently: true });
    while (me === Scan.run && video.isConnected) {
      if (video.videoWidth) {
        const z = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight)), w = k.width = Math.round(video.videoWidth * z), h = k.height = Math.round(video.videoHeight * z); c.drawImage(video, 0, 0, w, h); let s = null;
        const d = c.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28 >> 8; s = QR.read(g, w, h);
        if (!s && bd) try { const r = await Promise.race([bd.detect(k), new Promise(q => setTimeout(q, 600, []))]); if (r[0]) s = r[0].rawValue; } catch (e) { bd = null; }
        if (me !== Scan.run) return; if (s && await found(s)) return;
      }
      await new Promise(r => setTimeout(r, 90));
    }
  }
};
