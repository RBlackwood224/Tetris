'use strict';
// ---------- Shapes ----------
const SHAPES = ['....|####|....|....', '##|##', '.#.|###|...', '.##|##.|...', '##.|.##|...', '#..|###|...', '..#|###|...'].map((s, i) => mk(s, i));
const TINY = ['#', '.#.|.#.|.#.', '##|##', '#.|##', '##|..', '#'].map(s => mk(s, 0));
const MONSTERS = ['.#.|###|.#.', '#.#|###|...', '##.|.#.|.##'].map(s => mk(s, 9));
function mk(s, t) { const r = s.split('|'), c = []; r.forEach((l, y) => [...l].forEach((q, x) => { if (q === '#') c.push([x, y]); })); return { n: r.length, c, t }; }
const PRANKS = ['flip', 'mirror', 'fart', 'turbo', 'junk', 'hen', 'big', 'dark', 'quake', 'glue'];
const FXT = { flip: 9, mirror: 8, fart: 9, turbo: 7, dark: 9, glue: 8 };
const JW = 36, JH = 44, HID = 3, BW = 120, BH = 220;
const rnd = n => Math.random() * n | 0;

class Player {
  constructor(id, lvl, ai) {
    this.id = id; this.seat = id; this.lvl = lvl; this.ai = ai; this.kid = lvl === 0; this.wins = 0;
    [this.cols, this.vis, this.cell] = this.kid ? [6, 11, 20] : [10, 18, 12]; this.rows = this.vis + HID;
    this.g = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
    this.bag = []; this.score = 0; this.lines = 0; this.level = lvl === 3 ? 5 : 1; this.fx = {}; this.charge = 0; this.item = null; this.spin = 0; this.junk = 0;
    this.sand = new Uint8Array(JW * JH).fill(255); this.drain = 0; this.hens = []; this.eggs = []; this.banner = null; this.shake = 0; this.dead = false; this.rescues = 3; this.held = 0;
    this.das = 0; this.clr = null; this.wait = 0; this.t = 0; this.bx = this.by = this.px = this.jx = this.jy = this.zx = this.zw = 0; this.devs = []; this.combo = 0; this.lamp = [60, 40];
    this.next = this.draw(); this.spawn();
  }
  draw() {
    if (this.kid) { const s = TINY[rnd(TINY.length)]; let t; do t = rnd(8); while (t === this.lastT); this.lastT = t; return { ...s, t }; }
    if (!this.bag.length) { this.bag = SHAPES.slice(); for (let i = 6; i > 0; i--) { const j = rnd(i + 1);[this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
    return this.bag.pop();
  }
  spawn() {
    if (this.remote) return; if (this.junk) this.addJunk();
    const s = this.next; this.next = this.monster ? (this.monster = 0, MONSTERS[rnd(3)]) : this.draw();
    const top = Math.min(...s.c.map(c => c[1]));
    this.cur = { n: s.n, c: s.c.map(c => c.slice()), t: s.t, x: (this.cols - s.n) >> 1, y: HID - top - (this.hit(s.c, (this.cols - s.n) >> 1, HID - top) ? 1 : 0), face: s.c.length > 1 ? 1 : 0, blink: 0 };
    this.fall = 0; this.lock = 0; this.moves = 0; this.plan = null; this.dropHeld = 1;
    if (this.hit(this.cur.c, this.cur.x, this.cur.y)) this.topOut();
  }
  hit(c, x, y) { for (const [a, b] of c) { const X = a + x, Y = b + y; if (X < 0 || X >= this.cols || Y >= this.rows || (Y >= 0 && this.g[Y][X])) return true; } return false; }
  get active() { return this.cur && !this.clr && !this.dead && this.wait <= 0; }
  get isRival() { return this.ai || this.remote; }
  move(d) { const c = this.cur; if (!this.active || this.hit(c.c, c.x + d, c.y)) return false; c.x += d; this.touch(); if (!this.demo) sfx('move'); return true; }
  drag(s) { this.move(this.fx.mirror > 0 ? -s : s); }
  touch() { if (this.moves++ < 14) this.lock = 0; }
  softStep() { const c = this.cur; if (this.active && !this.hit(c.c, c.x, c.y + 1)) { c.y++; this.fall = 0; this.score++; } }
  rotate(d) {
    if (!this.active) return; const c = this.cur;
    if (this.fx.glue > 0) { this.shake = Math.max(this.shake, .12); if (!this.demo) sfx('tick'); return; }
    const r = c.c.map(([x, y]) => d > 0 ? [c.n - 1 - y, x] : [y, c.n - 1 - x]);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, -2]]) if (!this.hit(r, c.x + a, c.y + b)) { c.c = r; c.x += a; c.y += b; this.touch(); if (!this.demo) sfx('rot'); return; }
  }
  ghost() { let y = this.cur.y; while (!this.hit(this.cur.c, this.cur.x, y + 1)) y++; return y; }
  hard() { if (!this.active) return; const y = this.ghost(); this.score += (y - this.cur.y) * 2; this.cur.y = y; this.shake = .12; if (!this.demo) sfx('drop'); this.dust(); this.place(true); }
  dust() { const c = this.cur; for (const [a, b] of c.c) if (!c.c.some(q => q[0] === a && q[1] === b + 1)) for (let i = 0; i < 7; i++) { const [x, y] = this.scr(a + c.x + Math.random(), b + c.y + 1); part(x, y - 1, (Math.random() - .5) * 90, -Math.random() * 60 * this.up, .5, 16 + c.t * 4 + rnd(4)); } }
  mask(c, i) { const [x, y] = c[i], has = (a, b) => c.some(q => q[0] === a && q[1] === b); return (has(x, y - 1) ? 1 : 0) | (has(x + 1, y) ? 2 : 0) | (has(x, y + 1) ? 4 : 0) | (has(x - 1, y) ? 8 : 0); }
  place(quiet) {
    const c = this.cur; let above = true;
    c.c.forEach(([a, b], i) => { const Y = b + c.y; if (Y >= HID) above = false; if (Y >= 0) this.g[Y][a + c.x] = { t: c.t, m: this.mask(c.c, i), f: i === c.face, a: .3 }; });
    this.cur = null; if (!quiet && !this.demo) sfx('land');
    if (above) return this.topOut();
    this.checkRows(true);
  }
  checkRows(own) {
    const full = []; for (let y = 0; y < this.rows; y++) if (this.g[y].every(Boolean)) full.push(y);
    if (!full.length) { this.combo = 0; if (!this.cur) this.wait = .06; return; }
    this.clr = { rows: full, t: 0, col: 0 }; const n = full.length; this.lines += n; this.combo++; if (!this.demo) sfx('crumble', n);
    this.score += [0, 100, 300, 500, 800, 1200][Math.min(n, 5)] * this.level * (this.combo > 1 ? 1.5 : 1) | 0;
    if (!this.kid && this.lvl > 0) this.level = Math.max(this.level, (this.lvl === 3 ? 5 : 1) + (this.lines / (this.lvl === 1 ? 14 : 10) | 0));
    const add = (this.kid ? [0, .5, 1, 1, 1] : [0, .36, .75, 1, 1.1])[Math.min(n, 4)]; this.pend = (this.pend || 0) + add;
    this.jarP = add * 1350 / (n * this.cols * this.cell * this.cell);
    if (own && !this.demo) game.onRows(this, n);
  }
  // break one block into its pixels
  crumble(x, y, jp, pow = 1) {
    const q = this.g[y][x]; if (!q) return; this.g[y][x] = null; if (y < HID || this.mini) return;
    const c = this.cell, s = cellSpr(q.t, q.m, c, q.f ? 1 : 0), keep = this.demo ? .4 : pow;
    for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) {
      const v = s[j * c + i]; if (v === 255) continue; const jar = Math.random() < jp; if (!jar && Math.random() > keep) continue;
      const [X, Y] = this.scr(x + i / c, y + j / c);
      part(X, Y, (i - c / 2) * 5 + (Math.random() - .5) * 70, -20 - Math.random() * 95, jar ? 1.8 + Math.random() * .4 : .8 + Math.random() * 1.1, v, jar ? this.id + 1 : 0, this.id + 1);
    }
  }
  fixMasks(y0 = 0) { // blocks that lost a neighbour get a new edge
    for (let y = y0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) { const q = this.g[y][x]; if (!q) continue; const n = (a, b, bit) => { const o = this.g[b] && this.g[b][a]; return o && o.t === q.t && (o.m & bit); }; q.m &= (n(x, y - 1, 4) ? 1 : 0) | (n(x + 1, y, 8) ? 2 : 0) | (n(x, y + 1, 1) ? 4 : 0) | (n(x - 1, y, 2) ? 8 : 0); }
  }
  cutAround(y) { if (this.g[y - 1]) this.g[y - 1].forEach(q => { if (q) q.m &= ~4; }); if (this.g[y + 1]) this.g[y + 1].forEach(q => { if (q) q.m &= ~1; }); }
  dropRows(rows) { rows.forEach(y => this.cutAround(y)); const keep = this.g.filter((_, y) => !rows.includes(y)); while (keep.length < this.rows) keep.unshift(Array(this.cols).fill(null)); this.g = keep; this.fixMasks(); this.freeCur(); }
  freeCur() { if (!this.cur) return; let n = 0; while (this.hit(this.cur.c, this.cur.x, this.cur.y) && n++ < 24) this.cur.y--; if (n >= 24) this.topOut(); }
  addJunk() {
    const n = Math.min(this.junk, 6), hole = rnd(this.cols); this.junk = 0;
    for (let i = 0; i < n; i++) { if (this.g[0].some(Boolean)) break; this.g.shift(); this.g.push(Array.from({ length: this.cols }, (_, x) => x === hole ? null : { t: 8, m: (x > 0 && x - 1 !== hole ? 8 : 0) | (x < this.cols - 1 && x + 1 !== hole ? 2 : 0), f: false, a: .3 })); }
    this.shake = .3; this.freeCur();
  }
  blast(rows) { this.blasts = (this.blasts | 0) + 1; for (const y of rows) for (let x = 0; x < this.cols; x++) this.crumble(x, y, 0); this.dropRows(rows); this.shake = .4; }
  topOut() {
    if (this.dead) return; this.cur = null;
    if (this.demo) { this.blast(Array.from({ length: this.rows }, (_, y) => y)); this.clr = null; this.wait = 1; return; }
    if (this.kid && (game.mode === 'solo' || this.rescues > 0)) { // little ones get rescued
      if (game.mode !== 'solo') this.rescues--; this.blast(Array.from({ length: 7 }, (_, i) => this.rows - 1 - i)); this.say(T('rescue'), 9); sfx('rescue'); this.wait = .5; return;
    }
    this.boom(); game.onDead(this);
  }
  boom() { this.dead = true; this.clr = this.cur = null; this.banner = null; this.fx = {}; this.hens = []; this.eggs = []; for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) this.crumble(x, y, 0, .35); this.shake = .6; sfx('lose'); }
  say(s, c, ic) { this.banner = { s, c, ic, t: 1.5 }; }
  // ---------- jar ----------
  grain(c) { for (let k = 0; k < 8; k++) { const x = 10 + rnd(16); if (this.sand[x] === 255) { this.sand[x] = c; return; } } }
  stepSand() {
    const s = this.sand; this.sandT = !this.sandT; const dir = this.sandT ? 1 : -1;
    if (this.drain > 0) { this.drain--; for (let x = 0; x < JW; x++) { const i = (JH - 1) * JW + x; if (s[i] !== 255 && Math.random() < .5) part(this.jx + x, this.jy + JH + 1, (Math.random() - .5) * 20, 20, .8, s[i]); s[i] = 255; } }
    for (let n = 0; n < 2; n++) for (let y = JH - 2; y >= 0; y--) for (let q = 0; q < JW; q++) {
      const x = dir > 0 ? q : JW - 1 - q, i = y * JW + x, v = s[i]; if (v === 255) continue;
      if (s[i + JW] === 255) { s[i + JW] = v; s[i] = 255; } else { const d = Math.random() < .5 ? 1 : -1; for (const e of [d, -d]) if (x + e >= 0 && x + e < JW && s[i + JW + e] === 255 && s[i + e] === 255) { s[i + JW + e] = v; s[i] = 255; break; } }
    }
  }
  // ---------- pranks ----------
  receive(k) {
    this.say(T('fx')[k], 6, k); if (this.remote) { if (k === 'hen') this.hens.push({ x: -16, t: 0, eggs: 0 }); if (k === 'quake') this.shake = 1; sfx('hit'); return; } const m = this.kid ? .6 : 1; this.plan = null;
    if (FXT[k]) this.fx[k] = FXT[k] * m;
    if (k === 'junk') { this.junk += this.kid ? 1 : 2; if (this.cur && !this.clr) this.addJunk(); }
    if (k === 'big') this.monster = 1, this.next = MONSTERS[rnd(3)], this.monster = 0;
    if (k === 'hen') this.hens.push({ x: -16, t: 0, eggs: this.kid ? 2 : 4 });
    if (k === 'quake') {
      this.shake = 1; if (!this.clr) { for (let y = HID; y < this.rows; y++) { const r = this.g[y]; if (!r.some(Boolean)) continue; const d = rnd(3) - 1; if (d === 1) { r.unshift(r.pop()); } else if (d === -1) { r.push(r.shift()); } r.forEach((q, x) => { if (q) { q.m &= 10; if (!x) q.m &= ~8; if (x === this.cols - 1) q.m &= ~2; } }); } this.fixMasks(); this.freeCur(); }
    }
    sfx({ fart: 'fart', hen: 'hen', quake: 'quake' }[k] || 'hit');
  }
  useItem() {
    if (!this.item || this.spin > 0 || this.dead) return; const k = this.item;
    if (k === 'bomb') { if (this.clr || !this.cur) return; this.item = null; this.say(T('fx').bomb, 6, k); const n = this.kid ? 2 : 3; this.blast(Array.from({ length: n }, (_, i) => this.rows - 1 - i)); this.score += 50; sfx('crumble', 3); } else { this.item = null; game.launch(this, k); }
    this.held = 0;
  }
  // ---------- robot ----------
  think() {
    const c = this.cur, best = { s: -1e9 }; let cells = c.c; const dizzy = this.fx.flip > 0 || this.fx.mirror > 0 || this.fx.fart > 0 || this.fx.dark > 0, noise = [6, 2.2, .5, .05][this.lvl] + (dizzy ? 2.5 : 0);
    for (let r = 0; r < (this.fx.glue > 0 ? 1 : 4); r++) {
      for (let x = -2; x < this.cols; x++) {
        if (this.hit(cells, x, c.y)) continue; let y = c.y; while (!this.hit(cells, x, y + 1)) y++;
        const o = this.g.map(l => l.map(q => q ? 1 : 0)); for (const [a, b] of cells) if (b + y >= 0) o[b + y][a + x] = 1;
        let lines = 0, agg = 0, holes = 0, bump = 0, ph = -1; const k = o.filter(l => { const f = l.every(Boolean); if (f) lines++; return !f; }); while (k.length < this.rows) k.unshift(Array(this.cols).fill(0));
        for (let X = 0; X < this.cols; X++) { let h = 0; for (let Y = 0; Y < this.rows; Y++) { if (k[Y][X]) { if (!h) h = this.rows - Y; } else if (h) holes++; } agg += h; if (ph >= 0) bump += Math.abs(h - ph); ph = h; }
        const s = -.51 * agg + .76 * lines - .6 * holes - .18 * bump + Math.random() * noise; if (s > best.s) Object.assign(best, { s, r, x });
      }
      cells = cells.map(([x, y]) => [c.n - 1 - y, x]);
    }
    this.plan = best; this.pt = [.5, .4, .3, .16][this.lvl]; this.tries = 0;
  }
  stepAI(dt) {
    if (this.item && this.spin <= 0 && !this.demo) { this.aiT = (this.aiT || 0) + dt; if (this.aiT > 2 + this.id && (this.item !== 'bomb' || this.height() > .55)) { this.aiT = 0; this.useItem(); } }
    if (!this.active) return; if (!this.plan) this.think();
    this.pt -= dt; if (this.pt > 0) return; this.pt = [.3, .2, .12, .05][this.lvl]; const p = this.plan;
    if (this.tries++ > 14 || p.x === undefined) return this.hard();
    if (p.r > 0) { p.r--; const x = this.cur.x; this.rotate(1); void x; return; }
    if (this.cur.x !== p.x) { if (!this.move(Math.sign(p.x - this.cur.x))) this.tries += 5; return; }
    if (this.lvl >= 2) this.hard(); else { this.softStep(); this.tries = 0; this.pt = .05; if (this.hit(this.cur.c, this.cur.x, this.cur.y + 1)) this.hard(); }
  }
  height() { const y = this.g.findIndex(r => r.some(Boolean)); return y < 0 ? 0 : (this.rows - y) / this.vis; }
  // ---------- one 1/60 s step ----------
  step(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt); if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    this.stepSand(); for (const k in this.fx) if (this.fx[k] > 0) this.fx[k] -= dt;
    if (this.dead) return;
    for (const r of this.g) for (const q of r) if (q && q.a > 0) q.a -= dt;
    if (this.pend > 0) { const a = Math.min(this.pend, dt * .5); this.pend -= a; this.charge += a; }
    if (this.spin > 0) { this.spin -= dt; if ((this.spin * 14 | 0) !== ((this.spin + dt) * 14 | 0)) sfx('tick'); if (this.spin <= 0) { sfx('item'); if (!this.demo && !this.ai && game.prank) this.say(T('got'), 13, this.item); } }
    this.fullT = this.charge >= .995 && !this.item ? (this.fullT || 0) + dt : 0;
    if (this.fullT > .8) { this.charge = Math.max(0, this.charge - 1); this.drain = 70; this.item = this.demo ? null : game.prank ? PRANKS[rnd(PRANKS.length)] : 'bomb'; this.spin = this.item === 'bomb' ? .3 : .9; }
    if (this.charge > 1) this.charge = 1;
    this.stepHens(dt);
    if (this.clr) {
      const c = this.clr; c.t += dt; const to = Math.min(this.cols, c.t / .32 * this.cols | 0);
      for (; c.col < to; c.col++) c.rows.forEach((y, i) => this.crumble(i & 1 ? this.cols - 1 - c.col : c.col, y, this.jarP));
      if (c.t > .42) { this.clr = null; this.dropRows(c.rows); if (!this.cur && !this.dead) this.wait = .02; } return;
    }
    if (this.wait > 0) { this.wait -= dt; return; }
    if (!this.cur) { this.spawn(); if (!this.cur) return; }
    const c = this.cur; if (this.ai && this.junk > 5) this.junk = 5; c.blink -= dt; if (c.blink < -2 - (this.t * 7 % 2)) c.blink = .12;
    let soft = false;
    if (this.ai) this.stepAI(dt); else soft = this.control(dt);
    if (!this.cur || this.clr || this.dead) return;
    let g = this.kid ? 1.15 : (this.lvl === 1 ? 1.05 * .91 ** (this.level - 1) : .8 * .84 ** (this.level - 1)); g = Math.max(.05, g);
    if (this.fx.turbo > 0) g = Math.min(g, this.kid ? .4 : .13); if (soft) g = Math.min(g, this.kid ? .07 : .045);
    if (this.hit(this.cur.c, this.cur.x, this.cur.y + 1)) { this.fall = 0; this.lock += dt; if (this.lock > (this.kid ? .7 : .48)) this.place(); } else {
      this.fall += dt; while (this.fall >= g) { this.fall -= g; if (this.hit(this.cur.c, this.cur.x, this.cur.y + 1)) break; this.cur.y++; if (soft) this.score++; }
    }
  }
  control(dt) {
    const E = a => this.devs.some(d => DEV[d] && DEV[d].e[a]), Hd = a => this.devs.some(d => DEV[d] && DEV[d].h[a]);
    if (E('SP')) this.useItem(); if (E('TGT')) { game.nextTarget(this); sfx('nav'); } if (this.kid && this.item && this.spin <= 0 && this.item !== 'bomb') { this.held += dt; if (this.held > 5) this.useItem(); }
    if (!this.active) return false;
    if (E('ROT')) this.rotate(1); if (E('ROT2')) this.rotate(-1);
    const f = this.fx.mirror > 0 ? -1 : 1, d = (Hd('R') ? 1 : 0) - (Hd('L') ? 1 : 0);
    if (E('L')) { this.move(-f); this.das = 0; } if (E('R')) { this.move(f); this.das = 0; }
    if (d) { this.das += dt; const a = this.kid ? .28 : .17, r = this.kid ? .11 : .04; while (this.das > a + r) { this.das -= r; if (!this.move(d * f)) break; } } else this.das = 0;
    if (E('HD')) { if (this.kid) this.rotate(1); else { this.hard(); return false; } }
    if (E('DN')) this.dropHeld = 0; // must press again for each new block
    return Hd('DN') && !this.dropHeld;
  }
  stepHens(dt) {
    for (const h of this.hens) { h.x += dt * 52; if (h.eggs && h.x > (h.t + .5) * BW / (this.kid ? 2.2 : 4.2)) { h.t++; h.eggs--; const x = Math.max(0, Math.min(this.cols - 1, (h.x + 4) / this.cell | 0)); this.eggs.push({ x, y: -.2, v: 4 }); sfx('egg'); } }
    this.hens = this.hens.filter(h => h.x < BW + 18);
    this.eggs = this.eggs.filter(e => {
      e.v += 30 * dt; e.y += e.v * dt; let top = 0; while (top < this.rows && !this.g[top][e.x]) top++; top--;
      if (e.y + HID < top) return true; if (this.clr) { e.y = top - HID; return true; } if (top < 1) return false;
      this.g[top][e.x] = { t: 10, m: 0, f: false, a: .3 }; if (!this.demo) sfx('land'); this.freeCur(); if (!this.clr && !this.dead) this.checkRows(false); return false;
    });
  }
  // ---------- geometry ----------
  get up() { return this.fx.flip > 0 ? -1 : 1; }
  get top() { return this.by + BH - this.vis * this.cell; }
  scr(cx, cy) { const x = this.bx + cx * this.cell, y = this.top + (cy - HID) * this.cell; return [x, this.up < 0 ? this.by * 2 + BH - 1 - y : y]; }
  solidAt(x, y) {
    if (x < this.bx || x >= this.bx + BW || this.up < 0) return false; if (y >= this.by + BH) return true;
    const r = this.g[((y - this.top) / this.cell | 0) + HID]; return !!(r && r[(x - this.bx) / this.cell | 0]) && y > this.top;
  }
  // ---------- drawing ----------
  drawBoard() {
    const sh = this.shake > 0 && !calm && this.t > 0 ? Math.round((Math.random() - .5) * 8 * Math.min(1, this.shake * 2)) : 0, X = this.bx + sh, Y = this.by, c = this.cell;
    box(X - 5, Y - 5, BW + 10, BH + 10, 7, 0, 6); rect(X - 3, Y - 3, BW + 6, BH + 6, 10); rect(X - 1, Y - 1, BW + 2, BH + 2, 0);
    setClip(X, Y, BW, BH); rect(X, Y, BW, BH, 14); const t0 = this.top;
    for (let y = 0; y < this.vis; y++) for (let x = 0; x < this.cols; x++) if ((x + y) & 1) rect(X + x * c, t0 + y * c, c, c, 15);
    const danger = this.height() > .72;
    for (let y = HID; y < this.rows; y++) for (let x = 0; x < this.cols; x++) { const q = this.g[y][x]; if (q) spr(cellSpr(q.t, q.m, c, q.f ? (danger ? 3 : q.a > 0 ? 1 : 2) : 0), c, c, X + x * c, t0 + (y - HID) * c + (q.a > .2 ? 1 : 0)); }
    for (const e of this.eggs) spr(cellSpr(10, 0, c, 0), c, c, X + e.x * c, t0 + e.y * c);
    if (this.cur) {
      const k = this.cur, gy = this.ghost();
      if (gy !== k.y) k.c.forEach(([a, b], i) => { const m = this.mask(k.c, i), x = X + (a + k.x) * c, y = t0 + (b + gy - HID) * c, l = 16 + k.t * 4 + 2; for (let j = 0; j < c; j++) { if (!(m & 1) && (j & 1 || this.kid)) px(x + j, y, l); if (!(m & 4) && (j & 1 || this.kid)) px(x + j, y + c - 1, l); if (!(m & 8) && (j & 1 || this.kid)) px(x, y + j, l); if (!(m & 2) && (j & 1 || this.kid)) px(x + c - 1, y + j, l); } });
      k.c.forEach(([a, b], i) => spr(cellSpr(k.t, this.mask(k.c, i), c, i === k.face ? (k.blink > 0 ? 2 : this.fx.turbo > 0 ? 3 : 1) : 0), c, c, X + (a + k.x) * c, t0 + (b + k.y - HID) * c));
      if (this.fx.glue > 0) for (const [a, b] of k.c) for (let i = 2; i < c; i += 4) rect(X + (a + k.x) * c + i, t0 + (b + k.y - HID) * c + c - 3, 2, 3 + ((this.t * 5 + i + a) % 4 | 0), 6);
      const tx = (k.x + k.n / 2) * c, ty = (k.y - HID + k.n / 2) * c + t0 - Y; this.lamp[0] += (tx - this.lamp[0]) * .25; this.lamp[1] += (ty - this.lamp[1]) * .25;
    }
    if (this.fx.dark > 0) { const R = this.kid ? 44 : 34; for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const d = Math.hypot(x - this.lamp[0], y - this.lamp[1]); if (d > R || (d > R - 6 && (x + y) & 1)) px(X + x, Y + y, 0); } }
    if (this.fx.fart > 0) { const a = Math.min(1, this.fx.fart, 1); for (let i = 0; i < 13; i++) { const x = X + 60 + Math.sin(this.t * .7 + i * 2.1) * 52, y = Y + 128 + Math.cos(this.t * .5 + i * 1.7) * 48, r = (11 + (i * 5 % 9)) * a | 0; disc(x | 0, y | 0, r, 11); disc((x - 2) | 0, (y - 2) | 0, r - 3, 9); } text('PRRR', X + 60 + Math.sin(this.t * 3) * 8, Y + 124, 11, 2, 1); }
    if (this.up < 0) for (let y = 0; y < BH >> 1; y++) { const a = (Y + y) * W + X, b = (Y + BH - 1 - y) * W + X; if (Y + y < 0 || X < 0 || Y + BH > H) continue; const t = fb.slice(a, a + BW); fb.copyWithin(a, b, b + BW); fb.set(t, b); }
    for (const h of this.hens) { const s = 1; icon2('hen', X + h.x - 5, Y + 2 + ((h.x / 5 | 0) & 1), s); }
    if (this.junk) rect(X, Y + BH - this.junk * c, 3, this.junk * c, 8);
    // running prank timers
    let n = 0; for (const k in FXT) if (this.fx[k] > 0) { const x = X + 3 + n++ * 16; box(x - 1, Y + 2, 14, 17, 1, 0); icon(k, x + 1, Y + 4); rect(x, Y + 16, 12 * Math.min(1, this.fx[k] / FXT[k]), 2, 6); }
    noClip();
  }
  drawPanel() {
    const x = this.px, y = this.by, w = 44; box(x, y - 5, w, 40, 14, 0); rect(x + 1, y - 4, w - 2, 1, 10);
    const s = this.next, k = this.kid ? 12 : 9, xs = s.c.map(c => c[0]), ys = s.c.map(c => c[1]), mx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, my = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
    s.c.forEach(([a, b], i) => spr(cellSpr(s.t, this.mask(s.c, i), k, 0), k, k, x + w / 2 + (a - mx) * k, y + 15 + (b - my) * k));
    const st = (l, v, yy) => { text(l, x + w / 2, yy, 6, 1, 1, 0); text(v, x + w / 2, yy + 9, 4, 1, 1, 0); };
    st(T('score'), this.score, y + 41); st(T('lines'), this.lines, y + 62);
    if (this.kid && game.mode !== 'solo') { for (let i = 0; i < 3; i++) { const c = i < this.rescues ? 8 : 1, a = x + 5 + i * 13; disc(a + 3, y + 90, 2, c); disc(a + 7, y + 90, 2, c); for (let j = 0; j < 5; j++) rect(a + 1 + j, y + 91 + j, 9 - j * 2, 1, c); } } else st(T('lvl'), this.level, y + 83);
    // cookie jar
    const jx = x + 4, jy = y + 113; this.jx = jx; this.jy = jy;
    rect(jx - 2, jy, JW + 4, JH + 2, 3); rect(jx - 1, jy + JH, JW + 2, 2, 4); rect(jx - 2, jy, 1, JH + 1, 4); rect(jx + JW + 1, jy, 1, JH + 1, 4); rect(jx, jy, JW, JH, 2);
    spr(this.sand, JW, JH, jx, jy); rect(jx + 2, jy + 4, 2, 22, 4); rect(jx + 2, jy + 29, 2, 4, 4);
    rect(jx - 3, jy - 4, 11, 4, 7); rect(jx + JW - 8, jy - 4, 11, 4, 7); rect(jx - 3, jy - 4, 11, 1, 6); rect(jx + JW - 8, jy - 4, 11, 1, 6);
    // item slot
    const iy = y + 166, ready = this.item && this.spin <= 0, gl = ready && (this.t * 4 & 1); box(x + 4, iy, 36, 36, ready ? 1 : 14, gl ? 6 : 0);
    if (this.item) { const all = game.prank ? PRANKS : ['bomb']; icon2(this.spin > 0 ? all[(this.t * 14 | 0) % all.length] : this.item, x + 6, iy + 2, 3); }
    this.ibtn = { x: x, y: iy - 4, w: 44, h: 44 };
    if (this.wins) { icon('crown', x + 6, y + 207); text(this.wins, x + 22, y + 209, 4, 1, 0, 0); }
  }
  drawBanner() { // a strip near the top, so the falling block stays visible
    const b = this.banner; if (!b || this.mini) return; const x = this.bx + 60, ic = b.ic ? 15 : 0, ls = fit(b.s, 110 - ic), h = ls.length * 11 + 7, y = this.by + 7 - h, k = Math.min(1, (1.5 - b.t) * 8), w = 120 * k | 0;
    if (w < 8) return; box(x - w / 2, y, w, h, 0, b.c); if (k < 1) return; if (b.ic) icon(b.ic, x - 56, y + ((h - 11) >> 1)); ls.forEach((l, i) => text(l, x + ic / 2, y + 7 + i * 11 - (ls.length > 1 ? 1 : 0), b.c === 9 ? 4 : b.c, 1, 1));
  }
}
