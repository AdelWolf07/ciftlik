// Maden sahnesi (1/3): çiftlikten ayrı tam ekran sahne. Simgeye (MINE_BTN) basınca açılır, "Çiftliğe dön" düğmesi ya da Esc ile kapanır.
// Sahne yalnız görsel durumdur (kayıta yazılmaz); çiftlik arkada çalışmaya devam eder. Cevher ve madenci sonraki adımlarda eklenir.
const mine = { open: false };
const MINE_BACK = { x: 4, y: 4, w: 96, h: 18 }, MINE_MARKET = { x: 104, y: 4, w: 76, h: 18 };
function mineOpen() {
  overlay.open = false; selOpen = false; invSel = null; setOpen = false; traderOpen = false; bossOpen = false; achOpen = false; ordOpen = false; logOpen = false; walkTarget = null; keysDown.clear();
  mine.open = true; pazar.open = false; sfx("click");
}
function mineClose() { mine.open = false; sfx("click"); }
function mineClick(x, y) {
  if (hit(MINE_BACK, x, y)) { mineClose(); return; }
  if (hit(MINE_MARKET, x, y)) { pazarOpen(); return; }
  if (hit(MINE_SMITH, x, y) || hit(villageSlots(canvas.width, Math.round(canvas.height * 0.66))[2], x, y)) {
    if (smithMake(state)) { sfx("buy"); notify(`Demirci alet yaptı (alet: ${state.village.tool})`, 1500); }
    else notify(`Alet için ${VILLAGE.toolOre} cevher + ${VILLAGE.toolWood} odun gerek`, 1800);
  }
}
// sabit tohumlu sahte rastgele: kaya dokusu her karede aynı kalır
function mineRand(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function mineTorch(x, y, now) {
  const f = reducedMotion() ? 0 : Math.floor(now / 140 + x) % 3, r = 22 + f * 3;
  ctx.fillStyle = "rgba(255,170,60,0.10)"; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = "rgba(255,170,60,0.12)"; ctx.fillRect(x - r / 2, y - r / 2, r, r);
  ctx.fillStyle = "#6b4220"; ctx.fillRect(x - 1, y, 3, 10);
  ctx.fillStyle = "#e67e22"; ctx.fillRect(x - 2, y - 4 - f, 5, 5 + f); ctx.fillStyle = "#ffc107"; ctx.fillRect(x - 1, y - 3 - f, 3, 3); 
}
// village.png şeridindeki sprite'ı kutuya (alt ortaya hizalı, oranı koruyarak) çizer; görsel yüklenmediyse false döner (kodla çizilen yedek kullanılır)
const VILLAGE_SPR = { maden: [0, 64, 56], oduncu: [64, 64, 56], demirci: [128, 64, 56], tezgah: [192, 48, 48] };
function drawVillageSprite(ad, bx, by, bw, bh, ayak) {
  if (!ready(images.village)) return false;
  const [sx, sw, sh] = VILLAGE_SPR[ad], k = Math.min(bw / sw, bh / sh), dw = Math.round(sw * k), dh = Math.round(sh * k);
  ctx.drawImage(images.village, sx, 56 - sh, sw, sh, Math.round(bx + (bw - dw) / 2), Math.round(by + bh - dh + (ayak || 0)), dw, dh); return true;
}
// Maden köyü (en basit hâli): üç bina, her birinde bir çalışan. Maden ocağı cevher, oduncu odun üretir; demirci düğmesiyle alet yapılır.
const MINE_SMITH = { x: 0, y: 0, w: 0, h: 0 };
function villageSlots(W, floor) {
  const sw = Math.floor((W - 16) / 3), bw = sw - 8;
  return [0, 1, 2].map((i) => ({ x: 8 + i * sw + 4, y: floor - 54, w: bw, h: 50 }));
}
function drawVillage(W, floor, now) {
  const v = state.village, slots = villageSlots(W, floor), bob = reducedMotion() ? 0 : Math.floor(now / 500) % 2;
  const info = [["Maden ocağı", `Cevher ${v.ore}/${VILLAGE.cap}`, "miner"], ["Oduncu", `Odun ${v.wood}/${VILLAGE.cap}`, "farmer"], ["Demirci", `Alet ${v.tool}`, "planter"]];
  slots.forEach((r, i) => {
    if (drawVillageSprite(["maden", "oduncu", "demirci"][i], r.x - 4, r.y - 8, r.w + 8, r.h + 8)) { /* sprite */ }
    else if (i === 0) { ctx.fillStyle = "#171412"; ctx.fillRect(r.x, r.y + 8, r.w, r.h - 8); ctx.fillStyle = "#6b4220"; ctx.fillRect(r.x - 2, r.y + 4, r.w + 4, 6); ctx.fillStyle = "#9fb4c7"; ctx.fillRect(r.x + 6, r.y + 24, 4, 4); ctx.fillRect(r.x + r.w - 12, r.y + 30, 4, 4); }
    else if (i === 1) { ctx.fillStyle = "#8b5a2b"; ctx.fillRect(r.x, r.y + 14, r.w, r.h - 14); ctx.fillStyle = "#4c8a3a"; ctx.fillRect(r.x - 3, r.y + 6, r.w + 6, 10); ctx.fillStyle = "#a8723a"; for (let k = 0; k < 3; k++) ctx.fillRect(r.x + 4 + k * 10, r.y + r.h - 8, 8, 6); }
    else { ctx.fillStyle = "#6f8499"; ctx.fillRect(r.x, r.y + 12, r.w, r.h - 12); ctx.fillStyle = "#4a3a2a"; ctx.fillRect(r.x - 3, r.y + 6, r.w + 6, 8); ctx.fillStyle = canSmith(state) ? "#e67e22" : "#7a4a1a"; ctx.fillRect(r.x + 8, r.y + 24, 14, 14); ctx.fillStyle = "#2b1d14"; ctx.fillRect(r.x + r.w - 20, r.y + 34, 14, 6); }
    ctx.fillStyle = "#ffe082"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(info[i][0], r.x + r.w / 2, r.y - 3, r.w);
    ctx.fillStyle = "#fff"; ctx.fillText(info[i][1], r.x + r.w / 2, floor + 46, r.w); ctx.textAlign = "left";
    if (ready(images.chars)) drawChar(CHAR_ROWS.indexOf(info[i][2]), i === 0 ? "dig" + bob : "down" + bob, 1, r.x + r.w / 2 - 8, floor + 22);
  });
  const sm = slots[2], bw = Math.min(sm.w + 4, 110);
  Object.assign(MINE_SMITH, { x: Math.round(sm.x + sm.w / 2 - bw / 2), y: floor + 52, w: bw, h: 20 });
  ctx.fillStyle = canSmith(state) ? "#2e7d32" : "#444"; ctx.fillRect(MINE_SMITH.x, MINE_SMITH.y, MINE_SMITH.w, MINE_SMITH.h);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "9px monospace"; ctx.fillText("Alet yap", MINE_SMITH.x + MINE_SMITH.w / 2, MINE_SMITH.y + 10, MINE_SMITH.w - 4); ctx.font = "8px monospace"; ctx.fillText(`${VILLAGE.toolOre} cevher + ${VILLAGE.toolWood} odun`, MINE_SMITH.x + MINE_SMITH.w / 2, MINE_SMITH.y + 18, MINE_SMITH.w - 4); ctx.textAlign = "left";
}
function drawMine(now = Date.now()) {
  const W = canvas.width, H = canvas.height, floor = Math.round(H * 0.66);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#2a2622"; ctx.fillRect(0, 0, W, H); // duvar
  for (let i = 0; i < 260; i++) { // kaya dokusu
    const x = Math.floor(mineRand(i) * W / 8) * 8, y = Math.floor(mineRand(i + 500) * floor / 8) * 8;
    ctx.fillStyle = mineRand(i + 900) < 0.5 ? "#332e29" : "#221e1b"; ctx.fillRect(x, y, 8 + (i % 3) * 4, 4 + (i % 2) * 4);
  }
  const veins = [["#3a3a3a", 0.18, 0.30], ["#c9783a", 0.40, 0.18], ["#9fb4c7", 0.66, 0.34], ["#ffc107", 0.84, 0.22]]; // kömür, bakır, gümüş, altın damarı (süs)
  veins.forEach(([c, fx, fy], v) => { if (v === 1 ? images.mine.complete : images.damarlar.complete) return; // bakır: SpriteCook, diğerleri pixelapi sprite'ı (aşağıda)
    for (let k = 0; k < 6; k++) { ctx.fillStyle = c; ctx.fillRect(Math.round(W * fx) + (k % 3) * 4 - (v % 2) * k, Math.round(floor * fy) + Math.floor(k / 3) * 4 + k, 4, 4); } });
  ctx.fillStyle = "#171412"; for (let x = 0; x < W; x += 14) { const h = 6 + Math.floor(mineRand(x) * 14); ctx.fillRect(x, 0, 10, h); ctx.fillRect(x + 3, h, 4, 4); } // sarkıtlar
  ctx.fillStyle = "#4a3a2a"; ctx.fillRect(0, floor, W, H - floor); // zemin
  ctx.fillStyle = "#5d4a36"; ctx.fillRect(0, floor, W, 3);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = mineRand(i + 77) < 0.5 ? "#3d2f22" : "#6b5640"; ctx.fillRect(Math.floor(mineRand(i + 33) * W), floor + 6 + Math.floor(mineRand(i + 55) * (H - floor - 8)), 3, 2); }
  ctx.fillStyle = "#6b4220"; ctx.fillRect(Math.round(W * 0.08), 0, 6, floor); ctx.fillRect(Math.round(W * 0.92) - 6, 0, 6, floor); ctx.fillRect(Math.round(W * 0.08), 14, Math.round(W * 0.84), 6); // destek kirişleri
  if (images.damarlar.complete) { // pixelapi: damarlar.png 40x40 kareler: demir, kömür, gümüş, altın
    const dm = (i, fx, fy) => ctx.drawImage(images.damarlar, i * 40, 0, 40, 40, Math.round(W * fx - 20), Math.round(floor * fy - 4), 40, 40);
    dm(1, 0.30, 0.34); dm(0, 0.52, 0.20); dm(2, 0.64, 0.36); dm(3, 0.72, 0.16);
  }
  if (images.mine.complete) { // SpriteCook: bakır cevher damarı ve köy süsleri (mine.png 40x40 kareler: cevher, sandık, varil, fener, çit)
    const spr = (i, x, y) => ctx.drawImage(images.mine, i * 40, 0, 40, 40, Math.round(x), Math.round(y), 40, 40);
    spr(0, W * 0.40 - 20, floor * 0.18 - 4);
    spr(1, 0, floor + 8); spr(2, W * 0.35 - 20, floor + 10); spr(4, W * 0.64 - 20, floor + 12); spr(2, W - 40, floor + 8);
    spr(3, W * 0.08 + 6, 30); spr(3, W * 0.92 - 46, 30); // fenerler direklerde asılı
  }
  mineTorch(Math.round(W * 0.08) + 18, floor - 56, now); mineTorch(Math.round(W * 0.92) - 18, floor - 56, now);
  drawVillage(W, floor, now);
  // para sayacı çiftlikteki gibi sağ üstte
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(W - 92, 3, 88, 16); drawIconSized("coin", W - 90, 3, 16);
  ctx.fillStyle = "#ffe082"; ctx.font = "11px monospace"; ctx.textAlign = "right"; ctx.fillText(formatNumber(shownMoney()), W - 8, 15, 64); ctx.textAlign = "left";
  ctx.fillStyle = "#b8860b"; ctx.fillRect(MINE_MARKET.x, MINE_MARKET.y, MINE_MARKET.w, MINE_MARKET.h); ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("Pazar >", MINE_MARKET.x + 8, MINE_MARKET.y + 12, MINE_MARKET.w - 10);
  ctx.fillStyle = "#6a3fa0"; ctx.fillRect(MINE_BACK.x, MINE_BACK.y, MINE_BACK.w, MINE_BACK.h); ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("< Çiftliğe dön", MINE_BACK.x + 6, MINE_BACK.y + 12, MINE_BACK.w - 8);
  ctx.font = "10px monospace";
  if (noticeActive()) { ctx.fillStyle = "rgba(20,12,6,0.85)"; ctx.fillRect(4, 26, W - 8, 16); ctx.fillStyle = "#ffe082"; ctx.font = "9px monospace"; ctx.textAlign = "center"; ctx.fillText(notice.text, W / 2, 37, W - 16); ctx.textAlign = "left"; } // bildirimler maden sahnesinde de görünür
}
