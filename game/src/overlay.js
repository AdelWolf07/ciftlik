// Birleştirme / Koleksiyon / Depo penceresi. main.js'teki ctx, state, images, hit, ART'ı kullanır.
const OV = { x: 24, y: 20, w: 336, h: 236 };
const OV_TABS = ["Birleştir", "Koleksiyon", "Depo", "Yetenek", "Yardımcı"];
const OV_TAB = { pitch: 62, w: 60 };
const ovTabRect = (t) => ({ x: OV.x + 4 + t * OV_TAB.pitch, y: OV.y + 6, w: OV_TAB.w, h: 16 });
const OV_CLOSE = { x: OV.x + OV.w - 22, y: OV.y + 6, w: 16, h: 16 };
const OV_WIDE = { cell: 62, btn: 76 }; // düğme genişlikleri; dikey düzende daralır
const ovRecipeRow = (i) => ({ x: OV.x + 8, y: OV.y + 30 + i * 44, w: OV.w - 16, h: 40 });
const ovCraftBtn = (i) => { const r = ovRecipeRow(i); return { x: r.x + r.w - OV_WIDE.cell - 6, y: r.y + 8, w: OV_WIDE.cell, h: 24 }; };
let DEPO_ROWS = 12; // pencereye sığan satır; fazlası kaydırılır (fare tekerleği ya da listeyi sürükle)
const DEPO_PITCH = 22;
const ovDepoRow = (i) => ({ x: OV.x + 8, y: OV.y + 42 + (i - overlay.depoScroll) * DEPO_PITCH, w: OV.w - 16, h: 20 });
const ovDepoHold = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 76, y: r.y + 3, w: 40, h: 14 }; };
const ovDepoSell = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 33, y: r.y + 3, w: 31, h: 14 }; };
const depoVisible = (i) => i >= overlay.depoScroll && i < overlay.depoScroll + DEPO_ROWS;
function scrollDepo(d) { overlay.depoScroll = clamp(overlay.depoScroll + d, 0, Math.max(0, depoIds().length - DEPO_ROWS)); }
const overlay = { open: false, tab: 0, depoScroll: 0 };

const ITEM_ROWS = EVOLVED_ORDER.concat(Object.keys(PRODUCE)); // items.png satır sırası
const depoIds = () => CROP_ORDER.concat(EVOLVED_ORDER, Object.keys(PRODUCE)).filter((id) => state.inventory[id] > 0);

function drawItemIcon(id, x, y, size) {
  const row = ITEM_ROWS.indexOf(id);
  if (row >= 0 && ready(images.items)) ctx.drawImage(images.items, 0, row * ART, ART, ART, x, y, size, size);
  else if (CROP_ORDER.includes(id) && ready(images.crops)) ctx.drawImage(images.crops, 3 * ART, CROP_ORDER.indexOf(id) * ART, ART, ART, x, y, size, size);
  else { ctx.fillStyle = itemInfo(id).color; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); }
}

// Keşfedilmemiş ürün: kararmış silüet + ürün renginde soluk ipucu (önbellekli)
const silhouettes = {};
function drawSilhouette(id, x, y, size) {
  if (!silhouettes[id] && ready(images.items)) {
    const c = document.createElement("canvas"); c.width = c.height = ART;
    const g = c.getContext("2d"), row = ITEM_ROWS.indexOf(id);
    g.drawImage(images.items, 0, row * ART, ART, ART, 0, 0, ART, ART);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "#14100c"; g.fillRect(0, 0, ART, ART);
    g.globalAlpha = 0.3; g.fillStyle = itemInfo(id).color; g.fillRect(0, 0, ART, ART);
    silhouettes[id] = c;
  }
  if (silhouettes[id]) ctx.drawImage(silhouettes[id], x, y, size, size);
  else { ctx.fillStyle = "#222"; ctx.fillRect(x, y, size, size); }
}
const recipeHint = (id) => { const rec = RECIPES.find((r) => r.output === id); return rec ? Object.keys(rec.inputs).map((m) => itemInfo(m).name).join(" + ") : ""; };

function drawOverlay() {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a";
  ctx.fillRect(OV.x, OV.y, OV.w, OV.h);
  ctx.font = "9px monospace";
  OV_TABS.forEach((name, t) => {
    const r = ovTabRect(t);
    ctx.fillStyle = overlay.tab === t ? "#2e7d32" : "#5a4630";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#fff"; ctx.font = "9px monospace";
    ctx.fillText(name, r.x + 3, r.y + 12, r.w - 4);
    drawBadge(r, badgeForTab(t));
  });
  ctx.font = "10px monospace";
  ctx.fillStyle = "#a33";
  ctx.fillRect(OV_CLOSE.x, OV_CLOSE.y, OV_CLOSE.w, OV_CLOSE.h);
  ctx.fillStyle = "#fff";
  ctx.fillText("X", OV_CLOSE.x + 5, OV_CLOSE.y + 12);

  if (overlay.tab === 0) drawMergeTab();
  else if (overlay.tab === 1) drawCollectionTab();
  else if (overlay.tab === 2) drawDepoTab();
  else if (overlay.tab === 3) drawSkillTab();
  else drawHelperTab();
}

function drawMergeTab() {
  RECIPES.forEach((rec, i) => {
    const r = ovRecipeRow(i), found = state.crafted[rec.output] > 0, ok = canCraft(state, rec);
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (found) drawItemIcon(rec.output, r.x + 4, r.y + 4, 16);
    else drawSilhouette(rec.output, r.x + 4, r.y + 4, 16);
    ctx.fillStyle = "#fff";
    ctx.fillText(found ? `${EVOLVED[rec.output].name} (${formatNumber(EVOLVED[rec.output].sellPrice)})` : "???", r.x + 26, r.y + 15);
    let x = r.x + 6;
    for (const id in rec.inputs) {
      const have = state.inventory[id] || 0, need = recipeNeed(state, rec, id);
      ctx.fillStyle = have >= need ? "#9be37a" : "#ff8a80";
      const text = `${itemInfo(id).name} ${formatNumber(have)}/${need}`;
      ctx.fillText(text, x, r.y + 33);
      x += ctx.measureText(text).width + 10;
    }
    const b = ovCraftBtn(i);
    ctx.fillStyle = ok ? "#2e7d32" : "#555";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#fff";
    ctx.fillText("Birleştir", b.x + 4, b.y + 15);
  });
}

function drawCollectionTab() {
  const found = EVOLVED_ORDER.filter((id) => state.crafted[id] > 0).length;
  ctx.fillStyle = "#fff";
  ctx.fillText(`Keşfedilen: ${found}/${EVOLVED_ORDER.length}`, OV.x + 10, OV.y + 38);
  EVOLVED_ORDER.forEach((id, i) => {
    const y = OV.y + 46 + i * 40, got = state.crafted[id] > 0;
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(OV.x + 8, y, OV.w - 16, 36);
    if (got) drawItemIcon(id, OV.x + 14, y + 10, 16);
    else drawSilhouette(id, OV.x + 14, y + 10, 16);
    ctx.fillStyle = got ? "#fff" : "#888";
    ctx.fillText(got ? EVOLVED[id].name : "???", OV.x + 38, y + 15);
    if (!got) { ctx.fillStyle = "#b8a37a"; ctx.fillText("İpucu: " + recipeHint(id), OV.x + 38, y + 28); }
    if (got) {
      ctx.fillStyle = "#ccc";
      ctx.fillText(`Satış ${formatNumber(EVOLVED[id].sellPrice)}  Birleştirilen: ${state.crafted[id]}`, OV.x + 38, y + 28);
    }
  });
}

function drawDepoTab() {
  const ids = depoIds();
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(`Satılabilir: ${formatNumber(inventoryValue(state))} altın`, OV.x + 10, OV.y + 36, OV.w - 20);
  if (!ids.length) { ctx.fillStyle = "#ccc"; ctx.fillText("Depo boş.", OV.x + 10, OV.y + 56); }
  scrollDepo(0);
  ids.forEach((id, i) => {
    if (!depoVisible(i)) return;
    const r = ovDepoRow(i), hb = ovDepoHold(i), sb = ovDepoSell(i), held = state.hold[id];
    ctx.fillStyle = held ? "#2c4a6b" : "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    drawItemIcon(id, r.x + 1, r.y + 3, 14);
    const unit = Math.floor(itemPrice(state, id) * sellMult(state));
    const feed = id === COOP.feed && state.hens > 0;
    ctx.fillStyle = "#fff";
    ctx.fillText(`${itemInfo(id).name} x${formatNumber(state.inventory[id])}`, r.x + 18, r.y + 9, 96);
    ctx.fillStyle = feed ? "#e6c36a" : "#cdbb9a";
    ctx.fillText(feed ? `tavuk yemi: ${state.hens * COOP.feedReserve} ayrıldı` : `${formatNumber(unit)} altın/adet`, r.x + 18, r.y + 18, hb.x - r.x - 22);
    ctx.fillStyle = held ? "#1f5f99" : "#6b5a40";
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText(held ? "SAKLI" : "Sakla", hb.x + hb.w / 2, hb.y + 10);
    const can = sellableCountSingle(id) > 0;
    ctx.fillStyle = can ? "#2e7d32" : "#444";
    ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
    ctx.fillStyle = can ? "#fff" : "#888";
    ctx.fillText("Sat", sb.x + sb.w / 2, sb.y + 10);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "#ccc";
  if (ids.length > DEPO_ROWS) { ctx.textAlign = "right"; ctx.fillText(`${overlay.depoScroll + 1}-${Math.min(ids.length, overlay.depoScroll + DEPO_ROWS)}/${ids.length} (kaydır)`, OV.x + OV.w - 10, OV.y + OV.h - 8); ctx.textAlign = "left"; }
  ctx.fillText("Sakla: Hepsini sat atlar · Sat: yalnız o ürünü satar", OV.x + 10, OV.y + OV.h - 8, ids.length > DEPO_ROWS ? OV.w - 110 : OV.w - 20);
}

// Elle saklanmış olsa da tek ürün satılabilir mi (tavuk yemi payı hariç)
const sellableCountSingle = (id) => Math.max(0, (state.inventory[id] || 0) - (id === COOP.feed ? state.hens * COOP.feedReserve : 0));

// Yardımcılar sekmesi: her satırda ad, açıklama, sayı ve satın alma düğmesi
const ovHelperRow = (i) => ({ x: OV.x + 8, y: OV.y + 26 + i * 32, w: OV.w - 16, h: 30 });
const ovUpgradeRow = (i) => ({ x: OV.x + 8, y: OV.y + 156 + i * 14, w: OV.w - 16, h: 13 });
const ovHelperBtn = (i) => { const r = ovHelperRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 4, w: OV_WIDE.btn, h: 22 }; };
const GREENHOUSE_BTN = { x: OV.x + OV.w - 124, y: OV.y + OV.h - 16, w: 116, h: 13 };
const REBIRTH_BTN = { x: OV.x + 8, y: OV.y + OV.h - 16, w: 150, h: 13 };
const HELPER_COLORS = { farmer: "#e0b84a", seller: "#d4572e", planter: "#4caf50", fisher: "#4f9ad6" };

function drawHelperTab() {
  HELPER_ORDER.forEach((id, i) => {
    const r = ovHelperRow(i), b = ovHelperBtn(i), h = HELPERS[id], cost = helperCost(state, id);
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (ready(images.ui) && UI_ICONS.includes(id)) ctx.drawImage(images.ui, UI_ICONS.indexOf(id) * ART, 0, ART, ART, r.x + 6, r.y + 3, 24, 24);
    else { ctx.fillStyle = HELPER_COLORS[id]; ctx.fillRect(r.x + 6, r.y + 3, 24, 24); }
    ctx.fillStyle = "#fff";
    const n = helperCount(state, id), per = h.interval / skillBonus(state, "harvest") / Math.max(1, n);
    ctx.fillText(`${h.name} x${n}`, r.x + 38, r.y + 13);
    ctx.fillStyle = "#e6c36a";
    ctx.textAlign = "right";
    ctx.fillText(`${per < 10 ? per.toFixed(1) : Math.round(per)} sn/iş`, b.x - 6, r.y + 13);
    ctx.textAlign = "left";
    ctx.fillStyle = "#cdbb9a";
    ctx.fillText(h.desc, r.x + 38, r.y + 25, b.x - r.x - 42);
    const afford = state.money >= cost;
    ctx.fillStyle = afford ? "#2e7d32" : "#5a2a2a";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = afford ? "#fff" : "#ff9a8a";
    ctx.fillText(`Al ${formatNumber(cost)}`, b.x + 6, b.y + 15, b.w - 8);
  });
  UPGRADE_ORDER.forEach((id, i) => {
    const r = ovUpgradeRow(i), u = UPGRADES[id], cost = upgradeCost(state, id), lv = state.upgrades[id];
    ctx.fillStyle = state.money >= cost ? "#2e7d32" : "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#fff";
    ctx.fillText(`${u.name} sv${lv} (+%${Math.round(lv * u.per * 100)})`, r.x + 4, r.y + 10, r.w - 90);
    ctx.textAlign = "right"; ctx.fillText(`Al ${formatNumber(cost)}`, r.x + r.w - 4, r.y + 10); ctx.textAlign = "left";
  });
  const gb = GREENHOUSE_BTN, gc = greenhouseCost(state);
  ctx.fillStyle = gc === Infinity ? "#444" : state.money >= gc ? "#2e7d32" : "#555";
  ctx.fillRect(gb.x, gb.y, gb.w, gb.h);
  ctx.fillStyle = "#fff";
  ctx.fillText(gc === Infinity ? "Sera: maks (3)" : `Sera ${state.greenhouse + 1} ${formatNumber(gc)}`, gb.x + 16, gb.y + 10, gb.w - 18);
  const rb = REBIRTH_BTN, can = canRebirth(state);
  ctx.fillStyle = can ? "#b8860b" : "#444";
  ctx.fillRect(rb.x, rb.y, rb.w, rb.h);
  ctx.fillStyle = "#fff";
  drawIconSized("seed", rb.x + 2, rb.y + 1, 11);
  ctx.fillText(can ? `Yeniden Doğ: +${rebirthGain(state)} tohum` : `Yeniden Doğ (tohum ${state.prestige.seeds})`, rb.x + 16, rb.y + 10, rb.w - 18);
  drawIconSized("greenhouse", gb.x + 2, gb.y + 1, 11);
}

// Yetenek ağacı: çekirdek ortada, 6 gen halka biçiminde; düğüme tıkla = seç, "AL" = satın al
const SK_NODE = 18;
const SK_RX = [42, 84, 126], SK_RY = [20, 40, 60];
let SK_CY = 100; // halkanın OV.y'ye göre merkezi
const SK_BAR = { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16, h: 38 };
const SK_BUY = { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 };

// Düzen değişince (geniş / dikey) pencere ölçüleri yeniden hesaplanır
function applyOverlayLayout(tall, canvasH) {
  if (tall) {
    Object.assign(OV, { x: 2, y: 28, w: 268, h: Math.min(canvasH - 28 - 18, 300) });
    OV_TAB.pitch = 49; OV_TAB.w = 47; OV_WIDE.cell = 54; OV_WIDE.btn = 56;
    SK_RX.splice(0, 3, 38, 76, 114); SK_RY.splice(0, 3, 26, 52, 78); SK_CY = 112;
  } else {
    Object.assign(OV, { x: 24, y: 20, w: 336, h: 236 });
    OV_TAB.pitch = 62; OV_TAB.w = 60; OV_WIDE.cell = 62; OV_WIDE.btn = 76;
    SK_RX.splice(0, 3, 42, 84, 126); SK_RY.splice(0, 3, 20, 40, 60); SK_CY = 100;
  }
  Object.assign(OV_CLOSE, { x: OV.x + OV.w - (tall ? 19 : 22), y: OV.y + 6 });
  Object.assign(SK_BAR, { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16 });
  Object.assign(SK_BUY, { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3 });
  if (tall) { Object.assign(REBIRTH_BTN, { x: OV.x + 8, y: OV.y + OV.h - 34, w: OV.w - 16, h: 14 }); Object.assign(GREENHOUSE_BTN, { x: OV.x + 8, y: OV.y + OV.h - 17, w: OV.w - 16, h: 14 }); }
  else { Object.assign(REBIRTH_BTN, { x: OV.x + 8, y: OV.y + OV.h - 16, w: 150, h: 13 }); Object.assign(GREENHOUSE_BTN, { x: OV.x + OV.w - 124, y: OV.y + OV.h - 16, w: 116, h: 13 }); }
  DEPO_ROWS = Math.max(6, Math.floor((OV.h - 62) / DEPO_PITCH));
}
overlay.skillSel = "core";

function skillPos(sk) {
  const cx = OV.x + OV.w / 2, cy = OV.y + SK_CY;
  if (sk.branch < 0) return { x: cx, y: cy };
  const a = ((-90 + 60 * sk.branch) * Math.PI) / 180;
  return { x: cx + SK_RX[sk.tier - 1] * Math.cos(a), y: cy + SK_RY[sk.tier - 1] * Math.sin(a) };
}
const skillRect = (sk) => { const p = skillPos(sk); return { x: p.x - SK_NODE / 2, y: p.y - SK_NODE / 2, w: SK_NODE, h: SK_NODE }; };
const skillById = (id) => SKILLS.find((x) => x.id === id);
const SKILL_ICONS = ["core", "growth", "harvest", "sell", "plot", "flower", "leaf", "snow", "cauldron", "double", "boot", "bag"]; // skills.png sütun sırası
const SKILL_ICON_BY_EFFECT = { growth: "growth", harvest: "harvest", sell: "sell", plotCost: "plot", spring: "flower", summer: "flower", autumn: "leaf", winter: "snow", mergeCost: "cauldron", mergeDouble: "double", speed: "boot", carry: "bag", luck: "bag" };
const skillIcon = (sk) => (sk.branch < 0 ? "core" : SKILL_ICON_BY_EFFECT[Object.keys(sk.effect)[0]] || "core");
function drawSkillIcon(sk, x, y, size) {
  if (ready(images.skills)) ctx.drawImage(images.skills, SKILL_ICONS.indexOf(skillIcon(sk)) * 8, 0, 8, 8, x, y, size, size);
}
const skillColor = (sk) => (sk.branch < 0 ? "#cfd8dc" : SKILL_BRANCHES[sk.branch].color);

function skillRequirementText(sk) {
  const parts = [];
  if (sk.requires.length) parts.push(sk.requires.map((r) => skillById(r).name).join(" + "));
  if (sk.requiresAny.length) parts.push((sk.requiresAny.length > 1 ? "(" : "") + sk.requiresAny.map((r) => skillById(r).name).join(" veya ") + (sk.requiresAny.length > 1 ? ")" : ""));
  return parts.length ? parts.join(" + ") : "Şart yok";
}

// Açılmış yeteneklerin toplam etkisi: "Büyüme +%25 · Satış +%10 ..."
const SKILL_SUMMARY = [["growth", "Büyüme"], ["harvest", "Yardımcı"], ["sell", "Satış"], ["speed", "Hız"], ["mergeDouble", "Çift ürün"], ["mergeCost", "Malzeme -"], ["plotCost", "Parsel -"], ["spring", "Bahar"], ["summer", "Yaz"], ["autumn", "Güz"], ["winter", "Kış"]];
function skillSummary() {
  const parts = SKILL_SUMMARY.map(([k, label]) => [label, skillSum(state, k)]).filter(([, v]) => v > 0).map(([label, v]) => `${label} ${label.endsWith("-") ? "" : "+"}%${Math.round(v * 100)}`);
  const carry = skillSum(state, "carry");
  if (carry > 0) parts.push(`Çanta +${carry}`);
  return parts.length ? parts.join(" · ") : "Henüz bonus yok: gen aç";
}
function drawSkillTab() {
  ctx.fillStyle = "#fff";
  ctx.fillText(`Puan: ${state.skillPoints}`, OV.x + 8, OV.y + 40);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ccc";
  ctx.fillText(OV.w < 300 ? `Sonraki: ${nextPointHarvests(state)} hasat` : `Sonraki puan: ${nextPointHarvests(state)} hasat`, OV.x + OV.w - 8, OV.y + 40);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  // bağlantı çizgileri (her çift bir kez); iki ucu da açıksa parlak
  ctx.lineWidth = 2;
  const seen = new Set();
  for (const sk of SKILLS) {
    for (const r of sk.requires.concat(sk.requiresAny)) {
      const key = [sk.id, r].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const a = skillPos(skillById(r)), b = skillPos(sk);
      ctx.strokeStyle = state.skills[r] && state.skills[sk.id] ? "#e8d9a0" : state.skills[r] || state.skills[sk.id] ? "#a08a55" : "#4a3a28";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  for (const sk of SKILLS) {
    // 3 durum: kilitli (gri, soluk simge), alınabilir (koyu zemin, gen renkli çerçeve; puan yetiyorsa altın), alınmış (gen rengi dolu)
    const r = skillRect(sk), owned = state.skills[sk.id], avail = skillAvailable(state, sk), col = skillColor(sk);
    const can = avail && state.skillPoints >= sk.cost;
    ctx.fillStyle = can ? "#8a6d1f" : avail ? "#5a4630" : "#2d2d2d";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (owned) { ctx.fillStyle = "#1f160d"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 0.5; ctx.fillStyle = col; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }
    ctx.strokeStyle = overlay.skillSel === sk.id ? "#ffffff" : avail || owned ? col : "#555";
    ctx.lineWidth = overlay.skillSel === sk.id || owned ? 2 : 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.globalAlpha = owned || avail ? 1 : 0.3;
    drawSkillIcon(sk, r.x + 1, r.y + 1, 16);
    ctx.globalAlpha = 1;
  }
  // toplam bonus özeti (açılmış genlerden), çubuğun hemen üstünde
  ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a";
  ctx.fillText(skillSummary(), OV.x + 8, SK_BAR.y - 4, OV.w - 16);
  // gen adı ipucu: üstüne gelinen (yoksa seçili) düğümün yanında küçük etiket
  const tipSk = SKILLS.find((sk) => hit(skillRect(sk), mouse.x, mouse.y)) || skillById(overlay.skillSel);
  if (tipSk.branch >= 0) {
    const tr = skillRect(tipSk), label = `${SKILL_BRANCHES[tipSk.branch].name} ${tipSk.tier}`, tw = Math.ceil(ctx.measureText(label).width) + 6;
    const left = tr.x + tr.w / 2 < OV.x + OV.w / 2 - 20; // sol yarıdakiler sola, diğerleri sağa açılır (komşu düğümü örtmesin)
    const tx = clamp(left ? tr.x - tw - 2 : tr.x + tr.w + 2, OV.x + 4, OV.x + OV.w - tw - 4), ty = tr.y + (tr.h - 11) / 2;
    ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(tx, ty, tw, 11);
    ctx.fillStyle = SKILL_BRANCHES[tipSk.branch].color; ctx.fillRect(tx, ty, 2, 11);
    ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText(label, tx + 4, ty + 9);
  }
  // bilgi çubuğu: ad, açıklama ve şartlar; sağ üstte satın alma düğmesi
  const sel = skillById(overlay.skillSel), bx = SK_BAR.x, by = SK_BAR.y, owned = state.skills[sel.id];
  ctx.fillStyle = "#2c2014";
  ctx.fillRect(bx, by, SK_BAR.w, SK_BAR.h);
  ctx.fillStyle = skillColor(sel);
  ctx.fillRect(bx, by, 3, SK_BAR.h);
  ctx.font = "9px monospace";
  const branchName = sel.branch < 0 ? "" : ` (${SKILL_BRANCHES[sel.branch].name} ${sel.tier}. kademe)`;
  ctx.fillStyle = "#fff";
  drawSkillIcon(sel, bx + 7, by + 3, 8);
  ctx.fillText(`${sel.name}${branchName} - ${owned ? "açık" : sel.cost + " puan"}`, bx + 18, by + 12);
  ctx.fillStyle = "#ddd";
  ctx.fillText(sel.desc, bx + 7, by + 23);
  ctx.fillStyle = owned ? "#9be37a" : skillAvailable(state, sel) ? "#ffd54f" : "#e57373";
  ctx.fillText(owned ? "Bu gen açık" : "Gerek: " + skillRequirementText(sel), bx + 7, by + 34);
  const can = skillAvailable(state, sel) && state.skillPoints >= sel.cost;
  ctx.fillStyle = owned ? "#2e7d32" : can ? "#b8860b" : "#555";
  ctx.fillRect(SK_BUY.x, SK_BUY.y, SK_BUY.w, SK_BUY.h);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(owned ? "AÇIK" : "AL", SK_BUY.x + SK_BUY.w / 2, SK_BUY.y + 11);
  ctx.textAlign = "left";
  ctx.font = "10px monospace";
}

// Bir sonraki hasat puanına kaç hasat kaldı (satıştan da puan gelir)
function nextPointHarvests(st) {
  let h = st.harvests + 1;
  while (harvestPoints(h) <= st.harvestPointsGiven) h++;
  return h - st.harvests;
}

// Pencere açıkken tıklamayı o işler; true döner
function overlayClick(x, y) {
  // dokunmatik için tıklama alanı en az 44 CSS px; komşular arasında en yakını seçilir (pickButton, main.js)
  const top = pickButton(OV_TABS.map((_, t) => ({ ...ovTabRect(t), t })).concat([{ ...OV_CLOSE, close: true }]), x, y);
  if (top) { if (top.close) overlay.open = false; else overlay.tab = top.t; return true; }
  if (overlay.tab === 0) { const b = pickButton(RECIPES.map((rec, i) => ({ ...ovCraftBtn(i), rec })), x, y); if (b) craft(state, b.rec); }
  else if (overlay.tab === 4) {
    const b = pickButton(HELPER_ORDER.map((id, i) => ({ ...ovHelperBtn(i), id })).concat(UPGRADE_ORDER.map((id, i) => ({ ...ovUpgradeRow(i), up: id })), [{ ...GREENHOUSE_BTN, gh: true }, { ...REBIRTH_BTN, rb: true }]), x, y);
    if (b && b.up) buyUpgrade(state, b.up); else if (b && b.gh) buyGreenhouse(state); else if (b && b.rb) rebirthUI(); else if (b) buyHelper(state, b.id);
  }
  else if (overlay.tab === 2) {
    const vis = depoIds().map((id, i) => ({ id, i })).filter((r) => depoVisible(r.i));
    const b = pickButton(vis.map((r) => ({ ...ovDepoHold(r.i), id: r.id })).concat(vis.map((r) => ({ ...ovDepoSell(r.i), id: r.id, sell: true }))), x, y);
    if (b && b.sell) sellItem(state, b.id); else if (b) state.hold[b.id] = !state.hold[b.id];
  }
  else if (overlay.tab === 3) {
    const n = pickButton(SKILLS.map((sk) => ({ ...skillRect(sk), sk })).concat([{ ...SK_BUY, buy: true }]), x, y);
    if (n && n.buy) buySkill(state, skillById(overlay.skillSel)); else if (n) overlay.skillSel = n.sk.id;
  }
  return true;
}
