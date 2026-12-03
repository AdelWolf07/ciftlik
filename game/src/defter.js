// T114: Çiftlik Defteri sekmesi (İlerleme grubu): günlük giriş (7 günlük döngü) ve haftalık sezon etkinliği (3 kademe, ödül kendiliğinden verilir).
// Veri sözleşmesi (K102, src/farm.js): dailyInfo(state) -> { claimable, streak, next, money, shard }, claimDaily(state) -> bilgi | null, state.daily.shards (0..3);
// weeklyInfo(state) -> { name, desc, left, tiers: [{ target, progress, done, money }] }. Gün k ödülü: DAILY.rewards[k - 1] çarpanı (7. gün: Altın Tohum parçası).
const DEFTER_TAB = 11;
const defterOn = () => typeof dailyInfo === "function" && typeof weeklyInfo === "function";
const defterDaily = () => (defterOn() ? dailyInfo(state) : null);
const defterWeekly = () => (defterOn() ? weeklyInfo(state) : null);
const defterBadge = () => { const d = defterDaily(); return d && d.claimable ? 1 : 0; };
// Gün k hücresi: 7. günde parça, diğerlerinde para (bugünkü taban x çarpan)
function defterReward(k) { const m = DAILY.rewards[k - 1]; return k === DAILY.shardDay ? { label: "1 parça", shard: true } : { label: formatNumber(Math.floor(rebirthMinSold(state) * DAILY.moneyShare * m)), shard: false }; }


// Yerleşim: günlük bölüm (başlık, 7 hücre, düğme), haftalık bölüm (başlık, ad, açıklama, 3 kademe çubuğu)
function defterGeo() {
  const tall = OV_TAB.tall, x = OV.x + 8, w = OV.w - 16, gap = tall ? 2 : 3, cw = (w - 6 * gap) / 7, ch = tall ? 46 : 38;
  const y1 = OV.y + (tall ? 8 : 6), cellY = y1 + (tall ? 14 : 12), btnH = tall ? 28 : 16, btnY = cellY + ch + 4;
  const y2 = btnY + btnH + (tall ? 16 : 12), rowH = tall ? 20 : 14, tierY = y2 + (tall ? 36 : 26);
  return { tall, x, w, y1, cw, ch, gap, cellY, cell: (i) => ({ x: x + i * (cw + gap), y: cellY, w: cw, h: ch }), btn: { x, y: btnY, w, h: btnH }, y2, rowH, tierY };
}
const defterTime = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d > 0 ? `${d} g ${h} sa` : h > 0 ? `${h} sa ${m % 60} dk` : `${m} dk`; };
function drawDefterTab() {
  const g = defterGeo(), d = defterDaily(), wk = defterWeekly(), fs = g.tall ? 9 : 8, motion = !motionOff();
  ctx.textAlign = "left";
  if (d) {
    const today = d.claimable ? d.next : d.streak, shards = (state.daily && state.daily.shards) || 0;
    ctx.font = `${g.tall ? 10 : 9}px monospace`; ctx.fillStyle = "#ffd54f"; ctx.fillText("Günlük giriş", g.x, g.y1 + 8);
    ctx.textAlign = "right"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Seri: ${d.streak} gün · parça ${shards}/${DAILY.shardsPerSeed}`, g.x + g.w, g.y1 + 8); ctx.textAlign = "left";
    for (let k = 1; k <= 7; k++) {
      const c = g.cell(k - 1), done = k < today || (k === today && !d.claimable), cur = k === today && d.claimable, r = defterReward(k);
      ctx.fillStyle = cur ? "#8a6d1f" : done ? "#2c4a2c" : "#3b3b3b"; ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = cur ? "#ffd54f" : "#1d1d1d"; ctx.lineWidth = cur ? 2 : 1;
      if (cur && motion) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(Date.now() / 260);
      ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1); ctx.globalAlpha = 1;
      ctx.font = `${fs}px monospace`; ctx.textAlign = "center"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(`${k}.`, c.x + c.w / 2, c.y + fs + 1);
      ctx.fillStyle = r.shard ? "#e8c8ff" : "#fff"; ctx.fillText(r.label, c.x + c.w / 2, c.y + c.h / 2 + 4, c.w - 2);
      if (DAILY.recipes[k] && !done) { ctx.font = `${fs - 1}px monospace`; ctx.fillStyle = "#9be7a0"; ctx.fillText("+tarif", c.x + c.w / 2, c.y + c.h / 2 + (g.tall ? 17 : 13), c.w - 2); ctx.font = `${fs}px monospace`; }
      if (done) { ctx.fillStyle = "#2e7d32"; ctx.fillRect(c.x + c.w / 2 - 5, c.y + c.h - 11, 10, 9); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(c.x + c.w / 2 - 3, c.y + c.h - 6.5); ctx.lineTo(c.x + c.w / 2 - 1, c.y + c.h - 4); ctx.lineTo(c.x + c.w / 2 + 3, c.y + c.h - 9); ctx.stroke(); }
      ctx.textAlign = "left";
    }
    ovBtn(g.btn, d.claimable ? `Bugünkü ödülü al: ${defterReward(d.next).label}` : "Bugün alındı, yarın yine gel", d.claimable ? "ok" : "off");
  }
  if (wk) {
    ctx.font = `${g.tall ? 10 : 9}px monospace`; ctx.fillStyle = "#ffd54f"; ctx.fillText("Haftalık etkinlik", g.x, g.y2);
    ctx.textAlign = "right"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Kalan: ${defterTime(wk.left)}`, g.x + g.w, g.y2); ctx.textAlign = "left";
    ctx.font = `${fs + 1}px monospace`; ctx.fillStyle = "#fff"; ctx.fillText(wk.name, g.x, g.y2 + (g.tall ? 13 : 11), g.w);
    ctx.fillStyle = "#cdbb9a"; ctx.font = `${fs}px monospace`; ctx.fillText(wk.desc, g.x, g.y2 + (g.tall ? 25 : 21), g.w);
    wk.tiers.forEach((t, i) => {
      const y = g.tierY + i * g.rowH, bw = g.w - 78, p = Math.min(1, t.target ? t.progress / t.target : 0), bh = g.tall ? 12 : 9;
      ctx.fillStyle = "#cdbb9a"; ctx.font = `${fs}px monospace`; ctx.fillText(`${i + 1}. kademe`, g.x, y + bh - 1);
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(g.x + 50, y, bw, bh); ctx.fillStyle = t.done ? "#ffd54f" : "#4caf50"; ctx.fillRect(g.x + 50, y, Math.round(bw * p), bh);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(`${formatNumber(Math.min(t.progress, t.target))}/${formatNumber(t.target)}`, g.x + 50 + bw / 2, y + bh - 1, bw - 2);
      ctx.textAlign = "right"; ctx.fillStyle = t.done ? "#8bc34a" : "#ffd54f"; ctx.fillText(t.done ? "alındı" : formatNumber(t.money), g.x + g.w, y + bh - 1); ctx.textAlign = "left";
    });
    ctx.fillStyle = "#9a8c70"; ctx.font = `${fs - 1}px monospace`; ctx.fillText("Ödüller hedef dolunca kendiliğinden verilir", g.x, g.tierY + 3 * g.rowH + 4, g.w);
  }
  if (!d && !wk) { ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a"; ctx.fillText("Defter boş.", g.x, g.y1 + 12); }
}
function defterClick(x, y) {
  const g = defterGeo(), d = defterDaily();
  if (d && d.claimable && pickButton([{ ...g.btn }], x, y)) { const r = claimDaily(state); if (r) { sfx("order"); const recOk = r.recipeNew && (r.recipe !== "smith" || CONFIG.mineEnabled); notify(recOk ? `Günlük ödül alındı. Yeni tarif: ${r.recipe === "smith" ? "Usta dövme (Maden köyü demircisi)" : EVOLVED[r.recipe].name}` : "Günlük ödül alındı", recOk ? 3500 : 1800); } }
}
const defterTargets = () => [{ name: "günlük ödül", rect: defterGeo().btn, min: 16 }];
// Açılışta (oyun başına bir kez, karşılama/öğretici/çevrimdışı rapor kapandıktan sonra) ödül varsa Defter açılır; otomasyon (webdriver) altında açılmaz
let defterAutoDone = false;
function defterAutoOpen(force) {
  if (defterAutoDone || !defterOn() || (!force && typeof navigator !== "undefined" && navigator.webdriver)) return;
  if (overlay.open || setOpen || achOpen || ordOpen || traderOpen || awayReport || welcomeShown() || tutorialShowing()) return;
  defterAutoDone = true;
  if (defterBadge() > 0) { overlay.open = true; ovSetTab(DEFTER_TAB); }
}
