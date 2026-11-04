// Maden sahnesi (1/3): çiftlikten ayrı tam ekran sahne. Simgeye (MINE_BTN) basınca açılır, "Çiftliğe dön" düğmesi ya da Esc ile kapanır.
// Sahne yalnız görsel durumdur (kayıta yazılmaz); çiftlik arkada çalışmaya devam eder. Madenci döngüsü ve depodaki cevher görselleri (3/3) eklendi.
const mine = { open: false };
const MINE_BACK = { x: 4, y: 4, w: 96, h: 18 }, MINE_MARKET = { x: 104, y: 4, w: 76, h: 18 };
function mineOpen() {
  if (!CONFIG.mineEnabled) return;
  overlay.open = false; selOpen = false; invSel = null; setOpen = false; traderOpen = false; bossOpen = false; achOpen = false; ordOpen = false; logOpen = false; walkTarget = null; keysDown.clear();
  mine.open = true; pazar.open = false; sfx("click");
}
function mineClose() { mine.open = false; sfx("click"); }
function mineClick(x, y) {
  if (hit(MINE_BACK, x, y)) { mineClose(); return; }
  if (hit(MINE_MARKET, x, y)) { pazarOpen(); return; }
  if (masterOpen(state) && hit(MINE_MASTER, x, y)) {
    if (smithMaster(state)) { sfx("buy"); notify(`Usta dövme ${VILLAGE.masterTools} alet yaptı (alet: ${state.village.tool})`, 1500); }
    else notify(`Usta dövme için ${VILLAGE.masterOre} cevher + ${VILLAGE.masterWood} odun gerek`, 1800);
    return;
  }
  if (hit(MINE_SMITH, x, y) || hit(villageLayout(canvas.width, canvas.height).demirci, x, y)) mineSmithTap();
}
function mineSmithTap() { // demirciye dokunuş ya da köy sahnesinde E / Boşluk
  if (smithMake(state)) { sfx("buy"); notify(`Demirci alet yaptı (alet: ${state.village.tool})`, 1500); }
  else notify(`Alet için ${VILLAGE.toolOre} cevher + ${VILLAGE.toolWood} odun gerek`, 1800);
}
// sabit tohumlu sahte rastgele: kaya dokusu her karede aynı kalır
function mineRand(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// village.png şeridindeki sprite'ı kutuya (alt ortaya hizalı, oranı koruyarak) çizer; görsel yüklenmediyse false döner (kodla çizilen yedek kullanılır)
const VILLAGE_SPR = { maden: [0, 64, 56], oduncu: [64, 64, 56], demirci: [128, 64, 56], tezgah: [192, 48, 48] };
function drawVillageSprite(ad, bx, by, bw, bh, ayak) {
  if (!ready(images.village)) return false;
  const [sx, sw, sh] = VILLAGE_SPR[ad], k = Math.min(bw / sw, bh / sh), dw = Math.round(sw * k), dh = Math.round(sh * k);
  ctx.drawImage(images.village, sx, 56 - sh, sw, sh, Math.round(bx + (bw - dw) / 2), Math.round(by + bh - dh + (ayak || 0)), dw, dh); return true;
}
// Maden köyü (referans: dağ eteğinde maden girişi, demirci, oduncu, han, tezgâh ve evler; aralarında toprak yollar, sağda nehir, çevrede çam ormanı).
// Maden ocağı cevher, oduncu odun üretir; demirci düğmesiyle alet yapılır. Yerleşim kesirlerle (W, H) hesaplanır; sahne yalnız görseldir.
const MINE_SMITH = { x: 0, y: 0, w: 0, h: 0 }, MINE_MASTER = { x: 0, y: 0, w: 0, h: 0 }; // MINE_MASTER: Usta dövme düğmesi (giriş serisi 7. gün tarifiyle açılır)
function villageLayout(W, H) {
  const bw = Math.round(W * 0.19), bh = Math.round(bw * 56 / 64), R = (fx, fy, w, h) => ({ x: Math.round(W * fx), y: 26 + Math.round((H - 26) * fy), w, h }), hw = Math.round(W * 0.09), hh = Math.round(hw * 0.85);
  const L = { maden: R(0.02, 0.16, bw, bh), demirci: R(0.37, 0.19, bw, bh), han: R(0.62, 0.04, Math.round(W * 0.18), Math.round(W * 0.17)), tezgah: R(0.6, 0.43, Math.round(W * 0.16), Math.round(W * 0.16)), oduncu: R(0.2, 0.7, bw, bh), evler: [R(0.78, 0.28, hw, hh), R(0.83, 0.47, hw, hh), R(0.74, 0.67, hw, hh)] };
  const door = (r) => ({ x: Math.round(r.x + r.w / 2), y: r.y + r.h });
  L.plaza = { x: Math.round(W * 0.5), y: 26 + Math.round((H - 26) * 0.6) };
  L.kapilar = { maden: door(L.maden), demirci: door(L.demirci), han: door(L.han), tezgah: door(L.tezgah), oduncu: door(L.oduncu), evler: L.evler.map(door) };
  return L;
}
function mineGround(W, H, now) {
  ctx.fillStyle = "#4f8f3e"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { ctx.fillStyle = mineRand(i + 3) < 0.5 ? "#5aa046" : "#437f35"; ctx.fillRect(Math.floor(mineRand(i + 40) * W), Math.floor(mineRand(i + 90) * H), 3, 2); }
  const rx = (y) => Math.round(W * (0.95 - 0.33 * Math.max(0, 1 - y / (H * 0.3)) ** 2 - 0.1 * Math.max(0, (y / H - 0.6) / 0.4)) + Math.sin(y / 22) * 5), fl = reducedMotion() ? 0 : Math.floor(now / 400); // nehir
  for (let y = 0; y < H; y += 2) { ctx.fillStyle = "#c9b27a"; ctx.fillRect(rx(y) - 3, y, W, 2); ctx.fillStyle = "#3d85c6"; ctx.fillRect(rx(y), y, W, 2); if ((y / 2 + fl) % 7 === 0) { ctx.fillStyle = "#9fd0ee"; ctx.fillRect(rx(y) + 6 + (y % 9), y, 5, 1); } }
}
function minePath(a, b, t) { // toprak yol: koyu kenar, açık orta
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
  [["#b08a55", t], ["#cfa96f", t - 4]].forEach(([c, w]) => { ctx.fillStyle = c; for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(a.x + (b.x - a.x) * i / n - w / 2), Math.round(a.y + (b.y - a.y) * i / n - w / 2), w, w); });
}
function minePine(x, y, s) { // çam: x orta, y gövde dibi
  ctx.fillStyle = "#5a3a1e"; ctx.fillRect(x - 1, y - 4, 3, 5);
  [["#1d5a2b", 0, 16], ["#25702f", 6, 13], ["#2e8a38", 12, 9], ["#3aa044", 17, 5]].forEach(([c, o, w]) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - w * s / 2), Math.round(y - 4 - o * s - 6 * s), Math.round(w * s), Math.round(7 * s)); });
}
function mineOak(x, y) { ctx.fillStyle = "#5a3a1e"; ctx.fillRect(x - 2, y - 8, 4, 9); ctx.fillStyle = "#2f7a2e"; ctx.fillRect(x - 12, y - 24, 24, 16); ctx.fillStyle = "#3f9a3a"; ctx.fillRect(x - 9, y - 28, 18, 8); ctx.fillStyle = "#256a26"; ctx.fillRect(x - 12, y - 12, 24, 4); }
function mineHouse(r) { // saman çatılı küçük ev
  ctx.fillStyle = "#d9c9a0"; ctx.fillRect(r.x + 2, r.y + r.h * 0.45, r.w - 4, r.h * 0.55); ctx.fillStyle = "#6b4220"; ctx.fillRect(r.x + r.w * 0.42, r.y + r.h * 0.62, r.w * 0.2, r.h * 0.38); ctx.fillRect(r.x + 4, r.y + r.h * 0.55, 4, 4);
  ctx.fillStyle = "#6b4a2a"; ctx.fillRect(r.x + r.w * 0.75, r.y + 2, 4, 8); ctx.fillStyle = "#c79a2e"; ctx.fillRect(r.x - 1, r.y + r.h * 0.3, r.w + 2, r.h * 0.2); ctx.fillStyle = "#e0b84a"; ctx.fillRect(r.x + 3, r.y + r.h * 0.12, r.w - 6, r.h * 0.2); ctx.fillRect(r.x + 7, r.y + 2, r.w - 14, r.h * 0.12);
}
function mineInn(r) { // han: taş alt kat, ahşap iskeletli üst kat, samanlı çatı
  ctx.fillStyle = "#8d8d8d"; ctx.fillRect(r.x + 2, r.y + r.h * 0.62, r.w - 4, r.h * 0.38); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(r.x + 4, r.y + r.h * 0.34, r.w - 8, r.h * 0.3);
  ctx.fillStyle = "#5a3a1e"; for (let k = 0; k < 4; k++) ctx.fillRect(r.x + 4 + k * (r.w - 12) / 3, r.y + r.h * 0.34, 3, r.h * 0.3); ctx.fillRect(r.x + 4, r.y + r.h * 0.6, r.w - 8, 3);
  ctx.fillRect(r.x + r.w * 0.4, r.y + r.h * 0.68, r.w * 0.18, r.h * 0.32); ctx.fillStyle = "#7ec8e3"; ctx.fillRect(r.x + 10, r.y + r.h * 0.42, 8, 7); ctx.fillRect(r.x + r.w - 18, r.y + r.h * 0.42, 8, 7);
  ctx.fillStyle = "#b9892a"; ctx.fillRect(r.x - 2, r.y + r.h * 0.22, r.w + 4, r.h * 0.14); ctx.fillStyle = "#d9a93a"; ctx.fillRect(r.x + 3, r.y + r.h * 0.08, r.w - 6, r.h * 0.16); ctx.fillStyle = "#e6bf55"; ctx.fillRect(r.x + 10, r.y, r.w - 20, r.h * 0.1);
  ctx.fillStyle = "#6e6e6e"; ctx.fillRect(r.x + r.w * 0.15, r.y - 4, 7, 14);
}
function mineBuilding(ad, r, fallback) { if (!drawVillageSprite(ad, r.x, r.y, r.w, r.h)) fallback(); }
function mineWalker(key, route, speed, row, now) { // yol noktaları arasında gidip gelen köylü (konum zamandan; durum saklanmaz)
  if (!ready(images.chars)) return;
  const seg = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y)), len = seg.reduce((a, b) => a + b, 0);
  let d = reducedMotion() ? 0 : (now / 1000 * speed + len * 0.37 * (row % 3)) % (2 * len); if (d > len) d = 2 * len - d;
  let i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
  const k = Math.min(1, d / seg[i]), x = route[i].x + (route[i + 1].x - route[i].x) * k, y = route[i].y + (route[i + 1].y - route[i].y) * k, m = trackMotion(key, x, y);
  return [y, () => drawChar(row, m.moving ? walkFrame(m) : idleFrame(m), m.face, Math.round(x) - 8, Math.round(y))];
}
// Madenci: konumu üretim sayacından (oreClock) hesaplanır, durum saklanmaz; her cevher üretiminde madenci depoya cevheri bırakmış olur.
// 0-20%: girişe yürür, 20-60%: madenin içinde (görünmez), 60-80%: cevherle depoya döner, 80-100%: cevheri bırakır. Depo doluysa depoda bekler.
function mineMiner(e, rd, v, now) {
  if (!ready(images.chars)) return;
  const p = v.ore >= VILLAGE.cap ? 0.9 : v.oreClock / VILLAGE.oreEvery;
  if (p >= 0.2 && p < 0.6) return;
  const k = p < 0.2 ? 1 - p / 0.2 : p < 0.8 ? (p - 0.6) / 0.2 : 1, x = e.x + (rd.x - e.x) * k, y = e.y + (rd.y - e.y) * k, carry = p >= 0.6 && p < 0.8, m = trackMotion("miner", x, y);
  return [y + 1, () => {
    drawChar(CHAR_ROWS.indexOf("miner"), m.moving ? walkFrame(m) : "give" + (reducedMotion() ? 0 : Math.floor(now / 400) % 2), m.moving ? m.face : 1, Math.round(x) - 8, Math.round(y));
    if (carry && ready(images.mine)) ctx.drawImage(images.mine, 0, 0, 40, 40, Math.round(x) - 5, Math.round(y) - 30, 10, 10);
  }];
}
// Maden deposu: raf, cevher sayısı kadar küçük cevher simgesi; beş tür (bakır, demir, kömür, gümüş, altın) sırayla dizilir (yalnız görsel: sayaç tek "Cevher").
const DEPO_ORE = [["mine", 0], ["damarlar", 0], ["damarlar", 1], ["damarlar", 2], ["damarlar", 3]]; // [görsel, kare] (40x40 kareler)
function mineDepot(r, n) {
  const ic = 8, cols = 5, ph = ic * 6 + 6;
  ctx.fillStyle = "#6b4220"; ctx.fillRect(r.x, r.y + ph - 2, r.w, 4); ctx.fillRect(r.x, r.y, 3, ph + 2); ctx.fillRect(r.x + r.w - 3, r.y, 3, ph + 2);
  ctx.fillStyle = "#a8773f"; ctx.fillRect(r.x + 3, r.y, r.w - 6, ph - 2); ctx.fillStyle = "#8b5e2f"; for (let y = r.y + 9; y < r.y + ph - 2; y += 9) ctx.fillRect(r.x + 3, y, r.w - 6, 1);
  for (let i = 0; i < n; i++) {
    const t = i % cols, h = Math.floor(i / cols), [im, fr] = DEPO_ORE[t], x = r.x + 4 + Math.round(t * (r.w - 8 - ic) / (cols - 1)), y = r.y + ph - 3 - ic * (h + 1);
    if (ready(images[im])) ctx.drawImage(images[im], fr * 40, 0, 40, 40, x, y, ic, ic); else { ctx.fillStyle = ["#e67e22", "#7a8794", "#3a3a3a", "#9fb4c7", "#ffc107"][t]; ctx.fillRect(x, y, ic - 1, ic - 1); }
  }
}
function drawVillage(W, H, now) {
  const v = state.village, Hs = Math.min(H, Math.round(W * 1.35)), L = villageLayout(W, Hs), K = L.kapilar, items = [], texts = [], bob = reducedMotion() ? 0 : Math.floor(now / 500) % 2;
  mineGround(W, H, now);
  // dağ: sol üst köşe, eteğinde maden girişi (üç tonlu kaya, yosun ve tepede çamlar)
  for (let y = 0; y < Hs * 0.55; y += 4) { const w = Math.round(W * (0.3 - 0.06 * y / (Hs * 0.55)) + (mineRand(y + 3) - 0.5) * 8); ctx.fillStyle = "#7d8590"; ctx.fillRect(0, y, w, 4); ctx.fillStyle = mineRand(y) < 0.5 ? "#9aa3ad" : "#666d77"; ctx.fillRect(Math.floor(mineRand(y + 7) * w), y, 12, 4); ctx.fillStyle = "#5a616b"; ctx.fillRect(w - 5, y, 5, 4); if (mineRand(y + 11) < 0.25) { ctx.fillStyle = "#5c8f3a"; ctx.fillRect(Math.floor(mineRand(y + 5) * w), y, 8, 2); } }
  // yollar
  [K.maden, K.demirci, K.han, K.tezgah, K.oduncu, ...K.evler].forEach((d) => minePath(d, L.plaza, 12));
  // maden rayı: girişten depoya inen ray ve vagon
  const e = { x: L.maden.x + Math.round(L.maden.w * 0.5), y: L.maden.y + L.maden.h - 3 }, rd = { x: e.x + Math.round(W * 0.09), y: e.y + Math.round(Hs * 0.1) };
  for (let i = 0; i <= 8; i++) { const x = Math.round(e.x + (rd.x - e.x) * i / 8), y = Math.round(e.y + (rd.y - e.y) * i / 8); ctx.fillStyle = "#6b4220"; ctx.fillRect(x - 4, y, 9, 2); ctx.fillStyle = "#b9bfc7"; ctx.fillRect(x - 4, y - 1, 2, 2); ctx.fillRect(x + 3, y - 1, 2, 2); }
  Object.assign(L, { ray: { e, rd } });
  const kx = e.x + Math.round(W * 0.07), ky = e.y - Math.round(Hs * 0.2); // vinç kulesi (referanstaki ahşap kule)
  ctx.fillStyle = "#6b4220"; ctx.fillRect(kx, ky, 4, Math.round(Hs * 0.2)); ctx.fillRect(kx + 18, ky + 8, 4, Math.round(Hs * 0.2) - 8); ctx.fillRect(kx - 4, ky, 30, 4); ctx.fillStyle = "#b9bfc7"; ctx.fillRect(kx + 8, ky + 4, 3, 14);
  // ormanlar: üst, alt, sol alt ve nehrin ötesi
  for (let i = 0; i < 46; i++) { const fx = mineRand(i + 200), fy = mineRand(i + 300), z = i % 4; let x, y;
    if (z === 0) { x = W * (0.3 + fx * 0.32); y = 8 + fy * Hs * 0.06; } else if (z === 1) { x = W * fx * 0.9; y = Hs * 0.93 + fy * (H - Hs * 0.93); } else if (z === 2) { x = W * fx * 0.14; y = Hs * 0.5 + fy * (H - Hs * 0.5); } else { x = W * (0.95 + fx * 0.05); y = H * fy; }
    items.push([y, () => minePine(Math.round(x), Math.round(y) + 10, 0.8 + fx * 0.5)]); }
  // binalar
  const txt = (c, t, x, y, w) => texts.push(() => { ctx.fillStyle = c; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(t, x, y, w); ctx.textAlign = "left"; }); // yazılar ağaçların üstünde kalsın diye en son çizilir
  const label = (r, t) => txt("#ffe082", t, r.x + r.w / 2, r.y - 3, r.w + 10);
  const info = (r, t) => txt("#fff", t, r.x + r.w / 2, r.y + r.h + 10, r.w + 10);
  items.push([L.maden.y + L.maden.h, () => { mineBuilding("maden", L.maden, () => { ctx.fillStyle = "#171412"; ctx.fillRect(L.maden.x + 8, L.maden.y + 10, L.maden.w - 16, L.maden.h - 10); }); label(L.maden, "Maden ocağı"); info(L.maden, `Cevher ${v.ore}/${VILLAGE.cap}`); }]);
  const dep = { x: rd.x + 2, y: rd.y - 38, w: 5 * 9 + 8, h: 48 };
  items.push([dep.y + dep.h, () => { mineDepot(dep, v.ore); txt("#ffe082", "Depo", dep.x + dep.w / 2, dep.y - 3, dep.w); }]);
  const mw = mineMiner(e, rd, v, now); if (mw) items.push(mw);
  items.push([L.demirci.y + L.demirci.h, () => { mineBuilding("demirci", L.demirci, () => { ctx.fillStyle = "#6f8499"; ctx.fillRect(L.demirci.x, L.demirci.y + 12, L.demirci.w, L.demirci.h - 12); ctx.fillStyle = "#4a3a2a"; ctx.fillRect(L.demirci.x - 3, L.demirci.y + 6, L.demirci.w + 6, 8); }); label(L.demirci, "Demirci"); info(L.demirci, `Alet ${v.tool} (gelir +%${Math.round((toolSellMult(state) - 1) * 100 * 10) / 10})`); if (ready(images.chars)) drawChar(CHAR_ROWS.indexOf("planter"), "down" + bob, 1, L.demirci.x + L.demirci.w - 4, L.demirci.y + L.demirci.h - 4); }]);
  items.push([L.oduncu.y + L.oduncu.h, () => { mineBuilding("oduncu", L.oduncu, () => { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(L.oduncu.x, L.oduncu.y + 14, L.oduncu.w, L.oduncu.h - 14); ctx.fillStyle = "#4c8a3a"; ctx.fillRect(L.oduncu.x - 3, L.oduncu.y + 6, L.oduncu.w + 6, 10); }); label(L.oduncu, "Oduncu"); info(L.oduncu, `Odun ${v.wood}/${VILLAGE.cap}`); if (ready(images.chars)) drawChar(CHAR_ROWS.indexOf("farmer"), "dig" + bob, 1, L.oduncu.x + L.oduncu.w - 6, L.oduncu.y + L.oduncu.h - 4); }]);
  const logs = (x, y, n) => items.push([y + 6, () => { for (let i = 0; i < n; i++) { ctx.fillStyle = "#6b4220"; ctx.fillRect(x + (i % 2) * 4, y - i * 4, 26, 4); ctx.fillStyle = "#d9a96a"; ctx.fillRect(x + 22 + (i % 2) * 4, y - i * 4 + 1, 3, 2); } }]); // kütük yığını
  logs(L.oduncu.x - 8, L.oduncu.y + L.oduncu.h - 4, 3); logs(L.oduncu.x + L.oduncu.w - 8, L.oduncu.y + L.oduncu.h + 6, 2);
  if (!reducedMotion()) { const sm = (r, dx) => { for (let i = 0; i < 3; i++) { const t = ((now / 1500 + i / 3) % 1); ctx.fillStyle = `rgba(230,230,230,${0.5 * (1 - t)})`; ctx.fillRect(Math.round(r.x + dx + t * 6), Math.round(r.y - 6 - t * 22), 5, 5); } }; texts.push(() => { sm(L.demirci, L.demirci.w * 0.3); sm(L.han, L.han.w * 0.18); }); } // forge ve han bacası dumanı
  items.push([L.han.y + L.han.h, () => { mineInn(L.han); label(L.han, "Köy Hanı"); }]);
  items.push([L.tezgah.y + L.tezgah.h, () => { mineBuilding("tezgah", L.tezgah, () => { ctx.fillStyle = "#a8723a"; ctx.fillRect(L.tezgah.x, L.tezgah.y + 12, L.tezgah.w, L.tezgah.h - 12); }); label(L.tezgah, "Pazar"); }]);
  L.evler.forEach((r) => items.push([r.y + r.h, () => mineHouse(r)]));
  items.push([Math.round(Hs * 0.9), () => mineOak(Math.round(W * 0.6), Math.round(Hs * 0.9))]);
  [[[K.han, L.plaza, K.tezgah], 13, 0], [[K.oduncu, L.plaza, K.demirci], 11, 1], [[K.maden, L.plaza, K.evler[0]], 12, 2]].forEach(([route, sp, row], i) => { const w = mineWalker("mv" + i, route, sp, row, now); if (w) items.push(w); });
  items.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
  texts.forEach((f) => f());
  const sm = L.demirci, bw = Math.min(sm.w + 4, 110);
  Object.assign(MINE_SMITH, { x: Math.round(sm.x + sm.w / 2 - bw / 2), y: sm.y + sm.h + 14, w: bw, h: 20 });
  ctx.fillStyle = canSmith(state) ? "#2e7d32" : "#444"; ctx.fillRect(MINE_SMITH.x, MINE_SMITH.y, MINE_SMITH.w, MINE_SMITH.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "9px monospace"; ctx.fillText("Alet yap", MINE_SMITH.x + MINE_SMITH.w / 2, MINE_SMITH.y + 10, MINE_SMITH.w - 4); ctx.font = "8px monospace"; ctx.fillText(`${VILLAGE.toolOre} cevher + ${VILLAGE.toolWood} odun`, MINE_SMITH.x + MINE_SMITH.w / 2, MINE_SMITH.y + 18, MINE_SMITH.w - 4); ctx.textAlign = "left";
  if (masterOpen(state)) {
    Object.assign(MINE_MASTER, { x: MINE_SMITH.x, y: MINE_SMITH.y + MINE_SMITH.h + 4, w: MINE_SMITH.w, h: MINE_SMITH.h });
    ctx.fillStyle = canMaster(state) ? "#1565c0" : "#444"; ctx.fillRect(MINE_MASTER.x, MINE_MASTER.y, MINE_MASTER.w, MINE_MASTER.h);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "9px monospace"; ctx.fillText("Usta dövme", MINE_MASTER.x + MINE_MASTER.w / 2, MINE_MASTER.y + 10, MINE_MASTER.w - 4); ctx.font = "8px monospace"; ctx.fillText(`${VILLAGE.masterOre} cevher + ${VILLAGE.masterWood} odun = ${VILLAGE.masterTools}`, MINE_MASTER.x + MINE_MASTER.w / 2, MINE_MASTER.y + 18, MINE_MASTER.w - 4); ctx.textAlign = "left";
  }
  return L;
}
function drawMine(now = Date.now()) {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  drawVillage(W, H, now);
  // para sayacı çiftlikteki gibi sağ üstte
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(W - 92, 3, 88, 16); drawIconSized("coin", W - 90, 3, 16);
  ctx.fillStyle = "#ffe082"; ctx.font = "11px monospace"; ctx.textAlign = "right"; ctx.fillText(formatNumber(shownMoney()), W - 8, 15, 64); ctx.textAlign = "left";
  ctx.fillStyle = "#b8860b"; ctx.fillRect(MINE_MARKET.x, MINE_MARKET.y, MINE_MARKET.w, MINE_MARKET.h); ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("Pazar >", MINE_MARKET.x + 8, MINE_MARKET.y + 12, MINE_MARKET.w - 10);
  ctx.fillStyle = "#6a3fa0"; ctx.fillRect(MINE_BACK.x, MINE_BACK.y, MINE_BACK.w, MINE_BACK.h); ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("< Çiftliğe dön", MINE_BACK.x + 6, MINE_BACK.y + 12, MINE_BACK.w - 8);
  ctx.font = "10px monospace";
  if (noticeActive()) { ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(4, 26, W - 8, 16); ctx.fillStyle = "#ffe082"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(notice.text, W / 2, 37, W - 16); ctx.textAlign = "left"; } // bildirimler maden sahnesinde de görünür
}
