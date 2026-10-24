// Görsel geri bildirim: yüzen sayılar, satışta para parıltısı, çevrimdışı dönüş özeti. Oyun mantığına dokunmaz.
const FX = { maxFloaters: 20, life: 1.0, rise: 18 };
const floaters = []; // { x, y, text, color, age }
let moneyGlow = 0; // saniye
let awayReport = null; // { seconds, gained, moneyDelta, capped }
const AWAY_BOX = { x: 72, y: 70, w: 240, h: 132 };
const AWAY_CLOSE = { x: AWAY_BOX.x + AWAY_BOX.w - 18, y: AWAY_BOX.y + 4, w: 14, h: 14 };

function addFloater(x, y, text, color) {
  if (floaters.length >= FX.maxFloaters) floaters.shift();
  floaters.push({ x, y, text, color, age: 0 });
}

function showAwayReport(away) { awayReport = away; }

function stepFx(dt) {
  for (const e of fxEvents.splice(0)) {
    if (e.kind === "harvest") {
      const r = plotRect(state, e.i);
      addFloater(r.x + r.w / 2, r.y + 8, "+1", CROPS[e.id].color);
    } else if (e.kind === "sell") {
      addFloater(DEPO.x + DEPO.w / 2, DEPO.y, "+" + formatNumber(e.amount), "#ffd54f");
      moneyGlow = 0.6;
    }
  }
  for (const f of floaters) f.age += dt;
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].age >= FX.life) floaters.splice(i, 1);
  moneyGlow = Math.max(0, moneyGlow - dt);
}

function drawFx() {
  if (moneyGlow > 0) {
    ctx.fillStyle = `rgba(255, 213, 79, ${(moneyGlow / 0.6) * 0.45})`;
    ctx.fillRect(4, 2, 88, 18);
  }
  ctx.font = "9px monospace";
  ctx.textAlign = "center";
  for (const f of floaters) {
    const k = f.age / FX.life;
    ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = "#000"; ctx.fillText(f.text, f.x + 1, f.y - k * FX.rise + 1);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - k * FX.rise);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
  drawGolden();
  drawGoal();
  if (awayReport) drawAwayReport();
}

// İlk dakika rehberi: üst çubukta tek satır (nextGoal null ise görünmez)
function drawGoal() {
  const g = nextGoal(state);
  if (!g || overlay.open) return;
  ctx.font = "9px monospace";
  const w = Math.min(158, Math.ceil(ctx.measureText("> " + g).width) + 8);
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(98, 4, w, 14);
  ctx.fillStyle = "#ffd54f"; ctx.fillText("> " + g, 102, 14);
}

function drawAwayReport() {
  const b = AWAY_BOX, a = awayReport;
  ctx.fillStyle = "rgba(20,12,6,0.93)"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.fillStyle = "#a33"; ctx.fillRect(AWAY_CLOSE.x, AWAY_CLOSE.y, AWAY_CLOSE.w, AWAY_CLOSE.h);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("X", AWAY_CLOSE.x + 4, AWAY_CLOSE.y + 11);
  ctx.fillText("Hoş geldin!", b.x + 8, b.y + 14);
  ctx.font = "9px monospace"; ctx.fillStyle = "#e6d9bd";
  ctx.fillText(`Yokluk: ${formatDuration(a.seconds)}`, b.x + 8, b.y + 30);
  ctx.fillStyle = "#ffd54f";
  ctx.fillText(`Para değişimi: ${a.moneyDelta >= 0 ? "+" : ""}${formatNumber(a.moneyDelta)}`, b.x + 8, b.y + 43);
  ctx.fillStyle = "#e6d9bd";
  const ids = Object.keys(a.gained).slice(0, 5);
  if (!ids.length) ctx.fillText("Toplanan ürün yok", b.x + 8, b.y + 58);
  ids.forEach((id, i) => ctx.fillText(`${itemInfo(id).name} +${formatNumber(a.gained[id])}`, b.x + 8, b.y + 58 + i * 11));
  if (a.capped) { ctx.fillStyle = "#ff8a65"; ctx.fillText(`Üst sınıra ulaştı (en çok ${CONFIG.maxOfflineSeconds / 3600} sa)`, b.x + 8, b.y + b.h - 8); }
}

// Özet kutusu yalnızca kendi X düğmesine tıklanınca kapanır; kutu açıkken oyun girdisi engellenmez. true: tıklama tüketildi
function fxClick(x, y) {
  if (awayReport && hit(AWAY_CLOSE, x, y)) { awayReport = null; return true; }
  return false;
}

// Altın Başak: tarlada parlayan başak, üst çubukta kalan x2 süresi
function drawGolden() {
  const g = state.golden;
  if (g && state.plots[g.i]) {
    const r = plotRect(state, g.i), pulse = 0.5 + 0.5 * Math.sin(Date.now() / 120);
    ctx.fillStyle = `rgba(255, 224, 80, ${0.25 + 0.3 * pulse})`; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(r.x + r.w / 2 - 3, r.y + r.h / 2 - 9, 7, 18);
    ctx.fillStyle = "#ffd54f"; ctx.fillRect(r.x + r.w / 2 - 2, r.y + r.h / 2 - 8, 5, 16);
    ctx.fillStyle = "#fff59d"; ctx.fillRect(r.x + r.w / 2 - 1, r.y + r.h / 2 - 7, 2, 6);
  }
  if (state.boostLeft > 0) {
    ctx.font = "9px monospace"; ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(98, 20, 100, 13);
    ctx.fillStyle = "#ffd54f"; ctx.fillText(`Büyüme x${GOLDEN.boostMult}  ${Math.ceil(state.boostLeft)} sn`, 102, 30);
  }
}
