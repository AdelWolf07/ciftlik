// T115: Tesisler sekmesi (Çiftlik grubu): işleme tesisleri (K103). Veri sözleşmesi: FACTORIES, FACTORY, factoryInfo(state, id), buyFactory(state, id).
// Tesisler hammaddeyi kendiliğinden işler; burada yalnız durum (seviye, üretim çubuğu, tarif girdileri) ve satın alma / seviye atlatma düğmesi var.
const TESIS_TAB = 12;
const tesisData = () => typeof FACTORIES !== "undefined" && typeof factoryInfo === "function" && typeof buyFactory === "function";
const tesisOn = () => tesisData() && (FACTORIES.some((f) => state.soldTotal >= f.unlock) || FACTORIES.some((f) => (state.factories && state.factories[f.id]) > 0)); // ilk eşik aşılana dek sekme yok
const tesisBadge = () => (tesisOn() ? FACTORIES.filter((f) => factoryInfo(state, f.id).level === 0 && factoryInfo(state, f.id).canBuy).length : 0);
const tesisInputs = (inp) => Object.keys(inp).map((k) => `${inp[k]} ${itemInfo(k).name}`).join(" + ");
// Yerleşim: yatayda 2x2 kart (düğme altta), dikeyde tek sütun (düğme sağda); Melezlik (işleme yapmayan tek seferlik bina) altta ince bir şerit
function tesisGeo() {
  const tall = OV_TAB.tall, grid = FACTORIES.filter((f) => !f.lab), x = OV.x + 6, w = OV.w - 12, y0 = OV.y + 6, gap = tall ? 4 : 6, labH = tall ? 40 : 28;
  const cols = tall ? 1 : 2, rows = Math.ceil(grid.length / cols), cw = (w - gap * (cols - 1)) / cols, room = Math.floor((OV.h - 12 - labH - gap - gap * (rows - 1)) / rows), ch = tall ? Math.min(72, room) : Math.min(88, room);
  const out = grid.map((f, i) => {
    const c = { x: x + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }, bw = tall ? 84 : cw - 8;
    return { id: f.id, card: c, tall, btn: tall ? { x: c.x + c.w - bw - 4, y: c.y + (c.h - 32) / 2, w: bw, h: 32 } : { x: c.x + 4, y: c.y + c.h - 20, w: bw, h: 16 }, tw: tall ? c.w - bw - 16 : c.w - 8 };
  });
  FACTORIES.filter((f) => f.lab).forEach((f) => {
    const c = { x, y: y0 + rows * (ch + gap), w, h: labH }, bw = tall ? 84 : 110, bh = tall ? 32 : 18;
    out.push({ id: f.id, lab: true, card: c, tall, btn: { x: c.x + c.w - bw - 4, y: c.y + (c.h - bh) / 2, w: bw, h: bh }, tw: c.w - bw - 16 });
  });
  return out;
}
function tesisBtnLabel(i) { // düğme yazısı ve türü
  const f = FACTORIES.find((q) => q.id === i.id);
  if (!i.unlocked) return OV_TAB.tall ? ["Kilitli", "off", `${formatNumber(f.unlock)} satış`] : [`Kilitli: ${formatNumber(f.unlock)} satış`, "off"]; // yatayda düğme tek satır
  if (i.cost === Infinity) return [i.lab ? "Alındı" : "Azami", "max"];
  return [`${i.level ? "Seviye " + (i.level + 1) : "Satın al"}: ${formatNumber(i.cost)}`, i.canBuy ? "ok" : "off"];
}
function drawTesisTab() {
  const fs = OV_TAB.tall ? 9 : 8;
  tesisGeo().forEach((g) => {
    const i = factoryInfo(state, g.id), c = g.card, x = c.x + 4, tall = g.tall, lock = !i.unlocked, [lbl, kind, sub] = tesisBtnLabel(i);
    ctx.fillStyle = lock ? "#2b2b2b" : "#3b2f22"; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.strokeStyle = "#1d1d1d"; ctx.lineWidth = 1; ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1);
    if (g.lab) { // Melezlik şeridi: ad, tek satır açıklama, düğme
      ctx.textAlign = "left"; ctx.font = `${fs + 1}px monospace`; ctx.fillStyle = lock ? "#888" : "#ffd54f"; ctx.fillText(i.name, x, c.y + (tall ? 15 : 11), g.tw);
      ctx.font = `${fs}px monospace`; ctx.fillStyle = lock ? "#777" : "#cdbb9a"; ctx.fillText(i.level ? "Üretim penceresinde Melezlik sekmesi açık" : i.desc, x, c.y + (tall ? 29 : 22), g.tw);
      ovBtn(g.btn, lbl, kind, sub); return;
    }
    ctx.textAlign = "left"; ctx.font = `${fs + 1}px monospace`; ctx.fillStyle = lock ? "#888" : "#ffd54f"; ctx.fillText(i.name, x, c.y + 11, g.tw - 36);
    ctx.textAlign = "right"; ctx.font = `${fs}px monospace`; ctx.fillStyle = lock ? "#777" : "#cdbb9a"; ctx.fillText(i.level ? `Sv ${i.level}/${i.maxLevel}` : lock ? "kilitli" : "yok", x + g.tw, c.y + 11); ctx.textAlign = "left";
    ctx.fillStyle = lock ? "#777" : "#cdbb9a"; ctx.fillText(i.desc, x, c.y + 11 + (tall ? 11 : 10), g.tw);
    i.recipes.forEach((r, k) => {
      const y = c.y + 22 + (tall ? 11 : 10) + k * (tall ? 11 : 10), sz = tall ? 10 : 9;
      drawItemIcon(r.output, x, y - sz + 2, sz);
      ctx.fillStyle = lock ? "#666" : i.level && r.ready ? "#8bc34a" : "#bbb"; ctx.fillText(`${r.name}: ${tesisInputs(r.inputs)}`, x + sz + 3, y, g.tw - sz - 3);
    });
    const by = tall ? c.y + c.h - 9 : g.btn.y - 9, bw = g.tw - (i.level ? 28 : 0);
    if (i.level) { // üretim çubuğu ve aralık
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, by, bw, 5); ctx.fillStyle = "#4caf50"; ctx.fillRect(x, by, Math.round(bw * i.clock), 5);
      ctx.fillStyle = "#cdbb9a"; ctx.font = `${fs - 1}px monospace`; ctx.fillText(`${Math.round(i.interval)} sn`, x + bw + 3, by + 5);
    }
    ovBtn(g.btn, lbl, kind, sub);
  });
}
function tesisClick(x, y) {
  const list = tesisGeo().map((g) => ({ ...g.btn, id: g.id })), b = pickButton(list, x, y);
  if (b && buyFactory(state, b.id)) { sfx("order"); const i = factoryInfo(state, b.id); notify(i.lab ? "Melezlik alındı: Üretim > Melezlik" : `${i.name}: seviye ${i.level}`, 2200); }
}
const tesisTargets = () => tesisGeo().map((g) => ({ name: "tesis " + g.id, rect: g.btn, min: 16 }));
