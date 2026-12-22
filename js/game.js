// Saltwick: engine, actors and interface.
{
const $ = id => document.getElementById(id), W = 320, H = 176, T = 16;
const cv = $('view'), cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
buildArt();
const still = matchMedia('(prefers-reduced-motion: reduce)');
const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- State ----------
const fresh = () => ({ v: 1, f: {}, hp: 6, max: 6, glow: 8, gmax: 8, shells: 0, keys: { d1: 0, d2: 0, lh: 0 }, lens: 0, items: [], sel: 0, tonic: 0, area: 'over', rx: 1, ry: 2, x: 152, y: 104, dir: 'd', time: 0, falls: 0, seen: {} });
let S = fresh();
const G = { mode: 'title', t: 0, room: null, hero: null, parts: [], shots: [], drops: [], shake: 0, stop: 0, boss: null, flash: 0, recent: [], cp: null };
const KEYNAME = 'saltwick-save';
let hotSave = null;
const save = () => { hotSave = JSON.parse(JSON.stringify(S)); try { localStorage.setItem(KEYNAME, JSON.stringify(S)); } catch (e) {} };
const loadSave = () => { if (hotSave) return hotSave; try { const s = JSON.parse(localStorage.getItem(KEYNAME)); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
const hero = G.hero = { x: 152, y: 104, dir: 'd', walk: 0, swing: 0, hold: 0, inv: 0, dash: 0, dcd: 0, kx: 0, ky: 0, kt: 0, push: 0, safe: [152, 104] };

// ---------- Input ----------
const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'atk', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'item', KeyX: 'item', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', KeyC: 'dash', KeyQ: 'swap', KeyE: 'use', Enter: 'use', KeyM: 'map', Tab: 'map', Escape: 'pause', KeyP: 'pause', KeyN: 'mute' };
const down = {}, hit = {}, stick = { x: 0, y: 0 };
const press = a => { if (!down[a]) hit[a] = 1; down[a] = 1; }, lift = a => { down[a] = 0; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const a = KEYS[e.code]; if (!a) return; audioStart();
  if (panelOpen()) { if (a === 'pause' || (a === 'map' && e.code !== 'Tab')) { e.preventDefault(); closePanel(); } else if ('ud'.includes(a) && e.code.startsWith('Arrow')) { const b = [...document.querySelectorAll('.panel:not([hidden]) button:not(:disabled)')], i = b.indexOf(document.activeElement); if (b.length) { e.preventDefault(); b[(i + (a === 'd' ? 1 : -1) + b.length) % b.length].focus(); } } return; }
  if (G.mode === 'title' || G.mode === 'dead') return;
  if (e.target.closest && e.target.closest('button') && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Tab')) { if (e.code === 'Tab') return; e.target.blur(); }
  e.preventDefault(); if (e.repeat) return; if (a === 'mute') return toggleSound(); press(a);
});
addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) lift(a); });
const letGo = () => { for (const k in down) down[k] = 0; stick.x = stick.y = 0; };
addEventListener('blur', () => { letGo(); if (G.mode === 'play' && !panelOpen()) openPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); if (G.mode === 'play' && !panelOpen()) openPause(); if (SND.ac) SND.ac.suspend(); } else if (SND.ac) SND.ac.resume().catch(() => {}); });
let padPrev = [];
function pollPad() {
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); if (!p) { if (padPrev.length) { padPrev = []; stick.x = stick.y = 0; } return; }
  const M = { 0: 'atk', 2: 'atk', 1: 'dash', 3: 'item', 4: 'swap', 5: 'swap', 7: 'item', 8: 'map', 9: 'pause', 12: 'u', 13: 'd', 14: 'l', 15: 'r' };
  p.buttons.forEach((b, i) => { if (M[i] && b.pressed !== !!padPrev[i]) { if (b.pressed && panelOpen()) { if (i === 9 || i === 1 || i === 8) closePanel(); } else if (b.pressed) press(M[i]); else lift(M[i]); } });
  padPrev = p.buttons.map(b => b.pressed); const a = p.axes[0], b = p.axes[1]; if (Math.hypot(a, b) > .35) { stick.x = a; stick.y = b; stick.pad = 1; } else if (stick.pad) { stick.x = stick.y = 0; stick.pad = 0; }
}

// ---------- Room ----------
const rid = (a = S.area, x = S.rx, y = S.ry) => `${a}:${x},${y}`;
const TALL = 'TbBpi"';
function loadRoom(area, rx, ry) {
  const A = AREAS[area], def = A.rooms[rx + ',' + ry], id = rid(area, rx, ry); S.area = area; S.rx = rx; S.ry = ry; S.seen[id] = 1;
  const r = G.room = { id, def, area, rx, ry, t: def.m.map(l => [...l]), lit: {}, ice: {}, burn: [], solid: {}, objs: [], blocks: [], plates: [], foes: [], doors: {}, solved: !!S.f['s:' + id], fireT: 0, entered: G.t };
  const over = area === 'over';
  for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) {
    const q = r.t[y][x]; if (q === 'B' && S.f[`b:${id}:${x},${y}`]) r.t[y][x] = '.'; if ('LG'.includes(q) && S.f[`l:${id}:${x},${y}`]) r.t[y][x] = '.'; if (q === 'S' && r.solved) r.t[y][x] = '.';
    if (q === 'P') { r.t[y][x] = '.'; r.blocks.push({ tx: x, ty: y, x: x * T, y: y * T, mv: 0 }); } if (q === 'x') r.plates.push([x, y]); if (q === 'i' && r.solved && def.solve === 'fire') r.lit[x + ',' + y] = 1;
  }
  if (r.solved && def.solve === 'plates') r.blocks.forEach((b, i) => { const p = r.plates[i]; if (p) { b.tx = p[0]; b.ty = p[1]; b.x = b.tx * T; b.y = b.ty * T; } });
  const quiet = over && S.f.won, skip = over && G.recent.includes(id) || (def.solve === 'clear' && r.solved);
  for (const e of def.e) {
    const [k, x, y] = e;
    if (k === 'struct') { // ['struct', art, tileX, tileY, w, h, doorTiles, leadsTo]
      const [, art, tx, ty, w, h, doors = [], to] = e; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) r.solid[(tx + i) + ',' + (ty + j)] = 1;
      doors.forEach(d => { delete r.solid[d]; r.doors[d] = to; }); r.objs.push({ k, art, tx, ty, w, h, to });
    }
    else if (k === 'npc') { r.objs.push({ k, tx: x, ty: y, id: e[3] }); r.solid[x + ',' + y] = 1; }
    else if (k === 'sign') { r.objs.push({ k, tx: x, ty: y, text: e[3] }); r.solid[x + ',' + y] = 1; }
    else if (k === 'lamp') { r.objs.push({ k, tx: x, ty: y, on: !!S.f['lamp:' + id] }); r.solid[x + ',' + y] = 1; }
    else if (k === 'chest') { const o = { k, tx: x, ty: y, loot: e[3], open: !!S.f[`c:${id}:${x},${y}`], hidden: e[4] === 'solved' && !r.solved }; r.objs.push(o); if (!o.hidden) r.solid[x + ',' + y] = 1; }
    else if (!quiet && !skip) r.foes.push(foe(k, x * T + 8, y * T + 8));
  }
  G.shots = []; G.drops = []; G.boss = null;
  if (def.boss) { const lensKey = 'lens:' + def.boss; if (!r.solved) { G.boss = makeBoss(def.boss); r.foes.push(G.boss); } else if (def.boss !== 'moth' && !S.f[lensKey]) G.drops.push({ k: 'lens', x: 160, y: 96, t: 0, keep: 1 }); }
  const g = paintGround(r, area, def.biome); r.ground = g.img; r.K = g.K;
  r.spark = []; for (let i = 0; i < 900 && r.spark.length < 46; i++) { const a = 4 + R(W - 12) | 0, b = R(H) | 0; if ([0, 3, 6].every(q => g.K[b * W + a + q] === 3) && g.K[Math.max(0, b - 7) * W + a] === 3) r.spark.push([a, b, R(200) | 0]); }
  $('place').textContent = def.name; bossBar(); music(def.boss && !r.solved ? 'boss' : def.song || A.song);
  if (over) { G.recent = G.recent.filter(q => q !== id); }
  hud();
}
const tile = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T), r = G.room; return tx < 0 || ty < 0 || tx > 19 || ty > 10 ? null : r.t[ty][tx]; };
function blocked(x, y, fly) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T), r = G.room; if (tx < 0 || ty < 0 || tx > 19 || ty > 10) return false;
  const q = r.t[ty][tx], k = tx + ',' + ty; if (fly) return q === '#' && r.area !== 'over';
  if ('T#bBpiLSG'.includes(q)) return true; if (q === '~' && !r.ice[k]) return true; if (r.solid[k]) return true;
  return r.blocks.some(b => x >= b.x && x < b.x + T && y >= b.y && y < b.y + T);
}
const boxHit = (x, y, w, t, b, fly) => blocked(x - w, y + t, fly) || blocked(x + w - .01, y + t, fly) || blocked(x - w, y + b, fly) || blocked(x + w - .01, y + b, fly) || (w > 8 && (blocked(x, y + t, fly) || blocked(x, y + b, fly)));
function move(e, dx, dy, w = 5, t = -1, b = 7, fly) {
  let ok = true; const stuck = boxHit(e.x, e.y, w, t, b, fly);
  if (dx && (stuck || !boxHit(e.x + dx, e.y, w, t, b, fly))) e.x += dx; else if (dx) ok = false;
  if (dy && (stuck || !boxHit(e.x, e.y + dy, w, t, b, fly))) e.y += dy; else if (dy) ok = false; return ok;
}

// ---------- Effects ----------
const puff = (x, y, col, n = 8, sp = 1.4, life = 22, g = 0) => { for (let i = 0; i < n; i++) { const a = R(6.28), v = R(.3, sp); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * R(.6, 1.2), col: Array.isArray(col) ? col[R(col.length) | 0] : col, s: R() < .4 ? 2 : 1, g }); } };
const ring = (x, y, r, col, life = 18) => G.parts.push({ ring: 1, x, y, r, col, t: 0, life });
const shake = n => { if (!still.matches) G.shake = Math.max(G.shake, n); };
const FIRE = [PAL.Y, PAL.O, PAL.R, PAL.W], ICE = [PAL.C, PAL.W, '#b9f3f5'];

// ---------- Foes ----------
const FOE = { murk: { hp: 2, dmg: 1, w: 6 }, crab: { hp: 3, dmg: 1, w: 6 }, flit: { hp: 1, dmg: 1, w: 5, fly: 1 }, spit: { hp: 3, dmg: 1, w: 6, still: 1 }, husk: { hp: 4, dmg: 1, w: 6 }, drowned: { hp: 4, dmg: 2, w: 5 }, wisp: { hp: 3, dmg: 1, w: 5, fly: 1 } };
const foe = (k, x, y) => ({ k, x, y, ...FOE[k], t: R(60) | 0, st: 0, z: 0, dir: 'd', vx: 0, vy: 0, kx: 0, ky: 0, inv: 0, cold: 0, hx: x, hy: y });
const toHero = (e, s) => { const d = dist(e, hero) || 1; return [(hero.x - e.x) / d * s, (hero.y - e.y) / d * s]; };
const shoot = (x, y, vx, vy, k, mine, life = 160) => G.shots.push({ x, y, vx, vy, k, mine, t: 0, life });
function foeMove(e, dx, dy) { const nx = clamp(e.x + dx, 10, W - 10) - e.x, ny = clamp(e.y + dy, 10, H - 10) - e.y; return move(e, nx, ny, e.fly ? 4 : 5, e.fly ? -3 : -1, e.fly ? 3 : 7, e.fly) && nx === dx && ny === dy; }
function foeStep(e) {
  if (e.inv > 0) e.inv--; if (e.kt > 0) { e.kt--; if (!e.still) foeMove(e, e.kx, e.ky); return; } if (e.cold > 0) { e.cold--; e.z = Math.max(0, e.z - .5); return; } e.t++; const d = dist(e, hero);
  if (e.k === 'murk') {
    if (!e.st && e.t > 50) { e.st = 1; e.t = 0; const [a, b] = d < 110 ? toHero(e, 1.05) : [Math.cos(R(6.28)), Math.sin(R(6.28))]; e.vx = a; e.vy = b; } else if (e.st) { foeMove(e, e.vx, e.vy); e.z = Math.sin(e.t / 26 * Math.PI) * 9; if (e.t >= 26) { e.st = 0; e.z = 0; e.t = R(-15, 12) | 0; } }
  } else if (e.k === 'crab') {
    if (e.st === 0) { if (!foeMove(e, e.vx || (e.vx = R() < .5 ? .6 : -.6), Math.sin(e.t / 30) * .25)) e.vx = -e.vx; if (Math.abs(e.y - hero.y) < 10 && d < 130 && e.t > 60) { e.st = 1; e.t = 0; } } else if (e.st === 1) { if (e.t > 22) { e.st = 2; e.t = 0; e.vx = Math.sign(hero.x - e.x) * 2.1; } } else if (!foeMove(e, e.vx, 0) || e.t > 42) { e.st = 0; e.t = 0; e.vx = Math.sign(e.vx) * .6; }
  } else if (e.k === 'flit') { const [a, b] = d < 130 ? toHero(e, .55) : [0, 0]; foeMove(e, a + Math.cos(e.t / 17) * .95, b + Math.sin(e.t / 13) * .95); e.z = 6 + Math.sin(e.t / 8) * 2; }
  else if (e.k === 'spit') { if (e.t > 105 && d < 170) { e.st = 1; if (e.t > 130) { const [a, b] = toHero(e, 1.45); shoot(e.x, e.y - 2, a, b, 'seed'); e.t = 0; e.st = 0; sfx('pick'); } } }
  else if (e.k === 'husk') { if (e.t % 34 === 0 || !e.vx && !e.vy) { const dx = hero.x - e.x, dy = hero.y - e.y; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; if (d > 150) e.dir = 'udlr'[R(4) | 0]; [e.vx, e.vy] = DIR[e.dir].map(v => v * .5); } if (!foeMove(e, e.vx, e.vy)) { const q = DIR[e.dir][0] ? [0, Math.sign(hero.y - e.y) * .5] : [Math.sign(hero.x - e.x) * .5, 0]; foeMove(e, q[0], q[1]); } }
  else if (e.k === 'drowned') { if (e.st === 0) { if (d < 120) { const [a, b] = toHero(e, .5); if (!foeMove(e, a, b)) foeMove(e, b, a); } else foeMove(e, Math.cos(e.t / 50) * .3, Math.sin(e.t / 70) * .3); if (d < 46 && e.t > 50) { e.st = 1; e.t = 0; } } else if (e.st === 1) { if (e.t > 24) { e.st = 2; e.t = 0; [e.vx, e.vy] = toHero(e, 2.1); } } else { foeMove(e, e.vx, e.vy); if (e.t > 17) { e.st = 0; e.t = 0; } } }
  else if (e.k === 'wisp') { const a = Math.atan2(e.y - hero.y, e.x - hero.x) + .012, q = d < 150 ? 68 : 0; if (q) { const gx = hero.x + Math.cos(a) * q - e.x, gy = hero.y + Math.sin(a) * q - e.y, m = Math.hypot(gx, gy) || 1; foeMove(e, gx / m * .75, gy / m * .75); } e.z = 4 + Math.sin(e.t / 14) * 3; if (e.t > 130 && q) { e.st = 1; if (e.t > 155) { const [u, v] = toHero(e, 1.2); shoot(e.x, e.y - 4, u, v, 'orb'); e.t = 0; e.st = 0; } } }
}
function hurtFoe(e, n, fx, fy, how) {
  if (e.inv > 0 || e.dead) return false; const [dx, dy] = (() => { const d = Math.hypot(e.x - fx, e.y - fy) || 1; return [(e.x - fx) / d, (e.y - fy) / d]; })();
  if (e.boss) return hurtBoss(e, n, how, dx, dy);
  if (e.k === 'husk' && !e.cold && how !== 'flare') { const [a, b] = DIR[e.dir]; if (-dx * a + -dy * b > .5) { sfx('tink'); e.inv = 12; puff(e.x - dx * 8, e.y - dy * 8, [PAL.W, PAL.C], 5, 1); if (how === 'pole') knock(hero, -dx, -dy, 2, 7); return true; } }
  e.hp -= e.cold ? n * 2 : n; e.inv = 14; e.kt = 9; e.kx = dx * 2.3; e.ky = dy * 2.3; e.cold = 0; sfx('hit'); G.stop = 3; puff(e.x, e.y - e.z, [PAL.W, PAL.P], 6); if (e.k === 'crab' || e.k === 'drowned') { e.st = 0; e.t = 0; } if (e.hp <= 0) killFoe(e); return true;
}
function killFoe(e) { e.dead = 1; sfx('kill'); puff(e.x, e.y - e.z, [PAL.p, PAL.P, PAL.C, PAL.W], 16, 2, 30); ring(e.x, e.y, 16, PAL.W); const r = R(); if (r < .3) drop(S.hp < S.max ? 'flame' : 'shell', e.x, e.y); else if (r < .5) drop('orb', e.x, e.y); else if (r < .8) drop('shell', e.x, e.y); }
const drop = (k, x, y) => G.drops.push({ k, x: clamp(x, 14, W - 14), y: clamp(y, 14, H - 14), t: 0 });
const knock = (e, dx, dy, f, t) => { e.kx = dx * f; e.ky = dy * f; e.kt = t; };

// ---------- Bosses ----------
const BNAME = { clamber: 'Old Clamber', grumble: 'Grumblestump', moth: 'Mother Gloam' };
const makeBoss = k => ({ boss: 1, k, x: 160, y: k === 'moth' ? 74 : 72, hp: { clamber: 20, grumble: 22, moth: 30 }[k], mhp: { clamber: 20, grumble: 22, moth: 30 }[k], dmg: k === 'clamber' ? 2 : 1, w: { clamber: 22, grumble: 21, moth: 10 }[k], t: -40, st: 'idle', inv: 0, z: k === 'moth' ? 18 : 0, spikes: [], n: 0 });
function hurtBoss(e, n, how, dx, dy) {
  const open = e.k === 'clamber' ? e.st === 'out' : e.k === 'grumble' ? e.brittle > 0 : e.st === 'perch';
  if (!open) { if (e.k === 'clamber' && how === 'ember') { e.st = 'out'; e.t = 0; e.inv = 10; sfx('hit'); puff(e.x, e.y - 14, FIRE, 24, 2.4, 34); shake(5); return true; } if (e.k === 'moth') return false; e.inv = 12; sfx('tink'); puff(e.x - dx * 20, e.y - dy * 14, [PAL.W, PAL.Y], 5); if (how === 'pole') knock(hero, -dx, -dy, 2.2, 8); return true; }
  e.hp -= n; e.inv = 16; e.fl = 6; sfx('hit'); G.stop = 4; shake(2); puff(e.x, e.y, [PAL.W, PAL.M, PAL.O], 10, 2); bossBar(); if (e.hp <= 0) bossDie(e); return true;
}
function bossDie(e) { e.dying = 1; e.t = 0; e.st = 'die'; G.shots = []; e.spikes = []; music(null); G.room.foes.forEach(f => { if (!f.boss) killFoe(f); }); }
function bossStep(e) {
  if (e.inv > 0) e.inv--; if (e.fl > 0) e.fl--; e.t++; const low = e.hp < e.mhp / 2;
  if (e.dying) { if (e.t % 7 === 0) { puff(e.x + R(-24, 24), e.y + R(-24, 20), [PAL.W, PAL.C, PAL.P, PAL.Y], 14, 2.2, 30); sfx('smash'); shake(4); } if (e.t > 110) { e.dead = 1; sfx('boom'); G.flash = 20; G.boss = null; bossBar(); solve(true); if (e.k === 'moth') ending(); else { G.drops.push({ k: 'lens', x: e.x, y: clamp(e.y + 14, 60, 130), t: 0, keep: 1 }); music('deep'); } } return; }
  if (e.k === 'clamber') {
    const sp = low ? 1.05 : .7;
    if (e.st === 'idle') { e.x = clamp(e.x + Math.sign(hero.x - e.x) * sp * (Math.abs(hero.x - e.x) > 3 ? 1 : 0), 44, W - 44); e.y = clamp(e.y + Math.sign(hero.y - 34 - e.y) * .25, 62, 122); if (e.t > (low ? 70 : 105)) { e.t = 0; e.st = e.n++ % 2 ? 'spit' : 'wind'; } }
    else if (e.st === 'spit') { if (e.t === 20 || (low && e.t === 38)) { for (let i = -2; i <= 2; i++) { const a = Math.atan2(hero.y - e.y, hero.x - e.x) + i * .34; shoot(e.x, e.y + 6, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 'barn'); } sfx('push'); } if (e.t > 50) { e.st = 'idle'; e.t = 0; } }
    else if (e.st === 'wind') { if (e.t > 34) { const d = dist(e, hero) || 1; e.vx = (hero.x - e.x) / d * (low ? 3.1 : 2.6); e.vy = (hero.y - e.y) / d * (low ? 3.1 : 2.6); e.st = 'charge'; e.t = 0; sfx('dash'); } }
    else if (e.st === 'charge') { e.x += e.vx; e.y += e.vy; if (e.x < 42 || e.x > W - 42 || e.y < 58 || e.y > 132) { e.x = clamp(e.x, 42, W - 42); e.y = clamp(e.y, 58, 132); shake(7); sfx('boom'); e.st = 'daze'; e.t = 0; puff(e.x, e.y + 14, ['#a87955', PAL.L], 14, 2); if (low && G.room.foes.length < 3) { const m = foe('murk', R(60, 260), 60); G.room.foes.push(m); puff(m.x, m.y, PAL.P, 10); } } }
    else if (e.st === 'daze') { if (e.t > 45) { e.st = 'idle'; e.t = 0; } } else if (e.st === 'out') { if (e.t > (low ? 135 : 170)) { e.st = 'idle'; e.t = 30; } }
  } else if (e.k === 'grumble') {
    if (e.brittle > 0) { e.brittle--; if (!e.brittle) { sfx('push'); puff(e.x, e.y, '#f0b445', 20, 2); e.t = 0; e.st = 'idle'; } }
    else if (e.st === 'idle' && e.t > (low ? 44 : 70)) { e.t = 0; e.st = e.n++ % 2 ? 'seeds' : 'roots'; if (e.st === 'roots') { e.spikes = [[hero.x, hero.y]]; for (let i = 0; i < (low ? 8 : 5); i++) e.spikes.push([clamp(hero.x + R(-75, 75), 26, W - 26), clamp(hero.y + R(-45, 45), 42, 150)]); sfx('push'); } }
    else if (e.st === 'roots') { if (e.t === 42) { sfx('smash'); shake(4); e.spikes.forEach(s => puff(s[0], s[1], '#7f583f', 6)); } if (e.t > 42 && e.t < 70 && e.spikes.some(s => Math.hypot(s[0] - hero.x, s[1] - hero.y - 3) < 10)) hurt(2, e.x, e.y); if (e.t > 74) { e.spikes = []; if (e.t > 84 && low && e.n % 3 === 0 && G.room.foes.length < 3) G.room.foes.push(foe('flit', e.x - 30, e.y), foe('flit', e.x + 30, e.y)); if (e.t > 84) { e.st = 'idle'; e.t = 0; } } }
    else if (e.st === 'seeds') { if (e.t % 16 === 0 && e.t < (low ? 82 : 60)) { const a = Math.atan2(hero.y - e.y, hero.x - e.x); for (const q of low ? [-.3, .3] : [0]) shoot(e.x, e.y + 12, Math.cos(a + q) * 1.7, Math.sin(a + q) * 1.7, 'seed'); sfx('pick'); } if (e.t > 95) { e.st = 'idle'; e.t = 0; } }
  } else {
    const lit = Object.keys(G.room.lit), sp = low ? 1.5 : 1.1; e.a = (e.a || 0) + .013 * sp;
    const go = (x, y, s) => { const d = Math.hypot(x - e.x, y - e.y); if (d > s) { e.x += (x - e.x) / d * s; e.y += (y - e.y) / d * s; } return d <= s + .5; };
    if (e.st !== 'perch') e.z += (18 - e.z) * .05;
    if (lit.length && ['idle', 'dust', 'dive', 'aim'].includes(e.st)) { e.st = 'lure'; e.goal = lit[0].split(',').map(Number); e.t = 0; }
    if (e.st === 'idle') { go(160 + Math.cos(e.a) * 96, 84 + Math.sin(e.a * 2) * 34, 1.9 * sp); if (e.t > (low ? 80 : 115)) { e.t = 0; e.st = e.n++ % 2 ? 'aim' : 'dust'; } }
    else if (e.st === 'dust') { if (e.t === 24 || (low && e.t === 46)) { const n = low ? 12 : 9; for (let i = 0; i < n; i++) shoot(e.x, e.y - 6, Math.cos(i / n * 6.283 + e.t) * 1.25, Math.sin(i / n * 6.283 + e.t) * 1.25, 'dust'); sfx('dash'); } if (e.t > 66) { e.st = 'idle'; e.t = 0; } }
    else if (e.st === 'aim') { if (e.t > 32) { e.st = 'dive'; e.t = 0; e.gx = hero.x; e.gy = hero.y; sfx('dash'); } }
    else if (e.st === 'dive') { e.z += (2 - e.z) * .2; if (go(e.gx, e.gy, 3.1 * sp) || e.t > 60) { e.st = 'idle'; e.t = 0; if (low && G.room.foes.length < 4) G.room.foes.push(foe('flit', e.x, e.y)); } }
    else if (e.st === 'lure') { if (go(e.goal[0] * T + 8, e.goal[1] * T + 6, 2.3 * sp)) { e.st = 'perch'; e.t = 0; e.ex = 0; } else if (!G.room.lit[e.goal]) { e.st = 'idle'; e.t = 0; } }
    else if (e.st === 'perch') { e.z += (4 - e.z) * .2; if (e.t > (low ? 125 : 160) + e.ex) { delete G.room.lit[e.goal]; puff(e.x, e.y, [PAL.l, PAL.p], 16, 1.6); sfx('swing'); e.st = 'dust'; e.t = 0; } }
  }
  const danger = e.k === 'clamber' ? e.st !== 'out' : e.k === 'moth' ? e.st === 'dive' : !e.brittle;
  if (danger && Math.abs(e.x - hero.x) < e.w + 3 && Math.abs(e.y + (e.k === 'moth' ? 0 : 4) - hero.y) < (e.k === 'moth' ? 12 : e.k === 'grumble' ? 24 : 18)) hurt(e.dmg, e.x, e.y);
}
function bossBar() { const b = G.boss; $('boss').hidden = !b; if (b) { $('bossname').textContent = BNAME[b.k]; $('bossfill').style.width = clamp(b.hp / b.mhp * 100, 0, 100) + '%'; } }

// ---------- Hero ----------
function hurt(n, fx, fy) {
  if (hero.inv > 0 || hero.dash > 0 || G.mode !== 'play') return; if (S.f.coat && n > 1) n = 1; else if (S.f.coat && (hero.soak = !hero.soak)) { hero.inv = 40; sfx('tink'); return; }
  S.hp -= n; hero.inv = 62; hero.hold = 0; const d = Math.hypot(hero.x - fx, hero.y - fy) || 1; knock(hero, (hero.x - fx) / d, (hero.y - fy) / d, 2.6, 9); sfx('hurt'); shake(4); G.stop = 4; puff(hero.x, hero.y, FIRE, 9); hud(); if (S.hp <= 0) fall();
}
function fall() {
  if (S.tonic) { S.tonic = 0; S.hp = S.max; hero.inv = 120; sfx('get'); ring(hero.x, hero.y, 60, PAL.Y, 30); puff(hero.x, hero.y, FIRE, 40, 3, 50); toast('The ember tonic rekindles you'); hud(); return; }
  S.hp = 0; S.falls++; G.mode = 'dead'; music(null); sfx('die'); puff(hero.x, hero.y, FIRE, 30, 2, 60); setTimeout(() => { $('dead').hidden = false; $('retry').focus(); }, 900);
}
function retry() { $('dead').hidden = true; const c = G.cp || S; S.hp = S.max; S.glow = S.gmax; warp(c.area, c.rx, c.ry, c.x, c.y, c.dir, true); }
function interact() {
  const [dx, dy] = DIR[hero.dir]; let best = null, bd = 1e9;
  for (const o of G.room.objs) { if (o.hidden || o.k === 'struct' && !o.art.startsWith('house') || o.k === 'lamp') continue; const ox = o.k === 'struct' ? (o.tx + o.w / 2) * T : o.tx * T + 8, oy = o.k === 'struct' ? (o.ty + o.h) * T - 8 : o.ty * T + 8, a = ox - hero.x, b = oy - hero.y - 2, d = Math.hypot(a, b); if (d < (o.k === 'struct' ? 17 : 22) && (a * dx + b * dy > d * .4 || (o.k === 'npc' && d < 20)) && d < bd) { best = o; bd = d; } }
  return best;
}
function useObj(o) {
  if (o.k === 'npc') { if (o.id === 'pelican') return openShop(); const r = talkTo(o.id, S); if (Array.isArray(r)) say(r, NAMES[o.id], () => save()); else say(r.lines, NAMES[o.id], () => gain(r.loot)); }
  else if (o.k === 'sign') say([o.text], 'Sign'); else if (o.k === 'struct') say([o.art === 'house:coral' ? "Oda's cottage. It smells of lamp oil and toast." : 'Someone has chalked "OUT, LOOKING FOR CANDLES" on the door.'], 'Door');
  else if (o.k === 'chest') { if (o.open) return false; o.open = true; S.f[`c:${G.room.id}:${o.tx},${o.ty}`] = 1; sfx('unlock'); puff(o.tx * T + 8, o.ty * T + 4, [PAL.Y, PAL.W], 14); gain(o.loot); } return true;
}
function gain(k, cb) {
  const [art, name, text] = LOOT[k]; if (k === 'key') S.keys[S.area]++; if (k === 'bigkey') S.f['big:' + S.area] = 1; if (k === 'shells25') S.shells += 25; if (k === 'shells40') S.shells += 40; if (k === 'candle') { S.max += 2; S.hp = S.max; } if (k === 'glass') { S.gmax += 4; S.glow = S.gmax; } if (k === 'tonic') S.tonic = 1; if (k === 'coat' || k === 'cap') S.f[k] = 1;
  if (k === 'ember' || k === 'chime') { S.items.push(k); S.sel = S.items.length - 1; S.glow = S.gmax; } let t = text; if (k === 'lens') { S.lens++; S.max += 2; S.hp = S.max; S.glow = S.gmax; t = (S.lens === 1 ? 'One of three. It is warm, and it hums.' : 'Two of three. They pull towards each other, and towards the lighthouse.') + ' You can also carry one more flame.'; }
  sfx('get'); G.show = { art, x: hero.x, y: hero.y - 20 }; ring(hero.x, hero.y - 16, 44, PAL.Y, 40); hud(); save(); say([t], name, () => { G.show = null; if (cb) cb(); });
}
function solve(quiet) {
  const r = G.room; if (r.solved) return; r.solved = true; S.f['s:' + r.id] = 1; if (!quiet) sfx('solve');
  for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) if (r.t[y][x] === 'S') { r.t[y][x] = '.'; puff(x * T + 8, y * T + 8, [PAL.L, PAL.l], 8); }
  for (const o of r.objs) if (o.hidden) { o.hidden = false; r.solid[o.tx + ',' + o.ty] = 1; puff(o.tx * T + 8, o.ty * T + 8, [PAL.Y, PAL.W], 22, 2, 34); ring(o.tx * T + 8, o.ty * T + 8, 24, PAL.Y); if (Math.abs(hero.x - o.tx * T - 8) < 13 && Math.abs(hero.y + 3 - o.ty * T - 8) < 12) hero.y = o.ty * T + 24; } save();
}
function lightAt(tx, ty) { const r = G.room, k = tx + ',' + ty; if (r.lit[k]) return; r.lit[k] = 1; sfx('light'); puff(tx * T + 8, ty * T + 2, FIRE, 16, 1.8, 30); if (r.def.solve === 'fire' && !r.solved) { if (r.def.timed && !r.fireT) r.fireT = r.def.timed; let all = true; r.t.forEach((l, y) => l.forEach((q, x) => { if (q === 'i' && !r.lit[x + ',' + y]) all = false; })); if (all) solve(); } }
function burn(tx, ty) { const r = G.room, q = r.t[ty] && r.t[ty][tx]; if (q === 'B') { r.t[ty][tx] = '.'; S.f[`b:${r.id}:${tx},${ty}`] = 1; r.burn.push([tx, ty, 0]); sfx('ember'); } else if (q === '"') { r.t[ty][tx] = '.'; puff(tx * T + 8, ty * T + 8, FIRE, 10); } }
function cutAt(tx, ty) { const r = G.room, q = r.t[ty] && r.t[ty][tx]; if (!q || !'"bp'.includes(q)) return; r.t[ty][tx] = '.'; const x = tx * T + 8, y = ty * T + 8; if (q === 'p') { sfx('smash'); puff(x, y, ['#b06a48', '#d8926a', PAL.C], 12, 1.6, 24, .06); } else { sfx('cut'); puff(x, y, ['#4f9a5b', '#8bc36d', '#35754f'], 10, 1.5, 24, .04); } const c = R(); if (q === '"' ? c < .22 : c < .65) drop(R() < .42 && S.hp < S.max ? 'flame' : R() < .5 ? 'orb' : 'shell', x, y); }
function swingHit() {
  const [dx, dy] = DIR[hero.dir], r = G.room, hx = hero.x + dx * 15, hy = hero.y + 1 + dy * 15;
  for (const [a, b] of [[0, 0], [dy * 9, dx * 9], [-dy * 9, -dx * 9], [-dx * 6, -dy * 6]]) cutAt(Math.floor((hx + a) / T), Math.floor((hy + b) / T));
  for (const e of r.foes) { const w = (e.boss ? e.w : 7) + 12, h = e.boss ? (e.k === 'moth' ? 22 : 30) : 19; if (e.k === 'moth' && e.st !== 'perch') continue; if (Math.abs(e.x - hx) < w && Math.abs(e.y - hy) < h) hurtFoe(e, S.f.cap ? 2 : 1, hero.x, hero.y, 'pole'); }
  for (const s of G.shots) if (!s.mine && (s.k === 'seed' || s.k === 'barn') && Math.hypot(s.x - hx, s.y - hy) < 17) { s.mine = 1; s.vx = dx * 2.8 || s.vx * -.3; s.vy = dy * 2.8 || s.vy * -.3; s.t = 0; sfx('tink'); puff(s.x, s.y, PAL.W, 5); }
}
function flare() { sfx('flare'); shake(3); ring(hero.x, hero.y, 42, PAL.Y, 20); ring(hero.x, hero.y, 34, PAL.W, 14); puff(hero.x, hero.y, FIRE, 26, 3, 26); const tx = Math.floor(hero.x / T), ty = Math.floor(hero.y / T); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) < 2.3) cutAt(tx + i, ty + j); for (const e of G.room.foes) if (dist(e, hero) < 40 + (e.boss ? e.w : 4)) hurtFoe(e, S.f.cap ? 3 : 2, hero.x, hero.y, 'flare'); }
function useItem() {
  const it = S.items[S.sel]; if (!it) return; const cost = it === 'ember' ? 1 : 2; if (S.glow < cost) { sfx('nope'); $('glow').classList.remove('low'); void $('glow').offsetWidth; $('glow').classList.add('low'); return; } S.glow -= cost; hud(); hero.cast = 14;
  if (it === 'ember') { const [dx, dy] = DIR[hero.dir]; shoot(hero.x + dx * 8, hero.y + dy * 8, dx * 2.7, dy * 2.7, 'ember', 1, 42); sfx('ember'); }
  else { sfx('chime'); ring(hero.x, hero.y, 66, PAL.C, 26); ring(hero.x, hero.y, 50, PAL.W, 20); puff(hero.x, hero.y, ICE, 30, 3.2, 34); const r = G.room;
    for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) if (r.t[y][x] === '~' && Math.hypot(x * T + 8 - hero.x, y * T + 8 - hero.y) < 68) r.ice[x + ',' + y] = 420;
    for (const e of r.foes) if (dist(e, hero) < 66 + (e.boss ? 14 : 0)) { if (!e.boss) e.cold = 200; else if (e.k === 'grumble' && !e.dying) { if (!e.brittle) { e.brittle = 170; e.spikes = []; e.st = 'idle'; sfx('tink'); puff(e.x, e.y, ICE, 24, 2.4); } } else if (e.k === 'moth' && e.st === 'perch' && !e.ex) e.ex = 90; } }
}
function heroStep() {
  if (hero.inv > 0) hero.inv--; if (hero.dcd > 0) hero.dcd--; if (hero.cast > 0) hero.cast--; if (S.glow < S.gmax && G.t % 78 === 0) { S.glow++; hud(); }
  let mx = (down.r ? 1 : 0) - (down.l ? 1 : 0) + stick.x, my = (down.d ? 1 : 0) - (down.u ? 1 : 0) + stick.y; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  if (hit.swap && S.items.length > 1) { S.sel = (S.sel + 1) % S.items.length; sfx('pick'); hud(); }
  if (hit.map) return openMap(); if (hit.pause) return openPause();
  const o = interact(); G.near = o && !(o.k === 'chest' && o.open) ? o : null;
  if (G.near && G.t < (G.hush || 0)) hit.atk = hit.use = 0; if ((hit.use || (hit.atk && !hero.swing)) && G.near) { hit.atk = 0; hero.hold = 0; down.atk = 0; if (useObj(G.near)) return; }
  if (hero.kt > 0) { hero.kt--; move(hero, hero.kx, 0); move(hero, 0, hero.ky); }
  else if (hero.dash > 0) { hero.dash--; move(hero, hero.vx, 0); move(hero, 0, hero.vy); if (hero.dash % 3 === 0) G.parts.push({ ghost: 1, x: hero.x, y: hero.y, t: 0, life: 12, img: ART.hero[hero.dir][0] }); }
  else {
    if (hit.dash && !hero.dcd && !hero.swing) { hero.dash = 11; hero.dcd = 34; const [a, b] = m > .3 ? [mx / Math.min(1, m), my / Math.min(1, m)] : DIR[hero.dir]; hero.vx = a * 3.1; hero.vy = b * 3.1; sfx('dash'); puff(hero.x, hero.y + 6, '#d9cdb5', 6, .8); }
    if (hit.item && !hero.swing) useItem();
    if (hit.atk && !hero.swing) { hero.swing = 15; hero.hold = 0; sfx('swing'); }
    if (hero.swing > 0) { hero.swing--; if (hero.swing === 11 || hero.swing === 8) swingHit(); }
    else if (down.atk) { hero.hold++; if (hero.hold === 38) sfx('charge'); if (hero.hold > 38 && G.t % 4 === 0) puff(hero.x, hero.y, FIRE, 1, .7, 18); } else { if (hero.hold > 38) flare(); hero.hold = 0; }
    if (m > .25 && !(hero.swing > 5)) {
      if (!hero.hold || hero.hold < 6) hero.dir = Math.abs(mx) > Math.abs(my) + .05 ? (mx > 0 ? 'r' : 'l') : Math.abs(my) > Math.abs(mx) + .05 ? (my > 0 ? 'd' : 'u') : (mx > 0 && hero.dir === 'r') || (mx < 0 && hero.dir === 'l') || (my > 0 && hero.dir === 'd') || (my < 0 && hero.dir === 'u') ? hero.dir : mx > 0 ? 'r' : 'l';
      const sp = (hero.hold > 10 ? .85 : 1.38) * (tile(hero.x, hero.y + 5) === '"' ? .8 : 1); hero.walk += sp; const ax = hero.x, ay = hero.y; move(hero, mx * sp, 0); move(hero, 0, my * sp);
      // slide round corners when only just clipping one
      const one = Math.abs(mx) < .3 ? 'y' : Math.abs(my) < .3 ? 'x' : ''; if (one === 'y' && hero.y === ay) for (const s of [-1, 1]) if (!boxHit(hero.x + s * 6, hero.y + Math.sign(my) * 2, 5, -1, 7)) { move(hero, s * .9, 0); break; } if (one === 'x' && hero.x === ax) for (const s of [-1, 1]) if (!boxHit(hero.x + Math.sign(mx) * 2, hero.y + s * 6, 5, -1, 7)) { move(hero, 0, s * .9); break; }
      if (one && Math.hypot(hero.x - ax, hero.y - ay) < .5) lean(); else hero.push = 0;
    } else { hero.walk = 0; hero.push = 0; }
  }
  const r = G.room, tx = Math.floor(hero.x / T), ty = Math.floor((hero.y + 4) / T), k = tx + ',' + ty, q = tile(hero.x, hero.y + 4);
  if (q === '~') { if (!r.ice[k]) { sfx('splash'); puff(hero.x, hero.y, ['#d5f2ea', '#5fbfc2'], 20, 2, 30); [hero.x, hero.y] = hero.safe; hero.inv = 0; hero.kt = 0; hurt(1, hero.x, hero.y); hero.kt = 0; } } else if (q && !boxHit(hero.x, hero.y, 5, -1, 7) && q !== '^') hero.safe = [hero.x, hero.y];
  if (q === '^' && spikesUp()) hurt(1, tx * T + 8, ty * T + 8);
  if (r.doors[k] && hero.kt <= 0) { const to = r.doors[k]; if (to === 'lh' && S.lens < 2) { hero.y += 4; if (boxHit(hero.x, hero.y, 5, -1, 7)) hero.y -= 2; return say(['The door has no handle, only two empty sockets, each the shape of broken glass.', S.lens ? 'The piece you carry fits one. The other stays dark.' : 'Nothing you have fits.'], 'Lighthouse door'); } const A = AREAS[to], [a, b] = A.entry.split(',').map(Number); sfx('door'); return warp(to, a, b, 160, 140, 'u'); }
  edges();
}
const spikesUp = () => (G.t % 150) > 72;
function lean() {
  const [dx, dy] = DIR[hero.dir], tx = Math.floor((hero.x + dx * 10) / T), ty = Math.floor((hero.y + 3 + dy * 9) / T), r = G.room, q = r.t[ty] && r.t[ty][tx]; hero.push++;
  if ('LG'.includes(q) && q && hero.push > 5) { hero.push = 0; const big = q === 'G'; if (big ? S.f['big:' + S.area] : S.keys[S.area] > 0) { if (!big) S.keys[S.area]--; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (r.t[ty + j] && r.t[ty + j][tx + i] === q) { r.t[ty + j][tx + i] = '.'; S.f[`l:${r.id}:${tx + i},${ty + j}`] = 1; puff((tx + i) * T + 8, (ty + j) * T + 8, [PAL.Y, PAL.N], 10); } sfx('unlock'); hud(); save(); } else if (!G.said || G.t - G.said > 200) { G.said = G.t; toast(big ? 'The great door wants the great key.' : 'Locked. There must be a key nearby.'); sfx('nope'); } }
  const b = r.blocks.find(b => b.tx === tx && b.ty === ty && !b.mv); if (b && hero.push > 14 && !r.solved) { const nx = tx + dx, ny = ty + dy, n = r.t[ny] && r.t[ny][nx]; if (n && '.x'.includes(n) && !r.solid[nx + ',' + ny] && !r.blocks.some(c => c.tx === nx && c.ty === ny) && nx > 0 && nx < 19 && ny > 1 && ny < 10) { b.tx = nx; b.ty = ny; b.mv = 16; b.dx = dx; b.dy = dy; sfx('push'); } hero.push = 0; }
}
function edges() {
  let dx = 0, dy = 0; if (hero.x < 5) dx = -1; else if (hero.x > W - 5) dx = 1; else if (hero.y < 2) dy = -1; else if (hero.y > H - 7) dy = 1; if (!dx && !dy) return;
  const A = AREAS[S.area], nx = S.rx + dx, ny = S.ry + dy, n = A.rooms[nx + ',' + ny];
  const stay = () => { hero.x = clamp(hero.x, 5, W - 5); hero.y = clamp(hero.y, 2, H - 7); };
  if (!n) { if (dy > 0 && A.entry === S.rx + ',' + S.ry) { const [a, b, x, y] = A.out; sfx('door'); return warp('over', a, b, x * T, y * T + 8, 'd'); } return stay(); }
  const tx = clamp(Math.floor(hero.x / T), 0, 19), ty = clamp(Math.floor((hero.y + 3) / T), 0, 10), q = dx ? n.m[ty][dx > 0 ? 0 : 19] : n.m[dy > 0 ? 0 : 10][tx]; if ('T#~'.includes(q)) return stay(); slide(dx, dy);
}
function snap() { const c = mk(W, H); ctxOf(c).drawImage(cv, 0, 0); return c; }
function slide(dx, dy) {
  render(true); const a = snap(), ox = hero.x, oy = hero.y, dun = S.area !== 'over'; if (S.area === 'over') { const id = G.room.id; if (!G.room.foes.length) { G.recent.push(id); if (G.recent.length > 4) G.recent.shift(); } }
  loadRoom(S.area, S.rx + dx, S.ry + dy); hero.x = dx > 0 ? (dun ? 25 : 7) : dx < 0 ? W - (dun ? 25 : 7) : hero.x; hero.y = dy > 0 ? (dun ? 40 : 4) : dy < 0 ? H - (dun ? 28 : 9) : hero.y; hero.kt = 0; hero.dash = 0; hero.swing = 0; G.parts = [];
  clearNear(); render(true); G.slide = { a, b: snap(), dx, dy, t: 0, ox, oy }; G.mode = 'slide'; checkpoint();
}
function clearNear() { for (const e of G.room.foes) if (!e.boss && dist(e, hero) < 44) { const d = dist(e, hero) || 1; let x = hero.x + (e.x - hero.x) / d * 60, y = hero.y + (e.y - hero.y) / d * 60; if (x > 20 && x < W - 20 && y > 36 && y < H - 24 && !boxHit(x, y, 5, -1, 7)) { e.x = x; e.y = y; } } }
function checkpoint() { hero.safe = [hero.x, hero.y]; S.x = hero.x; S.y = hero.y; S.dir = hero.dir; if (!G.room.def.boss) G.cp = { area: S.area, rx: S.rx, ry: S.ry, x: hero.x, y: hero.y, dir: hero.dir }; save(); if (G.cp && G.room.def.boss) Object.assign(hotSave, G.cp), (() => { try { localStorage.setItem(KEYNAME, JSON.stringify(hotSave)); } catch (e) {} })(); }
function warp(area, rx, ry, x, y, dir, fast) { G.mode = 'iris'; G.iris = { t: fast ? 26 : 0, cb: () => { loadRoom(area, rx, ry); hero.x = x; hero.y = y; hero.dir = dir || 'd'; hero.kt = hero.dash = hero.swing = hero.hold = 0; hero.inv = 40; G.parts = []; clearNear(); checkpoint(); } }; }
function ending() {
  setTimeout(() => { sfx('win'); say(['The third piece turns in the air and drops into place.', 'For a moment nothing happens. Then the Great Lamp takes your ember and makes it enormous.'], 'The Great Lamp', () => { S.f.won = 1; S.lens = 3; S.hp = S.max; G.flash = 60; save(); warp('over', 3, 0, 160, 146, 'd'); setTimeout(() => { sfx('win'); openPanel('end'); const m = Math.floor(S.time / 3600), s = Math.floor(S.time / 60) % 60; $('stats').innerHTML = [['Time', `${m}m ${String(s).padStart(2, '0')}s`], ['Lamps lit', `${lampCount(S)} of 11`], ['Flames', S.max / 2], ['Times rekindled', S.falls]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); }, 2200); }); }, 700);
}

// ---------- Step ----------
function step() {
  G.t++; pollPad();
  if (G.mode === 'title') return; if (panelOpen()) { clearHits(); return; }
  if (G.mode === 'dialog') { dlgStep(); partsStep(); clearHits(); return; }
  if (G.mode === 'slide') { if (++G.slide.t >= 26) { G.mode = 'play'; G.slide = null; } clearHits(); return; }
  if (G.mode === 'iris') { const i = G.iris; i.t++; if (i.t === 27) i.cb(); if (i.t > 54) { G.mode = 'play'; G.iris = null; } clearHits(); return; }
  if (G.mode === 'dead') { partsStep(); clearHits(); return; }
  if (G.stop > 0) { G.stop--; return; } S.time++; if (G.flash > 0) G.flash--; const r = G.room;
  heroStep(); if (G.mode !== 'play') { clearHits(); return; }
  for (const e of r.foes) { if (e.boss) bossStep(e); else { foeStep(e); if (!e.dead && !e.cold && Math.abs(e.x - hero.x) < e.w + 4 && Math.abs(e.y - hero.y - 1) < e.w + 4 && e.z < 14) hurt(e.dmg, e.x, e.y); } if (G.mode !== 'play') break; }
  r.foes = r.foes.filter(e => !e.dead); if (r.def.solve === 'clear' && !r.solved && !r.foes.length && G.t - r.entered > 30) solve();
  shotsStep(); dropsStep(); partsStep();
  for (const k in r.ice) if (--r.ice[k] <= 0) delete r.ice[k];
  for (const b of r.blocks) if (b.mv) { b.mv--; b.x += b.dx; b.y += b.dy; if (!b.mv) { b.x = b.tx * T; b.y = b.ty * T; if (r.plates.some(p => p[0] === b.tx && p[1] === b.ty)) sfx('tink'); if (r.def.solve === 'plates' && r.plates.every(p => r.blocks.some(c => c.tx === p[0] && c.ty === p[1]))) solve(); } }
  for (const b of r.burn) { b[2]++; if (b[2] % 5 === 0) puff(b[0] * T + R(16), b[1] * T + R(16), FIRE, 2, .8, 26, -.03); if (b[2] === 13) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) burn(b[0] + i, b[1] + j); } const nb = r.burn.length; r.burn = r.burn.filter(b => b[2] < 32); if (nb && !r.burn.length) save();
  if (r.fireT > 0 && !r.solved && --r.fireT === 0) { for (const k in r.lit) { const [x, y] = k.split(','); puff(x * T + 8, y * T + 4, PAL.l, 8); } r.lit = {}; sfx('nope'); }
  if (G.shake > 0) G.shake *= .86; if (G.shake < .3) G.shake = 0; clearHits();
}
const clearHits = () => { for (const k in hit) hit[k] = 0; };
function shotsStep() {
  const r = G.room; for (const s of G.shots) { s.x += s.vx; s.y += s.vy; s.t++; const tx = Math.floor(s.x / T), ty = Math.floor(s.y / T), q = tile(s.x, s.y);
    if (s.k === 'ember' && s.t % 2 === 0) G.parts.push({ x: s.x, y: s.y, vx: R(-.3, .3), vy: R(-.5, 0), t: 0, life: 14, col: FIRE[R(4) | 0], s: 2, g: 0 });
    if (s.x < -4 || s.y < -4 || s.x > W + 4 || s.y > H + 4 || s.t > s.life) { s.dead = 1; if (s.k === 'ember') puff(s.x, s.y, FIRE, 7); continue; }
    if (s.mine) { if (s.k === 'ember') { if (q === 'B' || q === '"') { burn(tx, ty); s.dead = q === 'B'; } if (q === 'i') { lightAt(tx, ty); s.dead = 1; } const l = r.objs.find(o => o.k === 'lamp' && !o.on && Math.abs(o.tx * T + 8 - s.x) < 9 && s.y > o.ty * T - 10 && s.y < o.ty * T + 17); if (l) { l.on = true; S.f['lamp:' + r.id] = 1; s.dead = 1; sfx('light'); puff(l.tx * T + 8, l.ty * T - 8, FIRE, 26, 2, 40); ring(l.tx * T + 8, l.ty * T - 6, 70, PAL.Y, 34); S.shells += 5; hud(); save(); const n = lampCount(S); toast(n === 11 ? 'All 11 lamps lit. Tell Pim!' : `Lamp lit: ${n} of 11`); } }
      for (const e of r.foes) if (!s.dead && Math.abs(e.x - s.x) < (e.boss ? e.w : 9) && Math.abs(e.y - (e.boss ? 0 : e.z / 2) - s.y) < (e.boss ? 24 : 11)) { if (hurtFoe(e, s.k === 'ember' ? 2 : 1, s.x - s.vx * 6, s.y - s.vy * 6, s.k)) s.dead = 1; } }
    else if (Math.abs(s.x - hero.x) < 7 && Math.abs(s.y - hero.y - 1) < 8) { if (!hero.dash) { hurt(1, s.x - s.vx * 4, s.y - s.vy * 4); s.dead = 1; } }
    if (!s.dead && q && s.k !== 'orb' && s.k !== 'dust' && ('T#LSGP'.includes(q) || (r.solid[tx + ',' + ty] && s.t > 5) || (!s.mine && 'bBpi'.includes(q)) || r.blocks.some(b => b.tx === tx && b.ty === ty))) { s.dead = 1; puff(s.x, s.y, s.k === 'ember' ? FIRE : [PAL.G, PAL.L], 6); if (s.k === 'ember') sfx('cut'); } }
  G.shots = G.shots.filter(s => !s.dead);
}
function dropsStep() {
  for (const d of G.drops) { d.t++; const q = dist(d, hero); if (!d.keep && q < 30 && d.t > 14) { d.x += (hero.x - d.x) * .12; d.y += (hero.y - d.y) * .12; } if (q < (d.k === 'lens' ? 15 : 11) && d.t > 12) { d.dead = 1; if (d.k === 'lens') { S.f['lens:' + G.room.def.boss] = 1; const o = AREAS[S.area].out; gain('lens', () => { sfx('win'); warp('over', o[0], o[1], o[2] * T, o[3] * T + 8, 'd'); }); return; } if (d.k === 'shell') { S.shells++; sfx('shell'); } if (d.k === 'flame') { S.hp = Math.min(S.max, S.hp + 2); sfx('heal'); } if (d.k === 'orb') { S.glow = Math.min(S.gmax, S.glow + 3); sfx('pick'); } hud(); } else if (!d.keep && d.t > 560) d.dead = 1; }
  G.drops = G.drops.filter(d => !d.dead);
}
function partsStep() { for (const p of G.parts) { p.t++; if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.vx *= .95; p.vy *= .95; } } G.parts = G.parts.filter(p => p.t < p.life); }

// ---------- Rendering ----------
const lc = mk(W, H), lx = ctxOf(lc), glowCache = {};
function glow(r, col) { const k = r + col; if (glowCache[k]) return glowCache[k]; const c = mk(r * 2, r * 2), x = ctxOf(c), im = x.createImageData(r * 2, r * 2), [a, b, d] = hex(col); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const q = Math.hypot(i - r + .5, j - r + .5) / r, dither = ((i & 1) ^ (j & 1)) * .035; let v = q > 1 ? 0 : Math.pow(1 - q, .85); v = Math.ceil((v + dither) * 7) / 7; if (q > 1) v = 0; const n = (j * r * 2 + i) * 4; im.data[n] = a * v; im.data[n + 1] = b * v; im.data[n + 2] = d * v; im.data[n + 3] = 255; } x.putImageData(im, 0, 0); return glowCache[k] = c; }
const light = (x, y, r, col) => lx.drawImage(glow(r, col), Math.round(x - r), Math.round(y - r));
const shadow = (x, y, w) => { cx.globalAlpha = .28; pe(cx, x, y, w, w * .42, '#10131f'); cx.globalAlpha = 1; };
function drawFoe(e) {
  if (e.boss) { const st = { flash: e.fl > 0, out: e.st === 'out', wind: e.st === 'wind', moving: e.st === 'idle' || e.st === 'charge', brittle: e.brittle > 0, open: e.st === 'seeds', perch: e.st === 'perch', chill: e.ex > 0 }; const sx = e.st === 'wind' || e.dying ? R(-1.5, 1.5) | 0 : 0; shadow(e.x, e.y + (e.k === 'moth' ? 12 : 22), e.k === 'moth' ? 22 : 30); (e.k === 'clamber' ? drawCrabBoss : e.k === 'grumble' ? drawStumpBoss : drawMothBoss)(cx, Math.round(e.x) + sx, Math.round(e.y - e.z), G.t, st); return; }
  let img = e.k === 'flit' ? ART.flit[(G.t >> 3) & 1] : ART[e.k], w = img.width, h = img.height, x = e.x, y = e.y - e.z; shadow(e.x, e.y + 7, e.w); if (e.st === 1 && !e.cold && e.k !== 'murk') x += (G.t >> 1) & 1 ? 1 : -1;
  if (e.k === 'murk') { const q = e.st ? 1 - e.z / 9 * .15 : 1 + Math.sin(e.t / 6) * .06; w = Math.round(16 * q); h = Math.round(img.height * (2 - q)); } if (e.k === 'wisp') cx.globalAlpha = .88; if (e.inv > 7) img = whiteOf(img);
  const a = Math.round(x - w / 2), b = Math.round(y + 8 - h - (e.fly ? 2 : 0) + ((e.k === 'drowned' || e.k === 'husk') && (e.t >> 3) & 1 ? -1 : 0)); cx.drawImage(img, a, b, w, h);
  if (e.k === 'husk') { const [p, q] = DIR[e.dir], X = Math.round(e.x + p * 9), Y = Math.round(e.y + 1 + q * 8), v = p !== 0; cx.fillStyle = PAL.K; cx.fillRect(X - (v ? 2 : 8), Y - (v ? 8 : 2), v ? 5 : 16, v ? 15 : 5); cx.fillStyle = PAL.Y; cx.fillRect(X - (v ? 1 : 7), Y - (v ? 7 : 1), v ? 3 : 14, v ? 13 : 3); cx.fillStyle = PAL.W; cx.fillRect(X - (v ? 1 : 7), Y - (v ? 7 : 1), v ? 1 : 14, v ? 13 : 1); }
  if (e.cold) { cx.globalAlpha = e.cold < 40 && e.cold & 4 ? .35 : .65; cx.fillStyle = '#a6ecf2'; cx.fillRect(a - 1, b - 1, w + 2, h + 2); cx.globalAlpha = 1; cx.fillStyle = PAL.W; cx.fillRect(a + 1, b, 4, 1); cx.fillRect(a, b + 1, 1, 5); } cx.globalAlpha = 1;
}
function drawHero(x, y, lit) {
  const moving = hero.walk > 0 && hero.swing < 6, f = moving ? [0, 1, 0, 2][(hero.walk / 7 | 0) % 4] : 0, img = ART.hero[hero.dir][f]; if (hero.inv > 0 && hero.inv & 4 && G.mode !== 'slide') return; if (G.mode === 'dead') return;
  const X = Math.round(x), Y = Math.round(y) + (f ? -1 : 0), [dx, dy] = DIR[hero.dir]; shadow(x, y + 8, 6);
  const pole = () => { let a0 = Math.atan2(dy, dx), a, len = 19; if (hero.swing > 0) { const p = 1 - hero.swing / 15; a = a0 - 1.5 + Math.min(1, p * 1.7) * 3; } else if (hero.hold > 6) a = a0 + (hero.hold > 38 ? Math.sin(G.t / 2) * .06 : 0); else return; const hx = X + dx * 2, hy = Y + 3 + dy * 2, ex = hx + Math.cos(a) * len, ey = hy + Math.sin(a) * len; if (hero.swing > 4) for (let i = 1; i < 7; i++) { const b = a - i * .17; if (b < a0 - 1.5) break; cx.globalAlpha = .5 - i * .07; pl(cx, hx + Math.cos(b) * 13, hy + Math.sin(b) * 13, hx + Math.cos(b) * 21, hy + Math.sin(b) * 21, '#fff0b8', 2); } cx.globalAlpha = 1; pl(cx, hx, hy, ex, ey, PAL.K, 4); pl(cx, hx, hy, ex, ey, PAL.N, 2); pe(cx, ex, ey, 3.5, 3.5, PAL.K); pe(cx, ex, ey, 2.4, 2.4, hero.hold > 38 ? PAL.W : S.f.cap ? PAL.Y : PAL.O); };
  if (hero.dir === 'u') pole(); cx.drawImage(img, X - 8, Y - 8); if (hero.dir !== 'u') pole();
}
function ambient(r) { if (S.f.won && r.area !== 'd1' && r.area !== 'd2') return '#ffffff'; if (r.area !== 'over') return r.def.dark && !r.solved ? '#3a3e66' : r.area === 'lh' ? '#aea6d2' : r.area === 'd2' ? '#bcc6cc' : '#c4bacf'; const lit = S.f['lamp:' + r.id], n = S.lens; if (r.def.song === 'town') return lit ? '#c4b2c0' : '#9d9cc6'; return lit ? '#bdb0c4' : ['#8791c4', '#8f97c6', '#9a9ec8', '#fff'][n]; }
function render(noHero) {
  const r = G.room; if (!r) return; cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.drawImage(r.ground, 0, 0); const t = G.t;
  for (const [x, y, o] of r.spark) { const p = (t + o * 3) % 200; if (p < 90) { const w = p < 20 || p > 70 ? 3 : 6; cx.fillStyle = p < 45 ? '#8fdcd6' : '#5fc0c4'; cx.globalAlpha = r.area === 'over' ? .8 : .35; cx.fillRect(x + (p >> 4), y, w, 1); } } cx.globalAlpha = 1;
  for (const k in r.ice) { const [x, y] = k.split(',').map(Number), v = r.ice[k]; if (v < 90 && v & 8) continue; const X = x * T, Y = y * T, n = (a, b) => r.ice[(x + a) + ',' + (y + b)]; cx.fillStyle = '#bdeff2'; cx.fillRect(X, Y, T, T); cx.fillStyle = '#e6fbfb'; cx.fillRect(X + 2, Y + 3, 6, 1); cx.fillRect(X + 9, Y + 10, 5, 1); cx.fillStyle = '#8fd3dd'; cx.fillRect(X + 4, Y + 12, 1, 3); cx.fillRect(X + 11, Y + 2, 1, 4); if (!n(0, 1)) cx.fillRect(X, Y + 14, T, 2); if (!n(0, -1)) { cx.fillStyle = '#fff'; cx.fillRect(X, Y, T, 1); } }
  for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) { const q = r.t[y][x], X = x * T, Y = y * T; if (q === '^') { const up = spikesUp(), soon = (t % 150) > 52; for (const [a, b] of [[2, 2], [9, 2], [2, 9], [9, 9]]) { cx.fillStyle = '#2b2f40'; cx.fillRect(X + a, Y + b + 2, 5, 3); if (up || soon) { const h = up ? 6 : 2; cx.fillStyle = PAL.L; cx.fillRect(X + a + 1, Y + b + 3 - h, 3, h); cx.fillStyle = PAL.W; cx.fillRect(X + a + 2, Y + b + 1 - h, 1, h); } } }
    else if (q === 'L' || q === 'G') { cx.fillStyle = PAL.K; cx.fillRect(X, Y, T, T); cx.fillStyle = q === 'G' ? PAL.r : PAL.N; cx.fillRect(X + 1, Y + 1, 14, 14); cx.fillStyle = PAL.n; for (let i = 4; i < 15; i += 4) cx.fillRect(X + i, Y + 1, 1, 14); cx.fillStyle = PAL.l; cx.fillRect(X + 1, Y + 3, 14, 2); cx.fillRect(X + 1, Y + 11, 14, 2); cx.fillStyle = PAL.Y; cx.fillRect(X + 5, Y + 5, 6, 6); cx.fillStyle = PAL.K; cx.fillRect(X + 7, Y + 7, 2, 3); }
    else if (q === 'S') { cx.fillStyle = PAL.K; cx.fillRect(X, Y, T, T); for (let i = 0; i < 4; i++) { cx.fillStyle = PAL.l; cx.fillRect(X + 1 + i * 4, Y, 3, T); cx.fillStyle = PAL.L; cx.fillRect(X + 1 + i * 4, Y, 1, T); } cx.fillStyle = '#4a5464'; cx.fillRect(X, Y + 6, T, 3); } }
  const L = [], ad = (y, f) => L.push([y, f]), pines = r.def.biome === 'forest' || r.def.biome === 'moor';
  for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) { const q = r.t[y][x], X = x * T, Y = y * T; if (!TALL.includes(q)) continue; const v = rnd(x + r.rx * 20, y + r.ry * 11, 3);
    if (q === 'T') ad(Y + 15, () => { shadow(X + 8, Y + 14, 9); if (pines && v > .35) { const i = ART.pine[v > .7 ? 1 : 0]; cx.drawImage(i, X - 2, Y + 17 - i.height); } else { const i = ART.tree[(v * 9 | 0) % 3]; cx.drawImage(i, X - 3, Y + 17 - i.height); } });
    else if (q === '"') ad(Y + 17, () => cx.drawImage(ART.tallgrass, X, Y + 2 + ((Math.sin(t / 30 + x) > .7) ? 1 : 0))); else if (q === 'i') ad(Y + 15, () => { cx.drawImage(ART.brazier, X, Y - 2); if (r.lit[x + ',' + y]) fire(X + 8, Y + 2); });
    else { const i = q === 'b' ? ART.bush : q === 'B' ? ART.bramble : ART.pot; ad(Y + 14, () => { shadow(X + 8, Y + 13, 7); cx.drawImage(i, X + 8 - (i.width >> 1), Y + 16 - i.height); }); } }
  for (const b of r.blocks) ad(b.y + 14, () => cx.drawImage(ART.block, b.x, b.y - 4));
  for (const o of r.objs) { if (o.hidden) continue; const X = o.tx * T, Y = o.ty * T;
    if (o.k === 'struct') { const [a, b] = o.art.split(':'), i = a === 'house' ? ART.house[b] : a === 'lighthouse' ? ART.lighthouse[S.f.won ? 1 : 0] : ART[a], by = (o.ty + o.h) * T; ad(by - 6, () => { cx.globalAlpha = .25; cx.fillStyle = '#10131f'; cx.fillRect(X + 2, by - 2, o.w * T, 4); cx.globalAlpha = 1; cx.drawImage(i, Math.round(X + o.w * 8 - i.width / 2), by - i.height); if (a === 'lighthouse' && S.lens >= 2 && !S.f.won) { cx.fillStyle = PAL.C; cx.fillRect(152, by - 14, 3, 4); cx.fillRect(165, by - 14, 3, 4); } }); }
    else if (o.k === 'lamp') ad(Y + 15, () => { shadow(X + 8, Y + 14, 5); cx.drawImage(ART.lamp[o.on ? 1 : 0], X, Y - 18); }); else if (o.k === 'npc') ad(Y + 14, () => { const i = ART[o.id], bob = Math.sin(t / 28 + o.tx) > .3 ? 1 : 0; shadow(X + 8, Y + 15, 6); cx.drawImage(i, X + 8 - (i.width >> 1), Y + 16 - i.height + bob, i.width, i.height - bob); });
    else ad(Y + 14, () => { shadow(X + 8, Y + 14, 7); cx.drawImage(o.k === 'sign' ? ART.sign : ART.chest[o.open ? 1 : 0], X, Y); }); }
  for (const e of r.foes) { if (e.boss && e.k === 'grumble') for (const s of e.spikes) { if (e.t < 42) ad(s[1] - 20, () => { cx.globalAlpha = .5 + (e.t >> 2 & 1) * .3; pe(cx, s[0], s[1] + 4, 9, 4, '#3b2a26'); cx.globalAlpha = 1; }); else ad(s[1] + 6, () => { const h = Math.min(20, (e.t - 41) * 6); pl(cx, s[0], s[1] + 5, s[0] - 3, s[1] + 5 - h, PAL.K, 8); pl(cx, s[0], s[1] + 5, s[0] - 3, s[1] + 6 - h, '#8a6146', 5); pl(cx, s[0] - 3, s[1] + 6 - h, s[0] - 5, s[1] + 1 - h, '#e6c79a', 2); }); } ad(e.y + (e.boss ? (e.k === 'moth' ? 40 : 18) : e.fly ? 12 : 7), () => drawFoe(e)); }
  for (const d of G.drops) ad(d.y + 5, () => { if (!d.keep && d.t > 440 && d.t & 4) return; const i = ART[d.k === 'lens' ? 'shard' : d.k], b = Math.abs(Math.sin(d.t / 14)) * 3; shadow(d.x, d.y + 6, 4); cx.drawImage(i, Math.round(d.x - i.width / 2), Math.round(d.y - i.height / 2 - b)); });
  if (!noHero) ad(hero.y + 7, () => drawHero(hero.x, hero.y)); L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  for (const s of G.shots) { const c = { ember: [PAL.R, PAL.O, PAL.W], seed: [PAL.K, PAL.G, '#c5e59a'], orb: [PAL.c, PAL.C, PAL.W], dust: [PAL.p, PAL.M, PAL.W], barn: [PAL.K, PAL.L, PAL.W] }[s.k]; pe(cx, s.x, s.y, 4.5, 4.5, c[0]); pe(cx, s.x, s.y, 3.2, 3.2, c[1]); pe(cx, s.x - 1, s.y - 1, 1.3, 1.3, c[2]); }
  for (const p of G.parts) { const q = p.t / p.life; if (p.ring) { const rr = p.r * (1 - (1 - q) ** 3); cx.fillStyle = p.col; cx.globalAlpha = 1 - q; const n = Math.ceil(rr * 3.2); for (let i = 0; i < n; i++) { const a = i / n * 6.283; cx.fillRect(Math.round(p.x + Math.cos(a) * rr), Math.round(p.y + Math.sin(a) * rr), 2, 2); } } else if (p.ghost) { cx.globalAlpha = (1 - q) * .35; cx.drawImage(p.img, Math.round(p.x - 8), Math.round(p.y - 8)); } else { cx.globalAlpha = q > .7 ? .6 : 1; cx.fillStyle = p.col; cx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } } cx.globalAlpha = 1;
  // light map
  const am = ambient(r); if (am !== '#ffffff') {
    lx.globalCompositeOperation = 'source-over'; lx.fillStyle = am; lx.fillRect(0, 0, W, H); lx.globalCompositeOperation = 'lighter'; const fl = still.matches ? 0 : Math.round(Math.sin(t / 9) + Math.sin(t / 5.3)); if (G.mode !== 'dead') light(hero.x, hero.y, 62 + fl, '#8d6f42'); if (hero.hold > 38) light(hero.x, hero.y, 80, '#6b5530');
    for (const o of r.objs) { const X = o.tx * T + 8, Y = o.ty * T; if (o.k === 'lamp' && o.on) light(X, Y - 8, 86 + fl, '#a88045'); if (o.k === 'struct' && o.art.startsWith('house')) { light(X + 6, Y + 38, 38, '#8a6430'); light(X + 42, Y + 38, 38, '#8a6430'); } if (o.art === 'wreck') { light(X + 8, Y + 34, 26, '#7a5a30'); light(X + 72, Y + 34, 26, '#7a5a30'); } if (o.art === 'hollow') light(160, 72, 40, '#2a7a78'); if (o.k === 'npc') light(X, Y + 6, 26, '#4a4238'); }
    for (const k in r.lit) { const [x, y] = k.split(','); light(x * T + 8, y * T + 2, 66 + fl, '#b07a3c'); } for (const b of r.burn) light(b[0] * T + 8, b[1] * T + 8, 40, '#c0702c'); for (const s of G.shots) light(s.x, s.y, s.k === 'ember' ? 42 : 20, s.k === 'ember' ? '#d08a3c' : '#4a7a8c'); for (const e of r.foes) if (e.k === 'wisp') light(e.x, e.y - e.z, 30, '#3a8a90'); else if (e.k === 'moth') light(e.x, e.y - e.z, 46, '#6a5a80'); else if (e.boss) light(e.x, e.y, 64, '#6a5c48'); for (const d of G.drops) light(d.x, d.y, d.k === 'lens' ? 50 : 14, d.k === 'lens' ? '#5ac0c4' : '#6a5a40'); if (G.show) light(G.show.x, G.show.y, 60, '#a89060');
    cx.globalCompositeOperation = 'multiply'; cx.drawImage(lc, 0, 0); cx.globalCompositeOperation = 'source-over';
  }
  if (r.area === 'over' && !S.f.won && !S.f['lamp:' + r.id]) for (let i = 0; i < 14; i++) { const x = (rnd(i, 1) * 360 + t * (.12 + rnd(i, 2) * .15)) % 340 - 10, y = rnd(i, 3) * 176 + Math.sin(t / 40 + i) * 7; cx.fillStyle = i % 3 ? '#4b3573' : '#8d79bd'; cx.globalAlpha = .55; cx.fillRect(Math.round(x), Math.round(y), 2, i % 2 + 1); } cx.globalAlpha = 1;
  if (G.near && G.mode === 'play' && !noHero) { const o = G.near, x = o.k === 'struct' ? (o.tx + o.w / 2) * T : o.tx * T + 8, y = (o.k === 'struct' ? hero.y - 22 : o.ty * T - 11) + (t >> 4 & 1); cx.fillStyle = PAL.K; cx.fillRect(x - 7, y - 4, 14, 9); cx.fillRect(x - 2, y + 5, 4, 2); cx.fillStyle = PAL.W; cx.fillRect(x - 6, y - 3, 12, 7); cx.fillStyle = PAL.K; for (const a of [-4, -1, 2]) cx.fillRect(x + a, y, 2, 2); }
  if (G.show) { const i = ART[G.show.art], x = Math.round(G.show.x), y = Math.round(G.show.y - 6 + Math.sin(t / 12) * 2); pe(cx, x, y, 13, 13, '#fff0b8'); pe(cx, x, y, 11, 11, '#35638f'); cx.drawImage(i, x - (i.width >> 1), y - (i.height >> 1)); }
  if (G.flash > 0 && !still.matches) { cx.globalAlpha = Math.min(.8, G.flash / 30); cx.fillStyle = '#fff6da'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
}
function fire(x, y) { const t = G.t; for (const [w, h, c] of [[5, 11, PAL.R], [4, 8, PAL.O], [2, 5, PAL.Y]]) for (let j = 0; j < h; j++) { const q = w * Math.sin((1 - j / h) * 1.57) * (1 - j / h * .3), s = Math.sin(t / 5 + j / 2) * j / 7; cx.fillStyle = c; cx.fillRect(Math.round(x - q + s), Math.round(y - j), Math.max(1, Math.round(q * 2)), 1); } }
function draw() {
  if (G.mode === 'title') return drawTitle();
  if (G.mode === 'slide') { const s = G.slide, p = s.t / 26, e = p * p * (3 - 2 * p), a = Math.round(e * W) * s.dx, b = Math.round(e * H) * s.dy; cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(s.a, -a, -b); cx.drawImage(s.b, s.dx * W - a, s.dy * H - b); hero.walk += .7; drawHero(s.ox + (hero.x - s.ox) * e, s.oy + (hero.y - s.oy) * e); return; }
  render(false);
  if (G.mode === 'iris') { const i = G.iris.t, q = i < 27 ? 1 - i / 27 : (i - 27) / 27, rr = q * 200; cx.fillStyle = '#12151f'; for (let y = 0; y < H; y++) { const w = Math.sqrt(Math.max(0, rr * rr - (y - hero.y) ** 2)) | 0, a = clamp(Math.round(hero.x - w), 0, W), b = clamp(Math.round(hero.x + w), 0, W); if (!w) cx.fillRect(0, y, W, 1); else { cx.fillRect(0, y, a, 1); cx.fillRect(b, y, W - b, 1); } } }
  if (G.shake > 0) { const c = snap(), a = Math.round(R(-G.shake, G.shake)), b = Math.round(R(-G.shake, G.shake)); cx.drawImage(c, a, b); }
}
let titleBg;
function drawTitle() {
  if (!titleBg) { titleBg = mk(W, H); const x = ctxOf(titleBg), bands = ['#3b3f7a', '#50498a', '#6d5796', '#93699b', '#c07f98', '#e69a8f', '#f7bd8d'];
    for (let y = 0; y < 118; y++) for (let i = 0; i < W; i++) { const v = y / 118 * (bands.length - 1), b = v | 0, q = v - b; x.fillStyle = bands[Math.min(bands.length - 1, b + (q > [.25, .75, .9, .5][(i & 1) + (y & 1) * 2] ? 1 : 0))]; x.fillRect(i, y, 1, 1); }
    for (let i = 0; i < 46; i++) { x.fillStyle = i % 4 ? '#c9b7dd' : '#fff6da'; x.fillRect(rnd(i, 1) * W | 0, rnd(i, 2) * 62 | 0, 1, 1); } pe(x, 196, 34, 13, 13, '#fff0c8'); pe(x, 201, 31, 11.5, 11.5, '#50498a');
    for (const [cy, s, c] of [[98, 1, '#d98f9a'], [104, 5, '#b5768f']]) for (let i = 0; i < 9; i++) pe(x, rnd(i, s) * W, cy + rnd(i, s + 1) * 6, 18 + rnd(i, s + 2) * 24, 3, c);
    for (let y = 116; y < H; y++) for (let i = 0; i < W; i++) { const n = nz(i / 26, y / 3); x.fillStyle = y < 118 ? '#f9d9a8' : n > .66 ? '#4f8fa5' : n > .4 ? '#387a94' : '#2d6780'; x.fillRect(i, y, 1, 1); }
    for (let i = 0; i < 130; i++) { const px = 188 + i, top = 92 + 26 * Math.pow(Math.max(0, 1 - i / 44), 2) - 4 * nz(px / 9, 2); for (let y = top | 0; y < H; y++) { const d = y - top, n = nz(px / 4, y / 13); x.fillStyle = d < 1 ? '#a9cf86' : d < 5 ? '#5f9d6c' : n > .6 ? '#6a5f7c' : n > .35 ? '#554c6b' : '#433c5a'; x.fillRect(px, y, 1, 1); } }
    for (let i = 0; i < 126; i++) { const top = 146 - 13 * Math.sin(Math.min(1, i / 70) * 1.57) * (i < 95 ? 1 : 1 - (i - 95) / 31 * 1.6) + nz(i / 7, 5) * 3; for (let y = top | 0; y < H; y++) { const d = y - top; x.fillStyle = d < 1 ? '#8dbf7a' : d < 6 ? '#3f7d5e' : nz(i / 5, y / 9) > .5 ? '#3d3957' : '#322f4a'; x.fillRect(i, y, 1, 1); } }
    x.drawImage(ART.pine[1], 226, 68); x.drawImage(ART.lighthouse[0], 236, 6, 57, 93); x.drawImage(ART.pine[0], 288, 66); x.drawImage(ART.pine[1], 302, 70); x.drawImage(ART.tree[0], 2, 113); x.drawImage(ART.pine[1], 20, 107); }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.drawImage(titleBg, 0, 0); const t = still.matches ? 40 : G.t;
  for (let i = 0; i < 30; i++) { const y = 120 + rnd(i, 4) * 52, x = 126 + rnd(i, 5) * 70 + Math.sin(t / 50 + i) * 4; cx.fillStyle = i % 3 ? '#8fd0cf' : '#f9d9a8'; cx.globalAlpha = .4 + Math.sin(t / 25 + i * 2) * .3; cx.fillRect(x | 0, y | 0, 5 + i % 4, 1); } cx.globalAlpha = 1;
  const X = 78, Y = 125; cx.globalCompositeOperation = 'lighter'; cx.drawImage(glow(40, '#5c3f1c'), X + 16 - 40, Y - 14 - 40); cx.globalCompositeOperation = 'source-over'; pl(cx, X + 9, Y + 14, X + 15, Y - 14, PAL.K, 3); pl(cx, X + 9, Y + 14, X + 15, Y - 14, PAL.N, 1); cx.drawImage(ART.ember, X + 10, Y - 21); cx.drawImage(ART.hero.r[0], X - 8, Y - 1);
  for (let i = 0; i < 7; i++) { const a = t / 60 + i * .9, x = 262 + Math.cos(a) * (32 + i * 4), y = 26 + Math.sin(a * 1.6) * 18; cx.drawImage(ART.flit[(t + i * 5 >> 3) & 1], 0, 0, 16, 11, x | 0, y | 0, 10, 7); }
}

// ---------- Interface ----------
const url = {}, src = k => url[k] || (url[k] = ART[k].toDataURL()), icon = (k, n = 1, alt = '') => `<img src="${src(k)}" alt="${alt}" style="--w:${ART[k].width};--h:${ART[k].height}">`;
function hud() {
  let s = ''; for (let i = 0; i < S.max / 2; i++) s += icon(S.hp >= i * 2 + 2 ? 'flame' : S.hp === i * 2 + 1 ? 'flameHalf' : 'flameOut'); $('flames').innerHTML = s; $('flames').setAttribute('aria-label', `${S.hp / 2} of ${S.max / 2} flames`);
  $('glow').style.setProperty('--n', S.gmax); $('glowfill').style.width = S.glow / S.gmax * 100 + '%'; $('glow').hidden = !S.items.length; $('shells').innerHTML = icon('shell') + S.shells; const k = S.area === 'over' ? 0 : S.keys[S.area]; $('keys').hidden = S.area === 'over'; $('keys').innerHTML = icon('key') + k + (S.f['big:' + S.area] && !S.f['s:' + S.area + ':1,0'] ? icon('bigkey') : ''); const it = S.items[S.sel]; $('item').hidden = !it; if (it) $('item').innerHTML = icon(it); $('lens').innerHTML = S.lens ? icon('shard').repeat(S.lens) : ''; $('tonic').innerHTML = S.tonic ? icon('tonic') : ''; for (const b of document.querySelectorAll('[data-need]')) b.classList.toggle('off', S.items.length < +b.dataset.need);
}
let toastT; function toast(m) { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
let dlg = null;
function say(lines, who, cb) { dlg = { lines: [...lines], who, cb, n: 0 }; G.mode = 'dialog'; hero.hold = hero.swing = 0; $('who').textContent = who || ''; $('dialog').hidden = false; nextLine(); }
function nextLine() { const l = dlg.lines.shift(); if (l === undefined) { const cb = dlg.cb; dlg = null; $('dialog').hidden = true; G.mode = 'play'; G.hush = G.t + 24; clearHits(); down.atk = 0; if (cb) cb(); return; } dlg.cur = l; dlg.n = 0; $('line').textContent = l; $('typed').textContent = ''; }
function dlgStep() { if (dlg.n < dlg.cur.length) { dlg.n = Math.min(dlg.cur.length, dlg.n + (still.matches ? 999 : 1)); $('typed').textContent = dlg.cur.slice(0, dlg.n); if (dlg.n % 3 === 0) sfx('talk'); } $('more').hidden = dlg.n < dlg.cur.length; if (hit.atk || hit.use || hit.item) advance(); }
function advance() { if (!dlg) return; if (dlg.n < dlg.cur.length) { dlg.n = dlg.cur.length; $('typed').textContent = dlg.cur; } else nextLine(); }
$('dialog').addEventListener('click', () => { audioStart(); advance(); });
const panelOpen = () => !!document.querySelector('.panel:not([hidden])');
function openPanel(id) { letGo(); document.querySelectorAll('.panel').forEach(p => { p.hidden = p.id !== id; }); const b = $(id).querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll: true }); }
function closePanel() { document.querySelectorAll('.panel').forEach(p => { p.hidden = true; }); if (document.activeElement) document.activeElement.blur(); clearHits(); letGo(); }
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closePanel));
function goal() { if (S.f.won) return lampCount(S) < 11 ? 'The Great Lamp is lit. Some of the coast lamps are still out.' : 'Every light on the coast is burning.'; if (S.lens >= 2) return 'Cross the strait and climb the lighthouse.'; if (S.lens === 1) return 'Find the Hollow: west from Lantern Meadow, then north.'; return S.f.met ? 'Search the wreck, east along the beach.' : 'Talk to Oda in Saltwick.'; }
const GOALROOM = () => S.f.won ? null : S.lens >= 2 ? '3,0' : S.lens === 1 ? '1,0' : S.f.met ? '3,2' : '1,2';
const thumbs = {};
function thumb(k) { if (thumbs[k]) return thumbs[k]; const def = AREAS.over.rooms[k], [rx, ry] = k.split(',').map(Number), r = { rx, ry, t: def.m.map(l => [...l]) }, c = mk(W, H), x = ctxOf(c); x.drawImage(paintGround(r, 'over', def.biome).img, 0, 0); r.t.forEach((l, y) => l.forEach((q, i) => { if (q === 'T') x.drawImage(ART.tree[(rnd(i + rx * 20, y + ry * 11, 3) * 9 | 0) % 3], i * T - 3, y * T - 11); if (q === 'B' && !S.f[`b:over:${k}:${i},${y}`]) x.drawImage(ART.bramble, i * T - 1, y * T - 4); })); for (const e of def.e) if (e[0] === 'struct') { const [a, b] = e[1].split(':'), i = a === 'house' ? ART.house[b] : a === 'lighthouse' ? ART.lighthouse[0] : ART[a]; x.drawImage(i, Math.round(e[2] * T + e[4] * 8 - i.width / 2), (e[3] + e[5]) * T - i.height); } return thumbs[k] = c; }
function openMap() {
  const c = $('mapc'), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.fillStyle = '#d9c294'; x.fillRect(0, 0, c.width, c.height); $('goal').textContent = goal(); $('lamps').textContent = `Coast lamps lit: ${lampCount(S)} of 11`; const over = S.area === 'over', A = AREAS[S.area]; $('mapname').textContent = A.name;
  const w = over ? 160 : 150, h = over ? 88 : 72, gx = over ? 0 : (640 - A.w * 170) / 2 + 10, gy = over ? 0 : (264 - A.h * 66) / 2;
  for (const k in A.rooms) { const [a, b] = k.split(',').map(Number), seen = S.seen[`${S.area}:${k}`]; if (over) { const X = a * w, Y = b * h; if (seen) { x.drawImage(thumb(k), X, Y, w, h); if (!S.f['lamp:over:' + k] && k !== '3,0' && !S.f.won) { x.fillStyle = '#2b2f6a66'; x.fillRect(X, Y, w, h); } const l = A.rooms[k].e.find(e => e[0] === 'lamp'); if (l) { const px = X + l[1] * 8 + 4, py = Y + l[2] * 8, on = S.f['lamp:over:' + k]; x.fillStyle = '#1d2233'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); x.fillStyle = on ? '#f8cb4a' : '#7f8aa8'; x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } } else { x.fillStyle = '#cbb182'; for (let i = 0; i < 9; i++) x.fillRect(X + 12 + rnd(i, a, b) * 130, Y + 10 + rnd(i, b, a + 4) * 66, 8, 2); } x.strokeStyle = '#8d734a55'; x.lineWidth = 1; x.strokeRect(X + .5, Y + .5, w, h); if (GOALROOM() === k) { x.strokeStyle = '#d6453f'; x.lineWidth = 5; x.lineCap = 'round'; const m = X + w / 2, n = Y + h / 2 + (seen ? 22 : 0); x.beginPath(); x.moveTo(m - 9, n - 9); x.lineTo(m + 9, n + 9); x.moveTo(m + 9, n - 9); x.lineTo(m - 9, n + 9); x.stroke(); } }
    else { const X = gx + a * 170, Y = gy + b * 66; if (!seen) { x.strokeStyle = '#a88e60'; x.setLineDash([5, 5]); x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, w - 2, 54); x.setLineDash([]); continue; } x.fillStyle = A.rooms[k].boss ? '#a53c42' : '#35638f'; x.fillRect(X, Y, w, 56); const m = A.rooms[k].m; x.fillStyle = '#f0deb4'; m.forEach((l, j) => [...l].forEach((q, i) => { if (q !== '#') { x.fillStyle = q === '~' ? '#7cc4cc' : 'LGS'.includes(q) ? '#cf8c2b' : '#f0deb4'; x.fillRect(X + 5 + i * 7, Y + .5 + j * 5, 7, 5); } })); } }
  const px = over ? S.rx * w + hero.x / 2 : gx + S.rx * 170 + 5 + hero.x / 16 * 7, py = over ? S.ry * h + hero.y / 2 : gy + S.ry * 66 + hero.y / 16 * 5; x.fillStyle = '#1d2233'; x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); x.fillStyle = '#ea6450'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); openPanel('map');
}
function openPause() { $('pgoal').textContent = goal(); openPanel('pause'); }
function openShop() { $('shopart').innerHTML = icon('pelican'); drawShop(); openPanel('shop'); say0('"Mind the beak. It\'s where I keep the stock."'); }
const say0 = m => { $('gullet').textContent = m; };
function drawShop() { $('purse').innerHTML = icon('shell') + `${S.shells} shells`; $('wares').innerHTML = SHOP.map(w => { const got = w.id === 'tonic' ? S.tonic : w.id === 'cap' ? S.f.cap : S.f.shopCandle; return `<button id="buy-${w.id}" data-buy="${w.id}" ${got ? 'disabled' : ''}>${icon(w.id)}<span><b>${w.name}</b>${w.text}</span><i>${got ? (w.id === 'tonic' ? 'Carrying' : 'Sold') : icon('shell') + w.cost}</i></button>`; }).join(''); }
$('wares').addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (!b) return; const w = SHOP.find(q => q.id === b.dataset.buy); if (S.shells < w.cost) { sfx('nope'); return say0(`"You're ${w.cost - S.shells} shells short, and I'm a pelican, not a charity."`); } S.shells -= w.cost; if (w.id === 'candle') S.f.shopCandle = 1; closePanel(); gain(w.id); });
function toggleSound() { audioStart(); setSound(!SND.on); for (const b of document.querySelectorAll('[data-sound]')) { b.textContent = SND.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', SND.on); } }
document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', toggleSound));
$('bmap').addEventListener('click', e => { e.currentTarget.blur(); if (G.mode === 'play') openMap(); }); $('bpause').addEventListener('click', e => { e.currentTarget.blur(); if (G.mode === 'play') openPause(); });
function begin(s) { audioStart(); S = Object.assign(fresh(), s || {}); $('title').hidden = true; $('app').classList.remove('attitle'); fit(); hero.dir = S.dir; hero.inv = 0; G.recent = []; loadRoom(S.area, S.rx, S.ry); hero.x = S.x; hero.y = S.y; if (S.hp <= 0) S.hp = S.max; checkpoint(); G.mode = 'iris'; G.iris = { t: 28, cb() {} }; hud(); if (document.activeElement) document.activeElement.blur(); if (!s) setTimeout(() => toast('Oda is waiting by the coral-roofed cottage'), 900); }
function toTitle() { closePanel(); G.mode = 'title'; $('dead').hidden = true; $('boss').hidden = true; $('title').hidden = false; $('app').classList.add('attitle'); const s = loadSave(); $('cont').hidden = !s; $('newg').textContent = s ? 'New game' : 'Start'; music('title'); fit(); }
$('newg').addEventListener('click', () => { if (loadSave() && $('newg').dataset.sure !== '1') { $('newg').dataset.sure = '1'; $('newg').textContent = 'Erase save?'; return; } $('newg').dataset.sure = ''; begin(null); }); $('cont').addEventListener('click', () => begin(loadSave())); $('retry').addEventListener('click', retry); $('quit').addEventListener('click', () => { save(); toTitle(); }); $('dquit').addEventListener('click', () => { S.hp = S.max; if (G.cp) Object.assign(S, G.cp); save(); toTitle(); });

// ---------- Touch ----------
const st = $('stick'), nub = $('nub'); let sid = null;
const stickMove = e => { const b = st.getBoundingClientRect(), r = b.width / 2, x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r, m = Math.max(1, Math.hypot(x, y)); let a = x / m, c = y / m; nub.style.transform = `translate(${a * r * .5}px,${c * r * .5}px)`; if (Math.hypot(a, c) < .22) a = c = 0; else { if (Math.abs(a) < .32) a = 0; if (Math.abs(c) < .32) c = 0; const n = Math.hypot(a, c); a /= n; c /= n; } stick.x = a; stick.y = c; };
const stickEnd = e => { if (e.pointerId === sid) { sid = null; stick.x = stick.y = 0; nub.style.transform = ''; } };
st.addEventListener('pointerdown', e => { e.preventDefault(); audioStart(); sid = e.pointerId; st.setPointerCapture(sid); stickMove(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === sid) stickMove(e); }); st.addEventListener('pointerup', stickEnd); st.addEventListener('pointercancel', stickEnd);
for (const b of document.querySelectorAll('[data-act]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); audioStart(); b.setPointerCapture(e.pointerId); press(b.dataset.act); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => lift(b.dataset.act)); b.addEventListener('contextmenu', e => e.preventDefault()); }
if (matchMedia('(pointer: coarse)').matches) $('app').classList.add('touch'); addEventListener('touchstart', () => { if (!$('app').classList.contains('touch')) { $('app').classList.add('touch'); fit(); } }, { once: true, passive: true });

// ---------- Fit & loop ----------
function fit() {
  const r = $('room'), pad = parseFloat(getComputedStyle(r).paddingLeft) * 2, b = { width: r.clientWidth - pad, height: r.clientHeight - pad }, dpr = devicePixelRatio || 1, hudH = $('hud').offsetHeight; let s = Math.min((b.width) / W, (b.height - hudH) / H); const snapS = Math.floor(s * dpr) / dpr; if (snapS / s > .88) s = snapS; s = Math.max(.8, s);
  $('frame').style.width = Math.round(W * s * dpr) / dpr + 'px'; $('stage').style.height = Math.round(H * s * dpr) / dpr + 'px'; $('frame').style.setProperty('--s', s);
}
const ro = new ResizeObserver(fit); ro.observe($('room'));
let last = 0, acc = 0; function frame(n) { const d = Math.min(80, n - last); last = n; acc += d; let c = 0; while (acc >= 16.6 && c < 5) { step(); acc -= 16.667; c++; } if (acc < 0) acc = 0; if (c) draw(); requestAnimationFrame(frame); }
const boot = d => { if (d && d.save) hotSave = d.save; toTitle(); fit(); if (d && d.playing && hotSave) begin(hotSave); if (!loop) { loop = 1; requestAnimationFrame(frame); } }; let loop = 0;
if (window.claude && window.claude.hot) { window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ save: hotSave, playing: G.mode !== 'title' })); window.claude.hot.ready ? window.claude.hot.ready(boot) : boot(window.claude.hot.data || {}); } else boot({});
window.saltwick = { G, get S() { return S; }, hero, step, draw, down, hit, press, lift, warp, loadRoom, fit, blocked, spikesUp, solve };
}
