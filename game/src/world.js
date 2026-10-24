// Dünya yerleşimi ve karakter hareketi (çizimden bağımsız). Koordinatlar mantıksal piksel, tuval 384x272.
const WORLD = { w: 384, h: 272 };
const PLAY = { x: 0, y: 40, w: 252, h: 186 }; // karakterin gezebildiği alan
const PLOT = { gap: 4, x: 12, y: 46 };
let PANEL_X = 262; // dikey (mobil) düzende dışarı alınır, bkz. applyLayout
const DEPO = { x: 192, y: 50, w: 48, h: 48 }; // depo binası (3x ölçekli 16x16 görsel)
const COOP_BOX = { x: 192, y: 134, w: 48, h: 48 }; // kümes
// Ahır: depo ile kümes arasındaki dar şerit; geçici düğme biçiminde (tasarımcı gerçek bir ahır yerleşimi yapabilir)
const BARN_BOX = { x: 192, y: 109, w: 48, h: 14 };
const POND = { x: 176, y: 188, w: 72, h: 36 }; // gölet
const PLAYER_SIZE = 32;
const REACH = 14; // karakter, hedefin kenarına bu kadar yakınsa etkileşebilir

const hit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// 9 tarlaya kadar 3 sütun (48 px = 3x), fazlası 4 sütun (32 px = 2x)
function plotRect(state, i) {
  const cols = state.plots.length <= 9 ? 3 : 4, size = cols === 3 ? 48 : 32;
  const c = i % cols, r = Math.floor(i / cols);
  return { x: PLOT.x + c * (size + PLOT.gap), y: PLOT.y + r * (size + PLOT.gap), w: size, h: size };
}

function distToRect(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

// Etkileşim hedefleri: { kind, i, rect }
function worldTargets(state) {
  const list = state.plots.map((_, i) => ({ kind: "plot", i, rect: plotRect(state, i) }));
  list.push({ kind: "depo", i: 0, rect: DEPO });
  list.push({ kind: "pond", i: 0, rect: POND });
  list.push({ kind: "coop", i: 0, rect: COOP_BOX });
  list.push({ kind: "barn", i: 0, rect: BARN_BOX });
  return list;
}

function inReach(state, t) {
  return distToRect(state.player.x, state.player.y, t.rect) <= REACH;
}

// Karaktere en yakın erişilebilir hedef (yoksa null)
function nearestTarget(state) {
  let best = null, bd = Infinity;
  for (const t of worldTargets(state)) {
    const d = distToRect(state.player.x, state.player.y, t.rect);
    if (d <= REACH && d < bd) { bd = d; best = t; }
  }
  return best;
}

function targetAt(state, x, y) {
  return worldTargets(state).find((t) => hit(t.rect, x, y)) || null;
}

function playerSpeed(state) {
  return CONFIG.playerSpeed * (1 + skillSum(state, "speed"));
}

// dx,dy yönünde (birim vektör olmak zorunda değil) dt saniye yürüt; oyun alanı içinde kalır
function movePlayer(state, dx, dy, dt) {
  const len = Math.hypot(dx, dy);
  if (!len) return false;
  const p = state.player, step = playerSpeed(state) * dt;
  p.x = clamp(p.x + (dx / len) * step, PLAY.x + PLAYER_SIZE / 2, PLAY.x + PLAY.w - PLAYER_SIZE / 2);
  p.y = clamp(p.y + (dy / len) * step, PLAY.y + PLAYER_SIZE / 2, PLAY.y + PLAY.h - PLAYER_SIZE / 2);
  if (dx) p.facing = dx < 0 ? -1 : 1;
  return true;
}

// Tıkla-git hedefine doğru yürüt; vardıysa true
function walkToward(state, tx, ty, dt) {
  const p = state.player, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), step = playerSpeed(state) * dt;
  if (d <= Math.max(step, 1)) { p.x = tx; p.y = ty; return true; }
  movePlayer(state, dx, dy, dt);
  return false;
}
