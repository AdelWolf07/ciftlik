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
      addFloater(r.x + r.w / 2, r.y + 8, "+1", cropInfo(e.id).color);
      sfx("harvest");
    } else if (e.kind === "sell") {
      addFloater(DEPO.x + DEPO.w / 2, DEPO.y, "+" + formatNumber(e.amount), "#ffd54f");
      moneyGlow = 0.6;
      sfx("sell");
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
  drawSoundIcon();
  drawWeatherBadge();
  drawAchievements();
  drawOrders();
  drawPerks();
  if (awayReport) drawAwayReport();
}

// İlk dakika rehberi: üst çubukta tek satır (nextGoal null ise görünmez)
function drawGoal() {
  const g = nextGoal(state);
  if (!g || overlay.open) return;
  ctx.font = "9px monospace";
  const w = Math.min(HUD.goal.w, Math.ceil(ctx.measureText("> " + g).width) + 8);
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(HUD.goal.x, HUD.goal.y, w, 14);
  ctx.fillStyle = "#ffd54f"; ctx.fillText("> " + g, HUD.goal.x + 4, HUD.goal.y + 10);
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
  if (a.capped) { ctx.fillStyle = "#ff8a65"; ctx.fillText(`Üst sınıra ulaştı (en çok ${offlineCap(state) / 3600} sa)`, b.x + 8, b.y + b.h - 8); }
}

// Özet kutusu yalnızca kendi X düğmesine tıklanınca kapanır; kutu açıkken oyun girdisi engellenmez. true: tıklama tüketildi
function fxClick(x, y) {
  if (!overlay.open && hit(soundBtn(), x, y)) { toggleSound(); return true; }
  if (awayReport && hit(AWAY_CLOSE, x, y)) { awayReport = null; return true; }
  if (achOpen) { if (hit(ACH_CLOSE, x, y)) achOpen = false; return true; }
  if (perkOpen) {
    if (hit(PERK_CLOSE, x, y)) perkOpen = false;
    PERK_ORDER.forEach((id, i) => { if (hit(perkBtn(i), x, y) && buyPerk(state, id)) { sfx("achievement", performance.now()); notify(`${PERKS[id].name} alındı`, 1500); } });
    return true;
  }
  if (ordOpen) {
    if (hit(ORD_CLOSE, x, y)) ordOpen = false;
    for (let i = 0; i < ORDERS.slots; i++) if (hit(ordBtn(i), x, y) && deliverOrder(state, i)) { sfx("sell", performance.now()); notify("Sipariş teslim edildi", 1500); }
    return true;
  }
  return false;
}

// Altın Başak: tarlada parlayan başak, üst çubukta kalan x2 süresi
function drawGolden() {
  const g = state.golden;
  if (g && state.plots[g.i] && !overlay.open) {
    const r = plotRect(state, g.i), t = Date.now() / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 8), u = r.w >= 48 ? 3 : 2;
    const cx = Math.round(r.x + r.w / 2), cy = Math.round(r.y + r.h / 2);
    ctx.fillStyle = `rgba(255, 224, 80, ${0.22 + 0.25 * pulse})`; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = pulse > 0.5 ? "#fff59d" : "#ffc107"; ctx.lineWidth = 2; ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    // başak: gövde ve üç çift tane (koyu kenarlı, altın dolgu)
    const grains = [[-2, -5], [1, -5], [-2, -2], [1, -2], [-2, 1], [1, 1]];
    ctx.fillStyle = "#2b1d14"; ctx.fillRect(cx - u, cy - 7 * u, 2 * u, 14 * u); grains.forEach(([gx, gy]) => ctx.fillRect(cx + (gx - 1) * u, cy + (gy - 1) * u, 3 * u, 3 * u)); ctx.fillRect(cx - 2 * u, cy - 8 * u, 4 * u, 3 * u);
    ctx.fillStyle = "#b8941c"; ctx.fillRect(cx - u + 1, cy - 6 * u, 2 * u - 2, 12 * u);
    ctx.fillStyle = "#ffc107"; grains.forEach(([gx, gy]) => ctx.fillRect(cx + gx * u, cy + gy * u, 2 * u, 2 * u)); ctx.fillRect(cx - u, cy - 7 * u, 2 * u, 2 * u);
    ctx.fillStyle = "#fff59d"; grains.forEach(([gx, gy]) => ctx.fillRect(cx + gx * u, cy + gy * u, 1, 1 + (u > 2 ? 1 : 0)));
    // parıldayan yıldızlar
    const sp = [[-r.w / 2 + 6, -r.h / 2 + 6], [r.w / 2 - 8, r.h / 2 - 14], [r.w / 2 - 10, -r.h / 2 + 8]];
    sp.forEach(([sx, sy], n) => {
      const s = Math.floor(t * 3 + n) % 2 ? 2 : 1, px = cx + Math.round(sx), py = cy + Math.round(sy);
      ctx.fillStyle = "#fff"; ctx.fillRect(px - s, py, 2 * s + 1, 1); ctx.fillRect(px, py - s, 1, 2 * s + 1);
    });
    // kalan süre çubuğu
    ctx.fillStyle = "#000"; ctx.fillRect(r.x + 3, r.y + r.h - 6, r.w - 6, 3);
    ctx.fillStyle = "#ffd54f"; ctx.fillRect(r.x + 3, r.y + r.h - 6, (r.w - 6) * Math.max(0, g.left / GOLDEN.lifetime), 3);
  }
  if (state.boostLeft > 0) {
    ctx.font = "9px monospace"; ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(HUD.boost.x, HUD.boost.y, HUD.boost.w, 13);
    ctx.fillStyle = "#ffd54f"; ctx.fillText(`Büyüme x${GOLDEN.boostMult}  ${Math.ceil(state.boostLeft)} sn`, HUD.boost.x + 4, HUD.boost.y + 10, HUD.boost.w - 6);
  }
}

// Başarımlar penceresi (B tuşu): kapatmak için tekrar B ya da X
const ACH_BOX = { x: 48, y: 28, w: 288, h: 216 };
const ACH_CLOSE = { x: ACH_BOX.x + ACH_BOX.w - 18, y: ACH_BOX.y + 4, w: 14, h: 14 };
let achOpen = false;
function toggleAchievements() { achOpen = !achOpen; }

function drawAchievements() {
  if (!achOpen) return;
  const b = ACH_BOX, done = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height); // arka plan kararır
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  drawIconSized("trophy", b.x + 6, b.y + 3, 16);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Başarımlar", b.x + 26, b.y + 13);
  // ilerleme çubuğu
  ctx.fillStyle = "#1f160d"; ctx.fillRect(b.x + 100, b.y + 6, 130, 8);
  ctx.fillStyle = "#ffc107"; ctx.fillRect(b.x + 101, b.y + 7, 128 * done / ACHIEVEMENTS.length, 6);
  ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`${done}/${ACHIEVEMENTS.length}`, b.x + 236, b.y + 13);
  ctx.fillStyle = "#a33"; ctx.fillRect(ACH_CLOSE.x, ACH_CLOSE.y, ACH_CLOSE.w, ACH_CLOSE.h);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("X", ACH_CLOSE.x + 4, ACH_CLOSE.y + 11);
  ctx.font = "9px monospace";
  ACHIEVEMENTS.forEach((a, i) => {
    const y = b.y + 24 + i * 13.5, got = state.achievements[a.id];
    ctx.fillStyle = got ? "#5a4630" : i % 2 ? "#33261a" : "#2d2116"; ctx.fillRect(b.x + 6, y - 1, b.w - 12, 13);
    ctx.globalAlpha = got ? 1 : 0.25; drawIconSized("trophy", b.x + 8, y - 1, 12); ctx.globalAlpha = 1;
    ctx.fillStyle = got ? "#fff" : "#8a7d68";
    ctx.fillText(a.name, b.x + 24, y + 9);
    ctx.textAlign = "right"; ctx.fillStyle = got ? "#ffd54f" : "#8a7d68";
    ctx.fillText(`+${a.reward}`, b.x + b.w - 20, y + 9); ctx.textAlign = "left";
    drawIconSized("star", b.x + b.w - 18, y, 10);
  });
}

// Ses simgesi (N tuşu): hoparlör + dalga ya da çarpı; yerleşime göre HUD'un boş köşesinde
const soundBtn = () => (LAYOUT.mode === "tall" ? { x: 254, y: 33, w: 14, h: 12 } : { x: 240, y: 20, w: 14, h: 12 });
function drawSoundIcon() {
  if (overlay.open) return;
  const b = soundBtn(), on = state.settings.sound;
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
  drawIconSized(on ? "sound_on" : "sound_off", b.x - 1, b.y - 2, 16);
}

// Hava olayı rozeti: ad + kalan süre (yağmur mavi, kuraklık sarı, don açık mavi). Görsel katmanlar T14'te.
const WEATHER_COLORS = { rain: "#64b5f6", drought: "#d8b24a", frost: "#b3e5fc" };
function drawWeatherBadge() {
  const w = state.weather;
  if (!w || overlay.open) return;
  const x = LAYOUT.mode === "tall" ? 150 : 124, y = 34, wd = 66;
  ctx.font = "9px monospace"; ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(x, y, wd, 13);
  ctx.fillStyle = WEATHER_COLORS[w.type]; ctx.fillRect(x + 2, y + 2, 4, 9);
  ctx.fillStyle = "#fff"; ctx.fillText(`${WEATHER.types[w.type].name} ${Math.ceil(w.left)}s`, x + 9, y + 10);
}

// Sipariş penceresi (O tuşu) — geçici basit liste; tasarımcı sipariş tahtasını (T25) bunun yerine koyar
const ORD_BOX = { x: 48, y: 28, w: 288, h: 150 };
const ORD_CLOSE = { x: ORD_BOX.x + ORD_BOX.w - 18, y: ORD_BOX.y + 4, w: 14, h: 14 };
let ordOpen = false;
function toggleOrders() { ordOpen = !ordOpen; }
const ordRowY = (i) => ORD_BOX.y + 24 + i * 40;
const ordBtn = (i) => ({ x: ORD_BOX.x + ORD_BOX.w - 62, y: ordRowY(i) + 12, w: 52, h: 14 });

function drawOrders() {
  if (!ordOpen) return;
  const b = ORD_BOX;
  Object.assign(b, { x: LAYOUT.mode === "tall" ? 2 : 48, w: LAYOUT.mode === "tall" ? 268 : 288 }); Object.assign(ORD_CLOSE, { x: b.x + b.w - 18 });
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Pazar siparişleri", b.x + 8, b.y + 13);
  ctx.fillStyle = "#a33"; ctx.fillRect(ORD_CLOSE.x, ORD_CLOSE.y, ORD_CLOSE.w, ORD_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.fillText("X", ORD_CLOSE.x + 4, ORD_CLOSE.y + 11);
  ctx.font = "9px monospace";
  for (let i = 0; i < ORDERS.slots; i++) {
    const o = state.orders[i], y = ordRowY(i);
    ctx.fillStyle = i % 2 ? "#33261a" : "#2d2116"; ctx.fillRect(b.x + 6, y, b.w - 12, 38);
    if (!o || o.wait !== undefined) { ctx.fillStyle = "#8a7d68"; ctx.fillText("Yeni sipariş bekleniyor...", b.x + 12, y + 22); continue; }
    const ids = Object.keys(o.items), can = canDeliver(state, i);
    ids.forEach((id, n) => {
      const have = Math.min(orderStock(state, id), o.items[id]);
      ctx.fillStyle = have >= o.items[id] ? "#8bc34a" : "#ff8a65";
      ctx.fillText(`${itemInfo(id).name} ${have}/${o.items[id]}`, b.x + 12, y + 11 + n * 11);
    });
    ctx.fillStyle = "#ffd54f"; ctx.fillText(`${formatNumber(orderReward(state, o))}${o.points ? ` +${o.points}P` : ""}`, b.x + 12, y + 33);
    const m = Math.floor(o.left / 60), sec = String(Math.floor(o.left % 60)).padStart(2, "0");
    ctx.fillStyle = "#cdbfa8"; ctx.fillText(`${m}:${sec}`, b.x + b.w - 100, y + 11);
    const t = ordBtn(i);
    ctx.fillStyle = can ? "#2e7d32" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.fillText("Teslim", t.x + 11, t.y + 10);
  }
}

// Altın Tohum yükseltmeleri penceresi (G tuşu) — geçici basit liste; tasarımcı bunu "Çiftlik" sekmesine taşır (T19)
const PERK_BOX = { x: 48, y: 28, w: 288, h: 196 };
const PERK_CLOSE = { x: PERK_BOX.x + PERK_BOX.w - 18, y: PERK_BOX.y + 4, w: 14, h: 14 };
let perkOpen = false;
function togglePerks() { perkOpen = !perkOpen; }
const perkRowY = (i) => PERK_BOX.y + 24 + i * 24;
const perkBtn = (i) => ({ x: PERK_BOX.x + PERK_BOX.w - 64, y: perkRowY(i) + 3, w: 54, h: 16 });

function drawPerks() {
  if (!perkOpen) return;
  const b = PERK_BOX;
  Object.assign(b, { x: LAYOUT.mode === "tall" ? 2 : 48, w: LAYOUT.mode === "tall" ? 268 : 288 }); Object.assign(PERK_CLOSE, { x: b.x + b.w - 18 });
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`Altın Tohum: ${perkAvailable(state)} harcanabilir`, b.x + 8, b.y + 13);
  ctx.fillStyle = "#a33"; ctx.fillRect(PERK_CLOSE.x, PERK_CLOSE.y, PERK_CLOSE.w, PERK_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.fillText("X", PERK_CLOSE.x + 4, PERK_CLOSE.y + 11);
  ctx.font = "9px monospace";
  PERK_ORDER.forEach((id, i) => {
    const p = PERKS[id], l = perkLevel(state, id), y = perkRowY(i), cost = perkCost(state, id), can = cost <= perkAvailable(state);
    ctx.fillStyle = i % 2 ? "#33261a" : "#2d2116"; ctx.fillRect(b.x + 6, y, b.w - 12, 22);
    ctx.fillStyle = "#fff"; ctx.fillText(`${p.name} ${l}/${p.costs.length}`, b.x + 10, y + 9);
    ctx.fillStyle = "#cdbfa8"; ctx.fillText(p.desc(p.values[Math.min(l, p.values.length - 1)]), b.x + 10, y + 19, b.w - 80);
    const t = perkBtn(i);
    ctx.fillStyle = cost === Infinity ? "#33261a" : can ? "#2e7d32" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.fillText(cost === Infinity ? "Maks" : `Al ${cost}`, t.x + 8, t.y + 11);
  });
}
