'use strict';
/* ---------- connection between the two devices ----------
   The game data goes straight from one device to the other (WebRTC data channel).
   The public PeerJS broker is used only for the first "hello" - it sees a random
   code and the technical connection details, never anything from the games.        */
const Net = (() => {
  const BROKER = 'wss://0.peerjs.com/peerjs', PRE = 'zh1-';
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  const rid = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => (b % 36).toString(36)).join(''); };
  const tok = rid(12);
  const N = { on: { up() { }, down() { }, msg() { }, status() { } }, up: false, key: null, side: null };
  let ws = null, pc = null, dc = null, bc = null, plan = null, beat = 0, retry = 0, lastIn = 0, gen = 0, att = 0, pend = [];

  const load = () => { try { return JSON.parse(localStorage.zh_pair || 'null'); } catch (e) { return null; } };
  const save = () => { try { localStorage.zh_pair = JSON.stringify({ key: N.key, side: N.side }); } catch (e) { } };
  N.saved = load;
  N.forget = () => { try { localStorage.removeItem('zh_pair'); } catch (e) { } };

  function sig(type, dst, payload) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); }
  function closeWs() { if (ws) { const w = ws; ws = null; w.onclose = w.onmessage = w.onerror = w.onopen = null; try { w.close(); } catch (e) { } } }
  function closePc() { if (dc) { dc.onclose = dc.onmessage = dc.onopen = null; try { dc.close(); } catch (e) { } dc = null; } if (pc) { pc.onicecandidate = pc.ondatachannel = pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { } pc = null; } pend = []; }

  /* plan = {me, peer|null, offer:bool, code:bool}
     The payloads below follow the standard PeerJS message format: the broker hangs up on anything else. */
  function run(p) {
    stopAll(); plan = p; const g = ++gen;
    N.on.status('signal');
    const go = () => {
      if (g !== gen || N.up) return;
      closeWs(); ws = new WebSocket(`${BROKER}?key=peerjs&id=${p.me}&token=${tok}&version=1.5.4`);
      let was = false; ws.onopen = () => { was = true; };
      ws.onmessage = e => { if (g !== gen) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } onSig(m, g); };
      ws.onclose = ws.onerror = () => { if (g !== gen || N.up) return; closeWs(); N.on.status(was ? 'cut' : 'nonet'); setTimeout(go, 2500); };
    };
    go();
    beat = setInterval(() => sig('HEARTBEAT'), 5000);
    retry = setInterval(() => { if (!N.up && p.offer && ws && ws.readyState === 1) offer(); }, 6500);
  }
  function onSig(m, g) {
    if (m.type === 'OPEN') { N.on.status('ready'); if (plan.offer) offer(); }
    else if (m.type === 'ID-TAKEN') { if (plan.code) { closeWs(); gen++; N.on.status('taken'); } }
    else if (m.type === 'EXPIRE') N.on.status('nopeer');
    else if (m.type === 'OFFER' && !plan.offer && !N.up) answer(m, g);
    else if (m.type === 'ANSWER' && pc && plan.offer && m.payload.connectionId === att) { pc.setRemoteDescription(m.payload.sdp).then(flush).catch(() => { }); }
    else if (m.type === 'CANDIDATE' && m.payload.connectionId === att) { const c = m.payload.candidate; if (pc && pc.remoteDescription) pc.addIceCandidate(c).catch(() => { }); else pend.push(c); }
  }
  function flush() { const q = pend; pend = []; q.forEach(c => pc && pc.addIceCandidate(c).catch(() => { })); }
  function newPc(dst) {
    closePc(); pc = new RTCPeerConnection(ICE); const n = att, me = pc;
    pc.onicecandidate = e => { if (e.candidate) sig('CANDIDATE', dst, { candidate: e.candidate.toJSON(), type: 'data', connectionId: n }); };
    pc.onconnectionstatechange = () => { if (me !== pc) return; if (pc.connectionState === 'failed') { if (N.up) drop(); else N.on.status('failed'); } };
  }
  async function offer() {
    att = 'dc_' + rid(11); newPc(plan.peer); wire(pc.createDataChannel('game', { ordered: true }));
    const o = await pc.createOffer(); await pc.setLocalDescription(o); sig('OFFER', plan.peer, { sdp: { type: o.type, sdp: o.sdp }, type: 'data', connectionId: att, label: att, reliable: true, serialization: 'json' });
  }
  async function answer(m) {
    att = m.payload.connectionId; newPc(m.src); pc.ondatachannel = e => wire(e.channel);
    try { await pc.setRemoteDescription(m.payload.sdp); flush(); const a = await pc.createAnswer(); await pc.setLocalDescription(a); sig('ANSWER', m.src, { sdp: { type: a.type, sdp: a.sdp }, type: 'data', connectionId: att }); } catch (e) { }
  }
  function wire(ch) {
    dc = ch; const me = ch;
    ch.onopen = () => { if (me === dc) opened(); };
    ch.onmessage = e => { if (me === dc) recv(e.data); };
    ch.onclose = () => { if (me === dc) drop(); };
  }
  function opened() {
    N.up = true; lastIn = performance.now(); clearInterval(retry);
    if (plan && plan.code && !plan.offer) { N.key = rid(16); N.side = 'a'; save(); raw({ t: '_key', key: N.key }); }
    setTimeout(() => { if (N.up) { clearInterval(beat); closeWs(); } }, 1500);
    N.on.up();
  }
  function recv(d) {
    lastIn = performance.now(); let m; try { m = JSON.parse(d); } catch (e) { return; }
    if (m.t === '_p') return;
    if (m.t === '_key') { N.key = String(m.key).replace(/[^a-z0-9]/g, '').slice(0, 32); N.side = 'b'; save(); return; }
    N.on.msg(m);
  }
  function raw(m) { const s = JSON.stringify(m); if (bc) bc.postMessage(s); else if (dc && dc.readyState === 'open') { try { dc.send(s); } catch (e) { } } }
  function drop() { if (!N.up) return; N.up = false; closePc(); N.on.down(); if (N.key && !bc) setTimeout(() => { if (!N.up) N.again(); }, 300); }
  function stopAll() { gen++; clearInterval(beat); clearInterval(retry); closeWs(); closePc(); N.up = false; }
  setInterval(() => { if (!N.up) return; raw({ t: '_p' }); if (performance.now() - lastIn > 7000) { if (bc) { N.up = false; N.on.down(); } else drop(); } }, 1500);

  N.send = raw;
  N.create = code => run({ me: PRE + 'c' + code, offer: false, code: true });
  N.join = code => run({ me: PRE + 'j' + rid(12), peer: PRE + 'c' + code, offer: true, code: true });
  N.again = () => { const s = load(); if (!s) return false; N.key = s.key; N.side = s.side; const o = s.side === 'b'; run({ me: PRE + s.key + '-' + s.side, peer: PRE + s.key + '-' + (o ? 'a' : 'b'), offer: o, code: false }); return true; };
  N.stop = stopAll;
  /* same-computer mode, used by demo.html: two frames of one browser */
  N.local = room => {
    bc = new BroadcastChannel('zh-' + room); const me = rid(8); let peer = null;
    bc.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === '_h') { if (peer !== m.id) { peer = m.id; bc.postMessage(JSON.stringify({ t: '_h', id: me })); N.up = true; lastIn = performance.now(); N.on.up(); } return; }
      if (peer) recv(e.data);
    };
    bc.postMessage(JSON.stringify({ t: '_h', id: me }));
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastIn = Math.max(lastIn, performance.now() - 3500); });
  return N;
})();

/* ---------- tiny QR code encoder (version 4, level L, up to 78 bytes) ---------- */
function qrMatrix(text) {
  const data = new TextEncoder().encode(text), n = 33; if (data.length > 78) return null;
  const bits = []; const put = (v, l) => { for (let i = l - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(4, 4); put(data.length, 8); data.forEach(b => put(b, 8)); put(0, Math.min(4, 640 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; cw.length < 80; p ^= 0xec ^ 0x11) cw.push(p);
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (y >>> i & 1) * x; } return z; };
  const gen = new Array(20).fill(0); gen[19] = 1; let root = 1;
  for (let i = 0; i < 20; i++) { for (let j = 0; j < 20; j++) { gen[j] = mul(gen[j], root); if (j + 1 < 20) gen[j] ^= gen[j + 1]; } root = mul(root, 2); }
  const ec = new Array(20).fill(0); cw.forEach(b => { const f = b ^ ec.shift(); ec.push(0); gen.forEach((g, i) => { ec[i] ^= mul(g, f); }); });
  const all = cw.concat(ec), m = Array.from({ length: n }, () => new Array(n).fill(null));
  const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = v ? 1 : 0; };
  const finder = (r, c) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); set(r + i, c + j, d !== 2 && d !== 4); } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  finder(3, 3); finder(3, n - 4); finder(n - 4, 3);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(26 + i, 26 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  let f = 8; for (let i = 0; i < 10; i++) f = f << 1 ^ (f >>> 9) * 0x537; f = (8 << 10 | f) ^ 0x5412; const fb = i => f >> i & 1;
  for (let i = 0; i <= 5; i++) set(i, 8, fb(i)); set(7, 8, fb(6)); set(8, 8, fb(7)); set(8, 7, fb(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, fb(i));
  for (let i = 0; i < 8; i++) set(8, n - 1 - i, fb(i)); for (let i = 8; i < 15; i++) set(n - 15 + i, 8, fb(i)); set(n - 8, 8, 1);
  let k = 0; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const c = right - j, up = (right + 1 & 2) === 0, r = up ? n - 1 - v : v; if (m[r][c] === null) { const b = k < 800 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0; k++; m[r][c] = b ^ ((r + c) % 2 === 0 ? 1 : 0); } } }
  return m;
}
