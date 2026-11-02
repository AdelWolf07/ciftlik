// Pazar sahnesi (en basit hâli): maden köyünden açılan ayrı meydan. Üç tezgâh (cevher, odun, alet), tezgâh arkasında satıcı, yan köylerden alışverişe gelen köylüler.
// Köylü bir mal ister (balonda mal ve ödeyeceği para); elde varsa tezgâha ya da köylüye dokununca satılır. Köylüler yalnız görsel durumdur (kayıta yazılmaz).
const pazar = { open: false, vil: [], clock: 0, seed: 0 };
const PAZAR_BACK = { x: 4, y: 4, w: 96, h: 18 };
const pazarFloor = () => Math.round(canvas.height * 0.5);
function pazarStalls() {
  const W = canvas.width, sw = Math.floor((W - 16) / 3), fl = pazarFloor();
  return PAZAR.order.map((id, i) => ({ id, x: 8 + i * sw + 4, y: fl - 36, w: sw - 8, h: 36, cx: 8 + i * sw + sw / 2 }));
}
function pazarOpen() { pazar.open = true; pazar.vil = []; pazar.clock = 1; sfx("click"); }
function pazarClose() { pazar.open = false; sfx("click"); }
function pazarSpawn() {
  const st = pazarStalls(), s = st[Math.floor(Math.random() * st.length)], vg = PAZAR.villages[Math.floor(Math.random() * PAZAR.villages.length)];
  pazar.vil.push({ x: -12, y: pazarFloor() + 14 + Math.floor(Math.random() * 40), tx: s.cx - 8, id: s.id, from: vg[0], mult: vg[1], mode: "walk", wait: PAZAR.waitSeconds, row: 1 + Math.floor(Math.random() * 3) % 4 });
}
const pazarStock = (id) => state.village[id];
const pazarPay = (v) => Math.max(1, Math.round(PAZAR.items[v.id].price * v.mult));
function pazarSell(v) {
  if (v.mode !== "wait" || pazarStock(v.id) < 1) return false;
  const pay = pazarPay(v);
  state.village[v.id]--; state.money += pay; v.mode = "leave"; sfx("sell");
  notify(`${v.from} köylüsü ${PAZAR.items[v.id].name} aldı: +${pay} para`, 1500);
  return true;
}
function tickPazar(dt) {
  pazar.clock -= dt;
  if (pazar.clock <= 0 && pazar.vil.length < PAZAR.maxVillagers) { pazarSpawn(); pazar.clock = PAZAR.spawnEvery; }
  const W = canvas.width;
  for (const v of pazar.vil) {
    if (v.mode === "walk") { v.x += PAZAR.walkSpeed * dt; if (v.x >= v.tx) { v.x = v.tx; v.mode = "wait"; } }
    else if (v.mode === "wait") { v.wait -= dt; if (v.wait <= 0) v.mode = "leave"; }
    else v.x += PAZAR.walkSpeed * 1.3 * dt;
  }
  pazar.vil = pazar.vil.filter((v) => v.x < W + 16);
}
function pazarClick(x, y) {
  if (hit(PAZAR_BACK, x, y)) { pazarClose(); return; }
  let v = pazar.vil.find((q) => q.mode === "wait" && x >= q.x - 8 && x < q.x + 20 && y >= q.y - 26 && y < q.y + 6); // köylüye dokun
  if (!v) { const s = pazarStalls().find((q) => hit(q, x, y)); if (s) v = pazar.vil.find((q) => q.mode === "wait" && q.id === s.id && pazarStock(q.id) > 0) || pazar.vil.find((q) => q.mode === "wait" && q.id === s.id); } // tezgâha dokun
  if (!v) return;
  if (!pazarSell(v)) notify(`${PAZAR.items[v.id].name} yok: ${v.id === "tool" ? "demirci alet yapsın" : v.id === "ore" ? "maden ocağı üretir" : "oduncu üretir"}`, 1800);
}
function drawPazar(now = Date.now()) {
  const W = canvas.width, H = canvas.height, fl = pazarFloor(), g = ctx;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "#8fc1e3"; g.fillRect(0, 0, W, fl - 40); // gökyüzü
  g.fillStyle = "#6aa84f"; g.fillRect(0, fl - 40, W, 40); // uzak çimen
  g.fillStyle = "#c9a66b"; g.fillRect(0, fl, W, H - fl); // meydan zemini
  for (let i = 0; i < 70; i++) { g.fillStyle = mineRand(i + 5) < 0.5 ? "#b8935a" : "#e3c791"; g.fillRect(Math.floor(mineRand(i + 9) * W), fl + 4 + Math.floor(mineRand(i + 21) * (H - fl - 6)), 6, 2); }
  const bob = reducedMotion() ? 0 : Math.floor(now / 500) % 2;
  pazarStalls().forEach((s, i) => {
    const col = ["#6f8499", "#a8723a", "#e67e22"][i];
    if (!drawVillageSprite("tezgah", s.x, s.y - 8, s.w, 46)) {
      g.fillStyle = "#6b4220"; g.fillRect(s.x + 2, s.y + 8, 3, s.h - 8); g.fillRect(s.x + s.w - 5, s.y + 8, 3, s.h - 8); // direkler
      g.fillStyle = col; for (let k = 0; k < s.w; k += 8) { g.fillRect(s.x + k, s.y - 6, 4, 14); g.fillStyle = k % 16 ? col : "#f4f1de"; } // çizgili tente
      g.fillStyle = "#a8723a"; g.fillRect(s.x, s.y + 20, s.w, 14); g.fillStyle = "#6b4220"; g.fillRect(s.x, s.y + 20, s.w, 2); // tezgâh
    }
    if (ready(images.chars)) drawChar(CHAR_ROWS.indexOf(["seller", "farmer", "planter"][i]), "down" + bob, 1, s.cx - 8, s.y + 18); // satıcı
    g.fillStyle = "#2b1d14"; g.fillRect(s.x + 4, s.y + 38, s.w - 8, 11); g.fillStyle = "#ffe082"; g.font = "8px monospace"; g.textAlign = "center";
    g.fillText(`${PAZAR.items[s.id].name} ${pazarStock(s.id)}`, s.cx, s.y + 47, s.w - 10); g.textAlign = "left";
  });
  [...pazar.vil].sort((a, b) => a.y - b.y).forEach((v) => {
    const frame = v.mode === "wait" ? "down0" : `side${Math.floor(v.x / STRIDE_PX) % 4}`;
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(Math.round(v.x) + 3, v.y + 14, 10, 2);
    if (ready(images.chars)) drawChar(v.row, frame, 1, Math.round(v.x), v.y);
    if (v.mode === "wait") { // istek balonu: mal adı ve ödenecek para; elde yoksa kırmızı
      const have = pazarStock(v.id) > 0, txt = `${PAZAR.items[v.id].name} +${pazarPay(v)}`, bw = 62, bx = Math.max(2, Math.min(W - bw - 2, Math.round(v.x - 20))), by = v.y - 34;
      g.fillStyle = have ? "#f4f1de" : "#f3b8b0"; g.fillRect(bx, by, bw, 13); g.fillStyle = "#2b1d14"; g.font = "8px monospace"; g.textAlign = "center"; g.fillText(txt, bx + bw / 2, by + 9, bw - 4); g.textAlign = "left";
      g.fillStyle = "#7f8c8d"; g.font = "7px monospace"; g.fillText(v.from, Math.max(2, Math.round(v.x - 4)), v.y + 22);
    }
  });
  g.fillStyle = "#ffe082"; g.font = "16px monospace"; g.textAlign = "center"; g.fillText("PAZAR", W / 2, 20); g.textAlign = "left";
  g.fillStyle = "rgba(20,12,6,0.6)"; g.fillRect(W - 92, 3, 88, 16); drawIconSized("coin", W - 90, 3, 16);
  g.fillStyle = "#ffe082"; g.font = "11px monospace"; g.textAlign = "right"; g.fillText(formatNumber(shownMoney()), W - 8, 15, 64); g.textAlign = "left";
  g.fillStyle = "#6a3fa0"; g.fillRect(PAZAR_BACK.x, PAZAR_BACK.y, PAZAR_BACK.w, PAZAR_BACK.h); g.fillStyle = "#fff"; g.font = "9px monospace"; g.fillText("< Köye dön", PAZAR_BACK.x + 6, PAZAR_BACK.y + 12, PAZAR_BACK.w - 8);
  g.fillStyle = "#2b1d14"; g.font = "8px monospace"; g.textAlign = "center"; g.fillText("Köylüye ya da tezgâha dokun: mal satılır", W / 2, H - 6, W - 8); g.textAlign = "left";
  if (noticeActive()) { g.fillStyle = "rgba(20,12,6,0.85)"; g.fillRect(4, 26, W - 8, 16); g.fillStyle = "#ffe082"; g.font = "9px monospace"; g.textAlign = "center"; g.fillText(notice.text, W / 2, 37, W - 16); g.textAlign = "left"; }
  g.font = "10px monospace";
}
