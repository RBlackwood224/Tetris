'use strict';
// ---------- Input: keyboard halves, gamepads, touch. Every source is a "device" ----------
// Actions: L R DN (soft drop) HD (hard drop) ROT ROT2 SP (prank/bomb) | menus: UP OK BACK | PAUSE COL
const DEV = {};
const dev = id => DEV[id] || (DEV[id] = { id, h: {}, l: {}, e: {}, was: {} });
dev('kb1'); dev('kb2'); dev('t0'); dev('t1'); dev('t2');
let lastKind = matchMedia('(pointer:coarse)').matches ? 'touch' : 'key';
const KEYS = {
  KeyA: ['kb1', 'L'], KeyD: ['kb1', 'R'], KeyS: ['kb1', 'DN'], KeyW: ['kb1', 'ROT', 'UP'], KeyQ: ['kb1', 'ROT2'], Space: ['kb1', 'HD', 'OK'], KeyE: ['kb1', 'SP'], KeyR: ['kb1', 'TGT'], Slash: ['kb2', 'TGT'],
  ArrowLeft: ['kb2', 'L'], ArrowRight: ['kb2', 'R'], ArrowDown: ['kb2', 'DN'], ArrowUp: ['kb2', 'ROT', 'UP'], ShiftRight: ['kb2', 'HD'], Numpad0: ['kb2', 'HD'], Enter: ['kb2', 'SP', 'OK'], NumpadEnter: ['kb2', 'SP', 'OK'],
  Escape: ['kb1', 'PAUSE', 'BACK'], KeyP: ['kb1', 'PAUSE'], KeyC: ['kb1', 'COL'], KeyM: ['kb1', 'MUS'], KeyF: ['kb1', 'FULL'],
};
addEventListener('keydown', e => {
  if (state === 'join' && (/^\d$/.test(e.key) || e.key === 'Backspace')) { e.preventDefault(); key(e.key === 'Backspace' ? '<' : e.key); return; }
  const k = KEYS[e.code]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); audioInit(); if (e.repeat) return;
  lastKind = 'key'; const d = dev(k[0]); for (const a of k.slice(1)) d.h[a] = d.l[a] = 1;
  if (k[1] === 'FULL') goFull();
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) for (const a of k.slice(1)) dev(k[0]).h[a] = 0; });
addEventListener('blur', () => { for (const i in DEV) DEV[i].h = {}; });
function goFull() { const d = document; try { const r = d.fullscreenElement ? d.exitFullscreen() : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement); if (r && r.catch) r.catch(() => {}); } catch (e) { /* not allowed here */ } }

const PADMAP = [['ROT', 'OK'], ['ROT2', 'BACK'], ['SP'], ['TGT'], ['ROT2'], ['ROT'], ['SP'], ['SP'], ['COL'], ['PAUSE', 'OK'], [], [], ['HD', 'UP'], ['DN'], ['L'], ['R']];
let padLost = null;
function pollPads() {
  let g = []; try { g = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { /* blocked in some frames */ }
  const seen = {};
  for (const p of g) if (p && p.connected) {
    const d = dev('pad' + p.index), h = {}; seen[d.id] = 1; d.on = 1;
    PADMAP.forEach((as, i) => { const b = p.buttons[i]; if (b && (b.pressed || b.value > .5)) for (const a of as) h[a] = 1; });
    const x = p.axes[0] || 0, y = p.axes[1] || 0; if (x < -.55) h.L = 1; if (x > .55) h.R = 1; if (y > .6) h.DN = 1; if (y < -.75) h.UP = 1;
    if (Object.keys(h).length) lastKind = 'pad'; d.h = h;
  }
  for (const i in DEV) if (i.startsWith('pad') && DEV[i].on && !seen[i]) { DEV[i].on = 0; DEV[i].h = {}; padLost = i; }
}
// once per logic step: e = pressed just now
function stepInput() {
  pollPads();
  for (const i in DEV) { const d = DEV[i]; d.e = {}; for (const a of ['L', 'R', 'DN', 'HD', 'ROT', 'ROT2', 'SP', 'TGT', 'UP', 'OK', 'BACK', 'PAUSE', 'COL', 'MUS']) { const n = d.h[a] || d.l[a]; if (n && (!d.was[a] || (d.l[a] && i[0] !== 'p'))) d.e[a] = 1; d.was[a] = !!d.h[a]; } d.l = {}; }
}
const anyE = a => { for (const i in DEV) if (DEV[i].e[a]) return true; return false; };

// ---------- Pointer ----------
let btns = [], menuBtns = []; // rebuilt every frame by the screens
const ptr = new Map();
const toView = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
const inB = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
function press(d, a) { d.h[a] = d.l[a] = 1; }
addEventListener('pointerdown', e => {
  e.preventDefault(); audioInit(); const [x, y] = toView(e); if (e.pointerType !== 'mouse') lastKind = 'touch';
  const m = menuBtns.findIndex(b => inB(b, x, y)); if (m >= 0) { ptr.set(e.pointerId, { m, st: state }); return; } // menus act on release: browsers only allow sound, sharing and fullscreen then
  if (state !== 'play') return;
  const mi = game.players.find(p => p.mini && x >= p.mx - 3 && x < p.mx + p.mini * 10 + 22 && y >= p.my - 3 && y < p.my + p.mini * 18 + 3); if (mi) { if (!mi.dead) { game.players[0].target = mi; sfx('nav'); } return; }
  const b = btns.find(b => inB(b, x, y));
  if (b) { const d = dev('t' + b.pl); press(d, b.act); ptr.set(e.pointerId, { b, d }); if (navigator.vibrate && e.pointerType === 'touch') try { navigator.vibrate(8); } catch (e) { /* */ } return; }
  const pl = game.players.findIndex((p, i) => !p.ai && !p.remote && x >= p.zx && x < p.zx + p.zw);
  if (pl >= 0) ptr.set(e.pointerId, { pl, x, y, x0: x, y0: y, t: performance.now(), moved: 0 });
}, { passive: false });
addEventListener('pointermove', e => {
  const q = ptr.get(e.pointerId); if (!q || q.m >= 0) return; const [x, y] = toView(e);
  if (q.b) { // slide from one arrow to the other
    const b = btns.find(b => inB(b, x, y)); if (b && b !== q.b && b.pl === q.b.pl && 'LRDN'.includes(b.act) && 'LRDN'.includes(q.b.act) && b.act !== q.b.act) { q.d.h[q.b.act] = 0; q.b = b; press(q.d, b.act); } return;
  }
  const p = game && game.players[q.pl]; if (!p || state !== 'play') return; const c = p.cell * .9;
  while (Math.abs(x - q.x) >= c) { const s = Math.sign(x - q.x); q.x += s * c; q.moved = 1; p.drag(s); }
  if (!q.moved || y - q.y > c * 2) { const slow = performance.now() - q.t > 260; while (slow && y - q.y >= c) { q.y += c; q.moved = 1; p.softStep(); } }
});
function up(e) {
  audioInit();
  const q = ptr.get(e.pointerId); if (!q) return; ptr.delete(e.pointerId);
  if (q.m >= 0) { const b = menuBtns[q.m], [x, y] = toView(e); if (e.type === 'pointerup' && b && q.st === state && inB(b, x, y)) b.fn(e.pointerType); return; }
  if (q.b) { q.d.h[q.b.act] = 0; return; }
  if (e.type === 'pointercancel') return;
  const [x, y] = toView(e), dt = performance.now() - q.t, d = dev('t' + q.pl);
  if (dt < 320 && y - q.y0 > 24 && y - q.y0 > Math.abs(x - q.x0) * 1.5) d.l.HD = 1; else if (!q.moved && dt < 350 && Math.hypot(x - q.x0, y - q.y0) < 9) d.l.ROT = 1;
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
