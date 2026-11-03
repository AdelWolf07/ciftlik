// Pazar sahnesi: maden köyünden açılan ayrı meydan. Üç satış tezgâhı (cevher, odun, alet) ve birkaç süs tezgâhı, köşede masa arkasında tek satıcı; yan köylerden gelen köylüler üst çitteki kapıdan girer, alışveriş bitince aynı kapıdan çıkar.
// Köylü bir mal ister (balonda mal ve ödeyeceği para); elde varsa tezgâha ya da köylüye dokununca satılır. Köylüler yalnız görsel durumdur (kayıta yazılmaz).
const pazar = { open: false, vil: [], clock: 0, seed: 0 };
const PAZAR_BACK = { x: 4, y: 4, w: 96, h: 18 };
const PAZAR_TOP = 50; // gökyüzü ve çit şeridinin altı: meydan buradan başlar
const pazarFloor = () => Math.round(canvas.height * 0.5);
// Düzen: kenarı düzensiz taş döşeli meydan (referans: çiçekli çimen kenar, ortada çimen ada); üst çitte kapı, çevrede çalı ve ağaç. Üç satış tezgâhı halka hâlinde, sol üstte masa arkasında tek satıcı.
function pazarLayout() {
  const W = canvas.width, H = canvas.height, cx = W / 2, cy = Math.round((PAZAR_TOP + H - 14) / 2) + 2, rx = Math.round(W / 2 - 22), ry = Math.round((H - 14 - PAZAR_TOP) / 2 - 8);
  const at = (deg, k = 0.76) => ({ x: Math.round(cx + rx * k * Math.cos(deg * Math.PI / 180)), y: Math.round(cy + ry * k * Math.sin(deg * Math.PI / 180)) });
  const stalls = PAZAR.order.map((id, i) => { const p = at([-58, 22, 128][i]); return { id, x: p.x - 15, y: p.y - 12, w: 30, h: 24, cx: p.x }; });
  const decor = [-20, 56, 88].map((d) => { const p = at(d, 0.8); return { x: p.x - 15, y: p.y - 12, w: 30, h: 24 }; }); // yalnız süs: satış yok
  const desk = { x: Math.round(cx - rx * 0.78), y: Math.round(cy - ry * 0.55), w: 54, h: 14 };
  const slots = [0, 1, 2].map((k) => ({ x: desk.x + 6 + k * 64, y: desk.y + desk.h + 40 })); // balonlar çakışmasın diye geniş aralık
  return { W, H, cx, cy, rx, ry, stalls, decor, desk, slots, gate: { x: Math.round(W * 0.56) - 8, y: PAZAR_TOP - 14 } };
}
const pazarStalls = () => pazarLayout().stalls;
function pazarOpen() { pazar.open = true; pazar.vil = []; pazar.clock = 1; sfx("click"); }
function pazarClose() { pazar.open = false; sfx("click"); }
// Köylü üstteki kapıdan girer, bir iki tezgâhta oyalanır, sonra satıcının önündeki boş yere gelir; boş yer yoksa bir tezgâh daha gezer.
function pazarSpawn() {
  const L = pazarLayout(), vg = PAZAR.villages[Math.floor(Math.random() * PAZAR.villages.length)], want = PAZAR.order[Math.floor(Math.random() * PAZAR.order.length)];
  const stops = [...L.stalls].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 2));
  pazar.vil.push({ x: L.gate.x, y: L.gate.y, id: want, kind: want === "ore" ? Math.floor(Math.random() * PAZAR.oreKinds.length) : -1, from: vg[0], mult: vg[1], mode: "walk", wait: PAZAR.waitSeconds, row: 1 + Math.floor(Math.random() * 3) % 4, face: 1, dist: 0, slot: -1, pause: 0, say: 0, path: stops.map((s) => ({ x: s.cx - 8 + Math.floor(Math.random() * 10 - 5), y: s.y + s.h + 12, pause: PAZAR.browsePause * (0.7 + Math.random() * 0.8) })) });
}
const pazarStock = (id) => state.village[id];
const pazarName = (v) => (v.kind >= 0 ? PAZAR.oreKinds[v.kind][0] + " cevheri" : PAZAR.items[v.id].name);
const pazarPay = (v) => Math.max(1, Math.round(PAZAR.items[v.id].price * v.mult * friendMult(state, v.from) * (v.kind >= 0 ? PAZAR.oreKinds[v.kind][1] : 1)));
function pazarLeave(v) { v.mode = "leave"; v.slot = -1; }
function pazarSell(v) {
  if (v.mode !== "wait" || pazarStock(v.id) < 1) return false;
  const pay = pazarPay(v);
  state.village[v.id]--; state.money += pay; pazarLeave(v); v.say = 1.8; sfx("sell");
  const lv = friendAdd(state, v.from);
  notify(lv ? `${v.from} ile dostluk ${lv}. seviye: ödemeler +%${Math.round(lv * PAZAR.friendBonus * 100)}` : `${v.from} köylüsü ${pazarName(v)} aldı: +${pay} para`, lv ? 2500 : 1500);
  return true;
}
function pazarMove(v, tx, ty, speed, dt) { // hedefe doğru yürür; vardıysa true
  const dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy), step = speed * dt;
  if (d <= step) { v.x = tx; v.y = ty; return true; }
  v.x += dx / d * step; v.y += dy / d * step; v.dist += step; if (Math.abs(dx) > 0.5) v.face = dx < 0 ? -1 : 1; return false;
}
function tickPazar(dt) {
  pazar.clock -= dt;
  if (pazar.clock <= 0 && pazar.vil.length < PAZAR.maxVillagers) { pazarSpawn(); pazar.clock = PAZAR.spawnEvery; }
  const L = pazarLayout();
  for (const v of pazar.vil) {
    if (v.say > 0) v.say -= dt;
    if (v.mode === "walk") {
      if (v.pause > 0) { v.pause -= dt; continue; }
      if (!v.path[0]) { // gezi bitti: satıcının önünde boş yer ara
        const k = L.slots.findIndex((_, i) => !pazar.vil.some((q) => q !== v && q.slot === i));
        if (k >= 0) { v.slot = k; v.path.push({ x: L.slots[k].x, y: L.slots[k].y, seller: true }); }
        else { const s = L.stalls[Math.floor(Math.random() * L.stalls.length)]; v.path.push({ x: s.cx - 8, y: s.y + s.h + 12, pause: PAZAR.browsePause }); }
      }
      const t = v.path[0];
      if (pazarMove(v, t.x, t.y, PAZAR.walkSpeed, dt)) { v.path.shift(); if (t.seller) { v.mode = "wait"; v.wait = PAZAR.waitSeconds; v.face = 1; } else v.pause = t.pause; }
    } else if (v.mode === "wait") { v.wait -= dt; if (v.wait <= 0) pazarLeave(v); }
    else if (v.out ? pazarMove(v, L.gate.x, L.gate.y, PAZAR.leaveSpeed, dt) : pazarMove(v, L.gate.x, L.gate.y + 22, PAZAR.leaveSpeed, dt)) { if (v.out) v.gone = true; else v.out = true; } // önce kapının önüne, sonra kapıdan çıkar
  }
  pazar.vil = pazar.vil.filter((v) => !v.gone);
}
function pazarClick(x, y) {
  if (hit(PAZAR_BACK, x, y)) { pazarClose(); return; }
  const L = pazarLayout(), waiting = pazar.vil.filter((q) => q.mode === "wait");
  let v = waiting.find((q) => x >= q.x - 8 && x < q.x + 20 && y >= q.y - 26 && y < q.y + 6); // köylüye dokun
  if (!v) { const s = L.stalls.find((q) => hit(q, x, y)); if (s) v = waiting.find((q) => q.id === s.id && pazarStock(q.id) > 0) || waiting.find((q) => q.id === s.id); } // tezgâha dokun
  if (!v && hit({ x: L.desk.x, y: L.desk.y - 20, w: L.desk.w, h: L.desk.h + 20 }, x, y)) v = waiting.find((q) => pazarStock(q.id) > 0) || waiting[0]; // satıcıya dokun
  if (!v) return;
  if (!pazarSell(v)) notify(`${PAZAR.items[v.id].name} yok: ${v.id === "tool" ? "demirci alet yapsın" : v.id === "ore" ? "maden ocağı üretir" : "oduncu üretir"}`, 1800);
}
function pazarOval(g, cx, cy, rx, ry, col) { // kenarı pürüzsüzleşmeyen dolu oval (satır satır)
  g.fillStyle = col;
  for (let y = -ry; y <= ry; y++) { const hw = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); g.fillRect(cx - hw, cy + y, hw * 2, 1); }
}
// Meydanın düzensiz kenarı: açıya göre değişen yarıçap; her satırın [sol, sağ] aralığı bir kez hesaplanıp saklanır. Üst kısımda kapıya uzanan dar bir yol vardır.
let pazarShapeCache = null;
function pazarShape(L) {
  const key = `${L.W}x${L.H}`;
  if (pazarShapeCache && pazarShapeCache.key === key) return pazarShapeCache.rows;
  const { cx, cy, rx, ry } = L, rows = {}, edge = (a) => 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2) + 0.04 * Math.sin(2 * a);
  for (let y = PAZAR_TOP; y <= cy + ry * 1.15; y++) {
    let lo = 1e9, hi = -1e9;
    for (let x = Math.round(cx - rx * 1.2); x <= cx + rx * 1.2; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (Math.hypot(dx, dy) <= edge(Math.atan2(dy, dx))) { if (x < lo) lo = x; if (x > hi) hi = x; } }
    if (y < PAZAR_TOP + 16) { lo = Math.min(lo, L.gate.x - 6); hi = Math.max(hi, L.gate.x + 22); } // kapıdan meydana yol
    if (hi >= lo) rows[y] = [lo, hi];
  }
  pazarShapeCache = { key, rows }; return rows;
}
function pazarTree(g, x, y, s) { // yuvarlak taçlı ağaç: x orta, y gövde dibi
  g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(x - Math.round(9 * s), y - 1, Math.round(18 * s), 3);
  g.fillStyle = "#5a3a1e"; g.fillRect(x - 2, y - Math.round(10 * s), 4, Math.round(10 * s));
  pazarOval(g, x, y - Math.round(18 * s), Math.round(12 * s), Math.round(10 * s), "#256a26"); pazarOval(g, x - 1, y - Math.round(20 * s), Math.round(10 * s), Math.round(8 * s), "#2f7a2e"); pazarOval(g, x - 3, y - Math.round(23 * s), Math.round(6 * s), Math.round(4 * s), "#4aa845");
}
function pazarBush(g, x, y, s, flower) { // çalı (isteğe bağlı çiçekli)
  pazarOval(g, x, y, Math.round(8 * s), Math.round(5 * s), "#2d6e2b"); pazarOval(g, x - 1, y - 1, Math.round(6 * s), Math.round(4 * s), "#3d8c38"); g.fillStyle = "#58b24f"; g.fillRect(x - 3, y - 3, 3, 1);
  if (flower) { g.fillStyle = flower; g.fillRect(x + 2, y - 2, 2, 2); g.fillRect(x - 4, y, 2, 2); }
}
function pazarFence(g, L) { // üst çit, ortada kapı; kapı kanadı içeri doğru açık
  const { W } = L, gx = L.gate.x + 8, gap = [gx - 13, gx + 13];
  g.fillStyle = "#8a5a2b"; [40, 46].forEach((y) => { g.fillRect(0, y, gap[0], 2); g.fillRect(gap[1], y, W - gap[1], 2); });
  g.fillStyle = "#6b4220"; for (let x = 6; x < W; x += 30) if (x < gap[0] - 4 || x > gap[1] + 4) g.fillRect(x, 36, 3, 15);
  g.fillRect(gap[0] - 3, 33, 4, 19); g.fillRect(gap[1] - 1, 33, 4, 19); g.fillStyle = "#a8723a"; g.fillRect(gap[0] - 3, 33, 4, 2); g.fillRect(gap[1] - 1, 33, 4, 2); // kapı direkleri
  g.fillStyle = "#a8723a"; g.fillRect(gap[1] - 1, 52, 3, 14); g.fillStyle = "#6b4220"; g.fillRect(gap[1] - 1, 54, 9, 2); g.fillRect(gap[1] - 1, 61, 9, 2); g.fillRect(gap[1] + 6, 54, 2, 9); // açık kanat
}
function pazarGround(g, L, now) {
  const { W, H, cx, cy, rx, ry } = L, rows = pazarShape(L), ys = Object.keys(rows).map(Number), y0 = ys[0], y1 = ys[ys.length - 1];
  g.fillStyle = "#8fc1e3"; g.fillRect(0, 0, W, 34); // gökyüzü
  g.fillStyle = "#6aa84f"; g.fillRect(0, 34, W, H - 34); // çimen
  for (let i = 0; i < 90; i++) { g.fillStyle = mineRand(i + 3) < 0.5 ? "#5b9644" : "#7bb85c"; g.fillRect(Math.floor(mineRand(i + 7) * W), 36 + Math.floor(mineRand(i + 13) * (H - 38)), 2, 2); }
  for (let y = y0 - 3; y <= y1 + 3; y++) { // çimen kenar: komşu satırların birleşimi (kenar her yönde 3 px kalınlaşır)
    let lo = 1e9, hi = -1e9; for (let k = -3; k <= 3; k++) { const r = rows[y + k]; if (r) { lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); } }
    if (hi >= lo && y >= PAZAR_TOP + 14) { g.fillStyle = "#4f8a3a"; g.fillRect(lo - 3, y, hi - lo + 7, 1); }
  }
  for (const y of ys) { const [lo, hi] = rows[y]; g.fillStyle = "#aeb2ba"; g.fillRect(lo, y, hi - lo + 1, 1); }
  for (let r = 0, y = y0 + 2; y < y1 - 6; y += 11, r++) for (let x = Math.round(cx - rx * 1.2) + (r % 2) * 9; x < cx + rx * 1.2; x += 18) { // taş döşeme: yalnız meydan içinde
    const a = rows[y], b = rows[y + 8]; if (!a || !b || x < Math.max(a[0], b[0]) + 1 || x + 16 > Math.min(a[1], b[1])) continue;
    const k = mineRand(x * 7 + y * 3); g.fillStyle = k < 0.35 ? "#bcc0c7" : k < 0.7 ? "#a3a7af" : "#b2b6be"; g.fillRect(x, y, 16, 9); g.fillStyle = "#8d9199"; g.fillRect(x, y + 9, 16, 1);
  }
  for (const y of ys) { if (y < PAZAR_TOP + 16 || mineRand(y * 3.1) > 0.3) continue; const [lo, hi] = rows[y], left = mineRand(y * 5.3) < 0.5; g.fillStyle = ["#fff", "#f4d03f", "#e87ea1", "#fff"][Math.floor(mineRand(y * 9.7) * 4)]; g.fillRect(left ? lo - 2 : hi + 1, y, 2, 2); } // kenarda çiçekler
  pazarOval(g, cx, cy + 2, 32, 17, "#8d9199"); pazarOval(g, cx, cy + 2, 30, 15, "#4f8a3a"); pazarOval(g, cx, cy + 2, 27, 12, "#6aa84f"); // ortada taş kenarlı çimen ada
  const place = []; // çevre bitki örtüsü: çalılar kenara yakın, ağaçlar biraz uzakta (hepsi deterministik)
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + mineRand(i + 50) * 0.2, k = 1.08 + mineRand(i + 60) * 0.1, x = Math.round(cx + rx * k * Math.cos(a)), y = Math.round(cy + ry * k * Math.sin(a)); if (y > PAZAR_TOP + 12 && y < H - 6) place.push({ x: Math.max(6, Math.min(W - 6, x)), y, tree: i % 3 === 0, s: 0.75 + mineRand(i + 70) * 0.35, f: [null, "#f4d03f", "#e87ea1", "#fff"][i % 4] }); }
  [[10, H - 8], [W - 10, H - 8], [12, PAZAR_TOP + 40], [W - 12, PAZAR_TOP + 36]].forEach(([x, y], i) => place.push({ x, y, tree: true, s: 1.1 + i * 0.05 })); // köşe ağaçları
  place.sort((a, b) => a.y - b.y).forEach((p) => p.tree ? pazarTree(g, p.x, p.y, p.s) : pazarBush(g, p.x, p.y, p.s, p.f));
  pazarFence(g, L);
}
function drawPazar(now = Date.now()) {
  const L = pazarLayout(), { W, H, cx, cy } = L, g = ctx;
  g.clearRect(0, 0, W, H);
  pazarGround(g, L, now);
  const bob = reducedMotion() ? 0 : Math.floor(now / 500) % 2;
  L.decor.forEach((s, i) => { // süs tezgâhları: meyve sandığı ve varil
    if (!drawVillageSprite("tezgah", s.x, s.y - 6, s.w, 30)) { g.fillStyle = "#6b4220"; g.fillRect(s.x, s.y + 6, s.w, 14); g.fillStyle = "#c0392b"; g.fillRect(s.x - 2, s.y - 4, s.w + 4, 8); }
    g.fillStyle = "#6b4220"; g.fillRect(s.x + s.w + 1, s.y + 12, 7, 9); g.fillStyle = "#a8723a"; g.fillRect(s.x + s.w + 1, s.y + 14, 7, 1); g.fillStyle = ["#e0b84a", "#7fb04a", "#c97b3a"][i % 3]; g.fillRect(s.x + s.w + 2, s.y + 10, 5, 3);
  });
  L.stalls.forEach((s, i) => { // satış tezgâhları
    const col = ["#6f8499", "#a8723a", "#e67e22"][i];
    if (!drawVillageSprite("tezgah", s.x, s.y - 6, s.w, 30)) {
      g.fillStyle = "#6b4220"; g.fillRect(s.x + 2, s.y + 6, 2, s.h - 6); g.fillRect(s.x + s.w - 4, s.y + 6, 2, s.h - 6);
      g.fillStyle = col; for (let k = 0; k < s.w; k += 6) { g.fillRect(s.x + k, s.y - 4, 3, 10); g.fillStyle = k % 12 ? col : "#f4f1de"; }
      g.fillStyle = "#a8723a"; g.fillRect(s.x, s.y + 12, s.w, 8); g.fillStyle = "#6b4220"; g.fillRect(s.x, s.y + 12, s.w, 2);
    }
    g.fillStyle = "#2b1d14"; g.fillRect(s.cx - 22, s.y + s.h + 1, 44, 10); g.fillStyle = "#ffe082"; g.font = "8px monospace"; g.textAlign = "center";
    g.fillText(`${PAZAR.items[s.id].name} ${pazarStock(s.id)}`, s.cx, s.y + s.h + 9, 40); g.textAlign = "left";
  });
  const D = L.desk; // tek satıcı: sol üst köşede masa arkasında oturur
  if (ready(images.chars)) drawChar(CHAR_ROWS.indexOf("seller"), "down" + bob, 1, D.x + D.w / 2 - 8, D.y - 12);
  g.fillStyle = "#6b4220"; g.fillRect(D.x, D.y, D.w, D.h); g.fillStyle = "#a8723a"; g.fillRect(D.x, D.y, D.w, 4); g.fillStyle = "#8a5a2b"; g.fillRect(D.x + 2, D.y + 4, D.w - 4, D.h - 4);
  g.fillStyle = "#ffe082"; g.font = "7px monospace"; g.fillText("SATICI", D.x + 4, D.y + D.h - 3);
  [{ tree: 1, y: cy + 10 }, ...pazar.vil].sort((a, b) => a.y - b.y).forEach((v) => {
    if (v.tree) { pazarTree(g, cx, cy + 10, 1.4); return; } // ortadaki ada ağacı köylülerle derinlik sırasına girer
    const walking = v.mode === "leave" || (v.mode === "walk" && v.pause <= 0), frame = walking ? `side${Math.floor(v.dist / STRIDE_PX) % 4}` : "down0";
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(Math.round(v.x) + 3, Math.round(v.y) + 14, 10, 2);
    if (ready(images.chars)) drawChar(v.row, frame, walking ? v.face : 1, Math.round(v.x), Math.round(v.y));
    if (v.mode === "wait" || v.say > 0) { // konuşma balonu: bekleyende mal ve ödenecek para (elde yoksa kırmızı), satıştan sonra teşekkür
      const have = pazarStock(v.id) > 0, txt = v.mode === "wait" ? `${pazarName(v)} +${pazarPay(v)}` : "Teşekkürler!", bw = v.mode === "wait" ? 76 : 56, bx = Math.max(2, Math.min(W - bw - 2, Math.round(v.x - 20))), by = Math.round(v.y) - 34;
      g.fillStyle = v.mode === "wait" && !have ? "#f3b8b0" : "#f4f1de"; g.fillRect(bx, by, bw, 13); g.fillRect(Math.round(v.x) + 4, by + 13, 4, 3); g.fillRect(Math.round(v.x) + 5, by + 16, 2, 2); // kuyruk
      g.fillStyle = "#2b1d14"; g.font = "8px monospace"; g.textAlign = "center"; g.fillText(txt, bx + bw / 2, by + 9, bw - 4); g.textAlign = "left";
    }
    if (v.mode === "wait") { g.fillStyle = "#4a4f55"; g.font = "7px monospace"; g.fillText(v.from + (friendLevel(state, v.from) ? " " + "*".repeat(friendLevel(state, v.from)) : ""), Math.max(2, Math.round(v.x - 4)), Math.round(v.y) + 22); }
  });
  g.fillStyle = "#ffe082"; g.font = "16px monospace"; g.textAlign = "center"; g.fillText("PAZAR", W / 2, 20); g.textAlign = "left";
  g.fillStyle = "rgba(20,12,6,0.6)"; g.fillRect(W - 92, 3, 88, 16); drawIconSized("coin", W - 90, 3, 16);
  g.fillStyle = "#ffe082"; g.font = "11px monospace"; g.textAlign = "right"; g.fillText(formatNumber(shownMoney()), W - 8, 15, 64); g.textAlign = "left";
  g.fillStyle = "#6a3fa0"; g.fillRect(PAZAR_BACK.x, PAZAR_BACK.y, PAZAR_BACK.w, PAZAR_BACK.h); g.fillStyle = "#fff"; g.font = "9px monospace"; g.fillText("< Köye dön", PAZAR_BACK.x + 6, PAZAR_BACK.y + 12, PAZAR_BACK.w - 8);
  g.fillStyle = "#1f3d14"; g.font = "8px monospace"; g.textAlign = "center"; g.fillText("Köylüye, tezgâha ya da satıcıya dokun: mal satılır", W / 2, H - 4, W - 8); g.textAlign = "left";
  if (noticeActive()) { g.fillStyle = "rgba(20,12,6,0.85)"; g.fillRect(4, 26, W - 8, 16); g.fillStyle = "#ffe082"; g.font = "9px monospace"; g.textAlign = "center"; g.fillText(notice.text, W / 2, 37, W - 16); g.textAlign = "left"; }
  g.font = "10px monospace";
}
