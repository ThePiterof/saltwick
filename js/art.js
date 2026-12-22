// Art: every sprite and tile in the game is drawn here, in code.
const PAL = {
  K:'#1d2233', Y:'#f8cb4a', y:'#cf8c2b', S:'#f4c7a0', s:'#c98c6b', W:'#f8f3e4', R:'#ea6450', r:'#a53c42',
  B:'#4480bd', b:'#294a74', G:'#5ea863', g:'#2f6b4f', N:'#8f6040', n:'#58382e', L:'#c0cad5', l:'#75818f',
  P:'#7e5cab', p:'#4b3573', C:'#8eeae6', c:'#3a9ba3', O:'#f4a040', M:'#f3a4b6', H:'#6b4a35', U:'#4480bd', u:'#294a74', V:'#f4c7a0'
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctxOf = c => { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };

function sprite(rows, swap) {
  const w = Math.max(...rows.map(r => r.length)), c = mk(w, rows.length), x = ctxOf(c);
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    if (ch === '.' || ch === ' ') return;
    x.fillStyle = (swap && swap[ch]) || PAL[ch] || '#f0f'; x.fillRect(i, j, 1, 1);
  }));
  return c;
}
function flip(c) { const o = mk(c.width, c.height), x = ctxOf(o); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; }
function tintAll(c, col) { const o = mk(c.width, c.height), x = ctxOf(o); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return o; }

// Pixel-exact ellipse and line, so big shapes match the hand-drawn sprites
function pe(x, cx, cy, rx, ry, col) {
  x.fillStyle = col;
  for (let j = Math.ceil(-ry); j <= ry; j++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)));
    const a = Math.round(cx - w), b = Math.round(cx + w); x.fillRect(a, Math.round(cy + j), Math.max(1, b - a), 1);
  }
}
function pl(x, x0, y0, x1, y1, col, t = 1) {
  x.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) x.fillRect(Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t);
}

// ---------- Characters ----------
const HERO_D = `
................
.....KKKKKK.....
....KYYYYYYK....
...KYYWYYYYYK...
...KYYYYYYYYK...
..KyyyyyyyyyyK..
..KKSSSSSSSSKK..
...KSKSSSSKSK...
...KSKSSSSKSK...
...KKSSSSSSKK...
...KRRRRRRRRK...
..KYYYYKYYYYYK..
..KSYYYKYYYYSK..
...KyyyyyyyyK...`.slice(1).split('\n');
const HERO_U = `
................
.....KKKKKK.....
....KYYYYYYK....
...KYYYYYYYYK...
...KYYYYYYYYK...
..KyyyyyyyyyyK..
..KYYYYYYYYYYK..
...KYYYYYYYYK...
...KYYYYYYYYK...
...KKyyyyyyKK...
...KRRRRRRRRK...
..KYYYYYYYRRYK..
..KSYYYYYYRYSK..
...KyyyyyyyyK...`.slice(1).split('\n');
const HERO_S = `
................
.....KKKKKK.....
....KYYYYYYK....
...KYYYYWYYYK...
...KYYYYYYYYK...
...KyyyyyyyyyyK.
...KYYSSSSSSKK..
...KYYSSSKSSK...
...KYSSSSKSSK...
....KSSSSSSK....
..RRRRRRRRRK....
.RR.KYYYYYYK....
....KYYSYYYK....
....KyyyyyyK....`.slice(1).split('\n');
const LEGS = {
  d: [['...KbbKKKKbbK...', '...KKK....KKK...'], ['....KKKKKKbbK...', '.........KKKK...'], ['...KbbKKKKKK....', '...KKKK.........']],
  s: [['....KbbKKbbK....', '....KKK..KKK....'], ['...KbbKKKKbbK...', '...KKK....KKK...'], ['.....KKbbKK.....', '......KKKK......']]
};
const heroSet = (body, legs) => legs.map(l => sprite([...body, ...l]));
const NPC = `
................
.....KKKKKK.....
....KHHHHHHK....
...KHHHHHHHHK...
...KHHSSSSHHK...
...KHSSSSSSHK...
...KSKSSSSKSK...
...KSKSSSSKSK...
...KSVVVVVVSK...
....KVVVVVVK....
...KUUUVVUUUK...
..KUUUUUUUUUUK..
..KSUUUUUUUUSK..
...KuuuuuuuuK...
...KnnKKKKnnK...
...KKK....KKK...`.slice(1).split('\n');
const PELICAN = `
......KKKK
.....KWWWWK
.....KWKWWK
.KKKKKWWWWK
KOOOOOOWWWK
KOOOOOOWWK
.KOOOOKWWK
..KKKK.KWWKKKK
.......KWWWWWWKK
......KRRRRRRWWWK
......KWWWWWWWLWK
......KWWWWWLLLLK
......KWWWWLLLLK
.......KWWWWWWK
........KKKKKK
.........KO.KO
.........KO.KO
........KOO.KOO`.slice(1).split('\n');
const MURK = `
................
......KKKK......
....KKPPPPKK....
...KPPMPPPPPK...
..KPPPPPPPPPPK..
..KPPCCPPCCPPK..
..KPPCWPPCWPPK..
.KPPPPPPPPPPPPK.
.KPPPPPPPPPPPPK.
.KpPPPPPPPPPPpK.
.KppPPPPPPPPppK.
.KppppppppppppK.
..KpKppKKppKpK..
...K.KK..KK.K...`.slice(1).split('\n');
const CRAB = `
..KK........KK..
.KRRK......KRRK.
.KRKK......KKRK.
.KRRK......KRRK.
..KRK.KKKK.KRK..
...KKKRRRRKKK...
...KRWKRRWKRK...
..KRRWKRRWKRRK..
..KRRRRRRRRRRK..
..KrRRRRRRRRrK..
...KrrrrrrrrK...
..K.KKKKKKKK.K..
.K..K.K..K.K..K.`.slice(1).split('\n');
const FLIT_A = `
.KK..........KK.
KLLK........KLLK
KLMLK.KKKK.KLMLK
KLMMLKllllKLMMLK
.KLMMKWllWKMMLK.
.KLLLKllllKLLLK.
..KKLKllllKLKK..
....KKllllKK....
...KLLKllKLLK...
...KLK.KK.KLK...
....K......K....`.slice(1).split('\n');
const FLIT_B = `
................
......KKKK......
.....KllllK.....
..KKKKWllWKKKK..
.KLLLKllllKLLLK.
.KLMMKllllKMMLK.
.KLMMKllllKMMLK.
..KLLKKllKKLLK..
...KK..KK..KK...`.slice(1).split('\n');
const SPIT = `
.......KK.......
....KKKMMKKK....
...KMMMMMMMMK...
..KMMWKMMWKMMK..
..KMMWKMMWKMMK..
..KMMMMMMMMMMK..
..KMMKKKKKKMMK..
..KMMKrrrrKMMK..
...KMMKKKKMMK...
....KKKMMKKK....
......KGGK......
.KKK..KGGK..KKK.
KGGGKKKGGKKKGGGK
.KgGGGGGGGGGGgK.
..KKggggggggKK..
....KKKKKKKK....`.slice(1).split('\n');
const HUSK = `
.....KKKKKK.....
...KKccccccKK...
..KcCCcccccccK..
..KcCcccKccccK..
.KcccccKKKcccccK
.KcccccKKKcccccK
.KccccKKKKKccccK
.KKKKKKKKKKKKKKK
.KLLLLLLLLLLLLK.
..KLKLLLLLLKLK..
..KLKLLLLLLKLK..
..KLLLLLLLLLLK..
...KllllllllK...
....KKKKKKKK....
...KK.K..K.KK...`.slice(1).split('\n');
const WISP = `
.......KK.......
......KCCK......
.....KCCCCK.....
....KCCWWCCK....
...KCCWWWWCCK...
...KCKWWWWKCK...
...KCKWWWWKCK...
...KCCWWWWCCK...
...KcCCWWCCcK...
....KcCCCCcK....
.....KcKKcK.....
......K..K......`.slice(1).split('\n');

// ---------- Items & icons ----------
const IC = {
  flame: `
....K....
...KOK...
..KOOK...
..KOYOK..
.KOYYOK..
.KOYWYOK.
.KOYWYOK.
..KOYOK..
...KKK...`,
  shell: `
...KKK...
.KKMWMKK.
KMWMWMWMK
KMWMWMWMK
KRMWMWMRK
.KRMWMRK.
..KRMRK..
...KKK...`,
  key: `
..KKKK...
.KLWWLK..
KLK..KLK.
KLK..KLK.
.KLLLLK..
..KKLK...
...KLKK..
...KLLLK.
...KLKK..
...KLLK..
....KK...`,
  orb: `
..KKKK..
.KcCCcK.
KcCWWCcK
KCCWWCCK
KCCCCCCK
KcCCCCcK
.KcccCK.
..KKKK..`,
  tonic: `
...KKKK..
...KNNK..
...KLLK..
..KLWLLK.
.KLRRRRLK
.KRRMRRRK
.KRMRRRRK
.KRRRRRrK
..KKKKKK.`,
  candle: `
.....K.....
....KOK....
....KYK....
....KOK....
.....K.....
...KKKKK...
...KWWLK...
...KWWLK...
...KWWLK...
...KWWLK...
.KKKKKKKKK.
.KyYYYYYyK.
..KKKKKKK..`,
  shard: `
......KK....
.....KWCK...
....KWCCK...
...KWCCCcK..
..KWWCCCcK..
.KWWCCCCcK..
.KCCWCCccK..
..KCCCCcK...
...KCCccK...
....KCcK....
.....KK.....`,
  ember: `
....KKKK....
...K....K...
..KKKKKKKK..
..KnNNNNnK..
..KKKKKKKK..
..KYOOOOYK..
..KOYWWYOK..
..KOYWWYOK..
..KYOYYOYK..
..KKKKKKKK..
..KnNNNNnK..
..KKKKKKKK..`,
  chime: `
.KKKKKKKKKK.
.KnNNNNNNnK.
.KKKKKKKKKK.
..KC.KC.KC..
..KCKKCKKCK.
..KCKKCKKCK.
..KWKKCKKWK.
..KKKKWKKKK.
.....KKK....
......C.....
.....CWC....
......C.....`,
  coat: `
...KKKKKK...
..KYYKKYYK..
.KYYYYYYYYK.
KYYKYYYYKYYK
KYYKYYYYKYYK
KKKKYYYYKKKK
...KYYYYK...
...KYYYYK...
...KyyyyK...
...KKKKKK...`,
  cap: `
....KKKK....
...KLWLLK...
..KLWLLLlK..
..KLLLLLlK..
..KLLLLllK..
..KKKKKKKK..
....KNNK....
....KNNK....
....KnNK....
....KKKK....`,
  glass: `
..KKKKKKKK..
.KLWWWLLLLK.
KLWKKKKKKLLK
KLKCCCCCCKLK
KLKCWWCCCKLK
KLKCWCCCCKLK
KLKCCCCCCKLK
KLKCCCCccKLK
KLLKKKKKKLlK
.KLLLLLLLlK.
..KKKKKKKK..`
};

const ART = {};
function buildArt() {
  const F = r => flip(sprite(r));
  ART.hero = { d: heroSet(HERO_D, LEGS.d), u: heroSet(HERO_U, LEGS.d), r: heroSet(HERO_S, LEGS.s) };
  ART.hero.l = ART.hero.r.map(flip);
  ART.oda = sprite(NPC, { H:'#dfe4e8', V:'#eef1f2', U:'#35638f', u:'#234463' });
  ART.pim = sprite(NPC, { H:'#ea6450', U:'#5ea863', u:'#2f6b4f', S:'#c98a62', V:'#c98a62' });
  ART.bette = sprite(NPC, { H:'#7a3f2c', U:'#d9739a', u:'#9c4a70' });
  ART.fenn = sprite(NPC, { H:'#3f6b52', V:'#8fae8a', U:'#6d5a45', u:'#463829', S:'#b9c79a' });
  ART.drowned = sprite(NPC, { H:'#2c5a4e', S:'#7fb8a6', V:'#5f9d8e', U:'#3c4a5e', u:'#263040', n:'#222b38' });
  ART.pelican = sprite(PELICAN);
  ART.murk = sprite(MURK); ART.crab = sprite(CRAB); ART.flit = [sprite(FLIT_A), sprite(FLIT_B)];
  ART.spit = sprite(SPIT); ART.husk = sprite(HUSK); ART.wisp = sprite(WISP);
  for (const k in IC) ART[k] = sprite(IC[k].slice(1).split('\n'));
  ART.bigkey = sprite(IC.key.slice(1).split('\n'), { L:'#f8cb4a', W:'#fff6da' });
  ART.flameHalf = (() => { const c = mk(9, 9), x = ctxOf(c); x.drawImage(tintAll(ART.flame, '#3a4a63'), 0, 0); x.drawImage(ART.flame, 0, 0, 5, 9, 0, 0, 5, 9); return c; })();
  ART.flameOut = tintAll(ART.flame, '#3a4a63');
  ART.white = new Map();
  ART.tree = [tree(0), tree(1), tree(2)]; ART.pine = [pine(0), pine(1)];
  ART.bush = bush(); ART.bramble = bramble(); ART.pot = pot(); ART.block = block(); ART.tallgrass = tallgrass();
  ART.chest = [chest(false), chest(true)]; ART.sign = sign(); ART.lamp = [lamp(false), lamp(true)]; ART.brazier = brazier();
  ART.house = {}; for (const [k, c1, c2] of [['coral', '#e0634f', '#a83f42'], ['teal', '#3f97a0', '#27656f'], ['plum', '#8763a8', '#553b78']]) ART.house[k] = house(c1, c2);
  ART.stall = stall(); ART.wreck = wreck(); ART.hollow = hollow(); ART.lighthouse = [lighthouse(false), lighthouse(true)];
}
const whiteOf = c => { let w = ART.white.get(c); if (!w) ART.white.set(c, w = tintAll(c, '#fff')); return w; };

// ---------- Scenery ----------
const rnd = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function leafBall(x, cx, cy, r, cols, seed) {
  pe(x, cx, cy, r + 1, r + 1, PAL.K); pe(x, cx, cy, r, r, cols[0]);
  pe(x, cx - r * .15, cy - r * .2, r * .82, r * .75, cols[1]); pe(x, cx - r * .3, cy - r * .4, r * .5, r * .42, cols[2]);
  for (let i = 0; i < r * 3; i++) { const a = rnd(i, seed) * 6.28, d = rnd(i, seed, 1) * r * .85; x.fillStyle = cols[(rnd(i, seed, 2) * 3) | 0]; x.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 2, 1); }
}
function tree(v) {
  const c = mk(22, 28), x = ctxOf(c);
  x.fillStyle = PAL.K; x.fillRect(7, 18, 8, 9); x.fillStyle = PAL.n; x.fillRect(8, 18, 6, 8); x.fillStyle = PAL.N; x.fillRect(8, 18, 3, 7);
  leafBall(x, 11, 11, 9.5, [['#2f6e57', '#469067', '#6bb376'], ['#2b6660', '#3f8a70', '#62ac7d'], ['#3a6f4d', '#5a975a', '#86b867']][v], v + 3);
  return c;
}
function pine(v) {
  const c = mk(20, 30), x = ctxOf(c), cols = v ? ['#234f55', '#34716a', '#52967a'] : ['#28584f', '#3b7a62', '#5b9d72'];
  x.fillStyle = PAL.K; x.fillRect(7, 22, 6, 7); x.fillStyle = PAL.n; x.fillRect(8, 22, 4, 6);
  for (const [y0, h, w] of [[13, 12, 9], [7, 11, 7.5], [0, 11, 5.5]]) for (let j = 0; j < h; j++) {
    const q = Math.round(1 + w * j / h); x.fillStyle = PAL.K; x.fillRect(10 - q - 1, y0 + j, q * 2 + 2, j === h - 1 ? 2 : 1);
    if (j > 0) { x.fillStyle = cols[0]; x.fillRect(10 - q, y0 + j, q * 2, 1); x.fillStyle = cols[1]; x.fillRect(10 - q, y0 + j, Math.round(q * 1.3), 1); if (j < h - 3) { x.fillStyle = cols[2]; x.fillRect(10 - q + 1, y0 + j, Math.max(1, Math.round(q * .5)), 1); } }
  }
  return c;
}
function bush() { const c = mk(18, 18), x = ctxOf(c); leafBall(x, 9, 9, 7, ['#3a7a4c', '#57a05c', '#8cc873'], 9); for (const [a, b] of [[5, 8], [11, 6], [10, 12]]) { x.fillStyle = PAL.M; x.fillRect(a, b, 2, 2); x.fillStyle = PAL.W; x.fillRect(a, b, 1, 1); } return c; }
function bramble() {
  const c = mk(18, 20), x = ctxOf(c);
  for (let i = 0; i < 7; i++) { let a = rnd(i, 5) * 6.28, px = 9 + Math.cos(a) * 7, py = 11 + Math.sin(a) * 7, qx = 9 - Math.cos(a + .8) * 7, qy = 11 - Math.sin(a + .8) * 7; pl(x, px, py, qx, qy, PAL.K, 4); }
  for (let i = 0; i < 7; i++) { let a = rnd(i, 5) * 6.28, px = 9 + Math.cos(a) * 7, py = 11 + Math.sin(a) * 7, qx = 9 - Math.cos(a + .8) * 7, qy = 11 - Math.sin(a + .8) * 7; pl(x, px, py, qx, qy, i % 2 ? '#8a4f63' : '#6b3b56', 2);
    for (let k = 0; k < 3; k++) { const t = .2 + k * .3; x.fillStyle = '#e7b9b0'; x.fillRect(Math.round(px + (qx - px) * t), Math.round(py + (qy - py) * t) - 1, 1, 2); } }
  return c;
}
function pot() { const c = mk(14, 15), x = ctxOf(c); pe(x, 7, 9, 6, 5.5, PAL.K); pe(x, 7, 9, 5, 4.5, '#b06a48'); pe(x, 5.5, 8, 2.5, 3, '#d8926a'); x.fillStyle = PAL.K; x.fillRect(3, 1, 8, 4); x.fillStyle = '#c67f59'; x.fillRect(4, 2, 6, 2); x.fillStyle = PAL.C; x.fillRect(3, 9, 8, 1); return c; }
function block() { const c = mk(16, 20), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(0, 0, 16, 20); x.fillStyle = '#8d97a8'; x.fillRect(1, 1, 14, 12); x.fillStyle = '#b6c0cc'; x.fillRect(1, 1, 14, 1); x.fillRect(1, 1, 1, 12); x.fillStyle = '#5d6678'; x.fillRect(1, 14, 14, 5); x.fillStyle = '#6d778a'; x.fillRect(4, 4, 8, 6); x.fillStyle = '#e2c46a'; x.fillRect(7, 4, 2, 6); x.fillRect(5, 6, 6, 2); return c; }
function tallgrass() { const c = mk(16, 14), x = ctxOf(c); for (let i = 0; i < 9; i++) { const a = 1 + i * 1.7, h = 7 + rnd(i, 2) * 5, l = (rnd(i, 7) - .5) * 4; pl(x, a, 13, a + l, 13 - h, i % 3 ? '#4f9a5b' : '#8bc36d', 1); pl(x, a + 1, 13, a + 1 + l, 14 - h, '#35754f', 1); } return c; }
function chest(open) {
  const c = mk(16, 16), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(1, open ? 1 : 3, 14, open ? 14 : 12);
  if (open) { x.fillStyle = PAL.n; x.fillRect(2, 2, 12, 4); x.fillStyle = '#12151f'; x.fillRect(2, 7, 12, 3); } else { x.fillStyle = PAL.N; x.fillRect(2, 4, 12, 4); x.fillStyle = '#b37c50'; x.fillRect(2, 4, 12, 1); }
  x.fillStyle = PAL.N; x.fillRect(2, open ? 10 : 9, 12, open ? 4 : 5); x.fillStyle = PAL.c; for (const a of [3, 11]) x.fillRect(a, open ? 10 : 4, 2, open ? 4 : 10); x.fillStyle = PAL.Y; if (!open) x.fillRect(7, 7, 2, 4); return c;
}
function sign() { const c = mk(16, 16), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(1, 2, 14, 9); x.fillRect(6, 10, 4, 6); x.fillStyle = PAL.N; x.fillRect(2, 3, 12, 7); x.fillStyle = '#b37c50'; x.fillRect(2, 3, 12, 1); x.fillStyle = PAL.n; x.fillRect(4, 5, 8, 1); x.fillRect(4, 7, 6, 1); x.fillRect(7, 11, 2, 4); return c; }
function lamp(on) {
  const c = mk(16, 34), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(6, 12, 4, 20); x.fillRect(4, 29, 8, 5); x.fillStyle = '#3d5868'; x.fillRect(7, 12, 2, 18); x.fillRect(5, 30, 6, 3); x.fillStyle = '#6d8fa0'; x.fillRect(7, 12, 1, 18);
  x.fillStyle = PAL.K; x.fillRect(3, 3, 10, 11); x.fillRect(5, 0, 6, 4); x.fillStyle = '#3d5868'; x.fillRect(6, 1, 4, 2); x.fillStyle = on ? PAL.O : '#33475a'; x.fillRect(4, 4, 8, 8); if (on) { x.fillStyle = PAL.Y; x.fillRect(5, 5, 6, 7); x.fillStyle = PAL.W; x.fillRect(7, 7, 2, 4); } else { x.fillStyle = '#5b7488'; x.fillRect(5, 5, 1, 4); } return c;
}
function brazier() { const c = mk(16, 18), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(1, 5, 14, 6); x.fillRect(3, 10, 10, 3); x.fillRect(5, 12, 6, 5); x.fillRect(3, 15, 10, 3); x.fillStyle = '#7b6a7e'; x.fillRect(2, 6, 12, 4); x.fillStyle = '#a593a8'; x.fillRect(2, 6, 12, 1); x.fillStyle = '#54465c'; x.fillRect(6, 12, 4, 4); x.fillRect(4, 16, 8, 1); x.fillStyle = '#2a2230'; x.fillRect(3, 5, 10, 2); return c; }
function win(x, a, b, w = 7, h = 7) { x.fillStyle = PAL.K; x.fillRect(a - 1, b - 1, w + 2, h + 2); x.fillStyle = '#ffd873'; x.fillRect(a, b, w, h); x.fillStyle = '#fff0b8'; x.fillRect(a, b, w - 3, h - 3); x.fillStyle = PAL.n; x.fillRect(a + (w >> 1), b, 1, h); x.fillRect(a, b + (h >> 1), w, 1); }
function shingles(x, X, Y, W, H, c1, c2, c3) { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const r = (j / 4) | 0, e = j % 4 === 3 || (i + (r % 2) * 3) % 6 === 0; x.fillStyle = e ? c2 : (j % 4 === 0 ? c3 : c1); x.fillRect(X + i, Y + j, 1, 1); } }
function house(c1, c2) {
  const c = mk(68, 62), x = ctxOf(c);
  x.fillStyle = PAL.K; x.fillRect(4, 26, 60, 36); x.fillStyle = '#ead9bb'; x.fillRect(5, 27, 58, 34); x.fillStyle = '#c9b08f'; x.fillRect(5, 34, 58, 3); x.fillRect(5, 57, 58, 4);
  for (let i = 0; i < 26; i++) { x.fillStyle = '#d8c3a1'; x.fillRect(6 + ((rnd(i, 1) * 52) | 0), 38 + ((rnd(i, 2) * 18) | 0), 4, 1); }
  x.fillStyle = PAL.K; x.fillRect(46, 0, 10, 14); x.fillStyle = '#9a6a5a'; x.fillRect(47, 1, 8, 12); x.fillStyle = '#c08a74'; x.fillRect(47, 1, 8, 2);
  for (let j = 0; j < 26; j++) { const q = Math.round(26 + Math.min(j, 12) * .65); x.fillStyle = PAL.K; x.fillRect(34 - q, 7 + j, q * 2, 1); }
  x.save(); x.beginPath(); x.moveTo(9, 8); x.lineTo(59, 8); x.lineTo(67, 20); x.lineTo(67, 32); x.lineTo(1, 32); x.lineTo(1, 20); x.clip(); shingles(x, 2, 8, 64, 24, c1, c2, '#ffffff33'); x.restore();
  x.fillStyle = PAL.K; x.fillRect(0, 32, 68, 2);
  x.fillStyle = PAL.K; x.fillRect(27, 42, 14, 20); x.fillStyle = PAL.N; x.fillRect(28, 43, 12, 18); x.fillStyle = PAL.n; x.fillRect(32, 43, 1, 18); x.fillRect(36, 43, 1, 18); x.fillStyle = PAL.Y; x.fillRect(37, 52, 2, 2);
  win(x, 11, 43, 9, 8); win(x, 48, 43, 9, 8); return c;
}
function stall() {
  const c = mk(52, 40), x = ctxOf(c); x.fillStyle = PAL.K; x.fillRect(2, 10, 3, 30); x.fillRect(47, 10, 3, 30); x.fillRect(1, 25, 50, 14); x.fillStyle = PAL.N; x.fillRect(2, 26, 48, 12); x.fillStyle = '#b37c50'; x.fillRect(2, 26, 48, 3); x.fillStyle = PAL.n; for (let i = 0; i < 6; i++) x.fillRect(9 + i * 8, 29, 1, 9);
  for (let i = 0; i < 8; i++) { x.fillStyle = PAL.K; x.fillRect(1 + i * 6.2, 1, 8, 13); } for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? PAL.W : PAL.R; x.fillRect(Math.round(2 + i * 6), 2, 6, 10); x.fillRect(Math.round(3 + i * 6), 12, 4, 1); }
  return c;
}
function wreck() {
  const c = mk(100, 72), x = ctxOf(c);
  pl(x, 52, 34, 66, 1, PAL.K, 5); pl(x, 52, 34, 66, 2, PAL.N, 3); pl(x, 45, 13, 80, 22, PAL.K, 3); pl(x, 45, 13, 80, 22, PAL.N, 1);
  x.fillStyle = PAL.K; x.beginPath(); x.moveTo(47, 14); x.lineTo(77, 22); x.lineTo(70, 38); x.lineTo(62, 31); x.lineTo(50, 36); x.fill(); x.fillStyle = '#cdbfae'; x.beginPath(); x.moveTo(49, 16); x.lineTo(74, 23); x.lineTo(69, 35); x.lineTo(62, 29); x.lineTo(52, 33); x.fill();
  for (let i = 0; i < 100; i++) { const t = i / 99, top = Math.round(30 + 14 * Math.sin(t * 3.14) - (t > .8 ? (t - .8) * 90 : 0) - (t < .12 ? (.12 - t) * 60 : 0)), bot = Math.round(71 - Math.pow(Math.abs(t - .5) * 2, 4) * 18);
    x.fillStyle = PAL.K; x.fillRect(i, top - 1, 1, bot - top + 2); for (let y = top; y < bot; y++) { const k = (y - top) % 7; x.fillStyle = k === 6 ? '#3d2a2b' : k === 0 ? '#a87955' : y > bot - 6 ? '#4f6b5c' : '#7d5542'; x.fillRect(i, y, 1, 1); } x.fillStyle = PAL.R; x.fillRect(i, top + 2, 1, 2); }
  for (const a of [18, 78]) { pe(x, a, 55, 5, 5, PAL.K); pe(x, a, 55, 4, 4, '#ffd873'); x.fillStyle = PAL.K; x.fillRect(a, 51, 1, 9); }
  x.fillStyle = PAL.K; pe(x, 50, 58, 10, 11, PAL.K); x.fillRect(40, 58, 20, 14); pe(x, 50, 59, 8, 9, '#12151f'); x.fillStyle = '#12151f'; x.fillRect(42, 59, 16, 13); pl(x, 41, 52, 47, 58, '#7d5542', 2); pl(x, 59, 50, 54, 57, '#7d5542', 2); return c;
}
function hollow() {
  const c = mk(108, 92), x = ctxOf(c);
  for (let i = 0; i < 9; i++) { const a = 10 + i * 11; pl(x, 54, 60, a, 90, PAL.K, 9); } for (let i = 0; i < 9; i++) { const a = 10 + i * 11; pl(x, 54, 60, a, 89, i % 2 ? '#6d4a3a' : '#7f583f', 6); }
  x.fillStyle = PAL.K; x.fillRect(29, 30, 50, 60); x.fillStyle = '#7f583f'; x.fillRect(31, 30, 46, 59); x.fillStyle = '#9a7050'; x.fillRect(33, 30, 9, 56); x.fillStyle = '#57392f'; x.fillRect(64, 30, 12, 59); for (let i = 0; i < 14; i++) { x.fillStyle = '#5c3e32'; x.fillRect(34 + ((rnd(i, 4) * 40) | 0), 36, 1, 10 + rnd(i, 6) * 40); }
  for (const [a, b, r] of [[20, 32, 15], [88, 32, 15], [36, 18, 16], [72, 18, 16], [54, 26, 20], [54, 14, 13]]) leafBall(x, a, b, r, ['#2d6458', '#3f8767', '#6bb376'], a);
  pe(x, 54, 72, 12, 14, PAL.K); x.fillStyle = PAL.K; x.fillRect(42, 72, 24, 20); pe(x, 54, 73, 10, 12, '#12151f'); x.fillStyle = '#12151f'; x.fillRect(44, 73, 20, 19); for (const [a, b] of [[36, 58], [73, 62], [40, 84], [70, 82]]) { pe(x, a, b, 3, 2, '#8eeae6'); x.fillStyle = PAL.W; x.fillRect(a - 1, b + 2, 2, 3); } return c;
}
function lighthouse(on) {
  const c = mk(76, 124), x = ctxOf(c);
  for (let j = 0; j < 84; j++) { const w = 15 + j * .16; x.fillStyle = PAL.K; x.fillRect(Math.round(38 - w - 1), 38 + j, Math.round(w * 2 + 2), 1); const red = ((j / 17) | 0) % 2 === 0; x.fillStyle = red ? PAL.R : PAL.W; x.fillRect(Math.round(38 - w), 38 + j, Math.round(w * 2), 1); x.fillStyle = red ? PAL.r : '#c9cfd6'; x.fillRect(Math.round(38 + w * .35), 38 + j, Math.round(w * .65), 1); x.fillStyle = red ? '#ff8f78' : '#fff'; x.fillRect(Math.round(38 - w + 2), 38 + j, 3, 1); }
  x.fillStyle = PAL.K; x.fillRect(16, 32, 44, 8); x.fillStyle = '#5a7486'; x.fillRect(17, 33, 42, 3); x.fillStyle = '#3a5060'; x.fillRect(17, 36, 42, 3);
  x.fillStyle = PAL.K; x.fillRect(23, 14, 30, 19); x.fillStyle = on ? PAL.O : '#2c3d52'; x.fillRect(24, 15, 28, 17); if (on) { x.fillStyle = PAL.Y; x.fillRect(27, 15, 22, 17); x.fillStyle = PAL.W; x.fillRect(32, 17, 12, 13); } else { x.fillStyle = '#4a6076'; x.fillRect(26, 17, 3, 10); } x.fillStyle = PAL.K; for (const a of [31, 44]) x.fillRect(a, 14, 1, 19);
  for (let j = 0; j < 11; j++) { const w = 3 + j * 1.5; x.fillStyle = PAL.K; x.fillRect(Math.round(38 - w - 1), 3 + j, Math.round(w * 2 + 2), 1); x.fillStyle = PAL.r; x.fillRect(Math.round(38 - w), 3 + j, Math.round(w * 2), 1); x.fillStyle = PAL.R; x.fillRect(Math.round(38 - w), 3 + j, Math.round(w), 1); } x.fillStyle = PAL.K; x.fillRect(37, 0, 2, 4);
  win(x, 35, 62, 6, 7); win(x, 35, 82, 6, 7);
  pe(x, 38, 108, 9, 9, PAL.K); x.fillStyle = PAL.K; x.fillRect(29, 108, 18, 16); pe(x, 38, 108, 7, 7, '#12151f'); x.fillStyle = '#12151f'; x.fillRect(31, 108, 14, 16); return c;
}

// ---------- Ground painter ----------
// Classifies every pixel, wobbling tile borders so paths and shores look hand-drawn, then shades it.
const KIND = { ':':1, '=':7, 's':2, '~':3, '#':4 };
const nz = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, s = t => t * t * (3 - 2 * t), u = s(f), v = s(g); return (rnd(xi, yi) * (1 - u) + rnd(xi + 1, yi) * u) * (1 - v) + (rnd(xi, yi + 1) * (1 - u) + rnd(xi + 1, yi + 1) * u) * v; };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BIOME = {
  meadow: ['#6fb56c', '#7fc274', '#93cf80'], forest: ['#4f9468', '#5da070', '#70ae78'], marsh: ['#7b9a63', '#8aa66b', '#9ab276'], moor: ['#8c9c74', '#9aa87c', '#adb688'], shore: ['#79b873', '#8ac57b', '#9dd187']
};
const THEME = {
  d1: { floor: ['#8a6a58', '#7b5c4e', '#5f463f'], top: '#3a3340', face: ['#6d4e48', '#573c3c', '#8f6b5c'], water: 1, plank: 1 },
  d2: { floor: ['#7d8060', '#6e7257', '#5b5f4b'], top: '#2f3d38', face: ['#6a4f3e', '#503a31', '#8a6a4f'], water: 1 },
  lh: { floor: ['#9a9bb0', '#8b8ca3', '#73748d'], top: '#38344c', face: ['#b9655f', '#93484f', '#e9e2d6'], water: 1, tile: 1 }
};
function paintGround(room, area, biome) {
  const W = 320, H = 176, c = mk(W, H), x = ctxOf(c), im = x.createImageData(W, H), d = im.data, K = new Uint8Array(W * H), th = THEME[area], ox = room.rx * W, oy = room.ry * H;
  const at = (tx, ty) => room.t[Math.max(0, Math.min(10, ty))][Math.max(0, Math.min(19, tx))];
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    let k;
    if (th) { const q = at(X >> 4, y >> 4); k = q === '#' ? 6 : q === '~' ? 3 : 5; }
    else {
      const wx = (nz((X + ox) / 7, (y + oy) / 7) - .5) * 9, wy = (nz((X + ox) / 7 + 90, (y + oy) / 7 + 40) - .5) * 9, raw = at(X >> 4, y >> 4);
      if (raw === '#' || raw === '=') k = KIND[raw]; else { const q = at(Math.floor((X + wx) / 16), Math.floor((y + wy) / 16)); k = q === '#' || q === '=' ? KIND[raw] || 0 : KIND[q] || 0; }
    }
    K[y * W + X] = k;
  }
  const kk = (X, y) => X < 0 || y < 0 || X >= W || y >= H ? -1 : K[y * W + X], g = (BIOME[biome] || BIOME.meadow).map(hex), C = {};
  const h = s => C[s] || (C[s] = hex(s));
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const k = K[y * W + X], n = nz((X + ox) / 22, (y + oy) / 22), r = rnd(X + ox, y + oy), q = nz((X + ox) / 5, (y + oy) / 5); let o;
    if (k === 0) { o = n > .6 ? g[2] : n > .36 ? g[1] : g[0]; if (r > .985) o = g[2]; if (r < .02) o = g[0]; if (kk(X, y - 1) === 4 || kk(X, y - 2) === 4) o = h('#3b6b54'); }
    else if (k === 1) { o = q > .62 ? h('#dcbd8c') : h('#cfab7a'); if (r > .97) o = h('#b08c62'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (kk(X + a, y + b) === 0) o = h('#a98a5d'); }
    else if (k === 2) { o = q > .6 ? h('#f3deb0') : h('#ead09c'); if (r > .985) o = h('#cfae7c'); if (r < .004) o = h('#f6f1e1'); if (kk(X, y + 1) === 0 || kk(X, y - 1) === 0) o = h('#c9b07e'); }
    else if (k === 3) {
      let e = 9; for (let i = 1; i < 7; i++) { if ([kk(X + i, y), kk(X - i, y), kk(X, y + i)].some(v => v !== 3 && v !== -1)) { e = i; break; } }
      let up = 9; for (let i = 1; i < 8; i++) { const v = kk(X, y - i); if (v !== 3 && v !== -1) { up = i; break; } }
      if (th) { o = up < 5 ? h('#2a3344') : e < 2 ? h('#2f4b5c') : n > .5 ? h('#2f7d8c') : h('#2b7181'); }
      else o = up < 4 ? h(up === 3 ? '#e6f7ee' : '#8f7458') : e < 2 || up < 6 ? h('#d5f2ea') : e < 5 ? h('#5fbfc2') : n > .55 ? h('#3aa0b0') : h('#3493a6');
    }
    else if (k === 4) {
      const face = at(X >> 4, (y >> 4) + 1) !== '#' && (y >> 4) < 10, ly = y & 15;
      if (face) { const st = nz((X + ox) / 3, (y + oy) / 14); o = ly < 2 ? h('#c9c3b0') : ly > 13 ? h('#4e4a5a') : st > .55 ? h('#8d8790') : st > .35 ? h('#7a7483') : h('#625d70'); }
      else { o = n > .5 ? h('#a6b090') : h('#99a486'); if (r > .97) o = h('#c0c6a4'); if (q > .78) o = h('#8b9680'); if (kk(X - 1, y) !== 4 && kk(X - 1, y) !== -1 || kk(X + 1, y) !== 4 && kk(X + 1, y) !== -1 || kk(X, y - 1) !== 4 && kk(X, y - 1) !== -1) o = h('#5c6358'); }
    }
    else if (k === 7) { const vert = at((X >> 4), (y >> 4) - 1) === '=' || at((X >> 4), (y >> 4) + 1) === '=' || true; const l = vert ? y % 6 : X % 6; o = l === 5 ? h('#5b3d31') : l === 0 ? h('#c0905f') : q > .5 ? h('#a27449') : h('#94683f'); const lx = X & 15; if (kk(X - 1, y) === 3 || kk(X + 1, y) === 3) o = h('#4a3029'); }
    else if (k === 5) {
      const f = th.floor.map(hex);
      if (th.plank) { const off = ((y >> 3) * 37) % 64; o = (y & 7) === 7 ? f[2] : (X + off) % 64 === 0 ? f[2] : q > .55 ? f[0] : f[1]; if ((y & 7) === 3 && ((X + off) % 64 === 3 || (X + off) % 64 === 61)) o = f[2]; }
      else if (th.tile) { o = (X & 15) === 15 || (y & 15) === 15 ? f[2] : ((X >> 4) + (y >> 4)) % 2 ? f[0] : f[1]; if ((X & 15) === 0 || (y & 15) === 0) o = f[0]; if (r > .985) o = f[2]; }
      else { o = n > .55 ? f[0] : n > .3 ? f[1] : f[2]; if (r > .97) o = f[0]; if (q > .82) o = h('#6d8a5c'); }
      let near = 9; for (let i = 1; i < 6; i++) if (kk(X, y - i) === 6) { near = i; break; } if (near < 6) o = o.map(v => v * (near < 3 ? .55 : .75)); if (kk(X - 1, y) === 6 || kk(X - 2, y) === 6) o = o.map(v => v * .7);
    }
    else {
      const face = (y >> 4) < 10 && at(X >> 4, (y >> 4) + 1) !== '#', f = th.face.map(hex), ly = y & 15, t = hex(th.top);
      if (face) { if (ly < 2) o = f[2]; else if (area === 'd1') o = (ly % 5) === 4 ? f[1] : q > .6 ? f[2].map(v => v * .85) : f[0]; else if (area === 'lh') { const row = (ly / 5) | 0; o = ly % 5 === 4 || (X + row * 5) % 10 === 0 ? f[1] : f[0]; } else { const st = nz((X + ox) / 2.5, (y + oy) / 18); o = st > .6 ? f[2] : st > .38 ? f[0] : f[1]; } if (ly > 13) o = f[1].map(v => v * .6); }
      else { o = t.map(v => v * (n > .5 ? 1.12 : 1)); const ed = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, -2]].some(([a, b]) => { const v = kk(X + a, y + b); return v !== 6 && v !== -1; }); if (ed) o = f[2].map(v => v * .8); }
    }
    const i = (y * W + X) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  // little ground details
  for (let j = 0; j < 11; j++) for (let i = 0; i < 20; i++) {
    const q = room.t[j][i], px = i * 16, py = j * 16, r = rnd(i + room.rx * 20, j + room.ry * 11, 5);
    if (q === ',') for (let m = 0; m < 4; m++) { const a = px + 2 + rnd(i, j, m) * 11 | 0, b = py + 2 + rnd(i, j, m + 9) * 11 | 0; x.fillStyle = '#3f7d52'; x.fillRect(a + 1, b + 2, 1, 2); x.fillStyle = [PAL.W, PAL.M, PAL.Y][(r * 3) | 0]; x.fillRect(a, b, 3, 2); x.fillRect(a + 1, b - 1, 1, 4); x.fillStyle = PAL.O; x.fillRect(a + 1, b, 1, 1); }
    if (!th && q === '.' && r > .7) { x.fillStyle = '#3f7d5299'; const a = px + 3 + (r * 90 % 9) | 0, b = py + 5 + (r * 70 % 7) | 0; x.fillRect(a, b, 1, 3); x.fillRect(a + 2, b - 1, 1, 4); x.fillRect(a + 4, b, 1, 3); }
    if (q === 's' && r > .9) x.drawImage(ART.shell, 0, 0, 9, 8, px + 5, py + 6, 6, 5);
    if (q === 'x') { x.fillStyle = PAL.K; x.fillRect(px + 1, py + 1, 14, 14); x.fillStyle = '#c9a552'; x.fillRect(px + 2, py + 2, 12, 12); x.fillStyle = '#8c6c34'; x.fillRect(px + 4, py + 4, 8, 8); x.fillStyle = '#e8cd83'; x.fillRect(px + 7, py + 4, 2, 8); x.fillRect(px + 4, py + 7, 8, 2); }
  }
  return { img: c, K };
}

// ---------- Bosses ----------
function drawCrabBoss(x, X, Y, t, st) {
  const hot = st.out, w = Math.sin(t / 5) * 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = Math.sin(t / 4 + i * 2 + s) * 3 * (st.moving ? 1 : .3); pl(x, X + s * 14, Y + 8, X + s * (24 + i * 4), Y + 4 + i * 6 + a, PAL.K, 5); pl(x, X + s * 14, Y + 8, X + s * (24 + i * 4), Y + 4 + i * 6 + a, PAL.R, 3); pl(x, X + s * (24 + i * 4), Y + 4 + i * 6 + a, X + s * (27 + i * 4), Y + 14 + i * 4, PAL.K, 4); pl(x, X + s * (24 + i * 4), Y + 4 + i * 6 + a, X + s * (27 + i * 4), Y + 13 + i * 4, PAL.r, 2); }
  const lift = hot ? -9 : 0;
  pe(x, X, Y + 10, 19, 12, PAL.K); pe(x, X, Y + 10, 18, 11, st.flash ? '#fff' : hot ? '#f7a48f' : PAL.r); if (hot) pe(x, X - 3, Y + 8, 12, 6, '#ffd0bd');
  // buoy shell
  pe(x, X, Y - 6 + lift, 21, 19, PAL.K);
  for (let j = -18; j <= 18; j++) { const q = 20 * Math.sqrt(Math.max(0, 1 - j * j / 324)), band = ((j + 40) / 9 | 0) % 2; x.fillStyle = band ? (hot ? '#ff9d5c' : PAL.R) : PAL.W; x.fillRect(Math.round(X - q), Y - 6 + j + lift, Math.round(q * 2), 1); x.fillStyle = band ? PAL.r : '#b9c3cf'; x.fillRect(Math.round(X + q * .35), Y - 6 + j + lift, Math.round(q * .65), 1); }
  x.fillStyle = PAL.K; x.fillRect(X - 3, Y - 32 + lift, 6, 9); x.fillStyle = PAL.Y; x.fillRect(X - 2, Y - 31 + lift, 4, 5);
  for (const [a, b, r] of [[-12, -12, 3], [-5, 4, 2.5], [9, -4, 3], [2, -16, 2.5]]) { pe(x, X + a, Y - 4 + b + lift, r + 1, r + 1, PAL.K); pe(x, X + a, Y - 4 + b + lift, r, r, '#c9d3c4'); pe(x, X + a, Y - 4 + b + lift, r * .4, r * .4, PAL.l); }
  for (const s of [-1, 1]) { const ey = Y + 6 + (hot ? 2 : 0); pl(x, X + s * 6, ey + 6, X + s * 8, ey - 2 + w * .5, PAL.K, 4); pe(x, X + s * 8, ey - 3 + w * .5, 4, 4, PAL.K); pe(x, X + s * 8, ey - 3 + w * .5, 3, 3, PAL.W); x.fillStyle = PAL.K; if (hot) { x.fillRect(X + s * 8 - 2, Math.round(ey - 3), 4, 1); x.fillRect(X + s * 8, Math.round(ey - 5), 1, 4); } else x.fillRect(X + s * 8 - 1, Math.round(ey - 3), 2, 3); }
  for (const s of [-1, 1]) { const k = st.wind ? Math.sin(t / 2) * 3 : 0, cx = X + s * 27, cy = Y + 14 + k; pe(x, cx, cy, 10, 8, PAL.K); pe(x, cx, cy, 9, 7, st.flash ? '#fff' : PAL.R); pe(x, cx - 2, cy - 2, 5, 3, '#ff9a84'); pl(x, cx + s * 2, cy + 1, cx + s * 9, cy + 4, PAL.K, 2); }
}
function drawStumpBoss(x, X, Y, t, st) {
  for (let i = 0; i < 8; i++) { const a = i / 7 * Math.PI, ex = X + Math.cos(a) * 36, ey = Y + 20 + Math.sin(a) * 9 + Math.sin(t / 12 + i) * 1.5; pl(x, X, Y + 12, ex, ey, PAL.K, 8); pl(x, X, Y + 12, ex, ey, '#6d4a3a', 5); }
  x.fillStyle = PAL.K; x.fillRect(X - 23, Y - 20, 46, 42); const m = st.flash ? '#fff' : st.brittle ? '#a8d8e0' : '#8a6146'; x.fillStyle = m; x.fillRect(X - 21, Y - 20, 42, 41); x.fillStyle = st.brittle ? '#6fa9bd' : '#5c3e32'; x.fillRect(X + 8, Y - 20, 13, 41); for (let i = 0; i < 9; i++) x.fillRect(X - 18 + i * 4, Y - 8 + rnd(i, 3) * 10, 1, 14);
  pe(x, X, Y - 20, 23, 9, PAL.K); pe(x, X, Y - 20, 21, 7, '#d8b083'); pe(x, X, Y - 20, 14, 4.5, '#a87d55'); pe(x, X, Y - 20, 8, 2.5, '#e6c79a');
  for (const [a, b] of [[-20, -22], [18, -24], [22, -14]]) leafBall(x, X + a, Y + b, 7, ['#2d6458', '#3f8767', '#6bb376'], a + 40);
  const e = Math.sin(t / 40) > .96 ? 1 : 5; for (const s of [-1, 1]) { x.fillStyle = PAL.K; x.fillRect(X + s * 10 - 5, Y - 7, 10, 8); x.fillStyle = st.brittle ? PAL.W : PAL.O; x.fillRect(X + s * 10 - 4, Y - 6 + (5 - e), 8, e + 1); x.fillStyle = PAL.K; x.fillRect(X + s * 10 - 1, Y - 5, 3, 4); pl(x, X + s * 4, Y - 7, X + s * 15, Y - 11, PAL.K, 3); }
  const o = st.open ? 5 : 2; pe(x, X, Y + 10, 11, o + 1, PAL.K); pe(x, X, Y + 10, 9, o, '#3b1f2c'); x.fillStyle = '#e6c79a'; for (let i = -2; i <= 2; i++) x.fillRect(X + i * 4 - 1, Y + 10 - o, 2, 2);
  if (!st.brittle) { x.globalAlpha = .34; pe(x, X, Y - 4, 34 + Math.sin(t / 14) * 1.5, 30 + Math.cos(t / 14) * 1.5, '#f0b445'); x.globalAlpha = .8; pe(x, X - 16, Y - 20, 6, 3, '#ffe6a3'); x.globalAlpha = 1; }
  else for (let i = 0; i < 6; i++) { x.fillStyle = PAL.W; x.fillRect(X - 20 + i * 8, Y + 21 - (i % 3) * 2, 2, 5); }
}
function drawMothBoss(x, X, Y, t, st) {
  const f = st.perch ? .55 + Math.sin(t / 18) * .08 : .72 + Math.sin(t / 4) * .28, wing = st.flash ? '#fff' : '#5b4b8a', w2 = st.flash ? '#fff' : '#8d79bd';
  for (const s of [-1, 1]) {
    pe(x, X + s * 25 * f, Y - 6, 23 * f, 19, PAL.K); pe(x, X + s * 25 * f, Y - 6, 21.5 * f, 17.5, wing); pe(x, X + s * 26 * f, Y - 9, 15 * f, 12, w2);
    pe(x, X + s * 18 * f, Y + 14, 14 * f, 12, PAL.K); pe(x, X + s * 18 * f, Y + 14, 12.5 * f, 10.5, wing);
    pe(x, X + s * 28 * f, Y - 8, 8.5 * f, 8, PAL.K); pe(x, X + s * 28 * f, Y - 8, 7 * f, 6.5, PAL.M); pe(x, X + s * 28 * f, Y - 8, 4 * f, 4, PAL.r); pe(x, X + s * 19 * f, Y + 15, 4 * f, 4, PAL.C);
  }
  pe(x, X, Y + 4, 9, 17, PAL.K); pe(x, X, Y + 4, 7.5, 15.5, st.flash ? '#fff' : '#cfc6da'); for (let i = 0; i < 4; i++) { x.fillStyle = '#9084a8'; x.fillRect(X - 6, Y + 5 + i * 4, 12, 1); }
  pe(x, X, Y - 9, 11, 7, PAL.K); pe(x, X, Y - 9, 10, 6, '#f2ecf3'); pe(x, X, Y - 15, 7.5, 6.5, PAL.K); pe(x, X, Y - 15, 6.5, 5.5, '#b9adc8');
  for (const s of [-1, 1]) { pe(x, X + s * 4, Y - 15, 3, 3.5, PAL.K); pe(x, X + s * 4, Y - 15, 2, 2.5, st.chill ? PAL.W : PAL.C); pl(x, X + s * 3, Y - 20, X + s * 11, Y - 30 + Math.sin(t / 9) * 2, PAL.K, 3); pl(x, X + s * 3, Y - 20, X + s * 11, Y - 30 + Math.sin(t / 9) * 2, '#f2ecf3', 1); }
}
