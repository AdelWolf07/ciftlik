// Yaratık (boss) arayüzü: üstte geri sayım rozeti ve istek/teslim penceresi. Mantık farm.js'te (state.boss, tickBoss, deliverBoss). Tasarım: BOSS.md
const BOSS_BOX = { x: 48, y: 28, w: 288, h: 150 };
const BOSS_CLOSE = { x: BOSS_BOX.x + BOSS_BOX.w - 20, y: BOSS_BOX.y + 3, w: 16, h: 16 };
const BOSS_DELIVER = { x: 0, y: 0, w: 96, h: 26 };
const BOSS_HIRE = { x: 0, y: 0, w: 100, h: 26 };
const BOSS_REPAIR = { x: 0, y: 0, w: 112, h: 26 };
let bossOpen = false;
const bossFmt = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`;
const bossDemand = () => state.boss.phase === "demand" && !!state.boss.req;
function toggleBoss() { bossOpen = !bossOpen; }
function layoutBoss() {
  const tall = LAYOUT.mode === "tall";
  Object.assign(BOSS_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288, y: tall ? 62 : 28, h: tall ? 214 : 200 });
  Object.assign(BOSS_CLOSE, tall ? { x: BOSS_BOX.x + BOSS_BOX.w - 32, y: BOSS_BOX.y + 1, w: 30, h: 22 } : { x: BOSS_BOX.x + BOSS_BOX.w - 20, y: BOSS_BOX.y + 3, w: 16, h: 16 });
  Object.assign(BOSS_HIRE, { x: BOSS_BOX.x + 8, y: BOSS_BOX.y + BOSS_BOX.h - (tall ? 84 : 70), w: 100, h: tall ? 34 : 26 });
  Object.assign(BOSS_REPAIR, { x: BOSS_BOX.x + BOSS_BOX.w - 120, y: BOSS_BOX.y + BOSS_BOX.h - (tall ? 84 : 70), w: 112, h: tall ? 34 : 26 });
  Object.assign(BOSS_DELIVER, { x: BOSS_BOX.x + BOSS_BOX.w - 108, y: BOSS_BOX.y + BOSS_BOX.h - (tall ? 42 : 34), w: 100, h: tall ? 34 : 26 });
}
// Üstte sürekli görünen geri sayım rozeti (oyun alanının sağ üstü); rozete tıklayınca pencere açılır
function bossChipRect() {
  if (overlay.open || bossOpen) return null; // pencere açıkken rozet gizlenir: kapatma düğmesinin üstüne binip pencereyi yeniden açıyordu
  const b = state.boss, demand = bossDemand(), text = `${bossName(state)} ${bossFmt(b.clock)}`;
  ctx.font = "8px monospace";
  const w = Math.ceil(ctx.measureText(text).width) + 10;
  if (LAYOUT.mode === "tall") return { x: soundBtn().x - w - 2, y: HUD.goal.y + 13, w, h: 12, text, demand, low: b.clock < 60 }; // dikeyde ses düğmesinin sol yanında, tüccar kampından uzak
  return { x: PLAY.x + PLAY.w - w - 2, y: PLAY.y + 2, w, h: 12, text, demand, low: b.clock < 60 };
}
function drawBossChip() {
  const r = bossChipRect();
  if (!r) return;
  ctx.font = "8px monospace";
  ctx.fillStyle = r.demand ? "rgba(120,20,20,0.85)" : "rgba(20,12,6,0.75)"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = r.low || r.demand ? "#ff8a65" : "#b39ddb"; ctx.fillText(r.text, r.x + 5, r.y + 9);
}
function drawBoss() {
  if (!bossOpen) return;
  layoutBoss();
  const b = BOSS_BOX, bs = state.boss, demand = bossDemand();
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#2a1f2e"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = "#8e6fb3"; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
  ctx.font = "10px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(`${bossName(state)} (oturum ${bs.session})`, b.x + 8, b.y + 15);
  ctx.fillStyle = "#a33"; ctx.fillRect(BOSS_CLOSE.x, BOSS_CLOSE.y, BOSS_CLOSE.w, BOSS_CLOSE.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("X", BOSS_CLOSE.x + BOSS_CLOSE.w / 2, BOSS_CLOSE.y + BOSS_CLOSE.h / 2 + 3); ctx.textAlign = "left";
  ctx.font = "9px monospace";
  const hr = state.boss.hero;
  if (hr.on) { // hero durumu ve Kirala düğmesi
    const t = BOSS_HIRE, can = heroWanted(state) && state.money >= heroFee(state);
    if (hr.hired) { ctx.fillStyle = "#8bc34a"; ctx.fillText("Hero hazır: saldırınca vuracak", t.x, t.y + t.h / 2 + 3); }
    else { ctx.fillStyle = can ? "#2e7d32" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h); ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.textAlign = "center"; ctx.fillText(`Hero ${formatNumber(heroFee(state))}`, t.x + t.w / 2, t.y + t.h / 2 + 3, t.w - 4); ctx.textAlign = "left"; }
  }
  const rep = brokenRepairSummary(state);
  if (rep.count > 0) { // hasarlı tarla varsa tek tıkla toplu onarım düğmesi
    const t = BOSS_REPAIR, can = state.money >= plotRepairCost(state, rep.ids[0]);
    ctx.fillStyle = can ? "#3a6ea5" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.textAlign = "center"; ctx.fillText(`Onar (${rep.count}) ${formatNumber(rep.total)}`, t.x + t.w / 2, t.y + t.h / 2 + 3, t.w - 4); ctx.textAlign = "left";
  }
  if (!demand) {
    ctx.fillStyle = "#cdbfa8"; ctx.fillText(`Denizde bir gölge var. Ortaya çıkmasına ${bossFmt(bs.clock)} kaldı.`, b.x + 8, b.y + 40, b.w - 16);
    ctx.fillStyle = "#d1b3ff"; BOSS.lore[Math.min(BOSS.lore.length, bs.session) - 1].forEach((ln, i) => ctx.fillText(ln, b.x + 8, b.y + 58 + i * 12, b.w - 16));
    ctx.fillStyle = "#8a7d68"; ctx.fillText("Çıkınca mal isteyecek. Hazır olmazsan çiftliğe saldırır.", b.x + 8, b.y + 100, b.w - 16);
    return;
  }
  const req = bs.req, ids = Object.keys(req.items), short = bossShortfall(state);
  ctx.fillStyle = "#ff8a65"; ctx.fillText(`Teslim süresi: ${bossFmt(bs.clock)}`, b.x + 8, b.y + 30);
  ctx.fillStyle = "#1e1620"; ctx.fillRect(b.x + 8, b.y + 34, b.w - 16, 3);
  ctx.fillStyle = bs.clock < 60 ? "#e53935" : "#ffb300"; ctx.fillRect(b.x + 8, b.y + 34, Math.round((b.w - 16) * clamp(bs.clock / BOSS.demandSeconds, 0, 1)), 3);
  ids.forEach((id, i) => { // istenen ürün: simge + verilen/istenen (elde olanla birlikte)
    const need = req.items[id], given = req.given[id] || 0, have = Math.min(need - given, orderStock(state, id)), done = given >= need;
    const y = b.y + 42 + i * 22, text = `${formatNumber(given)}/${formatNumber(need)}${!done && have > 0 ? `  (+${formatNumber(have)} elde)` : ""}`;
    ctx.fillStyle = done ? "rgba(70,150,60,0.55)" : have > 0 ? "rgba(150,130,50,0.55)" : "rgba(170,60,50,0.55)"; ctx.fillRect(b.x + 8, y, b.w - 16, 20);
    drawItemIcon(id, b.x + 10, y + 2, 16);
    ctx.fillStyle = "#fff"; ctx.fillText(`${(itemInfo(id) || { name: id }).name}  ${text}`, b.x + 30, y + 14, b.w - 44);
  });
  const t = BOSS_DELIVER, can = ids.some((id) => (req.items[id] - (req.given[id] || 0)) > 0 && orderStock(state, id) > 0);
  ctx.fillStyle = can ? "#2e7d32" : "#4a4033"; ctx.fillRect(t.x, t.y, t.w, t.h);
  ctx.fillStyle = can ? "#fff" : "#8a7d68"; ctx.textAlign = "center"; ctx.fillText("Teslim et", t.x + t.w / 2, t.y + t.h / 2 + 3); ctx.textAlign = "left";
  ctx.fillStyle = short > 0 ? "#ffb4a8" : "#8bc34a"; ctx.fillText(short > 0 ? `Eksik: %${Math.round(short * 100)}. Eksik kalırsa saldırır.` : "İstek tamam, yaratık memnun.", b.x + 8, t.y + t.h / 2 + 3, b.w - 124);
}
function bossClick(x, y) {
  layoutBoss();
  const list = [{ ...BOSS_CLOSE, close: true }, { ...BOSS_DELIVER, deliver: true }, { ...BOSS_HIRE, hire: true }];
  if (brokenRepairSummary(state).count > 0) list.push({ ...BOSS_REPAIR, repair: true });
  const bt = pickButton(list, x, y);
  if (bt && bt.close) bossOpen = false;
  else if (bt && bt.repair) {
    const n = repairAllPlots(state);
    if (n) { sfx("defense"); notify(`${n} tarla onarıldı / yeniden kuruluyor`, 2200); saveGame(state); } else notify("Tarla onarımı için para yetmiyor", 1500);
  } else if (bt && bt.hire) {
    if (!heroWanted(state)) return true;
    if (hireHero(state)) { sfx("order"); notify("Hero kiralandı: yaratık saldırınca vuracak", 3000); saveGame(state); } else notify(`Hero için ${formatNumber(heroFee(state))} para gerek`, 1500);
  } else if (bt && bt.deliver) {
    if (!bossDemand()) return true;
    if (deliverBoss(state)) { sfx("order"); notify(bossShortfall(state) === 0 ? "İstek tamam! Yaratık memnun" : `Eksik teslim: yaratık sinirli (%${Math.round(bossShortfall(state) * 100)} eksik)`, 2500); saveGame(state); }
    else notify("Teslim edilecek mal yok", 1200);
  } else if (!hit(BOSS_BOX, x, y)) bossOpen = false;
  return true;
}

// Savaş sahnesi (Boss 7): denizde yaratık ve kumsalda hero, kod ile çizilen yer tutucu (görseller Boss 8'de Pixellab ile gelir).
// bossFx yalnızca ekranda yaşar, kayda girmez: { kind, t0, session } ve oturum geçişi şeridi { text, t0 }
const BOSSFX_MS = { attack: 4000, repelled: 8000, fled: 7000, killed: 9000 }, BOSS_BANNER_MS = 11000;
let bossFx = null, bossBanner = null;
function startBossFx(kind, session, now = Date.now()) {
  bossFx = { kind, t0: now, session };
  if (kind === "killed") bossBanner = { t0: now, text: `Oturum ${session} tamamlandı! Yeni yaratık: ${BOSS.names[Math.min(BOSS.names.length - 1, session)] || "bilinmeyen"}`, sub: "Savaşın izleri çiftlikte kaldı: yeniden kur ve yükselt" };
}
const BOSS_ART = [{ img: "kraken", water: 86 }, { img: "yengec", water: 84 }]; // 192x96 Pixellab görselleri, su çizgisi satırı
// Saldırı duruşu (q 0..1): hazırlık, hamle, toparlanma; görsel su çizgisi etrafında esner/döner. Kraken doğrulup çarpar, yengeç yan yan gidip kıskaç çırpar.
function bossPose(session, q) {
  const k = (a, b) => Math.min(1, Math.max(0, (q - a) / (b - a))), w = k(0, 0.3), h = k(0.3, 0.5), r = k(0.5, 1), a = w * (1 - h), m = h * (1 - r) * (1 - r); // a: hazırlık, m: hamle
  if (session === 0) return { dx: 0, dy: -8 * a + 22 * m, sx: 1 - 0.04 * a + 0.29 * m, sy: 1 + 0.08 * a - 0.38 * m, rot: 0 };
  return { dx: Math.sin(q * 30) * 4 * a + 14 * m, dy: 8 * m, sx: 1 + 0.18 * m, sy: 1 - 0.1 * m, rot: Math.sin(q * 40) * 0.1 * k(0.25, 0.75) * (1 - r) };
}
function bossCreature(session, x, y, wob, tint, scale = 0.6, pose = null) { // session 0: kraken, 1: yengeç (Pixellab); (x,y) gövde merkezi; scale yalnız görselli yaratık; pose bossPose çıktısı
  const g = ctx, art = BOSS_ART[session], im = art && images[art.img];
  if (im && ready(im)) { // dev yaratık: dokunaçlar/kıskaçlar kumsala ve çiftliğin üst kenarına taşar
    const w = Math.round(192 * scale), h = Math.round(96 * scale), wy = y + 14;
    g.save();
    if (pose) { g.translate(x + pose.dx, wy + pose.dy); g.rotate(pose.rot); g.scale(pose.sx, pose.sy); g.translate(-x, -wy); }
    g.drawImage(im, 0, 0, 192, 96, x - (w >> 1), wy - Math.round(art.water * scale) + Math.round(Math.sin(wob * 2) * 1.5), w, h);
    g.restore();
  } else if (session === 0) {
    g.fillStyle = tint || "#7b4a9e"; g.fillRect(x - 10, y - 12, 20, 14); g.fillRect(x - 7, y - 15, 14, 4);
    g.fillStyle = "#fff"; g.fillRect(x - 6, y - 8, 4, 4); g.fillRect(x + 2, y - 8, 4, 4); g.fillStyle = "#222"; g.fillRect(x - 5, y - 7, 2, 2); g.fillRect(x + 3, y - 7, 2, 2);
    g.fillStyle = tint || "#6a3d8a"; for (let k = 0; k < 5; k++) { const tx = x - 10 + k * 5, sw = Math.round(Math.sin(wob * 6 + k) * 2); g.fillRect(tx + sw, y + 2, 3, 6); g.fillRect(tx + sw * 2, y + 8, 3, 3); }
  } else {
    g.fillStyle = tint || "#c0392b"; g.fillRect(x - 11, y - 8, 22, 12); g.fillRect(x - 15, y - 12 + Math.round(Math.sin(wob * 5) * 2), 6, 6); g.fillRect(x + 9, y - 12 + Math.round(Math.cos(wob * 5) * 2), 6, 6);
    g.fillStyle = "#fff"; g.fillRect(x - 5, y - 11, 3, 4); g.fillRect(x + 2, y - 11, 3, 4); g.fillStyle = "#222"; g.fillRect(x - 4, y - 10, 1, 2); g.fillRect(x + 3, y - 10, 1, 2);
    g.fillStyle = tint || "#a93226"; for (let k = 0; k < 3; k++) { g.fillRect(x - 14 + k * 2, y + 4 + k, 2, 4); g.fillRect(x + 12 - k * 2, y + 4 + k, 2, 4); }
  }
}
function bossHero(x, y, swing, tier) { // kumsaldaki hero; swing 0..1 kılıç darbesi
  const g = ctx, im = images[tier > 1 ? "hero2" : "hero1"];
  if (ready(im)) { // Pixellab hero (48x48, sağa bakar): darbede öne eğilir
    g.save(); g.translate(x + Math.round(swing * 5), y + 6); g.rotate(swing * 0.3); g.drawImage(im, 0, 0, 48, 48, -24, -46, 48, 48); g.restore();
    return;
  }
  g.fillStyle = tier > 1 ? "#ffd54f" : "#90a4ae"; g.fillRect(x - 3, y - 12, 6, 6); g.fillStyle = "#e0b894"; g.fillRect(x - 2, y - 15, 4, 4);
  g.fillStyle = tier > 1 ? "#b71c1c" : "#37474f"; g.fillRect(x - 3, y - 6, 6, 8); g.fillRect(x - 3, y + 2, 2, 4); g.fillRect(x + 1, y + 2, 2, 4);
  g.fillStyle = "#eceff1"; const sx = x + 3 + Math.round(swing * 4), sy = y - 14 + Math.round(swing * 8); g.fillRect(sx, sy, 2, 9); g.fillRect(sx - 1, sy + 8, 4, 1);
}
function drawBossScene(now = Date.now()) {
  if (overlay.open) return;
  const bs = state.boss, g = ctx, cx = Math.round(PLAY.x + PLAY.w * 0.6), shore = SEA.h - 8, ses = Math.min(1, bs.session - 1);
  let fx = bossFx;
  if (fx && now - fx.t0 > BOSSFX_MS[fx.kind]) fx = bossFx = null;
  const wob = now / 1000;
  g.save(); g.beginPath(); g.rect(SEA.x, SEA.y, SEA.w, SEA.h + 56); g.clip(); // dev yaratık kumsalın altına taşar
  if (fx) {
    const p = (now - fx.t0) / BOSSFX_MS[fx.kind], cs = Math.min(1, fx.kind === "killed" ? fx.session - 1 : ses), hit = [0.12, 0.27, 0.42, 0.57, 0.72, 0.85];
    const shake = fx.kind === "attack" ? 0 : Math.round(Math.sin(now / 40) * 2 * (hit.some((h) => Math.abs(p - h) < 0.06) ? 1 : 0));
    if (fx.kind === "attack") { // yaratık öne atılır, ekran kızarır
      bossCreature(cs, cx, shore - 4, wob, p > 0.3 && p < 0.7 ? "#ff5252" : null, 0.7, bossPose(cs, p));
      g.fillStyle = `rgba(200,30,30,${0.3 * Math.sin(p * Math.PI)})`; g.fillRect(SEA.x, SEA.y, SEA.w, SEA.h);
      if (p > 0.45 && p < 0.85) { const t = (p - 0.45) / 0.4; g.fillStyle = cs === 0 ? "#cfe8f5" : "#f1d9a0"; for (let i = 0; i < 12; i++) { const a = Math.PI * (0.1 + 0.8 * i / 11), d = 6 + t * 30 * (0.6 + (i % 3) * 0.25); g.fillRect(Math.round(cx + Math.cos(a) * d * 1.6 * (i % 2 ? 1 : -1)), Math.round(shore + 10 - Math.sin(a) * d * 0.8 + t * t * 14), 2, 2); } } // çarpma sıçrantısı
    } else {
      const tier = fx.kind === "fled" ? 1 : 1 + (fx.kind === "killed" && fx.session > 1 ? 1 : 0);
      const heroX = fx.kind === "fled" && p > 0.6 ? cx - 66 - Math.round((p - 0.6) * 120) : cx - 66; // eski hero kaçar
      bossHero(heroX, shore, hit.some((h) => p > h && p < h + 0.1) ? 1 : 0, tier);
      let cy = shore - 4, alpha = 1;
      if (fx.kind === "repelled" && p > 0.7) cy += Math.round((p - 0.7) * 80); // darbelerden sonra denize çekilir
      if (fx.kind === "killed" && p > 0.7) { alpha = 1 - (p - 0.7) / 0.3; cy -= Math.round((p - 0.7) * 30); } // ölür, silinir
      g.globalAlpha = Math.max(0, alpha);
      bossCreature(cs, cx + shake, cy, wob, fx.kind === "fled" ? "#8e2a2a" : null, 0.6, fx.kind === "fled" && p > 0.3 && p < 0.7 ? bossPose(cs, (p - 0.3) / 0.4) : null); // hero'yu yenerken yaratık hamle yapar
      g.globalAlpha = 1;
      if (fx.kind !== "fled") for (const h of hit) if (p > h && p < h + 0.1) { g.fillStyle = "#fff"; for (let k = 0; k < 8; k++) g.fillRect(cx - 12 + k * 3, shore - 14 + k * 2, 3, 1); }
    }
  } else if (bossDemand()) bossCreature(ses, cx, shore - 4 + Math.round(Math.sin(wob * 2) * 1.5), wob); // istek aşamasında yaratık denizde bekler
  g.restore();
  if (bossBanner) { // oturum geçişi şeridi
    const k = now - bossBanner.t0;
    if (k > BOSS_BANNER_MS) bossBanner = null;
    else {
      const a = Math.min(1, k / 300, (BOSS_BANNER_MS - k) / 500), bw = 226, bx = Math.round(PLAY.x + (PLAY.w - bw) / 2), by = PLAY.y + 60;
      g.globalAlpha = a; g.fillStyle = "rgba(20,12,6,0.88)"; g.fillRect(bx, by, bw, 34); g.fillStyle = "#ffd54f"; g.fillRect(bx, by, bw, 2);
      g.font = "9px monospace"; g.textAlign = "center"; g.fillText(bossBanner.text, bx + bw / 2, by + 15, bw - 8); g.fillStyle = "#cdbf9d"; g.font = "8px monospace"; g.fillText(bossBanner.sub, bx + bw / 2, by + 27, bw - 8); g.textAlign = "left"; g.globalAlpha = 1;
    }
  }
}
