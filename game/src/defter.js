// T114: Çiftlik Defteri sekmesi (İlerleme grubu): günlük giriş serisi (7 gün) ve haftalık sezon etkinliği. Sekme, K98/K99 verisi yoksa görünmez.
// Veri sözleşmesi (NOTES.md T114): dailyInfo() -> { streak, claimedToday, rewards: [{ day, kind, amount, label }], nextDay }, dailyClaim() -> { ok, reward };
// weeklyInfo() -> { name, endsAt, remainingMs, goal, progress, claimed, done, reward: { kind, amount, label } }, weeklyClaim() -> { ok, reward }.
// nextDay: bugün alınacak (alındıysa yarın alınacak) gün; bugünün hücresi claimedToday ? nextDay - 1 : nextDay.
const DEFTER_TAB = 11;
const defterOn = () => typeof dailyInfo === "function" || typeof weeklyInfo === "function";
const defterDaily = () => (typeof dailyInfo === "function" ? dailyInfo() : null);
const defterWeekly = () => (typeof weeklyInfo === "function" ? weeklyInfo() : null);
const defterBadge = () => { const d = defterDaily(), w = defterWeekly(); return (d && !d.claimedToday ? 1 : 0) + (w && w.done && !w.claimed ? 1 : 0); };
function defterToday(d) { const n = d.nextDay || 1, t = d.claimedToday ? n - 1 : n; return t < 1 ? 7 : t; }

// Yerleşim: günlük bölüm (başlık, 7 hücre, düğme), haftalık bölüm (başlık, ad+süre, ilerleme çubuğu, ödül+düğme)
function defterGeo() {
  const tall = OV_TAB.tall, x = OV.x + 8, w = OV.w - 16, gap = tall ? 2 : 3, cw = (w - 6 * gap) / 7, ch = tall ? 46 : 38;
  const y1 = OV.y + (tall ? 8 : 6), cellY = y1 + (tall ? 14 : 12), btnH = tall ? 28 : 16, btnY = cellY + ch + 4;
  const y2 = btnY + btnH + (tall ? 14 : 10), barY = y2 + (tall ? 28 : 22), barH = tall ? 10 : 8, btn2Y = barY + barH + 4;
  return { tall, x, w, y1, cw, ch, gap, cellY, cell: (i) => ({ x: x + i * (cw + gap), y: cellY, w: cw, h: ch }), btn: { x, y: btnY, w, h: btnH }, y2, barY, barH, btn2: { x, y: btn2Y, w, h: btnH } };
}
const defterTime = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d > 0 ? `${d} g ${h} sa` : h > 0 ? `${h} sa ${m % 60} dk` : `${m} dk`; };
function drawDefterTab() {
  const g = defterGeo(), d = defterDaily(), wk = defterWeekly(), fs = g.tall ? 9 : 8, motion = !motionOff();
  ctx.textAlign = "left";
  if (d) {
    ctx.font = `${g.tall ? 10 : 9}px monospace`; ctx.fillStyle = "#ffd54f"; ctx.fillText("Günlük giriş", g.x, g.y1 + 8);
    ctx.textAlign = "right"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Seri: ${d.streak} gün`, g.x + g.w, g.y1 + 8); ctx.textAlign = "left";
    const today = defterToday(d);
    d.rewards.slice(0, 7).forEach((r, i) => {
      const c = g.cell(i), done = r.day < today || (r.day === today && d.claimedToday), cur = r.day === today && !d.claimedToday;
      ctx.fillStyle = cur ? "#8a6d1f" : done ? "#2c4a2c" : "#3b3b3b"; ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = cur ? "#ffd54f" : "#1d1d1d"; ctx.lineWidth = cur ? 2 : 1;
      if (cur && motion) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(Date.now() / 260);
      ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1); ctx.globalAlpha = 1;
      ctx.font = `${fs}px monospace`; ctx.textAlign = "center"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(`${r.day}.`, c.x + c.w / 2, c.y + fs + 1);
      ctx.fillStyle = "#fff"; ctx.fillText(r.label, c.x + c.w / 2, c.y + c.h / 2 + 4, c.w - 2);
      if (done) { ctx.fillStyle = "#2e7d32"; ctx.fillRect(c.x + c.w / 2 - 5, c.y + c.h - 11, 10, 9); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(c.x + c.w / 2 - 3, c.y + c.h - 6.5); ctx.lineTo(c.x + c.w / 2 - 1, c.y + c.h - 4); ctx.lineTo(c.x + c.w / 2 + 3, c.y + c.h - 9); ctx.stroke(); }
      ctx.textAlign = "left";
    });
    ovBtn(g.btn, d.claimedToday ? "Bugün alındı, yarın yine gel" : `Bugünkü ödülü al: ${d.rewards[today - 1] ? d.rewards[today - 1].label : ""}`, d.claimedToday ? "off" : "ok");
  }
  if (wk) {
    ctx.font = `${g.tall ? 10 : 9}px monospace`; ctx.fillStyle = "#ffd54f"; ctx.fillText("Haftalık etkinlik", g.x, g.y2);
    ctx.textAlign = "right"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(wk.claimed ? "alındı" : defterTime(wk.remainingMs), g.x + g.w, g.y2); ctx.textAlign = "left";
    ctx.font = `${fs + 1}px monospace`; ctx.fillStyle = "#fff"; ctx.fillText(wk.name, g.x, g.y2 + (g.tall ? 14 : 12), g.w);
    ctx.fillStyle = "#cdbb9a"; ctx.font = `${fs}px monospace`; ctx.fillText(`Ödül: ${wk.reward ? wk.reward.label : ""}`, g.x, g.y2 + (g.tall ? 26 : 21), g.w - 60);
    const p = Math.min(1, wk.goal ? wk.progress / wk.goal : 0);
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(g.x, g.barY, g.w, g.barH); ctx.fillStyle = wk.done ? "#ffd54f" : "#4caf50"; ctx.fillRect(g.x, g.barY, Math.round(g.w * p), g.barH);
    ctx.textAlign = "right"; ctx.fillStyle = "#fff"; ctx.fillText(`${formatNumber(Math.min(wk.progress, wk.goal))}/${formatNumber(wk.goal)}`, g.x + g.w, g.y2 + (g.tall ? 26 : 21)); ctx.textAlign = "left";
    ovBtn(g.btn2, wk.claimed ? "Ödül alındı" : wk.done ? "Ödülü al" : "Hedefi tamamla", wk.done && !wk.claimed ? "ok" : "off");
  }
  if (!d && !wk) { ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a"; ctx.fillText("Defter boş.", g.x, g.y1 + 12); }
}
function defterClick(x, y) {
  const g = defterGeo(), d = defterDaily(), wk = defterWeekly(), list = [];
  if (d && !d.claimedToday) list.push({ ...g.btn, run: () => { const r = dailyClaim(); if (r && r.ok) { sfx("order"); notify(`Günlük ödül: ${r.reward.label}`, 1800); } } });
  if (wk && wk.done && !wk.claimed) list.push({ ...g.btn2, run: () => { const r = weeklyClaim(); if (r && r.ok) { sfx("order"); notify(`Etkinlik ödülü: ${r.reward.label}`, 1800); } } });
  const b = pickButton(list, x, y); if (b) b.run();
}
const defterTargets = () => { const g = defterGeo(); return [{ name: "günlük ödül", rect: g.btn, min: 16 }, { name: "etkinlik ödülü", rect: g.btn2, min: 16 }]; };
// Açılışta (oyun başına bir kez, karşılama/öğretici/çevrimdışı rapor kapandıktan sonra) ödül varsa Defter açılır; otomasyon (webdriver) altında açılmaz
let defterAutoDone = false;
function defterAutoOpen(force) {
  if (defterAutoDone || !defterOn() || (!force && typeof navigator !== "undefined" && navigator.webdriver)) return;
  if (overlay.open || setOpen || achOpen || ordOpen || traderOpen || awayReport || welcomeShown() || tutorialShowing()) return;
  defterAutoDone = true;
  if (defterBadge() > 0) { overlay.open = true; ovSetTab(DEFTER_TAB); }
}
