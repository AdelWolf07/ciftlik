// Pencere 2/4 (K49): Yardımcı, Bahçe, Görevler, Çiftlik ve kalıcı yükseltme sekmeleri.
// Elle saklanmış olsa da tek ürün satılabilir mi (tavuk yemi payı hariç)
const sellableCountSingle = (id) => Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id));

// Yardımcılar sekmesi: her satırda simge, ad, hız, açıklama ve satın alma düğmesi
const HELPER_PITCH = () => (OV_TAB.tall ? 36 : 32); // T92: üstteki boş bant kalktı, liste OV.y+4'ten başlar
const ovHelperRow = (i) => ({ x: OV.x + 8, y: OV.y + 4 + i * HELPER_PITCH(), w: OV.w - 16, h: HELPER_PITCH() - 3 });
const ovHelperBtn = (i) => { const r = ovHelperRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + (OV_TAB.tall ? 4 : 3), w: OV_WIDE.btn, h: OV_TAB.tall ? 24 : 22 }; };
const HELPER_SET_KEYS = ["plantMode", "harvestOrder", "sellMin", "feedFirst", "coordOn", "coordFocus"];
const HELPER_SET_LABEL = { plantMode: "Ekici modu", harvestOrder: "Çiftçi sırası", sellMin: "Satıcı eşiği", feedFirst: "Yem önce", coordOn: "Koordinatör", coordFocus: "Öncelik" };
// T92: ayarlar iki grupta: "Genel" (4) ve "Koordinatör" (2). Geniş düzende grup adı solda, dikeyde düğmelerin üstünde; dikeyde düğme >= 34 mantıksal px
const HELPER_GROUPS = [{ name: "Genel", keys: ["plantMode", "harvestOrder", "sellMin", "feedFirst"] }, { name: "Koordinatör", keys: ["coordOn", "coordFocus"] }];
const HELPER_SET_COLOR = ["#7fb069", "#e0b84a", "#d4572e"]; // ayarın seçili değerine göre alt çizgi rengi
function helperGroupGeo(g) {
  const tall = OV_TAB.tall, n = HELPER_GROUPS[g].keys.length, top = OV.y + 4 + HELPER_ORDER.length * HELPER_PITCH() + 2, bh = tall ? 34 : 28, lab = tall ? 12 : 0;
  const y = top + g * (bh + lab + 4), x0 = OV.x + 8 + (tall ? 0 : 56), w = Math.floor((OV.x + OV.w - 8 - x0 - 4 * (n - 1)) / n);
  return { x0, y: y + lab, w, h: bh, labelX: OV.x + 8, labelY: tall ? y + 9 : y + bh / 2 + 3 };
}
const ovHelperSetting = (i) => {
  const key = HELPER_SET_KEYS[i], g = HELPER_GROUPS.findIndex((q) => q.keys.includes(key)), geo = helperGroupGeo(g), k = HELPER_GROUPS[g].keys.indexOf(key);
  return { x: geo.x0 + k * (geo.w + 4), y: geo.y, w: geo.w, h: geo.h };
};
const HELPER_COLORS = { farmer: "#e0b84a", seller: "#d4572e", planter: "#4caf50", fisher: "#4f9ad6", coord: "#8e63c9" };
const HELPER_ICON = {}; // özel simgesi olmayan yardımcı için ortak simge eşlemesi (şu an hepsinin kendi simgesi var)

// T82: Koordinatör planı: coordSummary satırları (sipariş, ekim, kaçınılan, bekletilen). Tür etiketi renk + harf + metin (renk körü güvenli)
const ovPlanBtn = () => { const b = ovHelperBtn(HELPER_ORDER.indexOf("coord")); return { x: b.x - 44, y: b.y, w: 40, h: b.h }; };
const ovPlanBack = () => ({ x: OV.x + OV.w - 62, y: OV.y + 4, w: 54, h: 18 });
const PLAN_KIND = { order: ["S", "Sipariş", "#4f9ad6"], plant: ["E", "Ekim", "#4caf50"], avoid: ["K", "Kaçınır", "#d4572e"], hold: ["B", "Bekletir", "#e0b84a"] };
const PLAN_ROW = 26, PLAN_MAX = 5, PLAN_ACT = { skip: ["Ekme", "no"], unskip: ["Aç", "ok"], sell: ["Sat", "ok"] };
const planRows = () => coordSummary(state).slice(0, PLAN_MAX);
const ovPlanAct = (i) => ({ x: OV.x + OV.w - 48, y: OV.y + 27 + i * PLAN_ROW + 3, w: 36, h: PLAN_ROW - 8 });
// T109: tek dokunuş geçersiz kılma düğmeleri (satır sırasıyla); geçersiz kılma yoksa boş
const planActs = () => planRows().map((r, i) => (r.act ? { ...ovPlanAct(i), act: r.act, id: r.id } : null)).filter(Boolean);
function drawPlanView() {
  const rows = planRows(), all = coordSummary(state).length, back = ovPlanBack();
  ctx.font = "10px monospace"; ctx.fillStyle = "#ffd54f"; ctx.fillText("Koordinatör planı", OV.x + 10, OV.y + 17);
  ovBtn(back, "Geri", "plain");
  if (!rows.length) { ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(helperCount(state, "coord") ? "Koordinatör kapalı. Alttaki ayardan aç." : "Koordinatör yok. Önce satın al.", OV.x + 12, OV.y + 47, OV.w - 24); return; }
  rows.forEach((r, i) => {
    const y = OV.y + 27 + i * PLAN_ROW, k = PLAN_KIND[r.kind] || ["?", r.kind, "#888"], act = r.act ? PLAN_ACT[r.act] : null;
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(OV.x + 8, y, OV.w - 16, PLAN_ROW - 2);
    ctx.fillStyle = k[2]; ctx.fillRect(OV.x + 8, y, 16, PLAN_ROW - 2);
    ctx.font = "10px monospace"; ctx.fillStyle = "#1c1208"; ctx.textAlign = "center"; ctx.fillText(k[0], OV.x + 16, y + 15); ctx.textAlign = "left";
    if (r.id) drawItemIcon(r.id, OV.x + 28, y + 3, 16);
    const tx = OV.x + (r.id ? 48 : 30), tw = OV.w - 16 - (tx - OV.x) - 4 - (act ? 42 : 0);
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(r.text, tx, y + 10, tw);
    ctx.font = "8px monospace"; ctx.fillStyle = "#cdbb9a"; ctx.fillText(r.why, tx, y + 21, tw);
    if (act) { ctx.font = "9px monospace"; ovBtn(ovPlanAct(i), act[0], act[1]); }
  });
  const ly = OV.y + 27 + PLAN_MAX * PLAN_ROW + 8, log = coordDecisions();
  ctx.font = "9px monospace"; ctx.fillStyle = "#ffe082"; ctx.fillText(all > PLAN_MAX ? `Son kararlar (+${all - PLAN_MAX} plan satırı gizli)` : "Son kararlar", OV.x + 12, ly);
  ctx.font = "8px monospace";
  if (!log.length) { ctx.fillStyle = "#8a7d68"; ctx.fillText("Henüz karar yok.", OV.x + 12, ly + 12); }
  log.forEach((d, i) => { ctx.fillStyle = "#cdbb9a"; ctx.fillText(`${d.text} (${d.why})`, OV.x + 12, ly + 12 + i * 10, OV.w - 24); });
}
function drawHelperTab() {
  if (overlay.helperView === 1) { drawPlanView(); return; }
  HELPER_ORDER.forEach((id, i) => {
    const r = ovHelperRow(i), b = ovHelperBtn(i), h = HELPERS[id], cost = helperCost(state, id);
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const icon = HELPER_ICON[id] || id;
    if (ready(images.ui) && UI_ICONS.includes(icon)) ctx.drawImage(images.ui, UI_ICONS.indexOf(icon) * ART, 0, ART, ART, r.x + 4, r.y + 4, 24, 24);
    else { ctx.fillStyle = HELPER_COLORS[id]; ctx.fillRect(r.x + 4, r.y + 4, 24, 24); }
    const n = helperCount(state, id), per = h.interval / skillBonus(state, "harvest") / Math.max(1, n);
    ctx.fillStyle = "#fff";
    ctx.fillText(`${h.name} x${n}`, r.x + 38, r.y + 13);
    ctx.fillStyle = "#e6c36a";
    const pb = id === "coord" && n > 0 ? ovPlanBtn() : null; // T82: Plan düğmesi Koordinatör satırında
    ctx.textAlign = "right";
    if (!pb) ctx.fillText(`${per < 10 ? per.toFixed(1) : Math.round(per)} sn/iş`, b.x - 6, r.y + 13); // Plan düğmesi olan satırda yer yok (Koordinatör: hız adı altında kalır)
    ctx.textAlign = "left";
    ctx.fillStyle = "#cdbb9a";
    ctx.fillText(h.desc, r.x + 38, r.y + 26, (pb ? pb.x : b.x) - r.x - 42);
    if (pb) ovBtn(pb, "Plan", "blue");
    const afford = state.money >= cost;
    ovBtn(b, `Al ${formatNumber(cost)}`, afford ? "ok" : "no", afford ? "" : `eksik ${formatNumber(cost - state.money)}`); // T71
  });
  const tall = OV_TAB.tall;
  HELPER_GROUPS.forEach((grp, g) => { // grup adı
    const geo = helperGroupGeo(g);
    ctx.fillStyle = "#ffe082"; ctx.font = "9px monospace"; ctx.textAlign = "left"; ctx.fillText(grp.name, geo.labelX, geo.labelY, tall ? OV.w - 16 : 52);
    if (tall) { ctx.fillStyle = "rgba(205,187,154,0.3)"; ctx.fillRect(geo.labelX + 62, geo.labelY - 3, OV.w - 16 - 62, 1); }
  });
  HELPER_SET_KEYS.forEach((key, i) => { // davranış ayarları: dokununca sıradaki değer
    const b = ovHelperSetting(i), def = HELPER_SETTINGS[key], vi = Math.max(0, def.values.findIndex((v) => v === state.settings[key])), col = HELPER_SET_COLOR[Math.min(vi, HELPER_SET_COLOR.length - 1)];
    ctx.fillStyle = "#5a4630"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(b.x, b.y + b.h - 4, b.w, 4);
    const segW = Math.floor((b.w - 4) / def.values.length); // seçili değeri gösteren bölmeli çizgi
    def.values.forEach((_, k) => { ctx.fillStyle = k === vi ? col : "#4a3a28"; ctx.fillRect(b.x + 2 + k * segW, b.y + b.h - 3, segW - 1, 2); });
    ctx.fillStyle = "#cdbb9a"; ctx.font = tall ? "9px monospace" : "8px monospace"; ctx.textAlign = "center";
    ctx.fillText(HELPER_SET_LABEL[key], b.x + b.w / 2, b.y + (tall ? 12 : 9), b.w - 4);
    ctx.fillStyle = "#fff"; ctx.font = "9px monospace";
    ctx.fillText(helperSettingName(state, key), b.x + b.w / 2, b.y + b.h - (tall ? 12 : 9), b.w - 4);
    ctx.textAlign = "left";
  });
}

// Bahçe sekmesi (K47, T105): 4 ağaç yuvası; her satırda renkli kare (görsel T41), ad, "Dikili n/1" çipi, olgunlaşma çubuğu, meyve/dk + mevsim çipi, satış doygunluğu ve satın alma düğmesi
const TREE_PITCH = 48;
const ovTreeRow = (i) => ({ x: OV.x + 8, y: OV.y + 34 + i * TREE_PITCH, w: OV.w - 16, h: TREE_PITCH - 4 });
const ovTreeBtn = (i) => { const r = ovTreeRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 5, w: OV_WIDE.btn, h: 24 }; };
const TREE_COLORS = { apple: "#d9453b", pear: "#b9c94a", cherry: "#a3142f", peach: "#f5a66b" };
const SEASON_COLOR = { spring: "#8bc34a", summer: "#ffd54f", autumn: "#ff9800", winter: "#90caf9" };
const SEASON_NAME_TR = { spring: "ilkbahar", summer: "yaz", autumn: "sonbahar", winter: "kış" };
const num2tr = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
const treeRate = (i) => 60 / ORCHARD.trees[i].interval * ORCHARD.rate[currentSeason(state).id]; // olgun ağacın şimdiki meyve/dk hızı
function orchardSummary() { let n = 0, perMin = 0; ORCHARD.trees.forEach((info, i) => { if (state.orchard[i]) { n++; if (treeReady(state, i)) perMin += treeRate(i); } }); return { n, perMin }; }
function drawOrchardTab() {
  const sum = orchardSummary();
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Dikili: ${sum.n}/${ORCHARD.trees.length} · ${num2tr(sum.perMin)} meyve/dk · toplam meyve: ${formatNumber(state.stats.fruit)}`, OV.x + 8, OV.y + 31, OV.w - 16);
  const sid = currentSeason(state).id, sr = ORCHARD.rate[sid];
  ORCHARD.trees.forEach((info, i) => {
    const r = ovTreeRow(i), b = ovTreeBtn(i), t = state.orchard[i], ok = !!t && treeReady(state, i), tw = b.x - r.x - 46, x0 = r.x + 40;
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#33261a"; ctx.fillRect(r.x + 3, r.y + 6, 32, 32);
    const frame = !t ? 3 : !ok ? (t.age / info.grow < 0.35 ? 0 : 1) : t.clock >= info.interval * 0.5 ? 3 : 2; // boş yuva: soluk meyveli ağaç önizlemesi
    if (ready(images.orchard)) { ctx.globalAlpha = t ? 1 : 0.4; ctx.drawImage(images.orchard, frame * ART, i * ART, ART, ART, r.x + 3, r.y + 6, 32, 32); ctx.globalAlpha = 1; }
    else { ctx.fillStyle = TREE_COLORS[info.id]; ctx.fillRect(r.x + 7, r.y + 10, 24, 24); }
    // satır 1: ad + "Dikili n/1" çipi
    ctx.font = "9px monospace"; ctx.fillStyle = "#fff"; ctx.fillText(info.name, x0, r.y + 11, tw - 56);
    const nw = Math.min(tw - 56, Math.ceil(ctx.measureText(info.name).width)), cx = x0 + nw + 5, label = `Dikili ${t ? 1 : 0}/1`, cw = Math.ceil(ctx.measureText(label).width) + 6;
    if (cx + cw <= b.x - 2) { ctx.fillStyle = t ? "#2f6b34" : "#5a4630"; ctx.fillRect(cx, r.y + 2, cw, 12); ctx.fillStyle = t ? "#fff" : "#cdbb9a"; ctx.fillText(label, cx + 3, r.y + 11); }
    // satır 2: olgunlaşma çubuğu + süre
    const bw = Math.min(70, tw - 60), frac = t ? Math.min(1, t.age / info.grow) : 0;
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(x0, r.y + 16, bw, 6); ctx.fillStyle = ok ? "#8bc34a" : "#e6c36a"; ctx.fillRect(x0, r.y + 16, Math.round(bw * frac), 6);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(!t ? `olgunlaşma ${Math.round(info.grow / 60)} dk` : ok ? "olgun" : `${Math.floor(t.age / 60)}/${Math.round(info.grow / 60)} dk`, x0 + bw + 5, r.y + 22, tw - bw - 5);
    // satır 3: meyve/dk ve mevsim çipi
    ctx.fillStyle = "#fff"; ctx.fillText(`${num2tr(60 / info.interval * (ok ? sr : 1))} meyve/dk`, x0, r.y + 33, 70);
    const sl = `${SEASON_NAME_TR[sid]} x${num2tr(sr)} ${sr < 1 ? "yavaş" : sr > 1 ? "hızlı" : ""}`.trim(), slw = Math.ceil(ctx.measureText(sl).width) + 6, sx = x0 + 74;
    if (sx + slw <= b.x - 2) { ctx.fillStyle = SEASON_COLOR[sid]; ctx.globalAlpha = 0.28; ctx.fillRect(sx, r.y + 24, slw, 12); ctx.globalAlpha = 1; ctx.fillStyle = SEASON_COLOR[sid]; ctx.fillRect(sx, r.y + 24, 2, 12); ctx.fillStyle = "#fff"; ctx.fillText(sl, sx + 4, r.y + 33); }
    // satır 4: satış fiyat çarpanı (doygunluk) göstergesi
    const si = supplyInfo(state, info.fruit), gc = si.sat < 0.35 ? "#8bc34a" : si.sat < 0.65 ? "#e6c36a" : "#e57373";
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(x0, r.y + 38, 36, 4); ctx.fillStyle = gc; ctx.fillRect(x0, r.y + 38, Math.max(2, Math.round(36 * si.sat)), 4);
    ctx.fillStyle = gc; ctx.fillText(`satış x${num2tr(si.mult)} · ${si.label}`, x0 + 41, r.y + 43, tw - 41);
    if (t) { ovBtn(b, "Dikili", "max"); return; }
    const afford = state.money >= info.cost;
    ovBtn(b, `Dik ${formatNumber(info.cost)}`, afford ? "ok" : "no");
    if (!afford) { // eksik para: çubuk + "eksik X"
      ctx.fillStyle = "#2a1f14"; ctx.fillRect(b.x, r.y + 32, b.w, 4); ctx.fillStyle = "#e6c36a"; ctx.fillRect(b.x, r.y + 32, Math.round(b.w * Math.min(1, state.money / info.cost)), 4);
      ctx.fillStyle = "#e57373"; ctx.textAlign = "center"; ctx.fillText(`eksik ${formatNumber(info.cost - state.money)}`, b.x + b.w / 2, r.y + 43, b.w); ctx.textAlign = "left";
    }
  });
}

// T77: boş durumlar: küçük saat simgesi (pikselle çizilir) ve mm:ss biçimi
const mmss = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`;
function drawClockIcon(x, y, size, hand) { // size px kare; hand: 0..1 ibre turu (hareketi azalt: sabit)
  const c = size / 2, u = size / 12;
  ctx.fillStyle = "#e6c36a"; ctx.fillRect(x + u * 2, y, u * 8, size); ctx.fillRect(x, y + u * 2, size, u * 8);
  ctx.fillStyle = "#33261a"; ctx.fillRect(x + u * 2, y + u * 2, u * 8, u * 8);
  ctx.fillStyle = "#fff"; ctx.fillRect(x + c - u * 0.5, y + u * 3, u, u * 3.5); // akrep
  const a = hand * Math.PI * 2, hx = Math.round(Math.sin(a) * u * 3), hy = Math.round(-Math.cos(a) * u * 3);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(x + c + hx - u * 0.5, y + c + hy - u * 0.5, u, u); // yelkovan ucu
}
// Görevler sekmesi (K52): 3 görev, ilerleme çubuğu ve kalan süre (geçici düz arayüz; tasarımcı yeniden çizebilir)
const ovQuestRow = (i) => ({ x: OV.x + 8, y: OV.y + 34 + i * 48, w: OV.w - 16, h: 44 });
function drawQuestTab() {
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Görevler yalnızca çevrimiçi ilerler. Tamamlanan: ${state.stats.quests}`, OV.x + 8, OV.y + 31, OV.w - 16);
  for (let i = 0; i < QUESTS.slots; i++) {
    const r = ovQuestRow(i), q = state.quests[i];
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#33261a"; ctx.fillRect(r.x + 4, r.y + 6, 32, 32);
    if (!q || !q.type) { // T77: yeni görev gelene kadar saat, geri sayım (gerçek veri: q.wait) ve ilerleme çubuğu
      const w = q && q.wait !== undefined ? Math.max(0, q.wait) : 0;
      drawClockIcon(r.x + 8, r.y + 10, 24, reducedMotion() ? 0.25 : (w % 60) / 60);
      ctx.fillStyle = "#cdbb9a"; ctx.fillText(q && q.wait !== undefined ? `Yeni görev geliyor: ${mmss(w)}` : "Yeni görev geliyor...", r.x + 44, r.y + 17, r.w - 52);
      ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 44, r.y + 26, r.w - 52, 4); ctx.fillStyle = "#6b5a40"; ctx.fillRect(r.x + 44, r.y + 26, Math.round((r.w - 52) * (1 - w / QUESTS.refillSeconds)), 4);
      ctx.fillStyle = "#8a7d68"; ctx.fillText("Bu arada hasat et, sat, sipariş teslim et", r.x + 44, r.y + 40, r.w - 52);
      continue;
    }
    const t = QUESTS.types[q.type], f = Math.min(1, q.progress / q.target), rw = 74;
    drawQuestIcon(q.type, r.x + 8, r.y + 10, 24);
    ctx.fillStyle = "#fff"; ctx.fillText(`${t.name}: ${t.label(q.target)}`, r.x + 44, r.y + 15, r.w - 48 - rw);
    const bx = r.x + 44, bw = r.w - 48 - rw;
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(bx, r.y + 21, bw, 9); ctx.fillStyle = f >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillRect(bx + 1, r.y + 22, Math.round((bw - 2) * f), 7);
    ctx.fillStyle = "rgba(0,0,0,0.35)"; for (let k = 1; k < 10; k++) ctx.fillRect(bx + Math.round(bw * k / 10), r.y + 22, 1, 7); // 10 dilimli ölçek
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(`${formatNumber(Math.floor(q.progress))}/${formatNumber(q.target)} · ${Math.ceil(q.left / 60)} dk kaldı`, bx, r.y + 40, bw);
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + r.w - rw - 2, r.y + 8, rw - 2, 28); // ödül kutusu
    drawIconSized("coin", r.x + r.w - rw, r.y + 12, 14);
    ctx.fillStyle = "#ffe082"; ctx.fillText("+" + formatNumber(questReward(state)), r.x + r.w - rw + 16, r.y + 26, rw - 22);
  }
  drawChainSection();
}
// T107: Görevler sekmesinin altında hedef zinciri: geçerli adım (ad, açıklama, ilerleme, ödül) ve sonraki iki adım
const CHAIN_H = 74;
const chainRowsY = () => OV.y + 34 + QUESTS.slots * 48 + 2;
function drawChainSection() {
  const list = chainSteps(state), cur = chainCurrent(state), y0 = chainRowsY(), X = OV.x + 8, W = OV.w - 16, doneN = list.filter((x) => x.done).length;
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Hedef zinciri: ${doneN}/${list.length}`, X, y0 + 9);
  if (!cur) { ctx.fillStyle = "#8bc34a"; ctx.fillText("Tüm hedefler tamam!", X, y0 + 24); return; }
  const st = cur.step, r = { x: X, y: y0 + 13, w: W, h: 32 };
  ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = "#e6c36a"; ctx.fillRect(r.x, r.y, 3, r.h);
  ctx.fillStyle = "#fff"; ctx.fillText(st.name, r.x + 8, r.y + 12, r.w - 80); ctx.fillStyle = "#cdbb9a"; ctx.fillText(st.desc || "", r.x + 8, r.y + 24, r.w - 80);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffb74d"; ctx.fillText(`${Math.floor(st.progress * 100)}%`, r.x + r.w - 6, r.y + 12);
  if (st.reward) { ctx.fillStyle = "#ffe082"; ctx.fillText(st.reward, r.x + r.w - 6, r.y + 24, 70); }
  ctx.textAlign = "left";
  ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 3, r.y + r.h - 4, r.w - 3, 4); ctx.fillStyle = "#e6c36a"; ctx.fillRect(r.x + 3, r.y + r.h - 4, Math.round((r.w - 3) * st.progress), 4);
  list.slice(cur.index + 1, cur.index + 3).forEach((n, i) => { ctx.fillStyle = "#8a7d68"; ctx.fillText(`Sonra: ${n.name}${n.desc ? " · " + n.desc : ""}`, X + 2, r.y + r.h + 11 + i * 12, W - 4); });
}

// Çiftlik sekmesi: sera, kalıcı yatırımlar ve Yeniden Doğuş paneli
const ovFarmGH = () => ({ x: OV.x + 8, y: OV.y + 28, w: OV.w - 16, h: 30 });
const ovFarmGHBtn = () => { const r = ovFarmGH(); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 4, w: OV_WIDE.btn, h: 22 }; };
let UP_PITCH = 30, UP_Y = 62; // yatırım satırı aralığı (dikeyde 34, applyOverlayLayout)
const ovUpgradeRow = (i) => ({ x: OV.x + 8, y: OV.y + UP_Y + i * UP_PITCH, w: OV.w - 16, h: UP_PITCH - 4 });
const ovUpgradeBtn = (i) => { const r = ovUpgradeRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 2, w: OV_WIDE.btn, h: 22 }; };
const ovRebirthPanel = () => ({ x: OV.x + 8, y: OV.y + UP_Y + 3 * UP_PITCH + 2, w: OV.w - 16, h: OV.h - (UP_Y + 3 * UP_PITCH + 2) - 6 });
const ovRebirthBtn = () => { const r = ovRebirthPanel(); return { x: r.x + 6, y: r.y + r.h - 24, w: Math.round((r.w - 12) * 0.6) - 2, h: 20 }; };
const ovPerkOpenBtn = () => { const r = ovRebirthPanel(), b = ovRebirthBtn(); return { x: b.x + b.w + 4, y: b.y, w: r.x + r.w - 6 - (b.x + b.w + 4), h: 20 }; };
const ovPerkBack = () => (LAYOUT.mode === "tall" ? { x: OV.x + OV.w - 66, y: OV.y + 10, w: 58, h: 34 } : { x: OV.x + OV.w - 58, y: OV.y + 3, w: 50, h: 18 });
let PERK_TOP = 26; // satırların pencere üstünden uzaklığı (applyOverlayLayout)
let PERK_PITCH = 25; // dikeyde 34 (applyOverlayLayout)
let PERK_ROWS = 7; // pencereye sığan yükseltme satırı; fazlası kaydırılır (applyOverlayLayout)
const ovPerkRespec = () => { const k = ovPerkBack(); return { x: k.x - 72, y: k.y, w: 68, h: k.h }; }; // K63: yeniden dağıt düğmesi
// T91: ağaç satırları: dal başlığı + dalın güçleri (ön koşula göre iç içe); kaydırma satır sırasıyla
let _perkRows = null;
function perkRows() {
  if (_perkRows) return _perkRows;
  const rows = [];
  PERK_BRANCHES.forEach((br, bi) => {
    rows.push({ head: bi });
    const add = (id, depth, parent) => { const idx = rows.length; rows.push({ id, depth, parent }); for (const c of PERK_ORDER) if (PERKS[c].branch === bi && PERKS[c].requires === id) add(c, depth + 1, idx); };
    for (const id of PERK_ORDER) if (PERKS[id].branch === bi && !PERKS[id].requires) add(id, 0, -1);
  });
  return (_perkRows = rows);
}
const perkRowOf = (id) => perkRows().findIndex((r) => r.id === id);
const ovPerkRow = (i) => ({ x: OV.x + 8, y: OV.y + PERK_TOP + (i - overlay.perkScroll) * PERK_PITCH, w: OV.w - 16, h: PERK_PITCH - 2 });
const perkVisible = (i) => i >= overlay.perkScroll && i < overlay.perkScroll + PERK_ROWS;
const ovPerkBtn = (i) => { const r = ovPerkRow(i); return { x: r.x + r.w - OV_WIDE.btn + 14, y: r.y + 2, w: OV_WIDE.btn - 20, h: PERK_PITCH - 6 }; };
const perkTargets = () => perkRows().map((r, i) => ({ r, i })).filter((x) => x.r.id && perkVisible(x.i)).map((x) => ({ ...ovPerkBtn(x.i), perk: x.r.id }));
// onay penceresi (tuval içi): Dağıt dokununca açılır
const ovPerkDlg = () => { const w = Math.min(OV.w - 24, 230), h = LAYOUT.mode === "tall" ? 120 : 92; return { x: OV.x + Math.round((OV.w - w) / 2), y: OV.y + Math.round((OV.h - h) / 2), w, h }; };
const ovPerkDlgBtn = (yes) => { const d = ovPerkDlg(), w = Math.floor((d.w - 24) / 2), h = LAYOUT.mode === "tall" ? 34 : 20; return { x: d.x + 8 + (yes ? w + 8 : 0), y: d.y + d.h - h - 8, w, h }; };
const perkTint = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const PERK_BRANCH_ICON = ["carrot", "egg", "farmer", "coin"]; // dal simgeleri: ekin, hayvan, otomasyon, temel

function drawBuyBtn(b, label, afford, maxed, missing) { ovBtn(b, label, maxed ? "max" : afford ? "ok" : "no", !maxed && !afford && missing > 0 ? `eksik ${formatNumber(missing)}` : ""); } // T71: ortak düğme

function drawFarmTab() {
  if (overlay.farmView === 1) { drawPerkView(); return; }
  if (overlay.farmView === 2) { drawRebirthCard(); return; }
  const g = ovFarmGH(), gb = ovFarmGHBtn(), gc = greenhouseCost(state);
  ctx.fillStyle = "#4d3a25"; ctx.fillRect(g.x, g.y, g.w, g.h);
  drawIconSized("greenhouse", g.x + 6, g.y + 5, 20);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Sera sv${state.greenhouse}/${GREENHOUSE.costs.length}`, g.x + 32, g.y + 12);
  for (let k = 0; k < GREENHOUSE.costs.length; k++) { ctx.fillStyle = k < state.greenhouse ? "#4caf50" : "#2a1f14"; ctx.fillRect(g.x + 32 + k * 14, g.y + 18, 12, 5); }
  ctx.fillStyle = "#cdbb9a";
  ctx.fillText(state.greenhouse < GREENHOUSE.costs.length ? `Alınca: mevsim cezası en çok %${Math.round((1 - GREENHOUSE.floors[state.greenhouse]) * 100)}` : "En üst seviye", g.x + 78, g.y + 23, gb.x - g.x - 82);
  drawBuyBtn(gb, gc === Infinity ? "Maks" : `Al ${formatNumber(gc)}`, state.money >= gc, gc === Infinity, gc - state.money);

  UPGRADE_ORDER.forEach((id, i) => {
    const r = ovUpgradeRow(i), b = ovUpgradeBtn(i), u = UPGRADES[id], cost = upgradeCost(state, id), lv = state.upgrades[id];
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    drawIconSized(UPGRADE_ICONS[id], r.x + 4, r.y + 5, 16);
    ctx.fillStyle = "#fff";
    ctx.fillText(`${u.name} sv${lv}`, r.x + 26, r.y + 11, b.x - r.x - 30);
    ctx.fillStyle = "#e6c36a";
    ctx.fillText(`${UPGRADE_EFFECT[id]} +%${Math.round(lv * u.per * 100)}  (sonraki +%${Math.round(u.per * 100)})`, r.x + 26, r.y + 22, b.x - r.x - 30);
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(b.x, b.y + b.h + 1, b.w, 2);
    ctx.fillStyle = "#e6c36a"; ctx.fillRect(b.x, b.y + b.h + 1, b.w * Math.min(1, state.money / cost), 2);
    drawBuyBtn(b, `Al ${formatNumber(cost)}`, state.money >= cost, false, cost - state.money);
  });

  const p = ovRebirthPanel(), rb = ovRebirthBtn(), can = canRebirth(state), gain = rebirthGain(state), seeds = state.prestige.seeds;
  ctx.fillStyle = "#4a3320"; ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = can ? "#b8860b" : "#6b5a40"; ctx.fillRect(p.x, p.y, p.w, 2);
  drawIconSized("seed", p.x + 5, p.y + 5, 14);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Yeniden Doğuş: ${seeds} Altın Tohum (gelir x${seedMult(seeds).toFixed(2)})`, p.x + 24, p.y + 14, p.w - 28);
  ctx.fillStyle = "#e6c36a";
  const soldNow = tourSold(state), soldNeed = rebirthMinSold(state);
  ctx.fillText(can ? `Şimdi: +${gain} tohum, gelir x${seedMult(seeds + gain).toFixed(2)}` : !krakenDefeated(state) ? "Gerek: önce Kraken'i yen" : `Gerek: ${state.plots.length}/${EXPANSION.maxPlots} tarla, satış ${formatNumber(Math.min(soldNow, soldNeed))}/${formatNumber(soldNeed)}`, p.x + 6, p.y + 27, p.w - 12);
  const f = rebirthProgress(state); // T83: iki ilerleme çizgisi (tarla, satış); ayrıntı kartı düğmeden açılır
  for (const [k, v] of [[0, f.plots], [1, f.sold]]) { const y = p.y + 33 + k * 8; ctx.fillStyle = "#2a1f14"; ctx.fillRect(p.x + 6, y, p.w - 12, 5); ctx.fillStyle = v >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillRect(p.x + 6, y, Math.round((p.w - 12) * v), 5); }
  const glow = can && !reducedMotion() ? 0.5 + 0.5 * Math.sin(Date.now() / 300) : can ? 1 : 0;
  ctx.fillStyle = can ? (glow > 0.5 ? "#d9a21b" : "#b8860b") : "#6b5a40"; ctx.fillRect(rb.x, rb.y, rb.w, rb.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.fillText(can ? `DOĞUŞ HAZIR +${gain}` : "Doğuş durumu >", rb.x + rb.w / 2, rb.y + 13, rb.w - 4);
  const pb = ovPerkOpenBtn(), av = perkAvailable(state);
  ctx.fillStyle = av > 0 ? "#2e7d32" : "#4a4033"; ctx.fillRect(pb.x, pb.y, pb.w, pb.h);
  ctx.fillStyle = av > 0 ? "#fff" : "#bbb";
  ctx.fillText(`Tohum harca (${av})`, pb.x + pb.w / 2, pb.y + 13, pb.w - 4);
  ctx.textAlign = "left";
}

// T83: doğuş ilerlemesi (0-1) ve tahmini kalan süre (saniye; hız bu turdaki ortalama satıştan, bilinmiyorsa null)
function rebirthProgress(state) {
  const need = rebirthMinSold(state), sold = tourSold(state), t = state.records.tourTime;
  const rate = t > 30 ? sold / t : 0, left = Math.max(0, need - sold);
  return { kraken: krakenDefeated(state) ? 1 : 0, plots: Math.min(1, state.plots.length / EXPANSION.maxPlots), sold: Math.min(1, sold / need), need, soldNow: sold, eta: left <= 0 ? 0 : rate > 0 ? left / rate : null };
}
const ovLegendBtn = () => ({ x: OV.x + OV.w - 96, y: OV.y + 26, w: 88, h: 14 }); // K71: yalnız 10+ doğuştan sonra görünür
const ovRebirthGo = () => ({ x: OV.x + 8, y: OV.y + OV.h - 30, w: OV.w - 16, h: 24 });
const REBIRTH_LOSE = [["coin", "Para"], [null, "Tarlalar, savaş izleri"], ["farmer", "Çiftçi, yardımcılar"], [null, "Tavuk, inek"], ["greenhouse", "Sera, yatırımlar"]];
const REBIRTH_KEEP = [["star", "Yetenekler"], ["trophy", "Başarımlar"], ["bag", "Koleksiyon"], ["seed", "Altın Tohum"], [null, "Ayarlar, Kraken zaferi"]];
function drawRebirthCard() {
  const bk = ovPerkBack(), f = rebirthProgress(state), can = canRebirth(state), gain = rebirthGain(state), seeds = state.prestige.seeds, X = OV.x + 8, W = OV.w - 16;
  ctx.fillStyle = "#ffd54f"; ctx.fillText("Yeniden Doğuş", X, OV.y + 38);
  ovBtn(bk, "< Geri", "plain");
  if (state.prestige.count >= LEGEND.minCount || state.legend.seals > 0) { const lb = ovLegendBtn(); ovBtn(lb, canLegend(state) ? `Efsane +${legendGain(state)}` : `Mühür ${state.legend.seals}`, canLegend(state) ? "ok" : "plain"); }
  const bar = (y, label, v, text) => {
    ctx.fillStyle = "#fff"; ctx.fillText(label, X, y + 7); ctx.textAlign = "right"; ctx.fillStyle = v >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillText(text + (v >= 1 ? " tamam" : ""), X + W, y + 7); ctx.textAlign = "left";
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(X, y + 11, W, 7); ctx.fillStyle = v >= 1 ? "#8bc34a" : "#e6c36a"; ctx.fillRect(X, y + 11, Math.round(W * v), 7);
  };
  bar(OV.y + 44, "Kraken", f.kraken, f.kraken ? "yenildi" : "yenilmedi");
  bar(OV.y + 62, "Tarla", f.plots, `${state.plots.length}/${EXPANSION.maxPlots}`);
  bar(OV.y + 80, "Satış (bu tur)", f.sold, `${formatNumber(Math.min(f.soldNow, f.need))}/${formatNumber(f.need)}`);
  ctx.fillStyle = "#cdbb9a";
  const eta = !f.kraken ? "Önce Kraken'i yen" : f.plots < 1 ? "Önce tarlaları aç" : f.eta === 0 ? "Satış hedefi tamam" : f.eta === null ? "Süre tahmini için biraz oyna" : `Satış hedefine yaklaşık ${f.eta < 90 ? "1 dk" : Math.round(f.eta / 60) + " dk"}`;
  ctx.fillText(eta, X, OV.y + 111, W);
  ctx.fillStyle = "#e6c36a";
  ctx.fillText(gain >= 1 ? `${can ? "Şimdi" : "Şu an"}: +${gain} Altın Tohum, gelir x${seedMult(seeds).toFixed(2)} > x${seedMult(seeds + gain).toFixed(2)}` : `Altın Tohum: ${seeds} (gelir x${seedMult(seeds).toFixed(2)})`, X, OV.y + 120, W);
  const colW = Math.floor((W - 6) / 2), y0 = OV.y + 128;
  for (const [i, [title, color, mark, list]] of [["Sıfırlanır", "#8a3a2a", "-", REBIRTH_LOSE], ["Kalır", "#2f6b34", "+", REBIRTH_KEEP]].entries()) {
    const x = X + i * (colW + 6);
    ctx.fillStyle = "#3b2a1a"; ctx.fillRect(x, y0, colW, OV.h - 128 - 36);
    ctx.fillStyle = color; ctx.fillRect(x, y0, colW, 12);
    ctx.fillStyle = "#fff"; ctx.fillText(`${mark} ${title}`, x + 4, y0 + 9);
    list.forEach(([icon, name], k) => { const yy = y0 + 15 + k * 12; if (icon) drawIconSized(icon, x + 3, yy, 10); else { ctx.fillStyle = color; ctx.fillRect(x + 5, yy + 4, 6, 2); } ctx.fillStyle = "#e8e0c8"; ctx.fillText(name, x + 16, yy + 8, colW - 20); });
  }
  const go = ovRebirthGo(), glow = can && !reducedMotion() ? 0.5 + 0.5 * Math.sin(Date.now() / 300) : 1;
  ctx.fillStyle = can ? (glow > 0.5 ? "#d9a21b" : "#b8860b") : "#444"; ctx.fillRect(go.x, go.y, go.w, go.h);
  ctx.fillStyle = can ? "#fff" : "#999"; ctx.textAlign = "center"; ctx.font = "10px monospace";
  ctx.fillText(can ? `YENİDEN DOĞ +${gain}` : "Henüz hazır değil", go.x + go.w / 2, go.y + 16, go.w - 6); ctx.textAlign = "left"; ctx.font = "9px monospace";
}
// Altın Tohum yükseltmeleri: kalıcı, yeniden doğuşta kalır
function drawPerkHead(br, bi, r) {
  const ids = PERK_ORDER.filter((id) => PERKS[id].branch === bi), got = ids.reduce((n, id) => n + perkLevel(state, id), 0), all = ids.reduce((n, id) => n + PERKS[id].costs.length, 0);
  ctx.fillStyle = perkTint(br.color, 0.3); ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = br.color; ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1);
  if (bi >= 2) drawIconSized(PERK_BRANCH_ICON[bi], r.x + 3, r.y + 3, 12); else drawItemIcon(PERK_BRANCH_ICON[bi], r.x + 3, r.y + 3, 12);
  ctx.fillStyle = "#fff"; ctx.fillText(br.name, r.x + 19, r.y + r.h - 8, 90);
  ctx.fillStyle = "#cdbb9a"; ctx.textAlign = "right"; ctx.fillText(`${got}/${all}`, r.x + r.w - 12, r.y + r.h - 8); ctx.textAlign = "left";
}
function drawPerkNode(row, i, av) {
  const id = row.id, p = PERKS[id], br = PERK_BRANCHES[p.branch], l = perkLevel(state, id), r = ovPerkRow(i), b = ovPerkBtn(i), cost = perkCost(state, id), can = cost <= av;
  const open = perkUnlocked(state, id), maxed = cost === Infinity, ind = row.depth * 14, x0 = r.x + 8 + ind;
  // ön koşul çizgisi: üst güçten bu satıra (üst satır kaydırılıp çıkmışsa liste başından)
  if (row.parent >= 0) {
    const top = OV.y + PERK_TOP, py = Math.max(top, ovPerkRow(row.parent).y + r.h), cx = x0 - 10, my = r.y + r.h / 2; // üst satırın altından inen çizgi
    ctx.fillStyle = open ? br.color : "#6b5a40"; ctx.fillRect(cx, py, 1, Math.max(0, my - py)); ctx.fillRect(cx, my, 8, 1);
  }
  ctx.fillStyle = maxed ? "#3d4a2a" : open ? "#4d3a25" : "#33281a"; ctx.fillRect(x0 - 2, r.y, r.w - ind + 2, r.h);
  ctx.fillStyle = open ? br.color : "#6b5a40"; ctx.fillRect(x0 - 2, r.y, 3, r.h);
  const nx = x0 + (open ? 3 : 14), nameMax = b.x - nx - 40;
  if (!open) drawIconSized("lock", x0 + 3, r.y + 1, 10);
  ctx.fillStyle = open ? "#fff" : "#8a7a60"; ctx.fillText(p.name, nx, r.y + 10, nameMax);
  for (let k = 0; k < p.costs.length; k++) { ctx.fillStyle = k < l ? "#e6c36a" : "#2a1f14"; ctx.fillRect(b.x - 6 - (p.costs.length - k) * 6, r.y + 4, 5, 5); }
  ctx.fillStyle = open ? "#cdbb9a" : "#a08a64"; ctx.fillText(open ? p.desc(p.values[Math.min(l, p.values.length - 1)]) : `Önce: ${PERKS[p.requires].name}`, nx, r.y + 20, b.x - nx - 4);
  ovBtn(b, maxed ? "Maks" : !open ? "Kilitli" : `Al ${cost}`, maxed ? "max" : open && can ? "ok" : "no", maxed || !open || can ? "" : `eksik ${cost - av}`);
}
// Altın Tohum yükseltmeleri: kalıcı, yeniden doğuşta kalır
function drawPerkView() {
  const av = perkAvailable(state), bk = ovPerkBack(), rows = perkRows(), total = rows.length;
  ctx.fillStyle = "#fff";
  const tall = LAYOUT.mode === "tall", hy = tall ? 27 : 5, rs = ovPerkRespec(), fee = perkRespecFee(state);
  drawIconSized("seed", OV.x + 8, OV.y + hy, 14);
  ctx.fillStyle = "#ffe082"; ctx.fillText(`Kalan: ${av} Altın Tohum`, OV.x + 26, OV.y + hy + 11, rs.x - OV.x - 30); // sabit üst şerit
  ovBtn(rs, "Dağıt", fee > 0 ? "ok" : "no", tall && fee > 0 ? `bedel ${fee}` : "");
  ctx.fillStyle = "#6b5a40"; ctx.fillRect(bk.x, bk.y, bk.w, bk.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("< Geri", bk.x + bk.w / 2, bk.y + 12); ctx.textAlign = "left";
  overlay.perkScroll = clamp(overlay.perkScroll, 0, Math.max(0, total - PERK_ROWS));
  rows.forEach((row, i) => { if (!perkVisible(i)) return; if (row.head !== undefined) drawPerkHead(PERK_BRANCHES[row.head], row.head, ovPerkRow(i)); else drawPerkNode(row, i, av); });
  drawScrollbar(total, PERK_ROWS, overlay.perkScroll, OV.y + PERK_TOP, PERK_ROWS * PERK_PITCH - 2);
  if (overlay.perkConfirm) { // tuval içi onay penceresi
    const d = ovPerkDlg(), spent = perkSpent(state) - (state.perkFee || 0), tall = LAYOUT.mode === "tall";
    ctx.fillStyle = "rgba(10,6,2,0.72)"; ctx.fillRect(OV.x, OV.y, OV.w, OV.h);
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(d.x, d.y, d.w, d.h); ctx.fillStyle = "#ffe082"; ctx.fillRect(d.x, d.y, d.w, 2);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.fillText("Güçler yeniden dağıtılsın mı?", d.x + d.w / 2, d.y + (tall ? 20 : 16), d.w - 12);
    ctx.fillStyle = "#cdbb9a";
    ctx.fillText(`Bedel: ${fee} Altın Tohum (kalıcı kaybolur)`, d.x + d.w / 2, d.y + (tall ? 40 : 32), d.w - 12);
    ctx.fillText(`İade: ${Math.max(0, spent - fee)} Altın Tohum`, d.x + d.w / 2, d.y + (tall ? 58 : 46), d.w - 12);
    ctx.textAlign = "left";
    ovBtn(ovPerkDlgBtn(false), "Vazgeç", "plain"); ovBtn(ovPerkDlgBtn(true), "Dağıt", "ok");
  }
}
const UPGRADE_ICONS = { growth: "fertilizer", sell: "stall", harvest: "training" };
const UPGRADE_EFFECT = { growth: "Büyüme hızı", sell: "Satış geliri", harvest: "Yardımcı hızı" };

