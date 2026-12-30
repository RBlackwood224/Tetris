'use strict';
// ---------- Online: up to 4 devices, 5-digit room code, WebRTC through PeerJS ----------
// Every device runs its OWN board (so controls never lag) and sends a picture of it ~12x a second.
// The host only passes messages on, keeps the list of seats and decides who won.
const Net = {
  role: null, peer: null, conn: null, conns: {}, code: '', status: '', seat: 0, seats: {}, on: false, playing: false,
  prefix: 'blockcrumble-room-',
  make(id) { const o = window.PEER_OPTIONS || {}; return id ? new window.Peer(id, o) : new window.Peer(o); },
  host() {
    this.stop(); if (!window.Peer) return this.fail('neterr');
    this.role = 'host'; this.seat = 0; this.seats = { 0: { lvl: S.lv[0], ready: false, wins: 0 } }; this.code = String(10000 + rnd(90000)); this.status = 'opening'; to('room'); this.listen();
  },
  listen() {
    const p = this.peer = this.make(this.prefix + this.code);
    p.on('open', () => { if (this.peer === p) { this.status = 'waiting'; this.on = true; } });
    p.on('connection', c => { if (this.peer === p) this.guest(c); });
    p.on('disconnected', () => this.wake());
    p.on('error', e => { if (this.peer !== p || this.on) return; if (e.type === 'unavailable-id') { p.destroy(); this.code = String(10000 + rnd(90000)); this.listen(); } else this.fail('neterr'); });
  },
  guest(c) { // host side: somebody knocks
    let seat = 0; const go = () => {
      seat = [1, 2, 3].find(s => !this.seats[s]) || 0;
      if (!seat) { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); return; }
      this.conns[seat] = c; c.seen = Date.now(); this.seats[seat] = { lvl: 2, ready: false, wins: 0 }; c.send({ k: 'hi', seat }); sfx('item'); this.room();
    };
    const bye = () => { if (!seat || this.conns[seat] !== c) return; delete this.conns[seat]; delete this.seats[seat]; this.cast({ k: 'left', f: seat }); this.left(seat); this.room(); };
    c.on('open', go); c.on('close', bye); c.on('error', bye); c.bye = bye;
    c.on('data', m => {
      if (!seat || !m || typeof m !== 'object') return; c.seen = Date.now(); m.f = seat;
      if (m.k === 'bye') return bye();
      if (m.k === 'me') { const s = this.seats[seat]; s.lvl = Math.max(0, Math.min(3, m.lvl | 0)); s.ready = !!m.ready; this.room(); return; }
      if (!['s', 'shot', 'bat', 'junk', 'dead', 'pause', 'play'].includes(m.k)) return;
      this.cast(m, seat); this.got(m);
    });
  },
  join(code) {
    this.stop(); if (!window.Peer) return this.fail('neterr');
    this.role = 'guest'; this.code = code; this.status = 'joining'; to('room');
    const p = this.peer = this.make(); p.on('disconnected', () => this.wake());
    p.on('open', () => {
      if (this.peer !== p || this.conn) return; const c = this.conn = p.connect(this.prefix + code, { reliable: true });
      c.on('data', m => { if (this.conn === c && m && typeof m === 'object') { this.seen = Date.now(); this.got(m); } });
      c.on('close', () => { if (this.conn === c) this.fail('netlost'); }); c.on('error', () => { if (this.conn === c) this.fail('netlost'); });
    });
    p.on('error', e => { if (this.peer === p && !this.on) this.fail(e.type === 'peer-unavailable' ? 'noroom' : 'neterr'); });
    this.timer = setTimeout(() => { if (this.peer === p && !this.on) this.fail('neterr'); }, 20000);
  },
  // phones drop the signalling server when you switch app to send the code
  wake() { const p = this.peer; if (p && !p.destroyed && p.disconnected) setTimeout(() => { try { if (this.peer === p && p.disconnected) p.reconnect(); } catch (e) { /* direct links still live */ } }, 600); },
  stop() { const p = this.peer; clearTimeout(this.timer); this.peer = this.conn = this.role = null; this.conns = {}; this.seats = {}; this.on = this.playing = false; this.code = this.status = ''; if (p) try { p.destroy(); } catch (e) { /* */ } },
  leave() { this.send({ k: 'bye' }); const p = this.peer; this.peer = null; setTimeout(() => { try { p && p.destroy(); } catch (e) { /* */ } }, 300); this.stop(); },
  fail(k) { this.stop(); game = null; P.n = 0; to('online'); msg = k; sfx('hit'); },
  cast(m, but) { for (const s in this.conns) if (+s !== but && this.conns[s].open) try { this.conns[s].send(m); } catch (e) { /* */ } },
  send(m) { if (this.role === 'host') { m.f = 0; this.cast(m); } else if (this.conn && this.conn.open) try { this.conn.send(m); } catch (e) { /* */ } },
  me(ch) { const s = this.seats[this.seat]; if (!s) return; Object.assign(s, ch); S.lv[0] = s.lvl; save(); if (this.role === 'host') this.room(); else this.send({ k: 'me', lvl: s.lvl, ready: s.ready }); },
  room() { // host: share the list, start when everybody is ready
    if (this.role !== 'host') return; this.cast({ k: 'room', seats: this.seats, prank: S.prank });
    const l = Object.values(this.seats); if (!this.playing && l.length > 1 && l.every(s => s.ready)) {
      const list = Object.keys(this.seats).map(s => [+s, this.seats[s].lvl]); for (const s in this.seats) this.seats[s].ready = false;
      this.playing = true; this.cast({ k: 'go', list, prank: S.prank }); this.start(list, S.prank);
    }
  },
  start(list, prank) {
    const mine = list.find(l => l[0] === this.seat); if (!mine) return;
    const mk = (l, r) => ({ dev: r ? null : 'any', remote: r, seat: l[0], lvl: l[1] });
    game = new Game('online', [mk(mine, false), ...list.filter(l => l !== mine).map(l => mk(l, true))], prank); to('play');
  },
  end(w) { if (state === 'pause') to('play'); if (this.role === 'host') { this.playing = false; if (this.seats[w]) this.seats[w].wins++; for (const s in this.seats) this.seats[s].ready = false; this.cast({ k: 'end', w }); this.room(); } if (game) { const p = game.players.find(p => p.seat === w); game.finish(p || null); } },
  left(seat) { if (state === 'pause' && game && game.mode === 'online') to('play'); const p = game && game.mode === 'online' && game.players.find(p => p.seat === seat); if (p && !p.dead) { p.dead = true; p.cur = null; if (this.role === 'host') game.check(); } sfx('hit'); },
  got(m) {
    const on = game && game.mode === 'online', at = s => on && game.players.find(p => p.seat === s), me = on && game.players[0], p = at(m.f), ok = PRANKS.includes(m.p), live = on && !game.over;
    switch (m.k) {
      case 'full': this.fail('roomfull'); break;
      case 'bye': this.fail('netlost'); break;
      case 'hi': clearTimeout(this.timer); this.seat = m.seat | 0; this.on = true; this.status = ''; this.seats = { [this.seat]: { lvl: S.lv[0], ready: false, wins: 0 } }; sfx('item'); this.me({}); break;
      case 'room': {
        const o = {}, my = this.seats[this.seat]; for (const s of [0, 1, 2, 3]) { const q = m.seats && m.seats[s]; if (q) o[s] = { lvl: Math.max(0, Math.min(3, q.lvl | 0)), ready: !!q.ready, wins: Math.max(0, q.wins | 0) }; }
        if (my && o[this.seat]) o[this.seat].lvl = my.lvl; this.seats = o; this.prank = !!m.prank; break; // my own level: I know best
      }
      case 'go': if (Array.isArray(m.list)) this.start(m.list.slice(0, 4).map(l => [l[0] & 3, l[1] & 3]), m.prank); break;
      case 'left': this.left(m.f); break;
      case 'end': if (on) this.end(m.w | 0); break;
      case 's': if (p && p.remote) p.apply(m); break;
      case 'shot': case 'bat': { const t = at(m.to); if (!live || !ok || !p || !t || p === t) break; if (m.k === 'bat') { const i = game.shots.findIndex(s => s.to === p); if (i >= 0) game.shots.splice(i, 1); p.say(T('reflect'), 9); sfx('bounce'); } else sfx('fire'); game.shots.push(game.shot(p, t, m.p)); break; }
      case 'junk': if (live && me.seat === m.to) { me.junk = Math.min(12, me.junk + Math.max(0, Math.min(6, m.n | 0))); me.shake = .1; } break;
      case 'dead': if (live && p && p.remote && !p.dead) { p.boom(); game.check(); } break;
      case 'pause': if (live && state === 'play') { to('pause'); } break;
      case 'play': if (on && state === 'pause') to('play'); break;
    }
  },
  tick() {
    if (!this.on) return; const now = Date.now(); if (now - (this.pinged || 0) > 2000) { this.pinged = now; if (this.role === 'host') this.cast({ k: 'ping' }); else this.send({ k: 'ping' }); }
    if (this.role === 'host') { for (const s in this.conns) if (now - this.conns[s].seen > 25000) this.conns[s].bye(); } else if (now - this.seen > 25000) this.fail('netlost');
  },
  share() {
    const u = location.origin + location.pathname + '?room=' + this.code; if (navigator.share) { navigator.share({ title: 'Block Crumble', url: u }).catch(() => {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(() => { this.copied = time; }).catch(() => {});
  },
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Net.seen = Date.now(); for (const s in Net.conns) Net.conns[s].seen = Date.now(); Net.wake(); } });
addEventListener('pagehide', () => Net.send({ k: 'bye' }));
let msg = null, typed = '';

// ---------- a picture of the board, packed as one short string ----------
Player.prototype.pack = function () {
  const c = this.cur, n = this.next; let g = '';
  for (const r of this.g) for (const q of r) g += String.fromCharCode(q ? 41 + (q.t * 32 + q.m * 2 + (q.f ? 1 : 0)) : 40);
  const fx = {}; for (const k in this.fx) if (this.fx[k] > 0) fx[k] = +this.fx[k].toFixed(1);
  return { k: 's', g, c: c ? [c.n, c.t, c.x, c.y, c.face, c.c] : 0, n: [n.n, n.t, n.c], s: this.score, l: this.lines, v: this.level, i: this.spin > 0 ? '?' : this.item || '', j: this.junk, h: this.rescues, x: this.clr ? 1 : 0, jp: this.jarP || 0, fx, b: this.blasts | 0 };
};
Player.prototype.apply = function (m) {
  const I = (v, a, b) => Math.max(a, Math.min(b, v | 0)), cells = a => Array.isArray(a) ? a.slice(0, 9).map(q => [I(q && q[0], 0, 4), I(q && q[1], 0, 4)]) : [[0, 0]];
  if (this.dead || typeof m.g !== 'string' || m.g.length !== this.rows * this.cols) return;
  const crumble = m.x || (m.b | 0) !== (this.blasts | 0), jp = m.x ? Math.max(0, Math.min(1, +m.jp || 0)) : 0; this.blasts = m.b | 0;
  for (let y = 0, i = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++, i++) {
    const v = m.g.charCodeAt(i) - 41, o = this.g[y][x];
    if (v < 0 || v > 351) { if (o && crumble) this.crumble(x, y, jp, .8); this.g[y][x] = null; continue; }
    const t = v >> 5, k = (v >> 1) & 15; if (!o || o.t !== t || o.m !== k) this.g[y][x] = { t, m: k, f: !!(v & 1), a: o ? 0 : .3 };
  }
  const c = m.c; this.cur = Array.isArray(c) ? { n: I(c[0], 1, 4), t: I(c[1], 0, 10), x: I(c[2], -4, 12), y: I(c[3], -3, 30), face: I(c[4], 0, 9), c: cells(c[5]), blink: 0 } : null;
  if (Array.isArray(m.n)) this.next = { n: I(m.n[0], 1, 4), t: I(m.n[1], 0, 10), c: cells(m.n[2]) };
  this.score = I(m.s, 0, 1e9); this.lines = I(m.l, 0, 1e6); this.level = I(m.v, 1, 999); this.junk = I(m.j, 0, 12); this.rescues = I(m.h, 0, 3);
  const it = m.i === '?' || PRANKS.includes(m.i) || m.i === 'bomb' ? m.i : ''; if (it && !this.item) this.drain = 70; this.spin = it === '?' ? 1 : 0; this.item = it === '?' ? 'bomb' : it || null;
  for (const k in FXT) this.fx[k] = m.fx && +m.fx[k] > 0 ? Math.min(10, +m.fx[k]) : 0;
};
Player.prototype.stepRemote = function (dt) {
  this.t += dt; this.shake = Math.max(0, this.shake - dt); if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
  if (!this.mini) this.stepSand(); for (const r of this.g) for (const q of r) if (q && q.a > 0) q.a -= dt;
  for (const h of this.hens) h.x += dt * 52; this.hens = this.hens.filter(h => h.x < BW + 18);
};
const SEATC = [12, 13, 9, 6];
// small view of a friend's board
Player.prototype.drawMini = function () {
  const z = this.mini, c = this.kid ? z * 5 / 3 : z, x = this.mx, y = this.my, w = z * 10, h = z * 18, hh = this.vis * c, f = this.up < 0, col = SEATC[this.seat];
  box(x - 2, y - 2, w + 4, h + 4, 14, 0, col); setClip(x, y, w, h);
  const cell = (a, b, t) => { if (b < 0) return; const Y = y + h - hh + (f ? this.vis - 1 - b : b) * c; rect(x + a * c, Y, c, c, 17 + t * 4); rect(x + a * c, Y, c - 1, c - 1, 18 + t * 4); };
  for (let r = HID; r < this.rows; r++) this.g[r].forEach((q, a) => { if (q) cell(a, r - HID, q.t); });
  if (this.cur) for (const [a, b] of this.cur.c) cell(a + this.cur.x, b + this.cur.y - HID, this.cur.t);
  if (this.dead) { rect(x, y, w, h, 14); text('X', x + w / 2, y + h / 2 - 7, 8, 2, 1); }
  noClip(); const X = x + w + 5; text(this.seat + 1, X + 3, y + 1, col, 2, 0, 0); if (this.wins) { icon('crown', X, y + 17); text(this.wins, X + 13, y + 20, 4, 1, 0, 0); }
  if (this.item && this.spin <= 0 && !this.dead) { box(X - 1, y + 33, 15, 15, 14, (this.t * 4 & 1) ? 6 : 0); icon(this.item, X + 1, y + 35); }
  let n = 0; for (const k in FXT) if (this.fx[k] > 0 && n < 2) icon(k, x + 2 + 13 * n++, y + 2);
};

// ---------- online screens ----------
function drawOnline() {
  drawParts(); const m = W >> 1, y = Math.max(20, (H >> 1) - 86); box(m - 92, y, 184, 172, 14, 0, 7); text(T('online'), m, y + 12, 6, 2, 1);
  btn(m - 80, y + 38, 160, 26, T('mkroom'), () => { msg = null; Net.host(); }, { big: 1 }); btn(m - 80, y + 70, 160, 26, T('joinroom'), () => { msg = null; typed = ''; to('join'); }, { big: 1 });
  btn(m - 80, y + 102, 160, 18, T('back'), () => { msg = null; to('menu'); }); if (msg) fit(T(msg), 168).forEach((l, i) => text(l, m, y + 132 + i * 12, 8, 1, 1));
}
function key(d) { if (d === '<') typed = typed.slice(0, -1); else if (typed.length < 5) typed += d; if (typed.length === 5) { const c = typed; typed = ''; Net.join(c); } }
function drawJoin() {
  const m = W >> 1, y = Math.max(4, (H >> 1) - 118); box(m - 92, y, 184, 236, 14, 0, 7); text(T('entercode'), m, y + 11, 6, 1, 1);
  for (let i = 0; i < 5; i++) { box(m - 72 + i * 29, y + 25, 27, 29, 0, i === typed.length ? 6 : 10); text(typed[i] || '', m - 58 + i * 29, y + 32, 4, 2, 1); }
  '123456789<0'.split('').forEach((d, i) => btn(m - 72 + (i % 3) * 49, y + 61 + (i / 3 | 0) * 35, 46, 32, d === '<' ? 'DEL' : d, () => key(d)));
  btn(m - 72, y + 206, 144, 20, T('back'), () => to('online'));
}
function drawRoom() {
  drawParts(); const m = W >> 1, y = Math.max(2, (H >> 1) - 126), my = Net.seats[Net.seat]; box(m - 94, y, 188, 250, 14, 0, 7);
  text(T('code'), m, y + 9, 6, 1, 1); text(Net.code, m, y + 21, 4, 3, 1);
  if (Net.role === 'host') btn(m - 86, y + 48, 86, 18, time - (Net.copied || -9) < 2 ? T('copied') : T('share'), () => Net.share());
  if (Net.on) { const pr = Net.role === 'host' ? S.prank : Net.prank, l = T('prank') + ': ' + (pr ? T('on') : T('off')); if (Net.role === 'host') btn(m + 2, y + 48, 84, 18, l, () => { S.prank = S.prank ? 0 : 1; save(); Net.room(); }); else text(l, m, y + 54, pr ? 9 : 5, 1, 1); }
  if (!my || !Net.on) text(T('wait'), m, y + 90, 5, 1, 1);
  else {
    [0, 1, 2, 3].forEach((s, i) => { const q = Net.seats[s], Y = y + 72 + i * 21; box(m - 86, Y, 172, 19, s === Net.seat ? 1 : 0, s === Net.seat ? 6 : 1); text(s + 1, m - 79, Y + 6, SEATC[s]); if (!q) { text('...', m - 64, Y + 6, 5); return; } text((s === Net.seat ? T('you') + ' - ' : '') + T('lv')[q.lvl], m - 66, Y + 6, 4); if (q.wins) { icon('crown', m + 36, Y + 3); text(q.wins, m + 49, Y + 6, 4); } if (q.ready) text('OK', m + 68, Y + 6, 9); });
    btn(m - 86, y + 160, 28, 24, '-', () => Net.me({ lvl: (my.lvl + 3) % 4, ready: false })); btn(m + 58, y + 160, 28, 24, '+', () => Net.me({ lvl: (my.lvl + 1) % 4, ready: false })); text(T('level'), m, y + 163, 6, 1, 1); text(T('lv')[my.lvl], m, y + 175, 4, 1, 1);
    btn(m - 86, y + 189, 172, 25, my.ready ? T('ready') : T('ok'), () => Net.me({ ready: !my.ready }), { big: 1 });
  }
  btn(m - 86, y + 219, 172, 18, T('back'), () => { Net.leave(); to('online'); }); if (my && my.ready) textO(T('wait'), m, y + 241, 6, 1, 1);
}
