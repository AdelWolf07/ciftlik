// Pencere 1/4 (K49): çerçeve, sekmeler, Birleştirme / Koleksiyon / Depo penceresi. main.js'teki ctx, state, images, hit, ART'ı kullanır.
const OV = { x: 24, y: 34, w: 336, h: 236 };
const OV_TABS = ["Birleştir", "Koleksiyon", "Depo", "Yetenek", "Yardımcı", "Çiftlik", "Bahçe", "Görevler", "İstatistik", "Önlem", "Rehber", "Defter", "Tesis", "Melezlik"];
// T86: sekmeler 4 grupta; pencerenin üstündeki şeritte iki satır: grup düğmeleri (sağda kapat) ve etkin grubun sekmeleri (simge + tam ad).
// Sekme numaraları (overlay.tab) değişmedi; yalnız gezinme sırası ve yerleşim gruplara göre.
const OV_GROUPS = [
  { name: "Çiftlik", tabs: [5, 6, 9, 12] },
  { name: "Üretim", tabs: [0, 2, 4, 13] },
  { name: "İlerleme", tabs: [3, 7, 8, 11] },
  { name: "Bilgi", tabs: [1, 10] },
];
yerelDizi(OV_TABS, "sekme."); OV_GROUPS.forEach((g, i) => yerel(g, "grup." + i, { name: "" })); // K87: sekme ve grup adları dil tablosundan
const OV_TAB_ORDER = OV_GROUPS.flatMap((g) => g.tabs); // sol/sağ ok bu sırada gezer
const ovTabOn = (t) => (t === 11 ? defterOn() : t === 12 ? tesisOn() : t === 13 ? melezlikOn() : true); // T114: Defter sekmesi yalnız günlük giriş/etkinlik verisi varken
const OV_TAB = { font: 8, h: 14, gap: 2, tall: false, strip: 34 };
const ovGroupOf = (t) => OV_GROUPS.findIndex((g) => g.tabs.includes(t));
const ovStripY = () => OV.y - OV_TAB.strip + 2;
const ovGroupRect = (g) => {
  const n = OV_GROUPS.length, avail = OV.w - 4 - OV_CLOSE.w - 2 * OV_TAB.gap, w = Math.floor((avail - OV_TAB.gap * (n - 1)) / n);
  return { x: OV.x + 2 + g * (w + OV_TAB.gap), y: ovStripY(), w, h: OV_TAB.h };
};
const ovTabRect = (t) => { // yalnız etkin grubun sekmeleri görünür; yerleşim her sekme için grubundaki sırasına göre
  const g = OV_GROUPS[ovGroupOf(t)], tabs = g.tabs.filter(ovTabOn), n = tabs.length, w = Math.floor((OV.w - 4 - OV_TAB.gap * (n - 1)) / n);
  return { x: OV.x + 2 + tabs.indexOf(t) * (w + OV_TAB.gap), y: ovStripY() + OV_TAB.h + OV_TAB.gap, w, h: OV_TAB.h };
};
function ovFixTab() { if (ovGroupOf(overlay.tab) < 0) ovSetTab(OV_TAB_ORDER[0]); else if (!ovTabOn(overlay.tab)) ovSetTab(3); } // K90: geçersiz sekme indeksi ilk sekmeye döner
const ovVisibleTabs = () => OV_GROUPS[ovGroupOf(overlay.tab)].tabs.filter(ovTabOn);
function ovSetTab(t) { overlay.tab = t; overlay.farmView = 0; overlay.helperView = 0; }
function ovStepTab(d) { const ord = OV_TAB_ORDER.filter(ovTabOn), i = ord.indexOf(overlay.tab); ovSetTab(ord[(i + d + ord.length) % ord.length]); }
const ovGroupBadge = (g) => OV_GROUPS[g].tabs.reduce((a, t) => a + badgeForTab(t), 0);
// "?" simge değil, çizilen bir işaret (Rehber sekmesi)
function ovTabIcon(name, x, y, size) {
  if (name !== "?") { drawIconSized(name, x, y, size); return; }
  const f = ctx.font, a = ctx.textAlign; ctx.font = `bold ${size}px monospace`; ctx.textAlign = "center"; ctx.fillStyle = "#ffe082"; ctx.fillText("?", x + size / 2, y + size - 1); ctx.font = f; ctx.textAlign = a;
}
const OV_CLOSE = { x: OV.x + OV.w - 20, y: OV.y - 32, w: 18, h: 14 };
const OV_TAB_ICONS = ["merge", "trophy", "bag", "star", "farmer", "greenhouse", "seed", "orders", "training", "rain", "?", "festival", "stall", "seed"];
const OV_WIDE = { cell: 62, btn: 76 }; // düğme genişlikleri; dikey düzende daralır
const MERGE_PITCH = 44, COLL_PITCH = 40;
let MERGE_ROWS = 4, COLL_ROWS = 4; // pencereye sığan satır; fazlası kaydırılır
// T94: keşfedilmemiş ve şu an yapılamayan tarifler tek "Kilitli tarifler (N)" satırında toplanır (dokununca açılır); yapılabilir keşfedilmemiş tarif normal satırda kalır
const recipeFound = (rec) => state.crafted[rec.output] > 0;
function mergeList() {
  if (overlay.mergeOnly) return RECIPES.filter((rec) => canCraft(state, rec));
  const pool = recipePool(state), open = pool.filter((rec) => recipeFound(rec) || canCraft(state, rec)), locked = pool.filter((rec) => !recipeFound(rec) && !canCraft(state, rec));
  return locked.length ? open.concat([{ lockedRow: true, count: locked.length }], overlay.mergeLockedOpen ? locked : []) : open;
}
const ovRecipeRow = (i) => ({ x: OV.x + 8, y: OV.y + 44 + (i - overlay.mergeScroll) * MERGE_PITCH, w: OV.w - 16, h: 41 });
const ovMergeFilter = () => ({ x: OV.x + OV.w - 110, y: OV.y + 27, w: 102, h: 14 });
const mergeVisible = (i) => i >= overlay.mergeScroll && i < overlay.mergeScroll + MERGE_ROWS;
const collVisible = (i) => i >= overlay.collScroll && i < overlay.collScroll + COLL_ROWS;
// Sekmeye göre kaydırma: d = ±1 satır (fare tekerleği ya da sürükleme); adım = dokunmatik sürükleme için satır yüksekliği
function scrollOverlay(d) {
  if (overlay.tab === 2) scrollDepo(d);
  else if (overlay.tab === 0) overlay.mergeScroll = clamp(overlay.mergeScroll + d, 0, Math.max(0, mergeList().length - MERGE_ROWS));
  else if (overlay.tab === 1) overlay.collScroll = clamp(overlay.collScroll + d, 0, Math.max(0, COLLECTION.length - COLL_ROWS));
  else if (overlay.tab === 3) overlay.skillScroll = clamp((overlay.skillScroll || 0) + d, 0, Math.max(0, SK_ROWCOUNT() - skillRows()));
  else if (overlay.tab === 10) guideScrollBy(d);
  else if (overlay.tab === 5) overlay.perkScroll = clamp(overlay.perkScroll + d, 0, Math.max(0, perkRows().length - PERK_ROWS));
}
const overlayScrolls = () => overlay.tab <= 3 || overlay.tab === 10 || (overlay.tab === 5 && overlay.farmView === 1);
const overlayScrollStep = () => (overlay.tab === 0 ? MERGE_PITCH : overlay.tab === 1 ? COLL_PITCH : overlay.tab === 5 ? PERK_PITCH : overlay.tab === 10 ? guideLinePitch() : overlay.tab === 3 ? SK_PITCH : DEPO_PITCH);
const ovCraftBtn = (i) => { const r = ovRecipeRow(i); return { x: r.x + r.w - OV_WIDE.cell - 6, y: r.y + 8, w: OV_WIDE.cell, h: 25 }; };
let DEPO_ROWS = 12; // pencereye sığan satır; fazlası kaydırılır (fare tekerleği ya da listeyi sürükle)
let DEPO_PITCH = 22, DEPO_BTN = { h: 14, dy: 3 }; // dikeyde satırlar ve düğmeler büyür
const ovDepoRow = (i) => ({ x: OV.x + 8, y: OV.y + 42 + (i - overlay.depoScroll) * DEPO_PITCH, w: OV.w - 16, h: DEPO_PITCH - 2 });
const ovDepoHold = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 76, y: r.y + DEPO_BTN.dy, w: 40, h: DEPO_BTN.h }; };
const ovDepoSell = (i) => { const r = ovDepoRow(i); return { x: r.x + r.w - 33, y: r.y + DEPO_BTN.dy, w: 31, h: DEPO_BTN.h }; };
const depoVisible = (i) => i >= overlay.depoScroll && i < overlay.depoScroll + DEPO_ROWS;
function scrollDepo(d) { overlay.depoScroll = clamp(overlay.depoScroll + d, 0, Math.max(0, depoIds().length - DEPO_ROWS)); }
const overlay = { open: false, tab: 0, lastTab: {}, depoScroll: 0, mergeScroll: 0, collScroll: 0, perkScroll: 0, perkConfirm: false, mergeOnly: false, mergeLockedOpen: false, farmView: 0, helperView: 0 }; // farmView: 0 çiftlik, 1 Altın Tohum yükseltmeleri

const ITEM_ROWS = EVOLVED_ORDER.slice(0, 4).concat(Object.keys(PRODUCE).filter((id) => !PRODUCE_NEW.includes(id)), EVOLVED_ORDER.slice(4, 11), Object.keys(FRUITS), EVOLVED_ORDER.slice(11, 13), Object.keys(RARE_FISH), EVOLVED_ORDER.slice(13, -2), PRODUCE_NEW, EVOLVED_ORDER.slice(-2), Object.keys(EVOLVED).filter((id) => EVOLVED[id].factory)); // son 2: giriş ödülü tarifleri (görselleri sona eklendi), mevcut satırları kaydırmasın; en sonda tesis ürünleri (un, ekmek, makarna, tereyağı, reçel); items.png satır sırası: ilk 4 evrimleşmiş, yumurta/balıklar, sonra K26 tarif ürünleri (T26 görselleri sona ekler)
const hasArt = (img, row) => row >= 0 && ready(img) && (row + 1) * ART <= img.naturalHeight;
const depoIds = () => CROP_ORDER.concat(EVOLVED_ORDER, HYBRIDS.map((h) => h.crop), FACTORIES.flatMap((f) => f.recipes.map((r) => r.output)), Object.keys(PRODUCE), Object.keys(FRUITS), Object.keys(RARE_FISH)).filter((id) => state.inventory[id] > 0);

function drawItemIcon(id, x, y, size) {
  const row = ITEM_ROWS.indexOf(id);
  if (hasArt(images.items, row)) ctx.drawImage(images.items, 0, row * ART, ART, ART, x, y, size, size);
  else if (CROP_ORDER.includes(id) && hasArt(images.crops, CROP_ORDER.indexOf(id))) drawHarvest(CROP_ORDER.indexOf(id), x, y, size, size);
  else if (EVOLVED[id] && EVOLVED[id].hybrid) { // melez: iki ebeveyn ürünün yarım ikonu (kendi görseli yok)
    const h = HYBRIDS.find((q) => q.crop === id), half = size / 2;
    for (const [k, p] of [[0, h.a], [1, h.b]]) { ctx.save(); ctx.beginPath(); ctx.rect(x + k * half, y, half, size); ctx.clip(); drawHarvest(CROP_ORDER.indexOf(p), x, y, size, size); ctx.restore(); }
  } else { ctx.fillStyle = itemInfo(id).color; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); }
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

// T71: ortak pencere düğmesi. Durumlar: normal / üzerine gelme / basılı / devre dışı. kind: ok (yeşil), no (para yetmiyor, kırmızı, devre dışı), off (pasif gri), max (tamam), blue (sakla açık), plain (nötr).
// sub: küçük ikinci satır (ör. "eksik 3.2K"). Tıklama alanı değişmez (pickButton); yalnız çizim.
const OV_BTN_COL = { ok: ["#2e7d32", "#3f9a44", "#1f5c24", "#fff"], no: ["#5a2a2a", "#5a2a2a", "#5a2a2a", "#ff9a8a"], off: ["#444", "#444", "#444", "#999"], max: ["#33261a", "#33261a", "#33261a", "#8a7d68"], blue: ["#1f5f99", "#2b73b3", "#164a78", "#fff"], plain: ["#6b5a40", "#7d6a4b", "#574830", "#fff"] };
let ovDown = false; // fare ya da parmak tuvalde basılı (main.js)
const ovHover = (b) => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
function ovBtn(b, label, kind, sub) {
  const c = OV_BTN_COL[kind] || OV_BTN_COL.ok, live = kind === "ok" || kind === "blue" || kind === "plain", hov = live && ovHover(b), prs = hov && ovDown;
  ctx.fillStyle = prs ? c[2] : hov ? c[1] : c[0]; ctx.fillRect(b.x, b.y, b.w, b.h);
  if (live && !prs) { ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(b.x, b.y, b.w, 1); ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(b.x, b.y + b.h - 1, b.w, 1); } // kabartma: basılıyken düz
  const off = prs ? 1 : 0, f = ctx.font, ta = ctx.textAlign;
  ctx.fillStyle = c[3]; ctx.textAlign = "center";
  if (sub) { ctx.fillText(label, b.x + b.w / 2, b.y + 10 + off, b.w - 6); ctx.font = "7px monospace"; ctx.fillText(sub, b.x + b.w / 2, b.y + b.h - 4 + off, b.w - 6); }
  else ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 3 + off, b.w - 6);
  ctx.font = f; ctx.textAlign = ta;
}
// T71: pencere açılış/kapanış: 120 ms solma ve 10 px kayma (hareketi azalt: anında)
const OV_ANIM_MS = 120;
const ovAnim = { t: 0, p: 0 };
function ovAnimStep() {
  const now = performance.now(), dt = ovAnim.t ? Math.min(100, Math.max(0, now - ovAnim.t)) : 0, target = overlay.open ? 1 : 0;
  ovAnim.t = now;
  if (reducedMotion() || perfLite()) ovAnim.p = target; else ovAnim.p = clamp(ovAnim.p + Math.sign(target - ovAnim.p) * dt / OV_ANIM_MS, 0, 1);
  return ovAnim.p;
}
const ovAnimSnap = () => { ovAnim.p = overlay.open ? 1 : 0; ovAnim.t = 0; };
function drawOverlayAnimated() {
  const p = ovAnimStep();
  if (!overlay.open && p <= 0) return;
  const e = 1 - (1 - p) * (1 - p); // yavaşlayarak
  ctx.save(); ctx.globalAlpha = Math.max(0.02, e); ctx.translate(0, Math.round((1 - e) * 10));
  drawOverlay();
  ctx.restore();
}

// T103: masaüstünde bazı sekmelerin içeriği sekme çubuğunun altında ~30 px boş bırakıyordu; bu sekmelerde gövde ovUp() kadar yukarı alınır
// (OV.y azalır, OV.h aynı oranda artar: alt kenar sabit). Sekme çubuğu ve çerçeve kaydırılmaz; yalnız gövde çizimi/hedefleri kaydırılır.
const OV_UP = { 3: 22, 5: 22, 6: 22, 7: 22, 9: 22 };
const ovUp = () => (LAYOUT.mode === "wide" && !(overlay.tab === 5 && overlay.farmView) ? OV_UP[overlay.tab] || 0 : 0); // Çiftlik sekmesinin güç/doğuş görünümlerinde üst satır düğme şeridi: kaydırılmaz
function ovShifted(fn) { const u = ovUp(); OV.y -= u; OV.h += u; try { return fn(); } finally { OV.y += u; OV.h -= u; } }

function drawOverlay() {
  ovFixTab(); ovFit(); // T100: dikeyde panel içeriğe göre boyutlanır
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, -12, canvas.width, canvas.height + 24); // T71: kayarken üst/alt boşluk kalmasın
  ctx.fillStyle = "#3b2a1a";
  ctx.fillRect(OV.x, OV.y - OV_TAB.strip, OV.w, OV.h + OV_TAB.strip);
  overlay.lastTab[ovGroupOf(overlay.tab)] = overlay.tab;
  const tabFill = (r, on) => { ctx.fillStyle = on ? "#2e7d32" : ovHover(r) ? (ovDown ? "#3f3222" : "#6b5a40") : "#5a4630"; ctx.fillRect(r.x, r.y, r.w, r.h); }; // T71: üzerine gelme / basılı
  ctx.font = `${OV_TAB.font}px monospace`; ctx.textAlign = "center";
  OV_GROUPS.forEach((g, i) => {
    const r = ovGroupRect(i), on = ovGroupOf(overlay.tab) === i;
    tabFill(r, on); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(g.name, r.x + r.w / 2, r.y + r.h / 2 + 3, r.w - 4);
    drawBadge(r, ovGroupBadge(i));
  });
  ovVisibleTabs().forEach((t) => {
    const r = ovTabRect(t), name = OV_TABS[t];
    tabFill(r, overlay.tab === t); ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    if (OV_TAB.tall) { ovTabIcon(OV_TAB_ICONS[t] || "star", r.x + (r.w - 12) / 2, r.y + 3, 12); ctx.fillText(name, r.x + r.w / 2, r.y + r.h - 5, r.w - 2); }
    else { const tw = Math.min(r.w - 20, ctx.measureText(name).width), x0 = r.x + (r.w - tw - 15) / 2; ovTabIcon(OV_TAB_ICONS[t] || "star", x0, r.y + 1, 12); ctx.textAlign = "left"; ctx.fillText(name, x0 + 15, r.y + r.h / 2 + 3, r.w - 20); ctx.textAlign = "center"; }
    drawBadge(r, badgeForTab(t));
  });
  ctx.textAlign = "left";
  ctx.font = OV_TAB.tall ? "14px monospace" : "10px monospace";
  ctx.fillStyle = ovHover(OV_CLOSE) ? (ovDown ? "#6e1f1f" : "#c44") : "#a33";
  ctx.fillRect(OV_CLOSE.x, OV_CLOSE.y, OV_CLOSE.w, OV_CLOSE.h);
  ctx.fillStyle = "#fff";
  if (OV_TAB.tall) { ctx.textAlign = "center"; ctx.fillText("X", OV_CLOSE.x + OV_CLOSE.w / 2, OV_CLOSE.y + OV_CLOSE.h / 2 + 5); ctx.textAlign = "left"; } else ctx.fillText("X", OV_CLOSE.x + 5, OV_CLOSE.y + 12);
  ctx.font = "9px monospace";

  ovShifted(() => {
  if (overlay.tab === 0) drawMergeTab();
  else if (overlay.tab === 1) drawCollectionTab();
  else if (overlay.tab === 2) drawDepoTab();
  else if (overlay.tab === 3) drawSkillTab();
  else if (overlay.tab === 4) drawHelperTab();
  else if (overlay.tab === 6) drawOrchardTab();
  else if (overlay.tab === 7) drawQuestTab();
  else if (overlay.tab === 8) drawStatsTab();
  else if (overlay.tab === 9) drawDefenseTab();
  else if (overlay.tab === 10) drawGuideTab();
  else if (overlay.tab === DEFTER_TAB) drawDefterTab();
  else if (overlay.tab === TESIS_TAB) drawTesisTab();
  else if (overlay.tab === MELEZ_TAB) drawHybridPanel();
  else drawFarmTab();
  });
}

// Malzeme kutuları (çizim ve üzerine gelince ad ipucu için ortak)
function ovMergeChips(i, rec) {
  const r = ovRecipeRow(i), b = ovCraftBtn(i), f = ctx.font, out = []; let x = r.x + 40;
  ctx.font = "9px monospace";
  for (const id in rec.inputs) {
    const have = state.inventory[id] || 0, need = recipeNeed(state, rec, id), text = `${formatNumber(have)}/${need}`, w = 13 + Math.ceil(ctx.measureText(text).width) + 5;
    if (x + w > b.x - 2) break;
    out.push({ id, x, y: r.y + 20, w, h: 15, text, good: have >= need, have, need }); x += w + 3;
  }
  ctx.font = f; return out;
}
function mergeHintAreas() {
  const out = [];
  mergeList().forEach((rec, i) => { if (mergeVisible(i) && !rec.lockedRow) for (const c of ovMergeChips(i, rec)) out.push({ x: c.x, y: c.y, w: c.w, h: c.h, text: `${itemInfo(c.id).name}: ${formatNumber(c.have)}/${c.need}` }); });
  return out;
}
function drawMergeTab() {
  const list = mergeList(), f = ovMergeFilter();
  overlay.mergeScroll = clamp(overlay.mergeScroll, 0, Math.max(0, list.length - MERGE_ROWS));
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(`Tarifler: ${recipePool(state).filter(recipeFound).length}/${recipePool(state).length} keşfedildi`, OV.x + 10, OV.y + 38, f.x - OV.x - 14);
  ctx.fillStyle = overlay.mergeOnly ? "#2e7d32" : "#6b5a40"; ctx.fillRect(f.x, f.y, f.w, f.h);
  ctx.fillStyle = "#fff"; ctx.fillRect(f.x + 3, f.y + 3, 8, 8); ctx.fillStyle = overlay.mergeOnly ? "#2e7d32" : "#3b2a1a"; ctx.fillRect(f.x + 4, f.y + 4, 6, 6);
  ctx.fillStyle = "#fff"; ctx.fillText("Yapılabilir", f.x + 15, f.y + 10, f.w - 18);
  if (!list.length) { ctx.fillStyle = "#ccc"; ctx.fillText("Şu an birleştirilebilir bir şey yok.", OV.x + 10, OV.y + 62); }
  list.forEach((rec, i) => {
    if (!mergeVisible(i)) return;
    if (rec.lockedRow) { // T94: tek satırda toplanan kilitli tarifler
      const r = ovRecipeRow(i);
      ctx.fillStyle = "#33281a"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = "#6b5a40"; ctx.fillRect(r.x, r.y, 2, r.h);
      drawIconSized("lock", r.x + 10, r.y + 9, 22);
      ctx.fillStyle = "#e8d9a8"; ctx.fillText(`Kilitli tarifler (${rec.count})`, r.x + 40, r.y + 17, r.w - 100);
      ctx.fillStyle = "#a08a64"; ctx.fillText(overlay.mergeLockedOpen ? "Malzemesi tamam olunca adı görünür" : "Malzemeyi topla, ilk üretimde açılır", r.x + 40, r.y + 31, r.w - 100);
      ctx.fillStyle = "#ffe082"; ctx.textAlign = "right"; ctx.fillText(overlay.mergeLockedOpen ? "Gizle" : "Göster", r.x + r.w - 8, r.y + 24); ctx.textAlign = "left";
      return;
    }
    const r = ovRecipeRow(i), found = recipeFound(rec), ok = canCraft(state, rec), b = ovCraftBtn(i);
    ctx.fillStyle = ok ? "#4a4a25" : "#4d3a25"; ctx.fillRect(r.x, r.y, r.w, r.h);
    if (ok) { ctx.fillStyle = "#9be37a"; ctx.fillRect(r.x, r.y, 2, r.h); }
    ctx.fillStyle = "#2a1f14"; ctx.fillRect(r.x + 4, r.y + 5, 30, 30); // sonuç çerçevesi: büyük simge ya da silüet
    const known = found || ok; // T102: malzemesi tamam tarifin adı ve sonucu önizlenir (ilk üretimde "yeni!" ile kutlanır); eksik olan "???" kalır
    if (known) drawItemIcon(rec.output, r.x + 5, r.y + 6, 28); else drawSilhouette(rec.output, r.x + 5, r.y + 6, 28);
    ctx.fillStyle = known ? "#fff" : "#bbb";
    const title = known ? `${EVOLVED[rec.output].name} · ${formatNumber(EVOLVED[rec.output].sellPrice)}` : "???", tw = Math.ceil(ctx.measureText(title).width);
    ctx.fillText(title, r.x + 40, r.y + 14, b.x - r.x - 44 - (!found && ok ? 34 : 0));
    if (!found && ok) { const nx = r.x + 40 + Math.min(tw, b.x - r.x - 44 - 34) + 4; ctx.fillStyle = "#ffd54f"; ctx.fillRect(nx, r.y + 5, 30, 11); ctx.fillStyle = "#3b2a1a"; ctx.fillText("yeni!", nx + 3, r.y + 14, 25); }
    for (const c of ovMergeChips(i, rec)) { // malzeme: simge + elde/gereken, karşılanan yeşil, eksik kırmızı
      ctx.fillStyle = c.good ? "rgba(70,150,60,0.55)" : "rgba(170,60,50,0.55)"; ctx.fillRect(c.x, c.y, c.w, c.h);
      drawItemIcon(c.id, c.x + 1, c.y + 1, 13);
      ctx.fillStyle = c.good ? "#d8ffc8" : "#ffb4a8"; ctx.fillText(c.text, c.x + 15, c.y + 11);
    }
    ovBtn(b, "Birleştir", ok ? "ok" : "off");
  });
  drawScrollbar(list.length, MERGE_ROWS, overlay.mergeScroll, OV.y + 44, MERGE_ROWS * MERGE_PITCH - 3);
}

// Pencere içi kaydırma çubuğu (satır sayısı fazlaysa sağ kenarda)
function drawScrollbar(total, rows, scroll, y, h) {
  if (total <= rows) return;
  const bh = Math.max(14, h * rows / total), bx = OV.x + OV.w - 8; // T94: 6 px, belirgin
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(bx, y, 6, h);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(bx, y + (h - bh) * scroll / (total - rows), 6, bh);
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(bx, y + (h - bh) * scroll / (total - rows), 1, bh);
  for (let k = 0; k < 6; k++) { // "daha fazlası var" gölgesi
    if (scroll < total - rows) { ctx.fillStyle = `rgba(20,12,6,${0.08 * (k + 1)})`; ctx.fillRect(OV.x + 8, y + h - 6 + k, OV.w - 18, 1); }
    if (scroll > 0) { ctx.fillStyle = `rgba(20,12,6,${0.08 * (6 - k)})`; ctx.fillRect(OV.x + 8, y + k, OV.w - 18, 1); }
  }
}

// Koleksiyon: tarif ürünleri + nadir balıklar (K56). Balık "keşfedilmiş" = en az bir kez tutulmuş
const COLLECTION = EVOLVED_ORDER.concat(FISHING.fish.filter((f) => f.rare).map((f) => f.id));
const collGot = (id) => (EVOLVED[id] ? state.crafted[id] > 0 : state.caught[id] > 0);
const SEASON_NAME_COLL = { spring: "ilkbahar", summer: "yaz", autumn: "sonbahar", winter: "kış" };
function collHint(id) {
  const f = FISHING.fish.find((x) => x.id === id);
  if (!f) return recipeHint(id);
  return [f.seasons ? f.seasons.map((x) => SEASON_NAME_COLL[x]).join("/") : "", f.weather ? "yağmurda" : "", f.minBait ? FISHING.bait[f.minBait].name : ""].filter(Boolean).join(", ");
}
// T55: olta yemi (K56) alma düğmesi; Koleksiyon sekmesinin başlık satırında
const ovBaitBtn = () => ({ x: OV.x + OV.w - OV_WIDE.btn - 10, y: OV.y + 24, w: OV_WIDE.btn, h: 20 });
function drawCollectionTab() {
  const found = COLLECTION.filter(collGot).length;
  ctx.fillStyle = "#fff";
  ctx.fillText(`Keşfedilen: ${found}/${COLLECTION.length}`, OV.x + 10, OV.y + 38);
  { const bc = baitCost(state), bb = ovBaitBtn(); ctx.fillStyle = "#cdbb9a"; ctx.fillText(`Yem: ${FISHING.bait[state.bait].name}`, OV.x + 94, OV.y + 38, bb.x - OV.x - 98);
    if (bc === null) ovBtn(bb, "Maks", "max"); else ovBtn(bb, `${FISHING.bait[state.bait + 1].name.split(" ")[0]} ${formatNumber(bc)}`, state.money >= bc ? "ok" : "no", state.money >= bc ? "" : `eksik ${formatNumber(bc - state.money)}`); }
  overlay.collScroll = clamp(overlay.collScroll, 0, Math.max(0, COLLECTION.length - COLL_ROWS));
  COLLECTION.forEach((id, i) => {
    if (!collVisible(i)) return;
    const y = OV.y + 46 + (i - overlay.collScroll) * COLL_PITCH, got = collGot(id);
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(OV.x + 8, y, OV.w - 16, 36);
    if (got) drawItemIcon(id, OV.x + 14, y + 10, 16);
    else drawSilhouette(id, OV.x + 14, y + 10, 16);
    ctx.fillStyle = got ? "#fff" : "#888";
    ctx.fillText(got ? itemInfo(id).name : "???", OV.x + 38, y + 15);
    if (!got) { ctx.fillStyle = "#b8a37a"; ctx.fillText("İpucu: " + collHint(id), OV.x + 38, y + 28); }
    if (got) {
      ctx.fillStyle = "#ccc";
      ctx.fillText(EVOLVED[id] ? `Satış ${formatNumber(EVOLVED[id].sellPrice)}  Birleştirilen: ${state.crafted[id]}` : `Satış ${formatNumber(itemInfo(id).sellPrice)}  Tutulan: ${state.caught[id]}`, OV.x + 38, y + 28);
    }
  });
  drawScrollbar(COLLECTION.length, COLL_ROWS, overlay.collScroll, OV.y + 46, COLL_ROWS * COLL_PITCH - 4);
}

function drawDepoTab() {
  const ids = depoIds();
  ctx.fillStyle = "#e8d9a8";
  ctx.fillText(`Satılabilir: ${formatNumber(inventoryValue(state))} altın`, OV.x + 10, OV.y + 36, OV.w - 20);
  if (!ids.length) { // T77: boş depoda ne yapılacağını söyle (ortalı kutu)
    const bw = OV.w - 40, bx = OV.x + 20, by = OV.y + 62;
    ctx.fillStyle = "#33261a"; ctx.fillRect(bx, by, bw, 92); ctx.strokeStyle = "#6b5a40"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 91);
    drawIconSized("bag", OV.x + OV.w / 2 - 12, by + 8, 24);
    ctx.textAlign = "center"; ctx.fillStyle = "#ccc"; ctx.fillText("Depo boş.", OV.x + OV.w / 2, by + 44);
    ctx.fillStyle = "#cdbb9a"; ctx.fillText("Tarlada olgun ürünü topla, çantan dolunca", OV.x + OV.w / 2, by + 60, bw - 12);
    ctx.fillText("depoya git. Ürünler burada birikir ve satılır.", OV.x + OV.w / 2, by + 74, bw - 12);
    ctx.textAlign = "left";
  }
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
    ovBtn(hb, held ? "SAKLI" : "Sakla", held ? "blue" : "plain");
    ovBtn(sb, "Sat", sellableCountSingle(id) > 0 ? "ok" : "off");
  });
  ctx.fillStyle = "#ccc";
  if (ids.length > DEPO_ROWS) { ctx.textAlign = "right"; ctx.fillText(`${overlay.depoScroll + 1}-${Math.min(ids.length, overlay.depoScroll + DEPO_ROWS)}/${ids.length} (kaydır)`, OV.x + OV.w - 10, OV.y + OV.h - 8); ctx.textAlign = "left"; }
  ctx.fillText("Sakla: Hepsini sat atlar · Sat: yalnız o ürünü satar", OV.x + 10, OV.y + OV.h - 8, ids.length > DEPO_ROWS ? OV.w - 110 : OV.w - 20);
}

