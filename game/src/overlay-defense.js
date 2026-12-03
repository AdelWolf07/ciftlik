// Önlem sekmesi (K62, T88): hava tahmini, korunma özeti, önlem kartları (simge, seviye çubuğu, "korur" etiketleri) ve son 3 olayın sonucu.
// Olay günlüğü oturumludur (kaydedilmez): olay başlarken önlemsiz çarpan (raw) ile gerçek çarpan (eff) saklanır.
const defLog = [];
function defLogPush(st, type) {
  const t = WEATHER.types[type];
  if (!t) return;
  defLog.unshift({ type, raw: t.mult, eff: weatherMult(st), defended: !!t.defense && t.mult < 1 });
  defLog.length = Math.min(defLog.length, 3);
}
const DEF_ICON = { cover: "cover", scarecrow: "scarecrow", well: "well" };
const DEF_PITCH = () => (LAYOUT.mode === "tall" ? 52 : 40);
const ovDefenseRow = (i) => ({ x: OV.x + 8, y: OV.y + 50 + i * DEF_PITCH(), w: OV.w - 16, h: DEF_PITCH() - 3 });
const ovDefenseBtn = (i) => { const r = ovDefenseRow(i), tall = LAYOUT.mode === "tall", h = tall ? 34 : 24; return { x: r.x + r.w - OV_WIDE.btn - 4, y: r.y + Math.round((r.h - h) / 2), w: OV_WIDE.btn, h }; };
// T101: çubuk ve özet için dokunma/üzerine gelme ipucu alanları (hud.js hintAreas)
const defHintAreas = () => { const out = [], sum = defSummary(state); DEFENSE_ORDER.forEach((id, i) => { const r = ovDefenseRow(i), { lv, max } = defLevels(state, id), tx = r.x + 38; out.push({ x: tx, y: r.y + 14, w: ovDefenseBtn(i).x - tx - 6, h: 12, text: `${DEFENSES[id].name}: dolu çubuk = aldığın seviye (${lv}/${max}); her eksik seviye olay kaybını %${Math.round(DEFENSE.perLevel * 100)} artırır` }); }); out.push({ x: OV.x + 8, y: OV.y + 8, w: OV.w - 16, h: LAYOUT.mode === "tall" ? 36 : 34, text: `Korunma: ${sum.have}/${sum.all} önlem seviyesi alındı${sum.ready ? ", hepsi hazır" : ", eksikler olay gelirse kayıp yaratır"}` }); return out; };
const defX = (v) => "x" + String(+v.toFixed(2)).replace(".", ",");
const defLevels = (st, id) => ({ lv: st.defenses[id] || 0, max: DEFENSES[id].costs.length });
// Hangi olaylara karşı: WEATHER.types içindeki defense alanından
const defGuards = (id) => Object.keys(WEATHER.types).filter((k) => WEATHER.types[k].defense === id).map((k) => WEATHER.types[k].name);
function defSummary(st) {
  let have = 0, all = 0;
  for (const id of DEFENSE_ORDER) { const d = defLevels(st, id); have += d.lv; all += d.max; }
  return { have, all, ready: have >= all };
}
function defForecast(st) {
  const w = weatherNow();
  if (w) return { now: true, name: WEATHER.types[w.type].name, left: Math.ceil(w.left), mult: weatherMult(st) };
  if (st.farmers < 1 || st.seasonClock < WEATHER.minStart) return { none: true };
  return { clock: Math.max(0, Math.ceil(st.weatherClock)) };
}
function drawDefenseTab() {
  const tall = LAYOUT.mode === "tall", x = OV.x + 8, w = OV.w - 16, sum = defSummary(state), fc = defForecast(state);
  // tahmin ve korunma özeti
  const top = { x, y: OV.y + 8, w, h: tall ? 36 : 34 };
  ctx.fillStyle = "#4d3a25"; ctx.fillRect(top.x, top.y, top.w, top.h);
  ctx.textAlign = "left"; ctx.fillStyle = "#fff";
  const head = fc.now ? `Şimdi: ${fc.name} ${defX(fc.mult)}, ${fc.left} sn` : fc.clock !== undefined ? `Sonraki hava olayı ~${mmss(fc.clock)}` : "Hava olayları henüz başlamadı";
  ctx.fillText(head, top.x + 8, top.y + 14, top.w - 70);
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(fc.none ? "İlk çiftçi ve 8. dakikadan sonra başlar" : "Olayın türü önceden bilinmez; önlem hepsine hazırlar", top.x + 8, top.y + top.h - 8, top.w - 70);
  const chip = { x: top.x + top.w - 58, y: top.y + 5, w: 52, h: top.h - 10 };
  ctx.fillStyle = sum.ready ? "#2e7d32" : sum.have ? "#a77a00" : "#5a2a2a"; ctx.fillRect(chip.x, chip.y, chip.w, chip.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(sum.ready ? "✓ Hazır" : "Korunma", chip.x + chip.w / 2, chip.y + 11, chip.w - 4); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText(`${sum.have}/${sum.all} önlem`, chip.x + chip.w / 2, chip.y + chip.h - 4, chip.w - 4); ctx.textAlign = "left";
  // önlem kartları
  DEFENSE_ORDER.forEach((id, i) => {
    const r = ovDefenseRow(i), b = ovDefenseBtn(i), d = DEFENSES[id], { lv, max } = defLevels(state, id), cost = defenseCost(state, id), full = lv >= max, tx = r.x + 38, tw = b.x - tx - 6;
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = full ? "#2e5d34" : "#33261a"; ctx.fillRect(r.x + 4, r.y + 5, 28, 28);
    drawIconSized(DEF_ICON[id], r.x + 6, r.y + 7, 24);
    if (full) { ctx.fillStyle = "#8bc34a"; ctx.fillRect(r.x + 22, r.y + 26, 10, 7); ctx.fillStyle = "#1c3a1f"; ctx.fillText("✓", r.x + 24, r.y + 32); }
    ctx.fillStyle = "#fff"; ctx.fillText(d.name, tx, r.y + 12, tw * 0.55);
    const guards = defGuards(id).join(" · "); ctx.fillStyle = "#ffe082"; ctx.textAlign = "right"; ctx.fillText(guards ? "korur: " + guards : "", tx + tw, r.y + 12, tw * 0.45); ctx.textAlign = "left";
    const bw = Math.floor((tw - 4 * (max - 1)) / max);
    for (let k = 0; k < max; k++) { ctx.fillStyle = k < lv ? "#4caf50" : "#2a1f14"; ctx.fillRect(tx + k * (bw + 4), r.y + 17, bw, 6); }
    ctx.fillStyle = "#cdbb9a"; // T101: sade cümleler (kısaltma yok); dar satırda tek, dikeyde iki satır
    const loss = Math.round(DEFENSE.perLevel * 100), cy = r.y + (r.h > 40 ? 33 : r.h - 6);
    if (r.h > 40) { ctx.fillText(full ? `Seviye ${lv}/${max} (tam)` : `Seviye ${lv}/${max}`, tx, cy, tw); ctx.fillText(full ? `Olay ceza yerine bonus verir (${defX(DEFENSE.readyBonus)})` : `Olayda kayıp: %${loss} (her eksik seviye)`, tx, cy + 11, tw); }
    else ctx.fillText(full ? `Seviye ${lv}/${max} · olayda bonus ${defX(DEFENSE.readyBonus)}` : `Seviye ${lv}/${max} · eksik başına %${loss} kayıp`, tx, cy, tw);
    drawBuyBtn(b, cost === Infinity ? "Maks" : `Al ${formatNumber(cost)}`, state.money >= cost, cost === Infinity, cost - state.money);
  });
  // son 3 olay
  const ly = OV.y + 50 + DEFENSE_ORDER.length * DEF_PITCH() + 4, lp = tall ? 16 : 13;
  ctx.fillStyle = "#cdbb9a"; ctx.fillText("Son olaylar (bu oturum)", x, ly + 8, w);
  if (!defLog.length) { ctx.fillStyle = "#8a7d68"; ctx.fillText("Hava olayı yok: önlemleri önceden al", x + 4, ly + 8 + lp, w - 8); return; }
  defLog.forEach((e, i) => {
    const y = ly + 8 + (i + 1) * lp, t = WEATHER.types[e.type], good = e.eff >= 1, gain = e.defended ? e.eff - e.raw : 0;
    ctx.fillStyle = good ? "#a5d6a7" : "#ef9a9a"; ctx.fillRect(x + 2, y - 6, 4, 6);
    ctx.fillStyle = "#fff"; ctx.fillText(t.name, x + 10, y, w * 0.28);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(e.defended ? `${defX(e.raw)} yerine ${defX(e.eff)}` : defX(e.eff), x + 10 + w * 0.3, y, w * 0.34);
    ctx.fillStyle = gain > 0.005 ? "#a5d6a7" : "#8a7d68"; ctx.textAlign = "right"; ctx.fillText(gain > 0.005 ? `önlem +${Math.round(gain * 100)}%` : e.defended ? "önlem yok" : "önlemsiz olay", x + w - 2, y, w * 0.34); ctx.textAlign = "left";
  });
}
