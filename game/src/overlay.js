// Birleştirme / Koleksiyon / Depo penceresi. main.js'teki ctx, state, images, hit, ART'ı kullanır.
const OV = { x: 16, y: 12, w: 288, h: 216 };
const OV_TABS = ["Birleştir", "Koleksiyon", "Depo"];
const ovTabRect = (t) => ({ x: OV.x + 8 + t * 84, y: OV.y + 6, w: 80, h: 16 });
const OV_CLOSE = { x: OV.x + OV.w - 22, y: OV.y + 6, w: 16, h: 16 };
const ovRecipeRow = (i) => ({ x: OV.x + 8, y: OV.y + 30 + i * 44, w: OV.w - 16, h: 40 });
const ovCraftBtn = (i) => { const r = ovRecipeRow(i); return { x: r.x + r.w - 68, y: r.y + 8, w: 62, h: 24 }; };
const ovDepoRow = (i) => ({ x: OV.x + 8, y: OV.y + 30 + i * 14, w: OV.w - 16, h: 13 });
const overlay = { open: false, tab: 0 };

const depoIds = () => CROP_ORDER.concat(EVOLVED_ORDER).filter((id) => state.inventory[id] > 0);

function drawItemIcon(id, x, y, size) {
  const row = EVOLVED_ORDER.indexOf(id);
  if (row >= 0 && ready(images.items)) ctx.drawImage(images.items, 0, row * ART, ART, ART, x, y, size, size);
  else if (CROP_ORDER.includes(id) && ready(images.crops)) ctx.drawImage(images.crops, 3 * ART, CROP_ORDER.indexOf(id) * ART, ART, ART, x, y, size, size);
  else { ctx.fillStyle = itemInfo(id).color; ctx.fillRect(x + 2, y + 2, size - 4, size - 4); }
}

function drawOverlay() {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#3b2a1a";
  ctx.fillRect(OV.x, OV.y, OV.w, OV.h);
  ctx.font = "10px monospace";
  OV_TABS.forEach((name, t) => {
    const r = ovTabRect(t);
    ctx.fillStyle = overlay.tab === t ? "#2e7d32" : "#5a4630";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#fff";
    ctx.fillText(name, r.x + 6, r.y + 12);
  });
  ctx.fillStyle = "#a33";
  ctx.fillRect(OV_CLOSE.x, OV_CLOSE.y, OV_CLOSE.w, OV_CLOSE.h);
  ctx.fillStyle = "#fff";
  ctx.fillText("X", OV_CLOSE.x + 5, OV_CLOSE.y + 12);

  if (overlay.tab === 0) drawMergeTab();
  else if (overlay.tab === 1) drawCollectionTab();
  else drawDepoTab();
}

function drawMergeTab() {
  RECIPES.forEach((rec, i) => {
    const r = ovRecipeRow(i), found = state.crafted[rec.output] > 0, ok = canCraft(state, rec);
    ctx.fillStyle = "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (found) drawItemIcon(rec.output, r.x + 4, r.y + 4, 16);
    else { ctx.fillStyle = "#222"; ctx.fillRect(r.x + 4, r.y + 4, 16, 16); ctx.fillStyle = "#888"; ctx.fillText("?", r.x + 10, r.y + 16); }
    ctx.fillStyle = "#fff";
    ctx.fillText(found ? `${EVOLVED[rec.output].name} (${formatNumber(EVOLVED[rec.output].sellPrice)})` : "???", r.x + 26, r.y + 15);
    let x = r.x + 6;
    for (const id in rec.inputs) {
      const have = state.inventory[id] || 0, need = rec.inputs[id];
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
    else { ctx.fillStyle = "#222"; ctx.fillRect(OV.x + 14, y + 10, 16, 16); }
    ctx.fillStyle = got ? "#fff" : "#888";
    ctx.fillText(got ? EVOLVED[id].name : "???", OV.x + 38, y + 15);
    if (got) {
      ctx.fillStyle = "#ccc";
      ctx.fillText(`Satış ${formatNumber(EVOLVED[id].sellPrice)}  Birleştirilen: ${state.crafted[id]}`, OV.x + 38, y + 28);
    }
  });
}

function drawDepoTab() {
  const ids = depoIds();
  if (!ids.length) { ctx.fillStyle = "#ccc"; ctx.fillText("Depo boş.", OV.x + 10, OV.y + 42); }
  ids.forEach((id, i) => {
    const r = ovDepoRow(i), held = state.hold[id];
    ctx.fillStyle = held ? "#1f5f99" : "#4d3a25";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    drawItemIcon(id, r.x + 1, r.y - 1, 14);
    ctx.fillStyle = "#fff";
    ctx.fillText(`${itemInfo(id).name} x${formatNumber(state.inventory[id])}  (${formatNumber(itemInfo(id).sellPrice)})`, r.x + 20, r.y + 10);
    if (held) { ctx.textAlign = "right"; ctx.fillText("SAKLA", r.x + r.w - 4, r.y + 10); ctx.textAlign = "left"; }
  });
  ctx.fillStyle = "#ccc";
  ctx.fillText("Satıra tıkla: sakla (Hepsini sat atlar)", OV.x + 10, OV.y + OV.h - 8);
}

// Pencere açıkken tıklamayı o işler; true döner
function overlayClick(x, y) {
  if (hit(OV_CLOSE, x, y)) { overlay.open = false; return true; }
  OV_TABS.forEach((_, t) => { if (hit(ovTabRect(t), x, y)) overlay.tab = t; });
  if (overlay.tab === 0) RECIPES.forEach((rec, i) => { if (hit(ovCraftBtn(i), x, y)) craft(state, rec); });
  else if (overlay.tab === 2) depoIds().forEach((id, i) => { if (hit(ovDepoRow(i), x, y)) state.hold[id] = !state.hold[id]; });
  return true;
}
