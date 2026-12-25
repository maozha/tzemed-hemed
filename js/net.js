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
  const N = { on: { up() { }, down() { }, msg() { }, status() { } }, up: false, soft: false, key: null, side: null };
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
    closePc(); pc = new RTCPeerConnection(plan.off ? { iceServers: [] } : ICE); const n = att, me = pc;
    pc.onicecandidate = e => { if (e.candidate) sig('CANDIDATE', dst, { candidate: e.candidate.toJSON(), type: 'data', connectionId: n }); };
    pc.onconnectionstatechange = () => { if (me !== pc) return; if (pc.connectionState === 'failed') { if (N.up || N.soft) drop(); else if (!plan.off) N.on.status('failed'); } };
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
    if (N.soft) { N.soft = false; N.up = true; raw({ t: '_r' }); N.on.up(); }
    if (m.t === '_r') { N.on.up(); return; }
    if (m.t === '_p') return;
    if (m.t === '_key') { N.key = String(m.key).replace(/[^a-z0-9]/g, '').slice(0, 32); N.side = 'b'; save(); return; }
    N.on.msg(m);
  }
  function raw(m) { const s = JSON.stringify(m); if (bc) bc.postMessage(s); else if (dc && dc.readyState === 'open') { try { dc.send(s); } catch (e) { } } }
  function drop() { if (!N.up && !N.soft) return; N.up = N.soft = false; closePc(); N.on.down(); if (N.key && !bc && !plan.off) setTimeout(() => { if (!N.up) N.again(); }, 300); }
  function stopAll() { gen++; clearInterval(beat); clearInterval(retry); closeWs(); closePc(); N.up = N.soft = false; }
  setInterval(() => { if (!N.up && !N.soft) return; raw({ t: '_p' }); if (N.up && performance.now() - lastIn > 7000) {
    if (plan && plan.off) { N.up = false; N.soft = true; N.on.down(); return; } // no internet to meet again through: keep the line open and wait
    if (bc) { N.up = false; N.on.down(); } else drop(); } }, 1500);

  N.send = raw;
  N.create = code => run({ me: PRE + 'c' + code, offer: false, code: true });
  N.join = code => run({ me: PRE + 'j' + rid(12), peer: PRE + 'c' + code, offer: true, code: true });
  N.again = () => { const s = load(); if (!s) return false; N.key = s.key; N.side = s.side; const o = s.side === 'b'; run({ me: PRE + s.key + '-' + s.side, peer: PRE + s.key + '-' + (o ? 'a' : 'b'), offer: o, code: false }); return true; };
  N.stop = stopAll;

  /* ----- pairing without internet: the two devices show each other a QR code -----
     A code holds the few parts of the connection description that differ between devices:
     kind (1 offer, 2 answer), tag of the offer, ICE name and password, certificate fingerprint, addresses. */
  const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const str = s => [s.length, ...Array.from(s, c => c.charCodeAt(0))], hex = s => s.match(/../g).map(x => parseInt(x, 16));
  let tag = [0, 0];
  function pack(kind) {
    const s = pc.localDescription.sdp, g = r => (s.match(r) || [])[1], fp = hex(g(/a=fingerprint:sha-256 (\S+)/i).replace(/:/g, '')), v4 = [], md = [];
    for (const m of s.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)) { const p = [m[2] >> 8, m[2] & 255]; if (/^\d+(\.\d+){3}$/.test(m[1])) { if (!m[1].startsWith('127.')) v4.push([4, ...m[1].split('.').map(Number), ...p]); } else if (/^[0-9a-f-]{36}\.local$/i.test(m[1])) md.push([1, ...hex(m[1].slice(0, 36).replace(/-/g, '')), ...p]); }
    const c = v4.slice(0, 5).concat(md.slice(0, 2)); if (!c.length) throw new Error('nowifi'); if (kind === 1) tag = fp.slice(0, 2);
    return 'ZH' + b64([kind, ...tag, ...str(g(/a=ice-ufrag:(\S+)/)), ...str(g(/a=ice-pwd:(\S+)/)), ...fp, ...[].concat(...c)]);
  }
  function unpack(t) {
    try {
      if (!/^ZH[\w-]+$/.test(t)) return null; const a = un64(t.slice(2)); let i = 3; const rs = () => { const n = a[i++], s = String.fromCharCode(...a.slice(i, i + n)); i += n; return s; }, h2 = q => Array.from(q, x => x.toString(16).padStart(2, '0'));
      const u = rs(), p = rs(), fp = h2(a.slice(i, i + 32)).join(':').toUpperCase(), c = []; i += 32; if (!/^[\w+/]{4,}$/.test(u) || !/^[\w+/]{22,}$/.test(p) || fp.length !== 95) return null;
      while (i < a.length) { let ip; if (a[i] === 4) { ip = Array.from(a.slice(i + 1, i + 5)).join('.'); i += 5; } else if (a[i] === 1) { ip = h2(a.slice(i + 1, i + 17)).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') + '.local'; i += 17; } else return null; c.push(`a=candidate:${c.length + 1} 1 udp ${2122260223 - c.length * 256} ${ip} ${a[i] << 8 | a[i + 1]} typ host generation 0`); i += 2; }
      return { kind: a[0], tag: [a[1], a[2]], sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...c, 'a=ice-ufrag:' + u, 'a=ice-pwd:' + p, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + (a[0] === 1 ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n') };
    } catch (e) { return null; }
  }
  const gathered = p => new Promise(r => { if (p.iceGatheringState === 'complete') return r(); p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') r(); }); setTimeout(r, 2500); });
  N.off = () => !!(plan && plan.off);
  N.offOffer = async () => { stopAll(); plan = { off: true, offer: true }; newPc(null); const me = pc; wire(pc.createDataChannel('game', { ordered: true })); await pc.setLocalDescription(await pc.createOffer()); await gathered(me); if (me !== pc) throw new Error('stopped'); return pack(1); };
  /* second device: takes the first code, gives back the code to show; null when it is some other code */
  N.offAnswer = async t => { const d = unpack(t); if (!d || d.kind !== 1) return null; stopAll(); plan = { off: true, offer: false }; tag = d.tag; newPc(null); const me = pc; pc.ondatachannel = e => wire(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(me); if (me !== pc) throw new Error('stopped'); return pack(2); };
  /* first device: takes the second code */
  N.offTake = async t => { const d = unpack(t); if (!d || d.kind !== 2 || !pc) return 'other'; if (d.tag.join() !== tag.join()) return 'old'; await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); return 'ok'; };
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
