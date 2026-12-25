// Draw a road from a house to the shop of the same colour. Cars fill the shop, then that whole colour blasts away.
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], key = (x, y) => x + ',' + y;
const SIZES = [[5, 6], [6, 8], [7, 9], [8, 11]], GROW = [3, 9, 18];   // blasts needed for each zoom-out
const T = { speed: 5.5, emit: .55, combo: 4 };
const wait0 = g => Math.max(6.5, 28 - g.blasts * .3), gap0 = g => Math.max(1.2, 3.6 - g.blasts * .045), most = g => Math.min(6, 3 + g.level);
function newGame() { const g = { t: 0, x0: 0, y0: 0, x1: 4, y1: 5, level: 0, blasts: 0, score: 0, cars: [], groups: [], combo: 0, comboT: 0, best: 0, bridges: 1, next: 9, fx: [], over: null, started: false, roads: new Map(), build: new Map() }; first(g); return g; }
function first(g) { g.groups.push(group(0, { x: 4, y: 1 }, [{ x: 0, y: 4 }], 5, 30)); index(g); }
const group = (c, shop, hs, need, wait) => ({ c, shop, houses: hs.map(h => ({ ...h, route: null, emit: 0 })), need, total: need, wait, left: wait, sent: 0, born: 0 });
function index(g) {
  g.roads = new Map(); g.build = new Map();
  for (const q of g.groups) {
    g.build.set(key(q.shop.x, q.shop.y), { q, shop: true }); for (const h of q.houses) g.build.set(key(h.x, h.y), { q, h });
    for (const h of q.houses) if (h.route) h.route.forEach((p, i, r) => { const k = key(p.x, p.y); if (!g.roads.has(k)) g.roads.set(k, new Map()); const m = g.roads.get(k); let v = m.get(q.c) || 0; for (const n of [r[i - 1], r[i + 1]]) if (n) v |= 1 << dir(p, n); m.set(q.c, v); });
  }
}
const dir = (a, b) => b.x > a.x ? 0 : b.y > a.y ? 1 : b.x < a.x ? 2 : 3;
const inside = (g, p) => p.x >= g.x0 && p.x <= g.x1 && p.y >= g.y0 && p.y <= g.y1;
const bridgesLeft = g => g.bridges - [...g.roads.values()].filter(m => m.size > 1).length;
const isOther = (g, c, p) => { const m = g.roads.get(key(p.x, p.y)); return !!m && !g.build.has(key(p.x, p.y)) && [...m.keys()].some(k => k !== c); };
// Where can a road begin? A loose house must reach the shop or its road. The shop or its road must reach a loose house.
function begin(g, p) {
  const b = g.build.get(key(p.x, p.y)); if (b) return { q: b.q, loose: !!b.h && !b.h.route, path: [{ x: p.x, y: p.y }] };
  const m = g.roads.get(key(p.x, p.y)); if (!m || m.size > 1) return null; const c = [...m.keys()][0];
  return { q: g.groups.find(q => q.c === c), loose: false, path: [{ x: p.x, y: p.y }] };
}
// Returns 'free', 'cross', 'end', or false (why goes in g.why).
function canStep(g, s, n) {
  g.why = ''; const a = s.path.at(-1), c = s.q.c; if (Math.abs(a.x - n.x) + Math.abs(a.y - n.y) !== 1 || !inside(g, n) || s.path.some(p => p.x === n.x && p.y === n.y)) return false;
  const d = dir(a, n); if (s.path.length > 1 && isOther(g, c, a) && dir(s.path.at(-2), a) !== d) return false;
  const k = key(n.x, n.y), b = g.build.get(k); if (b) return b.q === s.q && (s.loose ? b.shop || !!b.h.route : !!b.h && !b.h.route) && 'end';
  const m = g.roads.get(k); if (!m) return 'free'; if (m.size > 1) return false; if (m.has(c)) return s.loose && 'end';
  const v = [...m.values()][0]; if (v !== (d % 2 ? 5 : 10)) return false;
  if (bridgesLeft(g) - s.path.filter(p => isOther(g, c, p)).length <= 0) { g.why = 'bridge'; return false; } return 'cross';
}
function tail(g, q, p) { if (q.shop.x === p.x && q.shop.y === p.y) return [p]; for (const h of q.houses) if (h.route) { const i = h.route.findIndex(r => r.x === p.x && r.y === p.y); if (i >= 0) return h.route.slice(i); } return null; }
function commit(g, s) {
  const p = s.loose ? s.path : [...s.path].reverse(), rest = tail(g, s.q, p.at(-1)), h = s.q.houses.find(h => h.x === p[0].x && h.y === p[0].y); if (!rest || !h || h.route || g.over) return false;
  h.route = [...p, ...rest.slice(1)]; h.emit = 0; g.started = true; index(g); g.fx.push({ k: 'link', q: s.q }); return true;
}
function erase(g, p) {   // tap a road to remove it
  if (g.build.get(key(p.x, p.y))) return false; const m = g.roads.get(key(p.x, p.y)); if (!m) return false; const c = [...m.keys()].at(-1), q = g.groups.find(q => q.c === c);
  for (const h of q.houses) if (h.route?.some(r => r.x === p.x && r.y === p.y)) { const r = h.route; h.route = null; q.sent -= g.cars.filter(a => a.route === r).length; g.cars = g.cars.filter(a => a.route !== r); } index(g); return true;
}
function reach(g, q, from) {   // shortest legal road from a loose house, or null
  const Q = [[from]], seen = new Set(); while (Q.length) { const path = Q.shift(), s = { q, loose: true, path }; for (let d = 0; d < 4; d++) { const a = path.at(-1), n = { x: a.x + DX[d], y: a.y + DY[d] }, r = canStep(g, s, n); if (!r) continue; if (r === 'end') return [...path, n]; const k = key(n.x, n.y) + (r === 'cross' ? d : ''); if (seen.has(k)) continue; seen.add(k); Q.push([...path, n]); } } return null;
}
function spawn(g, avoid = []) {
  const used = new Set(g.groups.map(q => q.c)), cs = [0, 1, 2, 3, 4, 5].filter(c => !used.has(c)); if (!cs.length) return false;
  const c = cs[Math.floor(Math.random() * cs.length)], busy = p => g.build.has(key(p.x, p.y)) || g.roads.has(key(p.x, p.y)) || avoid.some(a => a.x === p.x && a.y === p.y);
  const spot = () => ({ x: g.x0 + Math.floor(Math.random() * (g.x1 - g.x0 + 1)), y: g.y0 + Math.floor(Math.random() * (g.y1 - g.y0 + 1)) });
  const open = p => DX.filter((_, d) => { const n = { x: p.x + DX[d], y: p.y + DY[d] }; return inside(g, n) && !busy(n); }).length;
  const crowd = p => g.groups.some(q => [q.shop, ...q.houses].some(b => Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < 2));
  const n = 1 + (Math.random() < .25 + g.level * .2) + (g.level > 1 && Math.random() < .35);
  for (let tries = 0; tries < 220; tries++) {
    const shop = spot(); if (busy(shop) || open(shop) < 2 || (tries < 120 && crowd(shop))) continue; const hs = [];
    for (let i = 0; i < 30 && hs.length < n; i++) { const h = spot(), far = Math.abs(h.x - shop.x) + Math.abs(h.y - shop.y); if (busy(h) || far < 3 || open(h) < 1 || (tries < 120 && crowd(h)) || hs.some(o => Math.abs(o.x - h.x) + Math.abs(o.y - h.y) < 2)) continue; hs.push(h); }
    if (!hs.length) continue; const q = group(c, shop, hs, 4 + Math.floor(Math.random() * 3) + hs.length * 2 + g.level * 2 + Math.floor(g.blasts / 7), wait0(g)); g.groups.push(q); index(g);
    if (tries < 200 && !q.houses.some(h => reach(g, q, h))) { g.groups.pop(); index(g); continue; } g.fx.push({ k: 'new', q }); return true;
  }
  return false;
}
function step(g, dt, avoid) {
  if (g.over || !g.started) return; g.t += dt;
  if (g.comboT > 0 && (g.comboT -= dt) <= 0) g.combo = 0;
  for (const a of g.cars) a.d += T.speed * dt;
  for (const a of g.cars.filter(a => a.d >= a.route.length - 1)) { a.q.need--; g.score += 10; g.fx.push({ k: 'car', q: a.q, n: a.q.total - a.q.need }); } g.cars = g.cars.filter(a => a.d < a.route.length - 1);
  for (const q of [...g.groups]) {
    q.born += dt; const on = q.houses.filter(h => h.route);
    for (const h of on) if ((h.emit -= dt) <= 0 && q.sent < q.total) { h.emit = T.emit; q.sent++; g.cars.push({ q, route: h.route, d: 0 }); }
    if (q.need <= 0) blast(g, q); else if (!on.length && (q.left -= dt) <= 0) { g.over = { q }; g.fx.push({ k: 'over', q }); return; }
  }
  if ((g.next -= dt) <= 0 || g.groups.length < (g.blasts ? 2 : 1)) { if (g.groups.length < most(g)) spawn(g, avoid); g.next = gap0(g); }
}
function blast(g, q) {
  const cells = new Map(); q.houses.forEach(h => { cells.set(key(h.x, h.y), h); h.route?.forEach(p => cells.set(key(p.x, p.y), p)); }); cells.set('s', q.shop);
  g.combo++; g.best = Math.max(g.best, g.combo); g.comboT = T.combo; g.blasts++; let pts = cells.size * 10 * Math.min(10, g.combo) * Math.max(1, q.houses.filter(h => h.route).length);
  g.groups = g.groups.filter(o => o !== q); g.cars = g.cars.filter(a => a.q !== q); index(g); const clean = !g.groups.length && g.blasts > 1; if (clean) pts += 200; g.score += pts; g.fx.push({ k: 'blast', q, cells: [...cells.values()], pts, combo: g.combo, clean });
  if (g.level < 3 && g.blasts >= GROW[g.level]) { g.level++; const [w, h] = SIZES[g.level]; while (g.x1 - g.x0 + 1 < w) (g.x1 - g.x0) % 2 ? g.x0-- : g.x1++; while (g.y1 - g.y0 + 1 < h) (g.y1 - g.y0) % 2 ? g.y0-- : g.y1++; g.bridges++; g.fx.push({ k: 'grow' }); }
}
