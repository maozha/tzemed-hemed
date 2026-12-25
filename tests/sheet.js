'use strict';
/* draws both players' views of several games side by side on one picture (for checking the look) */
function viewOf(id, lv, role, sec, prep) {
  const g = byId(id), S = g.init(lv), E = Object.assign({}, Run.E, { ev() { }, snd() { }, pop() { }, say() { }, shake() { }, win(s) { S.over = 1; }, lose() { S.over = 1; } }), a = (r, m) => g.act(S, r, m, E), bot = BOTS[id](S, a, g, lv);
  for (let t = 0; t < sec && !S.over; t += 1 / 60) { if (g.tick) g.tick(S, 1 / 60, E); if (!S.over) bot(t); } delete S.over; if (prep) prep(S, a);
  const out = []; for (const r of role) { U.role = r; U.host = true; U.avs = [0, 5]; Run.start(g, lv, S, 0); Run.cd = 0; for (let i = 0; i < 40; i++) { U.t += 1 / 30; Run.draw(1 / 30); } const [k, c] = mk(800, 800 * innerHeight / innerWidth); c.drawImage(cv, 0, 0, k.width, k.height); out.push(k); }
  Run.stop(); return out;
}
async function sheet(name, list) { const rows = list.map(q => viewOf(q[0], q[1], [0, 1], q[2], q[3])), h = rows[0][0].height, [k, c] = mk(1612, rows.length * (h + 12)); c.fillStyle = '#222'; c.fillRect(0, 0, k.width, k.height); rows.forEach((r, i) => r.forEach((v, j) => c.drawImage(v, j * 812, i * (h + 12)))); await fetch('/save/' + name + '.jpg', { method: 'POST', body: k.toDataURL('image/jpeg', .9) }); return name; }
