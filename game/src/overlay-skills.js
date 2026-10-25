// Pencere 3/4 (K49): Yetenek ağacı sekmesi ve yerleşim (applyOverlayLayout).
// Yetenek ağacı (K94): dal başına bir satır (çekirdek + 10 dal), satırda 5 kademe soldan sağa; satırlar kaydırılır. Düğüme tıkla = seç, "AL" = satın al
let SK_NODE = 18, SK_PITCH = 22, SK_LW = 58; // düğüm boyu, satır yüksekliği, dal adı sütunu genişliği
let SK_HEAD = 40, SK_NAMEY = 40, SK_CHIPH = 20; // üst satırlar (Puan / seçili ad) ve dal özet şeridi yüksekliği
const SK_BAR = { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16, h: 38 };
const SK_BUY = { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 };

// Düzen değişince (geniş / dikey) pencere ölçüleri yeniden hesaplanır
function applyOverlayLayout(tall, canvasH) {
  if (tall) { // T86: iki satırlı şerit (grup düğmeleri + sekmeler); dokunma hedefi >= 33 mantıksal px (en dar ekranda 44 CSS px)
    const th = 34, strip = 2 * (th + OV_TAB.gap) + 2;
    Object.assign(OV, { x: 2, y: 30 + strip, w: 268, h: Math.min(canvasH - 30 - strip - 14, 320) }); // T104: yetenek ağacına üst satırlar için 28 px daha
    Object.assign(OV_TAB, { font: 9, h: th, tall: true, strip }); OV_WIDE.cell = 54; OV_WIDE.btn = 56;
    SK_PITCH = 34; SK_LW = 42; SK_HEAD = 14; SK_NAMEY = 30; SK_CHIPH = 34; SK_NODE = 30; DEPO_PITCH = 36; DEPO_BTN = { h: 24, dy: 5 }; UP_PITCH = 34; UP_Y = 64; PERK_PITCH = 34; PERK_TOP = 46; // T61: dokunma hedefi >= 44 CSS px
  } else {
    const th = 14, strip = 2 * (th + OV_TAB.gap) + 2;
    Object.assign(OV, { x: 24, y: strip, w: 336, h: 236 });
    Object.assign(OV_TAB, { font: 8, h: th, tall: false, strip }); OV_WIDE.cell = 62; OV_WIDE.btn = 76;
    SK_PITCH = 22; SK_LW = 58; SK_HEAD = 30; SK_NAMEY = 42; SK_CHIPH = 20; SK_NODE = 18; // T110: Puan ve seçili ad ayrı satırlarda (üst üste biniyordu) DEPO_PITCH = 22; DEPO_BTN = { h: 14, dy: 3 }; UP_PITCH = 30; UP_Y = 62; PERK_PITCH = 25; PERK_TOP = 26;
  }
  Object.assign(OV_CLOSE, tall ? { x: OV.x + OV.w - 32, y: OV.y - OV_TAB.strip + 2, w: 30, h: OV_TAB.h } : { x: OV.x + OV.w - 20, y: OV.y - OV_TAB.strip + 2, w: 18, h: OV_TAB.h });
  OV.hMax = OV.h; OV.fitTall = tall;
  ovDerive(tall);
}
// T100: pencere yüksekliğine bağlı türevler (çubuk, satır sayıları); dikey düzende içeriğe göre boyutlanınca yeniden hesaplanır
function ovDerive(tall) {
  Object.assign(SK_BAR, { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16 });
  Object.assign(SK_BUY, tall ? { x: SK_BAR.x + SK_BAR.w - 56, y: SK_BAR.y + 2, w: 52, h: 24 } : { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 });
  const H = OV.h + ovUp(); // T103: kaydırılmış gövdenin görünür yüksekliği
  DEPO_ROWS = Math.max(6, Math.floor((H - 62) / DEPO_PITCH)); PERK_ROWS = Math.max(4, Math.floor((H - PERK_TOP - 2) / PERK_PITCH));
  MERGE_ROWS = Math.max(3, Math.floor((H - 48) / MERGE_PITCH)); COLL_ROWS = Math.max(3, Math.floor((H - 50) / COLL_PITCH));
}
// T100/T103: panel, sekme içeriğine göre (en az 150 dikeyde / 120 yatayda, en çok OV.hMax) boyutlanır; kalan alanda sahne görünür.
// ovWantH gövde (kaydırılmamış çerçeve) yüksekliğini verir; ovUp() kadar yukarı alınan sekmelerde panel o kadar kısalır.
function ovWantH(tab) {
  const full = OV.hMax, rows = (n, cap) => Math.max(1, Math.min(n, cap));
  if (tab === 0) return 48 + rows(mergeList().length, Math.floor((full - 48) / MERGE_PITCH)) * MERGE_PITCH + 6;
  if (tab === 2) return 62 + rows(depoIds().length, Math.floor((full - 62) / DEPO_PITCH)) * DEPO_PITCH;
  if (tab === 7) return 34 + QUESTS.slots * 48 + 6 + CHAIN_H;
  if (tab === 6) return 34 + ORCHARD.trees.length * TREE_PITCH + 4;
  if (tab === 9) return 50 + DEFENSE_ORDER.length * DEF_PITCH() + 4 + 8 + 16 * (Math.max(1, defLog.length) + 1) + 6;
  return tab === 5 ? full + ovUp() : full;
}
function ovFit() {
  if (!OV.hMax) return;
  const h = clamp(Math.round(ovWantH(overlay.tab) - ovUp()), OV.fitTall ? 150 : 120, OV.hMax);
  OV.h = h; ovDerive(OV.fitTall);
}
overlay.skillSel = "core";

const SK_ROWCOUNT = () => 1 + SKILL_BRANCHES.length; // çekirdek satırı + dallar
const skillRowOf = (sk) => (sk.branch < 0 ? 0 : sk.branch + 1);
const skillTall = () => SK_CHIPH > 22; // dikey: iki sıra 6+5 hücre (dokunma hedefi >= 44 CSS px); seçili adı alttaki bilgi çubuğu zaten gösterir
const skillChipY = () => OV.y + (skillTall() ? SK_HEAD + 6 : SK_NAMEY + 4), skillChipBlock = () => (skillTall() ? 2 * SK_CHIPH + 2 : SK_CHIPH);
const skillTop = () => skillChipY() + skillChipBlock() + 3;
// T113: dal özet şeridi: çekirdek + 10 dal, her hücrede simge, alınan/toplam ve ilerleme; dokununca o dalın satırı en üste gelir ve ilk alınabilir düğüm seçilir
const skillChipRect = (i) => { const per = skillTall() ? 6 : SK_ROWCOUNT(), cw = (OV.w - 16) / per, c = i % per, r = Math.floor(i / per); return { x: Math.round(OV.x + 8 + c * cw), y: skillChipY() + r * (SK_CHIPH + 2), w: Math.floor(cw) - 1, h: SK_CHIPH }; };
const skillRowList = (row) => (row === 0 ? [SKILLS[0]] : SKILLS.filter((x) => x.branch === row - 1));
function skillChipPick(row) {
  const list = skillRowList(row);
  overlay.skillScroll = row; skillScrollClamp();
  overlay.skillSel = (list.find((x) => !state.skills[x.id] && skillAvailable(state, x)) || list.find((x) => !state.skills[x.id]) || list[list.length - 1]).id;
}
function drawSkillChips() {
  const n = SK_ROWCOUNT(), selRow = skillRowOf(skillById(overlay.skillSel)), tallChip = skillTall();
  for (let i = 0; i < n; i++) {
    const r = skillChipRect(i), list = skillRowList(i), have = list.filter((x) => state.skills[x.id]).length, full = have === list.length, col = i === 0 ? "#cfd8dc" : SKILL_BRANCHES[i - 1].color, sel = i === selRow;
    ctx.fillStyle = sel ? "#4a3a28" : "#2c2014"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = sel ? "#fff" : full ? "#ffd54f" : "#1d1d1d"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    const isz = tallChip ? 14 : 9; ctx.globalAlpha = have || list.some((x) => skillAvailable(state, x)) ? 1 : 0.45; drawSkillIcon(list[0], r.x + (r.w - isz) / 2, r.y + 1, isz); ctx.globalAlpha = 1;
    ctx.font = tallChip ? "8px monospace" : "7px monospace"; ctx.textAlign = "center"; ctx.fillStyle = full ? "#ffd54f" : "#cdbb9a"; ctx.fillText(`${have}/${list.length}`, r.x + r.w / 2, r.y + r.h - (tallChip ? 7 : 5), r.w - 1);
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(r.x + 1, r.y + r.h - 3, r.w - 2, 2); ctx.fillStyle = full ? "#ffd54f" : col; ctx.fillRect(r.x + 1, r.y + r.h - 3, Math.round((r.w - 2) * have / list.length), 2);
    ctx.textAlign = "left";
  }
}
const skillRows = () => Math.max(3, Math.floor((SK_BAR.y - 14 - skillTop()) / SK_PITCH)); // görünen satır sayısı
const skillColW = () => (OV.w - 16 - SK_LW - 8) / 5;
function skillScrollClamp() { overlay.skillScroll = clamp(overlay.skillScroll || 0, 0, Math.max(0, SK_ROWCOUNT() - skillRows())); return overlay.skillScroll; }
const skillVisible = (sk) => { const row = skillRowOf(sk) - skillScrollClamp(); return row >= 0 && row < skillRows(); };
function skillRect(sk) {
  const row = skillRowOf(sk) - skillScrollClamp(), col = Math.max(0, sk.tier - 1), cw = skillColW();
  return { x: Math.round(OV.x + 8 + SK_LW + col * cw + (cw - SK_NODE) / 2), y: Math.round(skillTop() + row * SK_PITCH + (SK_PITCH - SK_NODE) / 2), w: SK_NODE, h: SK_NODE };
}
const skillById = (id) => SKILLS.find((x) => x.id === id);
const SKILL_ICONS = ["core", "growth", "harvest", "sell", "plot", "flower", "leaf", "snow", "cauldron", "double", "boot", "bag", "hen", "egg", "apple", "orders", "goldstar", "moon"]; // skills.png sütun sırası (T110: son altısı yeni dallar için)
const SKILL_ICON_BY_EFFECT = { animalSpeed: "hen", animalSell: "egg", fruit: "apple", fruitSell: "apple", golden: "goldstar", orderPay: "orders", offline: "moon", growth: "growth", harvest: "harvest", sell: "sell", plotCost: "plot", spring: "flower", summer: "flower", autumn: "leaf", winter: "snow", mergeCost: "cauldron", mergeDouble: "double", speed: "boot", carry: "bag", luck: "bag" };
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
const SKILL_SUMMARY = [["growth", "Büyüme"], ["harvest", "Yardımcı"], ["sell", "Satış"], ["speed", "Hız"], ["mergeDouble", "Çift ürün"], ["mergeCost", "Malzeme -"], ["plotCost", "Parsel -"], ["spring", "Bahar"], ["summer", "Yaz"], ["autumn", "Güz"], ["winter", "Kış"], ["animalSpeed", "Hayvan hızı"], ["animalSell", "Hayvan fiyatı"], ["fruit", "Meyve hızı"], ["fruitSell", "Meyve fiyatı"], ["golden", "Altın Başak"], ["orderPay", "Sipariş"]];
function skillSummary() {
  const parts = SKILL_SUMMARY.map(([k, label]) => [label, skillSum(state, k)]).filter(([, v]) => v > 0).map(([label, v]) => `${label} ${label.endsWith("-") ? "" : "+"}%${Math.round(v * 100)}`);
  const carry = skillSum(state, "carry");
  if (carry > 0) parts.push(`Çanta +${carry}`);
  return parts.length ? parts.join(" · ") : "Henüz bonus yok: parlayan bir geni seç";
}
function drawSkillTab() {
  const sel0 = skillById(overlay.skillSel), hy = OV.y + SK_HEAD, ny = OV.y + SK_NAMEY;
  ctx.fillStyle = "#fff";
  ctx.fillText(`Puan: ${state.skillPoints}`, OV.x + 8, hy);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ccc";
  const done = skillTreeDone(state), owned0 = SKILLS.filter((x) => state.skills[x.id]).length;
  if (done) { ctx.fillStyle = "#ffd54f"; ctx.globalAlpha = reducedMotion() ? 1 : 0.75 + 0.25 * Math.sin(Date.now() / 300); } // T110: ağaç tamamlandı: altın, hafif nabız
  ctx.fillText(done ? "★ Tüm yetenekler alındı" : OV.w < 300 ? `${owned0}/${SKILLS.length} · ${nextPointHarvests(state)} hasat` : `${owned0}/${SKILLS.length} açık · sonraki puan: ${nextPointHarvests(state)} hasat`, OV.x + OV.w - 8, hy); ctx.globalAlpha = 1;
  // seçili düğümün adı ağacın üstünde sabit (kademe ve durumla)
  ctx.textAlign = "left"; ctx.fillStyle = skillColor(sel0);
  const st = state.skills[sel0.id] ? "açık" : skillAvailable(state, sel0) ? (state.skillPoints >= sel0.cost ? "alınabilir" : `${sel0.cost} puan`) : "kilitli";
  if (!skillTall()) ctx.fillText(`${sel0.name} · ${st}`, OV.x + 8, ny, OV.w - 16);
  drawSkillChips();
  ctx.fillStyle = "#fff";
  const scroll = skillScrollClamp(), rows = skillRows(), top = skillTop();
  // satır başına dal adı (açık/toplam) ve kademeler arası çizgi
  for (let row = scroll; row < Math.min(SK_ROWCOUNT(), scroll + rows); row++) {
    const br = row === 0 ? null : SKILL_BRANCHES[row - 1], ry = top + (row - scroll) * SK_PITCH;
    const list = br ? SKILLS.filter((x) => x.branch === row - 1) : [SKILLS[0]];
    ctx.fillStyle = row % 2 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.12)"; ctx.fillRect(OV.x + 4, ry, OV.w - 16, SK_PITCH - 1);
    const have = list.filter((x) => state.skills[x.id]).length, full = have === list.length, bc = br ? br.color : "#cfd8dc", tallRow = SK_PITCH > 30, bw = SK_LW - 8;
    if (full) { ctx.globalAlpha = 0.14; ctx.fillStyle = bc; ctx.fillRect(OV.x + 4, ry, OV.w - 16, SK_PITCH - 1); ctx.globalAlpha = 1; } // T110: tamamlanan dal: satır dal renginde ışır
    ctx.font = tallRow ? "9px monospace" : "8px monospace"; ctx.fillStyle = full ? "#ffd54f" : bc; ctx.textAlign = "left";
    ctx.fillText(br ? br.name : "Çekirdek", OV.x + 8, ry + (tallRow ? 11 : 8), SK_LW - 4);
    const by = ry + (tallRow ? 15 : 11), bh = tallRow ? 4 : 3; // dal ilerleme çubuğu
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(OV.x + 8, by, bw, bh);
    ctx.fillStyle = full ? "#ffd54f" : bc; ctx.fillRect(OV.x + 8, by, Math.round(bw * have / list.length), bh);
    ctx.font = tallRow ? "8px monospace" : "7px monospace"; ctx.fillStyle = full ? "#ffd54f" : "#8a7d68"; ctx.fillText(`${have}/${list.length}`, OV.x + 8, ry + (tallRow ? 31 : 20), SK_LW - 4);
    if (full) { const gx = OV.x + 8 + bw - 9; ctx.fillStyle = "#2e7d32"; ctx.fillRect(gx, ry + (tallRow ? 20 : 12) , 9, 9); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx + 2, ry + (tallRow ? 24.5 : 16.5)); ctx.lineTo(gx + 4, ry + (tallRow ? 26.5 : 18.5)); ctx.lineTo(gx + 7.5, ry + (tallRow ? 22 : 14)); ctx.stroke(); } // tamamlanan dal rozeti
    ctx.lineWidth = 2;
    for (let k = 1; k < list.length; k++) {
      const a = skillRect(list[k - 1]), b = skillRect(list[k]);
      ctx.strokeStyle = state.skills[list[k - 1].id] && state.skills[list[k].id] ? "#e8d9a0" : state.skills[list[k - 1].id] ? "#a08a55" : "#4a3a28";
      ctx.beginPath(); ctx.moveTo(a.x + a.w, a.y + a.h / 2); ctx.lineTo(b.x, b.y + b.h / 2); ctx.stroke();
    }
  }
  ctx.font = "9px monospace";
  for (const sk of SKILLS.filter(skillVisible)) {
    // 3 durum: kilitli (gri, soluk simge), alınabilir (koyu zemin, dal renkli çerçeve; puan yetiyorsa altın), alınmış (dal rengi dolu)
    const r = skillRect(sk), owned = state.skills[sk.id], avail = skillAvailable(state, sk), col = skillColor(sk);
    const can = avail && state.skillPoints >= sk.cost;
    ctx.fillStyle = can ? "#8a6d1f" : avail ? "#5a4630" : "#2d2d2d";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (owned) { ctx.fillStyle = "#1f160d"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 0.5; ctx.fillStyle = col; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }
    ctx.strokeStyle = overlay.skillSel === sk.id ? "#ffffff" : avail || owned ? col : "#555";
    ctx.lineWidth = overlay.skillSel === sk.id || owned ? 2 : 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.globalAlpha = owned || avail ? 1 : 0.3;
    const isz = 16 * (r.w / SK_NODE); drawSkillIcon(sk, r.x + (r.w - isz) / 2, r.y + (r.h - isz) / 2, isz);
    ctx.globalAlpha = 1;
    if (!owned && !avail) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(r.x, r.y, r.w, r.h); } // kilitli = gölge
    if (can) { ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.globalAlpha = reducedMotion() ? 0.9 : 0.55 + 0.45 * Math.sin(Date.now() / 260); ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5); ctx.globalAlpha = 1; } // alınabilir = parlayan çerçeve
    if (owned) { // alınmış = tik rozeti
      const bx = r.x + r.w - 8, by = r.y + r.h - 8;
      ctx.fillStyle = "#2e7d32"; ctx.fillRect(bx, by, 9, 9); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx + 2, by + 4.5); ctx.lineTo(bx + 4, by + 6.5); ctx.lineTo(bx + 7.5, by + 2); ctx.stroke();
    }
  }
  drawScrollbar(SK_ROWCOUNT(), rows, scroll, top, rows * SK_PITCH - 3);
  // toplam bonus özeti (açılmış genlerden), çubuğun hemen üstünde
  ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a"; ctx.textAlign = "left";
  ctx.fillText(skillSummary(), OV.x + 8, SK_BAR.y - 4, OV.w - 16);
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

