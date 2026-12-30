'use strict';
// ---------- Indexed-colour software screen ----------
// Everything is drawn as palette numbers, so switching palette recolours
// blocks, crumbs and the sand in the jar all at once.
const cv = document.getElementById('c'), cx = cv.getContext('2d');
let W = 480, H = 270, SC = 1, fb = new Uint8Array(W * H), bg = new Uint8Array(W * H), img, img32;

const RGB = [
  '#24121a', '#43212a', '#1d5c5c', '#2a7672', '#fff3d9', '#a98f86', '#ffc83d', '#c9812f',
  '#e8413c', '#7fb83a', '#8c4f2a', '#5d7a22', '#45a7e6', '#ff7fa8', '#33191f', '#43242a',
  // blocks: outline, dark, base, light
  '#12507a', '#2585bd', '#45b4e8', '#a5e6ff', // 0 blueberry
  '#8a5208', '#d9931a', '#ffc83d', '#fff0a0', // 1 lemon
  '#562270', '#8d42ad', '#b86bd6', '#e8b8f7', // 2 plum
  '#2f5e17', '#5a9a2a', '#86c943', '#cdf08a', // 3 kiwi
  '#80141c', '#c42d32', '#ef5350', '#ffaba0', // 4 cherry
  '#1d2f80', '#3d56c0', '#6580ea', '#b3c4ff', // 5 bilberry
  '#8a3410', '#d0601d', '#f78a3a', '#ffc68c', // 6 orange
  '#8a2450', '#d04d80', '#ff85ac', '#ffd0dd', // 7 strawberry
  '#1c1210', '#3f2c27', '#5f463e', '#8a6c60', // 8 burnt
  '#0d5a4c', '#1d9680', '#3fcbae', '#aef5e2', // 9 mint monster
  '#8f7350', '#d9c19a', '#fbeed2', '#ffffff', // 10 egg
].map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
const pack = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const PALS = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
{
  const grey = ['#0e0e10', '#37373b', '#66666c', '#98989e', '#cfcfd2', '#ffffff'];
  const green = ['#0c2010', '#1f4423', '#3f7034', '#6f9c3f', '#a6c74f', '#dcf08c'];
  const hex = h => pack(...[1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
  // base tone per block type, so neighbours differ without colour
  const tone = [3, 4, 2, 3, 2, 3, 4, 4, 1, 3, 5];
  RGB.forEach((c, i) => {
    PALS[0][i] = pack(...c);
    const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
    let k = Math.min(5, Math.floor(l * 6.2));
    if (i === 14) k = 0; if (i === 15) k = 1; if (i === 0) k = 0;
    if (i >= 16) { const t = (i - 16) >> 2, s = (i - 16) & 3; k = Math.max(0, Math.min(5, tone[t] + [-3, -1, 0, 1][s])); }
    PALS[1][i] = hex(grey[k]); PALS[2][i] = hex(green[k]);
  });
}

let clip = [0, 0, W, H];
const setClip = (x, y, w, h) => { clip = [Math.max(0, x | 0), Math.max(0, y | 0), Math.min(W, (x + w) | 0), Math.min(H, (y + h) | 0)]; };
const noClip = () => { clip = [0, 0, W, H]; };
function px(x, y, c) { x |= 0; y |= 0; if (x >= clip[0] && y >= clip[1] && x < clip[2] && y < clip[3]) fb[y * W + x] = c; }
function rect(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y);
  const x0 = Math.max(x, clip[0]), x1 = Math.min(x + w, clip[2]), y1 = Math.min(y + h, clip[3]);
  if (x1 <= x0) return;
  for (let j = Math.max(y, clip[1]); j < y1; j++) fb.fill(c, j * W + x0, j * W + x1);
}
function box(x, y, w, h, fill, line, hi) { // rounded pixel box
  rect(x + 1, y, w - 2, h, line); rect(x, y + 1, w, h - 2, line);
  rect(x + 1, y + 1, w - 2, h - 2, fill);
  if (hi !== undefined) rect(x + 2, y + 1, w - 4, 1, hi);
}
function disc(x, y, r, c, dither) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++)
    if (i * i + j * j <= r * r && (!dither || ((x + i + y + j) & 1))) px(x + i, y + j, c);
}
function spr(a, w, h, x, y) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) {
    const Y = y + j; if (Y < clip[1] || Y >= clip[3]) continue;
    for (let i = 0; i < w; i++) { const v = a[j * w + i], X = x + i; if (v !== 255 && X >= clip[0] && X < clip[2]) fb[Y * W + X] = v; }
  }
}

// ---------- 5x7 font, accents are stacked on top ----------
const F = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic',
  K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444',
  U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he',
  4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '.': '00000cc', ',': '0000c48', '!': '4444404', '?': 'eh12404',
  ':': '0cc0cc0', '-': '000v000', '+': '044v440', '/': '01248g0', '\'': 'c480000', '(': '2488842', ')': '8422248', '=': '00v0v00',
};
const ACC = { '\u0301': '240', '\u0300': '840', '\u0302': '4a0', '\u0308': '0a0', '\u030b': '9i0' };
const GL = {}; for (const k in F) GL[k] = [...F[k]].map(c => parseInt(c, 32));
const textW = (s, z = 1) => [...String(s).normalize('NFD')].filter(c => !(c >= '\u0300' && c <= '\u036f')).length * 6 * z - z;
function text(s, x, y, c, z = 1, al = 0, sh) { // al: 0 left, 1 centre, 2 right
  s = String(s).normalize('NFD');
  if (sh !== undefined) text(s, x + z, y + z, sh, z, al);
  x = Math.round(x - (al ? textW(s, z) * al / 2 : 0)); y = Math.round(y);
  let cxp = x - 6 * z;
  const row = (b, X, Y) => { for (let i = 0; i < 5; i++) if (b & (16 >> i)) z === 1 ? px(X + i, Y, c) : rect(X + i * z, Y, z, z, c); };
  for (const ch of s) {
    if (ACC[ch]) { [...ACC[ch]].forEach((q, j) => row(parseInt(q, 32), cxp, y + (j - 3) * z)); continue; }
    if (ch === '\u0327') { row(4, cxp, y + 7 * z); row(8, cxp, y + 8 * z); continue; }
    cxp += 6 * z; const g = GL[ch]; if (g) g.forEach((b, j) => row(b, cxp, y + j * z));
  }
}
// text with an outline, readable over anything
function textO(s, x, y, c, z = 1, al = 0, o = 0) {
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) text(s, x + a, y + b, o, z, al);
  text(s, x, y, c, z, al);
}
function fit(s, w) { s = String(s); return textW(s) <= w ? [s] : (() => { const o = ['']; for (const t of s.split(' ')) { const n = (o[o.length - 1] + ' ' + t).trim(); if (textW(n) <= w || !o[o.length - 1]) o[o.length - 1] = n; else o.push(t); } return o; })(); }

// ---------- Block sprites: every pixel is a crumb-to-be ----------
// m = joined neighbours (1 up, 2 right, 4 down, 8 left); f = 0 none, 1 awake, 2 asleep, 3 scared
const SP = {};
function cellSpr(t, m, c, f = 0) {
  const key = t * 100000 + m * 1000 + c * 10 + f; if (SP[key]) return SP[key];
  const a = new Uint8Array(c * c).fill(255), b = 16 + t * 4, U = !(m & 1), R = !(m & 2), D = !(m & 4), L = !(m & 8), r = c > 14 ? 3 : 2;
  for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) {
    const X = c - 1 - x, Y = c - 1 - y; let s = 2;
    const k = Math.min(U && L ? x + y : 99, U && R ? X + y : 99, D && L ? x + Y : 99, D && R ? X + Y : 99);
    if (k < r - 1) continue;
    if ((U && !y) || (R && !X) || (D && !Y) || (L && !x) || k <= r) s = 0;
    else if ((U && y === 1) || (L && x === 1)) s = 3;
    else if ((D && Y === 1) || (R && X === 1)) s = 1;
    else { // a different crumb texture for each flavour
      const h = (x * 7 + y * 13 + x * y * 3 + t * 5) % 17;
      const pat = [y % 4 === 2 && (x + (y >> 2) * 2) % 4 < 2, h < 2, (x + y) % 5 === 0 && h < 9, x % 4 === 1 && y % 4 === 1, h === 3 || h === 8, x % 4 === 2 && (y + (x >> 2) * 2) % 4 < 2, (x - y + 40) % 5 === 0 && h < 9, h < 2 || h === 11, (x * 3 + y * 5) % 11 === 0, x % 3 === 1 && y % 3 === 1, h === 5][t];
      if (pat) s = t === 8 || t === 1 || t === 10 ? 1 : ((x + y) & 1 ? 3 : 1);
    }
    a[y * c + x] = b + s;
  }
  if (f) {
    const q = c > 14 ? 2 : 1, ex = Math.round(c * .28), ex2 = c - 1 - ex, ey = Math.round(c * .42);
    const p = (x, y, v) => { a[y * c + x] = v; };
    for (const e of [ex, ex2]) {
      if (f === 1) { for (let j = -1; j <= q; j++) for (let i = 0; i < 1 + q; i++) p(e + i - (e === ex2 ? q : 0), ey + j, 0); p(e - (e === ex2 ? q : 0), ey - 1, 4); }
      if (f === 2) for (let i = -1; i <= q; i++) p(e + i - (q > 1 ? 0 : 0), ey + 1, 0);
      if (f === 3) { for (let j = -1; j <= 1 + (q > 1); j++) for (let i = -1; i <= 1; i++) p(e + i, ey + j, 4); p(e, ey, 0); }
    }
    const mx = c >> 1, my = ey + 2 + q;
    if (f === 1) { p(mx - 1 - q + 1, my, 0); p(mx - 1, my + 1, 0); p(mx, my + 1, 0); p(mx + q, my, 0); if (q > 1) { p(ex - 1, my, 13); p(ex, my, 13); p(ex2, my, 13); p(ex2 + 1, my, 13); } }
    if (f === 3) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) p(mx - 1 + i, my + j, 0);
    if (f === 2) { p(mx - 1, my + 1, 0); p(mx, my + 1, 0); }
  }
  return SP[key] = a;
}

// ---------- 11x11 icons ----------
const IK = { k: 0, w: 4, r: 8, g: 9, G: 11, y: 6, o: 7, b: 10, c: 12, p: 13, n: 5 };
const ICON = {
  flip: '...ww......|..wwww.....|.wwwwww....|...ww......|...ww..cc..|...ww..cc..|...ww..cc..|.......cc..|.....cccccc|......cccc.|.......cc..',
  mirror: '...........|..y........|.yy........|yyyyyyyyy..|.yy........|..y........|........p..|........pp.|..ppppppppp|........pp.|........p..',
  fart: '...ggg.....|..ggggggg..|.ggwggggGg.|gggggggggGg|ggkggkgggGg|gggggggggGG|.ggkkkgggG.|..gggggGG..|....GG.....|..G....G...|.....G.....',
  turbo: '......yyy..|.....yyy...|....yyy....|...yyy.....|..yyyyyyy..|....oyyy...|....yyy....|...yyy.....|..yyy......|..yy.......|..y........',
  junk: '...n...n...|..n...n....|...n...n...|...........|kkkkk.kkkkk|knbbk.kbbnk|kbbbk.kbbbk|kkkkk.kkkkk|kbbbkkkbbbk|kbnbk.kbbbk|kkkkk.kkkkk',
  hen: '....rr.....|...rrr.....|...www.....|..wwkw.....|.yywww....w|...rwww..ww|...wwwwwwww|...wwwnnww.|....wwwww..|.....y.y...|....yy.yy..',
  big: '.kk.....kk.|kggk...kggk|kgggkkkgggk|kggggggggGk|kgwwgggwwgk|kgwkgggwkgk|kgggggggGgk|kgkwkwkwkgk|kggkkkkkgGk|kgggGGGGGGk|.kkkkkkkkk.',
  dark: '...ccccc...|..ccwcccc..|..cwccccc..|..ccccccc..|..ccccccc..|...ccccc...|....ccc....|....nnn....|....nkn....|....nnn....|.....n.....',
  quake: 'ggggggggggg|bbbbkkbbbbb|bbbbbkkbbbb|bbbkkkbbbbb|bbbkkbbbbbb|bbbbkkkbbbb|bbbbbbkkbbb|bbbbbkkbbbb|bbbbkkbbbbb|bbbbbkkbbbb|bbbbbbkbbbb',
  glue: '....ccc....|....ccc....|...ccccc...|..wwwwwww..|..wyyyyyw..|..wyyoyyw..|..wyoooyw..|..wyyoyyw..|..wyyyyyw..|..wwwwwww..|yyy..yy..yy',
  bomb: '.......y.r.|......b.y..|.....b...r.|...kkkk....|..kkkkkk...|.kkwkkkkk..|.kwkkkkkk..|.kkkkkkkk..|.kkkkkkkk..|..kkkkkk...|...kkkk....',
  pause: '...........|..www.www..|..www.www..|..www.www..|..www.www..|..www.www..|..www.www..|..www.www..|..www.www..|..www.www..|...........',
  pal: '...rrrrr...|..rrrwwww..|.rrrrwwwww.|.rrrrwwwww.|.yyyywwwww.|.yyyyknnnn.|.yyyyknnnn.|.cccckkkkk.|.cccckkkkk.|..ccckkkk..|...ccccc...',
  mus: '...........|....wwwwww.|....wwwwww.|....w....w.|....w....w.|....w....w.|....w....w.|..www..www.|.wwww.wwww.|..ww...ww..|...........',
  nomus: 'r.........r|.r..wwwwwr.|..r.wwwwr..|...rw..r.w.|....rwr..w.|....wr...w.|....r.r..w.|..wr...rww.|.wrww.wwrw.|.rww...wwr.|r.........r',
  full: 'wwww...wwww|w.........w|w.........w|w.........w|...........|...........|...........|w.........w|w.........w|w.........w|wwww...wwww',
  pad: '...........|...........|..www.www..|.wwwwwwwww.|wwkwwwwwrww|wkkkwwwywcw|wwkwwwwwgww|wwwwwwwwwww|www.....www|ww.......ww|...........',
  kb: '...........|...........|wwwwwwwwwww|wkwkwkwkwkw|wwwwwwwwwww|wkwkwkwkwkw|wwwwwwwwwww|wwkkkkkkkww|wwwwwwwwwww|...........|...........',
  touch: '....ww.....|...w..w....|...w..w....|...w..ww...|...w..w.ww.|.w.w..w.w.w|w.ww......w|w.........w|.w........w|..w......w.|...wwwwww..',
  robot: '.....r.....|.....n.....|.nnnnnnnnn.|.nwwnnnwwn.|.nwkwnwkwn.|nnnnnnnnnnn|nnnnnnnnnnn|.nkwkwkwkn.|.nnnnnnnnn.|...n...n...|..nn...nn..',
  crown: '...........|y....y....y|yy..yyy..yy|yyyyyyyyyyy|yyyyyyyyyyy|yryyycyyyry|yyyyyyyyyyy|ooooooooooo|...........|...........|...........',
};
for (const k in ICON) { const s = ICON[k].split('|').join(''); ICON[k] = Uint8Array.from(s, c => c === '.' ? 255 : c === 'K' ? 0 : IK[c]); }
const icon = (k, x, y) => spr(ICON[k], 11, 11, x, y);
function icon2(k, x, y, z) { const a = ICON[k]; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) if (a[j * 11 + i] !== 255) rect(x + i * z, y + j * z, z, z, a[j * 11 + i]); }

// ---------- Particles ----------
const PM = 24000, P = { n: 0, x: new Float32Array(PM), y: new Float32Array(PM), vx: new Float32Array(PM), vy: new Float32Array(PM), l: new Float32Array(PM), c: new Uint8Array(PM), j: new Uint8Array(PM), o: new Uint8Array(PM) };
let pHead = 0;
// j: 0 = just falls, 1/2 = flies to the jar of player j-1.  o: owner board + 1 (lands on its stack)
function part(x, y, vx, vy, l, c, j = 0, o = 0) {
  let i; if (P.n < PM) i = P.n++; else { i = pHead; pHead = (pHead + 1) % PM; }
  P.x[i] = x; P.y[i] = y; P.vx[i] = vx; P.vy[i] = vy; P.l[i] = l; P.c[i] = c; P.j[i] = j; P.o[i] = o;
}
function stepParts(dt, players) {
  for (let i = P.n - 1; i >= 0; i--) {
    P.l[i] -= dt; const j = P.j[i], p = j && players[j - 1];
    if (p && P.l[i] < 1.5) { // homing into the jar
      const tx = p.jx + 18, ty = p.jy - 5, dx = tx - P.x[i], dy = ty - P.y[i], d = Math.hypot(dx, dy) || 1, v = 190;
      P.vx[i] += (dx / d * v - P.vx[i]) * .14; P.vy[i] += (dy / d * v - P.vy[i]) * .14;
      if (d < 7 || P.l[i] < -1.5) { p.grain(P.c[i]); kill(i); continue; }
    } else {
      P.vy[i] += 330 * dt;
      const o = P.o[i] && players[P.o[i] - 1];
      if (o && o.solidAt(P.x[i] + P.vx[i] * dt, P.y[i] + P.vy[i] * dt)) { P.vy[i] *= -.32; P.vx[i] *= .6; if (Math.abs(P.vy[i]) < 9) { P.vy[i] = 0; P.vx[i] = 0; } }
      if (P.l[i] <= 0 || P.y[i] > H + 4) { kill(i); continue; }
    }
    P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt;
  }
}
function kill(i) { const n = --P.n; for (const k of ['x', 'y', 'vx', 'vy', 'l', 'c', 'j', 'o']) P[k][i] = P[k][n]; }
function drawParts() { for (let i = 0; i < P.n; i++) { const x = P.x[i] | 0, y = P.y[i] | 0; if (x >= 0 && y >= 0 && x < W && y < H) fb[y * W + x] = P.c[i]; } }

// ---------- Background: a bakery wall and a wooden counter ----------
function makeBg() {
  bg = new Uint8Array(W * H).fill(2); const old = fb; fb = bg; noClip();
  const z = 22, wall = H - 30;
  for (let y = 0, r = 0; y < wall; y += z, r++) for (let x = -((r & 1) * 11); x < W; x += z) {
    rect(x + 1, y + 1, z - 1, 1, 3); rect(x + 1, y + 1, 1, z - 1, 3);
    if ((r * 5 + ((x + 11) / z | 0) * 3) % 7 === 0) for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0]]) { disc(x + 11 + a, y + 11 + b, 2, 3); }
  }
  rect(0, wall, W, 30, 10); rect(0, wall, W, 2, 7); rect(0, wall + 2, W, 1, 1);
  for (let y = wall + 8; y < H; y += 9) for (let x = 0; x < W; x++) if ((x * 7 + y * 3) % 53 < 30) px(x, y + ((x / 40 | 0) & 1), 1);
  fb = old;
}
function flush() { const pal = PALS[S.pal]; for (let i = fb.length; i--;) img32[i] = pal[fb[i]]; cx.putImageData(img, 0, 0); }
