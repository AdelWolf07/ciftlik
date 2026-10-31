// Görsel geri bildirim: yüzen sayılar, satışta para parıltısı, çevrimdışı dönüş özeti. Oyun mantığına dokunmaz.
const FX = { maxFloaters: 20, life: 1.0, rise: 18 };
const floaters = []; // { x, y, text, color, age }
let moneyGlow = 0; // saniye
let welcomeOpen = null; // karşılama kartı: null henüz karar verilmedi, true açık, false kapalı
let awayReport = null; // { seconds, gained, moneyDelta, seedSpent, stockGain, netValue (= moneyDelta + stockGain), capped }
const AWAY_BOX = { x: 72, y: 60, w: 240, h: 178 };
const AWAY_CLOSE = { x: AWAY_BOX.x + AWAY_BOX.w - 18, y: AWAY_BOX.y + 4, w: 14, h: 14 };

function addFloater(x, y, text, color) {
  if (floaters.length >= FX.maxFloaters) floaters.shift();
  floaters.push({ x, y, text, color, age: 0 });
}

function showAwayReport(away) { awayReport = away; }

// T57: tarla efektleri (parçacık): ekme, aşama geçişi, olgunluk, hasat. En çok PART_MAX parçacık aynı anda (bütçe); toplu hasatta karekte en çok 6 olay tam efekt alır.
const PART_MAX = 60;
const parts = []; // { kind: dot | star | ring | mound | fly, x, y, vx, vy, g, age, life, size, color, w, h, tx, ty, id }
function addPart(p) { if (parts.length >= (perfLite() ? PART_MAX / 3 : PART_MAX)) parts.shift(); parts.push(Object.assign({ age: 0, vx: 0, vy: 0, g: 0, life: 0.6, size: 2, color: "#fff" }, p)); }
const rnd = (a, b) => a + Math.random() * (b - a);
const SOIL_COLORS = ["#a8723a", "#8b5a2b", "#6b4220", "#c9955a"];
const LEAF_COLORS = { spring: ["#7bc74d", "#a2e08a", "#f6a5c0"], summer: ["#3f9b3a", "#7bc74d", "#ffe082"], autumn: ["#e67e22", "#c9501c", "#d0b560"], winter: ["#f2f7fa", "#c5d8e6", "#8fc1e3"] };
function plantFx(r) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  addPart({ kind: "mound", x: cx, y: cy + 6, life: 0.4, color: "#8b5a2b" }); // toprak kabarması
  for (let k = 0; k < 7; k++) addPart({ kind: "dot", x: cx + rnd(-5, 5), y: cy + 3, vx: rnd(-34, 34), vy: -rnd(40, 80), g: 230, life: rnd(0.4, 0.65), size: 2, color: SOIL_COLORS[k % 4] });
  for (let k = 0; k < 2; k++) addPart({ kind: "dot", x: cx, y: cy, vx: rnd(-22, 22), vy: -rnd(60, 90), g: 230, life: 0.6, size: 2, color: "#fbe88a" }); // tohum
}
function stageFx(r, ripe) {
  const n = ripe ? 5 : 3;
  for (let k = 0; k < n; k++) addPart({ kind: "star", x: r.x + rnd(4, r.w - 4), y: r.y + rnd(5, r.h - 6), vy: -rnd(8, 16), life: rnd(0.55, 0.85), size: 3, color: k % 2 ? "#fff" : "#fbe88a" });
  if (ripe) addPart({ kind: "ring", x: r.x, y: r.y, w: r.w, h: r.h, life: 0.55, color: "#ffc107" }); // olgunluk dalgası
}
let harvestFxLeft = 0; // bu karede tam efekt alabilecek hasat sayısı (toplu hasat yığılmasın)
function harvestFx(e) {
  const r = plotRect(state, e.i), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const full = harvestFxLeft-- > 0, flying = parts.filter((p) => p.kind === "fly").length;
  if (full) { const lc = LEAF_COLORS[currentSeason(state).id]; for (let k = 0; k < 3; k++) addPart({ kind: "dot", x: cx + rnd(-8, 8), y: cy - 2, vx: rnd(-26, 26), vy: -rnd(20, 50), g: 95, life: rnd(0.6, 0.9), size: 2, color: lc[k % 3] }); }
  if (flying < 8) { // ürün çantaya (oyuncuya) ya da depoya uçar
    const tx = e.carry ? state.player.x : DEPO.x + DEPO.w / 2, ty = e.carry ? state.player.y - 6 : DEPO.y + DEPO.h - 6;
    addPart({ kind: "fly", x: cx, y: cy, tx, ty, life: 0.55, id: e.id, size: 8 });
  }
}
// plot durumunu kareler arasında karşılaştırır: ekim, büyüme aşaması ve olgunluk (yardımcıların ve çevrimdışı olmayan her değişikliğin efekti)
let fxPrev = null;
const fxStage = (p) => (p ? (p.growth >= 1 ? 3 : Math.min(2, Math.floor(p.growth * 3))) : -1);
function fxWatchReset() { fxPrev = null; }
function fxWatch() {
  const cur = state.plots.map((p) => (p ? p.crop + ":" + fxStage(p) : ""));
  if (fxPrev && fxPrev.length === cur.length) cur.forEach((c, i) => {
    const o = fxPrev[i];
    if (c === o || !c) return;
    const r = plotRect(state, i), st = +c.split(":")[1];
    if (!o || o.split(":")[0] !== c.split(":")[0]) plantFx(r);
    else if (st > +o.split(":")[1]) stageFx(r, st === 3);
  });
  fxPrev = cur;
}
// T65: para ve satış geri bildirimi. Sikkeler satış yerinden sayaca uçar (karede en çok 12; havuz bütçesi PART_MAX), sayaç sikkeler inince akıcı sayar ve sıçrar,
// sipariş teslimi damga ve konfeti verir, yumurta/süt envanter yuvasına uçar. "Hareketi azalt" açıkken yalnız sayaç anında güncellenir ve damga sabit görünür.
let coinLeft = 12, moneyShown = null, moneyHold = 0, moneyPop = 0, moneyLand = false;
const stamp = { age: -1 };
const STAMP_LIFE = 1.1, COIN_LIFE = 0.55;
const shownMoney = () => (moneyShown === null ? state.money : moneyShown);
const moneyTarget = () => ({ x: MONEY_BOX.x + 10, y: MONEY_BOX.y + MONEY_BOX.h / 2 });
const freeParts = () => Math.max(0, PART_MAX - parts.length);
function sellFx(e) {
  if (reducedMotion()) { moneyShown = null; if (e.order) stamp.age = 0; return; }
  const want = Math.min(12, 3 + 2 * Math.floor(Math.log10(Math.max(10, e.amount)))), n = Math.min(want, coinLeft, Math.max(3, freeParts()));
  const sx = DEPO.x + DEPO.w / 2, sy = DEPO.y + DEPO.h / 2, tg = moneyTarget();
  for (let k = 0; k < n; k++) addPart({ kind: "coin", x: sx + rnd(-8, 8), y: sy + rnd(-4, 4), tx: tg.x, ty: tg.y, age: -k * 0.035, life: COIN_LIFE, size: 5 });
  coinLeft -= n; moneyHold = Math.max(moneyHold, COIN_LIFE + n * 0.035); moneyLand = true;
  if (e.order) {
    stamp.age = 0;
    const m = Math.min(16, freeParts()), W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width, cc = ["#e53935", "#ffc107", "#4fc3f7", "#7bc74d", "#f6a5c0"];
    for (let k = 0; k < m; k++) addPart({ kind: "dot", x: W / 2 + rnd(-30, 30), y: PLAY.y + 70, vx: rnd(-60, 60), vy: -rnd(60, 130), g: 220, life: rnd(0.8, 1.2), size: 2, color: cc[k % 5] });
  }
}
function collectFx(e) {
  if (reducedMotion() || parts.filter((p) => p.kind === "fly").length >= 8) return;
  const src = e.id === "milk" ? BARN_BOX : COOP_BOX, ids = invIds(), rs = invRects(), r = rs[Math.max(0, ids.indexOf(e.id))] || rs[0];
  addPart({ kind: "fly", x: src.x + src.w / 2, y: src.y + src.h / 2, tx: r.x + r.w / 2, ty: r.y + r.h / 2, life: 0.6, id: e.id, size: 8 });
}
function stepMoney(dt) {
  if (moneyShown === null || reducedMotion() || state.money < moneyShown) { moneyShown = state.money; moneyHold = 0; }
  else if (moneyHold > 0) { moneyHold -= dt; if (moneyHold <= 0 && moneyLand) { moneyLand = false; moneyPop = 0.3; } }
  else if (state.money > moneyShown) { const d = state.money - moneyShown; moneyShown = d < 1 ? state.money : Math.min(state.money, moneyShown + d * Math.min(1, dt * 7)); }
  moneyPop = Math.max(0, moneyPop - dt);
  if (stamp.age >= 0) { stamp.age += dt; if (stamp.age > STAMP_LIFE) stamp.age = -1; }
}
function drawStamp() {
  if (stamp.age < 0) return;
  const t = stamp.age / STAMP_LIFE, rm = reducedMotion(), s = rm ? 1 : t < 0.15 ? 1.7 - 0.7 * (t / 0.15) : 1, W = LAYOUT.mode === "wide" ? PANEL_X : canvas.width;
  ctx.save(); ctx.globalAlpha = t > 0.8 ? 1 - (t - 0.8) * 5 : 1; ctx.translate(Math.round(W / 2), PLAY.y + 74); if (!rm) ctx.rotate(-0.12); ctx.scale(s, s);
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(-44, -12, 88, 24); ctx.fillStyle = "#e53935"; ctx.fillRect(-42, -10, 84, 20); ctx.fillStyle = "#fff8e1"; ctx.fillRect(-40, -8, 80, 16);
  ctx.fillStyle = "#c62828"; ctx.font = "10px monospace"; ctx.textAlign = "center"; ctx.fillText("✓ TESLİM", 0, 4); ctx.textAlign = "left";
  ctx.restore();
}
// T68: Yeniden Doğuş sinematiği (3 sn; "hareketi azalt" açıkken 1,4 sn sade kart). Oyun durumu önce değişir, sinematik yalnız görsel kaplamadır; tık ya da tuş atlar.
const cine = { age: -1, gain: 0 };
const CINE_LIFE = 3, CINE_LIFE_RM = 1.4;
const cineActive = () => cine.age >= 0;
function cineStart(gain) { cine.age = 0; cine.gain = gain; }
function cineSkip() { cine.age = -1; }
function stepCine(dt) { if (cine.age >= 0) { cine.age += dt; if (cine.age >= (reducedMotion() ? CINE_LIFE_RM : CINE_LIFE)) cine.age = -1; } }
function drawCine() {
  if (cine.age < 0) return;
  const rm = reducedMotion(), life = rm ? CINE_LIFE_RM : CINE_LIFE, t = cine.age / life, W = canvas.width, H = canvas.height, cx = Math.round(W / 2), cy = Math.round(H / 2) - 24;
  const a = t < 0.25 ? t / 0.25 : t > 0.8 ? (1 - t) / 0.2 : 1; // solma, bekleme, açılma
  ctx.save();
  ctx.fillStyle = `rgba(43,29,20,${(0.94 * a).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  if (!rm) { // tohum parlaması: genişleyen altın halkalar ve yükselen kıvılcımlar
    const g = Math.max(0, Math.min(1, (t - 0.15) / 0.5));
    for (let k = 0; k < 4; k++) { const ph = (g * 1.4 + k * 0.25) % 1, sz = Math.round(10 + ph * 70); ctx.strokeStyle = k % 2 ? "#ffc107" : "#fff59d"; ctx.globalAlpha = a * (1 - ph) * g; ctx.lineWidth = 2; ctx.strokeRect(cx - (sz >> 1), cy - (sz >> 1), sz, sz); }
    ctx.globalAlpha = a; ctx.fillStyle = "#2b1d14"; ctx.fillRect(cx - 5, cy - 5, 10, 10); ctx.fillStyle = "#ffc107"; ctx.fillRect(cx - 4, cy - 4, 8, 8); ctx.fillStyle = "#fff59d"; ctx.fillRect(cx - 3, cy - 3, 3, 3);
    for (let k = 0; k < 12; k++) { const ph = (cine.age * 0.5 + k / 12) % 1, x = cx + Math.round(Math.sin(k * 2.1) * (14 + ph * 40)), y = cy + 10 - Math.round(ph * 70); ctx.globalAlpha = a * (1 - ph) * g; ctx.fillStyle = k % 2 ? "#fff59d" : "#ffc107"; ctx.fillRect(x, y, 2, 2); }
  } else { ctx.globalAlpha = a; ctx.fillStyle = "#ffc107"; ctx.fillRect(cx - 4, cy - 4, 8, 8); }
  ctx.globalAlpha = a * (rm ? 1 : Math.max(0, Math.min(1, (t - 0.3) / 0.15))); ctx.textAlign = "center";
  ctx.font = "14px monospace"; ctx.fillStyle = "#ffe082"; ctx.fillText("YENİ DÖNGÜ", cx, cy + 40, W - 16);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`+${cine.gain} Altın Tohum`, cx, cy + 56, W - 16);
  ctx.font = "8px monospace"; ctx.fillStyle = "#c9955a"; ctx.fillText("Geçmek için dokun", cx, H - 14, W - 16);
  ctx.restore();
}
function stepParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.age += dt;
    if (p.age >= p.life) { parts.splice(i, 1); continue; }
    if (p.kind === "dot" || p.kind === "star") { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  }
}
function drawParts() {
  if (!parts.length) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, LAYOUT.mode === "wide" ? PANEL_X : canvas.width, PLAY.y + PLAY.h + 14); ctx.clip();
  for (const p of parts) {
    const k = p.age / p.life, x = Math.round(p.x), y = Math.round(p.y);
    if (p.kind === "dot") { ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; ctx.fillStyle = "#2b1d14"; ctx.fillRect(x - 1, y - 1, p.size + 2, p.size + 2); ctx.fillStyle = p.color; ctx.fillRect(x, y, p.size, p.size); }
    else if (p.kind === "star") { ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = p.color; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    else if (p.kind === "ring") { const g = Math.round(k * 5); ctx.globalAlpha = 0.8 * (1 - k); ctx.strokeStyle = p.color; ctx.lineWidth = 1; ctx.strokeRect(p.x - g + 0.5, p.y - g + 0.5, p.w + 2 * g - 1, p.h + 2 * g - 1); }
    else if (p.kind === "mound") { const w = Math.round(10 + k * 12); ctx.globalAlpha = 1 - k; ctx.fillStyle = "#6b4220"; ctx.fillRect(x - (w >> 1), y - 1 - Math.round(Math.sin(k * Math.PI) * 3), w, 4); ctx.fillStyle = p.color; ctx.fillRect(x - (w >> 1) + 1, y - Math.round(Math.sin(k * Math.PI) * 3), w - 2, 2); }
    else if (p.kind === "coin") { // sikke: yay çizerek sayaca uçar, dönerken eni değişir
      if (p.age < 0) continue;
      const e = k * k * (3 - 2 * k), cx = p.x + (p.tx - p.x) * e, cy = p.y + (p.ty - p.y) * e - Math.sin(k * Math.PI) * 18, w = Math.max(1, Math.round(5 * Math.abs(Math.cos(p.age * 16))));
      ctx.globalAlpha = 1; ctx.fillStyle = "#2b1d14"; ctx.fillRect(Math.round(cx - w / 2) - 1, Math.round(cy) - 3, w + 2, 7);
      ctx.fillStyle = "#ffc107"; ctx.fillRect(Math.round(cx - w / 2), Math.round(cy) - 2, w, 5); if (w > 2) { ctx.fillStyle = "#fff59d"; ctx.fillRect(Math.round(cx - w / 2), Math.round(cy) - 2, 1, 5); }
    }
    else if (p.kind === "fly") { // yay çizerek uçan ürün: başta hızlı yükselir, sonda küçülür
      const e = k * k * (3 - 2 * k), fx = p.x + (p.tx - p.x) * e, fy = p.y + (p.ty - p.y) * e - Math.sin(k * Math.PI) * 14, sz = Math.round(8 - k * 3);
      ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      if (!cropInfo(p.id)) drawItemIcon(p.id, Math.round(fx - sz / 2), Math.round(fy - sz / 2), sz); // yumurta, süt (T65)
      else if (ready(images.crops) && spriteRow(p.id) < images.crops.naturalHeight / ART) ctx.drawImage(images.crops, 3 * ART, spriteRow(p.id) * ART, ART, ART, Math.round(fx - sz / 2), Math.round(fy - sz / 2), sz, sz);
    }
  }
  ctx.restore();
}

function stepFx(dt) {
  harvestFxLeft = 6; coinLeft = 12;
  for (const e of fxEvents.splice(0)) {
    if (e.kind === "harvest") {
      harvestFx(e);
      const r = plotRect(state, e.i);
      addFloater(r.x + r.w / 2, r.y + 8, "+1", cropInfo(e.id).color);
      sfx("harvest");
    } else if (e.kind === "sell") {
      addFloater(DEPO.x + DEPO.w / 2, DEPO.y, "+" + formatNumber(e.amount), "#ffd54f");
      moneyGlow = 0.6; sellFx(e); plazaVisit();
      sfx("sell");
    } else if (e.kind === "collect") collectFx(e);
  }
  fxWatch(); stepStar(dt); stepParts(dt); stepMoney(dt); stepCine(dt);
  for (const f of floaters) f.age += dt;
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].age >= FX.life) floaters.splice(i, 1);
  moneyGlow = Math.max(0, moneyGlow - dt);
}

function drawFx() {
  if (moneyGlow > 0) {
    ctx.fillStyle = `rgba(255, 213, 79, ${(moneyGlow / 0.6) * 0.45})`;
    ctx.fillRect(MONEY_BOX.x, MONEY_BOX.y, MONEY_BOX.w, MONEY_BOX.h);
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
  drawStamp();
  drawGolden();
  drawStar();
  drawGoal();
  drawSoundIcon();
  drawGear();
  drawQuestChip();
  drawOfflineChip();
  drawMarketLabel();
  drawAchievements();
  drawOrders();
  drawTrader(); // T55
  drawBossScene(); drawBossChip(); drawBoss();
  drawAnimalCard(); drawTooltip(); // T72
  drawFocusRing(); // T78: klavye odağı
  if (awayReport) drawAwayReport();
  else drawWelcome();
  drawTutorial();
  drawSettings();
  drawRebirthAsk(); // T83
  drawCine();
}

// Hedef çubuğu: rehber adımı varsa tek satır (tıklayınca / H ile atlanır); rehber yoksa K33 sonraki hedefi (en ucuz alım) ilerleme çubuğuyla gösterir
const goalMaxW = () => (LAYOUT.mode === "tall" ? Math.min(HUD.goal.w, soundBtn().x - HUD.goal.x - 1) : HUD.goal.w); // T112: dikeyde şerit ses düğmesinin dokunma alanına girmez
function goalRect() {
  if (overlay.open || (LAYOUT.mode === "tall" && selOpen) || (LAYOUT.mode === "wide" && noticeActive()) || tutorialShowing()) return null; // dikeyde ürün seçici şeridin üstüne biner // öğretici kartı varken rehber hapı çıkmaz // bildirim rehber çubuğunun yerini alır
  ctx.font = "9px monospace";
  const g = guideText(state);
  if (g) return { x: HUD.goal.x, y: HUD.goal.y, w: Math.min(goalMaxW(), Math.ceil(ctx.measureText("> " + g).width) + 8), h: LAYOUT.mode === "tall" ? 11 : 14, text: "> " + g, guide: true };
  const ch = chainCurrent(state), fl = chainFx.flash;
  if (ch || fl) { // T107: hedef zinciri şeridi: ad, ilerleme çubuğu, ödül; tamamlanınca kısa kutlama, yeni hedef sağdan kayar
    const h = LAYOUT.mode === "tall" ? 13 : 14, slide = chainAnimated() && !fl ? Math.round(chainFx.slide * 120) : 0;
    const text = fl ? `✓ ${fl.name} tamam!${fl.reward ? " " + fl.reward : ""}` : `Hedef: ${ch.step.name}${ch.step.reward ? " · " + ch.step.reward : ""}`;
    if (LAYOUT.mode === "wide") return { x: 3, y: 19, w: 84, h: 20, text: fl ? `✓ ${fl.name}` : ch.step.name, guide: false, chain: true, box: true, flash: !!fl, progress: fl ? 1 : ch.step.progress, ready: !!fl, pct: fl ? "tamam" : `${Math.floor(ch.step.progress * 100)}%` }; // geniş düzende ağılın solunda iki satırlık kutu (ağıldaki hayvanların üstüne binmez)
    return { x: HUD.goal.x + slide, y: HUD.goal.y, w: goalMaxW(), h, text, guide: false, chain: true, flash: !!fl, progress: fl ? 1 : ch.step.progress, ready: !!fl, pct: fl ? "" : `${Math.floor(ch.step.progress * 100)}%` };
  }
  const n = nextGoal(state);
  if (!n) return null;
  const text = n.ready ? `${n.name} ${formatNumber(n.cost)} · AL!` : `${n.name} ${formatNumber(n.cost)} ${Math.floor(n.progress * 100)}%`;
  return { x: HUD.goal.x, y: HUD.goal.y, w: Math.min(HUD.goal.w, Math.max(96, Math.ceil(ctx.measureText("» " + text).width) + 8)), h: LAYOUT.mode === "tall" ? 11 : 14, text: "» " + text, guide: false, progress: n.progress, ready: n.ready };
}
function drawGoal() {
  const r = goalRect();
  if (!r) return;
  if (r.box) { // T107: geniş düzen kutusu: ad + ilerleme çubuğu + yüzde
    ctx.font = "8px monospace"; ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = r.ready ? "#8bc34a" : "#f3e3c0"; ctx.fillText(r.text, r.x + 3, r.y + 8, r.w - 6);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(r.x + 3, r.y + 12, r.w - 30, 4); ctx.fillStyle = r.ready ? "#8bc34a" : "#ffb74d"; ctx.fillRect(r.x + 3, r.y + 12, Math.round((r.w - 30) * r.progress), 4);
    ctx.textAlign = "right"; ctx.fillStyle = r.ready ? "#8bc34a" : "#ffb74d"; ctx.fillText(r.pct, r.x + r.w - 3, r.y + 17); ctx.textAlign = "left"; return;
  }
  ctx.font = "9px monospace";
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (!r.guide) { // ilerleme çubuğu: pill'in alt kenarında 2 px
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(r.x, r.y + r.h - 2, r.w, 2);
    ctx.fillStyle = r.ready ? "#8bc34a" : "#ffb74d"; ctx.fillRect(r.x, r.y + r.h - 2, Math.round(r.w * r.progress), 2);
  }
  ctx.fillStyle = r.guide ? "#ffd54f" : r.ready ? "#8bc34a" : "#f3e3c0"; ctx.fillText(r.text, r.x + 4, r.y + (r.h === 11 ? 8 : r.h === 13 ? 9 : 10), HUD.goal.w - 6 - (r.pct ? 28 : 0));
  if (r.pct) { ctx.textAlign = "right"; ctx.fillStyle = "#ffb74d"; ctx.fillText(r.pct, r.x + r.w - 4, r.y + (r.h === 13 ? 9 : 10)); ctx.textAlign = "left"; }
}

// Karşılama kartı (T31): yeni oyunda ilk açılışta bir kez; ilk ekimle ya da "Başla" ile kapanır. Çıkış raporuyla birlikte çıkmaz.
const WELCOME_LINES = ["Boş tarlaya dokun: tohum ekilir", "Olgun ürünü topla, depoya bırak", "Parayla çiftçi, tavuk, tarla al", "M menü · O sipariş · H ipucunu atla"];
function welcomeBox() {
  const w = 232, h = 118;
  return { x: Math.round((canvas.width - w) / 2), y: LAYOUT.mode === "tall" ? 96 : 70, w, h, btn: { x: Math.round(canvas.width / 2 - 78), y: (LAYOUT.mode === "tall" ? 96 : 70) + h - 26, w: 72, h: 18 }, how: { x: Math.round(canvas.width / 2 + 6), y: (LAYOUT.mode === "tall" ? 96 : 70) + h - 26, w: 72, h: 18 } };
}
function welcomeShown() {
  if (welcomeOpen === null) welcomeOpen = state.harvests === 0 && state.soldTotal === 0 && state.guide === 0 && !state.plots.some((p) => p);
  if (welcomeOpen && (state.plots.some((p) => p) || state.harvests > 0)) welcomeOpen = false;
  return !!welcomeOpen && !overlay.open && !achOpen && !ordOpen && !traderOpen;
}
function drawWelcome() {
  if (!welcomeShown()) return;
  const b = welcomeBox();
  ctx.fillStyle = "rgba(20,12,6,0.94)"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = "11px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText("Çiftliğe hoş geldin!", b.x + 10, b.y + 17);
  ctx.font = "9px monospace"; ctx.fillStyle = "#e6d9bd";
  WELCOME_LINES.forEach((t, i) => { ctx.fillStyle = i === 3 ? "#a89878" : "#e6d9bd"; ctx.fillText(i < 3 ? `${i + 1}. ${t}` : t, b.x + 10, b.y + 36 + i * 14, b.w - 20); });
  ctx.fillStyle = "#2e7d32"; ctx.fillRect(b.btn.x, b.btn.y, b.btn.w, b.btn.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("Başla", b.btn.x + b.btn.w / 2, b.btn.y + 13);
  ctx.fillStyle = "#37474f"; ctx.fillRect(b.how.x, b.how.y, b.how.w, b.how.h); ctx.strokeStyle = "#90a4ae"; ctx.strokeRect(b.how.x + 0.5, b.how.y + 0.5, b.how.w - 1, b.how.h - 1); // T99: atlanabilir "Nasıl oynanır" bağlantısı (Rehber sekmesi)
  ctx.fillStyle = "#fff"; ctx.fillText("Nasıl oynanır", b.how.x + b.how.w / 2, b.how.y + 13, b.how.w - 4); ctx.textAlign = "left";
}

// Çevrimdışı depo çubuğu (T37): kapasite (dk) ve 90 dk tavana oranı; 30 dk mavi, uzadıkça mor, tavanda altın. Kapalıyken oynanacak verimli süre ipucunda.
function offlineChipRect() {
  if (overlay.open || (LAYOUT.mode === "wide" && noticeActive())) return null;
  return LAYOUT.mode === "wide" ? { x: 4, y: 37, w: 88, h: 8 } : { x: 76, y: 20, w: 24, h: 8 }; // dikeyde "Puan: N" metninin sağında, takviye rozetinin (x100) solunda
}
function offlineColor(frac) { return frac >= 0.999 ? "#e0b84a" : frac > 0.34 ? "#8e5bd6" : "#4f9ad6"; }
function drawOfflineChip() {
  const r = offlineChipRect();
  if (!r) return;
  const bar = offlineBar(state), mins = Math.round(bar.cap / 60), frac = Math.min(1, bar.cap / CONFIG.maxOfflineCap);
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = offlineColor(frac); ctx.globalAlpha = 0.55; ctx.fillRect(r.x, r.y, Math.round(r.w * frac), r.h); ctx.globalAlpha = 1;
  ctx.font = "7px monospace"; ctx.fillStyle = "#fff";
  ctx.fillText(LAYOUT.mode === "wide" ? `Uyku deposu ${mins} dk` : `${mins} dk`, r.x + 3, r.y + 7, r.w - 4);
}
function offlineHint() { const b = offlineBar(state); return `Çevrimdışı depo ${Math.round(b.cap / 60)} dk, verim %${Math.round(b.rate * 100)} (en çok ${Math.round(CONFIG.maxOfflineCap / 60)} dk)`; }

function drawAwayReport() {
  const b = AWAY_BOX, a = awayReport, R = b.x + b.w - 8;
  ctx.fillStyle = "rgba(20,12,6,0.95)"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.fillStyle = "#a33"; ctx.fillRect(AWAY_CLOSE.x, AWAY_CLOSE.y, AWAY_CLOSE.w, AWAY_CLOSE.h);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("X", AWAY_CLOSE.x + 4, AWAY_CLOSE.y + 11);
  ctx.fillText("Hoş geldin!", b.x + 8, b.y + 14);
  ctx.font = "9px monospace"; ctx.fillStyle = "#e6d9bd";
  ctx.fillText(`Yokluk: ${formatDuration(a.seconds)} (verim %${Math.round((a.rate || 1) * 100)})`, b.x + 8, b.y + 28, b.w - 16);
  // T50: net kazanç tablosu: para farkı tohum giderini içerir; stoğa giren değer ayrı; net = ikisinin toplamı
  const fmt = (v) => `${v >= 0 ? "+" : "-"}${formatNumber(Math.abs(v))}`, spent = a.seedSpent || a.spent || 0, stock = a.stockGain || 0, net = a.netValue !== undefined ? a.netValue : a.moneyDelta + stock;
  const row = (label, val, col, y, indent) => { ctx.fillStyle = "#cdbb9a"; ctx.fillText(label, b.x + 8 + (indent ? 8 : 0), y, b.w - 16 - 70); ctx.fillStyle = col; ctx.textAlign = "right"; ctx.fillText(val, R, y, 68); ctx.textAlign = "left"; };
  row("Para farkı", fmt(a.moneyDelta), a.moneyDelta >= 0 ? "#ffd54f" : "#ff8a65", b.y + 43);
  if (spent > 0) row("içinde tohum gideri", fmt(-spent), "#ff8a65", b.y + 54, true);
  row("Stoğa eklenen değer", fmt(stock), "#81d4fa", b.y + 65);
  ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(b.x + 8, b.y + 70, b.w - 16, 1);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Net kazanç", b.x + 8, b.y + 83);
  ctx.fillStyle = net >= 0 ? "#8bc34a" : "#ff8a65"; ctx.textAlign = "right"; ctx.fillText(fmt(net), R, b.y + 83, 100); ctx.textAlign = "left"; ctx.font = "9px monospace";
  const sellerless = helperCount(state, "seller") === 0 && stock > 0; // açıklama: satıcı yoksa ürün depoda bekler
  const note = sellerless ? "Satıcı yok: ürünler depoda bekliyor, satınca paraya döner." : stock > 0 ? "Stoktaki ürünler satılınca para olur." : "";
  if (note) { ctx.fillStyle = "#a89878"; const w = b.w - 16, words = note.split(" "); let ln = "", y = b.y + 95; for (const wd of words) { const c = ln ? ln + " " + wd : wd; if (ctx.measureText(c).width > w && ln) { ctx.fillText(ln, b.x + 8, y); ln = wd; y += 10; } else ln = c; } ctx.fillText(ln, b.x + 8, y); }
  ctx.fillStyle = "#e6d9bd";
  const ids = Object.keys(a.gained).slice(0, 3), gy = b.y + 117;
  if (!ids.length) ctx.fillText("Toplanan ürün yok", b.x + 8, gy);
  else ctx.fillText(ids.map((id) => `${itemInfo(id).name} +${formatNumber(a.gained[id])}`).join(", "), b.x + 8, gy, b.w - 16);
  { // K81: satılan, bekletilen, doygunluk toparlanması, hava olayı notu
    const parts = [];
    if (a.sold > 0) parts.push(`Satılan ${formatNumber(a.sold)}`);
    if (a.heldCount > 0) parts.push(`Bekletilen ${formatNumber(a.heldCount)} ürün`);
    if (a.satRelief >= 0.05) parts.push(`Doygunluk %${Math.round(a.satRelief * 100)} toparlandı`);
    ctx.fillStyle = "#cdbb9a"; if (parts.length) ctx.fillText(parts.join(" · "), b.x + 8, b.y + 129, b.w - 16);
    ctx.fillStyle = "#a89878"; ctx.fillText(a.defenses > 0 ? "Hava olayı gelmedi, önlemlerin hazır." : "Yokluğunda hava olayı gelmez, ceza yok.", b.x + 8, b.y + 140, b.w - 16);
  }
  if (a.cap) { // depo doluluğu: yokluk süresi / kapasite
    const by = b.y + b.h - 28, bw = b.w - 16, fill = Math.min(1, a.fill || 0);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(b.x + 8, by, bw, 9);
    ctx.fillStyle = a.capped ? "#e0b84a" : offlineColor(Math.min(1, a.cap / CONFIG.maxOfflineCap)); ctx.fillRect(b.x + 8, by, Math.round(bw * fill), 9);
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`Depo ${Math.round(fill * 100)}% · ${Math.round(a.cap / 60)} dk`, b.x + 11, by + 8, bw - 6);
  }
  if (a.capped) { ctx.fillStyle = "#ff8a65"; ctx.fillText(`Depo doldu (en çok ${Math.round(offlineCap(state) / 60)} dk)`, b.x + 8, b.y + b.h - 7, b.w - 16); }
}


// T66: oklu öğretici (görsel). Hedef öğe altın nabızla çerçevelenir, kart ve ok hedefin karşı yanında durur; tıklamalar karttaki düğmeler dışında olduğu gibi geçer.
function tutorialShowing() { return tutorialActive(state) && !overlay.open && !setOpen && !achOpen && !ordOpen && !traderOpen && !awayReport && !welcomeShown(); }
const tapWord = () => t(LAYOUT.mode === "tall" ? "ogr.tapTall" : "ogr.tapWide");
// Adımın hedef dikdörtgeni ve metni: veriler (fiyat, durum) oyun durumundan alınır
function tutorialTarget(s) {
  const st = s.tutorial.step, T = (k, v) => t(k, { tap: tapWord(), ...v });
  if (st === 0) { const i = Math.max(0, s.plots.findIndex((p) => !p)); return { rect: plotRect(s, i), text: T("ogr.plant") }; }
  if (st === 1) { let i = s.plots.findIndex((p) => p && plotProgress(p) >= 1); const ripe = i >= 0; if (!ripe) i = Math.max(0, s.plots.findIndex((p) => p)); return { rect: plotRect(s, i), text: ripe ? T("ogr.harvest") : T("ogr.growing") }; }
  if (st === 2) return carryCount(s) > 0 ? { rect: DEPO, text: T("ogr.deposit") } : { rect: SELL_BTN, text: T("ogr.sellall") };
  if (st === 3) return { rect: FARMER_BTN, text: s.money >= farmerCost(s) ? T("ogr.farmer") : T("ogr.farmerSave", { n: formatNumber(farmerCost(s)) }) };
  if (st === 4) { const lot = nextLot(); return { rect: EXPAND_BTN, text: lot ? T("ogr.plotBuy", { n: formatNumber(expansionCost(s)) }) : T("ogr.plotNew") }; }
  return { rect: ORDER_BTN, text: T("ogr.order") };
}
// Kart, ok ve düğmelerin yerleşimi (T69): kart yalnız kenar şeritlerinde durur (geniş: üst bant, mobil: bina şeridi ya da envanter şeridi) ve
// hedefi, tarlaları ve göleti hiçbir adımda örtmez; metin en çok 2 satır, ok hedefe bakar, "Atla" kartta her zaman var.
function tutorialSlots() { return LAYOUT.mode === "tall" ? [{ x: 4, y: 48 }, { x: 4, y: 300 }] : [{ x: 4, y: 18 }, { x: 4, y: 104 }]; }
const rectsHit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function tutorialLayout() {
  if (!tutorialShowing()) return null;
  const t = tutorialTarget(state), r = t.rect, manual = state.tutorial.manual, W = canvas.width, tall = LAYOUT.mode === "tall";
  const bh = tall ? 24 : 16, sw = 38, nw = 42, cw = tall ? 232 : 236, ch = tall ? 34 : 24, btnW = sw + (manual ? nw + 4 : 0), textW = cw - btnW - 18;
  const prefix = `${state.tutorial.step + 1}/${TUTORIAL_STEPS.length} `, words = (prefix + t.text).split(" ");
  let lines = [], font = 9;
  for (font of [9, 8]) {
    ctx.font = `${font}px monospace`; lines = [""];
    for (const w of words) { const c = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (ctx.measureText(c).width <= textW || !lines[lines.length - 1]) lines[lines.length - 1] = c; else lines.push(w); }
    if (lines.length <= 2) break;
  }
  if (lines.length > 2) lines = [lines[0], lines.slice(1).join(" ")]; // son çare: ikinci satır fillText ile sıkıştırılır
  const avoid = [{ x: r.x - 3, y: r.y - 3, w: r.w + 6, h: r.h + 6 }, POND];
  for (let i = 0; i < state.plots.length; i++) avoid.push(plotRect(state, i));
  const lot = typeof nextLot === "function" ? nextLot() : null; if (lot) avoid.push(lot);
  const slots = tutorialSlots().map((s) => ({ x: s.x, y: s.y, w: cw, h: ch })), card = slots.find((s) => !avoid.some((a) => rectsHit(s, a))) || slots[slots.length - 1];
  const skip = { x: card.x + cw - sw - 4, y: card.y + Math.round((ch - bh) / 2), w: sw, h: bh, kind: "skip", name: "öğretici atla" }, next = manual ? { x: skip.x - nw - 4, y: skip.y, w: nw, h: bh, kind: "next", name: "öğretici ileri" } : null;
  const cardAbove = card.y + card.h <= r.y, up = cardAbove ? r.y - (card.y + card.h) >= 14 : r.y >= 16;
  return { target: r, text: t.text, lines, font, card, up, skip, next, step: state.tutorial.step, textW };
}
function drawTutorial() {
  const L = tutorialLayout();
  if (!L) return;
  const now = Date.now(), pulse = 0.5 + 0.5 * Math.sin(now / 220), r = L.target, c = L.card, bob = Math.round(Math.sin(now / 160) * 2);
  // vurgu: koyu dış kenar + nabızla altın/beyaz çerçeve + hafif iç parıltı (hedef tıklanabilir kalır: yalnız çizim)
  ctx.fillStyle = `rgba(255,224,130,${(0.06 + 0.1 * pulse).toFixed(3)})`; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = "#2b1d14"; ctx.lineWidth = 4; ctx.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  ctx.strokeStyle = pulse > 0.5 ? "#ffd54f" : "#fff6c9"; ctx.lineWidth = 2; ctx.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  // ok: kartla hedef arasında hedefe bakan üçgen (piksel basamaklı), hafifçe zıplar
  const ax = Math.round(r.x + r.w / 2), ay = L.up ? r.y - 4 - bob : r.y + r.h + 4 + bob;
  for (let k = 0; k < 5; k++) { const w = (5 - k) * 2 + 1, y = L.up ? ay - 5 + k : ay + 5 - k; ctx.fillStyle = "#2b1d14"; ctx.fillRect(ax - (w + 2) / 2, y - (L.up ? 0 : 0), w + 2, 1); ctx.fillStyle = "#ffd54f"; ctx.fillRect(ax - w / 2, y, w, 1); }
  // kart: solda en çok 2 satır metin (adım numarası başta), sağda düğmeler
  ctx.fillStyle = "#2b1d14"; ctx.fillRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2); ctx.fillStyle = "rgba(20,12,6,0.96)"; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1);
  ctx.font = `${L.font}px monospace`; ctx.fillStyle = "#fff"; const pitch = LAYOUT.mode === "tall" ? 11 : 10, ty0 = c.y + (c.h - L.lines.length * pitch) / 2 + 8; L.lines.forEach((ln, i) => ctx.fillText(ln, c.x + 6, ty0 + i * pitch, L.textW));
  for (const b of [L.skip, L.next]) { if (!b) continue; ctx.fillStyle = b.kind === "next" ? "#2e7d32" : "#5a4630"; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(b.kind === "next" ? "İleri" : "Atla", b.x + b.w / 2, b.y + b.h / 2 + 3); ctx.textAlign = "left"; }
}
// Kart düğmeleri: true döner = tıklama tüketildi
function tutorialClick(x, y) {
  const L = tutorialLayout();
  if (!L) return false;
  const bt = pickButton([L.skip, L.next].filter(Boolean), x, y);
  if (!bt) return false;
  if (bt.kind === "next") { tutorialNext(state); sfx("click"); } else { tutorialSkip(state); notify("Öğretici atlandı (Ayarlar'dan tekrarlanır)", 2200); }
  saveGame(state);
  return true;
}

// T83: yeniden doğuş onay penceresi (yanlışlıkla basmaya karşı; Enter ile onaylanmaz, yalnız düğme)
let rebirthAsk = false;
const RB_BOX = { x: 0, y: 0, w: 236, h: 124 }, RB_NO = { x: 0, y: 0, w: 100, h: 28 }, RB_YES = { x: 0, y: 0, w: 120, h: 28 };
function layoutRebirthAsk() {
  RB_BOX.x = Math.round((canvas.width - RB_BOX.w) / 2); RB_BOX.y = Math.round(canvas.height / 2 - RB_BOX.h / 2);
  Object.assign(RB_NO, { x: RB_BOX.x + 8, y: RB_BOX.y + RB_BOX.h - 36 }); Object.assign(RB_YES, { x: RB_BOX.x + RB_BOX.w - RB_YES.w - 8, y: RB_BOX.y + RB_BOX.h - 36 });
}
function drawRebirthAsk() {
  if (!rebirthAsk) return;
  layoutRebirthAsk();
  const lg = rebirthAsk === "legend", gain = lg ? legendGain(state) : rebirthGain(state), seeds = state.prestige.seeds;
  ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(RB_BOX.x, RB_BOX.y, RB_BOX.w, RB_BOX.h); ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(RB_BOX.x + 0.5, RB_BOX.y + 0.5, RB_BOX.w - 1, RB_BOX.h - 1);
  ctx.textAlign = "center"; ctx.font = "11px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(lg ? "Efsane Çiftlik?" : "Yeniden doğ?", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 18);
  ctx.font = "9px monospace"; ctx.fillStyle = "#e6c36a";
  if (lg) {
    ctx.fillText(`+${gain} Efsane Mührü, gelir x${legendMult(state).toFixed(2)} > x${(legendMult(state) + LEGEND.bonusPerSeal * gain).toFixed(2)}`, RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 36, RB_BOX.w - 12);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText("Çiftlik, Altın Tohum ve güçler sıfırlanır.", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 52, RB_BOX.w - 12); ctx.fillText("Doğuş sayısı 0'dan başlar.", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 63, RB_BOX.w - 12);
    ctx.fillStyle = "#8bc34a"; ctx.fillText("Mühür, yetenek, başarım, koleksiyon kalır.", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 76, RB_BOX.w - 12);
    ctx.font = "10px monospace"; ovBtn(RB_NO, "Vazgeç", "plain"); ovBtn(RB_YES, `Mühür +${gain}`, "ok"); ctx.textAlign = "left";
    return;
  }
  ctx.fillText(`+${gain} Altın Tohum, gelir x${seedMult(seeds).toFixed(2)} > x${seedMult(seeds + gain).toFixed(2)}`, RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 36, RB_BOX.w - 12);
  ctx.fillStyle = "#cdbb9a"; ctx.fillText("Para, tarla, çiftçi, yardımcı, tavuk, sera", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 52, RB_BOX.w - 12); ctx.fillText("ve yatırımlar sıfırlanır.", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 63, RB_BOX.w - 12);
  ctx.fillStyle = "#8bc34a"; ctx.fillText("Yetenek, başarım, koleksiyon kalır.", RB_BOX.x + RB_BOX.w / 2, RB_BOX.y + 76, RB_BOX.w - 12);
  ctx.font = "10px monospace"; ovBtn(RB_NO, "Vazgeç", "plain"); ovBtn(RB_YES, `Doğ +${gain}`, "ok"); ctx.textAlign = "left";
}
// Özet kutusu yalnızca kendi X düğmesine tıklanınca kapanır; kutu açıkken oyun girdisi engellenmez. true: tıklama tüketildi
function fxClick(x, y) {
  if (rebirthAsk) { // T83: onay penceresi her şeyi tüketir
    layoutRebirthAsk();
    const b = pickButton([{ ...RB_NO, no: true }, { ...RB_YES, yes: true }], x, y);
    if (b && b.yes) rebirthDo(); else if (b || !hit(RB_BOX, x, y)) rebirthAsk = false;
    return true;
  }
  if (setOpen) { // ayar penceresi açıkken tıklamaları o tüketir
    const list = [{ ...SET_CLOSE(), close: true }];
    SET_ROWS.forEach((r, i) => { if (r.stepper) { const st = setStepRects(i); list.push({ ...st.minus, step: -1 }, { ...st.plus, step: 1 }); } else list.push({ ...setRowRect(i), key: r.key }); });
    const bt = pickButton(list, x, y);
    if (bt && bt.close) setOpen = false; else if (bt && bt.step) stepVolume(bt.step); else if (bt) toggleSetting(bt.key); else if (!hit(setBox(), x, y)) setOpen = false;
    return true;
  }
  if (tutorialClick(x, y)) return true;
  if (starClick(x, y)) return true;
  { const qc = !traderOpen && !ordOpen && !achOpen && !awayReport && !welcomeShown() && questChipRect(); if (qc && pickButton([qc], x, y)) { overlay.open = true; overlay.tab = 7; return true; } }
  if (!overlay.open && !hudBtnsHidden() && !ordOpen && !achOpen && !traderOpen && !awayReport && !welcomeShown()) { const bt = pickButton([{ ...gearBtn(), g: true }, { ...soundBtn(), g: false }], x, y); if (bt) { if (bt.g) setOpen = true; else toggleSound(); return true; } }
  { const bc = !overlay.open && !selOpen && !ordOpen && !achOpen && !awayReport && !welcomeShown() && bossChipRect(); if (bc && hit(bc, x, y)) { bossOpen = true; return true; } } // rozet: yalnızca görünür alanı (komşu düğmelerle çakışmasın)
  if (!achOpen && !ordOpen) { const gr = goalRect(); if (gr && gr.chain && pickButton([gr], x, y)) { overlay.open = true; overlay.tab = 7; return true; } if (gr && gr.guide && hit(gr, x, y)) { skipGuide(state); notify("Rehber adımı atlandı", 1200); return true; } } // T107: zincir şeridi Görevler sekmesini açar // pill'e tıklamak adımı atlar
  if (!awayReport && welcomeShown()) { // T99: Başla kapatır; Nasıl oynanır Rehber sekmesini açar
    const wb = welcomeBox(), pb = pickButton([{ ...wb.btn, how: false }, { ...wb.how, how: true }], x, y);
    if (pb) { welcomeOpen = false; if (pb.how) { overlay.open = true; overlay.tab = 10; } return true; }
  }
  if (awayReport && pickButton([AWAY_CLOSE], x, y)) { awayReport = null; return true; } // T106: dokunmatik vuruş alanı
  if (achOpen) return achClick(x, y);
  if (traderOpen) return traderClick(x, y); // T55
  if (bossOpen) return bossClick(x, y);
  if (ordOpen) {
    layoutOrders();
    const list = [{ ...ORD_CLOSE, close: true }]; for (let i = 0; i < ORDERS.slots; i++) list.push({ ...ordBtn(i), i });
    const bt = pickButton(list, x, y);
    if (bt && bt.close) ordOpen = false;
    else if (bt && deliverOrder(state, bt.i)) { sfx("order"); notify("Sipariş teslim edildi", 1500); }
    return true;
  }
  return false;
}

// T61: sürükleyerek toplu ekme/hasat izi: geçilen tarlalar altın çerçevelenir, merkezleri kesikli çizgiyle bağlanır, parmağın yanında işlem sayısı görünür
function drawDragTrail() {
  if (!drag.down || !drag.on || overlay.open) return;
  const rects = [...drag.visited].map((i) => plotRect(state, i)).filter(Boolean);
  if (!rects.length) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LAYOUT.mode === "wide" ? PANEL_X : canvas.width, PLAY.y + PLAY.h + 14); ctx.clip();
  for (const r of rects) { ctx.fillStyle = "rgba(255,213,79,0.22)"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = "rgba(255,213,79,0.95)"; ctx.lineWidth = 2; ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
  const pts = rects.map((r) => [r.x + r.w / 2, r.y + r.h / 2]); if (drag.px !== undefined) pts.push([drag.px, drag.py]);
  ctx.setLineDash([3, 3]); ctx.lineDashOffset = -Math.floor(Date.now() / 90) % 6; ctx.strokeStyle = "#2b1d14"; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
  if (drag.px !== undefined) { // parmak halkası ve sayaç
    ctx.strokeStyle = "#2b1d14"; ctx.lineWidth = 3; ctx.strokeRect(drag.px - 6, drag.py - 6, 12, 12); ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.strokeRect(drag.px - 6, drag.py - 6, 12, 12);
    if (drag.count > 0) { ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#2b1d14"; ctx.fillText("+" + drag.count, drag.px + 1, drag.py - 9); ctx.fillStyle = "#ffe082"; ctx.fillText("+" + drag.count, drag.px, drag.py - 10); ctx.textAlign = "left"; }
  }
  ctx.restore();
}

// Altın Başak: tarlada parlayan başak, üst çubukta kalan x2 süresi
function drawGolden() {
  const g = state.golden;
  if (g && state.plots[g.i] && !overlay.open) {
    const r = plotRect(state, g.i), t = Date.now() / 1000, pulse = 0.5 + 0.5 * Math.sin(t * 8), u = r.w >= 48 ? 3 : 2;
    const cx = Math.round(r.x + r.w / 2), cy = Math.round(r.y + r.h / 2);
    { // T68: ışık huzmesi: gökyüzünden başağa inen üç kuşak (hareketi azaltta sabit)
      const pa = reducedMotion() ? 0.5 : pulse, top = PLAY.y, bw = [r.w * 0.9, r.w * 0.55, r.w * 0.25];
      ctx.save(); ctx.beginPath(); ctx.rect(0, top, PLAY.w, cy - top); ctx.clip();
      bw.forEach((w, k) => { ctx.fillStyle = `rgba(251,232,138,${((0.05 + k * 0.05) * (0.6 + 0.4 * pa)).toFixed(3)})`; ctx.fillRect(Math.round(cx - w / 2), top, Math.round(w), cy - top); });
      ctx.restore();
    }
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
    ctx.fillStyle = "#ffd54f"; ctx.fillText(`x${GOLDEN.boostMult} ${Math.ceil(state.boostLeft)}sn`, HUD.boost.x + 4, HUD.boost.y + 10, HUD.boost.w - 6);
  }
}

// Kayan yıldız: gece ara sıra gökte kayar, tıklayana kısa büyüme hızlandırması verir (yalnız görsel durum, kaydedilmez)
const STAR = { minGap: 90, maxGap: 180, life: 1.8, boostSeconds: 10, hitR: 16 };
let star = null, starClock = 60;
const starFree = () => !overlay.open && !setOpen && !achOpen && !ordOpen && !traderOpen && !bossOpen && !awayReport && !rebirthAsk && !welcomeShown();
const starAt = () => { const k = star.age / STAR.life; return { x: star.x0 + (star.x1 - star.x0) * k, y: star.y0 + (star.y1 - star.y0) * k, k }; };
function stepStar(dt) {
  if (star) { star.age += dt; if (star.age >= STAR.life) star = null; return; }
  if (reducedMotion() || nightFactor(dayPhase(state)) < 0.5) return;
  starClock -= dt;
  if (starClock > 0) return;
  starClock = STAR.minGap + Math.random() * (STAR.maxGap - STAR.minGap);
  const y0 = PLAY.y + 6 + Math.random() * 20;
  star = { age: 0, x0: PLAY.w - 20 - Math.random() * 40, y0, x1: 30 + Math.random() * 60, y1: y0 + 30 + Math.random() * 14 };
}
function starClick(x, y) {
  if (!star || !starFree()) return false;
  const p = starAt();
  if (Math.hypot(x - p.x, y - p.y) > STAR.hitR) return false;
  star = null; state.boostLeft = Math.max(state.boostLeft, STAR.boostSeconds);
  sfx("golden"); notify(`Kayan yıldız! ${STAR.boostSeconds} sn büyüme x${GOLDEN.boostMult}`, 2000);
  return true;
}
function drawStar() {
  if (!star || !starFree()) return;
  const p = starAt(), a = p.k > 0.8 ? (1 - p.k) / 0.2 : 1, dx = (star.x1 - star.x0) / STAR.life, dy = (star.y1 - star.y0) / STAR.life, n = Math.hypot(dx, dy);
  ctx.save();
  for (let i = 1; i <= 8; i++) { ctx.globalAlpha = a * (1 - i / 9) * 0.8; ctx.fillStyle = i < 4 ? "#fff59d" : "#ffd54f"; ctx.fillRect(Math.round(p.x - dx / n * i * 3), Math.round(p.y - dy / n * i * 3), 2, 2); }
  ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
  ctx.fillRect(Math.round(p.x) - 3, Math.round(p.y), 7, 1); ctx.fillRect(Math.round(p.x), Math.round(p.y) - 3, 1, 7);
  ctx.restore();
}

// Başarımlar penceresi (B tuşu): kapatmak için tekrar B ya da X
const ACH_BOX = { x: 48, y: 6, w: 288, h: 260 }; // x ve w yerleşimden (core.js); y ve h achGeo'da
const ACH_CLOSE = { x: ACH_BOX.x + ACH_BOX.w - 18, y: ACH_BOX.y + 4, w: 14, h: 14 };
let achOpen = false, achTab = 0, achScroll = 0; // T70: kategori sekmesi ve (satır cinsinden) kaydırma
let achSeenIds = null, achShown = new Set(); // yeni kazanılanlar: panel açılınca vurgulanır, açılışta görülmüş sayılır
const achDoneIds = () => ACHIEVEMENTS.filter((a) => state.achievements[a.id]).map((a) => a.id);
function achNewIds() { const d = achDoneIds(); if (achSeenIds === null) achSeenIds = new Set(d); return d.filter((id) => !achSeenIds.has(id)); }
const achList = (tab = achTab) => ACHIEVEMENTS.filter((a) => a.cat === ACH_CATS[tab][0]);
// Panel yerleşimi: başlık, kategori sekmeleri ve 3 sütunlu rozet ızgarası; mobilde sekme ve düğmeler >= 44 CSS px
function achGeo() {
  const tall = LAYOUT.mode === "tall", H = canvas.height, b = { x: ACH_BOX.x, w: ACH_BOX.w, y: 6, h: tall ? H - 12 : 260 };
  const hdr = tall ? 34 : 22, close = tall ? { x: b.x + b.w - 36, y: b.y + 1, w: 34, h: 33 } : { x: b.x + b.w - 18, y: b.y + 4, w: 14, h: 14 };
  const tabH = tall ? 33 : 20, tabW = (b.w - 12) / ACH_CATS.length, tabs = ACH_CATS.map((c, i) => ({ x: b.x + 6 + i * tabW, y: b.y + hdr + 2, w: tabW - 1, h: tabH, i }));
  const gy = b.y + hdr + tabH + 8, cols = 3, gap = 3, cw = Math.floor((b.w - 12 - gap * (cols - 1)) / cols), ch = tall ? 42 : 38, rows = Math.max(1, Math.floor((b.y + b.h - gy - 4 + gap) / (ch + gap)));
  return { b, tall, hdr, close, tabs, gy, cols, gap, cw, ch, rows, tabH };
}
const achRowCount = () => Math.ceil(achList().length / 3);
function scrollAch(d) { const g = achGeo(); achScroll = clamp(achScroll + d, 0, Math.max(0, achRowCount() - g.rows)); }
function achSetTab(i) { achTab = (i + ACH_CATS.length) % ACH_CATS.length; achScroll = 0; }
function toggleAchievements() {
  achOpen = !achOpen; achScroll = 0;
  if (achOpen) { achShown = new Set(achNewIds()); achSeenIds = new Set(achDoneIds()); const first = ACH_CATS.findIndex((c, i) => achList(i).some((a) => achShown.has(a.id))); if (first >= 0) achTab = first; }
}
// tıklama: true döner = tüketildi
function achClick(x, y) {
  const g = achGeo();
  if (hit(g.close, x, y)) { achOpen = false; return true; }
  for (const t of g.tabs) if (hit(t, x, y)) { achSetTab(t.i); return true; }
  return true;
}

function drawAchievements() {
  if (!achOpen) return;
  const g = achGeo(), b = g.b, tall = g.tall, done = achDoneIds().length;
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height); // arka plan kararır
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  drawIconSized("trophy", b.x + 6, b.y + (tall ? 8 : 3), 16);
  ctx.font = tall ? "11px monospace" : "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`${done}/${ACHIEVEMENTS.length}`, b.x + 26, b.y + (tall ? 21 : 13)); // sol üstte n/56
  ctx.font = tall ? "9px monospace" : "8px monospace"; ctx.fillStyle = "#c9b88a"; ctx.fillText("Başarımlar", b.x + (tall ? 70 : 62), b.y + (tall ? 21 : 13));
  const bx = b.x + (tall ? 138 : 120), bw = g.close.x - bx - 6; // ilerleme çubuğu
  ctx.fillStyle = "#1f160d"; ctx.fillRect(bx, b.y + (tall ? 13 : 6), bw, 8); ctx.fillStyle = "#ffc107"; ctx.fillRect(bx + 1, b.y + (tall ? 14 : 7), (bw - 2) * done / ACHIEVEMENTS.length, 6);
  ctx.fillStyle = "#a33"; ctx.fillRect(g.close.x, g.close.y, g.close.w, g.close.h);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("X", g.close.x + g.close.w / 2, g.close.y + g.close.h / 2 + 4); ctx.textAlign = "left";
  // kategori sekmeleri: ad, kazanılan/toplam, yeni varsa altın nokta
  g.tabs.forEach((t) => {
    const list = achList(t.i), got = list.filter((a) => state.achievements[a.id]).length, on = t.i === achTab, fresh = list.some((a) => achShown.has(a.id));
    ctx.fillStyle = on ? "#5a4630" : "#2d2116"; ctx.fillRect(t.x, t.y, t.w, t.h); if (on) { ctx.fillStyle = "#ffd54f"; ctx.fillRect(t.x, t.y + t.h - 2, t.w, 2); }
    ctx.textAlign = "center"; ctx.font = tall ? "9px monospace" : "8px monospace"; ctx.fillStyle = on ? "#fff" : "#a89878"; ctx.fillText(ACH_CATS[t.i][1], t.x + t.w / 2, t.y + (tall ? 15 : 9), t.w - 2);
    ctx.font = tall ? "8px monospace" : "7px monospace"; ctx.fillStyle = got === list.length ? "#8bc34a" : "#8a7d68"; ctx.fillText(`${got}/${list.length}`, t.x + t.w / 2, t.y + (tall ? 27 : 18), t.w - 2); ctx.textAlign = "left";
    if (fresh) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(t.x + t.w - 7, t.y + 1, 6, 6); ctx.fillStyle = "#ffc107"; ctx.fillRect(t.x + t.w - 6, t.y + 2, 4, 4); }
  });
  const list = achList(), pos = Math.min(achScroll, Math.max(0, achRowCount() - g.rows)); achScroll = pos;
  list.forEach((a, n) => {
    const r = Math.floor(n / g.cols) - pos, c = n % g.cols;
    if (r < 0 || r >= g.rows) return;
    const x = b.x + 6 + c * (g.cw + g.gap), y = g.gy + r * (g.ch + g.gap), p = achProgress(state, a), mask = a.hidden && !p.got, fs = tall ? 9 : 8;
    ctx.fillStyle = p.got ? "#5a4630" : "#2d2116"; ctx.fillRect(x, y, g.cw, g.ch);
    if (p.got) { ctx.strokeStyle = "#c9955a"; ctx.strokeRect(x + 0.5, y + 0.5, g.cw - 1, g.ch - 1); }
    if (mask) { ctx.fillStyle = "#3b2a1a"; ctx.fillRect(x + 3, y + 3, 14, 14); ctx.font = "10px monospace"; ctx.fillStyle = "#8a7d68"; ctx.textAlign = "center"; ctx.fillText("?", x + 10, y + 14); ctx.textAlign = "left"; }
    else { ctx.globalAlpha = p.got ? 1 : 0.3; drawIconSized("trophy", x + 3, y + 3, 14); ctx.globalAlpha = 1; }
    ctx.font = `${fs}px monospace`; ctx.fillStyle = p.got ? "#fff" : "#a89878"; ctx.fillText(mask ? "???" : a.name, x + 20, y + 13, g.cw - 24);
    const ty = y + (tall ? 28 : 25);
    ctx.font = `${tall ? 8 : 7}px monospace`; ctx.fillStyle = p.got ? "#8bc34a" : "#8a7d68";
    ctx.fillText(p.got ? "Tamam" : mask ? "Gizli hedef" : p.cur === null ? "Tamamla" : `${formatNumber(p.cur)}/${formatNumber(p.target)}`, x + 3, ty, g.cw - 34);
    ctx.textAlign = "right"; ctx.fillStyle = p.got ? "#ffd54f" : "#8a7d68"; ctx.fillText(`+${a.reward}`, x + g.cw - 13, ty); ctx.textAlign = "left"; drawIconSized("star", x + g.cw - 12, ty - 8, 10);
    ctx.fillStyle = "#1f160d"; ctx.fillRect(x + 3, y + g.ch - 7, g.cw - 6, 4); ctx.fillStyle = p.got ? "#8bc34a" : "#ffc107"; ctx.fillRect(x + 3, y + g.ch - 7, Math.round((g.cw - 6) * p.pct), 4);
    if (achShown.has(a.id)) { ctx.fillStyle = "#2b1d14"; ctx.fillRect(x + g.cw - 8, y + 1, 7, 7); ctx.fillStyle = "#ffc107"; ctx.fillRect(x + g.cw - 7, y + 2, 5, 5); } // yeni
  });
  if (achRowCount() > g.rows) { // kaydırma çubuğu
    const th = g.rows * (g.ch + g.gap) - g.gap, bh = Math.max(10, th * g.rows / achRowCount());
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(b.x + b.w - 4, g.gy, 3, th); ctx.fillStyle = "#ffd54f"; ctx.fillRect(b.x + b.w - 4, g.gy + (th - bh) * pos / (achRowCount() - g.rows), 3, bh);
  }
}

// T48/T54: Günlük görev rozeti: 3 görevin simgesi ve ilerleme çubuğu; geniş düzende meydanın altında kendi satırında (tezgâh etiketiyle çakışmaz), dikeyde sağ şeritte; dokununca Görevler sekmesi açılır
const QUEST_ICON = { harvest: ["crop", "carrot"], sell: ["ui", "coin"], orders: ["ui", "orders"], eggs: ["item", "egg"], milk: ["item", "milk"], fish: ["item", "carp"], golden: ["ui", "star"], fruit: ["item", "fruit_apple"] };
function drawQuestIcon(type, x, y, size) {
  const ic = QUEST_ICON[type] || ["ui", "star"];
  if (ic[0] === "ui") drawIconSized(ic[1], x, y, size);
  else if (ic[0] === "item") drawItemIcon(ic[1], x, y, size);
  else if (ready(images.crops)) ctx.drawImage(images.crops, 3 * ART, spriteRow(ic[1]) * ART, ART, ART, x, y, size, size);
}
let questFlash = null; // { t, text }: görev tamamlanınca rozet parlar ve ödül yazısı çıkar
const questChipRect = () => (overlay.open ? null : LAYOUT.mode === "tall" ? { x: 238, y: 104, w: 34, h: 68 } : { x: 262, y: 112, w: 118, h: 12 });
// Görünen rozet: dikeyde dokunma alanından (34x68) içeri çekilir, böylece sağ kenarda kırpılmış kahverengi kutu kalmaz
const questChipVis = (r) => (LAYOUT.mode === "tall" ? { x: r.x + 4, y: r.y + 2, w: r.w - 8, h: r.h - 4 } : r);
// Ödül yazısı: geniş düzende rozetin üstüne süzülür; dikeyde ayar ve ses düğmelerinin altı (rozetin altı) kullanılır, düğmelerle çakışmaz
const questFlashPos = (r, a, tw = 0) => { const cx = Math.min(Math.max(r.x + r.w / 2, tw / 2 + 1), canvas.width - tw / 2 - 1); return LAYOUT.mode === "tall" ? { x: cx, y: r.y + r.h + 11 + a * 8 } : { x: cx, y: r.y + r.h - 2 }; }; // x: yazı genişliği tuvale sığacak biçimde kısıtlanır; // geniş düzende yazı rozetin içinde belirir (meydandaki tezgâh etiketine süzülmez)
function drawQuestChip() {
  const hr = questChipRect();
  if (!hr) return;
  const r = questChipVis(hr), tall = LAYOUT.mode === "tall", n = QUESTS.slots, cw = tall ? r.w : r.w / n, ch = tall ? r.h / n : r.h;
  const fl = questFlash && Date.now() - questFlash.t < 1500 ? questFlash : null;
  ctx.fillStyle = fl && Math.floor(Date.now() / 150) % 2 === 0 ? "rgba(122,90,20,0.95)" : "rgba(20,12,6,0.78)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (tall) { ctx.strokeStyle = "rgba(201,149,90,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); }
  for (let i = 0; i < n; i++) {
    const q = state.quests[i], cx = tall ? r.x : r.x + i * cw, cy = tall ? r.y + i * ch : r.y;
    if (!q || !q.type) { ctx.fillStyle = "#6b5a40"; ctx.fillRect(cx + cw / 2 - 1, cy + ch / 2 - 1, 3, 3); continue; }
    const f = Math.min(1, q.progress / q.target);
    drawQuestIcon(q.type, tall ? cx + (cw - 9) / 2 : cx + 1, cy + (ch - 9) / 2 - (tall ? 2 : 0), 9);
    const bx = cx + 11, bw = cw - 13, by = tall ? cy + ch - 4 : cy + ch - 4;
    if (tall) { ctx.fillStyle = "#2a1f14"; ctx.fillRect(cx + 2, cy + ch - 5, cw - 4, 3); ctx.fillStyle = f >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillRect(cx + 2, cy + ch - 5, Math.round((cw - 4) * f), 3); }
    else { ctx.fillStyle = "#2a1f14"; ctx.fillRect(bx, by, bw, 3); ctx.fillStyle = f >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillRect(bx, by, Math.round(bw * f), 3); }
  }
  if (fl) { // tamamlanma: ödül yazısı (dikeyde rozetin altına süzülür, geniş düzende rozetin içinde kalır)
    ctx.font = "9px monospace"; const a = (Date.now() - fl.t) / 1500, pos = questFlashPos(hr, a, Math.ceil(ctx.measureText(fl.text).width));
    if (!tall) { ctx.fillStyle = "rgba(122,90,20,0.97)"; ctx.fillRect(r.x, r.y, r.w, r.h); }
    ctx.globalAlpha = tall ? 1 - a * a : a > 0.8 ? 1 - (a - 0.8) * 5 : 1; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#2b1d14"; ctx.fillText(fl.text, pos.x + 1, pos.y + 1); ctx.fillStyle = "#ffe082"; ctx.fillText(fl.text, pos.x, pos.y); ctx.textAlign = "left"; ctx.globalAlpha = 1;
  }
}
const questHint = () => `Görevler: ${state.quests.map((q) => (q && q.type ? `${QUESTS.types[q.type].name} ${Math.floor(q.progress)}/${q.target}` : "yeni geliyor")).join(" · ")}`;

// T42: Ayarlar penceresi (dişli düğmesi): ses, yazı boyutu, yüksek kontrast, renk körü yardımı; seçim kayıtta tutulur
let setOpen = false;
const gearBtn = () => (LAYOUT.mode === "tall" ? { x: 238, y: 69, w: 34, h: 33 } : { x: 244, y: 3, w: 14, h: 12 });
const SET_ROWS = [
  yerel({ key: "sound" }, "ayar.sound", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "music" }, "ayar.music", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "volume", stepper: true }, "ayar.volume", { name: "" }),
  yerel({ key: "daylight" }, "ayar.daylight", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "bigText" }, "ayar.bigText", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "contrast" }, "ayar.contrast", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "colorblind" }, "ayar.colorblind", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "reduceMotion" }, "ayar.reduceMotion", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "haptic" }, "ayar.haptic", { name: "", on: ".on", off: ".off" }),
  yerel({ key: "lowPower" }, "ayar.lowPower", { name: "", on: ".on", off: ".off" }),
  Object.defineProperty(yerel({ key: "lang", action: true }, "ayar.lang", { name: "" }), "on", { get: () => LANG.toUpperCase(), enumerable: true }),
  yerel({ key: "tutorial", action: true }, "ayar.tutorial", { name: "", on: ".on" }),
];
// T76: tam ekran satırı yalnız geniş düzende (dokunmatik dikey ekranda yer yok, tam ekran gereksiz)
function syncSetRows(tall) { const i = SET_ROWS.findIndex((r) => r.key === "fullscreen"); if (tall && i >= 0) SET_ROWS.splice(i, 1); else if (!tall && i < 0) SET_ROWS.push(yerel({ key: "fullscreen", action: true }, "ayar.fullscreen", { name: "", on: ".on" })); }
// T61: dikeyde (mobil) satır aralığı 34 (>= 44 CSS px), geniş düzende 26; 13 satır 272 px yüksekliğe sığar
const setPitch = () => (LAYOUT.mode === "tall" ? 34 : 17);
const setBox = () => { const w = Math.min(250, canvas.width - 16), h = 34 + SET_ROWS.length * setPitch() + 8; return { x: Math.round((canvas.width - w) / 2), y: LAYOUT.mode === "tall" ? Math.min(60, canvas.height - 14 - h) : 8, w, h }; };
const setRowRect = (i) => { const b = setBox(), p = setPitch(); return { x: b.x + 8, y: b.y + 32 + i * p, w: b.w - 16, h: p - 3 }; };
const setStepRects = (i) => { const r = setRowRect(i), w = LAYOUT.mode === "tall" ? 31 : 22, span = LAYOUT.mode === "tall" ? 84 : 66, x = r.x + r.w - span - 3; return { minus: { x, y: r.y + 1, w, h: r.h - 2 }, plus: { x: x + span - w, y: r.y + 1, w, h: r.h - 2 } }; }; // ses seviyesi: [−] değer [+]
const SET_CLOSE = () => { const b = setBox(), t = LAYOUT.mode === "tall"; return t ? { x: b.x + b.w - 40, y: b.y - 2, w: 40, h: 37 } : { x: b.x + b.w - 24, y: b.y + 5, w: 18, h: 18 }; };
function toggleSetting(key) {
  if (key === "tutorial") { tutorialRestart(state); setOpen = false; saveGame(state); return; } // T66: öğreticiyi baştan, elle kipte başlat
  if (key === "fullscreen") { toggleFullscreen(); return; } // T76
  if (key === "lang") { state.settings.lang = LANGS[(LANGS.indexOf(LANG) + 1) % LANGS.length]; setLang(state.settings.lang); saveGame(state); return; } // K72
  if (key === "sound") { toggleEffects(); return; }
  if (key === "music") { toggleMusic(); return; }
  state.settings[key] = !state.settings[key];
  saveGame(state);
}
// T61: dikeyde dokunma alanı büyük (30x33), görünen düğme 22x22 ortada kalır
const visBtn = (b) => (LAYOUT.mode === "tall" ? { x: b.x + (b.w - 22) / 2 - 2, y: b.y + (b.h - 22) / 2, w: 22, h: 22 } : b);
const hudBtnsHidden = () => LAYOUT.mode === "tall" && selOpen; // T112: dikeyde ürün seçici açıkken dişli ve ses düğmesi onun üstüne biniyordu (Melez sekmesinin ucuna dokunmak sesi kapatıyordu)
function drawGear() {
  if (overlay.open || hudBtnsHidden()) return;
  const b = visBtn(gearBtn());
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
  drawIconSized("gear", b.x + (b.w - 16) / 2 - 1, b.y + (b.h - 16) / 2 - 2, 16);
}
function drawSettings() {
  if (!setOpen) return;
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const b = setBox(), c0 = SET_CLOSE(), c = { x: c0.x + (c0.w - 18) / 2, y: c0.y + (c0.h - 18) / 2, w: 18, h: 18 };
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = "11px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText(t("ayar.title"), b.x + 10, b.y + 19);
  ctx.fillStyle = "#a33"; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.fillStyle = "#fff"; ctx.font = "10px monospace"; ctx.textAlign = "center"; ctx.fillText("X", c.x + c.w / 2, c.y + 13); ctx.textAlign = "left";
  SET_ROWS.forEach((r, i) => {
    const rr = setRowRect(i), on = !!state.settings[r.key], vw = 66, tallSet = LAYOUT.mode === "tall", ty = rr.y + rr.h / 2 + 3; // ty: metin tabanı (satır ortası)
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(rr.x, rr.y, rr.w, rr.h);
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(r.name, rr.x + 6, ty, rr.w - (tallSet && r.stepper ? 84 : vw) - 14);
    if (r.stepper) { // ses seviyesi: [−] %70 [+]
      const st = setStepRects(i), v = Math.round(state.settings.volume);
      for (const [rect, sign, dis] of [[st.minus, "-", v <= 0], [st.plus, "+", v >= 10]]) { ctx.fillStyle = dis ? "#3d3226" : "#6b4f2e"; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); ctx.fillStyle = dis ? "#7a6a52" : "#fff"; ctx.font = (LAYOUT.mode === "tall" ? "14px" : "11px") + " monospace"; ctx.textAlign = "center"; ctx.fillText(sign, rect.x + rect.w / 2, rect.y + rect.h / 2 + 4); }
      ctx.font = "9px monospace"; ctx.fillStyle = "#ffd54f"; ctx.textAlign = "center"; ctx.fillText(`%${v * 10}`, (st.minus.x + st.minus.w + st.plus.x) / 2, ty); ctx.textAlign = "left";
      return;
    }
    const ph = tallSet ? rr.h - 8 : rr.h - 6; ctx.fillStyle = r.action ? "#3f6fb5" : on ? "#2e7d32" : "#5a4630"; ctx.fillRect(rr.x + rr.w - vw - 3, rr.y + (rr.h - ph) / 2, vw, ph);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(r.action || on ? r.on : r.off, rr.x + rr.w - vw / 2 - 3, ty, vw - 4); ctx.textAlign = "left";
  });
}

// Ses simgesi (N tuşu): hoparlör + dalga ya da çarpı; yerleşime göre HUD'un boş köşesinde
const soundBtn = () => (LAYOUT.mode === "tall" ? { x: 238, y: 34, w: 34, h: 33 } : { x: 244, y: 17, w: 14, h: 12 });
function drawSoundIcon() {
  if (overlay.open || hudBtnsHidden()) return;
  const b = visBtn(soundBtn()), on = soundOn();
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
  drawIconSized(on ? "sound_on" : "sound_off", b.x + (b.w - 16) / 2 - 1, b.y + (b.h - 16) / 2 - 2, 16);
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

// Sipariş panosu (O tuşu ya da ana ekrandaki "Sipariş" düğmesi): 3 satır; istenen ürün simgeleri (elde/gereken), ödül, kalan süre çubuğu, Teslim et
const ORD_BOX = { x: 48, y: 28, w: 288, h: 182 };
const ORD_CLOSE = { x: ORD_BOX.x + ORD_BOX.w - 20, y: ORD_BOX.y + 3, w: 16, h: 16 };
let ordOpen = false;
function toggleOrders() { ordOpen = !ordOpen; }
const orderReadyCount = () => { let n = 0; for (let i = 0; i < ORDERS.slots; i++) if (canDeliver(state, i)) n++; return n; };
const ordRowY = (i) => ORD_BOX.y + 24 + i * 52;
const ordRow = (i) => ({ x: ORD_BOX.x + 6, y: ordRowY(i), w: ORD_BOX.w - 12, h: 48 });
const ordBtn = (i) => { const r = ordRow(i); return { x: r.x + r.w - 72, y: r.y + 6, w: 64, h: 26 }; };
function layoutOrders() {
  const tall = LAYOUT.mode === "tall";
  Object.assign(ORD_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288, y: tall ? 62 : 28 });
  Object.assign(ORD_CLOSE, tall ? { x: ORD_BOX.x + ORD_BOX.w - 32, y: ORD_BOX.y + 1, w: 30, h: 22 } : { x: ORD_BOX.x + ORD_BOX.w - 20, y: ORD_BOX.y + 3, w: 16, h: 16 });
}

function drawOrders() {
  if (!ordOpen) return;
  layoutOrders();
  const b = ORD_BOX, ready = orderReadyCount();
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#c9955a"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  drawIconSized("orders", b.x + 6, b.y + 4, 16);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText("Pazar siparişleri", b.x + 26, b.y + 15);
  ctx.font = "9px monospace"; ctx.fillStyle = ready ? "#8bc34a" : "#8a7d68";
  ctx.textAlign = "right";
  ctx.fillText(ready ? (LAYOUT.mode === "tall" ? `${ready} hazır` : `${ready} teslim edilebilir`) : (LAYOUT.mode === "tall" ? "hazır yok" : "teslim edilebilir yok"), ORD_CLOSE.x - 6, b.y + 15);
  ctx.textAlign = "left";
  ctx.fillStyle = "#a33"; ctx.fillRect(ORD_CLOSE.x, ORD_CLOSE.y, ORD_CLOSE.w, ORD_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("X", ORD_CLOSE.x + ORD_CLOSE.w / 2, ORD_CLOSE.y + ORD_CLOSE.h / 2 + 3); ctx.textAlign = "left";
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  for (let i = 0; i < ORDERS.slots; i++) {
    const o = state.orders[i], r = ordRow(i), can = canDeliver(state, i);
    ctx.fillStyle = can ? "#3f4a25" : "#33261a"; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (can) { ctx.fillStyle = "#8bc34a"; ctx.fillRect(r.x, r.y, 3, r.h); }
    if (!o || o.wait !== undefined) { // yeni sipariş gelene kadar
      ctx.fillStyle = "#8a7d68"; ctx.fillText(`Yeni sipariş geliyor... ${fmt(Math.max(0, o ? o.wait : 0))}`, r.x + 12, r.y + 21);
      ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 8, r.y + 33, r.w - 16, 4);
      ctx.fillStyle = "#6b5a40"; ctx.fillRect(r.x + 8, r.y + 33, (r.w - 16) * (1 - Math.max(0, o ? o.wait : 0) / ORDERS.refillSeconds), 4);
      continue;
    }
    let x = r.x + 8;
    for (const id in o.items) { // istenen ürün: simge + elde/gereken (karşılanan yeşil, eksik kırmızı)
      const have = Math.min(orderStock(state, id), o.items[id]), good = have >= o.items[id], text = `${formatNumber(have)}/${o.items[id]}`;
      ctx.font = "9px monospace";
      const w = 18 + Math.ceil(ctx.measureText(text).width) + 5;
      ctx.fillStyle = good ? "rgba(70,150,60,0.55)" : "rgba(170,60,50,0.55)"; ctx.fillRect(x, r.y + 5, w, 20);
      drawItemIcon(id, x + 2, r.y + 7, 16);
      ctx.fillStyle = good ? "#d8ffc8" : "#ffb4a8"; ctx.fillText(text, x + 20, r.y + 19);
      x += w + 4;
    }
    ctx.font = "9px monospace";
    drawIconSized("coin", r.x + 8, r.y + 27, 12);
    ctx.fillStyle = "#ffd54f"; ctx.fillText(`${formatNumber(orderReward(state, o))}${o.points ? `  +${o.points} puan` : ""}`, r.x + 22, r.y + 37);
    const frac = clamp(o.left / 360, 0, 1), col = o.left < 60 ? "#e53935" : o.left < 120 ? "#ffb300" : "#7cb342";
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 8, r.y + 41, r.w - 88, 4);
    ctx.fillStyle = col; ctx.fillRect(r.x + 8, r.y + 41, (r.w - 88) * frac, 4);
    const t = ordBtn(i);
    ctx.fillStyle = can ? "#2e7d32" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.textAlign = "center"; ctx.fillText("Teslim et", t.x + t.w / 2, t.y + t.h / 2 + 3, t.w - 4);
    ctx.fillStyle = o.left < 60 ? "#ff8a80" : "#cdbfa8"; ctx.fillText(fmt(o.left), t.x + t.w / 2, r.y + 43); ctx.textAlign = "left";
  }
}

// Pazar etiketi (kısa): "Domates +32%"; geniş düzende hava rozetinin solunda (98,34), dikeyde hedef metninin sağında; ayrıntı ipucunda
function marketLabelRect() {
  const h = marketHighlight(state);
  if (!h || overlay.open || (LAYOUT.mode === "wide" && noticeActive())) return null;
  const text = `${itemInfo(h.id).name} ${h.mult >= 1 ? "+" : "-"}${Math.round(Math.abs(h.mult - 1) * 100)}%`;
  ctx.font = "8px monospace";
  const w = Math.ceil(ctx.measureText(text).width) + 8;
  if (LAYOUT.mode === "wide") return { x: 96, y: 38, w, h: 12, text, up: h.mult >= 1, id: h.id };
  const gr = goalRect();
  const gx = gr ? gr.x + gr.w + 4 : HUD.goal.x;
  ctx.font = "8px monospace";
  return gx + w <= 248 ? { x: gx, y: HUD.goal.y, w, h: 12, text, up: h.mult >= 1, id: h.id } : null;
}
function drawMarketLabel() {
  const r = marketLabelRect();
  if (!r) return;
  ctx.font = "8px monospace";
  ctx.fillStyle = "rgba(20,12,6,0.75)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = r.up ? "#8bc34a" : "#ff8a65"; ctx.fillText(r.text, r.x + 4, r.y + 9);
}
