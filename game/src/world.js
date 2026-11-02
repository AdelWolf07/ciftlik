// Dünya yerleşimi ve karakter hareketi (çizimden bağımsız). Koordinatlar mantıksal piksel, tuval 384x272.
const WORLD = { w: 384, h: 272 };
const PLAY = { x: 0, y: 40, w: 252, h: 186 }; // karakterin gezebildiği alan
// Yerleşim (yerlesim-plani.md): üstte ev, sera, depo, kümes, ahır sırası; altında taş patika; sonra iki çitli parsel
const PLOT = { size: 32, gap: 4, x: 8, y: 118, bx: 128 }; // parsel A (ilk 9 tarla) x=8; parsel B (genişleme) x=128; 3 sütun, 36 px adım
let PANEL_X = 262; // dikey (mobil) düzende dışarı alınır, bkz. applyLayout
const HOUSE = { x: 4, y: 46, w: 48, h: 48 }; // çiftlik evi (dekor)
const SERA = { x: 54, y: 46, w: 48, h: 48 }; // sera (alınınca görünür)
const DEPO = { x: 104, y: 46, w: 48, h: 48 }; // depo binası (3x ölçekli 16x16 görsel)
const COOP_BOX = { x: 152, y: 46, w: 48, h: 48 }; // kümes
const BARN_BOX = { x: 200, y: 46, w: 48, h: 48 }; // ahır (alınmadan soluk)
const PIER = { x: 172, y: 20, w: 48, h: 20 }; // balıkçı iskelesi: üstteki denizin kumsalına uzanır; balık burada tutulur (gölet kaldırıldı)
const PATH_Y = 106; // yatay taş patika y aralığı 106-118; dikey patika x 116-128
const PLAYER_SIZE = 16; // T45: karakter bir karo (16 px) boyunda; eski 32 px parseli örtüyordu
const REACH = 14; // karakter, hedefin kenarına bu kadar yakınsa etkileşebilir

const hit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Parsel A: ilk 9 tarla (3x3); parsel B: 10-16. tarlalar (3 sütun, son sırada yalnız ilki; son sıra boş). Hepsi 32 px
function plotRect(state, i) {
  const j = i < 9 ? i : i - 9, c = j % 3, r = Math.floor(j / 3), step = PLOT.size + PLOT.gap;
  return { x: (i < 9 ? PLOT.x : PLOT.bx) + c * step, y: PLOT.y + r * step, w: PLOT.size, h: PLOT.size };
}

function distToRect(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

// Etkileşim hedefleri: { kind, i, rect }
function worldTargets(state) {
  const list = state.plots.map((_, i) => ({ kind: "plot", i, rect: plotRect(state, i) }));
  list.push({ kind: "depo", i: 0, rect: DEPO });
  list.push({ kind: "pier", i: 0, rect: PIER });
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
