const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#25352c';
//        main, dark, road
const COL = [['#ef4b3c', '#b32c20', '#f79a8d'], ['#2f7de1', '#1c549f', '#8fbcf4'], ['#ffc21a', '#c98a00', '#ffe08a'], ['#8d4fd0', '#5f2f95', '#c7a2ee'], ['#ff8a1f', '#bf5c00', '#ffc48f'], ['#12a594', '#0a6e63', '#86d8cd']];
const WORD = ['', '', 'Nice!', 'Great!', 'Ang galing!', 'Grabe!', 'Lupet!', 'Unreal!'];
let g, s = null, W, H, view, bits = [], pops = [], flash = 0, shake = 0, stop = 0, shown = 0, bump = new Map(), sound = true, ac, tip = null, ended = false, pend = null, bad = null, T0 = 0, sinceSpawn = 0;
let store = { best: 0, seen: {} }; try { store = { ...store, ...JSON.parse(localStorage.getItem('kalsada-blast') || '{}') }; } catch (e) {} const save = () => { try { localStorage.setItem('kalsada-blast', JSON.stringify(store)); } catch (e) {} };
const cv = $('cv'), c = cv.getContext('2d');
function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); } addEventListener('resize', size); size();
function tone(f, d = .1, type = 'sine', v = .08, to = 0, at = 0) { if (!sound) return; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) {} }
const SC = [0, 2, 4, 7, 9], note = n => 392 * 2 ** ((SC[n % 5] + 12 * Math.floor(n / 5)) / 12), buzz = m => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(m); } catch (e) {} };
const rr = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const txt = (t, x, y, z, f, al = 'center', st) => { c.font = `400 ${z}px "Lilita One",sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; if (st) { c.lineWidth = z / 4.5; c.lineJoin = 'round'; c.strokeStyle = st; c.strokeText(t, x, y); } c.fillStyle = f; c.fillText(t, x, y); };
// Camera: fit the city, and ease outwards when it grows.
function cam(dt) { const top = 120, bot = 104, w = g.x1 - g.x0 + 1, h = g.y1 - g.y0 + 1, z = Math.min((W - 32) / w, (H - top - bot) / h, 92), to = { z, cx: (g.x0 + g.x1) / 2, cy: (g.y0 + g.y1) / 2 }; if (!view) view = to; const k = Math.min(1, dt * 4); for (const i in to) view[i] += (to[i] - view[i]) * k; view.ox = W / 2 - view.cx * view.z; view.oy = top + (H - top - bot) / 2 - view.cy * view.z; }
const px = p => [view.ox + p.x * view.z, view.oy + p.y * view.z], cellAt = (x, y) => ({ x: Math.round((x - view.ox) / view.z), y: Math.round((y - view.oy) / view.z) });
const reset = () => { g = newGame(); s = pend = null; bits = []; pops = []; shown = 0; ended = false; view = null; bump.clear(); $('over').hidden = true; };

// Drawing roads by finger
function near(x, y) { const p = cellAt(x, y); if (g.build.has(key(p.x, p.y)) || g.roads.has(key(p.x, p.y))) return p; let b = null, bd = .95; for (const k of g.build.keys()) { const [a, e] = k.split(',').map(Number), [qx, qy] = px({ x: a, y: e }), d = Math.hypot(qx - x, qy - y) / view.z; if (d < bd) { bd = d; b = { x: a, y: e }; } } return b; }
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (g.over) return; const p = near(e.clientX, e.clientY); if (!p) return; const q = begin(g, p); if (g.roads.has(key(p.x, p.y)) && !g.build.has(key(p.x, p.y))) pend = p; if (!q) return; s = q; try { cv.setPointerCapture(e.pointerId); } catch (e) {} tone(note(0), .08, 'triangle', .07); });
cv.addEventListener('pointermove', e => { if (s) drag(cellAt(e.clientX, e.clientY)); });
function drag(to) {
  for (let i = 0; i < 24 && s; i++) {
    const at = s.path.findIndex(p => p.x === to.x && p.y === to.y); if (at >= 0) { if (at < s.path.length - 1) { s.path.length = at + 1; tone(note(at), .05, 'triangle', .04); } return; }
    const a = s.path.at(-1), dx = to.x - a.x, dy = to.y - a.y, hx = { x: a.x + Math.sign(dx), y: a.y }, vy = { x: a.x, y: a.y + Math.sign(dy) }; let r, n;
    for (n of Math.abs(dx) >= Math.abs(dy) ? [hx, vy] : [vy, hx]) { if (n.x === a.x && n.y === a.y) continue; r = canStep(g, s, n); if (g.why) say('bridge', 'No bridges left. Go around, or wait for a blast.', 3); if (r) break; }
    if (!r) return; s.path.push(n); pend = null; tone(note(Math.min(14, s.path.length)), .06, 'triangle', .06);
    if (r === 'cross') say('cross', 'Bridge! You get it back after a blast.', 3);
    if (r === 'end') { const ok = s; s = null; if (commit(g, ok)) { tone(330, .16, 'triangle', .14, 880); buzz(12); store.seen.link = 1; } return; }
  }
}
const up = () => { if (pend && (!s || s.path.length < 2)) { const p = pend; if (erase(g, p)) { tone(300, .12, 'square', .04, 120); puff(p, '#fff', 6); } } else if (s && s.path.length > 1) { bad = { path: s.path, c: s.q.c, l: .35 }; tone(180, .14, 'sine', .1, 90); } s = pend = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { s = pend = null; });
function say(id, t, l = 4) { if (id && store.seen[id] > 1) return; if (tip?.id === id && id) return; tip = { id, t, l }; if (id) store.seen[id] = (store.seen[id] || 0) + 1; }
function puff(p, col, n, pow = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (1.5 + Math.random() * 5) * pow; bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, r: Math.random() * 6, w: (.1 + Math.random() * .16), l: .5 + Math.random() * .5, col }); } if (bits.length > 500) bits.splice(0, bits.length - 500); }

function events() {
  for (const f of g.fx) {
    if (f.k === 'car') { tone(note(Math.min(16, f.n)), .09, 'triangle', .1); bump.set(f.q, 1); }
    if (f.k === 'new') { tone(260, .1, 'sine', .06, 420); f.q.pop = 0; if (g.blasts === 1) say('match', 'Same colour, same shape. Connect them!', 4); }
    if (f.k === 'grow') { say(null, 'City grew! +1 bridge', 3); [0, 2, 4, 7].forEach((n, i) => tone(note(n), .16, 'triangle', .08, 0, i * .07)); }
    if (f.k === 'blast') {
      const [m, d, l] = COL[f.q.c], n = Math.min(9, f.combo); f.cells.forEach((p, i) => { bits.push({ x: p.x, y: p.y, wait: i * .018, boom: 1, l: .3, col: m }); puff(p, i % 3 ? m : i % 2 ? l : '#fff', 7, 1 + n * .06); });
      stop = .07; shake = calm ? 0 : 7 + n * 1.6; flash = calm ? 0 : .22 + n * .025; buzz([20, 20, 30 + n * 8]); tone(120, .34, 'sine', .3, 38); tone(900, .12, 'square', .03, 140); [0, 2, 4].forEach((k, i) => tone(note(k + n), .28, 'triangle', .1, 0, .03 + i * .045));
      const [x, y] = px(f.q.shop); pops.push({ x: Math.max(70, Math.min(W - 70, x)), y: y - 20, t: '+' + f.pts, z: 34, l: 1.1, f: '#fff', st: d });
      if (f.combo > 1) { pops = pops.filter(p => !p.big); pops.push({ big: 1, x: W / 2, y: H * .4, t: WORD[Math.min(7, f.combo)], z: Math.min(78, W * .17) * Math.min(1, .5 + n * .09), l: .9, f: '#fff', st: d }, { big: 1, x: W / 2, y: H * .4 + 30 + n * 3, t: 'Combo x' + f.combo, z: 28, l: .9, f: '#ffe08a', st: INK }); } else if (f.clean) pops.push({ big: 1, x: W / 2, y: H * .4, t: 'All clear!', z: 60, l: 1.1, f: '#fff', st: INK });
      if (g.blasts === 4) say('erase', 'Wrong road? Tap it to remove it.', 4);
      if (g.blasts === 1) say('boom', 'Boom! The road is gone and the space is free.', 3);
    }
    if (f.k === 'over') { s = null; tone(300, .8, 'sawtooth', .09, 50); shake = calm ? 0 : 16; buzz(200); puff(f.q.shop, INK, 30, 1.6); }
  } g.fx = [];
  if (g.over && !ended) { ended = true; const top = g.score > store.best; if (top) store.best = g.score; save(); setTimeout(() => { if (!g.over) return; $('why').textContent = top ? 'New best!' : 'Shop ran out of time'; $('pts').textContent = g.score.toLocaleString(); $('sub').textContent = `${g.blasts} blasts, best combo x${g.best}` + (top ? '' : `. Your best: ${store.best.toLocaleString()}`); $('over').hidden = false; T0 = performance.now(); if (top) [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(note(n), .2, 'triangle', .1, 0, i * .08)); }, 1300); }
}
function shape(k, x, y, r, f) { c.fillStyle = f; c.beginPath(); if (k === 0) c.arc(x, y, r, 0, 7); else if (k === 1) c.rect(x - r * .85, y - r * .85, r * 1.7, r * 1.7); else if (k === 5) { const a = r * .38; c.rect(x - a, y - r, a * 2, r * 2); c.rect(x - r, y - a, r * 2, a * 2); } else { const n = [0, 0, 3, 5, 4][k], star = k === 3; for (let i = 0; i < (star ? 10 : n); i++) { const a = i * Math.PI * 2 / (star ? 10 : n) - Math.PI / 2, q = star && i % 2 ? r * .5 : r * 1.15; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); } c.fill(); }
function road(path, w, col, cap = 'round') { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); path.forEach((p, i) => { const [x, y] = px(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
function draw(t) {
  const z = view.z; c.fillStyle = '#a9d49a'; c.fillRect(0, 0, W, H); c.save(); if (shake > .3) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  const [ax, ay] = px({ x: g.x0 - .5, y: g.y0 - .5 }), bw = (g.x1 - g.x0 + 1) * z, bh = (g.y1 - g.y0 + 1) * z; rr(ax - 6, ay - 2, bw + 12, bh + 14, 18, '#7fb173'); rr(ax - 6, ay - 6, bw + 12, bh + 12, 18, '#e9f5dc');
  for (let x = g.x0; x <= g.x1; x++) for (let y = g.y0; y <= g.y1; y++) if ((x + y) % 2) { const [a, b] = px({ x, y }); rr(a - z / 2, b - z / 2, z, z, 4, '#dcedcb'); }
  if (s) { const [m] = COL[s.q.c]; for (const b of [s.q.shop, ...s.q.houses]) { if (b === s.q.shop ? !s.loose : b.route ? !s.loose : s.loose) continue; const [x, y] = px(b); c.globalAlpha = .35 + Math.sin(t * 9) * .15; rr(x - z * .62, y - z * .62, z * 1.24, z * 1.24, z * .3, m); c.globalAlpha = 1; } }
  const layers = g.groups.map(q => [q.c, q.houses.filter(h => h.route).map(h => h.route)]);
  for (const [k, rs] of layers) for (const r of rs) road(r, z * .56, COL[k][1]); for (const [k, rs] of layers) for (const r of rs) road(r, z * .46, COL[k][2]);
  c.setLineDash([z * .12, z * .16]); c.lineCap = 'butt'; for (const [, rs] of layers) for (const r of rs) { road(r, Math.max(2, z * .05), '#fff', 'butt'); } c.setLineDash([]);
  for (const [k, m] of g.roads) if (m.size > 1) { const [x, y] = k.split(',').map(Number), col = [...m.keys()].at(-1), v = m.get(col) & 5, [a, b] = px({ x, y }); c.save(); c.translate(a, b); if (!v) c.rotate(Math.PI / 2); rr(-z * .5, -z * .36, z, z * .72, 4, INK); rr(-z * .5, -z * .27, z, z * .54, 0, COL[col][2]); c.restore(); }
  if (bad) { c.globalAlpha = Math.max(0, bad.l * 2); road(bad.path, z * .4, COL[bad.c][1]); c.globalAlpha = 1; }
  if (s) { road(s.path, z * .58, '#fff'); road(s.path, z * .44, COL[s.q.c][0]); }
  for (const a of g.cars) { const i = Math.min(a.route.length - 2, Math.floor(a.d)), f = a.d - i, p = a.route[i], n = a.route[i + 1], [x, y] = px({ x: p.x + (n.x - p.x) * f, y: p.y + (n.y - p.y) * f }), k = z * .3; c.save(); c.translate(x, y); c.rotate(Math.atan2(n.y - p.y, n.x - p.x)); rr(-k * .75, -k * .46, k * 1.5, k * .92, k * .28, COL[a.q.c][1]); rr(-k * .3, -k * .34, k * .68, k * .68, k * .14, '#fff'); c.restore(); }
  for (const q of g.groups) {
    q.pop = Math.min(1, (q.pop ?? 1) + .05); const pop = calm ? 1 : 1 + Math.sin(q.pop * Math.PI) * .25, [m, d] = COL[q.c], on = q.houses.some(h => h.route);
    for (const h of q.houses) { const [x, y] = px(h), r = z * .36 * pop; rr(x - r, y - r * .2, r * 2, r * 1.25, r * .2, d); rr(x - r * .82, y - r * .2, r * 1.64, r * 1.08, r * .12, '#fff'); c.fillStyle = m; c.strokeStyle = m; c.lineJoin = 'round'; c.lineWidth = r * .3; c.beginPath(); c.moveTo(x - r, y - r * .1); c.lineTo(x, y - r * 1.05); c.lineTo(x + r, y - r * .1); c.closePath(); c.fill(); c.stroke(); shape(q.c, x, y + r * .42, r * .34, m); }
    const [x, y] = px(q.shop); if (g.over?.q === q) { c.globalAlpha = .35 + Math.abs(Math.sin(t * 7)) * .5; dot(x, y, z * 1.05, '#d3131f'); c.globalAlpha = 1; }
    const u = bump.get(q) || 0, left = q.left / q.wait, hot = !on && left < .4, r = z * .42 * pop * (1 + u * .16 + (hot ? Math.abs(Math.sin(t * 8)) * .1 : 0));
    if (!on) { c.lineWidth = z * .13; c.lineCap = 'round'; c.strokeStyle = 'rgba(37,53,44,.18)'; c.beginPath(); c.arc(x, y, z * .57, 0, 7); c.stroke(); c.strokeStyle = left < .4 ? '#d3131f' : INK; c.beginPath(); c.arc(x, y, z * .57, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left)); c.stroke(); }
    rr(x - r, y - r + r * .22, r * 2, r * 2, r * .36, d); rr(x - r, y - r, r * 2, r * 2, r * .36, m); rr(x - r * .72, y - r * .78, r * 1.44, r * .3, r * .12, 'rgba(255,255,255,.4)'); txt(Math.max(0, q.need), x, y + r * .22, r * 1.25, '#fff', 'center', d); shape(q.c, x + r * .82, y - r * .82, r * .36, '#fff'); shape(q.c, x + r * .82, y - r * .82, r * .25, d);
  }
  for (const b of bits) { if (b.wait > 0) continue; const [x, y] = px(b); if (b.boom) { const k = 1 - b.l / .3; c.globalAlpha = 1 - k; rr(x - z * (.5 + k * .3), y - z * (.5 + k * .3), z * (1 + k * .6), z * (1 + k * .6), z * .2, k < .4 ? '#fff' : b.col); } else { c.globalAlpha = Math.min(1, b.l * 3); c.save(); c.translate(x, y); c.rotate(b.r); rr(-b.w * z / 2, -b.w * z / 2, b.w * z, b.w * z, 2, b.col); c.restore(); } c.globalAlpha = 1; }
  if (!g.started && !s) { const h = g.groups[0].houses[0], sh = g.groups[0].shop, k = (t * .5) % 1, e = Math.min(1, k * 1.35), way = [h, { x: sh.x, y: h.y }, sh], f = e * 2, i = Math.min(1, Math.floor(f)), p = { x: way[i].x + (way[i + 1].x - way[i].x) * (f - i), y: way[i].y + (way[i + 1].y - way[i].y) * (f - i) }; c.globalAlpha = .55; road(i ? [way[0], way[1], p] : [way[0], p], z * .4, COL[0][0]); c.globalAlpha = 1; const [x, y] = px(p); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 9, y - 4, 18, 42, 9); c.roundRect(x - 9, y + 20, 42, 34, 12); c.stroke(); c.fill(); }
  c.restore(); if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash})`; c.fillRect(0, 0, W, H); }
  txt(Math.round(shown).toLocaleString(), W / 2, 84, 46, '#fff', 'center', INK); txt('Best ' + Math.max(store.best, Math.round(shown)).toLocaleString(), 16, 34, 18, INK, 'left');
  const n = bridgesLeft(g) - (s ? s.path.filter(p => isOther(g, s.q.c, p)).length : 0), by = H - 34; txt('Bridges', 16, by, 20, INK, 'left'); for (let i = 0; i < g.bridges; i++) { c.globalAlpha = i < n ? 1 : .25; rr(92 + i * 30, by - 8, 24, 16, 3, INK); rr(92 + i * 30, by - 4, 24, 8, 0, '#fff'); c.globalAlpha = 1; }
  if (g.combo > 0 && g.comboT > 0) { const w = 120; rr(W - w - 16, by + 10, w, 10, 5, 'rgba(37,53,44,.25)'); rr(W - w - 16, by + 10, w * g.comboT / T.combo, 10, 5, '#ef4b3c'); txt('Combo x' + g.combo, W - 16, by - 8, 24, INK, 'right'); }
  const msg = !g.started ? 'Drag a road from the house to the shop' : tip?.t; if (msg) { c.font = '400 19px "Lilita One",sans-serif'; const w = Math.min(W - 16, c.measureText(msg).width + 32), sz = Math.min(19, 19 * (W - 40) / (w - 32)); rr(W / 2 - w / 2, H - 100, w, 42, 14, INK); txt(msg, W / 2, H - 78, sz, '#fff'); }
  for (const p of pops) { const k = Math.min(1, (1.1 - p.l) * 9); c.globalAlpha = Math.min(1, p.l * 4); c.save(); c.translate(p.x, p.y - (1.1 - p.l) * 24); if (p.big) c.rotate(-.05); const q = calm ? 1 : 1.5 - k * .5; c.scale(q, q); txt(p.t, 0, 0, p.z, p.f, 'center', p.st); c.restore(); c.globalAlpha = 1; }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; cam(dt); if ((stop -= dt) <= 0) step(g, dt, s?.path); events();
  if (s && !g.groups.includes(s.q)) s = null; if (g.started && !g.over && g.groups.some(q => !q.houses.some(h => h.route) && q.left / q.wait < .55)) say('ring', 'Connect it before the ring runs out!', 3.5);
  shake *= Math.exp(-dt * 9); flash -= dt * 1.4; shown += (g.score - shown) * Math.min(1, dt * 10); if (tip && (tip.l -= dt) <= 0) tip = null; if (bad && (bad.l -= dt) <= 0) bad = null; for (const [k, v] of bump) v < .03 ? bump.delete(k) : bump.set(k, v * Math.exp(-dt * 12));
  for (const b of bits) { if (b.wait > 0) { b.wait -= dt; continue; } b.l -= dt; if (!b.boom) { b.vy += 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 8; } } bits = bits.filter(b => b.l > 0); for (const p of pops) p.l -= dt; pops = pops.filter(p => p.l > 0);
  draw(now / 1000); requestAnimationFrame(frame);
}
$('re').onclick = () => performance.now() - T0 > 350 && reset(); $('snd').onclick = () => { sound = !sound; $('snd').textContent = sound ? 'Sound on' : 'Sound off'; };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ store, sound })); const boot = d => { if (d?.store) store = { ...d.store, best: Math.max(d.store.best || 0, store.best) }; if (d?.sound === false && sound) $('snd').click(); };
reset(); cam(1); requestAnimationFrame(frame); hot?.ready ? hot.ready(boot) : boot(hot?.data);
