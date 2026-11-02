// Maden sahnesi (1/3): çiftlikten ayrı tam ekran sahne. Simgeye (MINE_BTN) basınca açılır, "Çiftliğe dön" düğmesi ya da Esc ile kapanır.
// Sahne yalnız görsel durumdur (kayıta yazılmaz); çiftlik arkada çalışmaya devam eder. Cevher ve madenci sonraki adımlarda eklenir.
const mine = { open: false };
const MINE_BACK = { x: 4, y: 4, w: 96, h: 18 };
function mineOpen() {
  overlay.open = false; selOpen = false; invSel = null; setOpen = false; traderOpen = false; bossOpen = false; achOpen = false; ordOpen = false; logOpen = false; walkTarget = null; keysDown.clear();
  mine.open = true; sfx("click");
}
function mineClose() { mine.open = false; sfx("click"); }
function mineClick(x, y) { if (hit(MINE_BACK, x, y)) mineClose(); }
// sabit tohumlu sahte rastgele: kaya dokusu her karede aynı kalır
function mineRand(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function mineTorch(x, y, now) {
  const f = reducedMotion() ? 0 : Math.floor(now / 140 + x) % 3, r = 22 + f * 3;
  ctx.fillStyle = "rgba(255,170,60,0.10)"; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = "rgba(255,170,60,0.12)"; ctx.fillRect(x - r / 2, y - r / 2, r, r);
  ctx.fillStyle = "#6b4220"; ctx.fillRect(x - 1, y, 3, 10);
  ctx.fillStyle = "#e67e22"; ctx.fillRect(x - 2, y - 4 - f, 5, 5 + f); ctx.fillStyle = "#ffc107"; ctx.fillRect(x - 1, y - 3 - f, 3, 3); 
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
  veins.forEach(([c, fx, fy], v) => { for (let k = 0; k < 6; k++) { ctx.fillStyle = c; ctx.fillRect(Math.round(W * fx) + (k % 3) * 4 - (v % 2) * k, Math.round(floor * fy) + Math.floor(k / 3) * 4 + k, 4, 4); } });
  ctx.fillStyle = "#171412"; for (let x = 0; x < W; x += 14) { const h = 6 + Math.floor(mineRand(x) * 14); ctx.fillRect(x, 0, 10, h); ctx.fillRect(x + 3, h, 4, 4); } // sarkıtlar
  ctx.fillStyle = "#4a3a2a"; ctx.fillRect(0, floor, W, H - floor); // zemin
  ctx.fillStyle = "#5d4a36"; ctx.fillRect(0, floor, W, 3);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = mineRand(i + 77) < 0.5 ? "#3d2f22" : "#6b5640"; ctx.fillRect(Math.floor(mineRand(i + 33) * W), floor + 6 + Math.floor(mineRand(i + 55) * (H - floor - 8)), 3, 2); }
  ctx.fillStyle = "#6b4220"; ctx.fillRect(Math.round(W * 0.08), 0, 6, floor); ctx.fillRect(Math.round(W * 0.92) - 6, 0, 6, floor); ctx.fillRect(Math.round(W * 0.08), 14, Math.round(W * 0.84), 6); // destek kirişleri
  mineTorch(Math.round(W * 0.08) + 18, floor - 56, now); mineTorch(Math.round(W * 0.92) - 18, floor - 56, now);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffe082"; ctx.font = "16px monospace"; ctx.fillText(t("menu.mine").toUpperCase(), W / 2, floor - 40);
  ctx.fillStyle = "#cdbf9d"; ctx.font = "9px monospace"; ctx.fillText("Cevherler ve madenci yakında", W / 2, floor - 24, W - 20); ctx.textAlign = "left";
  // para sayacı çiftlikteki gibi sağ üstte
  ctx.fillStyle = "rgba(20,12,6,0.6)"; ctx.fillRect(W - 92, 3, 88, 16); drawIconSized("coin", W - 90, 3, 16);
  ctx.fillStyle = "#ffe082"; ctx.font = "11px monospace"; ctx.textAlign = "right"; ctx.fillText(formatNumber(shownMoney()), W - 8, 15, 64); ctx.textAlign = "left";
  ctx.fillStyle = "#6a3fa0"; ctx.fillRect(MINE_BACK.x, MINE_BACK.y, MINE_BACK.w, MINE_BACK.h); ctx.fillStyle = "#fff"; ctx.font = "9px monospace"; ctx.fillText("< Çiftliğe dön", MINE_BACK.x + 6, MINE_BACK.y + 12, MINE_BACK.w - 8);
  ctx.font = "10px monospace";
}
