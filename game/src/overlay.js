// Birleştirme / Koleksiyon / Depo penceresi. main.js'teki ctx, state, images, hit, ART'ı kullanır.
const OV = { x: 24, y: 20, w: 336, h: 236 };
const OV_TABS = ["Birleştir", "Koleksiyon", "Depo", "Yetenek", "Yardımcı", "Çiftlik", "Bahçe", "Görevler"];
// Sekmeler: geniş düzende pencere içinde tek satır; dikeyde pencerenin üstündeki şeritte simgeli (6'dan fazla sekmede iki satır)
const OV_TAB = { pitch: 51, w: 49, font: 8, h: 16, dy: 6, tall: false, rows: 1, per: 6, strip: 32 };
const ovTabRect = (t) => {
  if (!OV_TAB.tall) return { x: OV.x + 4 + t * OV_TAB.pitch, y: OV.y + OV_TAB.dy, w: OV_TAB.w, h: OV_TAB.h };
  const row = Math.floor(t / OV_TAB.per), col = t % OV_TAB.per;
  return { x: OV.x + 2 + col * OV_TAB.pitch, y: OV.y - OV_TAB.strip + 2 + row * (OV_TAB.h + 2), w: OV_TAB.w, h: OV_TAB.h };
};
const OV_TAB_SHORT = ["Birleş.", "Koleks.", "Depo", "Yetenek", "Yardım", "Çiftlik", "Bahçe", "Görev"];
const OV_CLOSE = { x: OV.x + OV.w - 22, y: OV.y + 6, w: 16, h: 16 };
const OV_TAB_ICONS = ["merge", "trophy", "bag", "star", "farmer", "greenhouse", "seed", "orders"];
const OV_WIDE = { cell: 62, btn: 76 }; // düğme genişlikleri; dikey düzende daralır
const MERGE_PITCH = 44, COLL_PITCH = 40;
let MERGE_ROWS = 4, COLL_ROWS = 4; // pencereye sığan satır; fazlası kaydırılır
const mergeList = () => (overlay.mergeOnly ? RECIPES.filter((rec) => canCraft(state, rec)) : RECIPES);
const ovRecipeRow = (i) => ({ x: OV.x + 8, y: OV.y + 44 + (i - overlay.mergeScroll) * MERGE_PITCH, w: OV.w - 16, h: 41 });
const ovMergeFilter = () => ({ x: OV.x + OV.w - 110, y: OV.y + 27, w: 102, h: 14 });
const mergeVisible = (i) => i >= overlay.mergeScroll && i < overlay.mergeScroll + MERGE_ROWS;
const collVisible = (i) => i >= overlay.collScroll && i < overlay.collScroll + COLL_ROWS;
// Sekmeye göre kaydırma: d = ±1 satır (fare tekerleği ya da sürükleme); adım = dokunmatik sürükleme için satır yüksekliği
function scrollOverlay(d) {
  if (overlay.tab === 2) scrollDepo(d);
  else if (overlay.tab === 0) overlay.mergeScroll = clamp(overlay.mergeScroll + d, 0, Math.max(0, mergeList().length - MERGE_ROWS));
  else if (overlay.tab === 1) overlay.collScroll = clamp(overlay.collScroll + d, 0, Math.max(0, EVOLVED_ORDER.length - COLL_ROWS));
  else if (overlay.tab === 5) overlay.perkScroll = clamp(overlay.perkScroll + d, 0, Math.max(0, PERK_ORDER.length - PERK_ROWS));
}
const overlayScrolls = () => overlay.tab <= 2 || (overlay.tab === 5 && overlay.farmView === 1);
const overlayScrollStep = () => (overlay.tab === 0 ? MERGE_PITCH : overlay.tab === 1 ? COLL_PITCH : overlay.tab === 5 ? PERK_PITCH : DEPO_PITCH);
const ovCraftBtn = (i) => { const r = ovRecipeRow(i); return { x: r.x + r.w - OV_WIDE.cell - 6, y: r.y + 8, w: OV_WIDE.cell, h: 25 }; };
let DEPO_ROWS = 12; // pencereye sığan satır; fazlası kaydırılır (fare tekerleği ya da listeyi sürükle)
let DEPO_PITCH = 22, DEPO_BTN = { h: 14, dy: 3 }; // dikeyde satırlar ve düğmeler büyür
const ovDepoRow = (i) => ({ x: OV.x + 8, y: OV.y + 42 + (i - overlay.depoScroll) * DEPO_PITCH, w: OV.w - 16, h: DEPO_PITCH - 2 });
const ovDepoHold = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 76, y: r.y + DEPO_BTN.dy, w: 40, h: DEPO_BTN.h }; };
const ovDepoSell = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 33, y: r.y + DEPO_BTN.dy, w: 31, h: DEPO_BTN.h }; };
const depoVisible = (i) => i >= overlay.depoScroll && i < overlay.depoScroll + DEPO_ROWS;
function scrollDepo(d) { overlay.depoScroll = clamp(overlay.depoScroll + d, 0, Math.max(0, depoIds().length - DEPO_ROWS)); }
const overlay = { open: false, tab: 0, depoScroll: 0, mergeScroll: 0, collScroll: 0, perkScroll: 0, mergeOnly: false, farmView: 0 }; // farmView: 0 çiftlik, 1 Altın Tohum yükseltmeleri

const ITEM_ROWS = EVOLVED_ORDER.slice(0, 4).concat(Object.keys(PRODUCE), EVOLVED_ORDER.slice(4), Object.keys(FRUITS)); // items.png satır sırası: ilk 4 evrimleşmiş, yumurta/balıklar, sonra K26 tarif ürünleri (T26 görselleri sona ekler)
const hasArt = (img, row) => row >= 0 && ready(img) && (row + 1) * ART <= img.naturalHeight;
const depoIds = () => CROP_ORDER.concat(EVOLVED_ORDER, Object.keys(PRODUCE), Object.keys(FRUITS)).filter((id) => state.inventory[id] > 0);

function drawItemIcon(id, x, y, size) {
  const row = ITEM_ROWS.indexOf(id);
  if (hasArt(images.items, row)) ctx.drawImage(images.items, 0, row * ART, ART, ART, x, y, size, size);
  else if (CROP_ORDER.includes(id) && hasArt(images.crops, CROP_ORDER.indexOf(id))) ctx.drawImage(images.crops, 3 * ART, CROP_ORDER.indexOf(id) * ART, ART, ART, x, y, size, size);
  else { ctx.fillStyle = itemInfo(id).color; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); }
}

// Keşfedilmemiş ürün: kararmış silüet + ürün renginde soluk ipucu (önbellekli)
const silhouettes = {};
function drawSilhouette(id, x, y, size) {
  if (!silhouettes[id] && hasArt(images.items, ITEM_ROWS.indexOf(id))) {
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
  ctx.fillRect(OV.x, OV.y - (OV_TAB.tall ? OV_TAB.strip : 0), OV.w, OV.h + (OV_TAB.tall ? OV_TAB.strip : 0));
  ctx.font = "9px monospace";
  OV_TABS.forEach((name, t) => {
    const r = ovTabRect(t);
    ctx.fillStyle = overlay.tab === t ? "#2e7d32" : "#5a4630";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#fff"; ctx.font = `${OV_TAB.font}px monospace`;
    const label = ctx.measureText(name).width > r.w - 4 && OV_TAB_SHORT[t] ? OV_TAB_SHORT[t] : name; // sığmıyorsa kısa ad
    if (OV_TAB.tall) { drawIconSized(OV_TAB_ICONS[t] || "star", r.x + (r.w - 12) / 2, r.y + 3, 12); ctx.textAlign = "center"; ctx.fillText(label, r.x + r.w / 2, r.y + r.h - 4, r.w - 2); ctx.textAlign = "left"; }
    else if (label !== name && OV_TAB_ICONS[t]) drawIconSized(OV_TAB_ICONS[t], r.x + (r.w - 12) / 2, r.y + 2, 12); // T40: kısaltma ("Koleks.") yerine simge, adı ipucunda
    else ctx.fillText(label, r.x + 3, r.y + 11, r.w - 4);
    drawBadge(r, badgeForTab(t));
  });
  ctx.font = OV_TAB.tall ? "14px monospace" : "10px monospace";
  ctx.fillStyle = "#a33";
  ctx.fillRect(OV_CLOSE.x, OV_CLOSE.y, OV_CLOSE.w, OV_CLOSE.h);
  ctx.fillStyle = "#fff";
  if (OV_TAB.tall) { ctx.textAlign = "center"; ctx.fillText("X", OV_CLOSE.x + OV_CLOSE.w / 2, OV_CLOSE.y + OV_CLOSE.h / 2 + 5); ctx.textAlign = "left"; } else ctx.fillText("X", OV_CLOSE.x + 5, OV_CLOSE.y + 12);
  ctx.font = "9px monospace";

  if (overlay.tab === 0) drawMergeTab();
  else if (overlay.tab === 1) drawCollectionTab();
  else if (overlay.tab === 2) drawDepoTab();
  else if (overlay.tab === 3) drawSkillTab();
  else if (overlay.tab === 4) drawHelperTab();
  else if (overlay.tab === 6) drawOrchardTab();
  else if (overlay.tab === 7) drawQuestTab();
  else drawFarmTab();
}

function drawMergeTab() {
  const list = mergeList(), f = ovMergeFilter();
  overlay.mergeScroll = clamp(overlay.mergeScroll, 0, Math.max(0, list.length - MERGE_ROWS));
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(`Tarifler: ${list.length}/${RECIPES.length}`, OV.x + 10, OV.y + 38);
  ctx.fillStyle = overlay.mergeOnly ? "#2e7d32" : "#6b5a40"; ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.fillStyle = "#fff"; ctx.fillRect(f.x + 3, f.y + 3, 8, 8); ctx.fillStyle = overlay.mergeOnly ? "#2e7d32" : "#3b2a1a"; ctx.fillRect(f.x + 4, f.y + 4, 6, 6);
  ctx.fillStyle = "#fff"; ctx.fillText("Yapılabilir", f.x + 15, f.y + 10, f.w - 18);
  if (!list.length) { ctx.fillStyle = "#ccc"; ctx.fillText("Şu an birleştirilebilir bir şey yok.", OV.x + 10, OV.y + 62); }
  list.forEach((rec, i) => {
    if (!mergeVisible(i)) return;
    const r = ovRecipeRow(i), found = state.crafted[rec.output] > 0, ok = canCraft(state, rec), b = ovCraftBtn(i);
    ctx.fillStyle = ok ? "#4a4a25" : "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (ok) { ctx.fillStyle = "#9be37a"; ctx.fillRect(r.x, r.y, 2, r.h); }
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 4, r.y + 5, 30, 30); // sonuç çerçevesi: büyük simge ya da silüet
    if (found) drawItemIcon(rec.output, r.x + 5, r.y + 6, 28); else drawSilhouette(rec.output, r.x + 5, r.y + 6, 28);
    ctx.fillStyle = found ? "#fff" : "#bbb";
    ctx.fillText(found ? `${EVOLVED[rec.output].name} · ${formatNumber(EVOLVED[rec.output].sellPrice)}` : "???", r.x + 40, r.y + 14, b.x - r.x - 44);
    let x = r.x + 40;
    for (const id in rec.inputs) { // malzeme: simge + elde/gereken, karşılanan yeşil, eksik kırmızı
      const have = state.inventory[id] || 0, need = recipeNeed(state, rec, id), good = have >= need, text = `${formatNumber(have)}/${need}`;
      const w = 13 + Math.ceil(ctx.measureText(text).width) + 5;
      if (x + w > b.x - 2) break;
      ctx.fillStyle = good ? "rgba(70,150,60,0.55)" : "rgba(170,60,50,0.55)"; ctx.fillRect(x, r.y + 20, w, 15);
      drawItemIcon(id, x + 1, r.y + 21, 13);
      ctx.fillStyle = good ? "#d8ffc8" : "#ffb4a8"; ctx.fillText(text, x + 15, r.y + 31);
      x += w + 3;
    }
    ctx.fillStyle = ok ? "#2e7d32" : "#555"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = ok ? "#fff" : "#aaa"; ctx.textAlign = "center"; ctx.fillText("Birleştir", b.x + b.w / 2, b.y + 16, b.w - 4); ctx.textAlign = "left";
  });
  drawScrollbar(list.length, MERGE_ROWS, overlay.mergeScroll, OV.y + 44, MERGE_ROWS * MERGE_PITCH - 3);
}

// Pencere içi kaydırma çubuğu (satır sayısı fazlaysa sağ kenarda)
function drawScrollbar(total, rows, scroll, y, h) {
  if (total <= rows) return;
  const bh = Math.max(10, h * rows / total);
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(OV.x + OV.w - 6, y, 4, h);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(OV.x + OV.w - 6, y + (h - bh) * scroll / (total - rows), 4, bh);
}

function drawCollectionTab() {
  const found = EVOLVED_ORDER.filter((id) => state.crafted[id] > 0).length;
  ctx.fillStyle = "#fff";
  ctx.fillText(`Keşfedilen: ${found}/${EVOLVED_ORDER.length}`, OV.x + 10, OV.y + 38);
  overlay.collScroll = clamp(overlay.collScroll, 0, Math.max(0, EVOLVED_ORDER.length - COLL_ROWS));
  EVOLVED_ORDER.forEach((id, i) => {
    if (!collVisible(i)) return;
    const y = OV.y + 46 + (i - overlay.collScroll) * COLL_PITCH, got = state.crafted[id] > 0;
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
  drawScrollbar(EVOLVED_ORDER.length, COLL_ROWS, overlay.collScroll, OV.y + 46, COLL_ROWS * COLL_PITCH - 4);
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
    drawItemIcon(id, r.x + 1, r.y + 3 + (DEPO_PITCH - 22) / 2, 14);
    const unit = Math.floor(itemPrice(state, id) * sellMult(state));
    const feed = feedReserved(state, id) > 0;
    ctx.fillStyle = "#fff";
    ctx.fillText(`${itemInfo(id).name} x${formatNumber(state.inventory[id])}`, r.x + 18, r.y + 9 + (DEPO_PITCH - 22) / 2, 96);
    const mm = marketMult(state, id), trend = mm >= 1.05 ? 1 : mm <= 0.95 ? -1 : 0;
    ctx.fillStyle = feed ? "#e6c36a" : trend > 0 ? "#8bc34a" : trend < 0 ? "#ff8a65" : "#cdbb9a";
    ctx.fillText(feed ? `${id === BARN.feed ? "inek" : "tavuk"} yemi: ${feedReserved(state, id)} ayrıldı` : `${formatNumber(unit)} altın/adet${trend > 0 ? " ▲" : trend < 0 ? " ▼" : ""}`, r.x + 18, r.y + 18 + (DEPO_PITCH - 22) / 2, hb.x - r.x - 22);
    ctx.fillStyle = held ? "#1f5f99" : "#6b5a40";
    ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.fillText(held ? "SAKLI" : "Sakla", hb.x + hb.w / 2, hb.y + hb.h / 2 + 3);
    const can = sellableCountSingle(id) > 0;
    ctx.fillStyle = can ? "#2e7d32" : "#444";
    ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
    ctx.fillStyle = can ? "#fff" : "#888";
    ctx.fillText("Sat", sb.x + sb.w / 2, sb.y + sb.h / 2 + 3);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "#ccc";
  if (ids.length > DEPO_ROWS) { ctx.textAlign = "right"; ctx.fillText(`${overlay.depoScroll + 1}-${Math.min(ids.length, overlay.depoScroll + DEPO_ROWS)}/${ids.length} (kaydır)`, OV.x + OV.w - 10, OV.y + OV.h - 8); ctx.textAlign = "left"; }
  ctx.fillText("Sakla: Hepsini sat atlar · Sat: yalnız o ürünü satar", OV.x + 10, OV.y + OV.h - 8, ids.length > DEPO_ROWS ? OV.w - 110 : OV.w - 20);
}

// Elle saklanmış olsa da tek ürün satılabilir mi (tavuk yemi payı hariç)
const sellableCountSingle = (id) => Math.max(0, (state.inventory[id] || 0) - feedReserved(state, id));

// Yardımcılar sekmesi: her satırda simge, ad, hız, açıklama ve satın alma düğmesi
const ovHelperRow = (i) => ({ x: OV.x + 8, y: OV.y + 27 + i * 36, w: OV.w - 16, h: 33 });
const ovHelperBtn = (i) => { const r = ovHelperRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 4, w: OV_WIDE.btn, h: 24 }; };
const HELPER_SET_KEYS = ["plantMode", "sellMin", "feedFirst", "coordOn", "coordFocus"];
const HELPER_SET_LABEL = { plantMode: "Ekici modu", sellMin: "Satıcı eşiği", feedFirst: "Yem önce", coordOn: "Koordinatör", coordFocus: "Öncelik" };
const ovHelperSetting = (i) => { const w = Math.floor((OV.w - 16 - 16) / 5); return { x: OV.x + 8 + i * (w + 4), y: OV.y + 206, w, h: OV_TAB.tall ? 30 : 28 }; };
const HELPER_COLORS = { farmer: "#e0b84a", seller: "#d4572e", planter: "#4caf50", fisher: "#4f9ad6", coord: "#8e63c9" };
const HELPER_ICON = {}; // özel simgesi olmayan yardımcı için ortak simge eşlemesi (şu an hepsinin kendi simgesi var)

function drawHelperTab() {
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
    ctx.textAlign = "right";
    ctx.fillText(`${per < 10 ? per.toFixed(1) : Math.round(per)} sn/iş`, b.x - 6, r.y + 13);
    ctx.textAlign = "left";
    ctx.fillStyle = "#cdbb9a";
    ctx.fillText(h.desc, r.x + 38, r.y + 26, b.x - r.x - 42);
    const afford = state.money >= cost;
    ctx.fillStyle = afford ? "#2e7d32" : "#5a2a2a";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = afford ? "#fff" : "#ff9a8a";
    ctx.fillText(`Al ${formatNumber(cost)}`, b.x + 6, b.y + 16, b.w - 8);
  });
  HELPER_SET_KEYS.forEach((key, i) => { // davranış ayarları: dokununca sıradaki değer
    const b = ovHelperSetting(i);
    ctx.fillStyle = "#5a4630"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(b.x, b.y + b.h - 3, b.w, 3);
    ctx.fillStyle = "#cdbb9a"; ctx.font = "7px monospace"; ctx.textAlign = "center";
    ctx.fillText(HELPER_SET_LABEL[key], b.x + b.w / 2, b.y + 9, b.w - 4);
    ctx.fillStyle = "#fff"; ctx.font = "9px monospace";
    ctx.fillText(helperSettingName(state, key), b.x + b.w / 2, b.y + b.h - 8, b.w - 4);
    ctx.textAlign = "left";
  });
}

// Bahçe sekmesi (K47): 4 ağaç yuvası; her satırda renkli kare (görsel T41), ad, durum ve satın alma düğmesi
const ovTreeRow = (i) => ({ x: OV.x + 8, y: OV.y + 34 + i * 40, w: OV.w - 16, h: 36 });
const ovTreeBtn = (i) => { const r = ovTreeRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 6, w: OV_WIDE.btn, h: 24 }; };
const TREE_COLORS = { apple: "#d9453b", pear: "#b9c94a", cherry: "#a3142f", peach: "#f5a66b" };
function treeStatus(i) {
  const t = state.orchard[i], info = ORCHARD.trees[i];
  if (!t) return `Olgunlaşma ${Math.round(info.grow / 60)} dk, sonra her ~${info.interval} sn bir meyve`;
  if (!treeReady(state, i)) return `Büyüyor: ${Math.floor(t.age / 60)}/${Math.round(info.grow / 60)} dk`;
  return `Meyve veriyor: ${(info.interval / ORCHARD.rate[currentSeason(state).id]).toFixed(0)} sn/meyve (${SEASON_NAME_TR[currentSeason(state).id]})`;
}
const SEASON_NAME_TR = { spring: "ilkbahar", summer: "yaz", autumn: "sonbahar", winter: "kış" };
function drawOrchardTab() {
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Meyve ağaçları: sonsuz meyve verir, kışın yavaşlar (meyve: ${formatNumber(state.stats.fruit)})`, OV.x + 8, OV.y + 31, OV.w - 16);
  ORCHARD.trees.forEach((info, i) => {
    const r = ovTreeRow(i), b = ovTreeBtn(i), t = state.orchard[i];
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#33261a"; ctx.fillRect(r.x + 3, r.y + 2, 32, 32);
    const frame = !t ? 3 : !treeReady(state, i) ? (t.age / info.grow < 0.35 ? 0 : 1) : t.clock >= info.interval * 0.5 ? 3 : 2; // boş yuva: soluk meyveli ağaç önizlemesi
    if (ready(images.orchard)) { ctx.globalAlpha = t ? 1 : 0.4; ctx.drawImage(images.orchard, frame * ART, i * ART, ART, ART, r.x + 3, r.y + 2, 32, 32); ctx.globalAlpha = 1; }
    else { ctx.fillStyle = TREE_COLORS[info.id]; ctx.fillRect(r.x + 7, r.y + 6, 24, 24); }
    ctx.fillStyle = "#fff"; ctx.fillText(info.name, r.x + 40, r.y + 14, b.x - r.x - 46);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(treeStatus(i), r.x + 40, r.y + 28, b.x - r.x - 46);
    if (t) { ctx.fillStyle = "#33261a"; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = "#8a7d68"; ctx.fillText("Dikili", b.x + 6, b.y + 16, b.w - 8); return; }
    const afford = state.money >= info.cost;
    ctx.fillStyle = afford ? "#2e7d32" : "#5a2a2a"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = afford ? "#fff" : "#ff9a8a"; ctx.fillText(`Dik ${formatNumber(info.cost)}`, b.x + 6, b.y + 16, b.w - 8);
  });
}

// Görevler sekmesi (K52): 3 görev, ilerleme çubuğu ve kalan süre (geçici düz arayüz; tasarımcı yeniden çizebilir)
const ovQuestRow = (i) => ({ x: OV.x + 8, y: OV.y + 34 + i * 48, w: OV.w - 16, h: 44 });
function drawQuestTab() {
  ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Görevler yalnızca çevrimiçi ilerler. Tamamlanan: ${state.stats.quests}`, OV.x + 8, OV.y + 31, OV.w - 16);
  for (let i = 0; i < QUESTS.slots; i++) {
    const r = ovQuestRow(i), q = state.quests[i];
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#33261a"; ctx.fillRect(r.x + 4, r.y + 6, 32, 32);
    if (!q || !q.type) { ctx.fillStyle = "#8a7d68"; ctx.fillText("Yeni görev geliyor...", r.x + 44, r.y + 26); continue; }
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
}

// Çiftlik sekmesi: sera, kalıcı yatırımlar ve Yeniden Doğuş paneli
const ovFarmGH = () => ({ x: OV.x + 8, y: OV.y + 28, w: OV.w - 16, h: 30 });
const ovFarmGHBtn = () => { const r = ovFarmGH(); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 4, w: OV_WIDE.btn, h: 22 }; };
const ovUpgradeRow = (i) => ({ x: OV.x + 8, y: OV.y + 62 + i * 30, w: OV.w - 16, h: 26 });
const ovUpgradeBtn = (i) => { const r = ovUpgradeRow(i); return { x: r.x + r.w - OV_WIDE.btn - 6, y: r.y + 2, w: OV_WIDE.btn, h: 22 }; };
const ovRebirthPanel = () => ({ x: OV.x + 8, y: OV.y + 62 + 3 * 30 + 2, w: OV.w - 16, h: OV.h - (62 + 3 * 30 + 2) - 6 });
const ovRebirthBtn = () => { const r = ovRebirthPanel(); return { x: r.x + 6, y: r.y + r.h - 24, w: Math.round((r.w - 12) * 0.6) - 2, h: 20 }; };
const ovPerkOpenBtn = () => { const r = ovRebirthPanel(), b = ovRebirthBtn(); return { x: b.x + b.w + 4, y: b.y, w: r.x + r.w - 6 - (b.x + b.w + 4), h: 20 }; };
const ovPerkBack = () => ({ x: OV.x + OV.w - 58, y: OV.y + 25, w: 50, h: 18 });
const PERK_PITCH = 25;
let PERK_ROWS = 7; // pencereye sığan yükseltme satırı; fazlası kaydırılır (applyOverlayLayout)
const ovPerkRow = (i) => ({ x: OV.x + 8, y: OV.y + 46 + (i - overlay.perkScroll) * PERK_PITCH, w: OV.w - 16, h: 23 });
const perkVisible = (i) => i >= overlay.perkScroll && i < overlay.perkScroll + PERK_ROWS;
const ovPerkBtn = (i) => { const r = ovPerkRow(i); return { x: r.x + r.w - OV_WIDE.btn + 14, y: r.y + 2, w: OV_WIDE.btn - 20, h: 19 }; };

function drawBuyBtn(b, label, afford, maxed) {
  ctx.fillStyle = maxed ? "#444" : afford ? "#2e7d32" : "#5a2a2a";
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = maxed ? "#999" : afford ? "#fff" : "#ff9a8a";
  ctx.fillText(label, b.x + 6, b.y + b.h / 2 + 3, b.w - 8);
}

function drawFarmTab() {
  if (overlay.farmView === 1) { drawPerkView(); return; }
  const g = ovFarmGH(), gb = ovFarmGHBtn(), gc = greenhouseCost(state);
  ctx.fillStyle = "#4d3a25"; ctx.fillRect(g.x, g.y, g.w, g.h);
  drawIconSized("greenhouse", g.x + 6, g.y + 5, 20);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Sera sv${state.greenhouse}/${GREENHOUSE.costs.length}`, g.x + 32, g.y + 12);
  for (let k = 0; k < GREENHOUSE.costs.length; k++) { ctx.fillStyle = k < state.greenhouse ? "#4caf50" : "#2a1f14"; ctx.fillRect(g.x + 32 + k * 14, g.y + 18, 12, 5); }
  ctx.fillStyle = "#cdbb9a";
  ctx.fillText(state.greenhouse < GREENHOUSE.costs.length ? `Alınca: mevsim cezası en çok %${Math.round((1 - GREENHOUSE.floors[state.greenhouse]) * 100)}` : "En üst seviye", g.x + 78, g.y + 23, gb.x - g.x - 82);
  drawBuyBtn(gb, gc === Infinity ? "Maks" : `Al ${formatNumber(gc)}`, state.money >= gc, gc === Infinity);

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
    drawBuyBtn(b, `Al ${formatNumber(cost)}`, state.money >= cost, false);
  });

  const p = ovRebirthPanel(), rb = ovRebirthBtn(), can = canRebirth(state), gain = rebirthGain(state), seeds = state.prestige.seeds;
  ctx.fillStyle = "#4a3320"; ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = can ? "#b8860b" : "#6b5a40"; ctx.fillRect(p.x, p.y, p.w, 2);
  drawIconSized("seed", p.x + 5, p.y + 5, 14);
  ctx.fillStyle = "#fff";
  ctx.fillText(`Yeniden Doğuş: ${seeds} Altın Tohum (gelir x${seedMult(seeds).toFixed(2)})`, p.x + 24, p.y + 14, p.w - 28);
  ctx.fillStyle = "#e6c36a";
  const soldNow = tourSold(state), soldNeed = rebirthMinSold(state);
  ctx.fillText(can ? `Şimdi: +${gain} tohum, gelir x${seedMult(seeds + gain).toFixed(2)}` : `Gerek: ${state.plots.length}/${EXPANSION.maxPlots} tarla, satış ${formatNumber(Math.min(soldNow, soldNeed))}/${formatNumber(soldNeed)}`, p.x + 6, p.y + 27, p.w - 12);
  ctx.fillStyle = "#cdbb9a";
  ctx.fillText("Sıfırlanır: para, tarla, çiftçi, yardımcı, tavuk, sera, yatırım", p.x + 6, p.y + 40, p.w - 12);
  ctx.fillText("Kalır: yetenek, başarım, koleksiyon, Altın Tohum", p.x + 6, p.y + 51, p.w - 12);
  ctx.fillStyle = can ? "#b8860b" : "#444"; ctx.fillRect(rb.x, rb.y, rb.w, rb.h);
  ctx.fillStyle = can ? "#fff" : "#999"; ctx.textAlign = "center";
  ctx.fillText(can ? `YENİDEN DOĞ +${gain}` : "Henüz hazır değil", rb.x + rb.w / 2, rb.y + 13, rb.w - 4);
  const pb = ovPerkOpenBtn(), av = perkAvailable(state);
  ctx.fillStyle = av > 0 ? "#2e7d32" : "#4a4033"; ctx.fillRect(pb.x, pb.y, pb.w, pb.h);
  ctx.fillStyle = av > 0 ? "#fff" : "#bbb";
  ctx.fillText(`Tohum harca (${av})`, pb.x + pb.w / 2, pb.y + 13, pb.w - 4);
  ctx.textAlign = "left";
}

// Altın Tohum yükseltmeleri: kalıcı, yeniden doğuşta kalır
function drawPerkView() {
  const av = perkAvailable(state), bk = ovPerkBack();
  ctx.fillStyle = "#fff";
  drawIconSized("seed", OV.x + 8, OV.y + 27, 14);
  ctx.fillText(`Altın Tohum: ${av} harcanabilir`, OV.x + 26, OV.y + 38, bk.x - OV.x - 30);
  ctx.fillStyle = "#6b5a40"; ctx.fillRect(bk.x, bk.y, bk.w, bk.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("< Geri", bk.x + bk.w / 2, bk.y + 12); ctx.textAlign = "left";
  overlay.perkScroll = clamp(overlay.perkScroll, 0, Math.max(0, PERK_ORDER.length - PERK_ROWS));
  PERK_ORDER.forEach((id, i) => {
    if (!perkVisible(i)) return;
    const p = PERKS[id], l = perkLevel(state, id), r = ovPerkRow(i), b = ovPerkBtn(i), cost = perkCost(state, id), can = cost <= av;
    ctx.fillStyle = "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#fff"; ctx.fillText(p.name, r.x + 5, r.y + 10, b.x - r.x - 40);
    for (let k = 0; k < p.costs.length; k++) { ctx.fillStyle = k < l ? "#e6c36a" : "#2a1f14"; ctx.fillRect(b.x - 6 - (p.costs.length - k) * 6, r.y + 4, 5, 5); }
    ctx.fillStyle = "#cdbb9a"; ctx.fillText(p.desc(p.values[Math.min(l, p.values.length - 1)]), r.x + 5, r.y + 20, b.x - r.x - 10);
    ctx.fillStyle = cost === Infinity ? "#33261a" : can ? "#2e7d32" : "#5a2a2a"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = cost === Infinity ? "#8a7d68" : can ? "#fff" : "#ff9a8a"; ctx.textAlign = "center";
    ctx.fillText(cost === Infinity ? "Maks" : `Al ${cost}`, b.x + b.w / 2, b.y + 12, b.w - 4); ctx.textAlign = "left";
  });
  drawScrollbar(PERK_ORDER.length, PERK_ROWS, overlay.perkScroll, OV.y + 46, PERK_ROWS * PERK_PITCH - 2);
}
const UPGRADE_ICONS = { growth: "fertilizer", sell: "stall", harvest: "training" };
const UPGRADE_EFFECT = { growth: "Büyüme hızı", sell: "Satış geliri", harvest: "Yardımcı hızı" };

// Yetenek ağacı: çekirdek ortada, 6 gen halka biçiminde; düğüme tıkla = seç, "AL" = satın al
let SK_NODE = 18;
const SK_RX = [42, 84, 126], SK_RY = [20, 40, 60];
let SK_CY = 100; // halkanın OV.y'ye göre merkezi
const SK_BAR = { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16, h: 38 };
const SK_BUY = { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 };

// Düzen değişince (geniş / dikey) pencere ölçüleri yeniden hesaplanır
function applyOverlayLayout(tall, canvasH) {
  const n = OV_TABS.length;
  if (tall) {
    const rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows), th = rows === 1 ? 30 : 26, strip = rows * (th + 2) + 2, w = Math.floor((268 - 4 - 32) / per) - 2;
    Object.assign(OV, { x: 2, y: 30 + strip, w: 268, h: Math.min(canvasH - 30 - strip - 14, 292) });
    Object.assign(OV_TAB, { pitch: w + 2, w, font: 8, h: th, dy: 0, tall: true, rows, per, strip }); OV_WIDE.cell = 54; OV_WIDE.btn = 56;
    SK_RX.splice(0, 3, 38, 76, 114); SK_RY.splice(0, 3, 28, 56, 84); SK_CY = 112; SK_NODE = 24; DEPO_PITCH = 30; DEPO_BTN = { h: 22, dy: 4 };
  } else {
    Object.assign(OV, { x: 24, y: 20, w: 336, h: 236 });
    const pitch = Math.floor((336 - 4 - 28) / n);
    Object.assign(OV_TAB, { pitch, w: pitch - 2, font: 8, h: 16, dy: 6, tall: false, rows: 1, per: n, strip: 0 }); OV_WIDE.cell = 62; OV_WIDE.btn = 76;
    SK_RX.splice(0, 3, 42, 84, 126); SK_RY.splice(0, 3, 20, 40, 60); SK_CY = 100; SK_NODE = 18; DEPO_PITCH = 22; DEPO_BTN = { h: 14, dy: 3 };
  }
  Object.assign(OV_CLOSE, tall ? { x: OV.x + OV.w - 32, y: OV.y - OV_TAB.strip + 2, w: 30, h: Math.min(30, OV_TAB.h) } : { x: OV.x + OV.w - 22, y: OV.y + 6, w: 16, h: 16 });
  Object.assign(SK_BAR, { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16 });
  Object.assign(SK_BUY, tall ? { x: SK_BAR.x + SK_BAR.w - 56, y: SK_BAR.y + 2, w: 52, h: 24 } : { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 });
  DEPO_ROWS = Math.max(6, Math.floor((OV.h - 62) / DEPO_PITCH)); PERK_ROWS = Math.max(4, Math.floor((OV.h - 48) / PERK_PITCH));
  MERGE_ROWS = Math.max(3, Math.floor((OV.h - 48) / MERGE_PITCH)); COLL_ROWS = Math.max(3, Math.floor((OV.h - 50) / COLL_PITCH));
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
    drawSkillIcon(sk, r.x + (r.w - 16) / 2, r.y + (r.h - 16) / 2, 16);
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
  if (top) { if (top.close) overlay.open = false; else { overlay.tab = top.t; overlay.farmView = 0; } return true; }
  if (overlay.tab === 0) {
    const list = mergeList(), b = pickButton(list.map((rec, i) => ({ ...ovCraftBtn(i), rec, vis: mergeVisible(i) })).filter((r) => r.vis).concat([{ ...ovMergeFilter(), filter: true }]), x, y);
    if (b && b.filter) { overlay.mergeOnly = !overlay.mergeOnly; overlay.mergeScroll = 0; } else if (b) craft(state, b.rec);
  }
  else if (overlay.tab === 4) {
    const b = pickButton(HELPER_ORDER.map((id, i) => ({ ...ovHelperBtn(i), id })).concat(HELPER_SET_KEYS.map((key, i) => ({ ...ovHelperSetting(i), key }))), x, y);
    if (b && b.key) cycleHelperSetting(state, b.key); else if (b) buyHelper(state, b.id);
  }
  else if (overlay.tab === 5) {
    if (overlay.farmView === 1) {
      const b = pickButton(PERK_ORDER.map((id, i) => ({ ...ovPerkBtn(i), perk: id })).filter((x, i) => perkVisible(i)).concat([{ ...ovPerkBack(), back: true }]), x, y);
      if (b && b.back) overlay.farmView = 0; else if (b && buyPerk(state, b.perk)) { sfx("achievement", performance.now()); notify(`${PERKS[b.perk].name} alındı`, 1500); }
      return true;
    }
    const b = pickButton(UPGRADE_ORDER.map((id, i) => ({ ...ovUpgradeBtn(i), up: id })).concat([{ ...ovFarmGHBtn(), gh: true }, { ...ovRebirthBtn(), rb: true }, { ...ovPerkOpenBtn(), perks: true }]), x, y);
    if (b && b.up) buyUpgrade(state, b.up); else if (b && b.gh) buyGreenhouse(state); else if (b && b.rb) rebirthUI(); else if (b && b.perks) overlay.farmView = 1;
  }
  else if (overlay.tab === 6) {
    const b = pickButton(ORCHARD.trees.map((t, i) => ({ ...ovTreeBtn(i), i })), x, y);
    if (b && buyTree(state, b.i)) { sfx("achievement", performance.now()); notify(`${ORCHARD.trees[b.i].name} dikildi`, 1500); }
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

// Dokunmatik denetimi için: açık pencerenin tıklanabilir görünür dikdörtgenleri ({ad, rect, en az CSS px}); hit alanı pickButton ile ayrıca 44 CSS px'e genişler
function overlayTargets() {
  const out = OV_TABS.map((n, t) => ({ name: "sekme " + n, rect: ovTabRect(t), min: 36 })).concat([{ name: "kapat", rect: OV_CLOSE, min: 36 }]);
  const add = (name, rect, min = 28) => out.push({ name, rect, min });
  if (overlay.tab === 0) mergeList().forEach((rec, i) => { if (mergeVisible(i)) add("birleştir " + rec.output, ovCraftBtn(i)); });
  else if (overlay.tab === 2) depoIds().forEach((id, i) => { if (depoVisible(i)) { add("sakla " + id, ovDepoHold(i)); add("sat " + id, ovDepoSell(i)); } });
  else if (overlay.tab === 3) { SKILLS.forEach((sk) => add("yetenek " + sk.id, skillRect(sk), 32)); add("yetenek al", SK_BUY); }
  else if (overlay.tab === 4) { HELPER_ORDER.forEach((id, i) => add("yardımcı " + id, ovHelperBtn(i))); HELPER_SET_KEYS.forEach((key, i) => add("ayar " + key, ovHelperSetting(i))); }
  else if (overlay.tab === 6) ORCHARD.trees.forEach((t, i) => add("ağaç " + t.id, ovTreeBtn(i)));
  else if (overlay.tab === 5) {
    if (overlay.farmView === 1) { PERK_ORDER.forEach((id, i) => { if (perkVisible(i)) add("tohum " + id, ovPerkBtn(i), 26); }); add("geri", ovPerkBack(), 24); }
    else { UPGRADE_ORDER.forEach((id, i) => add("yatırım " + id, ovUpgradeBtn(i))); add("sera", ovFarmGHBtn()); add("yeniden doğ", ovRebirthBtn()); add("tohum harca", ovPerkOpenBtn()); }
  }
  return out;
}
