'use strict';
/* ---------- screens, pairing and navigation ---------- */
const $ = s => document.querySelector(s), ui = $('#ui'), over = $('#over'), hud = $('#hud');
const store = { get(k, d) { try { return JSON.parse(localStorage[k]); } catch (e) { return d; } }, set(k, v) { try { localStorage[k] = JSON.stringify(v); } catch (e) { } } };
const qs = new URLSearchParams(location.search), LOCAL = qs.get('local'), SEAT = +(qs.get('seat') || 0);
const byId = id => GAMES.find(g => g.id === id);
const CODEP = ['sun', 'fish', 'house', 'star', 'car', 'apple', 'flower', 'balloon', 'duck'];
const SAYI = '<svg viewBox="0 0 40 40"><path d="M7 16v9h6l8 7V9l-8 7zM27 14c4 4 4 9 0 13M31 9c7 6 7 17 0 23"/></svg>';
const HOMEI = $('#bHome').innerHTML;
const h = (html, box) => { (box || ui).innerHTML = html; return box || ui; };
const PLANE = '<svg class="ic" viewBox="0 0 40 40"><path d="M36 5c-3-3-6-1-8 1l-6 6L6 8l-3 3 13 7-6 6-5-1-2 2 7 5 5 7 2-2-1-5 6-6 7 13 3-3-4-16 6-6c2-2 4-5 2-7z"/></svg>';
const starsHtml = n => [1, 2, 3].map(i => `<svg viewBox="0 0 40 40" class="${i <= n ? 'y' : ''}"><path d="M20 4l5 10.500 11.500 1.500-8.400 8 2 11.400L20 30l-10.100 5.400 2-11.400L3.500 16 15 14.500z"/></svg>`).join('');

const App = {
  id: LOCAL ? 'seat' + SEAT : Math.random().toString(36).slice(2, 12), av: LOCAL ? [0, 5][SEAT] : store.get('zh_av', 0), stars: store.get('zh_stars', {}), N: null, peer: null, paused: false, page: 'start', code: null, off: null,
  /* ----- navigation state: the host owns it, both show it ----- */
  me() { return App.N && App.N.roles[App.id] || 0; },
  req(m) { if (!App.peer) return; if (U.host) App.handle(App.id, m); else Net.send({ t: 'q', m }); },
  handle(from, m) {
    const N = App.N; if (!N) return; const swap = () => { for (const k in N.roles) N.roles[k] = 1 - N.roles[k]; };
    if (m.a === 'pick' && N.scr === 'menu' && byId(m.g)) { const s = App.stars[m.g] || []; let lv = [0, 1, 2].find(i => !s[i]); N.g = m.g; N.lv = lv == null ? 2 : lv; N.scr = 'intro'; N.rdy = {}; if (N.n++ % 2) swap(); }
    else if (m.a === 'lv' && N.scr === 'intro') { N.lv = clamp(m.v | 0, 0, 2); N.rdy = {}; }
    else if (m.a === 'swap' && N.scr === 'intro') { swap(); N.rdy = {}; }
    else if (m.a === 'rdy' && N.scr === 'intro') { N.rdy[from] = !N.rdy[from]; if (N.rdy[App.id] && N.rdy[App.peer.id]) return App.begin(); }
    else if (m.a === 'menu') { N.scr = 'menu'; Run.stop(); }
    else if (m.a === 'again' && N.scr === 'end') return App.begin();
    else if (m.a === 'next' && N.scr === 'end') { N.lv = Math.min(2, N.lv + 1); swap(); N.rdy = {}; N.scr = 'intro'; Run.stop(); }
    App.push();
  },
  begin() { const N = App.N; N.scr = 'play'; N.sid = (N.sid || 0) + 1; N.res = null; const g = byId(N.g); U.role = App.me(); Run.start(g, N.lv, g.init(N.lv)); App.push(); },
  push() { Net.send({ t: 'n', N: App.N }); if (Run.on && Run.S) Net.send(Run.snapshot(true)); App.show(); },
  finished(o) { const N = App.N; N.scr = 'end'; N.res = o; App.push(); },
  award() { const N = App.N; if (!N.res || !N.res.win) return; const s = App.stars[N.g] || (App.stars[N.g] = [0, 0, 0]); s[N.lv] = Math.max(s[N.lv] || 0, N.res.stars); if (!LOCAL) store.set('zh_stars', App.stars); },
  /* ----- connection events ----- */
  hello() { Net.send({ t: 'hi', id: App.id, av: App.av, stars: App.stars, w: App.N ? (U.host ? 3 : 2) : 0, h: document.hidden }); },
  onMsg(m) {
    if (m.t === 'hi') {
      const mine = App.N ? (U.host ? 3 : 2) : 0, first = !App.peer || App.paused || App.peer.id !== m.id; App.peer = { id: String(m.id).slice(0, 20), av: clamp(m.av | 0, 0, 7) };
      for (const k in m.stars || {}) if (byId(k)) App.stars[k] = [0, 1, 2].map(i => Math.max(clamp(+(m.stars[k][i] || 0), 0, 3), (App.stars[k] || [])[i] || 0)); if (!LOCAL) store.set('zh_stars', App.stars);
      U.host = mine !== m.w ? mine > m.w : App.id < App.peer.id; App.paused = false; App.away = !!m.h; App.page = 'game';
      if (U.host) { if (!App.N) App.N = { scr: 'menu', roles: {}, rdy: {}, n: 0, g: null, lv: 0 }; const r = App.N.roles, was = r[App.id] == null ? 0 : r[App.id]; App.N.roles = { [App.id]: was, [App.peer.id]: 1 - was }; if (LOCAL && qs.get('g') && App.N.scr === 'menu') { App.N.g = qs.get('g'); App.N.lv = +(qs.get('lv') || 0); App.begin(); return; } App.push(); if (first) Snd.play('star'); }
      App.show(); return;
    }
    if (m.t === 'q' && U.host) App.handle(App.peer.id, m.m); else if (m.t === 'a') Run.remote(m.m); else if (m.t === 's') Run.recv(m);
    else if (m.t === 'n' && !U.host) { const old = App.N; App.N = m.N; U.role = App.me(); if (m.N.scr === 'play' && (!Run.on || !old || old.sid !== m.N.sid)) Run.start(byId(m.N.g), m.N.lv, null); if (m.N.scr === 'menu' || m.N.scr === 'intro') Run.stop(); App.show(); }
    else if (m.t === 'v') { App.away = m.h; App.overlay(); }
  },
  /* ----- drawing the screens ----- */
  show() {
    const N = App.N; hud.hidden = true; h('', over); App.confirm = App.ov = false; if (!/^off/.test(App.page)) Scan.stop();
    if (App.page !== 'game') return App.pages[App.page](); if (!N) return App.pages.wait();
    U.role = App.me(); U.avs = [App.me() === 0 ? App.av : App.peer.av, App.me() === 1 ? App.av : App.peer.av];
    if (N.scr === 'menu') App.menu(); else if (N.scr === 'intro') App.intro(); else { h(''); hud.hidden = N.scr !== 'play'; if (N.scr === 'end') App.end(); }
    Snd.musicOn(U.host && !(N.scr === 'play' && byId(N.g).quiet)); App.overlay();
  },
  overlay() {
    if (App.page !== 'game') return; const need = App.paused || App.away; if (!need) { if (App.ov) { App.ov = false; h('', over); if (App.N && App.N.scr === 'end') App.end(); } return; }
    App.ov = true; h(`<div class="veil"><div class="box"><canvas id="slp" width="400" height="240" style="width:min(50vw,42vh)"></canvas><h2>${App.paused ? 'מחפשים את החבר' : 'החבר יצא לרגע'}<span class="dots"></span></h2><p>${App.paused ? 'בדקו שהמשחק פתוח בשני המכשירים.' : 'המשחק ממשיך כשהוא חוזר.'}</p><div class="row" style="margin-top:2vh">${App.paused && Net.off() ? '<button class="big" id="rs" style="--c:var(--go)">סורקים שוב</button>' : ''}<button id="q">יציאה</button></div></div></div>`, over); if ($('#rs')) $('#rs').onclick = () => { App.page = 'off'; App.show(); };
    const c = $('#slp').getContext('2d'); c.lineJoin = c.lineCap = 'round'; creature(c, 200, 226, 180, App.peer ? App.peer.av : 1, { mood: 'sleep', t: 1 }); $('#q').onclick = () => { Net.stop(); App.N = null; App.peer = null; App.paused = App.away = App.ov = false; Run.stop(); App.page = 'link'; App.show(); };
  },
  pages: {
    start() { h(`<div class="scr"><h1 class="logo"><i>צמד</i> חמד</h1><p class="sub">20 משחקים לשניים, על שני מכשירים</p><button class="big" id="go" style="--c:var(--go)">יאללה, משחקים!</button></div>`); $('#go').onclick = () => { Snd.init(); Snd.play('go'); full_(); App.page = 'avatar'; App.show(); }; },
    avatar() { h(`<div class="scr"><div class="box"><h2>במי תשחקו?</h2><div class="avs">${AV.map((a, i) => `<button data-i="${i}" style="--c:${shade(a.b === '#ffffff' ? '#c9c2dd' : a.b, .55)}"><canvas width="200" height="200"></canvas>${a.n}</button>`).join('')}</div></div></div>`); ui.querySelectorAll('.avs button').forEach(b => { const i = +b.dataset.i, c = b.firstChild.getContext('2d'); c.lineJoin = c.lineCap = 'round'; creature(c, 100, 188, 150, i, { t: 1 }); b.onclick = () => { App.av = i; store.set('zh_av', i); Snd.play('good'); const j = (location.hash.match(/^#j=([0-8]{4})$/) || [])[1]; if (j) { history.replaceState(null, '', location.pathname); App.joining(j); } else { App.page = 'link'; App.show(); } }; }); },
    link() {
      Net.stop(); const s = Net.saved(); h(`<div class="scr"><div class="box"><h2>מחברים את שני המכשירים</h2>${s ? '<div class="row" style="margin-top:2.4vh"><button class="big" id="ag" style="--c:var(--go)">ממשיכים עם החבר שלי</button></div><p style="margin:1.8vh 0 1vh">או מתחברים מחדש:</p>' : '<p style="margin:1.4vh 0 2vh">במכשיר אחד בוחרים "ראשון", ובמכשיר השני בוחרים "שני".</p>'}<div class="row"><button class="big" id="a" style="--c:var(--a)">מכשיר ראשון</button><button class="big" id="b" style="--c:var(--b)">מכשיר שני</button></div><div class="row" style="margin-top:2.6vh"><button id="of" style="--c:#d9ccff">${PLANE} בלי אינטרנט</button></div></div></div>`); $('#of').onclick = () => { App.page = 'off'; App.show(); };
      if (s) $('#ag').onclick = () => { App.page = 'wait'; App.show(); Net.again(); }; $('#a').onclick = () => { App.page = 'create'; App.show(); }; $('#b').onclick = () => { App.page = 'join'; App.show(); };
    },
    wait() { h(`<div class="scr"><div class="box"><h2>מחפשים את החבר<span class="dots"></span></h2><p>במכשיר השני בחרו גם "ממשיכים עם החבר שלי".</p><p class="msg" id="ms"></p><div class="row" style="margin-top:1.6vh"><button id="bk">חזרה</button></div></div></div>`); App.back(); },
    create() {
      App.code = Array.from({ length: 4 }, () => ri(0, 8)).join(''); h(`<div class="scr"><div class="box"><h2>במכשיר השני מקישים על אותן תמונות:</h2><div class="join"><div><div class="pics">${[0, 1, 2, 3].map(() => '<span><canvas width="160" height="160"></canvas></span>').join('')}</div><p class="msg" id="ms">מחכים לחבר<span class="dots"></span></p><button id="bk">חזרה</button></div><canvas class="qr" id="qr"></canvas></div></div></div>`);
      ui.querySelectorAll('.pics canvas').forEach((k, i) => pic(k, CODEP[+App.code[i]])); QR.draw($('#qr'), location.origin + location.pathname.replace(/index\.html$/, '') + '#j=' + App.code); App.back(); Net.create(App.code);
    },
    join() {
      let code = ''; h(`<div class="scr"><div class="box"><h2>מה מופיע במכשיר הראשון?</h2><div class="pics">${[0, 1, 2, 3].map(i => `<span class="no${i ? '' : ' nx'}"><canvas width="160" height="160"></canvas></span>`).join('')}</div><div class="keys">${CODEP.map((k, i) => `<button data-i="${i}" aria-label="${iname(k)}"><canvas width="140" height="140"></canvas></button>`).join('')}</div><div class="row" style="margin-top:1.8vh"><button id="bk">חזרה</button><button id="dl" style="--c:#ffd3d3">מחיקה</button></div></div></div>`);
      const pcs = ui.querySelectorAll('.pics span'), draw = () => pcs.forEach((p, i) => { const k = p.firstChild; k.getContext('2d').clearRect(0, 0, 160, 160); p.className = i < code.length ? '' : i === code.length ? 'no nx' : 'no'; if (i < code.length) pic(k, CODEP[+code[i]]); });
      ui.querySelectorAll('.keys button').forEach(b => { pic(b.firstChild, CODEP[+b.dataset.i]); b.onclick = () => { if (code.length > 3) return; Snd.play('pop'); code += b.dataset.i; draw(); if (code.length === 4) setTimeout(() => App.joining(code), 350); }; }); $('#dl').onclick = () => { code = code.slice(0, -1); draw(); }; App.back();
    },
    /* ----- pairing without internet ----- */
    off() {
      Net.stop(); Scan.stop(); h(`<div class="scr"><div class="box"><h2>${PLANE} מתחברים בלי אינטרנט</h2><p style="margin:1.6vh auto 0;max-width:30em">מחברים את שני המכשירים לאותו Wi-Fi, או לנקודה החמה של טלפון. אחר כך כל מכשיר סורק את הקוד של השני.</p><p class="msg" id="ms" style="margin:1vh 0 1.6vh">כשיופיע אישור למצלמה, בוחרים "אישור".</p><div class="row"><button class="big" id="a" style="--c:var(--a)">מכשיר ראשון</button><button class="big" id="b" style="--c:var(--b)">מכשיר שני</button></div><div class="row" style="margin-top:2.4vh"><button id="bk">חזרה</button></div></div></div>`);
      App.back(); $('#a').onclick = App.offFirst; $('#b').onclick = () => { Snd.play('pop'); App.side = 'b'; App.page = 'offscan'; App.show(); };
    },
    offcode() {
      const q = App.qr, a = App.side === 'a'; if (!q) { h(`<div class="scr"><div class="box"><h2>מכינים קוד<span class="dots"></span></h2><p class="msg" id="ms"></p><div class="row" style="margin-top:1.6vh"><button id="bk">חזרה</button></div></div></div>`); App.back('off'); return; }
      h(`<div class="scr"><div class="box off"><canvas class="qr" id="qr"></canvas><div><p class="step">שלב ${a ? 1 : 2} מתוך 2</p><h2>${a ? 'המכשיר השני סורק את הקוד הזה' : 'עכשיו המכשיר הראשון סורק את הקוד הזה'}</h2>${a ? '<p>אחרי שהמכשיר השני סרק, לוחצים כאן:</p><button class="big" id="nx" style="--c:var(--go)">סרקנו!</button>' : '<p class="msg" id="ms">מחכים לחבר<span class="dots"></span></p>'}<button id="bk">חזרה</button></div></div></div>`);
      QR.draw($('#qr'), q); App.back('off'); if (a) $('#nx').onclick = () => { Snd.play('pop'); App.page = 'offscan'; App.show(); };
    },
    offscan() {
      const a = App.side === 'a'; h(`<div class="scr"><div class="box off"><div class="cam"><video id="vd" playsinline muted></video><i></i></div><div><p class="step">שלב ${a ? 2 : 1} מתוך 2</p><h2>${a ? 'סורקים את הקוד של המכשיר השני' : 'סורקים את הקוד של המכשיר הראשון'}</h2><p class="msg" id="ms">מכוונים את המצלמה אל הקוד</p><div class="row"><button id="bk">חזרה</button><button id="fl">מצלמה אחרת</button></div></div></div></div>`);
      $('#bk').onclick = () => { App.page = a ? 'offcode' : 'off'; App.show(); }; $('#fl').onclick = () => { Scan.flip(); App.show(); };
      Scan.start($('#vd'), async t => {
        const say = s => { const m = $('#ms'); if (m) m.textContent = s; }; let r = null;
        try { if (a) r = await Net.offTake(t); else r = await Net.offAnswer(t); } catch (e) { say(e.message === 'nowifi' ? 'המכשיר לא מחובר ל־Wi-Fi או לנקודה חמה.' : 'משהו השתבש. מנסים שוב.'); return false; }
        if (App.page !== 'offscan') return true;
        if (a && r === 'old') { say('זה קוד ישן. במכשיר השני חוזרים וסורקים שוב.'); return false; } if (!r || r === 'other') { say(a ? 'זה קוד אחר. סורקים את הקוד שבמכשיר השני.' : 'זה קוד אחר. סורקים את הקוד שבמכשיר הראשון.'); return false; }
        Snd.play('good'); if (a) App.page = 'offwait'; else { App.qr = r; App.page = 'offcode'; } App.show(); return true;
      }).catch(App.camErr);
    },
    offwait() {
      h(`<div class="scr"><div class="box"><h2>מתחברים<span class="dots"></span></h2><p class="msg" id="ms"></p><div class="row" style="margin-top:1.6vh"><button id="bk">מתחילים מחדש</button></div></div></div>`); App.back('off');
      setTimeout(() => { const m = $('#ms'); if (App.page === 'offwait' && m) m.textContent = 'לא מצליחים להתחבר. בודקים ששני המכשירים באותה רשת, ומתחילים מחדש בשניהם.'; }, 15000);
    },
    joining() { h(`<div class="scr"><div class="box"><h2>מתחברים<span class="dots"></span></h2><div class="pics">${[0, 1, 2, 3].map(() => '<span><canvas width="160" height="160"></canvas></span>').join('')}</div><p class="msg" id="ms"></p><div class="row" style="margin-top:1vh"><button id="bk">חזרה</button></div></div></div>`); ui.querySelectorAll('.pics canvas').forEach((k, i) => pic(k, CODEP[+App.code[i]])); App.back(); }
  },
  joining(code) { App.code = code; App.page = 'joining'; App.show(); Net.join(code); },
  back(p) { $('#bk').onclick = () => { App.page = p || 'link'; App.show(); }; },
  camErr(e) { const m = $('#ms'); if (m) m.textContent = e && e.name === 'NotAllowedError' ? 'צריך לאשר את המצלמה. לוחצים על הסמל שליד הכתובת בכרום ומאשרים.' : 'לא הצלחנו לפתוח את המצלמה.'; },
  /* the camera is opened before the code is made: once it is allowed, Chrome also shares the device's address in the local network */
  async offFirst() {
    Snd.play('pop'); App.side = 'a'; App.qr = null; App.page = 'offcode'; App.show();
    try { await Scan.open(); } catch (e) { return App.camErr(e); } if (App.page !== 'offcode') return Scan.stop();
    try { const q = await Net.offOffer(); if (App.page === 'offcode') { App.qr = q; App.show(); } } catch (e) { const m = $('#ms'); if (m && App.page === 'offcode') m.textContent = e.message === 'nowifi' ? 'המכשיר לא מחובר ל־Wi-Fi או לנקודה חמה.' : 'משהו השתבש. חוזרים ומנסים שוב.'; }
  },
  status(s) {
    if (s === 'taken') { if (App.page === 'create') App.show(); return; } const m = $('#ms'); if (!m) return; const t = { nonet: 'אין אינטרנט. אפשר לחזור ולבחור "בלי אינטרנט".', cut: 'הקישור נותק. מנסים שוב.', nopeer: App.page === 'joining' ? 'לא מצאנו את המכשיר הראשון. בדקו שהתמונות נכונות.' : '', failed: 'המכשירים לא הצליחו להתחבר. ודאו ששניהם באותו Wi-Fi.' }[s]; if (t) m.textContent = t; else if (s === 'ready' && App.page !== 'create') m.textContent = '';
  },
  menu() {
    const tot = Object.values(App.stars).reduce((a, s) => a + s.reduce((x, y) => x + y, 0), 0), keep = App.scroll || 0; h(`<div class="menu"><header><h1><i>צמד</i> חמד</h1><div class="sp"></div><div class="pill"><canvas width="110" height="110"></canvas><canvas width="110" height="110"></canvas></div><div class="pill"><span class="st" style="height:1.2em"><svg viewBox="0 0 40 40" class="y"><path d="M20 4l5 10.500 11.500 1.500-8.400 8 2 11.400L20 30l-10.100 5.400 2-11.400L3.500 16 15 14.500z"/></svg></span>${tot}</div><button class="rnd" id="mu" aria-label="מוזיקה"></button></header><div class="grid">${GAMES.map(g => { const s = App.stars[g.id] || [0, 0, 0]; return `<button class="card" data-g="${g.id}" style="--c:${g.c}"><canvas width="480" height="300"></canvas><b>${g.n}</b><span class="st">${starsHtml(s.filter(Boolean).length)}</span></button>`; }).join('')}</div></div>`);
    ui.querySelectorAll('.pill canvas').forEach((k, i) => { const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; creature(c, 55, 104, 86, i ? App.peer.av : App.av, { t: 1, noShadow: 1 }); });
    const mu = $('#mu'), mi = () => { mu.innerHTML = `<svg viewBox="0 0 40 40"><path d="M15 30V9l17-3v20M15 30a5 4 0 1 1-10 0 5 4 0 0 1 10 0zM32 26a5 4 0 1 1-10 0 5 4 0 0 1 10 0z"/>${Snd.music ? '' : '<path d="M5 5l30 30" stroke="#ff4b5c"/>'}</svg>`; }; mi(); mu.onclick = () => { Snd.music = !Snd.music; Snd.init(); Snd.musicOn(U.host); mi(); };
    const gr = ui.querySelector('.grid'); gr.scrollTop = keep; gr.onscroll = () => { App.scroll = gr.scrollTop; }; gr.querySelectorAll('.card').forEach(b => { const c = b.firstChild.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.scale(1.5, 1.5); byId(b.dataset.g).thumb(c); b.onclick = () => { Snd.init(); Snd.play('good'); App.req({ a: 'pick', g: b.dataset.g }); }; });
  },
  intro() {
    const N = App.N, g = byId(N.g), me = App.me(), s = App.stars[g.id] || [0, 0, 0], rdy = N.rdy[App.id], pr = N.rdy[App.peer.id], card = (r, mine) => `<section class="role ${mine ? 'me' : 'other'}" style="--c:${RC[r]}"><h3>${mine ? 'אתם: ' : 'החבר: '}${g.r[r][0]}</h3><div><canvas width="240" height="240" data-a="${mine ? App.av : App.peer.av}" data-u="${mine ? rdy : pr}"></canvas><p>${g.r[r][1]}</p>${mine ? `<button class="saybtn" id="sy" aria-label="הקראה">${SAYI}</button>` : ''}</div></section>`;
    h(`<div class="scr intro"><div class="top"><button class="rnd" id="hm" aria-label="לכל המשחקים">${HOMEI}</button><h2>${g.n}</h2><span class="rnd" style="visibility:hidden"></span></div><div class="roles">${card(me, true)}${card(1 - me, false)}</div><div class="bar">${['קל', 'בינוני', 'קשה'].map((t, i) => `<button class="lv ${i === N.lv ? 'on' : ''}" data-l="${i}">${t}<span class="st">${starsHtml(s[i] || 0)}</span></button>`).join('')}<button id="sw" style="--c:#d9ccff">מחליפים תפקידים</button><button class="big ${rdy ? 'on' : ''}" id="rd" style="--c:${rdy ? '#8fd66a' : 'var(--go)'}">${rdy ? 'מחכים לחבר' : pr ? 'החבר מוכן! גם אנחנו' : 'מוכנים!'}</button></div></div>`);
    ui.querySelectorAll('.role canvas').forEach(k => { const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; creature(c, 120, 226, 180, +k.dataset.a, { t: 1.05, arms: k.dataset.u === 'true' ? 'up' : null }); });
    $('#hm').onclick = () => App.req({ a: 'menu' }); $('#sw').onclick = () => { Snd.play('whoosh'); App.req({ a: 'swap' }); }; $('#rd').onclick = () => { Snd.init(); Snd.play('pop'); App.req({ a: 'rdy' }); }; ui.querySelectorAll('.lv').forEach(b => b.onclick = () => { Snd.play('tap'); App.req({ a: 'lv', v: +b.dataset.l }); }); $('#sy').onclick = () => speak(g.n + '. ' + g.r[me][1]);
  },
  end() {
    const N = App.N, o = N.res; if (App.lastRes !== N.sid) { App.lastRes = N.sid; App.award(); }
    h(`<div class="veil"><div class="box end"><h2>${o.win ? pick2(['כל הכבוד, צוות!', 'איזה צמד חמד!', 'הצלחתם ביחד!'], N.sid) : 'כמעט! ננסה עוד פעם?'}</h2>${o.win ? `<div class="st">${starsHtml(o.stars)}</div>` : ''}<canvas width="720" height="360" id="hug"></canvas><div class="row">${o.win && N.lv < 2 ? '<button class="big" id="nx" style="--c:var(--go)">לשלב הבא</button>' : ''}<button class="big" id="ag" style="--c:${o.win ? 'var(--a)' : 'var(--go)'}">עוד פעם</button><button class="big" id="mn" style="--c:var(--b)">לכל המשחקים</button></div></div></div>`, over);
    const c = $('#hug').getContext('2d'); c.lineJoin = c.lineCap = 'round'; const t0 = U.t; App.hug = () => { const k = $('#hug'); if (!k) { App.hug = null; return; } const t = U.t - t0; c.clearRect(0, 0, 720, 360); const j = o.win ? Math.abs(Math.sin(t * 4)) * 26 : 0; creature(c, 250, 340 - j, 250, App.av, { t: U.t, arms: o.win ? 'up' : null, mood: o.win ? 'laugh' : 'sad' }); creature(c, 470, 340 - (o.win ? 26 - j : 0), 250, App.peer.av, { t: U.t + 1, arms: o.win ? 'up' : null, mood: o.win ? 'laugh' : 'sad' }); if (o.win) { I(c, 'star', 70, 110 + Math.sin(t * 3) * 12, 90); I(c, 'heart', 650, 110 + Math.cos(t * 3) * 12, 90); } };
    if (o.win && N.lv < 2) $('#nx').onclick = () => App.req({ a: 'next' }); $('#ag').onclick = () => App.req({ a: 'again' }); $('#mn').onclick = () => App.req({ a: 'menu' });
  }
};
const pick2 = (a, i) => a[(i || 0) % a.length];
function pic(k, name) { const c = k.getContext('2d'), s = k.width; c.lineJoin = c.lineCap = 'round'; c.save(); c.clearRect(0, 0, s, s); c.translate(s / 2, s / 2); c.scale(s / 112, s / 112); IT[name][2](c); c.restore(); }
function full_() { if (LOCAL) return; const e = document.documentElement; try { const p = e.requestFullscreen && e.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); } catch (x) { } awake(); }
let wl = null; async function awake() { try { if (navigator.wakeLock && !document.hidden) wl = await navigator.wakeLock.request('screen'); } catch (e) { } }

/* scenery behind the menus */
function drawHome(c) {
  c.setTransform(V.s * DPR, 0, 0, V.s * DPR, V.ox * DPR, V.oy * DPR); U.bg('home', (c, V) => { sky(c, V, '#36b3ee', '#8fdcf8', '#e4f8e0'); O(c, 1080, 120, 74, 74, '#ffe27a'); O(c, 1080, 120, 104, 104, 'rgba(255,240,160,.35)'); });
  const t = U.t; for (let i = 0; i < 6; i++) { const w = V.w + 500; puff(c, V.x0 - 250 + ((i * 310 + t * (9 + i * 3)) % w), 70 + (i * 83) % 260, .8 + (i % 3) * .35, '#fff', .85); }
  hill(c, V, 520, 34, 210, 1, '#a9e58a'); hill(c, V, 590, 26, 160, 3.1, '#7bd070'); roundTree(c, V.x0 + 90, 640, 1.3); pine(c, V.x1 - 90, 650, 1.3); hill(c, V, 660, 14, 130, 5, '#55b85c');
  if (App.page !== 'game') { creature(c, 210, 706, 230, App.page === 'start' ? 0 : App.av, { t, arms: 'up' }); creature(c, 1070, 706, 230, App.page === 'start' ? 1 : (App.av + 3) % 8, { t: t + 1, arms: 'up' }); }
}
let lastF = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - lastF) / 1000 || .016); lastF = now; U.t += dt;
  const N = App.N, play = App.page === 'game' && N && (N.scr === 'play' || N.scr === 'end') && Run.S;
  if (play) { if (U.host && N.scr === 'play' && !App.paused && !App.away) { Run.step(dt); if (Run.on) Run.sync(now); } if (Run.S) Run.draw(dt); } else { U.dt = dt; drawHome(X); }
  if (App.hug) App.hug();
}
function boot() {
  cv = $('#cv'); X = cv.getContext('2d', { alpha: false }); resize(); addEventListener('resize', resize); initInput();
  Net.on = { up: App.hello, down() { App.paused = true; App.overlay(); }, msg: App.onMsg, status: App.status };
  $('#bHome').onclick = () => { h(`<div class="veil"><div class="box"><h2>יוצאים מהמשחק?</h2><div class="row" style="margin-top:3vh"><button class="big" id="y" style="--c:var(--b)">כן, יוצאים</button><button class="big" id="n" style="--c:var(--go)">ממשיכים לשחק</button></div></div></div>`, over); $('#y').onclick = () => App.req({ a: 'menu' }); $('#n').onclick = () => h('', over); };
  $('#bHelp').onclick = () => { const g = byId(App.N.g), r = g.r[App.me()]; h(`<div class="veil"><div class="box"><h2>${r[0]}</h2><p style="margin:2vh 0;max-width:24em">${r[1]}</p><div class="row"><button class="saybtn" id="sy" aria-label="הקראה">${SAYI}</button><button class="big" id="n" style="--c:var(--go)">הבנו!</button></div></div></div>`, over); $('#n').onclick = () => h('', over); $('#sy').onclick = () => speak(r[1]); speak(r[1]); };
  document.addEventListener('visibilitychange', () => { Net.send({ t: 'v', h: document.hidden }); if (!document.hidden) awake(); }); document.addEventListener('gesturestart', e => e.preventDefault());
  if (document.fonts && document.fonts.load) document.fonts.load('700 40px Fredoka', 'אבג').then(() => { layers = {}; layerN = 0; if (App.N && App.N.scr === 'menu') App.show(); }).catch(() => { });
  if (LOCAL) { App.page = 'wait'; App.show(); Net.local(LOCAL); } else { App.show(); if ('serviceWorker' in navigator && location.protocol === 'https:') { const had = navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && App.page === 'start') location.reload(); }); navigator.serviceWorker.register('sw.js').catch(() => { }); } }
  requestAnimationFrame(frame);
}
boot();
