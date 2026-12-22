// Sound: original tunes and effects, synthesised with the Web Audio API.
const SND = { ac: null, on: true, song: null, want: null };
const NOTE = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12) / 12); };
const seq = s => s.replace(/\|/g, ' ').trim().split(/\s+/);
// '-' holds the previous note, '.' is silence. One token is one eighth note.
const SONGS = {
  title: { bpm: 84, lead: seq('A4 - B4 D5 - - | F#4 - A4 B4 - - | G4 - A4 B4 - D5 | A4 - - - - - | E4 - F#4 G4 - - | F#4 - E4 D4 - - | E4 - G4 F#4 - E4 | D4 - - . . .'), bass: seq('D3 - A3 D4 - A3 | B2 - F#3 B3 - F#3 | G2 - D3 G3 - D3 | A2 - E3 A3 - E3 | E3 - B3 E4 - B3 | B2 - F#3 B3 - F#3 | A2 - E3 A3 - E3 | D3 - A3 D3 - .'), wave: 'triangle' },
  field: { bpm: 126, lead: seq('D5 - A4 B4 A4 F#4 | E4 - F#4 A4 - - | B4 - B4 D5 C5 B4 | A4 - F#4 A4 - . | G4 A4 B4 C5 - B4 | A4 - F#4 D4 - E4 | F#4 - G4 E4 - C#4 | D4 - - - . . | F#5 - E5 D5 - B4 | A4 - B4 D5 - - | G4 - B4 A4 - F#4 | E4 - - - . . | C5 - B4 C5 D5 E5 | D5 - A4 F#4 - - | G4 - F#4 E4 - A4 | D4 - - - . .'), bass: seq('D3 . A3 D3 . A3 | A2 . E3 A2 . E3 | G2 . D3 G2 . D3 | D3 . A3 D3 . A3 | C3 . G3 C3 . G3 | D3 . A3 D3 . A3 | A2 . E3 A2 . E3 | D3 . A3 D3 . . | B2 . F#3 B2 . F#3 | D3 . A3 D3 . A3 | G2 . D3 G2 . D3 | A2 . E3 A2 . E3 | C3 . G3 C3 . G3 | D3 . A3 D3 . A3 | A2 . E3 A2 . E3 | D3 . A3 D3 . .'), wave: 'square', drum: 'x..o..' },
  town: { bpm: 104, lead: seq('F#4 - A4 D5 - A4 | B4 - A4 F#4 - - | G4 - F#4 E4 - G4 | F#4 - - . . . | D4 - F#4 A4 - F#4 | G4 - B4 D5 - B4 | A4 - G4 E4 - C#4 | D4 - - . . .'), bass: seq('D3 . F#3 A3 . F#3 | B2 . D3 F#3 . D3 | A2 . C#3 E3 . C#3 | D3 . F#3 A3 . . | D3 . F#3 A3 . F#3 | G2 . B2 D3 . B2 | A2 . C#3 E3 . C#3 | D3 . F#3 A3 . .'), wave: 'triangle' },
  deep: { bpm: 92, lead: seq('B3 - - D4 . . . . | C#4 - - B3 . . . . | F#4 - E4 - D4 - C#4 - | B3 - - - . . . . | G4 - - F#4 . . . . | E4 - - D4 . . . . | C#4 - D4 - E4 - A#3 - | B3 - - - . . . .'), bass: seq('B2 . . B2 . . F#2 . | G2 . . G2 . . F#2 . | E2 . . E2 . . F#2 . | B2 . . B2 . . . . | G2 . . G2 . . D3 . | E2 . . E2 . . B2 . | F#2 . . F#2 . . C#3 . | B2 . . B2 . . . .'), wave: 'triangle', drum: 'o.......' },
  boss: { bpm: 158, lead: seq('E4 . E4 G4 . F#4 E4 . | B4 - A4 G4 - F#4 E4 . | C5 - B4 . A4 - G4 . | F#4 G4 F#4 D#4 - - . . | E4 . E4 G4 . F#4 E4 . | E5 - D5 B4 - A4 B4 . | C5 B4 A4 G4 A4 G4 F#4 D#4 | E4 - - - . . . .'), bass: seq('E2 E3 E2 E3 E2 E3 E2 E3 | E2 E3 E2 E3 D2 D3 D2 D3 | C3 C2 C3 C2 A2 A3 A2 A3 | B2 B3 B2 B3 B2 B3 B2 B3 | E2 E3 E2 E3 E2 E3 E2 E3 | G2 G3 G2 G3 D2 D3 D2 D3 | C3 C2 A2 A3 B2 B3 B2 B3 | E2 E3 E2 E3 E2 . . .'), wave: 'square', drum: 'x.o.xxo.' }
};
function audioStart() {
  if (!SND.ac) { try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = SND.ac = new A();
    SND.out = ac.createGain(); SND.out.gain.value = SND.on ? .5 : 0; const cp = ac.createDynamicsCompressor(); SND.out.connect(cp); cp.connect(ac.destination);
    SND.mus = ac.createGain(); SND.mus.gain.value = .5; SND.mus.connect(SND.out);
    SND.nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = SND.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(pump, 25);
  } catch (e) { SND.ac = null; return; } }
  if (SND.ac.state === 'suspended') SND.ac.resume().catch(() => {});
}
function setSound(on) { SND.on = on; if (SND.ac) SND.out.gain.setTargetAtTime(on ? .5 : 0, SND.ac.currentTime, .02); }
function tone(f, t, len, wave = 'square', vol = .1, to, out = SND.out) {
  const ac = SND.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(t, len, vol = .15, freq = 2000, type = 'lowpass', to, out = SND.out) {
  const ac = SND.ac, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = SND.nb; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len);
}
function music(name) { if (SND.want === name) return; SND.want = name; if (SND.ac && name) { SND.i = 0; SND.next = SND.ac.currentTime + .15; } }
function pump() {
  const s = SONGS[SND.want], ac = SND.ac; if (!s || !SND.on || ac.state !== 'running') { if (ac) SND.next = ac.currentTime + .1; return; }
  if (SND.next == null || SND.next < ac.currentTime - .5) { SND.next = ac.currentTime + .05; SND.i = SND.i || 0; }
  const e = 30 / s.bpm;
  while (SND.next < ac.currentTime + .12) {
    for (const [tr, w, v, k] of [[s.lead, s.wave, s.wave === 'square' ? .07 : .17, .95], [s.bass, 'triangle', .16, .8]]) { const n = tr[SND.i % tr.length]; if (n !== '-' && n !== '.') { let h = 1; while (tr[(SND.i + h) % tr.length] === '-') h++; tone(NOTE(n), SND.next, e * h * k + .06, w, v, null, SND.mus); } }
    if (s.drum) { const d = s.drum[SND.i % s.drum.length]; if (d === 'x') tone(130, SND.next, .1, 'sine', .3, 45, SND.mus); if (d === 'o') noise(SND.next, .06, .1, 5000, 'highpass', null, SND.mus); }
    SND.i++; SND.next += e;
  }
}
const FX = {
  swing: t => noise(t, .12, .16, 900, 'bandpass', 3200), hit: t => { noise(t, .1, .25, 1800); tone(220, t, .1, 'square', .1, 90); }, tink: t => { tone(1500, t, .07, 'square', .06, 1900); tone(2300, t, .05, 'triangle', .08); },
  kill: t => { noise(t, .22, .22, 2500, 'lowpass', 200); tone(400, t, .2, 'square', .09, 60); }, hurt: t => { tone(320, t, .22, 'sawtooth', .13, 80); noise(t, .1, .15, 900); }, ember: t => { noise(t, .3, .16, 500, 'bandpass', 2400); tone(240, t, .2, 'triangle', .12, 520); },
  light: t => { noise(t, .35, .14, 900, 'bandpass', 3000); [523, 659, 784].forEach((f, i) => tone(f, t + i * .06, .25, 'triangle', .12)); }, chime: t => [1319, 1760, 2093, 2637].forEach((f, i) => tone(f, t + i * .05, .7, 'sine', .09)), nope: t => tone(150, t, .12, 'square', .07, 110),
  shell: t => { tone(988, t, .06, 'square', .06); tone(1319, t + .06, .12, 'square', .06); }, heal: t => [523, 659, 880].forEach((f, i) => tone(f, t + i * .05, .14, 'triangle', .14)), pick: t => tone(700, t, .1, 'triangle', .14, 1200), cut: t => noise(t, .09, .14, 3500, 'bandpass', 1200), smash: t => { noise(t, .16, .24, 3000, 'lowpass', 600); tone(300, t, .06, 'square', .07, 120); },
  dash: t => noise(t, .18, .12, 400, 'bandpass', 1500), charge: t => tone(400, t, .3, 'triangle', .1, 900), flare: t => { noise(t, .35, .2, 600, 'bandpass', 4000); tone(330, t, .35, 'triangle', .16, 990); }, door: t => { tone(90, t, .25, 'square', .1, 60); noise(t, .25, .16, 500); }, unlock: t => { tone(600, t, .06, 'square', .07); tone(900, t + .08, .1, 'square', .07); noise(t + .1, .2, .12, 600); },
  push: t => noise(t, .25, .16, 260), talk: t => tone(380 + Math.random() * 90, t, .035, 'triangle', .06), solve: t => [587, 740, 880, 1175].forEach((f, i) => tone(f, t + i * .09, .22, 'square', .06)), splash: t => noise(t, .3, .2, 1200, 'lowpass', 300), boom: t => { tone(100, t, .4, 'sine', .4, 30); noise(t, .35, .28, 700, 'lowpass', 100); },
  get: t => [[440, 0], [554, .1], [659, .2], [740, .32], [880, .44], [1109, .56]].forEach(([f, d]) => { tone(f, t + d, .3, 'square', .06); tone(f / 2, t + d, .3, 'triangle', .12); }), die: t => [440, 392, 330, 262, 196].forEach((f, i) => tone(f, t + i * .16, .3, 'triangle', .16)), win: t => [[587, 0], [587, .15], [740, .3], [880, .45], [784, .7], [988, .85], [1175, 1.05]].forEach(([f, d]) => { tone(f, t + d, .45, 'square', .06); tone(f / 2, t + d, .5, 'triangle', .14); })
};
function sfx(n) { if (SND.ac && SND.on && SND.ac.state === 'running') FX[n](SND.ac.currentTime + .001); }
