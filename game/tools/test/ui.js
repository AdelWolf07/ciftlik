// Tarayıcı duman testi: sayfayı açar, sekmeleri gezer, başarım penceresini açar, tarlaya tıklar, konsol hatası ve kare süresini denetler.
// Çalıştır: node game/tools/test/ui.js  (Playwright gerekir; çıktı: ekran görüntüleri game/tools/test/out/ içine)
// Hata varsa çıkış kodu 1. CI yoktur, elle çalıştırılır.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const out = path.join(__dirname, "out");
fs.mkdirSync(out, { recursive: true });
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport: vp });
    page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${name} konsol: ${m.text()}`); });
    page.on("dialog", (d) => d.dismiss());
    await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); // her koşuda yeni oyun
    await page.goto(page_url);
    await page.waitForTimeout(600);
    const box = await page.evaluate(() => { const r = document.getElementById("game").getBoundingClientRect(); return [r.width, r.height]; });
    ok(box[0] > 100 && box[1] > 100, `${name}: tuval görünür (${box.map(Math.round)})`);

    // sekmeleri gez (M ile aç, sekme tıkla)
    await page.keyboard.press("m");
    for (let t = 0; t < 6; t++) {
      const rect = await page.evaluate((t) => { const r = ovTabRect(t); const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }, t);
      await page.mouse.click(rect.x, rect.y);
      await page.waitForTimeout(120);
      const tab = await page.evaluate(() => overlay.tab);
      ok(tab === t, `${name}: sekme ${t} açılır`);
      await page.screenshot({ path: path.join(out, `${name}-sekme${t}.png`) });
    }
    await page.keyboard.press("Escape");

    // dokunmatik hedef boyutları (mobilde): görünür dikdörtgenler CSS px olarak ölçülür; hit alanı ayrıca 44 CSS px'e genişler
    if (name === "mobil") {
      const small = await page.evaluate(() => {
        const k = canvas.getBoundingClientRect().width / canvas.width, bad = [];
        const check = (list) => list.forEach((t) => { const m = Math.min(t.rect.w, t.rect.h) * k; if (m < (t.min || 28)) bad.push(`${t.name} ${m.toFixed(0)}px`); });
        overlay.open = false; check(mainTargets());
        overlay.open = true;
        state.inventory = { carrot: 4, tomato: 3 }; state.money = 1e6;
        for (let t = 0; t < 6; t++) { overlay.tab = t; overlay.farmView = 0; check(overlayTargets()); }
        overlay.tab = 5; overlay.farmView = 1; check(overlayTargets()); overlay.farmView = 0; overlay.open = false;
        return bad;
      });
      ok(small.length === 0, `${name}: dokunmatik hedefler yeterince büyük${small.length ? " (küçük: " + small.join(", ") + ")" : ""}`);
    }

    // mobilde yazı boyutu: her fillText'in yazı boyutu × ölçek >= 11 CSS px
    if (name === "mobil") {
      const tiny = await page.evaluate(async () => {
        const k = canvas.getBoundingClientRect().width / canvas.width, seen = new Set(), orig = ctx.fillText;
        ctx.fillText = function (t, ...a) { const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font); if (m && +m[1] * k < 10.9) seen.add(`${ctx.font}`); return orig.call(this, t, ...a); };
        const wait = () => new Promise((r) => setTimeout(r, 80));
        overlay.open = false; await wait();
        for (let t = 0; t < 6; t++) { overlay.open = true; overlay.tab = t; await wait(); }
        overlay.open = false; await wait();
        ctx.fillText = orig;
        return [...seen];
      });
      ok(tiny.length === 0, `${name}: yazılar >= 11 CSS px${tiny.length ? " (küçük: " + tiny.join(", ") + ")" : ""}`);
    }

    // başarım penceresi
    await page.keyboard.press("b");
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => achOpen === true), `${name}: başarım penceresi açılır`);
    await page.screenshot({ path: path.join(out, `${name}-basarim.png`) });
    await page.keyboard.press("b");

    // tarlaya tıkla: karakter yürüyüp eker
    const pos = await page.evaluate(() => { const r = plotRect(state, 0); const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; });
    await page.mouse.click(pos.x, pos.y);
    await page.waitForTimeout(2500);
    ok(await page.evaluate(() => !!state.plots[0]), `${name}: tarlaya tıklayınca ekim yapılır`);

    // kare süresi (60 kare)
    const avg = await page.evaluate(() => new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n === 60) res((performance.now() - t0) / 60); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    ok(avg < 40, `${name}: ortalama kare süresi ${avg.toFixed(1)} ms`);
    await page.screenshot({ path: path.join(out, `${name}-oyun.png`) });
    await page.close();
  }
  ok(errors.length === 0, "konsolda hata yok" + (errors.length ? ": " + errors.join(" | ") : ""));
  await browser.close();
  console.log(failed ? `${failed} hata` : "tüm UI kontrolleri geçti");
  process.exit(failed ? 1 : 0);
})();
