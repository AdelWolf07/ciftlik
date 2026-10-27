// Yaratık (boss) arayüzü: üstte geri sayım rozeti ve istek/teslim penceresi. Mantık farm.js'te (state.boss, tickBoss, deliverBoss). Tasarım: BOSS.md
const BOSS_BOX = { x: 48, y: 28, w: 288, h: 150 };
const BOSS_CLOSE = { x: BOSS_BOX.x + BOSS_BOX.w - 20, y: BOSS_BOX.y + 3, w: 16, h: 16 };
const BOSS_DELIVER = { x: 0, y: 0, w: 96, h: 26 };
const BOSS_HIRE = { x: 0, y: 0, w: 100, h: 26 };
let bossOpen = false;
const bossFmt = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`;
const bossDemand = () => state.boss.phase === "demand" && !!state.boss.req;
function toggleBoss() { bossOpen = !bossOpen; }
function layoutBoss() {
  const tall = LAYOUT.mode === "tall";
  Object.assign(BOSS_BOX, { x: tall ? 2 : 48, w: tall ? 268 : 288, y: tall ? 62 : 28, h: tall ? 214 : 200 });
  Object.assign(BOSS_CLOSE, tall ? { x: BOSS_BOX.x + BOSS_BOX.w - 32, y: BOSS_BOX.y + 1, w: 30, h: 22 } : { x: BOSS_BOX.x + BOSS_BOX.w - 20, y: BOSS_BOX.y + 3, w: 16, h: 16 });
  Object.assign(BOSS_HIRE, { x: BOSS_BOX.x + 8, y: BOSS_BOX.y + BOSS_BOX.h - (tall ? 84 : 70), w: 100, h: tall ? 34 : 26 });
  Object.assign(BOSS_DELIVER, { x: BOSS_BOX.x + BOSS_BOX.w - 108, y: BOSS_BOX.y + BOSS_BOX.h - (tall ? 42 : 34), w: 100, h: tall ? 34 : 26 });
}
// Üstte sürekli görünen geri sayım rozeti (oyun alanının sağ üstü); rozete tıklayınca pencere açılır
function bossChipRect() {
  if (overlay.open) return null;
  const b = state.boss, demand = bossDemand(), text = `${bossName(state)} ${bossFmt(b.clock)}`;
  ctx.font = "8px monospace";
  const w = Math.ceil(ctx.measureText(text).width) + 10;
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
  if (!demand) {
    ctx.fillStyle = "#cdbfa8"; ctx.fillText(`Denizde bir gölge var. Ortaya çıkmasına ${bossFmt(bs.clock)} kaldı.`, b.x + 8, b.y + 40, b.w - 16);
    ctx.fillStyle = "#8a7d68"; ctx.fillText("Çıkınca mal isteyecek. Hazır olmazsan çiftliğe saldırır.", b.x + 8, b.y + 56, b.w - 16);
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
  const bt = pickButton([{ ...BOSS_CLOSE, close: true }, { ...BOSS_DELIVER, deliver: true }, { ...BOSS_HIRE, hire: true }], x, y);
  if (bt && bt.close) bossOpen = false;
  else if (bt && bt.hire) {
    if (!heroWanted(state)) return true;
    if (hireHero(state)) { sfx("order"); notify("Hero kiralandı: yaratık saldırınca vuracak", 3000); saveGame(state); } else notify(`Hero için ${formatNumber(heroFee(state))} para gerek`, 1500);
  } else if (bt && bt.deliver) {
    if (!bossDemand()) return true;
    if (deliverBoss(state)) { sfx("order"); notify(bossShortfall(state) === 0 ? "İstek tamam! Yaratık memnun" : `Eksik teslim: yaratık sinirli (%${Math.round(bossShortfall(state) * 100)} eksik)`, 2500); saveGame(state); }
    else notify("Teslim edilecek mal yok", 1200);
  } else if (!hit(BOSS_BOX, x, y)) bossOpen = false;
  return true;
}
