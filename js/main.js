'use strict';
// ---------- Screens and game flow ----------
let state = 'menu', game = null, demo = [], focus = 0, setup = null, time = 0, touchUI = false, note = null;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const portrait = () => innerHeight > innerWidth;
// online with several friends, or on a touch screen: my board is big, the others are small
const minis = () => game.mode === 'online' && (touchUI || game.players.length > 2);

function layout() {
  const dpr = window.devicePixelRatio || 1, dw = innerWidth * dpr, dh = innerHeight * dpr, por = portrait(); let mw = 200, mh = 254;
  const st = state === 'pause' || state === 'over' ? 'play' : state;
  if (st === 'menu' || st === 'help') { mw = por ? 200 : 380; if (st === 'help') mh = por ? 330 : 254; }
  if (st === 'setup') { const n = setup.slots.length; mw = n > 2 ? 490 : n > 1 && !por ? 380 : 200; mh = n > 1 && por ? 300 : 254; }
  if (st === 'play') { const n = minis() ? 1 : game.players.length, k = minis() ? game.players.length - 1 : 0; mw = n > 2 ? 552 : n > 1 ? 368 : 190; if (k && !touchUI) mw = 390; if (touchUI) { if (n > 1) mh += 40; else if (por) mh += 86 + (k ? 74 : 0); else mw = k ? 450 : 330; } }
  let s = Math.min(dw / mw, dh / mh); s = s >= 3 ? Math.floor(s * 2) / 2 : Math.max(.5, Math.floor(s * 4) / 4);
  const w = Math.floor(dw / s), h = Math.floor(dh / s);
  if (w !== W || h !== H || !img) {
    W = w; H = h; SC = s; cv.width = W; cv.height = H; fb = new Uint8Array(W * H); img = cx.createImageData(W, H); img32 = new Uint32Array(img.data.buffer); makeBg(); noClip();
  }
  cv.style.width = W * s / dpr + 'px'; cv.style.height = H * s / dpr + 'px';
  if (st === 'play') place();
  demo.forEach((p, i) => { const m = (W - 184) / 2; p.bx = Math.round(i ? W - m / 2 - 60 + 4 : m / 2 - 60 - 4); p.by = Math.max(12, (H - BH) >> 1); p.jx = p.bx; p.jy = 0; });
}
function place() {
  const all = game.players, mini = minis(), ps = mini ? all.slice(0, 1) : all, n = ps.length, por = portrait(), side = touchUI && n < 2 && !por, low = touchUI && !side, strip = mini && low ? 74 : 0;
  const extra = (low ? (n > 1 ? 40 : 86) : 0) + strip, top = 23 + strip + Math.max(0, (H - 254 - extra) >> 1), mid = W >> 1; all.forEach(p => { p.mini = 0; });
  ps.forEach((p, i) => {
    p.by = top;
    if (n === 1) { p.bx = mid - 85; p.px = p.bx + BW + 8; p.zx = 0; p.zw = W; if (side || mini) { p.zx = p.bx; p.zw = BW; } }
    else if (n === 2) { const gap = Math.min(46, Math.max(0, (W - 368) >> 1)); if (!i) { p.bx = mid - 8 - BW - gap / 2 | 0; p.px = p.bx - 52; p.zx = 0; p.zw = mid; } else { p.bx = mid + 8 + gap / 2 | 0; p.px = p.bx + BW + 8; p.zx = mid; p.zw = W - mid; } }
    else { const w = Math.min(196, W / 3 | 0), x = mid - w * 1.5 + i * w; p.px = Math.round(x + (w - 177) / 2); p.bx = p.px + 52; p.zx = x; p.zw = w; }
  });
  if (!mini) return; const me = all[0], z = touchUI ? 3 : 5;
  all.slice(1).forEach((p, i) => {
    p.mini = z; const w = z * 10 + 26;
    if (strip) { p.mx = Math.round((W - (all.length - 1) * 64) / 2 + i * 64 + 4); p.my = top - 71; }
    else if (touchUI) { const cap = Math.max(1, (me.bx - 12) / 60 | 0); if (i < cap) { p.mx = me.bx - 10 - (i + 1) * 60; } else p.mx = me.px + 52 + (i - cap) * 60; p.my = top + 2; }
    else { p.mx = i < 2 ? me.bx - 14 - w - Math.min(20, (me.bx - w - 20) >> 1) : me.px + 56; p.my = top + (i === 1 ? 112 : 2); }
    p.bx = p.mx; p.by = p.my; p.px = p.mx; p.jx = p.mx; p.jy = p.my;
  });
}

// ---------- game object ----------
class Game {
  constructor(mode, slots, prank = S.prank) {
    this.mode = mode; this.prank = !!prank && mode !== 'solo'; this.slots = slots; this.players = []; this.shots = []; this.count = 3.2; this.over = null; this.wins = slots.map(() => 0); this.reset();
  }
  reset() {
    const mode2 = this.mode;
    this.players = this.slots.map((s, i) => { const p = new Player(i, s.lvl, s.ai); p.devs = s.ai ? [] : s.dev === 'any' ? null : s.dev === 'touch' ? ['t' + i] : [s.dev, 't' + i]; p.wins = this.wins[i]; p.seat = s.seat === undefined ? i : s.seat; if (s.remote) { p.remote = true; p.devs = []; p.cur = null; } if (mode2 === 'online') p.wins = (Net.seats[p.seat] || {}).wins | 0; return p; });
    this.players.forEach(p => { p.target = this.rivals(p)[0]; if (this.prank && !p.remote) { p.item = PRANKS[rnd(PRANKS.length)]; p.spin = .9; } }); // everybody starts with one prank
    this.shots = []; this.count = 3.2; this.over = null; P.n = 0; touchUI = this.slots.some(s => s.dev === 'touch' || (s.dev === 'any' && lastKind === 'touch'));
  }
  step(dt) {
    for (const p of this.players) if (!p.ai && this.slots[p.id].dev === 'any') p.devs = Object.keys(DEV);
    if (this.slots[0].dev === 'any') { const t = lastKind === 'touch'; if (t !== touchUI) { touchUI = t; layout(); } }
    if (this.count > 0) { const a = Math.ceil(this.count); this.count -= dt; if (Math.ceil(this.count) !== a || a > 3) { if (a <= 4 && a > 1 && this.last !== a) sfx('count'); if (a === 1) sfx('go'); } this.players.forEach(p => p.stepSand()); return; }
    if (this.over) { this.over.t += dt; this.players.forEach(p => { p.t += dt; p.shake = Math.max(0, p.shake - dt); if (!p.dead && !p.mini && !calm && Math.random() < .25) { const x = p.bx + Math.random() * BW; for (let i = 0; i < 12; i++) part(x, p.by + 40 + Math.random() * 6, (Math.random() - .5) * 120, -60 - Math.random() * 90, 1.6, 18 + rnd(8) * 4); } }); if (this.over.t > 1.6 && state === 'play') { state = 'over'; focus = 0; } return; }
    for (const p of this.players) { if (p.remote) p.stepRemote(dt); else p.step(dt); if (this.over) return; }
    if (this.mode === 'online' && !this.players[0].dead && (this.tk = (this.tk | 0) + 1) % 5 === 0) Net.send(this.players[0].pack());
    for (const s of this.shots) {
      s.t += dt / 1.35; if (s.t >= 1) { s.done = 1; if (s.to.dead) continue; s.to.receive(s.k); const [hx, hy] = this.at(s.to); for (let i = 0; i < 60; i++) part(hx, hy, (Math.random() - .5) * 220, (Math.random() - .7) * 200, .8, [6, 4, 13, 8][i & 3]); }
      else if (!calm) part(s.x + 11, s.y + 11, (Math.random() - .5) * 30, (Math.random() - .5) * 30, .5, [6, 7, 4][rnd(3)]);
    }
    this.shots = this.shots.filter(s => !s.done); hurry = this.players.some(p => p.height() > .7) ? 1 : 0;
  }
  rivals(p) { return this.players.filter(q => q !== p && !q.dead); }
  nextTarget(p) { const r = this.rivals(p); p.target = r[(r.indexOf(p.target) + 1) % r.length]; }
  aim(p) { if (!p.target || p.target.dead) this.nextTarget(p); return p.target; }
  at(p) { return p.mini ? [p.mx + p.mini * 5, p.my + p.mini * 9] : [p.bx + 60, p.by + 70]; }
  shot(p, to, k) { const [x, y] = p.mini ? this.at(p) : [p.px + 22, p.by + 180]; return { k, from: p, to, t: 0, sx: x - 11, sy: y - 11, x: x - 11, y: y - 11 }; }
  onRows(p, n) {
    if (this.prank || this.mode === 'solo') return; const o = this.aim(p); let a = [0, 0, 1, 2, 4][Math.min(n, 4)]; if (p.kid) a = n; const c = Math.min(a, p.junk); p.junk -= c; a -= c;
    if (!a || !o) return; if (o.remote) Net.send({ k: 'junk', to: o.seat, n: a }); else o.junk += a; o.shake = .1; this.nextTarget(p);
  }
  launch(p, k) {
    const i = this.shots.findIndex(s => s.to === p && s.t < .97), bat = i >= 0; let to = this.aim(p);
    if (bat) { const s = this.shots[i]; this.shots.splice(i, 1); k = s.k; if (!s.from.dead) to = s.from; p.say(T('reflect'), 9); } // your own prank bats the incoming one back
    if (!to) return; this.shots.push(this.shot(p, to, k)); sfx(bat ? 'bounce' : 'fire'); if (this.mode === 'online') Net.send({ k: bat ? 'bat' : 'shot', p: k, to: to.seat }); if (!bat) this.nextTarget(p);
  }
  finish(w) { if (this.over) return; this.over = { t: 0, win: w, rec: false }; this.shots = []; this.players.forEach(p => { p.banner = null; p.fx = {}; }); if (w) { if (this.mode === 'online') { w.wins++; } else { this.wins[w.id]++; w.wins = this.wins[w.id]; } sfx('win'); } }
  check() { const l = this.players.filter(p => !p.dead); if (l.length > 1 || this.over) return; const w = l[0]; if (this.mode !== 'online') this.finish(w); else if (Net.role === 'host') Net.end(w ? w.seat : -1); }
  onDead(p) {
    if (this.mode === 'solo') { this.finish(null); if (p.score > S.best[p.lvl]) { S.best[p.lvl] = p.score; this.over.rec = true; save(); sfx('win'); } return; }
    if (this.mode === 'online') Net.send({ k: 'dead' }); this.check();
  }
  draw() {
    for (const p of this.players) if (p.mini) p.drawMini(); else { p.drawPanel(); p.drawBoard(); }
    if (this.players.length > 2 && !this.over) this.players.forEach((p, i) => { if (p.isRival || p.dead) return; const o = this.aim(p); if (!o) return; const c = SEATC[p.seat], x = o.mini ? o.mx + o.mini * 5 - 6 : o.bx + 20 + i * 34, y = (o.mini ? o.my : o.by) - 13 + (time * 3 & 1); box(x, y, 13, 11, 0, c); text(p.seat + 1, x + 4, y + 2, c); for (let j = 0; j < 4; j++) rect(x + 3 + j, y + 11 + j, 7 - j * 2, 1, c); });
    for (const p of this.players) if (p.dead && !p.mini && !this.over && this.mode !== 'solo') textO(p.remote ? '' : T('out'), p.bx + 60, p.by + 100, 6, 2, 1);
    drawParts();
    for (const s of this.shots) { const u = s.t, tx = this.at(s.to)[0] - 11, ty = this.at(s.to)[1] - 11; s.x = s.sx + (tx - s.sx) * u; s.y = s.sy + (ty - s.sy) * u - Math.sin(u * Math.PI) * 70; disc(s.x + 11 | 0, s.y + 11 | 0, 15, 0); disc(s.x + 11 | 0, s.y + 11 | 0, 13, (time * 10 & 1) ? 8 : 1); icon2(s.k, Math.round(s.x), Math.round(s.y), 2); const p = s.to; if (p.item && p.spin <= 0 && !p.isRival && (time * 8 & 1)) box(p.px + 2, p.by + 164, 40, 40, 6, 4), icon2(p.item, p.px + 6, p.by + 168, 3); }
    this.players.forEach(p => p.drawBanner());
    if (this.count > 0) for (const p of this.players) { if (p.mini) continue; const n = Math.ceil(this.count - .2); textO(n > 0 ? n : T('go'), p.bx + 60, p.by + 80, 6, n > 0 ? 6 : 3 * 6 * T('go').length > 118 ? 2 : 3, 1); const nm = this.name(p); textO(this.players.length > 1 ? nm : '', p.bx + 60, p.by + 140, 4, 1, 1); }
    if (this.over && this.over.win) { const v = this.over.win, w = v.mini ? this.players[0] : v; const y = w.by + 60 + (calm ? 0 : Math.sin(time * 6) * 4); icon2('crown', w.bx + 38, y - 40, 4); const mine = this.mode === 'online' && !v.remote; if (!mine) textO(this.name(v), w.bx + 60, y + 6, 4, 1, 1); textO(T(mine ? 'winme' : 'win'), w.bx + 60, y + 24, 6, 2, 1); }
  }
  name(p) { return p.ai ? T('robotn') : this.mode === 'online' && !p.remote ? T('you') : T('player') + ' ' + (p.seat + 1); }
  controls() {
    btns = []; for (const p of this.players) if (!p.isRival) btns.push({ ...p.ibtn, act: 'SP', pl: p.id });
    if (!touchUI) return;
    const B = (x, y, w, h, act, pl) => {
      const on = dev('t' + pl).h[act]; btns.push({ x: x - 1, y: y - 1, w: w + 2, h: h + 2, act, pl }); const hot = act === 'SP' && this.players[pl].item && this.players[pl].spin <= 0 && (time * 4 & 1); box(x, y + (on ? 1 : 0), w, h, hot ? 8 : on ? 7 : 10, 0, hot ? 13 : on ? 6 : 7); const mx = x + (w >> 1), my = y + (h >> 1) + (on ? 1 : 0);
      if (act === 'SP') { const it = this.players[pl].item; if (it && this.players[pl].spin <= 0) icon2(it, mx - 11, my - 11, 2); else { icon(this.prank ? 'fart' : 'bomb', mx - 5, my - 10); const q = this.players[pl].charge; rect(mx - 12, my + 5, 24, 5, 0); rect(mx - 11, my + 6, Math.min(22, 22 * q | 0), 3, 6); } return; }
      if (act === 'ROT') { for (let a = 0; a < 5; a += .12) rect(mx + Math.cos(a) * 7 - 1, my + Math.sin(a) * 7 - 1, 3, 3, 4); for (let i = 0; i < 5; i++) rect(mx + 3 + i - 2, my - 8 + i, 9 - i * 2, 1, 4); return; }
      const v = { L: [-1, 0], R: [1, 0], DN: [0, 1], HD: [0, 1] }[act]; for (let i = 0; i < 8; i++) { const l = 15 - i * 2; if (v[0]) rect(mx + v[0] * (i - 3), my - (l >> 1), 1, l, 4); else rect(mx - (l >> 1), my + i - 4, l, 1, 4); } if (act === 'HD') rect(mx - 7, my + 6, 15, 2, 4);
    };
    if (this.players.length > 1 && !minis()) for (const p of this.players) { if (p.isRival) continue; const x0 = Math.min(p.bx, p.px) - 2, w = 34, y = p.by + BH + 9, h = Math.min(56, H - y - 3); if (h < 14) continue;['L', 'R', 'DN', 'ROT', 'SP'].forEach((a, i) => B(x0 + i * (w + 1), y, w, h, a, p.id)); }
    else { const p = this.players[0]; if (portrait()) { const y = p.by + BH + 10, w = Math.min(60, (W - 12) / 3 | 0), h = Math.min(48, (H - y - 6) >> 1), x = (W - w * 3 - 4) >> 1; if (h < 14) return; B(x, y, w, h, 'L', 0); B(x + w + 2, y, w, h, 'DN', 0); B(x + 2 * w + 4, y, w, h, 'R', 0); B(x, y + h + 2, w, h, 'HD', 0); B(x + w + 2, y + h + 2, w, h, 'ROT', 0); B(x + 2 * w + 4, y + h + 2, w, h, 'SP', 0); } else { const l = p.bx - 10, w = Math.min(62, (l - 6) >> 1), r = p.px + 50, rw = Math.min(100, W - r - 6), y = Math.min(H - 118, p.by + 105); B(l - w * 2 - 2, y, w, 54, 'L', 0); B(l - w, y, w, 54, 'R', 0); B(l - w * 2 - 2, y + 57, w * 2 + 2, 48, 'DN', 0); B(r, y, rw, 60, 'ROT', 0); const hw = (rw - 2) >> 1; B(r, y + 63, hw, 42, 'HD', 0); B(r + hw + 2, y + 63, hw, 42, 'SP', 0); } }
  }
}

// ---------- menus ----------
function btn(x, y, w, h, label, fn, o = {}) {
  const i = menuBtns.length, f = focus === i && !o.nofocus; menuBtns.push({ x, y, w, h, fn: k => { if (!o.nofocus) focus = i; sfx('ok'); fn(k); }, nofocus: o.nofocus, lr: o.lr });
  if (o.icon) { box(x, y, w, h, 10, 0, 7); icon(o.icon, x + ((w - 11) >> 1), y + ((h - 11) >> 1)); return; }
  box(x, y, w, h, f ? 6 : o.big ? 8 : 10, 0, f ? 4 : o.big ? 13 : 7); const c = f ? 0 : 4, ty = y + ((h - 7) >> 1) + 1;
  if (o.val !== undefined) { text(label, x + 7, ty, f ? 1 : 6); text(o.val, x + w - 7, ty, c, 1, 2); } else text(label, x + w / 2, ty, c, 1, 1, f ? undefined : 0);
}
const cyc = (k, n) => () => { S[k] = (S[k] + 1) % n; save(); };
const cycLang = () => { S.lang = LANGS[(LANGS.indexOf(S.lang) + 1) % 3]; document.documentElement.lang = S.lang; save(); };
function navMenu() {
  const f = menuBtns.filter(b => !b.nofocus); if (!f.length) return; if (!menuBtns[focus] || menuBtns[focus].nofocus) focus = menuBtns.indexOf(f[0]);
  const go = (dx, dy) => { const a = menuBtns[focus], c = b => [b.x + b.w / 2, b.y + b.h / 2]; let best = null, bd = 1e9; const [ax, ay] = c(a); for (const b of f) { if (b === a) continue; const [x, y] = c(b), u = (x - ax) * dx + (y - ay) * dy, v = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx); if (u > 3 && u + v * 2 < bd) { bd = u + v * 2; best = b; } } if (best) { focus = menuBtns.indexOf(best); sfx('nav'); } else if (dy) { focus = menuBtns.indexOf(dy > 0 ? f[0] : f[f.length - 1]); sfx('nav'); } };
  if (anyE('UP')) go(0, -1); if (anyE('DN')) go(0, 1);
  const cur = menuBtns[focus]; if ((anyE('L') || anyE('R')) && cur) { if (cur.lr) cur.fn('key'); else go(anyE('L') ? -1 : 1, 0); }
  if (anyE('OK') && menuBtns[focus]) menuBtns[focus].fn('key');
}
function to(s) { state = s; focus = 0; ptr.clear(); for (const i in DEV) { DEV[i].h = i.startsWith('pad') ? DEV[i].h : {}; DEV[i].e = {}; } layout(); }

// the title is built from crumbs: letters fall apart and come back
const TITLE = ['BLOCK', 'CRUMBLE'], gone = {};
function drawTitle(cx0, y) {
  let n = 0; TITLE.forEach((w, r) => { const z = 4, tw = w.length * 6 * z - z; let x = cx0 - tw / 2 | 0; for (const ch of w) {
    const id = n++, col = 16 + (id * 3 % 8) * 4, yy = y + r * 32 + (calm ? 0 : Math.round(Math.sin(time * 2 + id * .7) * 1.5));
    menuBtns.push({ x, y: yy, w: 20, h: 28, nofocus: 1, fn: () => crumbleLetter(id, ch, x0(id), yy, z, col) }); gone.pos = gone.pos || {}; gone.pos[id] = x;
    if (gone[id] > 0) gone[id] -= 1 / 60; else { const g = GL[ch]; for (const [ox, oy, cc] of [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [1, 3, 0], [0, 0, 1]]) g.forEach((b, j) => { for (let i = 0; i < 5; i++) if (b & (16 >> i)) { rect(x + i * z + ox, yy + j * z + oy, z, z, cc ? col + 2 : col); if (cc) { px(x + i * z + (j & 1), yy + j * z, col + 3); px(x + i * z + 2, yy + j * z + 2, col + 1); } } }); }
    x += 6 * z; } });
  const x0 = id => gone.pos[id];
  if (time - (gone.t || 0) > 5) { gone.t = time; const b = menuBtns.filter(b => b.nofocus && b.w === 20)[rnd(12)]; if (b) b.fn(); }
}
function crumbleLetter(id, ch, x, y, z, col) { if (gone[id] > 0) return; gone[id] = 1.3; sfx('land'); GL[ch].forEach((b, j) => { for (let i = 0; i < 5; i++) if (b & (16 >> i)) for (let k = 0; k < 16; k++) part(x + i * z + (k & 3), y + j * z + (k >> 2), (Math.random() - .5) * 90, -Math.random() * 90, 1.6, col + rnd(4)); }); }

function drawMenu() {
  if (W > 340) demo.forEach(p => p.drawBoard()); drawParts();
  const m = W >> 1, w = 172, x = m - w / 2, y0 = Math.max(4, (H - 246) >> 1); if (W > 340) { box(m - 93, y0 - 1, 186, 249, 2, 0, 3); }
  const y = y0 + 70, h = 16; let r = 0; const row = (l, f, o) => { btn(x, y + r * 17.8 | 0, w, h, l, f, o); r++; };
  row(T('solo'), () => begin('solo'), { big: 1 }); row(T('duo'), () => begin('duo'), { big: 1 }); row(T('robot'), () => begin('robot'), { big: 1 });
  row(T('online'), () => { msg = null; to('online'); }, { big: 1 }); row(T('prank'), cyc('prank', 2), { val: S.prank ? T('on') : T('off'), lr: 1 }); row(T('lang'), cycLang, { val: T('name'), lr: 1 }); row(T('col'), cyc('pal', 3), { val: T('pals')[S.pal], lr: 1 });
  const hy = y + r * 17.8 | 0; btn(x, hy, 85, h, T('music'), cyc('music', 2), { val: S.music ? T('on') : T('off') }); btn(x + 87, hy, 85, h, T('sfx'), cyc('sfx', 2), { val: S.sfx ? T('on') : T('off') }); r++;
  row(T('help'), () => to('help')); drawTitle(m, y0 + 7);
  if (!audioOn()) { const l = fit(T('sound'), W - 10); l.forEach((s, i) => textO(s, m, H - 9 - (l.length - 1 - i) * 11, 4, 1, 1)); }
}
function drawHelp() {
  const wide = W > 370, m = W >> 1, w = wide ? 372 : 196, x = m - w / 2, y = Math.max(4, (H - (wide ? 246 : 322)) >> 1); box(x, y, w, wide ? 246 : 322, 14, 0, 7);
  text(T('help'), m, y + 9, 6, 1, 1); const pr = [...PRANKS, 'bomb'];
  if (wide) { T('h1').forEach((s, i) => text(s, x + 8, y + 27 + i * 12, 4)); T('h2').forEach((s, i) => text(s, x + 8, y + 104 + i * 11, i === 0 ? 6 : 5)); pr.forEach((k, i) => { icon(k, x + 226, y + 25 + i * 16); text(T('fx')[k], x + 243, y + 28 + i * 16, 4); }); btn(x + 226, y + 214, 134, 22, T('back'), () => to('menu')); }
  else { T('h1').forEach((s, i) => text(s, m, y + 26 + i * 12, 4, 1, 1)); pr.forEach((k, i) => { const a = i % 2 ? 100 : 6, b = y + 102 + (i >> 1) * 28; icon(k, x + a, b); fit(T('fx')[k], 74).forEach((l, j) => text(l, x + a + 15, b + 2 + j * 11, 4)); }); btn(x + 30, y + 290, 136, 24, T('back'), () => to('menu')); }
}
function begin(mode) {
  setup = { mode, slots: [{ dev: mode === 'duo' ? null : 'any', lvl: S.lv[0], ready: false }] };
  if (mode === 'duo') for (let i = 1; i < (portrait() ? 2 : 3); i++) setup.slots.push({ dev: null, lvl: S.lv[i], ready: false });
  if (mode === 'robot') setup.slots.push({ dev: null, ai: true, lvl: S.lv[1], ready: false });
  to('setup');
}
function stepSetup() {
  const s = setup.slots, back = anyE('BACK'); if (back) { const r = s.filter(q => q.ready); if (r.length) r[r.length - 1].ready = false; else to('menu'); sfx('nav'); return; }
  for (const i in DEV) {
    const d = DEV[i], lr = (d.e.R ? 1 : 0) - (d.e.L ? 1 : 0); let q;
    if (setup.mode === 'duo') { q = s.find(a => a.dev === i); if (!q) { if (d.e.OK || d.e.ROT || d.e.SP) { q = s.find(a => !a.dev && !a.ready); if (q) { q.dev = i; sfx('item'); } } continue; } } else q = s[0].ready && s[1] ? s[1] : s[0];
    if (lr && !q.ready) { q.lvl = (q.lvl + lr + 4) % 4; sfx('nav'); } if (d.e.OK) { q.ready = !q.ready; sfx('ok'); }
  }
  const act = setup.mode === 'duo' ? s.filter(q => q.dev) : s;
  if (act.length > (setup.mode === 'solo' ? 0 : 1) && act.every(q => q.ready)) { s.forEach((q, i) => { S.lv[i] = q.lvl; }); save(); game = new Game(setup.mode, act); game.count = 3.2; to('play'); }
}
function drawSetup() {
  const s = setup.slots, two = s.length > 1, n3 = s.length > 2, wide = W > 370, m = W >> 1, pw = n3 ? 154 : 176, ph = two && !wide ? 128 : 208, y0 = Math.max(26, ((H - (two && !wide ? ph * 2 + 8 : ph)) >> 1) + 8);
  s.forEach((q, i) => {
    const x = !two ? m - 88 : wide ? Math.round(m + (i - s.length / 2) * (pw + 8) + 4) : m - 88, y = y0 + (two && !wide ? i * (ph + 6) : 0), c = x + pw / 2, nm = q.ai ? T('robotn') : T('player') + ' ' + (i + 1), sm = ph < 150;
    box(x, y, pw, ph, 14, q.ready ? 9 : 0, 7); text(nm, c, y + 10, SEATC[i], 1, 1);
    const ic = q.ai ? 'robot' : q.dev === 'any' ? (lastKind === 'pad' ? 'pad' : lastKind === 'touch' ? 'touch' : 'kb') : !q.dev ? 'pad' : q.dev === 'touch' ? 'touch' : q.dev.startsWith('pad') ? 'pad' : 'kb';
    if (!sm) { if (q.dev || q.ai || (time * 2 & 1)) icon2(ic, c - 22, y + 20, 4); } else icon(ic, x + 10, y + 8);
    const ly = y + (sm ? 28 : 72), set = d => k => { if (!q.dev && !q.ai && k !== 'key') q.dev = 'touch'; q.lvl = (q.lvl + d + 4) % 4; q.ready = false; };
    text(T('level'), c, ly, 6, 1, 1); btn(x + 6, ly + 10, 30, 28, '-', set(3), { nofocus: 1 }); btn(x + pw - 36, ly + 10, 30, 28, '+', set(1), { nofocus: 1 }); text(T('lv')[q.lvl], c, ly + 21, 4, 1, 1);
    const kc = q.lvl ? 12 : 20, sh = q.lvl ? SHAPES[2] : TINY[3]; if (!sm) sh.c.forEach(([a, b], j) => spr(cellSpr(q.lvl * 2 % 8 + (q.lvl ? 0 : 7), Player.prototype.mask(sh.c, j), kc, j === 1 ? (q.lvl === 3 ? 3 : 1) : 0), kc, kc, c - sh.n * kc / 2 + a * kc, ly + 44 + b * kc + (q.lvl ? 6 : 0)));
    fit((two ? T('lvd2') : T('lvd'))[q.lvl], pw - 8).forEach((l, j) => text(l, c, ly + (sm ? 45 : 88) + j * 11, 5, 1, 1)); if (!two && S.best[q.lvl]) text(T('best') + ' ' + S.best[q.lvl], c, ly - 0 + 30 + 4, 6, 1, 1);
    btn(x + 6, y + ph - 28, pw - 12, 23, q.ready ? T('ready') : !q.dev && !q.ai ? T('join') : T('ok'), k => { if (!q.dev && !q.ai) { q.dev = 'touch'; return; } q.ready = !q.ready; if (setup.mode === 'robot' && i === 0 && k !== 'key') setup.slots[1].ready = false; }, { nofocus: 1, big: !q.ready });
  });
  btn(6, 5, textW(T('back')) + 12, 17, T('back'), () => to('menu'), { nofocus: 1 }); text(T(setup.mode), m, 11, 4, 1, 1, 0); drawParts();
}
function dim() { for (let y = 0; y < H; y++) for (let x = (y & 1); x < W; x += 2) fb[y * W + x] = 0; }
function drawPause() {
  dim(); const m = W >> 1, y = (H >> 1) - 74; box(m - 86, y, 172, 148, 14, 0, 7); text(note || T('pause'), m, y + 11, 6, 1, 1); let r = 0; const row = (l, f, o) => btn(m - 76, y + 26 + r++ * 20, 152, 17, l, f, o);
  const net = game.mode === 'online'; row(T('resume'), resume, { big: 1 }); if (!net) row(T('again'), () => { game.reset(); to('play'); }); row(T('col'), cyc('pal', 3), { val: T('pals')[S.pal], lr: 1 }); row(T('music'), cyc('music', 2), { val: S.music ? T('on') : T('off'), lr: 1 }); row(T('lang'), cycLang, { val: T('name'), lr: 1 }); row(T('menu'), quit);
}
function resume() { if (game.mode === 'online') Net.send({ k: 'play' }); to('play'); }
function pause() { if (game.mode === 'online') Net.send({ k: 'pause' }); to('pause'); }
function quit() { if (Net.role) Net.leave(); game = null; P.n = 0; to('menu'); }
function drawOver() {
  const o = game.over, w = o.win, m = W >> 1, h = w ? 54 : 100, y = w ? Math.min(H - 60, game.players[0].by + 130) : (H >> 1) - 50; box(m - 82, y, 164, h, 14, 0, 7);
  if (!w) { const p = game.players[0]; text(o.rec ? T('record') : T('over'), m, y + 11, o.rec ? 9 : 6, 1, 1); text(p.score, m, y + 26, 4, 2, 1); text(T('best') + ' ' + S.best[p.lvl], m, y + 46, 5, 1, 1); }
  const net = game.mode === 'online'; btn(m - 74, y + h - 45, 148, 18, T(net ? 'lobby' : 'again'), () => { if (net) { game = null; P.n = 0; to('room'); return; } game.reset(); to('play'); }, { big: 1 }); btn(m - 74, y + h - 24, 148, 18, T('menu'), quit);
}
function topBar() {
  const y = game.players.some(p => p.mini) && portrait() ? Math.max(1, game.players[1].my - 26) : Math.max(0, (game.players[0].by - 23) >> 1), b = (i, ic, fn) => btn(W - 20 - i * 20, y, 18, 16, '', fn, { icon: ic, nofocus: 1 });
  b(0, 'pause', pause); b(1, 'pal', cyc('pal', 3)); b(2, S.music ? 'mus' : 'nomus', cyc('music', 2)); if (document.fullscreenEnabled || document.webkitFullscreenEnabled) b(3, 'full', goFull);
}

// ---------- main loop ----------
function newDemo() { demo = [0, 1].map(i => { const p = new Player(i, i ? 2 : 1, true); p.demo = true; for (let y = 8; y < 20; y++) void y; return p; }); }
let last = 0, acc = 0;
function step(dt) {
  time += dt; stepInput(); Net.tick();
  if (anyE('COL')) { cyc('pal', 3)(); sfx('ok'); } if (anyE('MUS')) cyc('music', 2)();
  if (state === 'play') {
    if (anyE('PAUSE') && !game.over) return pause();
    if (padLost) { const l = padLost; padLost = null; if (game.players.some(p => p.devs && p.devs.length < 5 && p.devs.includes(l))) { note = T('lost'); return pause(); } }
    note = null; game.step(dt); if (game) stepParts(dt, game.players);
  } else if (state === 'over') { game.step(dt); stepParts(dt, game.players); navMenu(); } else if (state === 'pause') { if (anyE('BACK')) resume(); else navMenu(); } else if (state === 'setup') { stepSetup(); stepParts(dt, demo); } else { if (anyE('BACK') && state !== 'menu') { if (state === 'room') { Net.leave(); to('online'); } else to(state === 'join' ? 'online' : 'menu'); } else navMenu(); if (W > 340 && state === 'menu') demo.forEach(p => p.step(dt)); stepParts(dt, demo); }
  playSong(state === 'play' || state === 'over' ? (game.prank ? 'prank' : 'play') : state === 'pause' ? song : 'menu');
}
function draw() {
  fb.set(bg); menuBtns = []; btns = [];
  if (state === 'menu') drawMenu(); else if (state === 'help') drawHelp(); else if (state === 'setup') drawSetup(); else if (state === 'online') drawOnline(); else if (state === 'join') drawJoin(); else if (state === 'room') drawRoom(); else {
    game.draw(); if (state === 'play') { topBar(); game.controls(); } if (state === 'pause') drawPause(); if (state === 'over') drawOver();
  }
  flush();
}
function frame(t) {
  requestAnimationFrame(frame); acc += Math.min(.1, (t - last) / 1000 || 0); last = t; let n = 0;
  while (acc >= 1 / 60 && n++ < 5) { step(1 / 60); acc -= 1 / 60; } if (n) draw(); if (n >= 5) acc = 0;
}
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && game && !game.over) pause(); });
document.documentElement.lang = S.lang; newDemo(); layout(); cv.focus(); requestAnimationFrame(frame);
// a shared link opens the room directly
{ const c = new URLSearchParams(location.search).get('room'); if (/^\d{5}$/.test(c || '')) { history.replaceState(null, '', location.pathname); addEventListener('load', () => Net.join(c)); } }
