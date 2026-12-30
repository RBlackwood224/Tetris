'use strict';
// ---------- Chiptune: every tune here is original, played live by WebAudio ----------
let AC = null, mBus, sBus, noiseBuf;
function audioInit() {
  if (!AC) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    AC = new A(); mBus = AC.createGain(); sBus = AC.createGain();
    const comp = AC.createDynamicsCompressor(); mBus.connect(comp); sBus.connect(comp); comp.connect(AC.destination);
    mBus.gain.value = .32; sBus.gain.value = .5;
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
}
const audioOn = () => AC && AC.state === 'running';
const NOTE = {}; ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach((n, i) => { for (let o = 1; o < 8; o++) NOTE[n + o] = 440 * 2 ** ((i + (o + 1) * 12 - 69) / 12); });
function tone(bus, f, t, d, type, v, f2) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d * .45); g.gain.linearRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02);
}
function hiss(bus, t, d, v, fr = 6000, type = 'highpass', fr2) {
  const s = AC.createBufferSource(), g = AC.createGain(), q = AC.createBiquadFilter(); s.buffer = noiseBuf; q.type = type; q.frequency.setValueAtTime(fr, t); if (fr2) q.frequency.exponentialRampToValueAtTime(fr2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + d + .02);
}
const SONG = {
  menu: { bpm: 104, wave: 'triangle', v: .5, m: `B4 . D5 . G5 - D5 .|G5 . F#5 . E5 - B4 .|C5 . E5 . G5 - E5 .|F#5 . E5 . D5 - - .|B4 . D5 . G5 - B5 .|A5 . G5 . E5 - G5 .|E5 G5 A5 . F#5 A5 B5 .|G5 - - . G5 . . .`, c: 'G Em C D G Em D G' },
  play: { bpm: 126, wave: 'square', v: .17, m: `E5 . G5 . E5 G5 C6 -|B5 . G5 . D5 G5 B5 -|A5 . E5 . C5 E5 A5 -|A5 G5 F5 E5 F5 - C5 .|E5 . G5 . E5 G5 C6 -|D6 . B5 . G5 B5 D6 -|C6 A5 F5 A5 B5 G5 D5 G5|C6 - G5 . C6 - . .|A5 - C6 B5 A5 . E5 .|G5 - B5 A5 G5 . E5 .|F5 - A5 G5 F5 . C5 .|E5 F5 G5 - C5 - . .|D5 F5 A5 . D6 . A5 .|B5 . D6 . G5 . B5 .|A5 B5 C6 D6 B5 A5 G5 F5|E5 . G5 . B5 . D6 .`, c: 'C G Am F C G G C Am Em F C Dm G F G' },
  prank: { bpm: 138, wave: 'square', v: .15, short: 1, m: `D5 . . F5 . . A5 .|G#5 A5 . F5 . D5 . .|G5 . . A#5 . . D6 .|C#6 . A5 . G5 . E5 .|D5 . F5 . A5 . D6 .|D6 . A#5 . F5 . A#5 .|A5 . G5 . E5 . C#5 .|D5 - . D5 . D5 . .|A5 - C6 . A5 . F5 .|G5 - C6 . G5 . E5 .|A#5 . A5 G5 . D5 G5 .|F5 . E5 D5 . A4 D5 .|D5 F5 A#5 . F5 . D5 .|C5 F5 A5 . F5 . C5 .|E5 . F5 . G5 . G#5 .|A5 . A5 . A5 - . .`, c: 'Dm Dm Gm A Dm A# A Dm F C Gm Dm A# F A A' },
};
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (const k in SONG) { const s = SONG[k]; s.n = s.m.split('|').flatMap(b => b.trim().split(/\s+/)); s.ch = s.c.split(' ').map(c => { const mi = c.endsWith('m'), r = PC.indexOf(mi ? c.slice(0, -1) : c), f = (n, o) => NOTE[PC[(r + n) % 12] + (o + (r + n >= 12 ? 1 : 0))]; return { r: f(0, 2), v: f(7, 2), t: [f(0, 4), f(mi ? 3 : 4, 4), f(7, 4)] }; }); }
let song = null, stepI = 0, nextT = 0, hurry = 0;
function playSong(k) { if (song === k) return; song = k; stepI = 0; nextT = 0; hurry = 0; }
setInterval(() => {
  if (!audioOn() || !song || !S.music || document.hidden) { nextT = 0; return; }
  const s = SONG[song], d = 30 / s.bpm / (1 + hurry * .18); if (nextT < AC.currentTime - .1) nextT = AC.currentTime + .05;
  while (nextT < AC.currentTime + .16) {
    const i = stepI % s.n.length, n = s.n[i], c = s.ch[i >> 3], b = i & 7, t = nextT, second = (stepI / s.n.length | 0) & 1;
    if (NOTE[n]) { let len = 1; while (s.n[i + len] === '-' && len < 6) len++; tone(mBus, NOTE[n], t, d * len * (s.short ? .55 : .92), s.wave, s.v); if (second && song !== 'menu') tone(mBus, NOTE[n] / 2, t, d * len * .6, 'triangle', .22); }
    if (b === 0 || b === 4) tone(mBus, b ? c.v : c.r, t, d * 1.3, 'triangle', .55);
    if (b & 1) c.t.forEach(f => tone(mBus, f, t, d * .4, song === 'menu' ? 'sine' : 'square', song === 'menu' ? .07 : .035));
    if (song !== 'menu') { if (b === 0 || (b === 5 && second)) tone(mBus, 130, t, .1, 'sine', .6, 45); if (b === 4) hiss(mBus, t, .09, .3, 1800); if (b % 2 === 0) hiss(mBus, t, .03, .09, 8000); }
    nextT += d; stepI++;
  }
}, 40);

const FX = {
  move: t => tone(sBus, 330, t, .03, 'square', .07),
  rot: t => tone(sBus, 480, t, .06, 'square', .09, 720),
  land: t => { tone(sBus, 170, t, .09, 'triangle', .5, 70); hiss(sBus, t, .05, .12, 900, 'lowpass'); },
  drop: t => { tone(sBus, 260, t, .13, 'triangle', .7, 50); hiss(sBus, t, .1, .3, 1500, 'lowpass'); },
  nav: t => tone(sBus, 520, t, .05, 'square', .08),
  ok: t => { tone(sBus, 523, t, .07, 'square', .1); tone(sBus, 784, t + .07, .1, 'square', .1); },
  item: t => [0, 4, 7, 12, 16].forEach((n, i) => tone(sBus, 523 * 2 ** (n / 12), t + i * .06, .09, 'square', .11)),
  tick: t => tone(sBus, 900, t, .025, 'square', .05),
  fire: t => { tone(sBus, 300, t, .4, 'sawtooth', .12, 1300); hiss(sBus, t, .35, .1, 2000); },
  bounce: t => { tone(sBus, 300, t, .1, 'sine', .5, 900); tone(sBus, 900, t + .1, .22, 'sine', .4, 260); },
  hit: t => { tone(sBus, 520, t, .16, 'square', .14, 180); tone(sBus, 390, t + .16, .28, 'square', .14, 90); },
  fart: t => { for (let i = 0; i < 9; i++) tone(sBus, 95 - i * 3 + Math.random() * 25, t + i * .055, .06, 'sawtooth', .38, 60); },
  hen: t => { for (const i of [0, .16, .32]) tone(sBus, 640, t + i, .07, 'sawtooth', .12, 480); tone(sBus, 620, t + .5, .26, 'sawtooth', .15, 980); },
  quake: t => { hiss(sBus, t, .9, .7, 260, 'lowpass', 70); tone(sBus, 60, t, .8, 'triangle', .5, 35); },
  egg: t => tone(sBus, 760, t, .1, 'sine', .3, 300),
  rescue: t => [0, 5, 9, 12].forEach((n, i) => tone(sBus, 392 * 2 ** (n / 12), t + i * .08, .12, 'triangle', .4)),
  lose: t => { hiss(sBus, t, 1.1, .5, 3000, 'lowpass', 200);[0, -2, -4, -7].forEach((n, i) => tone(sBus, 392 * 2 ** (n / 12), t + i * .17, .18, 'square', .1)); },
  win: t => [0, 0, 0, 5, 9, 7, 9, 12].forEach((n, i) => tone(sBus, 523 * 2 ** (n / 12), t + .5 + i * .11, i === 7 ? .4 : .1, 'square', .12)),
  count: t => tone(sBus, 440, t, .12, 'square', .12), go: t => tone(sBus, 880, t, .3, 'square', .12),
};
function sfx(k, n) {
  if (!S.sfx || !audioOn()) return; const t = AC.currentTime + .005;
  if (k === 'crumble') { hiss(sBus, t, .34 + n * .06, .5, 2600, 'bandpass', 700); for (let i = 0; i < 3 + n * 2; i++) tone(sBus, 523 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + (i / 5 | 0)), t + i * .045, .08, 'square', .09); return; }
  FX[k](t);
}
