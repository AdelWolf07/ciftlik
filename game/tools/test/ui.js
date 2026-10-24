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
  for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }]]) {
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
    const nTabs = await page.evaluate(() => OV_TABS.length);
    for (let t = 0; t < nTabs; t++) {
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
        for (let t = 0; t < OV_TABS.length; t++) { overlay.tab = t; overlay.farmView = 0; check(overlayTargets()); }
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
        for (let t = 0; t < OV_TABS.length; t++) { overlay.open = true; overlay.tab = t; await wait(); }
        overlay.open = false; await wait();
        ctx.fillText = orig;
        return [...seen];
      });
      ok(tiny.length === 0, `${name}: yazılar >= 11 CSS px${tiny.length ? " (küçük: " + tiny.join(", ") + ")" : ""}`);
    // T47: üst HUD öğeleri birbirini kesmez (sınırlayıcı kutu çakışması); rehber çubuğu ev şeridinin çatılarına (y >= 46) inmez
    {
      const hits = await page.evaluate(() => {
        state.guide = 0; state.skillPoints = 12; state.money = 123456; state.boostLeft = 20; welcomeOpen = false;
        const boxes = { para: MONEY_BOX, mevsim: { ...HUD.season, h: 33 }, ses: soundBtn(), rehber: goalRect(), çip: offlineChipRect(), puan: (() => { ctx.font = "9px monospace"; return { x: 6, y: 18, w: 20 + Math.ceil(ctx.measureText("Puan: " + state.skillPoints).width), h: 14 }; })(), takviye: { ...HUD.boost, h: 13 } };
        const names = Object.keys(boxes).filter((n) => boxes[n]), out = [];
        for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
          const a = boxes[names[i]], b = boxes[names[j]];
          if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(names[i] + "×" + names[j]);
        }
        const g = goalRect(); if (g && g.y + g.h > 45) out.push("rehber çatıda");
        return out;
      });
      ok(hits.length === 0, `${name}: üst HUD öğeleri çakışmaz${hits.length ? " (" + hits.join(", ") + ")" : ""}`);
    }
    }

    // T51: çip, puan satırı ve rehber 3 haneli puanda da çakışmaz; sağ şerit öğeleri tuval içinde kalır
    {
      const bad = await page.evaluate(() => {
        state.guide = 0; state.skillPoints = 150; welcomeOpen = false; notice = null; state.boostLeft = 20;
        const out = [], cw = canvas.width, chh = canvas.height;
        ctx.font = "9px monospace";
        const puan = { x: 6, y: 18, w: 20 + Math.ceil(ctx.measureText("Puan: 150").width), h: 14 }, chip = offlineChipRect(), g = goalRect();
        const hit = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        if (LAYOUT.mode === "tall") { if (hit(puan, chip)) out.push("puan×çip"); if (hit(chip, { ...HUD.boost, h: 13 })) out.push("çip×takviye"); if (hit(puan, g)) out.push("puan×rehber"); }
        for (const [n, r] of Object.entries({ ses: soundBtn(), dişli: gearBtn(), görev: questChipRect(), mevsim: { ...HUD.season, h: 33 }, çip: chip, rehber: g })) if (r && (r.x < 0 || r.y < 0 || r.x + r.w > cw || r.y + r.h > chh)) out.push(n + " kırpılır");
        return out;
      });
      ok(bad.length === 0, `${name}: T51 puan/çip/rehber çakışmaz, şerit öğeleri kırpılmaz${bad.length ? " (" + bad.join(", ") + ")" : ""}`);
    }
    // T49: üst sol yığın: rehber çubuğu, uyku deposu çipi, pazar etiketi, hava rozeti, takviye ve ayar düğmeleri çakışmaz; bildirimler kuyruğa girer
    {
      const res = await page.evaluate(async () => {
        state.guide = 0; state.skillPoints = 12; state.money = 123456; state.boostLeft = 20; welcomeOpen = false; notice = null; noticeQueue.length = 0;
        state.weather = { type: "rain", left: 30 };
        const wide = LAYOUT.mode === "wide";
        const boxes = { para: MONEY_BOX, mevsim: { ...HUD.season, h: 33 }, ses: soundBtn(), dişli: gearBtn(), rehber: goalRect(), çip: offlineChipRect(), pazar: marketLabelRect(), takviye: { ...HUD.boost, h: 13 },
          puan: wide ? { x: 6, y: 3, w: 112, h: 14 } : (() => { ctx.font = "9px monospace"; return { x: 6, y: 18, w: 20 + Math.ceil(ctx.measureText("Puan: " + state.skillPoints).width), h: 14 }; })(), hava: wide ? { x: 130, y: 3, w: 76, h: 14 } : { x: 94, y: 4, w: 54, h: 14 } };
        const names = Object.keys(boxes).filter((n) => boxes[n]), out = [];
        for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
          const a = boxes[names[i]], b = boxes[names[j]];
          if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(names[i] + "×" + names[j]);
        }
        ctx.font = "9px monospace"; const g = goalRect(); if (g && ctx.measureText(g.text).width > g.w - 2) out.push("rehber metni kesilir");
        state.weather = null;
        notify("Birinci bildirim", 3000); notify("İkinci bildirim", 3000); notify("Üçüncü bildirim", 3000);
        const q = { first: notice.text, queued: noticeQueue.length, goalHidden: wide ? goalRect() === null && offlineChipRect() === null : true };
        return { out, q };
      });
      ok(res.out.length === 0, `${name}: üst sol HUD öğeleri çakışmaz, rehber metni kesilmez${res.out.length ? " (" + res.out.join(", ") + ")" : ""}`);
      ok(res.q.first === "Birinci bildirim" && res.q.queued === 2, `${name}: bildirimler kuyruğa girer (ilk: ${res.q.first}, bekleyen: ${res.q.queued})`);
      ok(res.q.goalHidden, `${name}: bildirim varken rehber ve çip gizlenir (üst üste binmez)`);
      await page.evaluate(() => { notice = null; noticeQueue.length = 0; });
    }
    // T50: çevrimdışı dönüş penceresi: satıcısız senaryoda net kazanç pozitif ve açıklamalı, metin kutudan taşmaz (büyük yazıda da)
    {
      const res = await page.evaluate(async () => {
        const wait = () => new Promise((r) => setTimeout(r, 80)), out = { over: [], texts: [] };
        welcomeOpen = false; state.helpers = { seller: 0, planter: 0, fisher: 0, coord: 0 }; state.settings.bigText = true;
        awayReport = { seconds: 5400, rate: 0.5, cap: 3600, fill: 1, capped: true, gained: { carrot: 40, tomato: 12, egg: 6 }, moneyDelta: -250, spent: 900, seedSpent: 900, stockGain: 2400, netValue: 2150 };
        let on = false; const orig = ctx.fillText, b = AWAY_BOX;
        ctx.fillText = function (t, x, y, mw) { const w = ctx.measureText(String(t)).width, a = ctx.textAlign, eff = mw ? Math.min(w, mw) : w, left = a === "right" ? x - eff : a === "center" ? x - eff / 2 : x; if (String(t) === "Hoş geldin!") on = true; if (!on) return orig.call(this, t, x, y, mw); out.texts.push(String(t)); if (y > b.y && y < b.y + b.h + 4 && (left < b.x || left + eff > b.x + b.w)) out.over.push(String(t).slice(0, 30)); const r = orig.call(this, t, x, y, mw); if (/^Depo doldu/.test(String(t))) on = false; return r; };
        await wait(); ctx.fillText = orig; awayReport = null; state.settings.bigText = false;
        return out;
      });
      ok(res.over.length === 0, `${name}: dönüş penceresi metni taşmaz${res.over.length ? " (" + [...new Set(res.over)].join(" | ") + ")" : ""}`);
      ok(res.texts.some((t) => t === "Net kazanç") && res.texts.some((t) => t === "+2.1K") && res.texts.some((t) => /Satıcı yok/.test(t)), `${name}: satıcısız dönüşte net kazanç pozitif gösterilir ve açıklanır`);
    }
    // T42: büyük yazı + yüksek kontrast + renk körü açıkken hiçbir sekme ve pencere kanvasın dışına taşmaz; ayarlar kayda yazılır
    {
      const res = await page.evaluate(async () => {
        const wait = () => new Promise((r) => setTimeout(r, 80)), out = { over: [], saved: null };
        state.settings.bigText = true; state.settings.contrast = true; state.settings.colorblind = true; welcomeOpen = false;
        const orig = ctx.fillText;
        ctx.fillText = function (t, x, y, mw) { const w = ctx.measureText(String(t)).width, a = ctx.textAlign, eff = mw ? Math.min(w, mw) : w, left = a === "center" ? x - eff / 2 : a === "right" ? x - eff : x; if (left < -1 || left + eff > canvas.width + 1) out.over.push(String(t).slice(0, 24)); return orig.call(this, t, x, y, mw); };
        for (let t = -1; t < OV_TABS.length; t++) { overlay.open = t >= 0; if (t >= 0) overlay.tab = t; await wait(); }
        overlay.open = false; setOpen = true; await wait(); setOpen = false; selOpen = true; await wait(); selOpen = false;
        ctx.fillText = orig;
        saveGame(state); out.saved = JSON.parse(localStorage.getItem(CONFIG.saveKey)).settings;
        state.settings.bigText = false; state.settings.contrast = false; state.settings.colorblind = false; await wait();
        return out;
      });
      ok(res.over.length === 0, `${name}: büyük yazıda metin taşmaz${res.over.length ? " (" + [...new Set(res.over)].slice(0, 6).join(" | ") + ")" : ""}`);
      ok(res.saved && res.saved.bigText === true && res.saved.contrast === true && res.saved.colorblind === true, `${name}: erişilebilirlik ayarları kayda yazılır`);
    }

    // T52: ses ayarları (gerçek tıklama), ses bağlamı ilk girdiden sonra kurulur, gizli sekmede müzik durur
    {
      const cl = (r) => page.evaluate((r) => { const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }, r);
      await page.evaluate(() => { welcomeOpen = false; overlay.open = false; achOpen = false; ordOpen = false; setOpen = true; state.settings.sound = true; state.settings.music = true; state.settings.volume = 7; });
      await page.waitForTimeout(100);
      const fit = await page.evaluate(() => { const b = setBox(); return b.y >= 0 && b.y + b.h <= canvas.height; });
      ok(fit, `${name}: ayarlar penceresi tuvale sığar (6 satır)`);
      const idx = (key) => page.evaluate((k) => SET_ROWS.findIndex((r) => r.key === k), key);
      let p = await cl(await page.evaluate((i) => setRowRect(i), await idx("music"))); await page.mouse.click(p.x, p.y);
      ok(await page.evaluate(() => state.settings.music === false && audio.ctx !== null), `${name}: müzik düğmesi kapatır; ilk tıklamadan sonra ses bağlamı kurulur`);
      p = await cl(await page.evaluate((i) => setRowRect(i), await idx("music"))); await page.mouse.click(p.x, p.y);
      p = await cl(await page.evaluate((i) => setRowRect(i), await idx("sound"))); await page.mouse.click(p.x, p.y);
      ok(await page.evaluate(() => state.settings.music === true && state.settings.sound === false), `${name}: müzik ve efekt ayrı açılıp kapanır`);
      p = await cl(await page.evaluate((i) => setRowRect(i), await idx("sound"))); await page.mouse.click(p.x, p.y);
      const vi = await idx("volume");
      p = await cl(await page.evaluate((i) => setStepRects(i).minus, vi)); await page.mouse.click(p.x, p.y); await page.mouse.click(p.x, p.y);
      p = await cl(await page.evaluate((i) => setStepRects(i).plus, vi)); await page.mouse.click(p.x, p.y);
      ok(await page.evaluate(() => state.settings.volume === 6), `${name}: ses seviyesi − ve + ile değişir`);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem(CONFIG.saveKey)).settings);
      ok(saved.volume === 6 && saved.music === true && saved.sound === true, `${name}: ses ayarları kayda yazılır`);
      const g = await page.evaluate(async () => {
        const out = {}; if (!audio.ctx) return { skip: true };
        await audio.ctx.resume(); setAudioActive(true); audioTick(); out.running = audio.ctx.state; out.bars = audio.bars;
        out.master = audio.bus.master.gain.value >= 0;
        const t0 = performance.now(); for (let i = 0; i < 200; i++) { audio.nextBar = 0; audioTick(); } out.tickMs = (performance.now() - t0) / 200;
        setAudioActive(false); await new Promise((r) => setTimeout(r, 200)); out.hidden = audio.ctx.state; setAudioActive(true);
        return out;
      });
      if (!g.skip) {
        ok(g.running === "running" && g.bars >= 1, `${name}: müzik ilk girdiden sonra ölçü planlar (${g.running}, ${g.bars} ölçü)`);
        ok(g.tickMs < 2, `${name}: müzik zamanlayıcısı hafif (${g.tickMs.toFixed(2)} ms)`);
        ok(g.hidden === "suspended", `${name}: sekme gizliyken ses bağlamı durur`);
      }
      await page.evaluate(() => { setOpen = false; });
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

    // K31: sürükleyerek toplu ekim/hasat, Q ile toplama, tıklama davranışı
    const centers = () => page.evaluate(() => { const b = document.getElementById("game").getBoundingClientRect(); return state.plots.map((_, i) => { const r = plotRect(state, i); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }); });
    await page.evaluate(() => { overlay.open = false; achOpen = false; ordOpen = false; walkTarget = null; state.plots = new Array(9).fill(null); state.money = 1000; state.carry = {}; state.player.x = 120; state.player.y = 205; });
    let c = await centers();
    await page.mouse.move(c[0].x, c[0].y); await page.mouse.down();
    for (const i of [1, 2, 5, 4, 3, 6, 7, 8]) await page.mouse.move(c[i].x, c[i].y, { steps: 4 });
    await page.mouse.up(); await page.waitForTimeout(120);
    ok(await page.evaluate(() => state.plots.filter(Boolean).length === 9), `${name}: tek sürüklemede 9 tarla ekilir`);
    ok(await page.evaluate(() => state.money === 1000 - 9 * CROPS[state.selectedCrop].seedCost || state.money < 1000), `${name}: sürüklemeyle ekim tohum parası harcar`);
    await page.waitForTimeout(150);
    await page.evaluate(() => { state.plots.forEach((p) => { p.growth = 1; }); state.carry = {}; });
    await page.mouse.move(c[0].x, c[0].y); await page.mouse.down();
    for (const i of [1, 2, 5, 4, 3, 6, 7, 8]) await page.mouse.move(c[i].x, c[i].y, { steps: 4 });
    await page.mouse.up(); await page.waitForTimeout(120);
    const hv = await page.evaluate(() => ({ cap: carryCap(state), carry: carryCount(state), left: state.plots.filter(Boolean).length, note: [notice && notice.text, ...noticeQueue.map((q) => q.text)].join(" | ") }));
    ok(hv.carry === hv.cap && hv.left === 9 - hv.cap, `${name}: sürükleyerek hasat çanta dolunca durur (${hv.carry}/${hv.cap}, kalan ${hv.left})`);
    ok(/Çanta dolu/.test(hv.note || ""), `${name}: çanta dolunca "Çanta dolu" bildirilir (${hv.note})`);
    // tıklama davranışı aynı: sürükleme olmadan tek tıklama yürüme/eylem başlatır, sürükleme sonrası click yutulur
    await page.evaluate(() => { state.plots = new Array(9).fill(null); state.carry = {}; state.money = 1000; walkTarget = null; });
    c = await centers();
    await page.mouse.move(c[0].x, c[0].y); await page.mouse.down(); await page.mouse.move(c[1].x, c[1].y, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(100);
    ok(await page.evaluate(() => walkTarget === null), `${name}: sürüklemeden sonra click yürüme başlatmaz`);
    await page.waitForTimeout(100);
    await page.mouse.click(c[2].x, c[2].y); await page.waitForTimeout(50);
    ok(await page.evaluate(() => walkTarget !== null || !!state.plots[2]), `${name}: tek tıklama eskisi gibi çalışır`);
    // Q: menzildeki olgun tarlaları toplar (çanta dolana kadar)
    await page.evaluate(() => { walkTarget = null; state.carry = {}; state.plots = new Array(9).fill(null).map((_, i) => ({ crop: "carrot", growth: 1 })); const r = plotRect(state, 4); state.player.x = r.x + r.w / 2; state.player.y = r.y + r.h / 2; });
    await page.keyboard.press("q"); await page.waitForTimeout(80);
    const q = await page.evaluate(() => ({ carry: carryCount(state), cap: carryCap(state), left: state.plots.filter(Boolean).length }));
    ok(q.carry === Math.min(q.cap, 9 - q.left) && q.carry > 0 && q.carry <= q.cap, `${name}: Q menzildeki olgun tarlaları toplar (${q.carry} toplandı)`);
    // dokunmatik sürükleme
    await page.evaluate(() => { state.plots = new Array(9).fill(null); state.money = 1000; state.carry = {}; walkTarget = null; });
    c = await centers();
    const touched = await page.evaluate((pts) => {
      const cv = document.getElementById("game"), mk = (type, p) => new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === "touchend" ? [] : [new Touch({ identifier: 1, target: cv, clientX: p.x, clientY: p.y })], changedTouches: [new Touch({ identifier: 1, target: cv, clientX: p.x, clientY: p.y })] });
      cv.dispatchEvent(mk("touchstart", pts[0]));
      for (const i of [1, 2, 5, 4, 3, 6, 7, 8]) cv.dispatchEvent(mk("touchmove", pts[i]));
      cv.dispatchEvent(mk("touchend", pts[8]));
      return state.plots.filter(Boolean).length;
    }, c);
    ok(touched === 9, `${name}: dokunmatik sürüklemede 9 tarla ekilir`);
    await page.evaluate(() => { state.plots = new Array(9).fill(null); state.player.x = 120; state.player.y = 205; });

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
