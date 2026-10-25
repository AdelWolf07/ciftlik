// Pencere 3/4 (K49): Yetenek ağacı sekmesi ve yerleşim (applyOverlayLayout).
// Yetenek ağacı: çekirdek ortada, 6 gen halka biçiminde; düğüme tıkla = seç, "AL" = satın al
let SK_NODE = 18;
const SK_RX = [42, 84, 126], SK_RY = [20, 40, 60];
let SK_CY = 100; // halkanın OV.y'ye göre merkezi
let SK_HEAD = 40, SK_NAMEY = 40, SK_ZOOMABLE = false; // T104: üst satırlar (Puan / seçili ad) ve yakınlaştırma düğmesi (yalnız dikeyde)
const SK_ZOOM = { x: 0, y: 0, w: 56, h: 18 }, SK_Z = 1.45;
const SK_BAR = { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16, h: 38 };
const SK_BUY = { x: SK_BAR.x + SK_BAR.w - 50, y: SK_BAR.y + 3, w: 46, h: 16 };

// Düzen değişince (geniş / dikey) pencere ölçüleri yeniden hesaplanır
function applyOverlayLayout(tall, canvasH) {
  if (tall) { // T86: iki satırlı şerit (grup düğmeleri + sekmeler); dokunma hedefi >= 33 mantıksal px (en dar ekranda 44 CSS px)
    const th = 34, strip = 2 * (th + OV_TAB.gap) + 2;
    Object.assign(OV, { x: 2, y: 30 + strip, w: 268, h: Math.min(canvasH - 30 - strip - 14, 320) }); // T104: yetenek ağacına üst satırlar için 28 px daha
    Object.assign(OV_TAB, { font: 9, h: th, tall: true, strip }); OV_WIDE.cell = 54; OV_WIDE.btn = 56;
    SK_RX.splice(0, 3, 38, 76, 114); SK_RY.splice(0, 3, 33, 66, 99); SK_CY = 152; SK_HEAD = 14; SK_NAMEY = 30; SK_ZOOMABLE = true; SK_NODE = 30; DEPO_PITCH = 36; DEPO_BTN = { h: 24, dy: 5 }; UP_PITCH = 34; UP_Y = 64; PERK_PITCH = 34; PERK_TOP = 46; // T61: dokunma hedefi >= 44 CSS px
  } else {
    const th = 14, strip = 2 * (th + OV_TAB.gap) + 2;
    Object.assign(OV, { x: 24, y: strip, w: 336, h: 236 });
    Object.assign(OV_TAB, { font: 8, h: th, tall: false, strip }); OV_WIDE.cell = 62; OV_WIDE.btn = 76;
    SK_RX.splice(0, 3, 42, 84, 126); SK_RY.splice(0, 3, 20, 40, 60); SK_CY = 114; SK_HEAD = 40; SK_NAMEY = 40; SK_ZOOMABLE = false; SK_NODE = 18; DEPO_PITCH = 22; DEPO_BTN = { h: 14, dy: 3 }; UP_PITCH = 30; UP_Y = 62; PERK_PITCH = 25; PERK_TOP = 26;
  }
  Object.assign(OV_CLOSE, tall ? { x: OV.x + OV.w - 32, y: OV.y - OV_TAB.strip + 2, w: 30, h: OV_TAB.h } : { x: OV.x + OV.w - 20, y: OV.y - OV_TAB.strip + 2, w: 18, h: OV_TAB.h });
  OV.hMax = OV.h; OV.fitTall = tall;
  ovDerive(tall);
}
// T100: pencere yüksekliğine bağlı türevler (çubuk, satır sayıları); dikey düzende içeriğe göre boyutlanınca yeniden hesaplanır
function ovDerive(tall) {
  Object.assign(SK_BAR, { x: OV.x + 8, y: OV.y + OV.h - 42, w: OV.w - 16 });
  Object.assign(SK_ZOOM, { x: OV.x + OV.w - 8 - SK_ZOOM.w, y: OV.y + 18 });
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

// T104: yakınlaştırma (dikey düzen): halka SK_Z kat büyür, seçili düğüm görünür alanın ortasına yaklaşır; alan dışındaki düğümler kırpılır ve tıklanmaz
const skillZoomOn = () => SK_ZOOMABLE && !!overlay.skillZoom;
const skillView = () => ({ x: OV.x + 4, y: OV.y + SK_CY - SK_RY[2] - SK_NODE / 2, w: OV.w - 8, h: SK_BAR.y - 14 - (OV.y + SK_CY - SK_RY[2] - SK_NODE / 2) });
function skillRel(sk) { // halka merkezine göre yakınlaştırılmamış konum
  if (sk.branch < 0) return { x: 0, y: 0 };
  const a = ((-90 + 60 * sk.branch) * Math.PI) / 180;
  return { x: SK_RX[sk.tier - 1] * Math.cos(a), y: SK_RY[sk.tier - 1] * Math.sin(a) };
}
function skillPos(sk) {
  const rel = skillRel(sk);
  if (!skillZoomOn()) return { x: OV.x + OV.w / 2 + rel.x, y: OV.y + SK_CY + rel.y };
  const v = skillView(), sel = skillRel(skillById(overlay.skillSel) || sk), ex = SK_RX[2] + SK_NODE, ey = SK_RY[2] + SK_NODE / 2;
  const mx = Math.max(0, ex * SK_Z - v.w / 2), my = Math.max(0, ey * SK_Z - v.h / 2);
  return { x: v.x + v.w / 2 + rel.x * SK_Z - clamp(sel.x * SK_Z, -mx, mx), y: v.y + v.h / 2 + rel.y * SK_Z - clamp(sel.y * SK_Z, -my, my) };
}
const skillRect = (sk) => { const p = skillPos(sk), n = skillZoomOn() ? SK_NODE * SK_Z : SK_NODE; return { x: p.x - n / 2, y: p.y - n / 2, w: n, h: n }; };
const skillVisible = (sk) => { if (!skillZoomOn()) return true; const r = skillRect(sk), v = skillView(); return r.x + r.w / 2 > v.x && r.x + r.w / 2 < v.x + v.w && r.y + r.h / 2 > v.y && r.y + r.h / 2 < v.y + v.h; };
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
  return parts.length ? parts.join(" · ") : "Henüz bonus yok: parlayan bir geni seç";
}
function drawSkillTab() {
  const sel0 = skillById(overlay.skillSel), hy = OV.y + SK_HEAD, ny = OV.y + SK_NAMEY;
  ctx.fillStyle = "#fff";
  ctx.fillText(`Puan: ${state.skillPoints}`, OV.x + 8, hy);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ccc";
  ctx.fillText(OV.w < 300 ? `Sonraki: ${nextPointHarvests(state)} hasat` : `Sonraki puan: ${nextPointHarvests(state)} hasat`, OV.x + OV.w - 8, hy);
  // T104: seçili düğümün adı ağacın üstünde sabit (kademe ve durumla)
  ctx.textAlign = SK_ZOOMABLE ? "center" : "left"; ctx.fillStyle = skillColor(sel0);
  const st = state.skills[sel0.id] ? "açık" : skillAvailable(state, sel0) ? (state.skillPoints >= sel0.cost ? "alınabilir" : `${sel0.cost} puan`) : "kilitli";
  ctx.fillText(`${sel0.name} · ${st}`, SK_ZOOMABLE ? OV.x + OV.w / 2 - 32 : OV.x + 72, ny, SK_ZOOMABLE ? OV.w - 150 : 130);
  ctx.textAlign = "left";
  if (SK_ZOOMABLE) ovBtn(SK_ZOOM, overlay.skillZoom ? "Uzaklaş" : "Yakınlaş", "plain");
  ctx.fillStyle = "#fff";
  const zoomed = skillZoomOn(), view = skillView();
  if (zoomed) { ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip(); }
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
    const isz = 16 * (r.w / SK_NODE); drawSkillIcon(sk, r.x + (r.w - isz) / 2, r.y + (r.h - isz) / 2, isz);
    ctx.globalAlpha = 1;
    if (!owned && !avail) { ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(r.x, r.y, r.w, r.h); } // T104: kilitli = gölge
    if (can) { ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 1; ctx.globalAlpha = reducedMotion() ? 0.9 : 0.55 + 0.45 * Math.sin(Date.now() / 260); ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5); ctx.globalAlpha = 1; } // T104: alınabilir = parlama
    if (owned) { // T104: alınmış = tik rozeti
      const bx = r.x + r.w - 8, by = r.y + r.h - 8;
      ctx.fillStyle = "#2e7d32"; ctx.fillRect(bx, by, 9, 9); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx + 2, by + 4.5); ctx.lineTo(bx + 4, by + 6.5); ctx.lineTo(bx + 7.5, by + 2); ctx.stroke();
    }
  }
  if (zoomed) ctx.restore();
  // toplam bonus özeti (açılmış genlerden), çubuğun hemen üstünde
  ctx.font = "9px monospace"; ctx.fillStyle = "#cdbb9a";
  ctx.fillText(skillSummary(), OV.x + 8, SK_BAR.y - 4, OV.w - 16);
  // gen adı ipucu: üstüne gelinen (yoksa seçili) düğümün yanında küçük etiket
  const tipSk = SKILLS.find((sk) => skillVisible(sk) && hit(skillRect(sk), mouse.x, mouse.y)) || skillById(overlay.skillSel);
  if (tipSk.branch >= 0 && skillVisible(tipSk)) {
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

