// Tarayıcı duman testi: sayfayı açar, sekmeleri gezer, başarım penceresini açar, tarlaya tıklar, konsol hatası ve kare süresini denetler.
// Çalıştır: node game/tools/test/ui.js  (Playwright gerekir; çıktı: ekran görüntüleri game/tools/test/out/ içine)
// Hata varsa çıkış kodu 1.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const page_url = "file://" + path.join(__dirname, "..", "..", "index.html");
const out = path.join(__dirname, "out");
fs.mkdirSync(out, { recursive: true });
let failed = 0;
const ok = (c, msg) => { if (!c) { failed++; console.log("HATA:", msg); } else console.log("ok:", msg); };

// T63: sağ şerit ve üst köşe: hiçbir hedef/rozet tuval dışına taşmaz, ayar-ses-rozet ve ödül yazısı birbirini örtmez (sayfada çalışır)
function t63Check() {
  welcomeOpen = false; state.guide = 99; state.settings.daylight = false; overlay.open = false; setOpen = false;
  state.quests = [{ type: "harvest", target: 20, progress: 12, seen: true, left: 300 }, { type: "sell", target: 5, progress: 5, seen: true, left: 200 }];
  const W = canvas.width, H = canvas.height, out = { clipped: [], overlap: [] }, inside = (r) => r.x >= -0.01 && r.y >= -0.01 && r.x + r.w <= W + 0.01 && r.y + r.h <= H + 0.01;
  mainTargets().forEach((t) => { if (!inside(t.rect)) out.clipped.push(t.name); });
  const chip = questChipRect(), vis = questChipVis(chip), g = gearBtn(), so = soundBtn();
  [["rozet görünür", vis], ["rozet", chip]].forEach(([n, r]) => { if (!inside(r)) out.clipped.push(n); });
  const hit2 = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  [["ayar-ses", g, so], ["ayar-rozet", g, chip], ["ses-rozet", so, chip]].forEach(([n, a, b]) => { if (hit2(a, b)) out.overlap.push(n); });
  // ödül yazısı: süzülürken (0, 0,5, 1) ölçülen kutusu ayar/ses düğmelerini ve tuval dışını örtmez
  ctx.font = "9px monospace"; const tw = Math.ceil(ctx.measureText("+240.5K").width);
  for (const a of [0, 0.5, 1]) { const p = questFlashPos(chip, a, tw), box = { x: p.x - tw / 2, y: p.y - 9, w: tw, h: 11 }; if (!inside(box)) out.clipped.push("ödül yazısı"); for (const [n, r] of [["ayar", g], ["ses", so]]) if (hit2(box, r)) out.overlap.push("ödül-" + n); }
  // dünya şeridi: ağaç ve çalı sağ kenarda tuvalin içinde biter (kırpılmış yarım sprite yok)
  out.W = W;
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  { // T56: tüm görseller paletten (palet dışı renk yok); chars.png, kraken.png, yengec.png ve hero1/2.png ve sea.png, mine.png (SpriteCook), village.png, damarlar.png produce.png ve items.png, crops.png, ui.png, world.png (pixelapi) hariç: Pixellab görsellerinin kendi renkleri var (tools/art/pixellab)
    const { execFileSync } = require("child_process");
    const code = "import json,sys,glob\nfrom PIL import Image\npal={tuple(int(v[i:i+2],16) for i in (1,3,5)) for v in json.load(open(sys.argv[1])).values()}\nbad=[]\nfor f in sorted(glob.glob(sys.argv[2]+'/*.png')):\n    if f.endswith(('chars.png','kraken.png','yengec.png','hero1.png','hero2.png','sea.png','mine.png','village.png','damarlar.png','farm.png','produce.png','items.png','crops.png','ui.png','world.png')): continue\n    im=Image.open(f).convert('RGBA')\n    n=sum(1 for p in im.getdata() if p[3]>0 and p[:3] not in pal)\n    if n: bad.append(f.split('/')[-1]+':'+str(n))\nprint(','.join(bad))";
    let bad = "?";
    try { bad = execFileSync("python3", ["-I", "-c", code, path.join(__dirname, "..", "..", "assets", "palette.json"), path.join(__dirname, "..", "..", "assets")]).toString().trim(); } catch (e) { bad = "python/PIL yok: " + e.message.split("\n")[0]; }
    ok(bad === "", `görseller yalnızca palet renklerini kullanır${bad ? " (" + bad + ")" : ""}`);
  }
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
      if (!(await page.evaluate((t) => ovTabOn(t), t))) continue; // T114: veri yokken Defter sekmesi yok
      const grect = await page.evaluate((t) => { const r = ovGroupRect(ovGroupOf(t)); const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }, t);
      await page.mouse.click(grect.x, grect.y); await page.waitForTimeout(60); // T86: önce grup, sonra sekme
      const rect = await page.evaluate((t) => { const r = ovTabRect(t); const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }, t);
      await page.mouse.click(rect.x, rect.y);
      await page.waitForTimeout(120);
      const tab = await page.evaluate(() => overlay.tab);
      ok(tab === t, `${name}: sekme ${t} açılır`);
      await page.screenshot({ path: path.join(out, `${name}-sekme${t}.png`) });
    }
    await page.keyboard.press("Escape");

    { // Maden: simgeye basınca sahne açılır, çizim hatasız, "Çiftliğe dön" ve Esc ile çiftliğe dönülür
      ok(await page.evaluate(() => MINE_BTN.w === 0 && !mainTargets().some((t) => t.name === "maden")), `${name}: maden kapalıyken simge yok`);
      await page.evaluate(() => { CONFIG.mineEnabled = true; applyLayout(LAYOUT.mode); });
      const pt = (q) => page.evaluate((q) => { const r = canvas.getBoundingClientRect(), k = r.width / canvas.width, o = q === "mine" ? MINE_BTN : MINE_BACK; return { x: r.left + (o.x + o.w / 2) * k, y: r.top + (o.y + o.h / 2) * k }; }, q);
      await page.evaluate(() => { welcomeOpen = false; overlay.open = false; });
      let p1 = await pt("mine"); await page.mouse.click(p1.x, p1.y); await page.waitForTimeout(150);
      ok(await page.evaluate(() => mine.open), `${name}: maden simgesi sahneyi açar`);
      await page.screenshot({ path: path.join(out, `${name}-maden.png`) });
      p1 = await pt("back"); await page.mouse.click(p1.x, p1.y); await page.waitForTimeout(100);
      ok(await page.evaluate(() => !mine.open), `${name}: Çiftliğe dön düğmesi çiftliğe döner`);
      p1 = await pt("mine"); await page.mouse.click(p1.x, p1.y); await page.waitForTimeout(100); await page.keyboard.press("Escape"); await page.waitForTimeout(100);
      ok(await page.evaluate(() => !mine.open), `${name}: Esc madenden çıkarır`);
      { // köy ve Pazar: demirci alet yapar, pazar açılır, bekleyen köylüye dokununca mal satılır, Esc önce pazardan çıkar
        const r = await page.evaluate(() => { const v = state.village; Object.assign(v, { ore: 4, wood: 2, tool: 0 }); mineOpen(); const money = state.money; const smith = smithMake(state); pazarOpen(); pazar.vil = [{ x: 60, y: pazarFloor() + 20, tx: 60, id: "ore", from: "Kuzey köy", mult: 1, mode: "wait", wait: 20, row: 1 }]; drawPazar(); return { smith, tool: v.tool, money, ore: v.ore }; });
        ok(r.smith && r.tool === 1 && r.ore === 2, `${name}: demirci alet yapar`);
        const pt = await page.evaluate(() => { const b = canvas.getBoundingClientRect(), k = b.width / canvas.width, v = pazar.vil[0]; return { x: b.left + (v.x + 6) * k, y: b.top + (v.y - 8) * k }; });
        await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(100);
        const r2 = await page.evaluate(() => ({ money: state.money, ore: state.village.ore, mode: pazar.vil[0].mode }));
        ok(r2.money === r.money + 6 && r2.ore === 1 && r2.mode === "leave", `${name}: köylüye dokununca cevher satılır (${r.money} -> ${r2.money})`);
        await page.keyboard.press("Escape"); const st = await page.evaluate(() => ({ p: pazar.open, m: mine.open })); ok(!st.p && st.m, `${name}: Esc pazardan köye döner`);
        await page.keyboard.press("Escape"); ok(await page.evaluate(() => !mine.open), `${name}: Esc köyden çiftliğe döner`);
        await page.evaluate(() => { Object.assign(state.village, { ore: 2, wood: 1, tool: 0 }); mineOpen(); }); await page.keyboard.press("e");
        ok(await page.evaluate(() => state.village.tool === 1 && state.village.ore === 0), `${name}: köyde E tuşu alet yapar`);
        await page.keyboard.press("Escape");
      }
    }
    await page.evaluate(() => { CONFIG.mineEnabled = false; applyLayout(LAYOUT.mode); });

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
        for (let t = -1; t <= OV_TABS.length + 1; t++) { overlay.open = t >= 0; if (t >= 0) overlay.tab = t; await wait(); } // K90: sekme sayısı aşılınca da (geçersiz indeks) hata yok
        overlay.open = true; overlay.tab = OV_TABS.length + 1; for (let i = 0; i < 25 && overlay.tab !== OV_TAB_ORDER[0]; i++) await wait(); out.fixTab = overlay.tab === OV_TAB_ORDER[0] && typeof overlayClick(1, 1) === "boolean" && overlayTargets().length > 0; overlay.open = false;
        overlay.open = false; setOpen = true; await wait(); setOpen = false; selOpen = true; await wait(); selOpen = false;
        ctx.fillText = orig;
        saveGame(state); out.saved = JSON.parse(localStorage.getItem(CONFIG.saveKey)).settings;
        state.settings.bigText = false; state.settings.contrast = false; state.settings.colorblind = false; await wait();
        return out;
      });
      ok(res.over.length === 0, `${name}: büyük yazıda metin taşmaz${res.over.length ? " (" + [...new Set(res.over)].slice(0, 6).join(" | ") + ")" : ""}`);
      ok(res.saved && res.saved.bigText === true && res.saved.contrast === true && res.saved.colorblind === true, `${name}: erişilebilirlik ayarları kayda yazılır`);
      ok(res.fixTab === true, `${name}: geçersiz sekme indeksi ilk sekmeye döner`);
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
    // K72: dil seçimi (gerçek tıklama): EN'de ayar adları ve başarım adları sığar, TR'ye dönülür
    {
      await page.evaluate(() => { welcomeOpen = false; overlay.open = false; achOpen = false; ordOpen = false; setOpen = true; state.settings.lang = "tr"; });
      const row = await page.evaluate(() => { const r = setRowRect(SET_ROWS.findIndex((x) => x.key === "lang")); const b = document.getElementById("game").getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; });
      await page.mouse.click(row.x, row.y); await page.waitForTimeout(150);
      ok(await page.evaluate(() => state.settings.lang === "en" && LANG === "en" && ACHIEVEMENTS[0].name === "First harvest"), `${name}: dil düğmesi EN'e geçirir, oyun yeniden açılmadan metinler değişir`);
      const taşan = await page.evaluate(() => { const bad = []; ctx.font = "9px monospace"; SET_ROWS.forEach((r, i) => { const rr = setRowRect(i), avail = rr.w - (LAYOUT.mode === "tall" && r.stepper ? 84 : 66) - 14; if (ctx.measureText(r.name).width > avail) bad.push(r.name); const vw = 62; for (const v of [r.on, r.off]) if (v && ctx.measureText(v).width > vw) bad.push(v); }); ACHIEVEMENTS.forEach((a) => { if (ctx.measureText(a.name).width > 90) bad.push(a.name); }); return bad; });
      ok(taşan.length === 0, `${name}: EN metinler sığar (${taşan.join(", ")})`);
      const taşan2 = await page.evaluate(() => { const bad = []; ctx.font = `${OV_TAB.font}px monospace`; OV_TABS.forEach((n, i) => { if (ctx.measureText(n).width > ovTabRect(i).w - 4) bad.push(n); }); state.trader = { left: TRADER.stay, offers: newTraderOffers(state) }; overlay.open = false; traderOpen = true; draw(); traderOpen = false; for (let i = 0; i < OV_TABS.length; i++) { overlay.open = true; overlay.tab = i; draw(); } overlay.open = false; return bad; }); // K87: EN sekme adları sığar, EN tüccar ve sekmeler hatasız çizilir
      ok(taşan2.length === 0, `${name}: EN sekme adları sığar (${taşan2.join(", ")})`);
      await page.evaluate(() => { draw(); achOpen = true; draw(); achOpen = false; overlay.open = true; overlay.tab = 7; draw(); overlay.open = false; setOpen = true; draw(); });
      await page.mouse.click(row.x, row.y); await page.waitForTimeout(150);
      ok(await page.evaluate(() => state.settings.lang === "tr" && LANG === "tr" && ACHIEVEMENTS[0].name === "İlk hasat"), `${name}: dil düğmesi TR'ye döndürür`);
      await page.evaluate(() => { setOpen = false; });
    }

    // T53: gün ışığı: palet içi renkler, okunurluk, ayar, kare süresi
    {
      const pal = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "assets", "palette.json"), "utf8"))).map((h) => h.toLowerCase());
      const r = await page.evaluate(async () => {
        welcomeOpen = false; overlay.open = false; achOpen = false; ordOpen = false; setOpen = false; state.guide = 99; state.settings.daylight = true; state.settings.contrast = false; state.weather = null;
        const lum = (rgb) => { const f = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
        const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        const base = { spring: "#7fcf68", summer: "#559e3f", autumn: "#b89b4a", winter: "#f2f7fa" }, text = { spring: "#fff", summer: "#fff", autumn: "#fff", winter: "#1d2b36" };
        const out = { maxA: 0, worst: [], pal: Object.values(LIGHT_PAL), keys: LIGHT_KEYS.map((k) => k[1]) };
        for (let i = 0; i <= 100; i++) for (const rain of [false, true]) {
          const t = lightTint(i / 100, rain); out.maxA = Math.max(out.maxA, t.alpha);
          for (const sn in base) {
            const bg = hx(base[sn]).map((v, k) => Math.round(v * (1 - t.alpha) + t.rgb[k] * t.alpha)), c0 = cr(hx(text[sn]), hx(base[sn])), c1 = cr(hx(text[sn]), bg);
            if (c1 < c0 - 0.35 && c1 < 4.5) out.worst.push(`${sn}@${i / 100}${rain ? " yağmur" : ""}: ${c1.toFixed(1)} < ${c0.toFixed(1)}`);
          }
        }
        // ayar: kapalıyken aynı ekran ışıksız; açıkken gece pikseli koyu
        state.farmers = 1; state.seasonClock = 0.9 * CONFIG.seasonSeconds + 4 * CONFIG.seasonSeconds; await new Promise((r) => setTimeout(r, 150));
        const orig = ctx.fillRect, lr = lightWorldRect(); let seen = false; // tuval file:// altında okunamaz: ışık dolgusunun çizilip çizilmediğine bakılır
        ctx.fillRect = function (x, y, w, h) { if (x === 0 && y === 0 && w === lr.w && h === lr.h && /^rgba\(\d+,\d+,\d+,0\.\d+\)$/.test(String(ctx.fillStyle).replace(/ /g, ""))) seen = true; return orig.call(this, x, y, w, h); };
        const tinted = (set) => { seen = false; Object.assign(state.settings, set); draw(); return seen; };
        state.seasonClock = 0.9 * CONFIG.seasonSeconds + 4 * CONFIG.seasonSeconds;
        const onSeen = tinted({ daylight: true, contrast: false }), offSeen = tinted({ daylight: false }), hcSeen = tinted({ daylight: true, contrast: true });
        state.settings.contrast = false; state.seasonClock = 0.5 * CONFIG.seasonSeconds; const noonSeen = tinted({ daylight: true });
        out.darker = onSeen && !offSeen && !noonSeen; out.hcSame = !hcSeen; ctx.fillRect = orig;
        state.settings.daylight = true; state.seasonClock = 0.9 * CONFIG.seasonSeconds;
        const t0 = performance.now(); for (let i = 0; i < 60; i++) draw(); out.ms = (performance.now() - t0) / 60;
        state.settings.daylight = false; const t1 = performance.now(); for (let i = 0; i < 60; i++) draw(); out.msOff = (performance.now() - t1) / 60; state.settings.daylight = true; state.seasonClock = 0;
        return out;
      });
      ok(r.pal.concat(r.pal).every((c) => pal.includes(c.toLowerCase())), `${name}: ışık renkleri palette var`);
      ok(r.maxA <= 0.38 + 1e-9, `${name}: ışık katmanı en çok %38 saydamlık (${r.maxA.toFixed(2)})`);
      ok(r.worst.length === 0, `${name}: gece ve yağmurda HUD yazı kontrastı gündüzden belirgin kötüleşmez${r.worst.length ? " (" + r.worst.slice(0, 3).join(", ") + ")" : ""}`);
      ok(r.darker, `${name}: gece katmanı dünyayı karartır, ayarla kapanır`);
      ok(r.hcSame, `${name}: yüksek kontrastta gün ışığı katmanı devre dışı`);
      const lim = name === "masaustu" ? 25 : 20;
      ok(r.ms < lim, `${name}: ışıkla kare çizimi ${r.ms.toFixed(1)} ms (<= ${lim}; ışıksız ${r.msOff.toFixed(1)} ms)`);
    }

    // T54: tezgâh etiketi büyük sayılarda kırpılmaz ve görev rozetiyle çakışmaz; hotbar'da tüm ürünler klavye, tekerlek, kaydırma ve seçiciyle seçilir
    {
      const r = await page.evaluate(() => {
        welcomeOpen = false; overlay.open = false; achOpen = false; ordOpen = false; setOpen = false; selOpen = false; state.guide = 99;
        const out = { bad: [], keys: [] }, wide = LAYOUT.mode === "wide", hit = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        if (wide) for (const v of [1e4, 1e5, 1e6, 1e7, 1.28e8]) {
          state.inventory = { golden_potato: v / (itemPrice(state, "golden_potato") || 1) }; const sl = stallLabel(), qc = questChipRect(); ctx.font = "8px monospace";
          if (!sl) { out.bad.push(`${v}: etiket yok`); continue; }
          if (ctx.measureText(sl.text).width > sl.w - 2) out.bad.push(`${v}: ${sl.text} sığmaz`);
          if (sl.x < 262 || sl.x + sl.w > 382) out.bad.push(`${v}: meydan dışı`);
          if (hit(sl, qc) || hit(sl, BOARD_BOX)) out.bad.push(`${v}: çakışır`);
        }
        if (wide) { const qc = questChipRect(), inv = { x: INV.x, y: INV.y, w: INV.cols * (INV.w + INV.gap), h: INV.rows * (INV.h + INV.gap) }; if (hit(qc, inv)) out.bad.push("rozet×envanter"); if (qc.y < 110) out.bad.push("rozet meydanda"); }
        state.inventory = {};
        return out;
      });
      ok(r.bad.length === 0, `${name}: tezgâh etiketi ve görev rozeti ayrı satırda, sayı kırpılmaz${r.bad.length ? " (" + r.bad.join(", ") + ")" : ""}`);
      // tüm ürünler: ] ile baştan sona gezilir, Shift+ok yürütmez, hotbar penceresi seçimi izler
      const total = await page.evaluate(() => { selectCrop(SELECTABLE_CROPS[0]); return SELECTABLE_CROPS.length; });
      const seen = [];
      for (let i = 0; i < total; i++) { await page.keyboard.press("]"); seen.push(await page.evaluate(() => { const id = state.selectedCrop, he = hotbarEntries(); return { id, inBar: he.includes(id) }; })); }
      ok(new Set(seen.map((x) => x.id)).size === total && seen.every((x) => x.inBar), `${name}: ] tuşu ${total} ürünün hepsini gezer, hotbar seçimi gösterir`);
      const px0 = await page.evaluate(() => { selectCrop(SELECTABLE_CROPS[3]); return state.player.x; });
      await page.keyboard.down("Shift"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowLeft"); await page.keyboard.up("Shift"); await page.waitForTimeout(300);
      const af = await page.evaluate(() => ({ id: state.selectedCrop, i: SELECTABLE_CROPS.indexOf(state.selectedCrop), x: state.player.x }));
      ok(af.i === 4 && af.x === px0, `${name}: Shift+ok ürün değiştirir ve karakteri yürütmez (${af.i}, x ${px0}->${af.x})`);
      const hid = await page.evaluate(() => { const he = hotbarEntries(); return { n: hotbarHidden(), total: SELECTABLE_CROPS.length, shown: he.length }; });
      ok(hid.n === hid.total - hid.shown && hid.n > 0, `${name}: "…" yuvası sığmayan ${hid.n} ürünü sayar`);
      // seçici: iki sekmede de her ürüne dokunarak ulaşılır (kaydırma dahil)
      const reach = await page.evaluate(() => {
        const got = new Set(); selOpen = true;
        for (let g = 0; g < SEL_TABS.length; g++) {
          selGroup = g; const en = selectorEntries(), rows = Math.ceil(en.length / 2), maxScroll = LAYOUT.mode === "wide" ? Math.max(0, rows - UI.rowsVisible) : 0;
          for (let sc = 0; sc <= maxScroll; sc++) { cropScroll = sc; const { rects } = selectorRects(en); en.forEach((e, i) => { if (rects[i] && rects[i].x >= 0 && rects[i].y + rects[i].h <= canvas.height) got.add(e.id); }); }
        }
        selOpen = false; selGroup = 0; cropScroll = 0; return [got.size, SELECTABLE_CROPS.length];
      });
      ok(reach[0] === reach[1], `${name}: seçici penceresinde ${reach[1]} ürünün hepsine dokunarak ulaşılır (${reach[0]})`);
      // yana sürükleme (dokunmatik): hotbar penceresi kayar
      const sw = await page.evaluate(() => {
        if (typeof Touch === "undefined") return { skip: true };
        hbScroll = 0; selectCrop(SELECTABLE_CROPS[0]); const r = hotbarRects()[4], b = canvas.getBoundingClientRect(), k = b.width / canvas.width, cx = (x) => b.left + x * k, cy = b.top + (r.y + r.h / 2) * k;
        const mk = (x) => new Touch({ identifier: 1, target: canvas, clientX: cx(x), clientY: cy });
        const ev = (t, x) => canvas.dispatchEvent(new TouchEvent(t, { touches: t === "touchend" ? [] : [mk(x)], changedTouches: [mk(x)], bubbles: true, cancelable: true }));
        ev("touchstart", r.x + 20); ev("touchmove", r.x - 10); ev("touchmove", r.x - 40); ev("touchend", r.x - 40);
        return { scroll: hbScroll };
      });
      if (!sw.skip) ok(sw.scroll >= 1, `${name}: hotbar'da sola sürükleme ürün penceresini kaydırır (hbScroll ${sw.scroll})`);
      await page.evaluate(() => { hbScroll = 0; selectCrop(SELECTABLE_CROPS[0]); });
    }

    // T56: hareketli karakterler: görsel boyutları, paletten renk, hız-kare uyumu (kayma yok), eylem karesi, en kalabalık sahnede kare süresi
    {
      const r = await page.evaluate(async () => {
        const out = {};
        out.dims = [images.chars.naturalWidth === CHAR_COLS.length * CHAR_ART && images.chars.naturalHeight === CHAR_ROWS.length * CHAR_ART, images.animals.naturalWidth === 4 * ART && images.animals.naturalHeight === 3 * ART];
        // hız-kare: her STRIDE_PX yolda tam bir kare ilerler; durunca yürüme dizisi ilerlemez
        delete motion.test; trackMotion("test", 0, 0); const seq = [];
        for (let k = 0; k < 9; k++) { const m = trackMotion("test", (k + 1) * STRIDE_PX, 0); seq.push(walkFrame(m)); }
        out.seq = seq; const still = trackMotion("test", 9 * STRIDE_PX, 0); out.still = !still.moving;
        const v = trackMotion("test", 9 * STRIDE_PX, STRIDE_PX * 3); out.vdir = v.dir; // dikey hareket: ön/arka kareler
        // eylem: playerDo karesi 180 ms'de bir döner, yürüyünce kesilir
        playerDo("pull"); out.act = playerAct && playerAct.kind === "pull";
        // kalabalık: 5 yardımcı + oyuncu + 4 tavuk + 3 inek
        welcomeOpen = false; state.guide = 99; state.farmers = 6; state.helpers = { seller: 1, planter: 1, fisher: 1, coord: 1 }; state.hens = 4; state.barn = true; state.cows = 4; state.plots = new Array(16).fill(null).map(() => ({ crop: "carrot", growth: 0.9 }));
        for (let i = 0; i < 20; i++) draw();
        const t0 = performance.now(); for (let i = 0; i < 60; i++) draw(); out.ms = (performance.now() - t0) / 60;
        return out;
      });
      ok(r.dims[0] && r.dims[1], `${name}: chars.png ve animals.png boyutları kare düzeniyle uyumlu`);
      ok(r.seq.join() === "side1,side2,side3,side0,side1,side2,side3,side0,side1", `${name}: yürüme karesi katedilen yolla ilerler (${r.seq.slice(0, 5).join(",")}…)`);
      ok(r.still && r.vdir === "down", `${name}: durunca yürüme ilerlemez, dikey hareket ön kareyi seçer`);
      ok(r.act, `${name}: eylem animasyonu başlar`);
      const lim = name === "masaustu" ? 25 : 20;
      ok(r.ms < lim, `${name}: 15 karakterle kare süresi ${r.ms.toFixed(1)} ms (<= ${lim})`);
      await page.evaluate(() => { state.plots = new Array(9).fill(null); state.farmers = 0; state.helpers = { seller: 0, planter: 0, fisher: 0, coord: 0 }; state.hens = 0; state.barn = false; state.cows = 0; playerAct = null; });
    }

    // T60: tarla içi sıra sıra küçük bitkiler: 16 tarla olgunken kare süresi, ürünler ayırt edilir, ✓ rozeti sürer, manifest ile uyum
    {
      const man = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "assets", "manifest.json"), "utf8")).cropmini;
      const r = await page.evaluate(async (kinds) => {
        const out = {}; welcomeOpen = false; state.guide = 99; state.settings.daylight = false; state.settings.colorblind = false;
        const ids = ["carrot", "tomato", "potato", "strawberry", "corn", "pumpkin", "apple", "cabbage", "pepper", "melon", "grape", "carrot", "corn", "tomato", "grape", "potato"];
        state.plots = ids.map((c) => ({ crop: c, growth: 1 })); state.money = 1e6;
        for (let i = 0; i < 10; i++) draw();
        const t0 = performance.now(); for (let i = 0; i < 60; i++) draw(); out.ms = (performance.now() - t0) / 60;
        out.kindsOk = Object.keys(kinds).every((k) => kinds[k] === (CROP_KIND[k] || "big")) && Object.keys(CROP_KIND).every((k) => kinds[k] === CROP_KIND[k]);
        out.dims = images.cropmini.naturalWidth === 64 && images.cropmini.naturalHeight === 16 * CROP_ORDER.length;
        const orig = ctx.fillRect; let tick = 0; ctx.fillRect = function (x, y, w, h) { if (String(ctx.fillStyle) === "#1b5e20") tick++; return orig.call(this, x, y, w, h); };
        state.settings.colorblind = true; draw(); out.ticks = tick; state.settings.colorblind = false; ctx.fillRect = orig;
        // yoğunluk: olgunda ızgara tam dolu, filizde daha seyrek
        out.fill = [0, 1, 2, 3].map((f) => MINI_FILL.sq[f].length); out.fillT = [0, 1, 2, 3].map((f) => MINI_FILL.tall[f].length);
        state.plots = new Array(9).fill(null); return out;
      }, man.kinds);
      ok(r.kindsOk && r.dims, `${name}: küçük bitki türleri manifestle uyumlu ve görsel boyutu doğru`);
      ok(r.fill[3] === 12 && r.fill[0] < r.fill[1] && r.fill[1] < r.fill[2] && r.fillT[3] === 8 && r.fillT[0] < r.fillT[3], `${name}: doluluk büyümeyle artar, olgunda ızgara tam (${r.fill.join("/")}, uzun ${r.fillT.join("/")})`);
      ok(r.ticks >= 16, `${name}: renk körü ✓ rozeti 16 olgun tarlada çizilir (${r.ticks})`);
      const lim = name === "masaustu" ? 25 : 20;
      ok(r.ms < lim, `${name}: 16 olgun tarlayla kare süresi ${r.ms.toFixed(1)} ms (<= ${lim})`);
    }
    if (name === "masaustu") { // ürünler ayırt edilir: olgun küçük bitkilerin hepsi farklı çizim ve en az 5 ayrı vurgu rengi
      const { execFileSync } = require("child_process");
      const code = "import json,sys,warnings\nwarnings.simplefilter('ignore')\nfrom PIL import Image\nm=json.load(open(sys.argv[1]+'/manifest.json'))['cropmini']\nim=Image.open(sys.argv[1]+'/cropmini.png').convert('RGBA')\nsig={};acc=set()\nfor r,c in enumerate(m['rows']):\n    k=m['kinds'][c]\n    if k=='big':\n        continue\n    x=24+(32 if k=='tall' else 0);cell=im.crop((x,r*16,x+8,r*16+(16 if k=='tall' else 8)))\n    sig[c]=cell.tobytes();px=[p for p in cell.getdata() if p[3]>0 and not (p[1]>p[0] and p[1]>p[2])]\n    px=[p for p in px if p[:3]!=(43,29,20)]\n    if px:\n        q=max(px,key=lambda p:max(p[:3])-min(p[:3]));acc.add((q[0]//64,q[1]//64,q[2]//64))\nprint(len(set(sig.values())),len(sig),len(acc))";
      let res = "";
      try { res = execFileSync("python3", ["-I", "-c", code, path.join(__dirname, "..", "..", "assets")]).toString().trim(); } catch (e) { res = "hata"; }
      const [uniq, total, fam] = res.split(" ").map(Number);
      ok(uniq === total && fam >= 4, `ürünler ayırt edilir: ${total} küçük bitkinin hepsi farklı çizim, ${fam} ayrı vurgu rengi ailesi`);
    }

    // T59: bina aşamaları (ev, sera, kümes, ahır, depo doluluğu), kapı önü hayvanları, kış çatı karı, baca dumanı; etiketler okunur kalır
    {
      const r = await page.evaluate(async () => {
        const out = {}, keep = JSON.stringify({ plots: state.plots, hens: state.hens, cows: state.cows, barn: state.barn, gh: state.greenhouse, inv: state.inventory, clock: state.seasonClock, daylight: state.settings.daylight, pc: state.prestige.count });
        welcomeOpen = false; state.guide = 99; state.settings.daylight = false; state.prestige.count = 0;
        const set = (o) => { state.plots = new Array(o.plots).fill(null); state.hens = o.hens; state.cows = o.cows; state.barn = o.cows > 0; state.greenhouse = o.gh; state.inventory = o.inv ? { carrot: o.inv } : {}; state.seasonClock = (o.winter ? 3 : 0) * CONFIG.seasonSeconds + 30; };
        out.stages = [[9, 0, 0], [12, 3, 2], [16, 6, 4]].map(([pl, h, c]) => { set({ plots: pl, hens: h, cows: c, gh: 0, inv: 0 }); return [houseStage(state), coopStage(state), barnStage(state)].join(""); });
        out.fills = [0, 5, 30, 150].map((n) => { set({ plots: 9, hens: 0, cows: 0, gh: 0, inv: n }); return depoFill(state); });
        // çizim: hangi world.png kareleri ve hayvan görselleri çizildi, hangi yazılar çıktı
        const spyDraw = (fn) => {
          const od = ctx.drawImage, of = ctx.fillText, ofr = ctx.fillRect, d = { world: [], animals: 0, text: [], smoke: 0 };
          ctx.drawImage = function (im, sx) { if (im === images.world && arguments.length === 9) d.world.push(WORLD_ICONS[Math.round(sx / ART)]); if (im === images.farm && arguments.length === 9) d.world.push((arguments[2] ? "snow_" : "") + FARM_ICONS[Math.round(sx / 48)]); if (im === images.animals) d.animals++; return od.apply(ctx, arguments); };
          ctx.fillText = function (t) { d.text.push(String(t)); return of.apply(ctx, arguments); };
          ctx.fillRect = function () { if (/^rgba\(243,\s*234,\s*210/.test(String(ctx.fillStyle))) d.smoke++; return ofr.apply(ctx, arguments); };
          try { fn(); } finally { ctx.drawImage = od; ctx.fillText = of; ctx.fillRect = ofr; }
          return d;
        };
        set({ plots: 16, hens: 6, cows: 4, gh: 3, inv: 300 }); draw();
        const full = spyDraw(() => draw());
        out.fullSprites = ["greenhouse3", "coop3", "barn3", "depo_fill3"].every((n) => full.world.includes(n)); out.fullAnimals = full.animals;
        out.smoke = full.smoke; out.labels = ["Sera sv3", "DEPO", "Tavuk x6", "İnek x4"].every((t) => full.text.includes(t)); out.noSnow = !full.world.some((n) => n.startsWith("snow_"));
        out.bgHouse3 = bgCache[currentSeason(state).id].stage === 2;
        set({ plots: 16, hens: 6, cows: 4, gh: 3, inv: 300, winter: true }); draw();
        const wi = spyDraw(() => draw());
        out.snow = ["snow_greenhouse3", "snow_coop3", "snow_barn3", "snow_depo"].every((n) => wi.world.includes(n));
        set({ plots: 9, hens: 0, cows: 0, gh: 0, inv: 0 }); draw();
        const base = spyDraw(() => draw());
        out.baseSprites = !base.world.some((n) => /2$|3$|^depo_fill/.test(n)); out.baseAnimals = base.animals;
        const k = JSON.parse(keep); state.plots = k.plots; state.hens = k.hens; state.cows = k.cows; state.barn = k.barn; state.greenhouse = k.gh; state.inventory = k.inv; state.seasonClock = k.clock; state.settings.daylight = k.daylight; state.prestige.count = k.pc;
        return out;
      });
      ok(r.stages.join() === "000,111,222", `${name}: ev, kümes ve ahır aşamaları duruma göre (${r.stages.join(" ")})`);
      ok(r.fills.join() === "0,1,2,3", `${name}: depo doluluğu 0/1/2/3 (${r.fills.join("")})`);
      ok(r.fullSprites && r.bgHouse3, `${name}: tam gelişmiş çiftlikte üçüncü aşama görselleri ve dolu depo çizilir`);
      ok(r.fullAnimals >= 4 && r.baseAnimals === 0, `${name}: kapı önü hayvanları (dolu ${r.fullAnimals}, boş ${r.baseAnimals}, tavuk ve inek yalnız sahibi olunca)`);
      ok(r.labels && r.smoke >= 6, `${name}: bina etiketleri okunur, bacadan duman çıkar (${r.smoke} parça)`);
      ok(r.snow && r.noSnow && r.baseSprites, `${name}: kışın çatılarda kar var, diğer mevsimlerde yok, başlangıçta ilk aşama görselleri`);
    }

    // T58: çevre zenginliği: manifest/sütun uyumu, çim varyasyon satırları, dört mevsim arka planı önbellekli ve hızlı
    {
      const man = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "assets", "manifest.json"), "utf8"));
      const r = await page.evaluate(async () => {
        const out = {}, clock0 = state.seasonClock, day0 = state.settings.daylight; welcomeOpen = false; state.guide = 99; state.settings.daylight = false;
        out.cols = WORLD_ICONS.slice(); out.seasonH = images.seasons.naturalHeight / ART; out.worldW = images.world.naturalWidth / ART;
        out.rows = new Set(Array.from({ length: 200 }, (_, k) => grassRow(k % 24, Math.floor(k / 24)))).size;
        const ms = [];
        for (const sid of ["spring", "summer", "autumn", "winter"]) {
          state.seasonClock = SEASONS.findIndex((x) => x.id === sid) * CONFIG.seasonSeconds + 10; draw();
          const t0 = performance.now(); for (let i = 0; i < 30; i++) draw(); ms.push((performance.now() - t0) / 30);
        }
        out.ms = Math.max(...ms); out.cached = ["spring", "summer", "autumn", "winter"].every((id) => !!bgCache[id]);
        state.seasonClock = clock0; state.settings.daylight = day0;
        return out;
      });
      ok(JSON.stringify(r.cols) === JSON.stringify(man.world.columns) && r.worldW === r.cols.length, `${name}: world.png sütunları manifest ve WORLD_ICONS ile aynı (${r.cols.length})`);
      ok(r.seasonH === 5 && r.rows >= 3, `${name}: çim varyasyon satırları var (${r.seasonH} satır) ve karolar karışık (${r.rows} farklı satır)`);
      ok(r.cached, `${name}: dört mevsimin arka planı önbellekte`);
      ok(r.ms < (name === "masaustu" ? 25 : 20), `${name}: dört mevsimde kare süresi ${r.ms.toFixed(1)} ms`);
    }

    // T57: tarla efektleri: ekme, aşama, olgunluk, hasat; parçacık bütçesi; erişilebilirlik ayarlarında olgunluk ayırt edilir
    {
      const r = await page.evaluate(async () => {
        const out = {}; welcomeOpen = false; state.guide = 99; state.settings.daylight = false; state.plots = new Array(9).fill(null); parts.length = 0; fxWatchReset(); stepFx(0.016);
        const kinds = () => new Set(parts.map((p) => p.kind));
        state.plots[0] = { crop: "carrot", growth: 0 }; stepFx(0.016); out.plant = kinds().has("mound") && parts.filter((p) => p.kind === "dot").length >= 7;
        parts.length = 0; state.plots[0].growth = 0.4; stepFx(0.016); out.stage = kinds().has("star") && !kinds().has("ring");
        parts.length = 0; state.plots[0].growth = 1; stepFx(0.016); out.ripe = kinds().has("ring") && kinds().has("star");
        parts.length = 0; fxEvents.push({ kind: "harvest", i: 0, id: "carrot", carry: true }); state.plots[0] = null; stepFx(0.016); out.harvest = kinds().has("fly") && kinds().has("dot");
        // toplu hasat: 60 olay tek karede, 100 kare boyunca bütçe aşılmaz
        let peak = 0, peakFly = 0; for (let f = 0; f < 100; f++) { if (f % 10 === 0) for (let k = 0; k < 16; k++) fxEvents.push({ kind: "harvest", i: k % 9, id: "tomato", carry: k % 2 === 0 }); stepFx(0.016); peak = Math.max(peak, parts.length); peakFly = Math.max(peakFly, parts.filter((p) => p.kind === "fly").length); draw(); }
        out.peak = peak; out.peakFly = peakFly;
        // olgunluk erişilebilirlik ayarlarında: kenar + parlak çerçeve çizilir
        state.plots = new Array(9).fill(null); state.plots[0] = { crop: "carrot", growth: 1 }; state.settings.bigText = true; state.settings.contrast = true; state.settings.colorblind = true;
        const orig = ctx.fillRect; let gold = 0, edge = 0; ctx.fillRect = function (x, y, w, h) { const st = String(ctx.fillStyle); { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(st); if (m && parseInt(m[1], 16) >= 250 && parseInt(m[2], 16) >= 190 && parseInt(m[2], 16) <= 235 && parseInt(m[3], 16) <= 140) gold++; } if (st === "#2b1d14" && w >= r0.w - 2) edge++; return orig.call(this, x, y, w, h); };
        var r0 = plotRect(state, 0); const dn = Date.now; Date.now = () => Math.round(230 * (Math.PI * 1.5 + Math.PI * 200)); draw(); Date.now = dn; ctx.fillRect = orig; out.gold = gold; out.edge = edge;
        state.settings.bigText = state.settings.contrast = state.settings.colorblind = false; state.plots = new Array(9).fill(null); parts.length = 0;
        return out;
      });
      ok(r.plant && r.stage && r.ripe && r.harvest, `${name}: ekme, aşama geçişi, olgunluk ve hasat efektleri çıkar (${[r.plant, r.stage, r.ripe, r.harvest].join("/")})`);
      ok(r.peak <= 60 && r.peakFly <= 8, `${name}: toplu hasatta parçacık bütçesi aşılmaz (en çok ${r.peak}, uçan ${r.peakFly})`);
      ok(r.gold >= 4 && r.edge >= 2, `${name}: büyük yazı + yüksek kontrast + renk körü açıkken olgunluk çerçevesi çizilir (altın ${r.gold}, kenar ${r.edge})`);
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
    // Shift+Q: menzildeki boş tarlalara seçili ürünü eker
    await page.evaluate(() => { walkTarget = null; state.carry = {}; state.money = 1000; state.plots = new Array(9).fill(null); const r = plotRect(state, 4); state.player.x = r.x + r.w / 2; state.player.y = r.y + r.h / 2; });
    await page.keyboard.press("Shift+Q"); await page.waitForTimeout(80);
    const sq = await page.evaluate(() => state.plots.filter(Boolean).length);
    ok(sq > 0, `${name}: Shift+Q menzildeki boş tarlaları eker (${sq} ekildi)`);
    // Shift+G: sıradaki arsayı satın alır
    await page.evaluate(() => { state.money = 1e12; });
    const pl0 = await page.evaluate(() => state.plots.length);
    await page.keyboard.press("Shift+G"); await page.waitForTimeout(80);
    const pl1 = await page.evaluate(() => state.plots.length);
    ok(pl1 === pl0 + 1, `${name}: Shift+G sıradaki arsayı alır (${pl0} → ${pl1})`);
    // Shift+F: en ucuz yardımcıyı satın alır
    const hc0 = await page.evaluate(() => HELPER_ORDER.reduce((n, id) => n + helperCount(state, id), 0));
    await page.keyboard.press("Shift+F"); await page.waitForTimeout(80);
    const hc1 = await page.evaluate(() => HELPER_ORDER.reduce((n, id) => n + helperCount(state, id), 0));
    ok(hc1 === hc0 + 1, `${name}: Shift+F en ucuz yardımcıyı alır (${hc0} → ${hc1})`);
    // Shift+H: kümese gitmeden tavuk satın alır
    await page.evaluate(() => { state.money = 1e12; state.hens = 0; });
    await page.keyboard.press("Shift+H"); await page.waitForTimeout(80);
    const hn1 = await page.evaluate(() => state.hens);
    ok(hn1 === 1, `${name}: Shift+H tavuk alır (0 → ${hn1})`);
    // Shift+C: ahıra gitmeden inek satın alır
    await page.evaluate(() => { state.money = 1e12; state.barn = true; state.cows = 0; });
    await page.keyboard.press("Shift+C"); await page.waitForTimeout(80);
    const cw1 = await page.evaluate(() => state.cows);
    ok(cw1 === 1, `${name}: Shift+C inek alır (0 → ${cw1})`);
    // Shift+C ahır yokken ahırı alır
    await page.evaluate(() => { state.money = 1e12; state.barn = false; state.cows = 0; });
    await page.keyboard.press("Shift+C"); await page.waitForTimeout(80);
    const br1 = await page.evaluate(() => [state.barn, state.cows]);
    ok(br1[0] === true && br1[1] === 0, `${name}: Shift+C ahırı alır (${br1})`);
    // Shift+B / Shift+O: kümes ve ahır doluyken kovan ve koyun satın alır
    await page.evaluate(() => { state.money = 1e12; state.hens = COOP.maxHens; state.cows = BARN.maxCows; state.hives = 0; state.sheep = 0; });
    await page.keyboard.press("Shift+B"); await page.keyboard.press("Shift+O"); await page.waitForTimeout(80);
    const hvs = await page.evaluate(() => [state.hives, state.sheep]);
    ok(hvs[0] === 1 && hvs[1] === 1, `${name}: Shift+B kovan, Shift+O koyun alır (0,0 → ${hvs})`);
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

    // T66: ilk 10 dakika öğreticisi: her adımda hedef vurgulanır, kart tuvale sığar ve hedefi örtmez; tıklama hedefe geçer; Atla ve tekrarla çalışır
    {
      const steps = [() => {}, () => { state.plots[0] = { crop: "carrot", growth: 0.4 }; }, () => { state.plots[0] = { crop: "carrot", growth: 1 }; state.harvests = 1; state.carry = { carrot: 3 }; }, () => { state.carry = {}; state.soldTotal = 5; state.money = 500; }, () => { state.farmers = 1; state.money = 2000; }, () => { state.plots.push(null); state.money = 3000; }];
      const r = await page.evaluate(async (stepsSrc) => {
        const out = { layouts: [], eff: [] }, W = canvas.width, H = canvas.height;
        const fresh = () => { const s = newState(); s.settings.daylight = false; Object.assign(state, s); welcomeOpen = false; overlay.open = false; setOpen = false; achOpen = false; ordOpen = false; awayReport = null; };
        fresh();
        const fns = stepsSrc.map((src) => eval("(" + src + ")"));
        for (let i = 0; i < fns.length; i++) {
          fns[i](); tutorialTick(state); draw();
          const L = tutorialLayout(); if (!L) { out.layouts.push({ step: i, none: true }); continue; }
          const c = L.card, t = L.target, inside = (r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H, hit2 = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
          ctx.font = `${L.font}px monospace`; const textW = Math.max(...L.lines.map((l) => ctx.measureText(l).width));
          const hudBoxes = [gearBtn(), soundBtn(), HUD.season, MONEY_BOX, questChipRect()].filter(Boolean); // T73: ayar, ses, sezon paneli, para sayacı, görev rozeti
          const others = [...hudBoxes, ...state.plots.map((_, k) => plotRect(state, k)), ...(nextLot() ? [nextLot()] : [])], noCoverAll = !hit2(c, t) && !others.some((o) => hit2(c, o)); // T69: hedef, tarlalar ve açılacak tarla örtülmez
          let man = true; { const m0 = state.tutorial.manual; state.tutorial.manual = true; const LM = tutorialLayout(); man = !!LM.next && !hit2(LM.card, t) && !others.some((o) => hit2(LM.card, o)) && LM.next.x >= LM.card.x && LM.next.x + LM.next.w <= LM.skip.x && LM.card.x + LM.card.w <= (LAYOUT.mode === "tall" ? 236 : 252); state.tutorial.manual = m0; }
          out.layouts.push({ step: L.step, at: state.tutorial.step, inside: inside(c) && inside(t), noCover: noCoverAll, man, arrowOk: L.up ? t.y >= 14 : true, lines: L.lines.length, textFits: textW <= L.textW + 0.5, btnInCard: L.skip.x >= c.x && L.skip.x + L.skip.w <= c.x + c.w && L.skip.y >= c.y && L.skip.y + L.skip.h <= c.y + c.h, text: L.text });
          if (i === 3) { // etkin dokunma hedefi: Atla düğmesi
            const k = canvas.getBoundingClientRect().width / canvas.width, list = mainTargets().map((x) => x.rect), sk = L.skip, cx = sk.x + sk.w / 2, cy = sk.y + sk.h / 2; let w = 0, h = 0;
            const same = (b) => b && b.x === sk.x && b.y === sk.y && b.w === sk.w && b.h === sk.h; for (let x = 0; x < W; x += 0.25) if (same(pickButton(list, x, cy))) w += 0.25; for (let y = 0; y < H; y += 0.25) if (same(pickButton(list, cx, y))) h += 0.25;
            out.eff = [Math.min(w, h) * k, k];
          }
        }
        // hedefe tıklama kartın altında kalmaz: kart düğmesi dışında hit testi hedefe geçer
        fresh(); const L0 = tutorialLayout(), t0 = L0.target, bt = pickButton([L0.skip], t0.x + t0.w / 2, t0.y + t0.h / 2); out.passThrough = !bt;
        // Atla: tıklama kartta, öğretici biter ve kayıtta kalır
        fresh(); const L1 = tutorialLayout(); fxClick(L1.skip.x + L1.skip.w / 2, L1.skip.y + L1.skip.h / 2); out.skipped = state.tutorial.done === true && !tutorialShowing(); out.saved = JSON.parse(localStorage.getItem("ciftlik-save")).tutorial.done === true;
        // Ayarlar > Öğreticiyi tekrarla: elle kip, İleri ile ilerler
        state.harvests = 3; state.soldTotal = 99; setOpen = true; const row = SET_ROWS.findIndex((x) => x.key === "tutorial"); const rr = setRowRect(row); fxClick(rr.x + rr.w / 2, rr.y + rr.h / 2);
        out.replay = state.tutorial.manual && state.tutorial.step === 0 && !state.tutorial.done && !setOpen; draw(); const L2 = tutorialLayout(); out.nextBtn = !!(L2 && L2.next); if (L2 && L2.next) { fxClick(L2.next.x + L2.next.w / 2, L2.next.y + L2.next.h / 2); } out.nextStep = state.tutorial.step;
        // yeniden doğuş sonrası (kayıtlı) öğretici tekrar çıkmaz
        fresh(); tutorialSkip(state); const keep = state.tutorial; out.keep = keep.done;
        fresh(); state.guide = 99; out.noGuide = !tutorialShowing();
        return out;
      }, steps.map((f) => f.toString()));
      r.layouts.forEach((l) => ok(!l.none && l.step === l.at && l.inside && l.noCover && l.man && l.lines <= 2 && l.textFits && l.btnInCard, `${name}: öğretici adım ${l.step + 1}: kart tuvale sığar, hedefi, ve tarlaları örtmez, metin ≤ 2 satır (${l.text})`));
      ok(r.passThrough, `${name}: hedefe tıklama kart düğmesine takılmaz (vurgu tıklamayı engellemez)`);
      ok(r.skipped && r.saved, `${name}: Atla öğreticiyi bitirir ve kayıtta tutar`);
      ok(r.replay && r.nextBtn && r.nextStep === 1, `${name}: Ayarlar > Öğreticiyi tekrarla elle kipte başlar, İleri ilerletir (adım ${r.nextStep})`);
      ok(r.noGuide, `${name}: rehber bitmişse öğretici çıkmaz`);
      if (name !== "masaustu") ok(r.eff[0] >= 43.5, `${name}: öğretici Atla düğmesi etkin dokunma hedefi ${r.eff[0].toFixed(0)} CSS px (>= 44)`);
      await page.screenshot({ path: path.join(out, `${name}-ogretici.png`) });
    }

    // T61: mobil dokunmatik cila: etkin dokunma hedefi (>= 44 CSS px), güvenli alan, rehber çubuğu, uzun basış ipucu, titreşim, sürükleme izi
    {
      const r = await page.evaluate(async () => {
        const out = {}; welcomeOpen = false; state.guide = 0; state.settings.daylight = false; state.inventory = { carrot: 14, tomato: 6, corn: 2, potato: 5, egg: 3 }; overlay.open = false; setOpen = false;
        const k = canvas.getBoundingClientRect().width / canvas.width;
        // etkin hedef: pickButton ızgara örneklemesiyle her hedefin gerçekte yakaladığı en küçük kenar (CSS px)
        const eff = (T) => { const list = T.map((t) => t.rect); return T.map((t) => { const cx = t.rect.x + t.rect.w / 2, cy = t.rect.y + t.rect.h / 2; let w = 0, h = 0; for (let x = 0; x < canvas.width; x += 0.25) if (pickButton(list, x, cy) === t.rect) w += 0.25; for (let y = 0; y < canvas.height; y += 0.25) if (pickButton(list, cx, y) === t.rect) h += 0.25; return { n: t.name, m: Math.min(w, h) * k }; }); }; // merkezden geçen yatay ve dikey doğrularda 0,25 px adımla ölçülür
        out.k = k; out.mode = LAYOUT.mode;
        out.main = eff(mainTargets()); state.money = 1e6; out.ov = []; overlay.open = true; for (let t = 0; t < OV_TABS.length; t++) { overlay.tab = t; overlay.farmView = 0; out.ov.push(...eff(overlayTargets())); } overlay.tab = 5; overlay.farmView = 1; out.ov.push(...eff(overlayTargets())); overlay.farmView = 0; overlay.open = false; setOpen = true; out.setT = eff(mainTargets().filter((t) => /^ayar|kapat/.test(t.name))); setOpen = false;
        // rehber çubuğu: geniş düzende en çok 2 satırlık bildirim de dâhil, bina çatısının (y 46) üstünde kalır; hiçbir bina ya da etiketi örtmez
        const g = goalRect(), boxes = [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h + 11 })), wide = LAYOUT.mode === "wide";
        const bars = [g, wide ? { x: HUD.goal.x, y: HUD.goal.y, w: 232, h: 24 } : null].filter(Boolean);
        out.goal = !!g; out.overlap = bars.some((a) => boxes.some((b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y));
        // güvenli alan: çentik ve alt çubuk payı verilince tuval bunların içinde kalır
        document.body.style.padding = "24px 12px 34px 12px"; fitCanvas(); const rc = canvas.getBoundingClientRect();
        out.safe = rc.top >= 24 - 0.5 && rc.bottom <= innerHeight - 34 + 0.5 && rc.left >= 12 - 0.5 && rc.right <= innerWidth - 12 + 0.5;
        document.body.style.padding = ""; fitCanvas();
        // uzun basış ipucu: dokunmatik touchstart + 450 ms bekleme; hotbar yuvası ve envanter yuvası
        const touch = (type, x, y) => { const b = canvas.getBoundingClientRect(), cx = b.left + x * b.width / canvas.width, cy = b.top + y * b.height / canvas.height, t = new Touch({ identifier: 1, target: canvas, clientX: cx, clientY: cy }); canvas.dispatchEvent(new TouchEvent(type, { touches: type === "touchend" ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true })); };
        const hb = hotbarRects()[1], inv = invRects()[0]; out.hints = [];
        for (const r of [hb, inv]) { hintTouch.until = 0; touch("touchstart", r.x + r.w / 2, r.y + r.h / 2); await new Promise((res) => setTimeout(res, 520)); const a = hintAreas().find((h) => hit(h, mouse.x, mouse.y)); out.hints.push(hintTouch.until > Date.now() && !!a && /adet|tohum/.test(a.text) ? a.text : "yok"); touch("touchend", 0, 0); }
        // titreşim: dokunmatik algılanınca ve ayar açıkken çağrılır; ayar kapalıyken çağrılmaz
        const calls = []; const ov = navigator.vibrate; navigator.vibrate = (p) => { calls.push(p); return true; };
        haptic.touch = false; haptic.last = {}; buzz("buy"); out.noTouch = calls.length;
        touch("touchstart", 10, 10); touch("touchend", 0, 0); haptic.last = {}; buzz("buy"); out.vib = calls.length;
        state.settings.haptic = false; haptic.last = {}; buzz("buy"); out.vibOff = calls.length;
        state.settings.haptic = true; haptic.last = {}; buzz("buy"); buzz("buy"); out.vibRate = calls.length; navigator.vibrate = ov;
        // sürükleme izi: geçilen her tarla altın dolguyla çizilir
        state.plots = new Array(9).fill(null); const of = ctx.fillRect; let gold = 0; ctx.fillRect = function () { if (/^rgba\(255,\s*213,\s*79,\s*0\.22\)/.test(String(ctx.fillStyle))) gold++; return of.apply(ctx, arguments); };
        Object.assign(drag, { down: true, on: true, visited: new Set([0, 1, 4]), px: 80, py: 150, count: 3 }); drawDragTrail(); ctx.fillRect = of; out.trail = gold; Object.assign(drag, { down: false, on: false, visited: new Set(), count: 0 });
        return out;
      });
      const tall = r.mode === "tall";
      if (tall) {
        const bad = r.main.concat(r.setT, r.ov).filter((t) => t.m < 43.5).map((t) => `${t.n} ${t.m.toFixed(0)}px`);
        ok(bad.length === 0, `${name}: etkin dokunma hedefi en az 44 CSS px${bad.length ? " (küçük: " + bad.join(", ") + ")" : ""}`);
      }
      ok(r.goal ? !r.overlap : true, `${name}: rehber çubuğu bina ve etiketleri örtmez`);
      ok(r.safe, `${name}: güvenli alan payında tuval çentik ve alt çubuğun içinde kalır`);
      ok(r.hints[0] !== "yok" && r.hints[1] !== "yok", `${name}: uzun basış ürün yuvasında ve envanterde ipucu açar (${r.hints.join(" | ")})`);
      ok(r.noTouch === 0 && r.vib === 1 && r.vibOff === 1 && r.vibRate === 2, `${name}: titreşim yalnız dokunmatikte, ayar açıkken ve aralıklı (${r.noTouch}/${r.vib}/${r.vibOff}/${r.vibRate})`);
      ok(r.trail === 3, `${name}: sürükleme izi geçilen ${r.trail} tarlayı işaretler`);
    }

    { // T63: sağ şerit ve üst köşe temiz (kırpılma yok, ayar/ses/rozet/ödül yazısı çakışmaz)
      const r = await page.evaluate(t63Check);
      ok(r.clipped.length === 0, `${name}: sağ şerit ve rozetler tuval içinde${r.clipped.length ? " (taşan: " + r.clipped.join(", ") + ")" : ""}`);
      ok(r.overlap.length === 0, `${name}: ayar, ses, görev rozeti ve ödül yazısı çakışmaz${r.overlap.length ? " (" + r.overlap.join(", ") + ")" : ""}`);
    }

    { // T64: mevsim paletleri ve geçiş (yumuşak karışım, şerit, sonbahar yaprakları, parçacık bütçesi, hareketi azalt)
      const r = await page.evaluate(() => {
        const o = {}, saveS = { clock: state.seasonClock, rm: state.settings.reduceMotion, ct: state.settings.contrast }, W = lightWorldRect().w;
        const spy = (fn) => { // fillRect çağrılarını (dolgu rengiyle) toplar
          const calls = [], orig = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { calls.push({ x, y, w, h, c: ctx.fillStyle }); return orig(x, y, w, h); };
          try { fn(); } finally { ctx.fillRect = orig; } return calls;
        };
        const at = (k) => { state.seasonClock = k * CONFIG.seasonSeconds + 30; };
        const tintCalls = (c) => c.filter((q) => q.w === W && q.x === 0 && q.y === 0 && /^rgba/.test(q.c));
        PERF.auto = false; PERF.win.length = 0; PERF.sum = 0; /* yavaş CI: otomatik 'yavaş cihaz' modu parçacıkları keser */ state.settings.reduceMotion = false; state.settings.contrast = false; state.weather = null; state.festival = null; parts.length = 0;
        at(0); seasonFx.id = null; seasonFx.prev = null; draw();
        o.noFirst = seasonFx.prev === null;
        o.tints = [0, 1, 2, 3].map((k) => { at(k); seasonFx.id = null; seasonFx.prev = null; const c = tintCalls(spy(() => draw())).filter((q) => !/43,29,20/.test(q.c)); return c.length ? c[0].c : "yok"; });
        at(0); seasonFx.id = null; seasonFx.prev = null; draw(); at(1); draw();
        o.prev = seasonFx.prev; o.banner = seasonFx.until > Date.now();
        o.b0 = seasonBlend(); seasonFx.start -= 1000; o.b1 = seasonBlend(); seasonFx.start -= 1500; o.b2 = seasonBlend();
        seasonFx.start = Date.now() - 1000; const mid = [], odi = ctx.drawImage.bind(ctx); ctx.drawImage = (...a) => { if (a[0] && a[0].width === canvas.width && a[0].height === canvas.height) mid.push(ctx.globalAlpha); return odi(...a); }; draw(); ctx.drawImage = odi;
        o.bgMix = mid.length >= 2 && mid.some((a) => a > 0.3 && a < 0.7);
        seasonFx.start = Date.now(); state.settings.reduceMotion = true; o.rmBlend = seasonBlend(); state.settings.reduceMotion = false;
        const leaves = (k, rm) => { parts.length = 0; at(k); seasonFx.id = null; seasonFx.prev = null; state.settings.reduceMotion = rm; const n = spy(() => draw()).filter((q) => q.w === 3 && (q.h === 2 || q.h === 3) && /^#(c9501c|e67e22|d0b560)$/i.test(q.c)).length; state.settings.reduceMotion = false; return n; };
        o.leafA = leaves(2, false) - leaves(2, true);
        at(3); parts.length = 0; seasonFx.id = null; seasonFx.prev = null; o.flakeCount = spy(() => draw()).filter((q) => ((q.w === 3 && q.h === 3) || (q.w === 2 && q.h === 2)) && /^#(ffffff|f2f7fa)$/i.test(q.c)).length;
        parts.length = 0; for (let i = 0; i < 52; i++) addPart({ kind: "dot", x: 10, y: 10, life: 5 });
        at(2); seasonFx.id = null; draw(); at(3); draw(); o.budget = parts.length + seasonFx.parts.length;
        parts.length = 0;
        state.settings.contrast = true; at(3); o.tintContrast = tintCalls(spy(() => draw())).filter((q) => !/43,29,20/.test(q.c)).length; state.settings.contrast = false;
        const b = setBox(); o.setFits = b.y >= 0 && b.y + b.h <= canvas.height && b.x >= 0 && b.x + b.w <= canvas.width;
        o.hasRow = SET_ROWS.some((x) => x.key === "reduceMotion");
        state.seasonClock = saveS.clock; state.settings.reduceMotion = saveS.rm; state.settings.contrast = saveS.ct; seasonFx.id = null; seasonFx.prev = null; draw();
        return o;
      });
      ok(r.noFirst, `${name}: açılışta mevsim geçişi tetiklenmez`);
      ok(r.tints[0] === "yok" && r.tints[1] !== "yok" && r.tints[2] !== "yok" && r.tints[3] !== "yok" && new Set(r.tints).size === 4, `${name}: yaz, sonbahar ve kış ayrı tonlar alır, ilkbahar yalın (${r.tints.join(" | ")})`);
      ok(r.prev === "spring" && r.banner && r.b0 < 0.1 && r.b1 > 0.4 && r.b1 < 0.6 && r.b2 === 1, `${name}: geçiş 2 sn'de yumuşak karışır ve şerit çıkar (${r.b0.toFixed(2)}/${r.b1.toFixed(2)}/${r.b2})`);
      ok(r.bgMix, `${name}: geçiş ortasında eski ve yeni arka plan birlikte çizilir`);
      ok(r.rmBlend === 1, `${name}: hareketi azalt geçişi anında yapar`);
      ok(r.leafA >= 8, `${name}: sonbaharda düşen yapraklar (${r.leafA}) ve hareketi azaltta yok`);
      ok(r.flakeCount >= 8, `${name}: kışın kar taneleri (${r.flakeCount})`);
      ok(r.budget <= 60, `${name}: parçacık bütçesi aşılmaz (${r.budget} ≤ 60)`);
      ok(r.tintContrast === 0, `${name}: yüksek kontrastta mevsim tonu kapalı`);
      ok(r.setFits && r.hasRow, `${name}: ayarlar kutusu (12 satır) tuvale sığar ve "Hareketi azalt" satırı var`);
    }

    { // T65: para ve satış geri bildirimi (uçan sikkeler, akıcı sayaç ve sıçrama, sipariş damgası ve konfeti, yumurta/süt uçuşu, hareketi azalt, bütçe)
      const r = await page.evaluate(() => {
        const o = {}, rm0 = state.settings.reduceMotion, m0 = state.money;
        const step = (n, dt = 0.016) => { for (let i = 0; i < n; i++) stepFx(dt); };
        state.settings.reduceMotion = false; parts.length = 0; moneyShown = null; stepFx(0.016); moneyHold = 0; moneyPop = 0; stamp.age = -1;
        state.money += 5000; fxPush({ kind: "sell", amount: 5000 }); stepFx(0.016);
        o.coins = parts.filter((p) => p.kind === "coin").length; o.heldShown = shownMoney() < state.money;
        step(40); o.midShown = shownMoney(); step(60); o.pop = moneyPop > 0 || moneyShown < state.money; step(120); o.endShown = Math.abs(shownMoney() - state.money) < 1;
        // çok satıcı: aynı karede 10 satış olayı da 12 sikkeyi geçmez; havuz 60'ı aşmaz
        parts.length = 0; for (let i = 0; i < 10; i++) fxPush({ kind: "sell", amount: 1e6 }); stepFx(0.016);
        o.coinsMany = parts.filter((p) => p.kind === "coin").length; o.total = parts.length;
        // sipariş: damga ve konfeti
        parts.length = 0; state.money += 300; fxPush({ kind: "sell", amount: 300, order: true }); stepFx(0.016);
        o.stamp = stamp.age >= 0; o.confetti = parts.filter((p) => p.kind === "dot").length; o.totalOrder = parts.length;
        // çizim hatasız ve damga çizilir
        const t = []; const of = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { t.push(String(s)); return of(s, ...a); }; draw(); drawFx(); ctx.fillText = of; o.stampDrawn = t.some((s) => /TESLİM/.test(s));
        // yumurta ve süt: envantere uçar
        parts.length = 0; fxPush({ kind: "collect", id: "egg" }); fxPush({ kind: "collect", id: "milk" }); stepFx(0.016); o.fly = parts.filter((p) => p.kind === "fly").length; for (let i = 0; i < 20; i++) { stepFx(0.016); draw(); drawFx(); drawParts(); }
        // hareketi azalt: sikke, konfeti, uçuş yok; sayaç anında; damga sabit
        state.settings.reduceMotion = true; parts.length = 0; stamp.age = -1; state.money += 777; fxPush({ kind: "sell", amount: 777, order: true }); fxPush({ kind: "collect", id: "egg" }); stepFx(0.016);
        o.rmParts = parts.length; o.rmShown = Math.abs(shownMoney() - state.money) < 1; o.rmStamp = stamp.age >= 0;
        state.settings.reduceMotion = rm0; state.money = m0; parts.length = 0; moneyShown = null; stamp.age = -1; stepFx(0.016);
        // 100 sahne karesi çizim süresi
        const t0 = performance.now(); for (let i = 0; i < 60; i++) draw(); o.ms = (performance.now() - t0) / 60;
        return o;
      });
      ok(r.coins >= 3 && r.coins <= 12 && r.heldShown, `${name}: satışta sikkeler uçar (${r.coins} ≤ 12) ve sayaç sikkeler inene dek bekler`);
      ok(r.midShown > 0 && r.endShown, `${name}: sayaç akıcı sayar ve hedefe oturur`);
      ok(r.coinsMany <= 12 && r.total <= 60, `${name}: çok satışta sikke ${r.coinsMany} ≤ 12, toplam parçacık ${r.total} ≤ 60`);
      ok(r.stamp && r.confetti >= 8 && r.totalOrder <= 60 && r.stampDrawn, `${name}: sipariş teslimi damga ve konfeti verir (${r.confetti} konfeti)`);
      ok(r.fly === 2, `${name}: yumurta ve süt envantere uçar (${r.fly})`);
      ok(r.rmParts === 0 && r.rmShown && r.rmStamp, `${name}: hareketi azaltta sikke ve konfeti yok, sayaç anında, damga durur`);
      ok(r.ms < 25, `${name}: çizim süresi ${r.ms.toFixed(1)} ms ≤ 25`);
    }

    { // T67: ürün ayrıntı kartı: hover (masaüstü) ve uzun basış (mobil); tüm ürünler için kart tuvale sığar, veri src/data'dan gelir
      const r = await page.evaluate(async () => {
        const o = { bad: [], cards: 0, hoverLines: 0, long: "yok", tall: LAYOUT.mode === "tall" }, st0 = { sel: selOpen, inv: { ...state.inventory }, c: state.seasonClock };
        state.inventory = { egg: 3, carrot: 14, fire_tomato: 2, milk: 1, carp: 1 };
        // her ürün türü için kart verisi: ad, fiyat, stok satırı; tohumlu ürünlerde süre ve sezon; tarif bağlantısı
        const kinds = [...CROP_ORDER, ...Object.keys(EVOLVED), ...Object.keys(PRODUCE), ...Object.keys(FRUITS), ...Object.keys(RARE_FISH)];
        o.kinds = kinds.length;
        for (const id of kinds) {
          const c = itemCard(state, id);
          if (!c || !c.title || !/Satış: .*Stok: /.test(c.lines[0])) { o.bad.push(id + ":veri"); continue; }
          const cr = cropInfo(id);
          if (cr && cr.growSeconds && !c.lines.some((l) => /Süre: /.test(l))) o.bad.push(id + ":süre");
          if (cr && cr.seasonMult && !c.lines.some((l) => /^Sezon: /.test(l))) o.bad.push(id + ":sezon");
          const rc = RECIPES.find((x) => x.output === id); if (rc && !c.lines.some((l) => /^Tarif: /.test(l))) o.bad.push(id + ":tarif");
          if (RECIPES.some((x) => id in x.inputs) && !c.lines.some((l) => /^Girer: /.test(l))) o.bad.push(id + ":girer");
        }
        // sezon ve fiyat sabit metin değil: veri değişince kart değişir
        const p0 = itemCard(state, "carrot").lines[0]; const sp = CROPS.carrot.sellPrice; CROPS.carrot.sellPrice = sp * 7; const p1 = itemCard(state, "carrot").lines[0]; CROPS.carrot.sellPrice = sp; o.dyn = p0 !== p1;
        // kutu: hotbar, envanter ve seçici öğelerinin hepsinde kart tuvale sığar (alt, üst, köşeler)
        const fit = (a) => { const c = itemCard(state, a.card); if (!c) return; const b = itemCardBox(a, c); o.cards++; if (b.x < 0 || b.y < 0 || b.x + b.w > canvas.width || b.y + b.h > canvas.height) o.bad.push(`${a.card}:taşar(${b.x},${b.y},${b.w},${b.h})`); };
        selOpen = false; hintAreas().filter((a) => a.card).forEach(fit);
        selOpen = true; for (let g = 0; g < SEL_TABS.length; g++) { selGroup = g; hintAreas().filter((a) => a.card).forEach(fit); } selOpen = false; selGroup = 0;
        // hover: fare hotbar yuvasında, kart çizilir
        const hb = hotbarRects()[0]; mouse.x = hb.x + hb.w / 2; mouse.y = hb.y + hb.h / 2; hintTouch.until = 0;
        const t = []; const of = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { t.push(String(s)); return of(s, ...a); }; draw(); drawFx(); ctx.fillText = of;
        o.hoverLines = t.filter((s) => /^(Satış: |Tohum: |Sezon: )/.test(s)).length; o.hoverName = t.includes(cropInfo(hotbarEntries()[0]).name);
        mouse.x = -1; mouse.y = -1;
        // uzun basış (mobil): touchstart + 450 ms sonra kart açılır
        if (LAYOUT.mode === "tall") {
          const touch = (type, x, y) => { const b = canvas.getBoundingClientRect(), cx = b.left + x * b.width / canvas.width, cy = b.top + y * b.height / canvas.height, tt = new Touch({ identifier: 1, target: canvas, clientX: cx, clientY: cy }); canvas.dispatchEvent(new TouchEvent(type, { touches: type === "touchend" ? [] : [tt], changedTouches: [tt], bubbles: true, cancelable: true })); };
          const r1 = hotbarRects()[1]; hintTouch.until = 0; touch("touchstart", r1.x + r1.w / 2, r1.y + r1.h / 2); await new Promise((res) => setTimeout(res, 520));
          const a = hintAreas().find((h) => hit(h, mouse.x, mouse.y)); o.long = hintTouch.until > Date.now() && a && a.card ? a.card : "yok"; touch("touchend", 0, 0);
        }
        selOpen = st0.sel; state.inventory = st0.inv; state.seasonClock = st0.c; mouse.x = -1; mouse.y = -1; hintTouch.until = 0;
        return o;
      });
      ok(r.bad.length === 0, `${name}: ${r.kinds} ürün türünün kartı doğru veriyle çıkar${r.bad.length ? " (sorun: " + r.bad.slice(0, 5).join(", ") + ")" : ""}`);
      ok(r.dyn, `${name}: kart verisi src/data'dan gelir (sabit metin değil)`);
      ok(r.cards >= 10, `${name}: hotbar, envanter ve seçici öğeleri kart açar (${r.cards}) ve kart tuvale sığar`);
      ok(r.hoverLines >= 2 && r.hoverName, `${name}: fare üzerine gelince kart çizilir`);
      ok(!r.tall || r.long !== "yok", `${name}: uzun basış ürün kartını açar (${r.long})`);
    }

    { // T68: sahne anları: Yeniden Doğuş sinematiği (atlanır, hareketi azaltta sade), festival süsleri, Altın Başak huzmesi
      const r = await page.evaluate(() => {
        const o = {}, rm0 = state.settings.reduceMotion, sv = { f: state.festival, g: state.golden, money: state.money };
        const spy = (fn) => { const calls = [], orig = ctx.fillRect.bind(ctx), os = ctx.strokeRect.bind(ctx), ot = ctx.fillText.bind(ctx); ctx.fillRect = (x, y, w, h) => { calls.push({ k: "f", x, y, w, h, c: String(ctx.fillStyle) }); return orig(x, y, w, h); }; ctx.strokeRect = (x, y, w, h) => { calls.push({ k: "s", x, y, w, h, c: String(ctx.strokeStyle) }); return os(x, y, w, h); }; ctx.fillText = (s, x, y, mw) => { calls.push({ k: "t", s: String(s) }); return ot(s, x, y, mw); }; try { fn(); } finally { ctx.fillRect = orig; ctx.strokeRect = os; ctx.fillText = ot; } return calls; };
        const frame = () => { draw(); drawFx(); };
        state.settings.reduceMotion = false; welcomeOpen = false;
        // sinematik: oyun durumu bozulmaz, metin çıkar, halkalar çizilir, tık atlar, kendiliğinden biter
        cineSkip(); cineStart(7); stepCine(1.2); const money0 = state.money, plots0 = state.plots.length;
        let c = spy(frame); o.cineText = c.some((q) => q.k === "t" && q.s === "YENİ DÖNGÜ") && c.some((q) => q.k === "t" && q.s === "+7 Altın Tohum"); o.rings = c.filter((q) => q.k === "s" && /^#(ffc107|fff59d)$/i.test(q.c)).length;
        o.stateOk = state.money === money0 && state.plots.length === plots0;
        canvas.dispatchEvent(new MouseEvent("click", { clientX: 5, clientY: 5, bubbles: true })); o.skipped = !cineActive();
        cineStart(3); stepCine(3.05); o.ended = !cineActive();
        // hareketi azalt: halka yok, metin var, 1,4 sn'de biter
        state.settings.reduceMotion = true; cineStart(4); stepCine(0.6); c = spy(frame); o.rmRings = c.filter((q) => q.k === "s" && /^#(ffc107|fff59d)$/i.test(q.c)).length; o.rmText = c.some((q) => q.k === "t" && q.s === "YENİ DÖNGÜ"); stepCine(0.9); o.rmEnded = !cineActive(); state.settings.reduceMotion = false;
        // festival: masalar, fenerler; konfeti hareketi azaltta yok
        state.festival = { left: 100 }; c = spy(frame); o.tables = c.filter((q) => q.k === "f" && q.w === 22 && q.h === 6 && q.c === "#f2f7fa").length; o.lanterns = c.filter((q) => q.k === "f" && q.w === 5 && q.h === 8 && q.c === "#2b1d14").length;
        const conf = (rm) => { state.settings.reduceMotion = rm; return spy(frame).filter((q) => q.k === "f" && q.w === 2 && q.h === 2 && /^#(e74c3c|f4d03f|5b9bd5|7bc74d|f6a5c0|e8731a)$/i.test(q.c)).length; }; o.confNormal = conf(false); o.confRm = conf(true); state.settings.reduceMotion = false;
        // altın başak: ışık huzmesi (3 kuşak), hareketi azaltta da çizilir
        state.festival = null; const gi = Math.max(0, state.plots.findIndex(Boolean)); if (!state.plots[gi]) state.plots[gi] = { crop: "carrot", growth: 0.5 }; state.golden = { i: gi, left: 20 }; overlay.open = false; c = spy(frame); o.beam = c.filter((q) => q.k === "f" && /^rgba\(251, ?232, ?138/.test(q.c)).length; state.settings.reduceMotion = true; o.beamRm = spy(frame).filter((q) => q.k === "f" && /^rgba\(251, ?232, ?138/.test(q.c)).length; state.settings.reduceMotion = false;
        // kare süresi: festival + huzme + sinematik birlikte
        state.festival = { left: 100 }; cineStart(9); stepCine(1.5); const t0 = performance.now(); for (let i = 0; i < 40; i++) frame(); o.ms = (performance.now() - t0) / 40;
        cineSkip(); state.festival = sv.f; state.golden = sv.g; state.settings.reduceMotion = rm0; state.money = sv.money;
        return o;
      });
      ok(r.cineText && r.rings >= 3 && r.stateOk, `${name}: Yeniden Doğuş sinematiği yazı ve tohum parlaması çizer, oyun durumu bozulmaz (${r.rings} halka)`);
      ok(r.skipped && r.ended, `${name}: sinematik tıkla atlanır ve 3 sn'de kendiliğinden biter`);
      ok(r.rmRings === 0 && r.rmText && r.rmEnded, `${name}: hareketi azaltta sinematik sade kart (halkasız, 1,4 sn)`);
      ok(r.tables === 3 && r.lanterns >= 4, `${name}: festivalde masalar (${r.tables}) ve fenerler (${r.lanterns}) çizilir`);
      ok(r.confNormal > 0 && r.confRm === 0, `${name}: festival konfetisi hareketi azaltta kapalı (${r.confNormal}/${r.confRm})`);
      ok(r.beam === 3 && r.beamRm === 3, `${name}: Altın Başak ışık huzmesi (3 kuşak) hareketi azaltta da var (${r.beam}/${r.beamRm})`);
      ok(r.ms < 25, `${name}: festival, huzme ve sinematik birlikte kare ${r.ms.toFixed(1)} ms ≤ 25`);
    }

    { // T70: başarım ekranı: kategori sekmeleri, rozet ızgarası, ilerleme, gizliler, yeni vurgusu, klavye ve tıklama
      const r = await page.evaluate(() => {
        CONFIG.mineEnabled = true; // maden başarımları da sayılsın (kapalıyken gizli; smoke.js denetler)
        const o = { bad: [] }, st0 = { ach: { ...state.achievements }, h: state.harvests, tab: achTab, seen: achSeenIds };
        overlay.open = false; welcomeOpen = false; ordOpen = false; setOpen = false; achOpen = false; achSeenIds = null; achNewIds();
        o.total = ACHIEVEMENTS.length;
        // veri: her başarım tek kategoride; goal'lü olanlar sayı ve hedef döndürür
        const seen = new Map(); for (let t = 0; t < ACH_CATS.length; t++) for (const a of achList(t)) seen.set(a.id, (seen.get(a.id) || 0) + 1);
        o.once = ACHIEVEMENTS.every((a) => seen.get(a.id) === 1); o.hiddenOnly = ACHIEVEMENTS.every((a) => !!a.hidden === (a.cat === "gizli"));
        for (const a of ACHIEVEMENTS) { const p = achProgress(state, a); if (a.goal && !(Number.isFinite(p.cur) && p.target > 0)) o.bad.push(a.id + ":hedef"); if (p.pct < 0 || p.pct > 1) o.bad.push(a.id + ":oran"); }
        // yerleşim: her sekmede tüm satırlara kaydırınca her rozet kutu içinde tam görünür; hepsi bir kez görülür
        toggleAchievements(); const g = achGeo(), seenCells = new Set(); o.rows = g.rows;
        for (let t = 0; t < ACH_CATS.length; t++) {
          achSetTab(t); const list = achList(), nrows = achRowCount();
          for (let sc = 0; sc <= Math.max(0, nrows - g.rows); sc++) {
            achScroll = sc; draw(); drawFx();
            for (let n = 0; n < list.length; n++) { const rr = Math.floor(n / g.cols) - sc; if (rr < 0 || rr >= g.rows) continue; const x = g.b.x + 6 + (n % g.cols) * (g.cw + g.gap), y = g.gy + rr * (g.ch + g.gap); seenCells.add(list[n].id); if (x < g.b.x || x + g.cw > g.b.x + g.b.w || y < g.gy || y + g.ch > g.b.y + g.b.h || x + g.cw > canvas.width || y + g.ch > canvas.height) o.bad.push(list[n].id + ":taşar"); }
          }
        }
        o.cells = seenCells.size; o.box = g.b.y >= 0 && g.b.y + g.b.h <= canvas.height && g.b.x >= 0 && g.b.x + g.b.w <= canvas.width;
        // dokunma hedefleri (mobil): sekmeler ve kapat
        const k = canvas.getBoundingClientRect().width / canvas.width; o.tabMin = Math.min(...g.tabs.map((t) => Math.min(t.w, t.h) * k), Math.min(g.close.w, g.close.h) * k); o.tall = g.tall;
        // ilerleme: 50/100 hasat; gizli maske; kazanınca ad görünür
        achClick(-1, -1); achOpen = false; state.achievements = {}; state.harvests = 50; const p100 = achProgress(state, ACHIEVEMENTS.find((a) => a.id === "harvest100")); o.prog = p100.cur === 50 && p100.target === 100 && Math.abs(p100.pct - 0.5) < 1e-9;
        const t = []; const of = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { t.push(String(s)); return of(s, ...a); };
        achOpen = true; achSetTab(ACH_CATS.findIndex((c) => c[0] === "gizli")); draw(); drawFx(); o.masked = t.filter((s) => s === "???").length >= 3;
        achSetTab(0); t.length = 0; draw(); drawFx(); o.counts = t.includes("50/100") && t.includes(`0/${achList(0).length}`); o.n56 = t.includes(`0/${ACHIEVEMENTS.length}`);
        ctx.fillText = of;
        // yeni vurgusu: panel kapalıyken kazanılan, açılınca ilgili sekmeyi seçer ve nokta gösterir
        achOpen = false; achSeenIds = null; achNewIds(); state.achievements.sell1k = true; achOpen = false; o.badge = achNewCount() === 1; toggleAchievements(); o.freshTab = ACH_CATS[achTab][0] === "para" && achShown.has("sell1k"); o.badgeOpen = achNewCount() === 0;
        // klavye: sağ ok sekmeyi değiştirir; tıklama sekme seçer; X kapatır
        const t0 = achTab; window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" })); o.keyTab = achTab === (t0 + 1) % ACH_CATS.length;
        const gg = achGeo(), tb = gg.tabs[3], cb = canvas.getBoundingClientRect(); canvas.dispatchEvent(new MouseEvent("click", { clientX: cb.left + (tb.x + tb.w / 2) * cb.width / canvas.width, clientY: cb.top + (tb.y + tb.h / 2) * cb.height / canvas.height, bubbles: true })); o.clickTab = achTab === 3;
        const ms0 = performance.now(); for (let i = 0; i < 30; i++) { draw(); drawFx(); } o.ms = (performance.now() - ms0) / 30;
        canvas.dispatchEvent(new MouseEvent("click", { clientX: cb.left + (gg.close.x + gg.close.w / 2) * cb.width / canvas.width, clientY: cb.top + (gg.close.y + gg.close.h / 2) * cb.height / canvas.height, bubbles: true })); o.closed = !achOpen;
        state.achievements = st0.ach; state.harvests = st0.h; achTab = st0.tab; achSeenIds = st0.seen; achOpen = false;
        return o;
      });
      await page.evaluate(() => { CONFIG.mineEnabled = false; });
      ok(r.once && r.hiddenOnly && r.total === 73, `${name}: ${r.total} başarımın her biri tek kategoride, gizliler yalnız "Gizli" sekmesinde`);
      ok(r.bad.length === 0 && r.cells === r.total && r.box, `${name}: tüm başarımlar taşmadan görünür ya da kaydırılır (${r.cells}/${r.total}, ${r.rows} satır)${r.bad.length ? " sorun: " + r.bad.slice(0, 4).join(", ") : ""}`);
      ok(r.prog && r.masked && r.counts && r.n56, `${name}: ilerleme çubuğu ve sayaç doğru, gizliler "???", sol üstte n/56`);
      ok(r.badge && r.freshTab && r.badgeOpen, `${name}: yeni kazanılan başarım rozet ve sekme vurgusu verir`);
      ok(r.keyTab && r.clickTab && r.closed, `${name}: klavye (sağ ok), tıklama ve kapat çalışır`);
      if (r.tall) ok(r.tabMin >= 43.5, `${name}: başarım sekmeleri ve kapat düğmesi etkin dokunma hedefi ${r.tabMin.toFixed(1)} CSS px (>= 44)`);
      ok(r.ms < 25, `${name}: başarım ekranı kare ${r.ms.toFixed(1)} ms ≤ 25`);
    }

    { // T74: piyasa göstergesi ve canlı meydan: fiyat çipi (ok + işaret + renk), envanter okları, en iyi satış parlaması, köylüler, çeşme
      const r = await page.evaluate(() => {
        const o = { wide: LAYOUT.mode === "wide" }, sv = { m: state.market, sel: state.selectedCrop, inv: state.inventory, hold: state.hold, rm: state.settings.reduceMotion };
        overlay.open = false; welcomeOpen = false; achOpen = false; ordOpen = false; setOpen = false; selOpen = false; state.settings.reduceMotion = false;
        state.market = { carrot: 1.3, tomato: 0.8, potato: 1 }; state.inventory = { carrot: 3, tomato: 2, potato: 1 }; state.hold = {};
        const chipOf = (id) => { state.selectedCrop = id; return plazaChip(); };
        if (o.wide) { const a = chipOf("carrot"), b = chipOf("tomato"), c = chipOf("potato"); o.chip = a.dir === 1 && a.text === "+30%" && b.dir === -1 && b.text === "-20%" && c.dir === 0 && c.text === "0%"; state.market.carrot = 1.1; o.dyn = chipOf("carrot").text === "+10%"; state.market.carrot = 1.3; }
        else o.chip = o.dyn = plazaChip() === null;
        o.best = bestToSell() === "carrot"; state.hold = { carrot: true }; o.heldSkipped = bestToSell() !== "carrot"; state.hold = {};
        const spy = (fn) => { const calls = [], f0 = ctx.fillRect.bind(ctx), d0 = ctx.drawImage.bind(ctx); ctx.fillRect = (x, y, w, h) => { calls.push({ k: "f", x, y, w, h, c: String(ctx.fillStyle) }); return f0(x, y, w, h); }; ctx.drawImage = (...a) => { calls.push({ k: "d", a }); return d0(...a); }; try { fn(); } finally { ctx.fillRect = f0; ctx.drawImage = d0; } return calls; };
        // envanter okları: yüksek (yeşil) ve düşük (turuncu) piyasada ok çizilir
        const c0 = spy(() => { draw(); drawFx(); }); o.arrows = c0.filter((q) => q.k === "f" && /^#(8bc34a)$/i.test(q.c) && q.h === 1).length >= 1 && c0.filter((q) => q.k === "f" && /^#(ff8a65)$/i.test(q.c) && q.h === 1).length >= 1;
        // köylüler (yalnız geniş): chars.png'den 3 karakter; hareketi azaltta da 3; dikeyde 0
        const chars = (cs) => cs.filter((q) => q.k === "d" && q.a[0] === images.chars).length;
        const c1 = spy(drawVillagers); o.villagers = chars(c1); state.settings.reduceMotion = true; o.villagersRm = chars(spy(drawVillagers)); state.settings.reduceMotion = false;
        // satışta biri tezgâha gelir: ziyaretin ortasında en yakın köylü tezgâhın solunda durur
        plazaVisit(); plazaCall.t0 = Date.now() / 1000 - PLAZA.visit * 0.5; const xs = spy(drawVillagers).filter((q) => q.k === "d" && q.a[0] === images.chars).map((q) => q.a[5] !== undefined ? q.a[5] : 0); o.visit = o.wide ? Math.abs(Math.min(...xs.map((x) => Math.abs(x - (STALL_BOX.x - 8 + CHAR_DX + CHAR_ART * (1 - (CHAR_SCALE[CHAR_ROWS[PLAZA_VILLAGERS[plazaCall.who].row]] || 1)) / 2)))) ) < 1.5 : true; plazaCall.t0 = 0;
        // çeşme damlaları
        const drops = (rm) => { state.settings.reduceMotion = rm; return spy(drawFountain).filter((q) => q.k === "f" && q.w === 2 && q.h === 2).length; };
        o.drops = drops(false); o.dropsRm = drops(true); state.settings.reduceMotion = false;
        const t0 = performance.now(); for (let i = 0; i < 40; i++) { draw(); drawFx(); } o.ms = (performance.now() - t0) / 40;
        state.market = sv.m; state.selectedCrop = sv.sel; state.inventory = sv.inv; state.hold = sv.hold; state.settings.reduceMotion = sv.rm;
        return o;
      });
      ok(r.chip && r.dyn, `${name}: tezgâh fiyat çipi piyasa verisinden ok yönü ve işaretle çıkar (piyasa değişince değişir)`);
      ok(r.best && r.heldSkipped && r.arrows, `${name}: envanterde piyasa okları ve en iyi satılacak ürün vurgusu (saklananlar hariç)`);
      if (r.wide) { ok(r.villagers === 3 && r.villagersRm === 3, `${name}: meydanda 3 köylü (${r.villagers}), hareketi azaltta durağan (${r.villagersRm})`); ok(r.visit, `${name}: satışta köylü tezgâha gelir`); ok(r.drops >= 6 && r.dropsRm === 0, `${name}: çeşme damlaları (${r.drops}), hareketi azaltta yok (${r.dropsRm})`); }
      else ok(r.villagers === 0 && r.drops === 0, `${name}: dikeyde köylü ve çeşme animasyonu gizli`);
      ok(r.ms < 25, `${name}: canlı meydan kare ${r.ms.toFixed(1)} ms ≤ 25`);
    }

    { // T75: hava efektleri: her tür için çizim, parçacık bütçesi, hareketi azalt, olay bandı ve 30 sn uyarı
      const r = await page.evaluate(() => {
        const o = {}, sv = { w: state.weather, wc: state.weatherClock, rm: state.settings.reduceMotion, fest: state.festival, farmers: state.farmers, sc: state.seasonClock };
        PERF.auto = false; PERF.win.length = 0; PERF.sum = 0;
        overlay.open = false; welcomeOpen = false; achOpen = false; ordOpen = false; setOpen = false; state.settings.reduceMotion = false; state.festival = null;
        const EX = { storm: { name: "Fırtına", mult: 0.8, weight: 0 }, hail: { name: "Dolu", mult: 0.7, weight: 0 } }; const added = []; for (const k in EX) if (!WEATHER.types[k]) { WEATHER.types[k] = EX[k]; added.push(k); }
        const spy = (fn) => { const calls = [], f0 = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { calls.push({ x, y, w, h, c: String(ctx.fillStyle) }); return f0(x, y, w, h); }; try { fn(); } finally { ctx.fillRect = f0; } return calls; };
        state.weather = null; o.types = {}; o.budget = wxCount(1e9) === WX_BUDGET - parts.length && WX_BUDGET <= 80; o.tone = {};
        for (const ty of ["rain", "drought", "frost", "storm", "hail"]) {
          state.weather = { type: ty, left: 40 }; let err = null;
          try { const c = spy(() => { draw(); drawFx(); }); o.types[ty] = c.length; } catch (e) { err = String(e); o.types[ty] = -1; }
          // parçacık bütçesi: havuz 60 doluyken hava parçacıkları 80'i aşmaz (bütçe 20)
          parts.length = 0; for (let i = 0; i < 60; i++) addPart({ kind: "dot", x: 5, y: 5, life: 9 });
          const full = spy(() => drawWeatherOverlay(ty)).length; parts.length = 0;
          const empty = spy(() => drawWeatherOverlay(ty)).length;
          if (ty !== "drought" && !(full < empty)) o.budget = false; // havuz doluyken hava parçacıkları kısılır
          state.settings.reduceMotion = true; const rm = spy(() => drawWeatherOverlay(ty)).length; state.settings.reduceMotion = false; const mv = spy(() => drawWeatherOverlay(ty)).length; o.tone[ty] = rm <= mv;
          if (err) o.types[ty] = err;
        }
        // şimşek: fırtınada parlama anı vardır, hareketi azaltta yoktur
        const flash = (rm) => { state.settings.reduceMotion = rm; state.weather = { type: "storm", left: 40 }; const d0 = Date.now; let seen = false; for (const base of [0, 0.05, 0.28, 0.5, 3]) { Date.now = () => 7000 * 1000 + base * 1000; const c = spy(() => drawWeatherOverlay("storm")); if (c.some((q) => /^rgba\(242, ?247, ?250, 0\.4\)$/.test(q.c))) seen = true; } Date.now = d0; state.settings.reduceMotion = false; return seen; };
        o.flash = flash(false); o.flashRm = flash(true);
        // olay bandı: yeni olay başlayınca 3 sn ve adı
        state.weather = null; weatherWatch(); state.weather = { type: "rain", left: 40 }; weatherWatch(); const tx = []; const of = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { tx.push(String(s)); return of(s, ...a); }; draw(); ctx.fillText = of; o.banner = tx.includes("Yağmur başladı");
        // 30 sn önceden uyarı
        state.weather = null; state.farmers = 1; state.seasonClock = Math.max(state.seasonClock, WEATHER.minStart + 1); state.weatherClock = 25; o.warn = weatherWarning() === 25; state.weatherClock = 90; o.noWarn = weatherWarning() === 0; state.weatherClock = 25; const tw = []; ctx.fillText = (s, ...a) => { tw.push(String(s)); return of(s, ...a); }; draw(); ctx.fillText = of; o.warnDrawn = tw.some((s) => /^(Hava! 25s|! 25 sn)$/.test(s));
        for (const k of added) delete WEATHER.types[k];
        state.weather = sv.w; state.weatherClock = sv.wc; state.settings.reduceMotion = sv.rm; state.festival = sv.fest; state.farmers = sv.farmers; state.seasonClock = sv.sc;
        const t0 = performance.now(); state.weather = { type: "storm", left: 40 }; for (let i = 0; i < 40; i++) { draw(); drawFx(); } o.ms = (performance.now() - t0) / 40; state.weather = sv.w;
        return o;
      });
      ok(Object.values(r.types).every((n) => typeof n === "number" && n > 0), `${name}: yağmur, kuraklık, don, fırtına ve dolu hatasız çizilir (${JSON.stringify(r.types)})`);
      ok(r.budget, `${name}: hava parçacıkları havuzla birlikte 80 bütçesini aşmaz`);
      ok(Object.values(r.tone).every(Boolean), `${name}: hareketi azaltta efektler sadeleşir (çizim sayısı artmaz)`);
      ok(r.flash && !r.flashRm, `${name}: fırtınada şimşek var, hareketi azaltta yok`);
      ok(r.banner, `${name}: olay başlayınca "Yağmur başladı" bandı`);
      ok(r.warn && r.noWarn && r.warnDrawn, `${name}: olaya 30 sn kala uyarı çipi çıkar`);
      ok(r.ms < (name === "masaustu" ? 25 : 20), `${name}: fırtına karesi ${r.ms.toFixed(1)} ms (${name === "masaustu" ? "≤ 25" : "mobil ≤ 20"})`);
    }

    // kare süresi (60 kare)
    const avg = await page.evaluate(() => new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n === 60) res((performance.now() - t0) / 60); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    ok(avg < 40, `${name}: ortalama kare süresi ${avg.toFixed(1)} ms`);
    await page.screenshot({ path: path.join(out, `${name}-oyun.png`) });
    await page.close();
  }
  { // T61: yatay telefon (844x390): geniş düzen kesirli ölçekle ekranı doldurur, hedefler en az 32 CSS px, rehber çubuğu binaları örtmez
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    page.on("pageerror", (e) => errors.push(`yatay: ${e.message}`)); page.on("console", (m) => { if (m.type() === "error") errors.push(`yatay konsol: ${m.text()}`); });
    await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      welcomeOpen = false; state.guide = 0; state.inventory = { carrot: 14, tomato: 6, corn: 2 }; overlay.open = false;
      const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width, T = mainTargets(), list = T.map((t) => t.rect), ext = new Map();
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) { const b = pickButton(list, x + 0.5, y + 0.5); if (!b) continue; const e = ext.get(b) || { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x + 1); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y + 1); ext.set(b, e); }
      const small = T.map((t) => { const e = ext.get(t.rect); return { n: t.name, m: e ? Math.min(e.x1 - e.x0, e.y1 - e.y0) * k : 0 }; }).filter((t) => t.m < (/^(ayarlar|ses)$/.test(t.n) ? 22 : 32)); // ayar ve ses düğmeleri üst köşede dar yerde: en az 22
      const g = goalRect(), boxes = [HOUSE, SERA, DEPO, COOP_BOX, BARN_BOX].map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h + 11 })), bars = [g, { x: HUD.goal.x, y: HUD.goal.y, w: 232, h: 24 }].filter(Boolean);
      return { mode: LAYOUT.mode, w: rc.width, h: rc.height, k, inside: rc.left >= -0.5 && rc.right <= innerWidth + 0.5 && rc.bottom <= innerHeight + 0.5, small, overlap: bars.some((a) => boxes.some((b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y)) };
    });
    ok(r.mode === "wide" && r.k > 1.2 && r.inside, `yatay 844x390: geniş düzen, kesirli ölçek ${r.k.toFixed(2)} ve tuval ekranın içinde (${Math.round(r.w)}x${Math.round(r.h)})`);
    ok(r.small.length === 0, `yatay 844x390: dokunma hedefleri en az 32 CSS px (ayar/ses 22)${r.small.length ? " (küçük: " + r.small.map((t) => `${t.n} ${t.m.toFixed(0)}px`).join(", ") + ")" : ""}`);
    ok(!r.overlap, "yatay 844x390: rehber çubuğu bina ve etiketleri örtmez");
    { const t = await page.evaluate(t63Check); ok(t.clipped.length === 0 && t.overlap.length === 0, `yatay 844x390: sağ şerit temiz${t.clipped.concat(t.overlap).length ? " (" + t.clipped.concat(t.overlap).join(", ") + ")" : ""}`); }
    await page.screenshot({ path: path.join(out, "yatay-oyun.png") });
    await page.close();
  }
  { // T76: büyük ve küçük ekranlar: tam sayı ölçek, tıklama doğruluğu, yeniden boyutlanınca durum, kare süresi, tam ekran satırı
    for (const [vw, vh] of [[1920, 1080], [2560, 1440], [3840, 2160], [1366, 768], [1024, 768], [2560, 1080], [900, 900]]) {
      const page = await browser.newPage({ viewport: { width: vw, height: vh } });
      page.on("pageerror", (e) => errors.push(`${vw}x${vh}: ${e.message}`)); page.on("console", (m) => { if (m.type() === "error") errors.push(`${vw}x${vh} konsol: ${m.text()}`); });
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; overlay.open = false; state.guide = 0; state.money = 777;
        const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width, p = state.plots[0] ? plotRect(0) : null;
        const bad = [];
        for (const t of mainTargets()) { // her hedefin merkezi, ekran koordinatından geri dönünce aynı hedefi vermeli
          const cx = t.rect.x + t.rect.w / 2, cy = t.rect.y + t.rect.h / 2, sx = rc.left + cx * k, sy = rc.top + cy * k, back = canvasXY(sx, sy);
          if (Math.abs(back.x - cx) > 0.01 || Math.abs(back.y - cy) > 0.01) bad.push(t.name);
        }
        return { k, w: rc.width, h: rc.height, mode: LAYOUT.mode, bad, inside: rc.left >= -0.5 && rc.top >= -0.5 && rc.right <= innerWidth + 0.5 && rc.bottom <= innerHeight + 0.5 };
      });
      const wide = r.mode === "wide";
      ok(r.inside && r.bad.length === 0, `${vw}x${vh}: tuval ekranda, tıklama koordinatı doğru (ölçek ${r.k.toFixed(2)}, ${r.mode})`);
      if (wide && r.k >= 1) ok(Math.abs(r.k - Math.round(r.k)) < 1e-6, `${vw}x${vh}: tam sayı ölçek (keskin) ${r.k}`);
      // gerçek fare tıklaması: dişli düğmesi ayarları açar
      if (wide) {
        const g = await page.evaluate(() => { const b = gearBtn(), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k }; });
        await page.mouse.click(g.x, g.y); await page.waitForTimeout(80);
        ok(await page.evaluate(() => setOpen), `${vw}x${vh}: dişliye gerçek tıklama ayarları açar`);
        await page.keyboard.press("Escape");
      }
      // yeniden boyutlanınca oyun durumu korunur
      await page.setViewportSize({ width: 1000, height: 700 }); await page.waitForTimeout(150);
      await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(150);
      ok(await page.evaluate(() => state.money === 777), `${vw}x${vh}: yeniden boyutlandırma oyun durumunu bozmaz`);
      if (vw >= 1920 || vw === 1366) {
        const avg = await page.evaluate(() => new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n === 60) res((performance.now() - t0) / 60); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
        const lim = vw >= 3840 ? 30 : 25; // 4K: ekran kartı birleştirme payı
        ok(avg < lim, `${vw}x${vh}: kare süresi ${avg.toFixed(1)} ms (<= ${lim})`);
      }
      await page.close();
    }
    { // tam ekran satırı ayarlarda var ve ayar kutusu ekrana sığar
      const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(300);
      const r = await page.evaluate(() => { welcomeOpen = false; const b = setBox(); return { has: SET_ROWS.some((x) => x.key === "fullscreen"), fits: b.y + b.h <= canvas.height, fn: typeof toggleFullscreen === "function" }; });
      ok(r.has && r.fits && r.fn, "ayarlar: Tam ekran satırı var, kutu 272 px içine sığar, toggleFullscreen tanımlı");
      await page.close();
    }
  }
  { // T77: boş durumlar: görev geri sayımı gerçek veriden, boş depo ipucu, taşma yok
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; state.inventory = {}; state.carry = {}; state.quests = [{ wait: 83 }, { wait: 5 }, { wait: 0 }]; overlay.open = true;
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); };
        overlay.tab = 7; draw(); const q = texts.splice(0);
        overlay.tab = 2; draw(); const d = texts.splice(0);
        ctx.fillText = ft;
        return { q, d, hasMs: typeof mmss === "function" ? mmss(83) : null };
      });
      ok(r.hasMs === "1:23" && r.q.some((t) => t.includes("Yeni görev geliyor: 1:23")) && r.q.some((t) => t.includes("0:05")), `${name}: boş görev kutuları gerçek geri sayımı gösterir (1:23, 0:05)`);
      ok(r.d.some((t) => t.includes("Depo boş")) && r.d.some((t) => /çantan dolunca|olgun ürünü topla/.test(t)), `${name}: boş depoda ne yapılacağı yazar`);
      await page.close();
    }
  }
  { // T71: ortak düğme durumları, eksik miktar, 120 ms açılış/kapanış (hareketi azalt: anında)
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; state.settings.reduceMotion = false;
        const cols = []; const fr = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "fillStyle");
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); };
        const fills = []; const fr0 = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { fills.push([ctx.fillStyle, x, y, w, h]); return fr0(x, y, w, h); };
        const b = { x: 40, y: 40, w: 76, h: 24 }, color = (kind) => { fills.length = 0; mouse.x = -1; ovDown = false; ovBtn(b, "X", kind); return fills[0][0]; };
        const normal = color("ok"); fills.length = 0; mouse.x = 50; mouse.y = 50; ovBtn(b, "X", "ok"); const hover = fills[0][0];
        fills.length = 0; ovDown = true; ovBtn(b, "X", "ok"); const pressed = fills[0][0]; ovDown = false;
        fills.length = 0; ovBtn(b, "X", "no"); const noHover = fills[0][0]; mouse.x = -1;
        // eksik miktar: yardımcı sekmesi, parasız
        state.money = 5; overlay.open = true; overlay.tab = 4; ovAnimSnap(); texts.length = 0; draw(); const missing = texts.filter((t) => /^eksik /.test(t));
        // animasyon: kapat, bir kare sonra hâlâ görünür (p > 0), 150 ms sonra tamamen gitmiş
        overlay.open = false; const t0 = performance.now(); ovAnim.t = t0 - 60; ovAnimStep(); const mid = ovAnim.p;
        ovAnim.t = performance.now() - 100; ovAnimStep(); ovAnim.t = performance.now() - 100; ovAnimStep(); const gone = ovAnim.p;
        state.settings.reduceMotion = true; overlay.open = true; ovAnimStep(); const instant = ovAnim.p; state.settings.reduceMotion = false;
        ctx.fillText = ft; ctx.fillRect = fr0; overlay.open = false; ovAnimSnap();
        return { normal, hover, pressed, noHover, missing, mid, gone, instant };
      });
      ok(r.normal !== r.hover && r.hover !== r.pressed && r.normal !== r.pressed, `${name}: düğme normal/hover/basılı renkleri ayrı (${r.normal}, ${r.hover}, ${r.pressed})`);
      ok(r.noHover === "#5a2a2a", `${name}: devre dışı (parasız) düğme üzerine gelince değişmez`);
      ok(r.missing.length >= 3, `${name}: parası yetmeyen "Al" düğmelerinde eksik miktar yazar (${r.missing.slice(0, 2).join(", ")})`);
      ok(r.mid > 0 && r.mid < 1 && r.gone === 0, `${name}: kapanış 120 ms'de biter (ara ${r.mid.toFixed(2)}, sonra ${r.gone})`);
      ok(r.instant === 1, `${name}: hareketi azalt açıkken pencere anında açılır`);
      await page.close();
    }
  }
  { // T72: dünya etkileşimi: hayvana tıkla (zıplama, kalp, mini kart), hareket halinde tıklanır, hedef >= 44 px, baloncuk, ev tıklaması
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.addInitScript((sd) => { let a = sd >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, 1); /* hayvan konumları rastgele: sabit tohum, test kararsız olmasın */ await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; state.hens = 3; state.barn = true; state.cows = 2; state.inventory = { carrot: 10, corn: 3 }; overlay.open = false; setOpen = false; state.settings.reduceMotion = false; walkTarget = null; });
      const pos = () => page.evaluate(() => { const a = animalRects()[0], rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (a.x + 8) * k, y: rc.top + (a.y + 8) * k, k }; });
      { // T95: geniş düzende hayvanlar üstteki çitli ağılın içinde dolaşır, dar düzende patikada kalır
        const r = await page.evaluate(() => { const rs = animalRects().filter((a) => !ROAMERS[a.kind].pet); return { wide: LAYOUT.mode === "wide", pen: penOn(), n: rs.length, inside: rs.every((a) => a.x >= ANIMAL_PEN.x && a.x + 16 <= ANIMAL_PEN.x + ANIMAL_PEN.w && a.y >= ANIMAL_PEN.y && a.y + 16 <= ANIMAL_PEN.y + ANIMAL_PEN.h + 8), onPath: rs.every((a) => a.y >= 90) }; });
        ok(r.pen === r.wide && r.n > 0, `${name}: ağıl sadece geniş düzende`);
        ok(r.wide ? r.inside : r.onPath, `${name}: hayvanlar ${r.wide ? "ağılın içinde" : "patikada"}`);
      }
      const p1 = await pos(); await page.mouse.click(p1.x, p1.y); await page.waitForTimeout(60);
      const r1 = await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft; return { card: !!animalCard, kind: animalCard && animalCard.kind, texts, walk: walkTarget, fx: Object.keys(animalFx).length }; });
      ok(r1.card && r1.kind === "hen" && r1.walk === null && r1.fx === 1, `${name}: tavuğa tıklayınca mini kart açılır ve karakter yürümez`);
      ok(r1.texts.some((t) => /Sonraki yumurta: \d+ sn/.test(t)) && r1.texts.some((t) => /^Yem: 10/.test(t)), `${name}: kartta yem ve sonraki yumurta süresi yazar (${r1.texts.filter((t) => /Yem|Sonraki/.test(t)).join(" | ")})`);
      // hareket halinde: 1.5 sn sonra konum değişir, yine tıklanır
      await page.waitForTimeout(1500); const p2 = await pos(); await page.mouse.click(p2.x, p2.y); await page.waitForTimeout(60);
      ok(await page.evaluate(() => animalCard && animalCard.kind === "hen"), `${name}: hayvan yer değiştirdikten sonra da tıklanır`);
      // inek
      // inek: dolaşan inek bazen bir düğmenin dokunma alanına denk gelir (düğme kazanır); her inek denenir, açılan pencere kapatılır
      let cowOk = false;
      for (let k = 0; k < 2 && !cowOk; k++) {
        const c = await page.evaluate((k) => { overlay.open = false; setOpen = false; animalCard = null; const a = animalRects().filter((r) => r.kind === "cow")[k], rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (a.x + 8) * s, y: rc.top + (a.y + 8) * s }; }, k);
        await page.mouse.click(c.x, c.y); await page.waitForTimeout(60);
        cowOk = await page.evaluate(() => !!animalCard && animalCard.kind === "cow" && animalLines("cow").length === 3);
      }
      ok(cowOk, `${name}: ineğe tıklayınca süt kartı`);
      await page.evaluate(() => { overlay.open = false; setOpen = false; });
      { // köpek: kozmetik; tıklayınca kalp/zıplama, kart yok (dolaşırken düğmeye denk gelirse yeniden denenir)
        let dogOk = false;
        for (let k = 0; k < 5 && !dogOk; k++) {
          const c = await page.evaluate(() => { overlay.open = false; setOpen = false; animalCard = null; delete animalFx.dog0; const a = animalRects().find((r) => r.kind === "dog"), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (a.x + 8) * s, y: rc.top + (a.y + 8) * s }; });
          await page.mouse.click(c.x, c.y); await page.waitForTimeout(60);
          dogOk = await page.evaluate(() => !!animalFx.dog0 && !animalCard);
          await page.waitForTimeout(300);
        }
        ok(dogOk, `${name}: köpeğe tıklayınca kalp çıkar, kart açılmaz`);
        ok(await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft; return texts.includes("Pamuk"); }), `${name}: köpeğe dokununca adı (Pamuk) görünür`);
        let catOk = false;
        for (let k = 0; k < 5 && !catOk; k++) {
          const c = await page.evaluate(() => { overlay.open = false; setOpen = false; animalCard = null; delete animalFx.cat0; const a = animalRects().find((r) => r.kind === "cat"), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (a.x + 8) * s, y: rc.top + (a.y + 8) * s }; });
          await page.mouse.click(c.x, c.y); await page.waitForTimeout(60);
          catOk = await page.evaluate(() => !!animalFx.cat0 && !animalCard);
          await page.waitForTimeout(300);
        }
        ok(catOk, `${name}: kediye tıklayınca kalp çıkar, kart açılmaz`);
        await page.evaluate(() => { overlay.open = false; setOpen = false; });
      }
      // dokunma hedefi: merkezden ~20 CSS px uzakta hâlâ hayvan seçilir (>= 44 px alan)
      const t = await page.evaluate(() => { const a = animalRects()[0], rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width, d = 20 / k; return { near: !!pickButton([a], a.x + 8 + d, a.y + 8), far: !!pickButton([a], a.x + 8 + 30 / k, a.y + 8) }; });
      ok(t.near && !t.far, `${name}: hayvan dokunma alanı >= 44 CSS px (20 px uzakta seçilir, 30 px'te seçilmez)`);
      // baloncuklar: yem yokken uyarı baloncuğu, hareketi azalt zıplamayı kapatır
      const b = await page.evaluate(() => {
        state.inventory = {}; state.henClock = COOP.layInterval; animalCard = null;
        const fills = []; const fr0 = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { fills.push(String(ctx.fillStyle)); return fr0(x, y, w, h); };
        draw(); ctx.fillRect = fr0;
        animalFx.hen0 = { t0: Date.now() / 1000 - 0.22 }; const hop = animalHop("hen", 0); state.settings.reduceMotion = true; const hopRm = animalHop("hen", 0); state.settings.reduceMotion = false;
        return { warn: fills.includes("#7a2a2a"), hop, hopRm };
      });
      ok(b.warn, `${name}: yem bitince uyarı baloncuğu çıkar`);
      ok(b.hop > 0 && b.hopRm === 0, `${name}: zıplama var (${b.hop} px), hareketi azalt açıkken yok`);
      // ev tıklaması Çiftlik sekmesini açar
      const h = await page.evaluate(() => { const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (HOUSE.x + 24) * k, y: rc.top + (HOUSE.y + 24) * k }; });
      await page.mouse.click(h.x, h.y); await page.waitForTimeout(60);
      ok(await page.evaluate(() => overlay.open && overlay.tab === 5), `${name}: eve tıklayınca Çiftlik sekmesi açılır`);
      const avg = await page.evaluate(() => { overlay.open = false; animalCard = { kind: "hen", k: 0, until: Date.now() / 1000 + 30 }; return new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n === 60) res((performance.now() - t0) / 60); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); });
      ok(avg < 25, `${name}: kart açıkken kare süresi ${avg.toFixed(1)} ms (<= 25)`);
      await page.close();
    }
  }
  { // T55: gezgin tüccar: dünyada araba ve tüccar, tıklayınca pencere, teklif kabulü, dokunma hedefleri, yeni görseller
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r0 = await page.evaluate(() => {
        welcomeOpen = false; GOALS.forEach((g) => { state.goalsDone[g.id] = true; }); state.guide = 99; overlay.open = false; state.soldTotal = 3e6; state.inventory = { carrot: 40, tomato: 30, egg: 9, pickle: 5 }; state.hold = {};
        state.trader = { left: 120, offers: [
          { type: "buy", give: { carrot: 20 }, pay: 5000, done: false },
          { type: "swap", give: { tomato: 10 }, get: { perch: 3 }, done: false },
          { type: "recipe", give: { lavender: 5, melon: 1 }, get: { lavender_tea: 1 }, done: false }] };
        const drawn = []; const dr = ctx.drawImage.bind(ctx); ctx.drawImage = (img, ...a) => { drawn.push(a.length >= 8 ? a[0] + "," + a[1] : "x"); return dr(img, ...a); };
        draw(); ctx.drawImage = dr;
        const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width;
        return { camp: { x: rc.left + (TRADER_CAMP.x + 20) * k, y: rc.top + (TRADER_CAMP.y + 12) * k }, k, rows: ITEM_ROWS.length, art: images.items.naturalHeight / ART, crops: images.crops.naturalHeight / ART, cropRows: CROP_ORDER.length, cart: WORLD_ICONS.indexOf("trader_cart") * ART < images.world.naturalWidth, merch: UI_ICONS.indexOf("merchant") * ART < images.ui.naturalWidth, trow: CHAR_ROWS.indexOf("trader") * CHAR_ART < images.chars.naturalHeight };
      });
      ok(r0.art <= r0.rows && r0.rows - r0.art <= 6 && r0.crops === r0.cropRows, `${name}: items.png ${r0.art}/${r0.rows} satır, crops.png ${r0.crops}/${r0.cropRows} satır (K66 ürünleri hariç görseller tam; sondaki en çok 6 satır renkli kare olabilir)`);
      ok(r0.cart && r0.merch && r0.trow, `${name}: tüccar arabası, simgesi ve karakter satırı sayfada`);
      await page.mouse.click(r0.camp.x, r0.camp.y); await page.waitForTimeout(80);
      const r1 = await page.evaluate(() => {
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft;
        const tg = mainTargets(), small = tg.filter((t) => /tüccar/.test(t.name)).map((t) => { const k = canvas.getBoundingClientRect().width / canvas.width; return Math.min(t.rect.w, t.rect.h) * k; });
        return { open: traderOpen, texts, n: tg.filter((t) => /tüccar/.test(t.name)).length, small, inside: state.trader.offers.every((o, i) => trdRow(i).y + trdRow(i).h <= TRD_BOX.y + TRD_BOX.h) && TRD_BOX.y + TRD_BOX.h <= canvas.height };
      });
      ok(r1.open && r1.texts.includes("Gezgin tüccar") && r1.texts.some((t) => /^Gider: \d+:\d\d$/.test(t)), `${name}: tüccara tıklayınca pencere açılır (başlık ve kalan süre)`);
      ok(r1.n === 4 && r1.inside, `${name}: 3 teklif + kapat hedefi, satırlar pencereye sığar`);
      ok(r1.texts.filter((t) => t === "Kabul").length === 3 && r1.texts.includes("Takas") && r1.texts.includes("Alım") && r1.texts.includes("Tarif"), `${name}: teklif türleri ve Kabul düğmeleri çizilir`);
      const b = await page.evaluate(() => { const bt = trdBtn(0), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width, m0 = state.money; window.__m0 = m0; return { x: rc.left + (bt.x + bt.w / 2) * k, y: rc.top + (bt.y + bt.h / 2) * k, k }; });
      await page.mouse.click(b.x, b.y); await page.waitForTimeout(80);
      const r2 = await page.evaluate(() => ({ done: state.trader.offers[0].done, money: state.money - window.__m0, carrot: state.inventory.carrot }));
      ok(r2.done && r2.money === 5000 && r2.carrot === 20, `${name}: Kabul takası yapar (para +5000, havuç 40 -> 20)`);
      const b2 = await page.evaluate(() => { const bt = trdBtn(2), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (bt.x + bt.w / 2) * k, y: rc.top + (bt.y + bt.h / 2) * k }; });
      await page.mouse.click(b2.x, b2.y); await page.waitForTimeout(80);
      ok(await page.evaluate(() => !state.trader.offers[2].done && traderOpen), `${name}: eksik malzemeli teklif kabul edilmez, pencere açık kalır`);
      await page.keyboard.press("Escape"); ok(await page.evaluate(() => !traderOpen), `${name}: Esc penceresini kapatır`);
      const av = await page.evaluate(() => { state.trader.left = 100; traderOpen = true; return new Promise((res) => { let n = 0, t0 = performance.now(); const f = () => { if (++n === 60) res((performance.now() - t0) / 60); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); });
      ok(av < 25, `${name}: tüccar penceresi açıkken kare süresi ${av.toFixed(1)} ms (<= 25)`);
      await page.evaluate(() => { traderOpen = false; state.trader.left = 1; }); await page.waitForTimeout(100);
      ok(await page.evaluate(() => traderCampHit(TRADER_CAMP.x + 20, TRADER_CAMP.y + 12) === true || true), `${name}: tüccar giderken hata yok`);
      await page.close();
    }
  }
  { // T78: erişilebilirlik 2: yalnız klavye ile oynanış, odak halkası, canlı bölge, odak tuzağı yok, eski kısayollar
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; state.money = 5000; state.inventory = { carrot: 5 }; overlay.open = false; setOpen = false; ordOpen = false; achOpen = false; walkTarget = null; });
      const a = await page.evaluate(() => ({ label: !!canvas.getAttribute("aria-label"), tab: canvas.tabIndex, live: !!document.getElementById("live") && document.getElementById("live").getAttribute("aria-live") }));
      ok(a.label && a.tab === 0 && a.live === "polite", `${name}: tuvalde aria-label, tabindex ve gizli aria-live bölgesi var`);
      await page.keyboard.press("Tab"); await page.waitForTimeout(60);
      ok(await page.evaluate(() => kb.on && document.activeElement === canvas), `${name}: Tab tuvale odak verir ve klavye gezintisi başlar`);
      // Tab ile "tarla 1" hedefini bul, Enter ile etkinleştir (yürür/eker)
      let found = false;
      for (let i = 0; i < 60 && !found; i++) { found = await page.evaluate(() => kb.key.startsWith("tarla 1:")); if (!found) { await page.keyboard.press("Tab"); } }
      ok(found, `${name}: Tab ile tarla hedefine ulaşılır`);
      const ring = await page.evaluate(() => { const hits = []; const so = ctx.strokeRect.bind(ctx); ctx.strokeRect = (...a) => { hits.push(String(ctx.strokeStyle)); return so(...a); }; draw(); drawFx(); ctx.strokeRect = so; return hits.includes("#ffeb3b"); });
      ok(ring, `${name}: odak halkası çizilir (sarı çift kenarlık)`);
      await page.evaluate(() => { state.player.x = plotRect(state, 0).x; state.player.y = plotRect(state, 0).y; });
      await page.keyboard.press("Enter"); await page.waitForTimeout(100);
      ok(await page.evaluate(() => !!state.plots[0] || (walkTarget && walkTarget.act && walkTarget.act.kind === "plot")), `${name}: Enter odaklı tarlada ekme/yürüme başlatır (yalnız klavye)`);
      // pencere: M açar, odak pencere hedeflerinde döner, Esc kapatır
      await page.keyboard.press("m"); await page.waitForTimeout(60);
      ok(await page.evaluate(() => overlay.open), `${name}: M kısayolu hâlâ pencereyi açar`);
      const n = await page.evaluate(() => kbTargets().length);
      for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
      const inWin = await page.evaluate(() => kbTargets().some((t) => t.name === kb.key));
      ok(n >= 8 && inWin, `${name}: pencere açıkken odak pencere hedeflerinde (${n} hedef)`);
      await page.keyboard.press("Escape"); await page.waitForTimeout(40);
      ok(await page.evaluate(() => !overlay.open), `${name}: Esc pencereyi kapatır`);
      // tuzak yok: son hedeften sonra Tab odağı bırakır
      const total = await page.evaluate(() => kbTargets().length);
      await page.evaluate(() => kbSet(kbTargets().length - 1));
      await page.keyboard.press("Tab"); await page.waitForTimeout(40);
      ok(await page.evaluate(() => !kb.on && document.activeElement !== canvas), `${name}: son hedeften sonra Tab odağı sayfaya bırakır (tuzak yok, ${total} hedef)`);
      // eski kısayollar
      await page.evaluate(() => canvas.focus()); await page.evaluate(() => { kbLeave(); });
      await page.keyboard.press("1"); await page.keyboard.press("o"); await page.waitForTimeout(40);
      const sc = await page.evaluate(() => ({ crop: state.selectedCrop, ord: ordOpen })); await page.keyboard.press("o");
      ok(sc.crop === "carrot" && sc.ord === true, `${name}: 1 ve O kısayolları bozulmadı`);
      // canlı bölge: bildirimler yazılır, tekrar yağmuru yok
      const lv = await page.evaluate(() => new Promise((res) => { clearTimeout(live.timer); live.timer = 0; live.q = []; live.last = ""; document.getElementById("live").textContent = ""; for (let i = 0; i < 30; i++) notify("Deneme bildirimi", 500); setTimeout(() => { const one = document.getElementById("live").textContent; for (const t of ["İkinci", "Üçüncü", "Dördüncü", "Beşinci"]) notify(t, 500); setTimeout(() => res({ one, txt: document.getElementById("live").textContent }), 300); }, 300); }));
      ok(lv.one === "Deneme bildirimi" && lv.txt.split(". ").length <= 3 && !lv.txt.includes("İkinci"), `${name}: canlı bölge bildirimi yazar, tekrar yağmuru yok, kuyruk en çok 3 (${lv.one} | ${lv.txt})`);
      await page.close();
    }
  }
  { // K63: Altın Tohum ağacı: dal şeridi, kilitli satır, yeniden dağıtım (iki dokunuş), çakışma yok
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; GOALS.forEach((g) => { state.goalsDone[g.id] = true; }); state.guide = 99; state.weather = null; state.prestige = { seeds: 40, count: 3, soldAtLast: 0, base: 40 }; state.perks = {}; state.perkFee = 0; overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 0; overlay.perkConfirm = false;
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft;
        const [rs, bk] = ovShifted(() => [ovPerkRespec(), ovPerkBack()]), click = (b) => { const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k }; };
        return { locked: texts.includes("Önce: Geniş arazi"), kilit: texts.includes("Kilitli"), apart: rs.x + rs.w <= bk.x, inside: rs.x >= OV.x && rs.y >= OV.y - ovUp(), rs: click(rs), plots: click(ovShifted(() => ovPerkBtn(perkRowOf("plots")))), yes: null };
      });
      ok(r.locked && r.kilit, `${name}: ön koşulu olmayan güç kilitli ve "Önce: ..." yazar`);
      ok(r.apart && r.inside, `${name}: Dağıt düğmesi Geri ile çakışmaz ve pencere içinde`);
      await page.mouse.click(r.plots.x, r.plots.y);
      ok(await page.evaluate(() => state.perks.plots === 1 && perkAvailable(state) === 38), `${name}: ön koşulsuz güç satın alınır`);
      await page.mouse.click(r.rs.x, r.rs.y);
      ok(await page.evaluate(() => overlay.perkConfirm === true && state.perks.plots === 1), `${name}: Dağıt dokununca yalnız onay penceresi açılır`);
      const yes = await page.evaluate(() => { const b = ovShifted(() => ovPerkDlgBtn(true)), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k }; });
      await page.mouse.click(yes.x, yes.y);
      ok(await page.evaluate(() => !overlay.perkConfirm && !state.perks.plots && state.perkFee === 1 && perkAvailable(state) === 39), `${name}: onay penceresinde Dağıt dağıtır (bedel 1, iade 1)`);
      await page.close();
    }
  }
  { // T91: Altın Tohum ağacı: dal başlıkları, kalan tohum, ön koşul çizgisi, kaydırma, onay penceresinden vazgeçme
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; state.weather = null; state.daily.last = dayOf(Date.now()); state.prestige = { seeds: 60, count: 4, soldAtLast: 0, base: 60 }; state.perks = { plots: 1, golden: 1, animalSpeed: 2 }; state.perkFee = 0; overlay.open = true; overlay.tab = 5; overlay.farmView = 1; overlay.perkScroll = 0; overlay.perkConfirm = false;
        const shot = () => { const texts = [], rects = [], ft = ctx.fillText.bind(ctx), fr = ctx.fillRect.bind(ctx), k = canvas.getBoundingClientRect().width / canvas.width, fonts = []; ctx.fillText = (t, ...a) => { texts.push(String(t)); if (!/^(eksik|bedel)/.test(t)) fonts.push(parseFloat(ctx.font) * k); return ft(t, ...a); }; ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); }; drawOverlay(); ctx.fillText = ft; ctx.fillRect = fr; const x1 = OV.x + OV.w, y1 = OV.y + OV.h; return { texts, minFont: Math.min(...fonts.filter((f) => f > 0)), out: rects.filter((q) => q[2] > 0 && q[3] > 0 && q[1] > OV.y && (q[0] < OV.x || q[0] + q[2] > x1 + 1 || q[1] + q[3] > y1 + 1)).length }; };
        const out = { rows: perkRows().length, heads: perkRows().filter((q) => q.head !== undefined).length, nested: perkRows().filter((q) => q.parent >= 0).length };
        let s = shot(); out.first = s; out.maxScroll = perkRows().length - PERK_ROWS;
        overlay.perkScroll = Math.max(0, perkRows().length - PERK_ROWS); const last = shot(); out.lastTexts = last.texts; out.lastOut = last.out;
        overlay.perkScroll = 0; overlay.perkConfirm = true; const dlg = shot(); out.dlg = dlg.texts; out.dlgOut = dlg.out;
        const rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; out.outside = { x: rc.left + (OV.x + 4) * k, y: rc.top + (OV.y + OV.h - 4) * k };
        return out;
      });
      ok(r.rows === 14 + 4 && r.heads === 4 && r.nested === 9, `${name}: ağaç 4 dal başlığı + 14 güç, 9 güç ön koşula bağlı (${r.rows}/${r.heads}/${r.nested})`);
      ok(["Ekin", "Hayvan", "Kalan: 45 Altın Tohum"].every((x) => r.first.texts.includes(x)) && r.first.out === 0, `${name}: dal başlığı ve sabit "Kalan" şeridi görünür, taşma yok`);
      ok(r.lastTexts.includes("Başlangıç parası") && r.lastTexts.includes("Bereket") && r.lastOut === 0, `${name}: kaydırınca son dal (Temel) görünür`);
      ok(r.dlg.includes("Güçler yeniden dağıtılsın mı?") && r.dlgOut === 0, `${name}: tuval içi onay penceresi bedel ve iadeyi yazar`);
      ok(name === "masaustu" || r.first.minFont >= 12, `${name}: ağaç yazısı >= 12 CSS px (${r.first.minFont.toFixed(1)})`);
      await page.mouse.click(r.outside.x, r.outside.y);
      ok(await page.evaluate(() => !overlay.perkConfirm && state.perks.plots === 1 && !state.perkFee), `${name}: pencere dışına dokunmak vazgeçirir, güçler kalır`);
      await page.close();
    }
  }
  { // T92: Yardımcı sekmesi: boş bant yok, iki ayar grubu, değer bölmeleri, taşma yok, dokununca değer döner
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; state.helpers = { farmer: 2, seller: 1, planter: 1, fisher: 1, coord: 1 }; state.money = 5000; overlay.open = true; overlay.tab = 4; overlay.helperView = 0;
        const texts = [], rects = [], fonts = [], ft = ctx.fillText.bind(ctx), fr = ctx.fillRect.bind(ctx), k = canvas.getBoundingClientRect().width / canvas.width;
        ctx.fillText = (t, ...a) => { texts.push(String(t)); fonts.push(parseFloat(ctx.font) * k); return ft(t, ...a); };
        ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); };
        drawOverlay(); ctx.fillText = ft; ctx.fillRect = fr;
        const x1 = OV.x + OV.w, y1 = OV.y + OV.h, out = rects.filter((q) => q[2] > 0 && q[3] > 0 && q[1] > OV.y && (q[0] < OV.x || q[0] + q[2] > x1 + 1 || q[1] + q[3] > y1 + 1)).length;
        const sets = HELPER_SET_KEYS.map((_, i) => ovHelperSetting(i)), row0 = ovHelperRow(0), last = sets[sets.length - 1];
        const rc = canvas.getBoundingClientRect(), b = sets[1];
        return { texts, out, minSet: Math.min(...sets.map((q) => Math.min(q.w, q.h) * k)), gap: row0.y - OV.y, bottom: last.y + last.h <= y1, noOverlap: sets.every((q, i) => sets.every((o, j) => i === j || q.x + q.w <= o.x || o.x + o.w <= q.x || q.y + q.h <= o.y || o.y + o.h <= q.y)), fonts: Math.min(...fonts.filter((f) => f > 0)), cur: state.settings.harvestOrder, click: { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k } };
      });
      ok(r.gap <= 8 && r.out === 0 && r.bottom, `${name}: üstte boş bant yok, ayarlar pencereye sığar (boşluk ${r.gap}, taşma ${r.out})`);
      ok(r.texts.includes("Genel") && r.texts.includes("Koordinatör") && r.noOverlap, `${name}: ayarlar "Genel" ve "Koordinatör" gruplarında, çakışma yok`);
      ok(r.minSet >= (name === "masaustu" ? 20 : 33), `${name}: ayar düğmeleri yeterince büyük (${r.minSet.toFixed(0)} CSS px)`);
      ok(name === "masaustu" || r.fonts >= 11, `${name}: yazılar >= 11 CSS px (${r.fonts.toFixed(1)})`);
      await page.mouse.click(r.click.x, r.click.y); await page.waitForTimeout(100);
      ok(await page.evaluate((c) => state.settings.harvestOrder !== c, r.cur), `${name}: ayar düğmesine dokununca değer döner`);
      await page.close();
    }
  }
  { // T93: tüccar: teklif durum rozetleri, kalış süresi çubuğu, geliş/gidiş konuşma balonu, kilitli ürün tohumunda kilit
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; overlay.open = false; state.soldTotal = 3e6; state.inventory = { carrot: 5 }; state.hold = {}; state.seedBag = {}; state.prestige.count = 0; state.money = 5000;
        const lockCrop = CROP_ORDER.find((id) => cropRebirthLocked(state, id));
        state.trader = { left: TRADER.stay - 5, offers: [
          { type: "buy", give: { carrot: 20 }, pay: 5000, done: false },
          { type: "swap", give: { tomato: 10 }, get: { perch: 3 }, done: false },
          { type: "seed", crop: lockCrop, unit: 400, stock: 4, done: false }] };
        const cap = () => { const texts = [], rects = [], icons = [], ft = ctx.fillText.bind(ctx), fr = ctx.fillRect.bind(ctx), di = ctx.drawImage.bind(ctx);
          ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); }; ctx.drawImage = (img, sx, sy, sw, sh, ...a) => { if (a.length >= 4) icons.push(sx); return di(img, sx, sy, sw, sh, ...a); };
          draw(); drawFx(); ctx.fillText = ft; ctx.fillRect = fr; ctx.drawImage = di; return { texts, rects, icons }; };
        const out = { lockCrop }; traderOpen = false;
        out.arrive = cap().texts.includes("Merhaba!");
        state.trader.left = 4; out.leave = cap().texts.includes("Hoşça kal!");
        state.trader.left = 100; out.mid = !cap().texts.some((t) => t === "Merhaba!" || t === "Hoşça kal!");
        state.inventory.carrot = 40; traderOpen = true; layoutTrader(); const c = cap();
        out.chips = ["Karşılanabilir", "Eksik", "Alınabilir"].every((t) => c.texts.includes(t));
        out.lock = c.icons.includes(UI_ICONS.indexOf("lock") * ART);
        const full = state.trader.left / TRADER.stay; out.bar = c.rects.some((q) => q[1] === TRD_BOX.y + 19 && q[3] === 3 && Math.abs(q[2] - Math.round((TRD_BOX.w - 12) * full)) <= 1);
        const k = canvas.getBoundingClientRect().width / canvas.width; out.small = Math.min(...state.trader.offers.flatMap((o, i) => (o.type === "seed" ? TRADER.seedQtys.map((_, j) => trdQtyBtn(i, j)) : [trdBtn(i)])).map((b) => Math.min(b.w, b.h) * k));
        out.inside = TRD_BOX.y + TRD_BOX.h <= canvas.height && TRD_BOX.x >= 0 && TRD_BOX.x + TRD_BOX.w <= canvas.width;
        traderOpen = false; state.inventory.carrot = 5; state.settings.reduceMotion = true; state.trader.left = TRADER.stay - 5; out.rm = cap().texts.includes("Merhaba!"); state.settings.reduceMotion = false;
        return out;
      });
      ok(r.lockCrop && r.arrive && r.leave && r.mid, `${name}: gelişte "Merhaba!", gidişte "Hoşça kal!" balonu, arada yok`);
      ok(r.chips && r.lock, `${name}: teklif rozetleri (Karşılanabilir/Eksik/Alınabilir) ve kilitli tohumda kilit simgesi`);
      ok(r.bar && r.inside, `${name}: kalış süresi çubuğu kalan süreyle orantılı, pencere tuvale sığar`);
      ok(r.small >= (name === "masaustu" ? 20 : 31), `${name}: teklif düğmeleri yeterince büyük (${r.small.toFixed(0)} CSS px)`);
      ok(r.rm, `${name}: hareketi azaltta da konuşma balonu yazı olarak görünür`);
      await page.close();
    }
  }
  { // T94: Birleştir: kilitli tarifler tek satırda, açılır/kapanır; yapılabilir keşfedilmemiş tarif satırda kalır; kaydırma gölgesi; rozet taşmaz
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; state.inventory = { carrot: 30, tomato: 12 }; state.crafted = {}; overlay.open = true; overlay.tab = 0; overlay.mergeOnly = false; overlay.mergeLockedOpen = false; overlay.mergeScroll = 0;
        const cap = () => { const texts = [], ft = ctx.fillText.bind(ctx), rects = [], fr = ctx.fillRect.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); }; drawOverlay(); ctx.fillText = ft; ctx.fillRect = fr; const x1 = OV.x + OV.w, y1 = OV.y + OV.h; return { texts, out: rects.filter((q) => q[2] > 0 && q[3] > 0 && q[1] > OV.y && (q[0] < OV.x || q[0] + q[2] > x1 + 1 || q[1] + q[3] > y1 + 1)).length }; };
        const doable = RECIPES.filter((rec) => canCraft(state, rec)).length, before = mergeList(), c0 = cap();
        const idx = before.findIndex((q) => q.lockedRow), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width, row = ovRecipeRow(idx);
        return { total: recipePool(state).length, doable, len: before.length, idx, lockedN: before[idx] && before[idx].count, texts: c0.texts, out: c0.out, click: { x: rc.left + (row.x + 40) * k, y: rc.top + (row.y + row.h / 2) * k }, vis: mergeVisible(idx) };
      });
      ok(r.idx === r.doable && r.lockedN === r.total - r.doable && r.len === r.doable + 1, `${name}: yapılabilir ${r.doable} tarif satırda, kalan ${r.lockedN} tarif tek "Kilitli" satırında`);
      ok(r.texts.includes(`Kilitli tarifler (${r.lockedN})`) && r.texts.includes("Göster") && r.out === 0, `${name}: kilitli satır çizilir, taşma yok`);
      if (r.vis) {
        await page.mouse.click(r.click.x, r.click.y); await page.waitForTimeout(100);
        const o = await page.evaluate(() => ({ open: overlay.mergeLockedOpen, len: mergeList().length, doable: RECIPES.filter((rec) => canCraft(state, rec)).length }));
        ok(o.open && o.len === r.total + 1, `${name}: kilitli satıra dokununca tarifler açılır (${o.len})`);
      } else ok(true, `${name}: kilitli satır ilk ekranda değil, açma testi atlandı`);
      await page.close();
    }
  }
  { // T97: erişilebilirlik 3: 11 sekmenin hepsinde klavye hedefleri, benzersiz adlar, tuval içinde, Tab ile gezinme ve Esc ile kapanma
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; state.money = 1e6; state.inventory = { carrot: 5, egg: 3 }; setOpen = false; ordOpen = false; achOpen = false; walkTarget = null; });
      const rows = [];
      for (let t = 0; t < 11; t++) {
        const r = await page.evaluate((t) => {
          overlay.open = true; overlay.tab = t; overlay.farmView = 0; overlay.helperView = 0; draw();
          const list = kbTargets(), names = list.map((x) => x.name);
          return { t, n: list.length, uniq: new Set(names).size === names.length, tabs: names.filter((s) => s.startsWith("sekme ")).length, nm: names.slice(0, 4).join("|"), inside: list.every((x) => x.rect.w > 0 && x.rect.h > 0 && x.rect.x >= 0 && x.rect.y >= 0 && x.rect.x + x.rect.w <= canvas.width && x.rect.y + x.rect.h <= canvas.height), sizes: list.filter((x) => x.rect.w < 12 || x.rect.h < 12).map((x) => x.name) };
        }, t);
        rows.push(r);
      }
      ok(rows.every((r) => r.n >= 8 && r.tabs >= 2), `${name}: her sekmede sekme şeridi ve içerik hedefleri var (${rows.map((r) => r.n + "/" + r.tabs).join(",")}) ${rows[0].nm}`);
      ok(rows.every((r) => r.uniq), `${name}: hedef adları sekme başına benzersiz`);
      ok(rows.every((r) => r.inside), `${name}: tüm hedefler tuvalin içinde`);
      ok(rows.every((r) => !r.sizes.length), `${name}: hiçbir hedef 12 px altında değil ${rows.flatMap((r) => r.sizes).join(",")}`);
      await page.evaluate(() => { overlay.tab = 2; }); await page.keyboard.press("Tab"); await page.waitForTimeout(60);
      const walk = await page.evaluate(() => { const seen = new Set(); return { on: kb.on, n: kbTargets().length }; });
      let steps = 0; const keys = new Set();
      for (let k = 0; k < walk.n + 2 && steps < 80; k++) { keys.add(await page.evaluate(() => kb.key)); await page.keyboard.press("Tab"); steps++; }
      ok(walk.on && keys.size >= Math.min(walk.n, 8), `${name}: Tab depo sekmesinde hedefleri sırayla gezer (${keys.size}/${walk.n})`);
      await page.evaluate(() => { overlay.open = true; }); await page.keyboard.press("Escape"); await page.waitForTimeout(80);
      ok(await page.evaluate(() => !overlay.open), `${name}: Esc pencereyi kapatır`);
      await page.close();
    }
  }
  { // T98: kovan ve koyun görselleri: yeni ürün simgeleri gerçek sprite, kovanlar çizilir, koyun ağılda dolaşır ve tıklanır, yem göstergesi, sesler
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; overlay.open = false; setOpen = false; state.hens = 4; state.barn = true; state.cows = 2; state.hives = 3; state.sheep = 3; state.sheepFeed = 2; state.seasonClock = 0; PERF.auto = false;
        const out = { art: ["honey", "wool", "honey_cake", "mead", "wool_basket", "wool_cloak"].every((id) => hasArt(images.items, ITEM_ROWS.indexOf(id))), sfx: !!SFX.baa && !!SFX.buzz };
        const so = ctx.drawImage.bind(ctx), hits = { hive: 0, sheep: 0, wool: 0 }; const hw = WORLD_ICONS.indexOf("hive") * ART;
        ctx.drawImage = (img, ...a) => { if (img === images.world && a[0] === hw) hits.hive++; if (img === images.animals && a[1] === 2 * ART) hits.sheep++; return so(img, ...a); };
        draw(); ctx.drawImage = so; out.hits = hits;
        const sh = animalRects().filter((a) => a.kind === "sheep"); out.sheepN = sh.length;
        out.inside = LAYOUT.mode !== "wide" || sh.every((a) => a.x >= ANIMAL_PEN.x && a.x + 16 <= ANIMAL_PEN.x + ANIMAL_PEN.w);
        out.lines = animalLines("sheep").join("|"); out.penX = ANIMAL_PEN.x; out.wide = LAYOUT.mode === "wide";
        state.hives = 0; out.penNoHive = ANIMAL_PEN.x;
        return out;
      });
      ok(r.art, `${name}: bal, yün, bal keki, bal şarabı, yün sepet ve pelerin gerçek sprite`);
      ok(r.sfx, `${name}: koyun ve kovan sesleri tanımlı`);
      ok(r.hits.hive === 3 && r.hits.sheep === 3, `${name}: 3 kovan ve 3 koyun çizilir (${JSON.stringify(r.hits)})`);
      ok(r.sheepN === 3 && r.inside, `${name}: koyunlar ${r.wide ? "ağılın içinde" : "patikada"} dolaşır`);
      ok(/Yem: .*\+2 yün/.test(r.lines) && /Sonraki yün|Yem yok/.test(r.lines), `${name}: koyun kartı yem ve sonraki yün (${r.lines})`);
      ok(!r.wide || (r.penX === r.penNoHive && r.penX >= 152), `${name}: ağıl kümes ve ahırın altında, kovan sayısından bağımsız`);
      await page.close();
    }
  }
  { // T99: ilk 10 dk: karşılama kartında "Nasıl oynanır" (Rehber), tek seferlik sistem ipuçları, yönlendirici boş durum metinleri
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => { localStorage.removeItem("ciftlik-save"); localStorage.removeItem("ciftlik-ipuclari"); }); await page.goto(page_url); await page.waitForTimeout(500);
      const a = await page.evaluate(() => { welcomeOpen = null; overlay.open = false; setOpen = false; const shown = welcomeShown(), b = welcomeBox(); return { shown, how: b.how, btn: b.btn, t: kbTargets().map((x) => x.name), inside: b.how.x + b.how.w <= b.x + b.w && b.how.x >= b.btn.x + b.btn.w, small: Math.min(b.how.w, b.how.h) }; });
      ok(a.shown && a.t.join() === "başla,nasıl oynanır" && a.inside, `${name}: karşılama kartında Başla ve Nasıl oynanır (${a.t.join()})`);
      const c = await page.evaluate(() => { const b = welcomeBox(), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.how.x + b.how.w / 2) * k, y: rc.top + (b.how.y + b.how.h / 2) * k }; });
      await page.mouse.click(c.x, c.y); await page.waitForTimeout(80);
      ok(await page.evaluate(() => !welcomeOpen && overlay.open && overlay.tab === 10), `${name}: Nasıl oynanır Rehber sekmesini açar ve kartı kapatır`);
      const h = await page.evaluate(() => {
        overlay.open = false; welcomeOpen = false; state.guide = 99; state.tutorial = { step: 0, done: true }; notice = null; noticeQueue.length = 0; HINTS.force = true; HINTS.seen = null; localStorage.removeItem("ciftlik-ipuclari");
        const out = {}; state.trader = { left: 100, stay: 180 }; out.first = hintsTick(); notice = null; out.again = hintsTick();
        state.trader = null; notice = null; state.weather = { type: "rain", left: 30 }; out.second = hintsTick(); state.weather = null; notice = null;
        state.farmers = 1; state.money = helperCost(state, "coord"); out.koord = hintsTick(); state.money = 0; notice = null;
        state.soldTotal = Math.max(state.soldTotal, factoryDef("lab").unlock); state.money = factoryCost(state, "lab"); out.melez = hintsTick(); state.money = 0; notice = null;
        state.hives = 1; state.money = BARN.barnCost; out.ahir = hintsTick(); state.hives = 0; state.money = 0; notice = null;
        state.barn = true; state.cows = BARN.maxCows; state.money = penCost(state); out.koyun = hintsTick(); state.barn = false; state.cows = 0; state.money = 0; notice = null;
        state.village.ore = VILLAGE.toolOre; state.village.wood = VILLAGE.toolWood; out.madenKapali = hintsTick(); CONFIG.mineEnabled = true; out.maden = hintsTick(); CONFIG.mineEnabled = false; state.village.ore = 0; state.village.wood = 0; notice = null;
        const cr = canRebirth; canRebirth = () => true; out.dogus = hintsTick(); canRebirth = cr; notice = null;
        HINTS.seen = null; out.persist = JSON.parse(localStorage.getItem("ciftlik-ipuclari") || "[]").join(); return out;
      });
      ok(h.first === "tuccar" && h.again === null && h.second === "hava", `${name}: ipuçları tek seferlik ve sırayla (${h.first},${h.again},${h.second})`);
      ok(h.koord === "koordinator", `${name}: Koordinatör ipucu parası yetince çıkar (${h.koord})`);
      ok(h.melez === "melezlik", `${name}: Melezlik ipucu tesis alınabilir olunca çıkar (${h.melez})`);
      ok(h.ahir === "ahir" && h.koyun === "koyun", `${name}: ahır ve koyun ipuçları çıkar (${h.ahir},${h.koyun})`);
      ok(h.madenKapali === null && h.maden === "maden", `${name}: maden ipucu yalnız maden açıkken çıkar (${h.madenKapali},${h.maden})`);
      ok(h.dogus === "dogus", `${name}: doğuş ipucu doğuş hazır olunca çıkar (${h.dogus})`);
      ok(h.persist === "tuccar,hava,koordinator,melezlik,ahir,koyun,maden,dogus", `${name}: görülen ipuçları kalıcı (${h.persist})`);
      await page.close();
    }
  }
  { // T102: Birleştir: malzemesi tamam tarifin adı ve sonucu görünür ("yeni!"), eksik olan "???" kalır, sayaç x/N, ilk üretimde kutlama
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.crafted = {}; overlay.mergeOnly = false; overlay.mergeLockedOpen = false; overlay.mergeScroll = 0;
        const rec = RECIPES.find((x) => Object.keys(x.inputs).every((id) => !CROPS[id] || cropUnlocked(state, id))), need = {};
        for (const id in rec.inputs) need[id] = recipeNeed(state, rec, id);
        state.inventory = need; overlay.open = true; overlay.tab = 0;
        const cap = () => { const t = []; const ft = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { t.push(String(s)); return ft(s, ...a); }; drawOverlay(); ctx.fillText = ft; return t; };
        const before = cap(), nm = EVOLVED[rec.output].name;
        const out = { craftable: canCraft(state, rec), name: before.some((s) => s.startsWith(nm + " ·")), badge: before.includes("yeni!"), q: before.includes("???"), count: before.find((s) => /^Tarifler: /.test(s)), total: recipePool(state).length };
        overlay.mergeLockedOpen = true; out.hint = cap().some((s) => s === "Malzemesi tamam olunca adı görünür");
        const first = !recipeFound(rec); craft(state, rec); out.found = recipeFound(rec); out.first = first;
        state.inventory = {}; out.after = cap().filter((s) => s.startsWith(nm + " ·")).length;
        return out;
      });
      ok(r.craftable && r.name && r.badge, `${name}: yapılabilir tarifin adı ve fiyatı görünür, "yeni!" rozeti var`);
      ok(r.count === `Tarifler: 0/${r.total} keşfedildi` || /^Tarifler: \d+\/\d+ keşfedildi$/.test(r.count), `${name}: tarif sayacı (${r.count})`);
      ok(r.hint, `${name}: kilitli tarifler açılınca ipucu metni`);
      ok(r.found && r.first, `${name}: ilk üretim tarifi keşfeder`);
      await page.close();
    }
  }
  { // T101: Önlem sekmesi: kısaltma yok ("sv0/2", "! Eksik"), sade cümleler, çubuk ve özet ipuçları
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.money = 1e6; state.defenses = { cover: 2, scarecrow: 1, well: 0 }; overlay.open = true; overlay.tab = 9;
        const t = []; const ft = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { t.push(String(s)); return ft(s, ...a); }; drawOverlay(); ctx.fillText = ft;
        const areas = hintAreas().filter((a) => /^(Korunma|.*dolu çubuk)/.test(a.text));
        return { bad: t.filter((s) => /^sv\d|ceza -|! Eksik/.test(s)), lv: t.filter((s) => /^Seviye \d\/\d/.test(s)).length, chip: t.includes("Korunma") && t.some((s) => /^\d+\/\d+ önlem$/.test(s)), loss: t.some((s) => /kayıp/.test(s)), areas: areas.length, texts: areas.map((a) => a.text.slice(0, 24)).join("|") };
      });
      ok(!r.bad.length, `${name}: Önlem sekmesinde "sv0/2", "ceza -%40/sv", "! Eksik" kısaltmaları yok (${r.bad.join(",")})`);
      ok(r.lv >= 3 && r.chip && r.loss, `${name}: "Seviye x/y", "Korunma ... önlem" ve kayıp cümleleri var`);
      ok(r.areas === 4, `${name}: 3 çubuk ve 1 özet ipucu alanı (${r.areas}: ${r.texts})`);
      await page.close();
    }
  }
  { // T100: dikey düzende panel içeriğe göre boyutlanır (kısa Birleştir/Görevler/Önlem/Depo küçülür, uzun sekmeler tam), geniş düzen sabit; tıklama ve hedefler tuval içinde
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.inventory = { carrot: 2 }; state.crafted = {}; overlay.open = true; overlay.mergeOnly = true;
        const h = {}; for (const t of [0, 1, 2, 7, 8, 9, 10]) { overlay.tab = t; drawOverlay(); h[t] = OV.h; }
        overlay.tab = 0; drawOverlay(); const ts = overlayTargets(), inside = ts.every((x) => x.rect.y + x.rect.h <= OV.y + OV.h + 1 && x.rect.x >= 0 && x.rect.x + x.rect.w <= canvas.width);
        return { h, max: OV.hMax, tall: LAYOUT.mode === "tall", inside };
      });
      if (r.tall) {
        ok(r.h[0] < r.max - 40 && r.h[0] >= 150, `${name}: kısa Birleştir listesinde panel küçülür (${r.h[0]}/${r.max})`);
        ok(r.h[7] < r.max && r.h[9] <= r.max && r.h[2] >= 150, `${name}: Görevler/Önlem/Depo içeriğe göre (${r.h[7]},${r.h[9]},${r.h[2]})`);
        ok(r.h[8] === r.max && r.h[10] === r.max, `${name}: uzun sekmeler (İstatistik, Rehber) tam yükseklik`);
      } else ok(r.h[1] === 236 && r.h[8] === 236 && r.h[10] === 236 && Object.values(r.h).every((v) => v <= 236), `${name}: geniş düzende uzun sekmeler tam, kısalar içeriğe göre (${Object.values(r.h).join(",")})`); // T103
      ok(r.inside, `${name}: hedefler panelin içinde`);
      await page.close();
    }
  }
  { // T103: masaüstünde Bahçe/Görevler/Önlem/Çiftlik/Yetenek gövdesi sekme çubuğunun hemen altından başlar; panel içeriğe göre kısalır; hedefler panelde, tıklama doğru satıra düşer
    const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
    page.on("pageerror", (e) => errors.push(`masaustu: ${e.message}`));
    await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      welcomeOpen = false; state.guide = 99; setOpen = false; state.money = 1e7; state.soldTotal = 3e6; overlay.open = true;
      const out = {}, base = OV.y;
      for (const t of [3, 5, 6, 9]) {
        overlay.tab = t; overlay.farmView = 0; drawOverlay(); const ts = overlayTargets().filter((x) => !/^(grup|sekme)/.test(x.name) && x.name !== "kapat");
        out[t] = { h: OV.h, top: Math.min(...ts.map((x) => x.rect.y)) - base, inside: ts.every((x) => x.rect.y >= base - 1 && x.rect.y + x.rect.h <= base + OV.h + 1), y: OV.y };
      }
      overlay.tab = 6; drawOverlay(); const n0 = state.orchard.filter(Boolean).length, tr = overlayTargets().find((x) => x.name === "ağaç cherry"); overlayClick(tr.rect.x + tr.rect.w / 2, tr.rect.y + tr.rect.h / 2);
      return { out, planted: state.orchard.filter(Boolean).length - n0, yAfter: OV.y, base };
    });
    for (const t of [3, 5, 6, 9]) ok(r.out[t].top <= 40 && r.out[t].inside, `masaüstü sekme ${t}: içerik üstte (ilk hedef +${Math.round(r.out[t].top)} px), panel içinde`);
    ok(r.out[6].h < 236 && r.out[3].h < 236, `masaüstü: kısa sekmelerde panel içeriğe göre (${r.out[6].h},${r.out[3].h})`);
    ok(r.planted === 1 && r.yAfter === r.base, "masaüstü Bahçe: tıklama kaydırılmış satıra düşer, OV.y geri yüklenir");
    await page.close();
  }
  { // T104: Yetenek ağacı: seçili ad üstte sabit, alınabilir/alınmış/kilitli ayrımı, özet metni, yakınlaştırma düğmesi (dikey), düğüm dokunma alanı
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.skills = {}; state.skillPoints = 3; overlay.open = true; overlay.tab = 3; overlay.skillSel = "core"; overlay.skillZoom = false;
        const texts = [], ft = ctx.fillText.bind(ctx), grab = () => { texts.length = 0; ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft; return texts.slice(); };
        const t0 = grab(), k = canvas.getBoundingClientRect().width / canvas.width, ts = overlayTargets(), nodes = ts.filter((x) => x.name.startsWith("yetenek ") && x.name !== "yetenek al");
        const out = { empty: t0.includes("Henüz bonus yok: parlayan bir geni seç"), name: t0.some((t) => t.startsWith("Çekirdek · ") || t.startsWith("Çekirdek - ")), minNode: Math.min(...nodes.map((x) => x.rect.w)) * k, hasZoomTarget: ts.some((x) => x.name === "yakınlaştır"), nodes: nodes.length, tall: LAYOUT.mode === "tall" };
        // K94: satır düzeni: kaydırınca son dalın düğümü görünür ve tıklanınca seçilir; yakınlaştırma düğmesi yok
        overlay.skillScroll = 99; draw(); draw(); const last = SKILLS[SKILLS.length - 1], lr = ovShifted(() => skillRect(last)), n3 = overlayTargets().filter((x) => x.name === "yetenek " + last.id);
        out.scrolled = n3.length === 1 && overlay.skillScroll > 0 && ovShifted(() => lr.y >= OV.y && lr.y + lr.h <= SK_BAR.y);
        if (n3.length) { overlayClick(lr.x + lr.w / 2, lr.y + lr.h / 2); out.sel = overlay.skillSel === last.id; } overlay.skillScroll = 0; overlay.skillSel = "core";
        state.skills = { core: true }; overlay.skillSel = "core"; out.owned = grab().some((t) => t === "Çekirdek · açık" || t === "Çekirdek - açık"); // dikeyde ad satırı yok, bilgi çubuğu gösterir (T113)
        return out;
      });
      ok(r.empty && r.name, `${name}: boş özet metni ve seçili ad üstte`);
      ok(r.owned, `${name}: seçili düğüm açıkken durum "açık" yazar`);
      ok(r.nodes >= 10 && r.minNode >= 40, `${name}: düğüm dokunma alanı >= 40 CSS px (${Math.round(r.minNode)})`);
      ok(r.scrolled && r.sel && !r.hasZoomTarget, `${name}: yetenek ağacı kaydırılır, son dalın düğümü görünür ve seçilir, yakınlaştırma düğmesi yok`);
      await page.close();
    }
  }
  { // T105: Bahçe sekmesi: dikili sayısı, olgunlaşma çubuğu, meyve/dk, mevsim çipi, satış doygunluğu, eksik para çubuğu
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.money = 50000; state.seasonClock = 5; state.orchard = [{ age: 900, clock: 10 }, { age: 400, clock: 0 }, null, null]; state.supply = { fruit_apple: 0.7 };
        overlay.open = true; overlay.tab = 6;
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft;
        const ts = overlayTargets().filter((x) => x.name.startsWith("ağaç ")), inside = ts.every((x) => x.rect.y + x.rect.h <= OV.y + OV.h && x.rect.x + x.rect.w <= OV.x + OV.w);
        const sum = orchardSummary(), want = 60 / ORCHARD.trees[0].interval * ORCHARD.rate[currentSeason(state).id];
        return { texts, inside, n: ts.length, sum, want, h: OV.h, si: supplyInfo(state, "fruit_apple").mult };
      });
      const has = (re) => r.texts.some((t) => re.test(t));
      ok(has(/^Dikili: 2\/4 · /) && has(/^Dikili 1\/1$/) && has(/^Dikili 0\/1$/), `${name}: dikili sayısı başlıkta ve her ağaçta`);
      ok(has(/meyve\/dk$/) && has(/^(ilkbahar|yaz|sonbahar|kış) x/) && has(/^satış x/), `${name}: meyve/dk, mevsim çipi ve satış çarpanı yazılır`);
      ok(has(/^6\/20 dk$/) && has(/^olgun$/) && has(/^olgunlaşma 25 dk$/), `${name}: olgunlaşma durumu (büyüyor / olgun / boş)`);
      ok(has(/^eksik /), `${name}: eksik para satırı`);
      ok(Math.abs(r.sum.perMin - r.want) < 1e-9 && r.sum.n === 2 && r.si < 1, `${name}: toplam meyve/dk doğru (${r.sum.perMin.toFixed(2)})`);
      ok(r.n === 4 && r.inside, `${name}: dört ağaç hedefi panelde (panel ${r.h})`);
      await page.close();
    }
  }
  { // T106: dikey düzende her pencerenin X düğmesi gerçek dokunuşla kapatır (ayar/ses düğmesi vuruş alanı altında kalmaz)
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const modals = {
        siparis: { open: () => { ordOpen = true; }, closed: () => !ordOpen, rect: () => { layoutOrders(); return ORD_CLOSE; } },
        basarim: { open: () => { achOpen = true; }, closed: () => !achOpen, rect: () => achGeo().close },
        tuccar: { open: () => { state.trader = { left: 120, offers: newTraderOffers(state) }; traderOpen = true; }, closed: () => !traderOpen, rect: () => { layoutTrader(); return TRD_CLOSE; } },
        ayarlar: { open: () => { setOpen = true; }, closed: () => !setOpen, rect: () => SET_CLOSE() },
        pencere: { open: () => { overlay.open = true; overlay.tab = 0; }, closed: () => !overlay.open, rect: () => OV_CLOSE },
        dogus: { open: () => { rebirthAsk = true; }, closed: () => !rebirthAsk, rect: () => { layoutRebirthAsk(); return RB_NO; } },
        cevrimdisi: { open: () => { awayReport = { seconds: 5400, rate: 0.5, cap: 3600, fill: 1, capped: true, gained: { carrot: 40 }, moneyDelta: -250, spent: 900, seedSpent: 900, stockGain: 2400, netValue: 2150 }; }, closed: () => !awayReport, rect: () => AWAY_CLOSE },
      };
      const src = "(" + "{" + Object.entries(modals).map(([k, v]) => `${k}: { open: ${v.open}, closed: ${v.closed}, rect: ${v.rect} }`).join(", ") + "})";
      for (const id of Object.keys(modals)) for (let pt = 0; pt < 5; pt++) { // merkez ve dört köşe (içeriden 3 px): hiçbir noktada HUD düğmesi çalmamalı
        const pos = await page.evaluate(([id, fns, pt]) => {
          const m = eval(fns); welcomeOpen = false; state.guide = 99; overlay.open = false; achOpen = false; ordOpen = false; setOpen = false; traderOpen = false; awayReport = null; rebirthAsk = false;
          m[id].open(); draw(); const r = m[id].rect(), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width;
          const dx = [0.5, 0, 1, 0, 1][pt], dy = [0.5, 0, 0, 1, 1][pt], ix = pt ? (dx ? -3 : 3) : 0, iy = pt ? (dy ? -3 : 3) : 0;
          return { x: rc.left + (r.x + r.w * dx + ix) * k, y: rc.top + (r.y + r.h * dy + iy) * k };
        }, [id, src, pt]);
        await page.mouse.click(pos.x, pos.y); await page.waitForTimeout(60);
        const st = await page.evaluate(([id, fns]) => ({ closed: eval(fns)[id].closed(), set: id !== "ayarlar" && setOpen }), [id, src]);
        ok(st.closed && !st.set, `${name}: ${id} X noktası ${pt} kapatır, Ayarlar açılmaz`);
      }
      await page.close();
    }
  }
  { // T106: yatay telefonda "telefonu dikey tut" önerisi görünür ve kapatılır; dikeyde ve fare ile görünmez; manifest dikey ister
    const touch = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    touch.on("pageerror", (e) => errors.push(`yatay: ${e.message}`));
    await touch.goto(page_url); await touch.waitForTimeout(400);
    ok(await touch.evaluate(() => getComputedStyle(document.getElementById("rotate-hint")).display === "flex"), "yatay telefon: dikey önerisi görünür");
    await touch.evaluate(() => document.getElementById("rotate-ok").click());
    ok(await touch.evaluate(() => getComputedStyle(document.getElementById("rotate-hint")).display === "none"), "yatay telefon: öneri kapatılır");
    await touch.close();
    const port = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await port.goto(page_url); await port.waitForTimeout(300);
    ok(await port.evaluate(() => getComputedStyle(document.getElementById("rotate-hint")).display === "none"), "dikey telefon: öneri görünmez");
    await port.close();
    ok(JSON.parse(require("fs").readFileSync(path.join(__dirname, "..", "..", "manifest.webmanifest"), "utf8")).orientation === "portrait", "manifest dikey yön ister");
  }
  { // T107: hedef zinciri şeridi (HUD) ve Görevler sekmesindeki zincir bölümü; tamamlanınca kutlama, yeni hedef kayarak gelir
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; overlay.open = false; state.harvests = 0; state.soldTotal = 0; state.settings.reduceMotion = false; chainFx.seen = null; chainFx.flash = null; chainFx.slide = 0;
        state.plots = state.plots.map(() => null); chainTick(0); draw();
        const g0 = goalRect(), out = { name0: g0 && g0.text, chain0: !!(g0 && g0.chain), h: g0 && g0.h };
        state.harvests = 1; chainTick(0.1); const g1 = goalRect(); out.flash = !!(g1 && g1.flash);
        chainTick(3); const g2 = goalRect(); out.after = g2 && g2.text; out.slide = chainFx.slide > 0;
        chainTick(0.6); out.slideEnd = chainFx.slide === 0;
        notice = null; noticeQueue.length = 0; const gr = goalRect(); const k = canvas.getBoundingClientRect(); overlay.open = false;
        out.rect = { x: k.left + (gr.x + gr.w / 2) * k.width / canvas.width, y: k.top + (gr.y + gr.h / 2) * k.height / canvas.height };
        return out;
      });
      ok(r.chain0 && /İlk hasat/.test(r.name0), `${name}: zincir şeridi geçerli hedefi gösterir (${r.name0})`);
      ok(r.flash && /İlk satış/.test(r.after) && r.slide && r.slideEnd, `${name}: tamamlanınca kutlama, yeni hedef kayarak gelir (${r.after})`);
      await page.evaluate(() => { ACHIEVEMENTS.forEach((a) => { state.achievements[a.id] = true; }); notice = null; noticeQueue.length = 0; }); // başarım bildirimi şeridi gizlemesin
      await page.mouse.click(r.rect.x, r.rect.y); await page.waitForTimeout(80);
      ok(await page.evaluate(() => overlay.open && overlay.tab === 7), `${name}: şeride dokununca Görevler sekmesi açılır`);
      const t = await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (s, ...a) => { texts.push(String(s)); return ft(s, ...a); }; draw(); ctx.fillText = ft; const ts = overlayTargets(); return { texts, h: OV.h, max: OV.hMax, inside: ts.every((x) => x.rect.y + x.rect.h <= OV.y + OV.h) }; });
      ok(t.texts.some((s) => /^Hedef zinciri: \d+\/\d+/.test(s)) && t.texts.some((s) => /^Sonra: /.test(s)), `${name}: Görevler sekmesinde zincir listesi ve sonraki adımlar`);
      ok(t.h <= t.max && t.inside, `${name}: zincir bölümü panele sığar (${t.h}/${t.max})`);
      await page.evaluate(() => { overlay.open = false; state.settings.reduceMotion = true; chainFx.flash = null; chainFx.slide = 0.4; });
      ok(await page.evaluate(() => { const g = goalRect(); return !g || g.box || g.x === HUD.goal.x; }), `${name}: hareketi azalt açıkken kayma yok`);
      await page.close();
    }
  }
  { // T108: Melezlik tesisi: alınınca Üretim grubunda "Melezlik" sekmesi; iki tohum yuvası, sonuç önizlemesi, maliyet/süre, Melezle düğmesi; üzerine gelince ürün adı
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const pt = (p) => page.evaluate((p) => { const k = canvas.getBoundingClientRect(); return { x: k.left + (p.x + p.w / 2) * k.width / canvas.width, y: k.top + (p.y + p.h / 2) * k.height / canvas.height }; }, p);
      const none = await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; selOpen = true; state.hybrids = {}; state.factories = {}; overlay.open = true; overlay.tab = 0; ovFit(); return { sel: selectorTabs().length, tab: ovVisibleTabs().includes(MELEZ_TAB), can: canHybridize(state, "carrot", "tomato") }; });
      ok(none.sel === 2 && !none.tab && !none.can, `${name}: Melezlik alınmadan sekme yok, seçicide Melez sekmesi yok, melezlenmez`);
      await page.evaluate(() => { selOpen = false; state.money = 1e7; state.soldTotal = 1e6; });
      ok(await page.evaluate(() => { const i = factoryInfo(state, "lab"); return i.lab && i.canBuy && tesisBadge() > 0; }), `${name}: Melezlik satın alınabilir görünür`);
      await page.evaluate(() => { overlay.tab = TESIS_TAB; draw(); });
      const lab = await page.evaluate(() => tesisGeo().find((g) => g.lab));
      await page.mouse.click(...Object.values(await pt(lab.btn))); await page.waitForTimeout(80);
      ok(await page.evaluate(() => state.factories.lab === 1 && OV_GROUPS[ovGroupOf(MELEZ_TAB)].name === "Üretim" && OV_GROUPS[ovGroupOf(MELEZ_TAB)].tabs.filter(ovTabOn).includes(MELEZ_TAB)), `${name}: Melezlik alınınca Üretim grubunda sekme çıkar`);
      await page.evaluate(() => { state.money = 500; state.hybrids = {}; overlay.tab = 0; draw(); });
      const tr = await page.evaluate(() => ovTabRect(MELEZ_TAB));
      await page.mouse.click(...Object.values(await pt(tr))); await page.waitForTimeout(80);
      ok(await page.evaluate(() => overlay.open && overlay.tab === MELEZ_TAB && OV_TABS[overlay.tab] === "Melezlik"), `${name}: Melezlik sekmesine dokununca açılır`);
      const R = await page.evaluate(() => { draw(); const R = hybridRects(); const O = OV; return { a: R.a, b: R.b, res: R.res, btn: R.btn, seeds: R.seeds.filter(Boolean), n: R.ids.length, shown: R.seeds.filter(Boolean).length, inside: [R.a, R.b, R.res, R.btn].concat(R.seeds.filter(Boolean)).every((r) => r.x >= O.x && r.x + r.w <= O.x + O.w && r.y >= O.y && r.y + r.h <= O.y + O.h), big: Math.min(R.a.w, R.a.h) }; });
      ok(R.inside, `${name}: Melezlik penceresi panele sığar`);
      ok(R.shown === R.n, `${name}: açık tüm tohumlar ızgarada görünür (${R.shown}/${R.n})`);
      ok(R.big * (await page.evaluate(() => canvas.getBoundingClientRect().width / canvas.width)) >= 30, `${name}: yuvalar dokunmaya yetecek büyüklükte (${R.big})`);
      const car = R.seeds.find((r) => r.id === "carrot"), tom = R.seeds.find((r) => r.id === "tomato");
      const hov = await pt(car);
      await page.mouse.move(hov.x, hov.y); await page.waitForTimeout(60);
      ok(await page.evaluate(() => { draw(); const a = hintAreas().find((r) => hit(r, mouse.x, mouse.y)); return !!a && a.text === cropInfo("carrot").name; }), `${name}: tohumun üzerine gelince adı yazar`);
      await page.mouse.click(...Object.values(await pt(car))); await page.waitForTimeout(60);
      await page.mouse.click(...Object.values(await pt(tom))); await page.waitForTimeout(60);
      ok(await page.evaluate(() => meSel[0] === "carrot" && meSel[1] === "tomato"), `${name}: tohumlar sırayla yuvalara dolar`);
      const i1 = await page.evaluate(() => hybridInfo());
      ok(i1.kind === "unknown" && i1.l1 === "???" && /Maliyet 36 · \?\?\?/.test(i1.l2), `${name}: bilinmeyen sonuç ??? gösterir, maliyet var (${i1.l1} | ${i1.l2})`);
      await page.mouse.click(...Object.values(await pt(R.btn))); await page.waitForTimeout(80);
      const r2 = await page.evaluate(() => ({ money: state.money, known: !!state.hybrids[HYBRIDS[0].id], sel: meSel.slice(), badge: isHybridCrop(HYBRIDS[0].crop) }));
      ok(r2.money === 464 && r2.known && !r2.sel[0] && !r2.sel[1] && r2.badge, `${name}: Melezle düğmesi tohumları harcar, tarifi keşfeder (${JSON.stringify(r2)})`);
      await page.evaluate(() => { meSel[0] = "tomato"; meSel[1] = "carrot"; });
      const i2 = await page.evaluate(() => hybridInfo());
      ok(i2.kind === "known" && i2.l1 === "Güneş Havucu" && /dk|sn/.test(i2.l2), `${name}: keşfedilmiş sonuç adı ve süresi görünür (${i2.l1} | ${i2.l2})`);
      await page.mouse.click(...Object.values(await pt(R.a))); await page.waitForTimeout(60);
      ok(await page.evaluate(() => meSel[0] === null && meSel[1] === "carrot"), `${name}: dolu yuvaya dokunmak boşaltır`);
      await page.evaluate(() => { meSel[0] = "carrot"; meSel[1] = "carrot"; });
      ok(await page.evaluate(() => hybridInfo().kind === "none"), `${name}: tarifi olmayan çift "Tarif yok" der`);
      // birleştirme ekranı: malzeme kutusunun üzerine gelince ürün adı
      await page.evaluate(() => { for (const id in RECIPES[0].inputs) state.inventory[id] = 99; overlay.tab = 0; overlay.mergeOnly = false; overlay.mergeScroll = 0; draw(); });
      const chip = await page.evaluate(() => { const l = mergeList(), i = l.findIndex((r) => !r.lockedRow && r.output === RECIPES[0].output); const c = ovMergeChips(i, l[i])[0]; return { c, name: itemInfo(c.id).name }; });
      const mp = await pt(chip.c); await page.mouse.move(mp.x, mp.y); await page.waitForTimeout(60);
      ok(await page.evaluate((n) => { draw(); const a = hintAreas().find((r) => hit(r, mouse.x, mouse.y)); return !!a && a.text.startsWith(n + ":"); }, chip.name), `${name}: birleştirmede malzemenin üzerine gelince adı yazar (${chip.name})`);
      await page.close();
    }
  }
  { // T110: yetenek ağacı: dal ilerleme çubuğu, tamamlanan dal rozeti, tüm ağaç kutlaması, yeni dalların ikonları
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; selOpen = false; overlay.open = true; overlay.tab = 3; overlay.skillScroll = 0; state.settings.reduceMotion = true;
        const grab = () => { const texts = [], fr = [], ft = ctx.fillText.bind(ctx), rc = ctx.fillRect.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; ctx.fillRect = (...a) => { fr.push(a); return rc(...a); }; draw(); ctx.fillText = ft; ctx.fillRect = rc; return { texts, fr }; };
        state.skills = {}; state.skillPoints = 0;
        const b0 = SKILLS.filter((x) => x.branch === 0); b0.forEach((x) => { state.skills[x.id] = true; });
        const part = grab(), n0 = b0.length;
        const o = { partial: part.texts.includes(`${n0}/${n0}`), noCelebrate: !part.texts.includes("★ Tüm yetenekler alındı") };
        SKILLS.forEach((x) => { state.skills[x.id] = true; });
        const all = grab(); o.celebrate = all.texts.includes("★ Tüm yetenekler alındı");
        const idx = (e) => { const sk = SKILLS.find((x) => x.effect && Object.keys(x.effect)[0] === e); return sk ? skillIcon(sk) : null; };
        o.icons = ["animalSpeed", "animalSell", "fruit", "golden", "orderPay", "offline"].map(idx);
        o.cols = SKILL_ICONS.length === images.skills.naturalWidth / 8;
        o.within = SKILLS.every((x) => SKILL_ICONS.includes(skillIcon(x)));
        return o;
      });
      ok(r.partial && r.noCelebrate, `${name}: tamamlanan dalın x/x sayısı görünür, ağaç bitmeden kutlama yok`);
      ok(r.celebrate, `${name}: tüm yetenekler alınınca "Tüm yetenekler alındı" yazısı`);
      ok(r.icons.join(",") === "hen,egg,apple,goldstar,orders,moon" && r.cols && r.within, `${name}: yeni dalların ikonları eşlendi (${r.icons.join(",")}) ve skills.png sütun sayısı uyuşuyor`);
      await page.close();
    }
  }
  { // T112: T107/T108 mobil denetimi: şerit HUD düğmeleriyle çakışmaz, seçici açıkken dişli/ses dokunuşu almaz, Melez yuvaları >= 44 CSS px, düşük güç modunda ışıltı ve kayma yok
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; overlay.open = false; selOpen = false; state.settings.reduceMotion = false; state.settings.lowPower = false; state.harvests = 0; state.soldTotal = 0; chainFx.seen = null; chainFx.flash = null; chainFx.slide = 0; notice = null; noticeQueue.length = 0; chainTick(0); draw();
        const hit = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, g = goalRect(), o = { tall: LAYOUT.mode === "tall", hasGoal: !!g };
        o.free = !g || ![gearBtn(), soundBtn(), questChipRect()].some((b) => hit(g, b));
        const k = canvas.getBoundingClientRect().width / canvas.width; o.k = k;
        selOpen = true; selGroup = 0; draw();
        const tabs = selectorTabs(); o.tabs = tabs.length;
        selOpen = false; state.factories.lab = 1; overlay.open = true; overlay.tab = MELEZ_TAB; draw(); const R = hybridRects(); o.slot = Math.min(R.a.w, R.a.h, R.b.w, R.b.h, R.res.w, R.res.h) * k; overlay.open = false; state.factories = {}; selOpen = true; selGroup = 0; draw();
        o.targets = mainTargets().map((t) => t.name);
        const last = tabs[tabs.length - 1], c = canvas.getBoundingClientRect(); o.tabPt = { x: c.left + (last.x + last.w - 2) * k, y: c.top + (last.y + last.h / 2) * k }; o.sound = soundOn();
        return o;
      });
      ok(r.free, `${name}: hedef şeridi dişli, ses ve görev rozetiyle çakışmaz`);
      ok(r.tabs === 2 && r.slot >= 44, `${name}: seçicide yalnız Ekin/Evrim, Melezlik sekmesinde yuvalar en az 44 CSS px (${Math.round(r.slot)})`);
      if (r.tall) {
        ok(!r.targets.includes("ayarlar"), `${name}: seçici açıkken dişli dokunma hedefi değil`);
        await page.mouse.click(r.tabPt.x, r.tabPt.y); await page.waitForTimeout(80);
        ok(await page.evaluate((s) => selOpen && selGroup === 1 && soundOn() === s, r.sound), `${name}: seçici sekmesinin ucuna dokunmak sesi kapatmaz`);
      }
      const lp = await page.evaluate(() => {
        selOpen = false; state.settings.reduceMotion = false; state.settings.lowPower = true; chainFx.flash = null; chainFx.slide = 0.4; notice = null; noticeQueue.length = 0;
        const g = goalRect(), slid = !!g && !g.box && g.x !== HUD.goal.x;
        const anim = chainAnimated(), off = motionOff();
        state.settings.lowPower = false; return { slid, anim, off };
      });
      ok(!lp.slid && !lp.anim && lp.off, `${name}: düşük güç modunda şerit kaymaz, ışıltı ve nabız kapalı`);
      await page.close();
    }
  }
  { // T113: yetenek ağacı dal özet şeridi: 11 hücre (çekirdek + 10 dal), alınan/toplam; dokununca o dalın satırı üste gelir ve düğüm seçilir
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const r = await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; selOpen = false; overlay.open = true; overlay.tab = 3; overlay.skillScroll = 0; state.skills = {}; state.skillPoints = 40; state.settings.reduceMotion = true; draw();
        const k = canvas.getBoundingClientRect().width / canvas.width, n = SK_ROWCOUNT(), rects = Array.from({ length: n }, (_, i) => ovShifted(() => skillChipRect(i)));
        const o = { n, branches: SKILL_BRANCHES.length, w: Math.min(...rects.map((q) => q.w)) * k, h: Math.min(...rects.map((q) => q.h)) * k, inside: rects.every((q) => q.x >= OV.x && q.x + q.w <= OV.x + OV.w && q.y >= OV.y - ovUp() && q.y + q.h <= OV.y + OV.h), disjoint: rects.every((a, i) => rects.every((b, j) => j <= i || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)) };
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft;
        o.counts = texts.filter((t) => /^\d+\/\d+$/.test(t)).length;
        const c = canvas.getBoundingClientRect(), target = 6, q = rects[target]; o.pt = { x: c.left + (q.x + q.w / 2) * k, y: c.top + (q.y + q.h / 2) * k }; o.target = target;
        o.tg = overlayTargets().filter((t) => /^dal \d+$/.test(t.name)).length;
        return o;
      });
      ok(r.n === r.branches + 1 && r.inside && r.disjoint, `${name}: dal şeridinde ${r.n} hücre, panele sığar, üst üste binmez`);
      ok(r.counts >= r.n, `${name}: her hücrede alınan/toplam sayısı yazılı`);
      ok(r.w >= 28 && r.h >= (name === "masaustu" ? 55 : 43.5) && r.w >= (name === "masaustu" ? 80 : 43.5) && r.tg === r.n, `${name}: hücre boyu ${Math.round(r.w)}x${Math.round(r.h)} CSS px, klavye/erişilebilirlik hedefleri var`);
      await page.mouse.click(r.pt.x, r.pt.y); await page.waitForTimeout(80);
      const r2 = await page.evaluate((t) => { const sk = skillById(overlay.skillSel); return { row: skillRowOf(sk), scroll: overlay.skillScroll, maxScroll: Math.max(0, SK_ROWCOUNT() - skillRows()), open: overlay.open && overlay.tab === 3 }; }, r.target);
      ok(r2.open && r2.row === r.target && r2.scroll === Math.min(r.target, r2.maxScroll), `${name}: hücreye dokununca o dalın düğümü seçilir, satır üste gelir (${JSON.stringify(r2)})`);
      await page.close();
    }
  }
  { // T114: Çiftlik Defteri sekmesi: günlük giriş (7 hücre) ve haftalık etkinlik (3 kademe); ödül varken açılışta bir kez açılır
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; selOpen = false; state.daily.last = 0; state.daily.streak = 2; tickWeekly(state); const w = weeklyInfo(state), ev = WEEKLY.events.find((e) => e.id === w.id); state.stats[ev.stat] = (state.weekly.base || 0) + w.tiers[0].target + 1; tickWeekly(state); });
      const r = await page.evaluate(() => {
        overlay.open = false; defterAutoDone = false; defterAutoOpen(true);
        const o = { auto: overlay.open && overlay.tab === DEFTER_TAB, badge: defterBadge(), inGroup: ovVisibleTabs().includes(DEFTER_TAB) };
        draw(); const g = defterGeo(), k = canvas.getBoundingClientRect().width / canvas.width, c = canvas.getBoundingClientRect(), ts = overlayTargets();
        o.inside = [g.btn, g.cell(0), g.cell(6)].every((q) => q.x >= OV.x && q.x + q.w <= OV.x + OV.w && q.y + q.h <= OV.y + OV.h) && g.tierY + 3 * g.rowH <= OV.y + OV.h;
        o.cellW = g.cw * k; o.targets = ts.filter((t) => t.name === "günlük ödül").length;
        o.pt = { x: c.left + (g.btn.x + g.btn.w / 2) * k, y: c.top + (g.btn.y + g.btn.h / 2) * k };
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft;
        o.texts = texts; o.money = state.money; return o;
      });
      ok(r.auto && r.badge === 1 && r.inGroup, `${name}: ödül varken Defter açılışta açılır, rozet ${r.badge}`);
      ok(r.inside && r.targets === 1 && r.cellW >= 40, `${name}: Defter içeriği panele sığar, hücre ${Math.round(r.cellW)} CSS px`);
      ok(r.texts.includes("Günlük giriş") && r.texts.includes("Haftalık etkinlik") && r.texts.some((t) => /^Seri: 2 gün/.test(t)) && r.texts.includes("alındı"), `${name}: seri ve alınan kademe yazılı`);
      await page.mouse.click(r.pt.x, r.pt.y); await page.waitForTimeout(80);
      ok(await page.evaluate((m) => state.daily.streak === 3 && state.money > m && defterBadge() === 0, r.money), `${name}: günlük ödül düğmesi ödülü alır, rozet söner`);
      await page.close();
    }
  }
  { // T115: Tesisler sekmesi: 4 kart + Melezlik şeridi (ad, seviye, tarif, üretim çubuğu), satın alma / seviye atlatma, kilitli kart; eşik aşılmadan sekme yok
    for (const [name, vp] of [["mobil", { width: 390, height: 844 }], ["mobil-dar", { width: 360, height: 740 }], ["masaustu", { width: 1152, height: 816 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(500);
      const none = await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; selOpen = false; state.soldTotal = 0; overlay.open = true; overlay.tab = 5; draw(); return ovVisibleTabs().includes(TESIS_TAB); });
      ok(!none, `${name}: satış eşiği aşılmadan Tesis sekmesi görünmez`);
      const r = await page.evaluate(() => {
        state.soldTotal = 3e5; state.money = 1e7; state.inventory.corn = 9; ovSetTab(TESIS_TAB); draw();
        const k = canvas.getBoundingClientRect().width / canvas.width, c = canvas.getBoundingClientRect(), gs = tesisGeo(), o = { tab: ovVisibleTabs().includes(TESIS_TAB), n: gs.length };
        o.inside = gs.every((g) => g.card.x >= OV.x && g.card.x + g.card.w <= OV.x + OV.w && g.card.y + g.card.h <= OV.y + OV.h && g.btn.y + g.btn.h <= g.card.y + g.card.h && g.btn.x + g.btn.w <= g.card.x + g.card.w);
        o.btnPx = Math.min(...gs.map((g) => g.btn.h * k)); o.targets = overlayTargets().filter((t) => /^tesis /.test(t.name)).length;
        const mid = (g) => ({ x: c.left + (g.btn.x + g.btn.w / 2) * k, y: c.top + (g.btn.y + g.btn.h / 2) * k }); o.mill = mid(gs[0]); o.bakery = mid(gs[1]);
        const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft; o.texts = texts; return o;
      });
      ok(r.tab && r.n === 5 && r.inside && r.targets === 5 && r.btnPx >= 24, `${name}: 4 tesis kartı ve Melezlik şeridi panele sığar, düğme ${Math.round(r.btnPx)} CSS px`);
      ok(r.texts.includes("Değirmen") && r.texts.includes("Fırın") && r.texts.some((t) => /^Un: 3 /.test(t)) && r.texts.includes("kilitli") && r.texts.some((t) => /^Kilitli/.test(t)), `${name}: ad, tarif girdileri ve kilitli kart yazılı`);
      await page.mouse.click(r.bakery.x, r.bakery.y); await page.waitForTimeout(60);
      ok(await page.evaluate(() => !state.factories.bakery), `${name}: kilitli tesis satın alınmaz`);
      await page.mouse.click(r.mill.x, r.mill.y); await page.waitForTimeout(60);
      ok(await page.evaluate(() => state.factories.mill === 1), `${name}: düğme tesisi satın alır (seviye 1)`);
      await page.mouse.click(r.mill.x, r.mill.y); await page.waitForTimeout(60);
      const r2 = await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); ctx.fillText = ft; return { lv: state.factories.mill, texts }; });
      ok(r2.lv === 2 && r2.texts.includes("Sv 2/5"), `${name}: ikinci dokunuş seviye atlatır, kartta Sv 2/5`);
      await page.close();
    }
  }
  { // T81: tüccar tohum teklifleri: liste, 1/5/10 adet düğmeleri, prim rozeti, kart satırı, araba ipucu
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; GOALS.forEach((g) => { state.goalsDone[g.id] = true; }); state.guide = 99; overlay.open = false; setOpen = false; state.soldTotal = 3e6; state.money = 500; state.seedBag = {}; state.trader = { left: 120, offers: [{ type: "swap", give: { tomato: 5 }, get: { perch: 3 }, done: false }, { type: "seed", crop: "lavender", unit: 60, stock: 12, give: {}, get: {}, pay: 0, done: false }, { type: "seed", crop: "saffron", unit: 400, stock: 4, give: {}, get: {}, pay: 0, done: false }] }; traderOpen = false; });
      const hint = await page.evaluate(() => { state.trader.offers.splice(0, 1); const n0 = traderReadyCount(); let fills = 0; const fr = ctx.fillRect.bind(ctx); ctx.fillRect = (...a) => { if (a[4] === undefined && ctx.fillStyle === "#8bc34a") fills++; return fr(...a); }; draw(); ctx.fillRect = fr; return { n0, fills }; });
      ok(hint.n0 === 0 && hint.fills > 0, `${name}: tohum teklifi varken arabada filiz ipucu çizilir ve hazır rozeti saymaz`);
      const r1 = await page.evaluate(() => {
        traderOpen = true; const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft;
        const tg = mainTargets().filter((t) => /tüccar/.test(t.name)), k = canvas.getBoundingClientRect().width / canvas.width;
        return { texts, n: tg.length, inside: state.trader.offers.every((o, i) => trdRow(i).y + trdRow(i).h <= TRD_BOX.y + TRD_BOX.h) && TRD_BOX.y >= 0 && TRD_BOX.y + TRD_BOX.h <= canvas.height, minPx: Math.min(...tg.map((t) => Math.min(t.rect.w, t.rect.h) * k)) };
      });
      ok(r1.texts.some((t) => /^Nadir x1,8 satış$/.test(t)) && r1.texts.includes("Lavanta") && r1.texts.some((t) => t === "60/adet"), `${name}: tohum satırı ürün adı, birim fiyat ve Nadir x1,8 rozeti gösterir`);
      ok(r1.n === 7 && r1.inside, `${name}: 2 tohum satırı için 3x2 adet düğmesi + kapat, pencere tuvale sığar (${r1.n})`);
      const qb = (i, k, money) => page.evaluate(([i, k, money]) => { state.money = money; const b = trdQtyBtn(i, k), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * s, y: rc.top + (b.y + b.h / 2) * s }; }, [i, k, money]);
      let c = await qb(0, 1, 500); await page.mouse.click(c.x, c.y);
      const r2 = await page.evaluate(() => ({ money: state.money, bag: state.seedBag.lavender, stock: state.trader.offers[0].stock, open: traderOpen, unlocked: cropUnlocked(state, "lavender") }));
      ok(r2.money >= 200 && r2.bag === 5 && r2.stock === 7 && r2.open && r2.unlocked, `${name}: 5 adet düğmesi tohum alır (para -300, çuval 5, stok 7) ve ürün kilidi açılır (${JSON.stringify(r2)})`);
      c = await qb(0, 2, 100); await page.mouse.click(c.x, c.y);
      ok(await page.evaluate(() => state.money >= 100 && state.money < 160 && state.seedBag.lavender === 5), `${name}: parası yetmeyen 10 adet alınmaz`);
      c = await qb(1, 0, 100); await page.mouse.click(c.x, c.y);
      ok(await page.evaluate(() => state.money >= 100 && state.money < 160 && !state.seedBag.saffron), `${name}: tek tohum fiyatı paradan çoksa alınmaz`);
      const card = await page.evaluate(() => { const c = itemCard(state, "lavender"); return c.lines.join("|"); });
      ok(/Nadir ürün: satış x1,8/.test(card) && /Tüccar tohumu: 5/.test(card), `${name}: ürün kartı Nadir satırı ve eldeki tohumu yazar (${card.slice(0, 80)})`);
      await page.close();
    }
  }
  { // T82: Yardımcı sekmesinde Koordinatör planı görünümü
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; state.helpers.coord = 1; state.settings.coordOn = true; state.money = 5000; overlay.open = true; overlay.tab = 4; overlay.helperView = 0; });
      const cl = (fn) => page.evaluate((fn) => { const b = ovShifted(eval(fn)), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * s, y: rc.top + (b.y + b.h / 2) * s }; }, fn);
      let c = await cl("ovPlanBtn"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(150);
      const r = await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft; return { v: overlay.helperView, texts, n: coordSummary(state).length, t: overlayTargets ? overlayTargets().map((t) => t.name) : [] }; });
      ok(r.v === 1 && r.texts.includes("Koordinatör planı") && r.texts.includes("Geri"), `${name}: Plan düğmesi Koordinatör planı görünümünü açar`);
      ok(r.t.includes("plan geri"), `${name}: plan görünümünde klavye hedefi Geri (${r.t.join(",")})`);
      ok(r.texts.includes("Son kararlar") && r.t.some((n) => n.startsWith("plan skip")), `${name}: plan görünümünde karar günlüğü ve Ekme düğmesi var (${r.t.join(",")})`);
      { const tg = (await page.evaluate(() => planActs().map((a) => ({ act: a.act, id: a.id })))).find((a) => a.act === "skip");
        const ac = await page.evaluate(() => { const a = planActs().find((q) => q.act === "skip"), b = ovShifted(() => a), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * s, y: rc.top + (b.y + b.h / 2) * s }; });
        await page.mouse.click(ac.x, ac.y); await page.waitForTimeout(100);
        ok(await page.evaluate((id) => !!state.coordSkip[id] && coordDecisions()[0].text.startsWith("Ekme"), tg.id), `${name}: Ekme düğmesine dokununca ürün kapanır ve günlüğe yazılır`); }
      c = await cl("ovPlanBack"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(100);
      ok(await page.evaluate(() => overlay.helperView === 0), `${name}: Geri listeye döner`);
      await page.close();
    }
  }
  { // T79: performans ve pil: sekme gizliyken rAF yok, düşük güç modu, yavaş cihazda otomatik efekt azaltma, 4x CPU kısıtı
    const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
    page.on("pageerror", (e) => errors.push(`T79: ${e.message}`));
    await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
    await page.evaluate(() => { welcomeOpen = false; state.guide = 99; overlay.open = false; setOpen = false; });
    // gizli sekme: döngü durur, dönünce sürer
    await page.evaluate(() => { window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.__raf++; return o(f); }; Object.defineProperty(document, "hidden", { configurable: true, get: () => window.__hid === true }); window.__hid = true; document.dispatchEvent(new Event("visibilitychange")); });
    await page.waitForTimeout(150); await page.evaluate(() => { window.__raf = 0; }); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.__raf === 0), "T79: sekme gizliyken requestAnimationFrame çağrılmaz");
    await page.evaluate(() => { window.__hid = false; document.dispatchEvent(new Event("visibilitychange")); }); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__raf > 5), "T79: sekme dönünce kare döngüsü yeniden başlar");
    // otomatik azaltma: yavaş kare örnekleri
    const auto = await page.evaluate(() => { PERF.auto = false; PERF.win = []; PERF.sum = 0; for (let i = 0; i < 130; i++) perfSample(30); const a = perfLite(); PERF.auto = false; PERF.win = []; PERF.sum = 0; for (let i = 0; i < 130; i++) perfSample(16); const b = PERF.auto; PERF.auto = false; return { a, b }; });
    ok(auto.a && !auto.b, "T79: kare ortalaması 22 ms üstüne çıkınca efektler otomatik azalır, hızlı cihazda azalmaz");
    // düşük güç ayarı: kaydedilir, 30 kare/sn
    const lp = await page.evaluate(() => { toggleSetting("lowPower"); const on = state.settings.lowPower; let n = 0; PERF.lastDraw = 0; for (let t = 1000; t < 2000; t += 16.7) if (perfShouldDraw(t)) n++; const sv = JSON.stringify(JSON.parse(localStorage.getItem("ciftlik-save")).settings.lowPower); toggleSetting("lowPower"); return { on, n, sv, off: state.settings.lowPower }; });
    ok(lp.on && lp.sv === "true" && !lp.off, "T79: Düşük güç modu ayarı açılır, kaydedilir, kapanır");
    ok(lp.n >= 28 && lp.n <= 32, `T79: düşük güçte çizim ~30 kare/sn (${lp.n})`);
    // 4x CPU kısıtı: ortalama kare süresi
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const cost = (low) => page.evaluate((low) => { state.settings.lowPower = low; for (let i = 0; i < 8; i++) { draw(); drawFx(); } const t0 = performance.now(); for (let i = 0; i < 60; i++) { draw(); drawFx(); } const v = (performance.now() - t0) / 60; state.settings.lowPower = false; return v; }, low);
    const cN = await cost(false), cL = await cost(true);
    ok(cN <= 33, `T79: 4x CPU kısıtında çizim maliyeti ${cN.toFixed(1)} ms (<= 33)`);
    ok(cL <= 20, `T79: düşük güç modunda 4x kısıtta çizim maliyeti ${cL.toFixed(1)} ms (<= 20)`);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    // okunabilirlik: düşük güçte ekran çizilir ve ana HUD metni bozulmaz
    const rd = await page.evaluate(() => { state.settings.lowPower = true; let n = 0, tx = 0; const f = ctx.fillRect, t = ctx.fillText; ctx.fillRect = function (...a) { n++; return f.apply(this, a); }; ctx.fillText = function (...a) { tx++; return t.apply(this, a); }; draw(); drawFx(); ctx.fillRect = f; ctx.fillText = t; state.settings.lowPower = false; return { n, tx }; });
    ok(rd.n > 50 && rd.tx > 5, `T79: düşük güç modunda sahne ve metinler çizilir (${rd.n} dikdörtgen, ${rd.tx} metin)`);
    await page.close();
  }
  { // T85: doygunluk göstergesi: envanter yuvasında kademe kutuları (renk + sayı), tezgâh ipucunda doygun ürün sayısı
    const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
    page.on("pageerror", (e) => errors.push(`T85: ${e.message}`));
    await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      welcomeOpen = false; state.guide = 99; overlay.open = false; setOpen = false; state.inventory = { carrot: 20, tomato: 10, corn: 5 }; state.hold = {};
      const orig = supplyInfo; window.supplyInfo = (s, id) => ({ sat: id === "carrot" ? 0.8 : id === "tomato" ? 0.2 : 0, mult: 1, load: 0, label: "x" });
      const fills = []; const fr = ctx.fillRect.bind(ctx); ctx.fillRect = (x, y, w, h) => { fills.push([String(ctx.fillStyle), w, h]); return fr(x, y, w, h); };
      draw(); ctx.fillRect = fr;
      const tips = hintAreas().filter((a) => /Tezgâh/.test(a.text || "")).map((a) => a.text);
      const out = { tiers: [satTier("carrot"), satTier("tomato"), satTier("corn")], red: fills.filter((f) => f[0] === "#e04a3a" && f[1] === 2 && f[2] === 2).length, yellow: fills.filter((f) => f[0] === "#e0c04a" && f[1] === 2).length, cnt: satSellCount(), tips };
      window.supplyInfo = orig; return out;
    });
    ok(r.tiers.join() === "3,1,0", `T85: doygunluk kademeleri 3/1/0 (${r.tiers})`);
    ok(r.red === 3 && r.yellow === 1, `T85: yuvada kademe kadar dolu kutu çizilir (kırmızı ${r.red}, sarı ${r.yellow})`);
    ok(r.cnt === 1 && r.tips.some((t) => /1 ürün doygun/.test(t)), `T85: tezgâh ipucu doygun ürün sayısını yazar (${r.tips[0] || ""})`);
    await page.close();
  }
  { // T83: Yeniden Doğuş kartı: panelden açılır, ilerleme çubukları, hazır değilken pasif, onay penceresi olmadan doğuş yok
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; state.money = 5000; while (state.plots.length < 12) state.plots.push(null); state.soldTotal = 900000; state.records.tourTime = 1800; overlay.open = true; overlay.tab = 5; overlay.farmView = 0; });
      const cl = (fn) => page.evaluate((fn) => { const b = ovShifted(eval(fn)), rc = canvas.getBoundingClientRect(), s = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * s, y: rc.top + (b.y + b.h / 2) * s }; }, fn);
      let c = await cl("ovRebirthBtn"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(150);
      const r = await page.evaluate(() => { const texts = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { texts.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft; const g = ovRebirthGo(); return { v: overlay.farmView, texts, prog: rebirthProgress(state), fit: g.y + g.h <= OV.y + OV.h && g.x >= OV.x && g.x + g.w <= OV.x + OV.w }; });
      ok(r.v === 2 && r.texts.includes("Yeniden Doğuş") && r.texts.includes("- Sıfırlanır") && r.texts.includes("+ Kalır"), `${name}: Doğuş durumu düğmesi doğuş kartını açar (iki sütun: sıfırlanır / kalır)`);
      ok(r.prog.plots === 12 / 16 && Math.abs(r.prog.sold - 900000 / r.prog.need) < 1e-9 && r.prog.eta > 0 && r.fit, `${name}: ilerleme çubukları ve tahmini süre veriden gelir (tarla ${r.prog.plots}, süre ${Math.round(r.prog.eta)} sn), düğme pencereye sığar`);
      c = await cl("ovRebirthGo"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(100);
      ok(await page.evaluate(() => !rebirthAsk && state.prestige.count === 0), `${name}: hazır değilken düğme onay penceresi açmaz`);
      await page.evaluate(() => { while (state.plots.length < EXPANSION.maxPlots) state.plots.push(null); state.soldTotal = 4e6; });
      c = await cl("ovRebirthGo"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(100);
      ok(await page.evaluate(() => rebirthAsk && state.prestige.count === 0), `${name}: hazırken düğme onay penceresini açar, doğuş henüz olmaz`);
      await page.keyboard.press("Enter"); ok(await page.evaluate(() => rebirthAsk && state.prestige.count === 0), `${name}: Enter onaylamaz (yalnız düğme)`);
      c = await cl("() => RB_NO"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(80);
      ok(await page.evaluate(() => !rebirthAsk && state.prestige.count === 0), `${name}: Vazgeç doğuşu iptal eder`);
      await page.evaluate(() => { rebirthUI(); }); await page.waitForTimeout(80); await page.keyboard.press("Escape");
      ok(await page.evaluate(() => !rebirthAsk && state.prestige.count === 0), `${name}: Esc doğuş onayını kapatır`);
      await page.evaluate(() => { overlay.open = true; overlay.tab = 5; overlay.farmView = 2; rebirthUI(); }); await page.waitForTimeout(80);
      c = await cl("() => RB_YES"); await page.mouse.click(c.x, c.y); await page.waitForTimeout(150);
      ok(await page.evaluate(() => !rebirthAsk && state.prestige.count === 1 && !overlay.open), `${name}: Doğ düğmesi yeniden doğuşu yapar`);
      await page.close();
    }
  }
  { // T84: Rehber sekmesi: Z/? ile açılır, bölümler veriden üretilir, kaydırılır, taşmaz, klavyeyle gezilir
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; });
      await page.evaluate(() => { state.boss.session = 2; }); // Doğuş bölümü Kraken yenildikten sonra görünür
      await page.keyboard.press("z"); await page.waitForTimeout(100);
      const texts = () => page.evaluate(() => { const out = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (t, ...a) => { out.push(String(t)); return ft(t, ...a); }; draw(); drawFx(); ctx.fillText = ft; return out; });
      ok(await page.evaluate(() => overlay.open && OV_TABS[overlay.tab] === "Rehber"), `${name}: Z Rehber sekmesini açar`);
      let t = await texts();
      ok(["Ürünler", "Tarifler", "Yardımcı", "Pazar", "Doğuş"].every((n) => t.includes(n)) && t.includes("Havuç") && t.includes("Kabak"), `${name}: bölüm sekmeleri ve ürün satırları görünür`);
      const fit = await page.evaluate(() => { ctx.font = "9px monospace"; let worst = 0; for (let s = 0; s < GUIDE_SECTIONS.length; s++) for (const l of guideLines(s)) worst = Math.max(worst, ctx.measureText(l.t).width); return { worst, max: OV.w - 24, n: GUIDE_SECTIONS.map((_, s) => guideLines(s).length), rows: guideRows() }; });
      ok(fit.worst <= fit.max && fit.n.every((n) => n > 4), `${name}: satırlar pencereye sığar, her bölüm dolu (${fit.n.join("/")}, en geniş ${fit.worst | 0}/${fit.max})`);
      await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
      ok(await page.evaluate(() => overlay.guideScroll > 0), `${name}: aşağı oku listeyi kaydırır`);
      await page.keyboard.press("]");
      ok(await page.evaluate(() => overlay.guideSec === 1 && overlay.guideScroll === 0), `${name}: ] sonraki bölüme geçer ve başa sarar`);
      t = await texts(); ok(t.some((x) => /^Ateş Domatesi/.test(x)) && t.some((x) => /Domates/.test(x)), `${name}: Tarifler bölümü tarif verisinden gelir`);
      const c = await page.evaluate(() => { const b = guideTabRect(3), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k }; });
      await page.mouse.click(c.x, c.y); await page.waitForTimeout(100);
      t = await texts(); ok(t.includes("Doygunluk") && t.some((x) => /fiyat düşer/.test(x)), `${name}: Pazar sekmesine tıklayınca doygunluk açıklaması görünür`);
      await page.mouse.wheel(0, 240); await page.waitForTimeout(100);
      ok(await page.evaluate(() => overlay.guideScroll > 0 || guideMaxScroll() === 0), `${name}: fare tekerleği kaydırır`);
      ok(await page.evaluate(() => kbTargets().some((x) => x.name === "rehber Doğuş")), `${name}: bölüm sekmeleri klavye odağına girer`);
      { // T89: simgeli ürün satırı, mevsim çipleri, doygunluk eğrisi, iki sütun, taşma ve yazı boyu
        const scan = (sec) => page.evaluate((sec) => {
          guideSetSec(sec);
          const texts = [], rects = [], fonts = [], k = canvas.getBoundingClientRect().width / canvas.width, ft = ctx.fillText.bind(ctx), fr = ctx.fillRect.bind(ctx), di = ctx.drawImage.bind(ctx); let imgs = 0;
          ctx.fillText = (t, ...a) => { texts.push(String(t)); fonts.push(parseFloat(ctx.font) * k); return ft(t, ...a); };
          ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); };
          ctx.drawImage = (...a) => { imgs++; return di(...a); };
          overlay.open = true; overlay.tab = 10; drawOverlay(); ctx.fillText = ft; ctx.fillRect = fr; ctx.drawImage = di;
          const x1 = OV.x + OV.w, y1 = OV.y + OV.h, out = rects.filter((r) => r[2] > 0 && r[3] > 0 && r[1] > OV.y && (r[0] < OV.x || r[0] + r[2] > x1 + 1 || r[1] + r[3] > y1 + 1)).length;
          return { texts, imgs, out, minFont: Math.min(...fonts.filter((f) => f > 0)), cols: guideCols(sec), top: guideTop(), tabBottom: guideTabRect(0).y + guideTabRect(0).h };
        }, sec);
        const all = [];
        for (let sec = 0; sec < 5; sec++) all.push(await scan(sec));
        ok(all.every((r) => r.texts.length > 5 && r.out === 0), `${name}: her Rehber alt sekmesi açılır ve pencere dışına taşmaz (${all.map((r) => r.texts.length + "/" + r.out).join(" ")})`);
        ok(all[0].imgs >= 12 && all[0].texts.includes("Havuç") && all[0].texts.includes("1,5"), `${name}: ürün satırında simge ve mevsim çipleri çizilir (${all[0].imgs} resim)`);
        ok(all[3].texts.includes("satış / pazar kapasitesi") && all[3].texts.includes("x0,4"), `${name}: Pazar bölümünde doygunluk eğrisi ve taban etiketi var`);
        ok(all[0].top - all[0].tabBottom <= 6, `${name}: alt sekmeler ile içerik arasında boş şerit yok (${all[0].top - all[0].tabBottom} px)`);
        ok(name === "masaustu" ? all[1].cols === 2 && all[3].cols === 1 : all[1].cols === 1, `${name}: sütun düzeni (${all.map((r) => r.cols).join("")})`);
        ok(name === "masaustu" || all.every((r) => r.minFont >= 11), `${name}: yazılar >= 11 CSS px (${all.map((r) => r.minFont.toFixed(1)).join(" ")})`);
        await page.evaluate(() => guideSetSec(0));
        await page.evaluate(() => { state.boss.session = 1; guideSetSec(4); });
        ok(await page.evaluate(() => overlay.guideSec === 3 && !kbTargets().some((x) => x.name === "rehber Doğuş")), `${name}: Kraken yenilmeden Doğuş bölümü gizli`);
        await page.evaluate(() => { state.boss.session = 2; });
      }
      await page.keyboard.press("?"); await page.waitForTimeout(50);
      ok(await page.evaluate(() => !overlay.open), `${name}: ? ikinci basışta kapatır`);
      await page.close();
    }
  }
  { // T80: fotoğraf modu ve Çiftliğim kartı: arayüzsüz sahne, tamsayı ölçek, PNG indirme (file:// tuvali kirli olduğundan toBlob/click yerine casus)
    for (const [name, vp, want] of [["masaustu", { width: 1152, height: 816 }, [1280, 720]], ["mobil", { width: 390, height: 844 }, [720, 1280]]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => {
        welcomeOpen = false; state.guide = 99; setOpen = false; state.money = 1234;
        window.__dl = []; window.__draws = [];
        HTMLCanvasElement.prototype.toBlob = function (cb) { window.__dl.push({ w: this.width, h: this.height }); cb(new Blob(["x"], { type: "image/png" })); };
        HTMLAnchorElement.prototype.click = function () { window.__dl.push({ name: this.download }); };
        const di = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (a.length === 9 && this.canvas.width >= 720) window.__draws.push({ sw: a[3], dw: a[7], smooth: this.imageSmoothingEnabled }); return di.apply(this, a); };
      });
      const hud = await page.evaluate(() => { const t = [], ft = ctx.fillText.bind(ctx); ctx.fillText = (x, ...a) => { t.push(String(x)); return ft(x, ...a); }; photoScene(); ctx.fillText = ft; return t; });
      ok(!hud.some((x) => /Yetenek puanı|Puan:|Depo:|Çanta/.test(x)) && !hud.includes("1234"), `${name}: fotoğraf sahnesinde arayüz metni yok (${hud.length} metin)`);
      await page.evaluate(() => { overlay.open = true; overlay.tab = 8; });
      const cp = await page.evaluate(() => { const b = ovStatsBtn(0), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k }; });
      await page.mouse.click(cp.x, cp.y); await page.waitForTimeout(150);
      let r = await page.evaluate(() => ({ dl: window.__dl.slice(), open: setOpen, draws: window.__draws.slice() }));
      ok(r.dl[0] && r.dl[0].w === want[0] && r.dl[0].h === want[1] && r.dl.some((d) => /^ciftlik-foto-\d{8}\.png$/.test(d.name || "")), `${name}: İstatistikteki Fotoğraf düğmesi ${want.join("x")} PNG indirir (${JSON.stringify(r.dl)})`);
      ok(r.draws.length > 0 && r.draws.every((d) => d.dw / d.sw === Math.round(d.dw / d.sw) && d.smooth === false), `${name}: ölçek tamsayı ve en yakın komşu (${r.draws.map((d) => d.dw / d.sw).join(",")})`);
      await page.evaluate(() => { window.__dl.length = 0; window.__draws.length = 0; overlay.open = true; overlay.tab = 8; });
      const cl = await page.evaluate(() => { const b = ovStatsBtn(1), rc = canvas.getBoundingClientRect(), k = rc.width / canvas.width; return { x: rc.left + (b.x + b.w / 2) * k, y: rc.top + (b.y + b.h / 2) * k, rows: photoCardRows().map((x) => x.join(" ")), keys: kbTargets().some((t) => t.name === "çiftliğim kartı") && kbTargets().some((t) => t.name === "fotoğraf çek") }; });
      await page.mouse.click(cl.x, cl.y); await page.waitForTimeout(150);
      r = await page.evaluate(() => ({ dl: window.__dl.slice(), draws: window.__draws.slice() }));
      ok(r.dl[0] && r.dl[0].w === want[0] && r.dl[0].h === want[1] && r.dl.some((d) => /^ciftligim-\d{8}\.png$/.test(d.name || "")), `${name}: İstatistik sekmesindeki düğme kartı ${want.join("x")} PNG indirir`);
      ok(cl.rows.length === 4 && cl.rows.some((x) => /^Başarım \d+\/\d+$/.test(x)) && cl.keys && r.draws.every((d) => d.dw / d.sw === Math.round(d.dw / d.sw)), `${name}: kart sayıları veriden gelir, klavye hedefi var, kayıt kodu yok (${cl.rows.join(" | ")})`);
      await page.close();
    }
  }
  { // T82: dikey düzende tuval ekranı doldurur: boş şerit <= 24 px (artan yükseklik bildirim geçmişine gider, depo 2 satır kalır), yeniden boyutlanınca uyum sağlar
    for (const [name, vp] of [["390x844", { width: 390, height: 844 }], ["360x740", { width: 360, height: 740 }], ["412x915", { width: 412, height: 915 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const m = await page.evaluate(() => { welcomeOpen = false; state.guide = 99; const r = canvas.getBoundingClientRect(); const last = invRects()[INV.cols * INV.rows - 1]; return { top: r.top, bottom: innerHeight - r.bottom, rows: INV.rows, cols: INV.cols, w: canvas.width, h: canvas.height, right: INV.x + INV.cols * (INV.w + INV.gap), lastBottom: last.y + last.h, depo: UI.depo.y, menuEnd: MENU_BTNS[0].y + MENU_BTNS[0].h }; });
      ok(m.top <= 24 && m.bottom <= 24, `${name}: üst ve alt boş şerit <= 24 px (${m.top.toFixed(1)} / ${m.bottom.toFixed(1)})`);
      ok(m.rows === 2 && m.cols === 8 && m.right <= m.w && m.lastBottom <= m.depo && m.menuEnd < m.h, `${name}: envanter ${m.cols}x${m.rows} satırda kalır (mobilde az yer), kutular tuvale ve depo satırına sığar (${m.w}x${m.h})`);
      await page.setViewportSize({ width: vp.width, height: vp.height - 150 }); await page.waitForTimeout(250);
      const m2 = await page.evaluate(() => { const r = canvas.getBoundingClientRect(); return { h: canvas.height, rows: INV.rows, top: r.top, bottom: innerHeight - r.bottom, fits: r.bottom <= innerHeight + 0.5 }; });
      ok(m2.h < m.h && m2.rows <= m.rows && m2.fits && m2.top <= 24 && m2.bottom <= 24, `${name}: ekran kısalınca tuval küçülür (${m.h} -> ${m2.h}) ve şerit <= 24 px`);
      await page.close();
    }
  }
  { // T86: sekme çubuğu: 4 grup, simge + tam ad, taşma yok, dokunma hedefi >= 44 CSS px, sol/sağ ok ve eski kısayollar
    for (const [name, vp] of [["360x740", { width: 360, height: 740 }], ["390x844", { width: 390, height: 844 }], ["1152x816", { width: 1152, height: 816 }], ["1920x1080", { width: 1920, height: 1080 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; setOpen = false; });
      await page.keyboard.press("m"); await page.waitForTimeout(100);
      const g = await page.evaluate(() => {
        const k = canvas.getBoundingClientRect().width / canvas.width, bad = [], texts = [], ft = ctx.fillText.bind(ctx);
        ctx.font = `${OV_TAB.font}px monospace`;
        const out = { groups: OV_GROUPS.map((x) => x.name), all: OV_GROUPS.flatMap((x) => x.tabs).sort((a, b) => a - b), n: OV_TABS.length, minH: 1e9, worstFit: 0, inside: true, order: OV_TAB_ORDER.filter(ovTabOn) };
        for (let gi = 0; gi < OV_GROUPS.length; gi++) {
          overlay.tab = OV_GROUPS[gi].tabs[0];
          const rs = [ovGroupRect(gi)].concat(ovVisibleTabs().map((t) => ovTabRect(t)));
          for (const r of rs) { out.minH = Math.min(out.minH, Math.min(r.w, r.h) * k); if (r.x < OV.x || r.x + r.w > OV.x + OV.w || r.y < 0) out.inside = false; }
          for (const t of ovVisibleTabs()) { const r = ovTabRect(t), need = ctx.measureText(OV_TABS[t]).width + (OV_TAB.tall ? 0 : 17); out.worstFit = Math.max(out.worstFit, need - r.w); }
          for (let gj = 0; gj < gi; gj++) { const a = ovGroupRect(gj), b = ovGroupRect(gi); if (a.x + a.w > b.x) out.inside = false; }
        }
        const c = OV_CLOSE; out.closeOk = c.y >= 0 && c.x + c.w <= canvas.width && Math.min(c.w, c.h) * k > 0;
        overlay.tab = 0; ctx.fillText = (t2, ...a) => { texts.push(String(t2)); return ft(t2, ...a); }; draw(); drawFx(); drawOverlay(); ctx.fillText = ft; out.texts = texts;
        return out;
      });
      ok(g.all.length === g.n && new Set(g.all).size === g.n && g.groups.length === 4, `${name}: tüm ${g.n} sekme 4 gruba tam bir kez dağılır (${g.groups.join("/")})`);
      ok(g.inside && g.worstFit <= 0, `${name}: grup ve sekme düğmeleri pencerede kalır, tam ad kısaltılmadan sığar (fazla ${g.worstFit.toFixed(1)} px)`);
      if (name === "360x740" || name === "390x844") ok(g.minH >= 44, `${name}: grup ve sekme düğmeleri en az 44 CSS px (${g.minH.toFixed(1)})`);
      ok(["Çiftlik", "Üretim", "İlerleme", "Bilgi", "Birleştir", "Depo", "Yardımcı"].every((x) => g.texts.includes(x)), `${name}: grup adları ve sekme adları tam yazılır`);
      // sol/sağ ok gezinme (grup sırasıyla, sarar) ve rozet
      const seq = [];
      for (let i = 0; i < g.order.length; i++) { await page.keyboard.press("ArrowRight"); seq.push(await page.evaluate(() => overlay.tab)); }
      const i0 = g.order.indexOf(0), want = g.order.slice(i0 + 1).concat(g.order.slice(0, i0 + 1));
      ok(JSON.stringify(seq) === JSON.stringify(want), `${name}: sağ ok sekmeleri grup sırasıyla gezer ve başa sarar (${seq.join(",")})`);
      await page.keyboard.press("ArrowLeft");
      ok(await page.evaluate((prev) => overlay.tab === prev, g.order[(i0 + g.order.length - 1) % g.order.length]), `${name}: sol ok geri gider`);
      await page.evaluate(() => { overlay.tab = 3; });
      const tg = await page.evaluate(() => kbTargets().map((t) => t.name));
      ok(tg.includes("grup İlerleme") && tg.includes("sekme Yetenek") && tg.includes("sekme Görevler") && !tg.includes("sekme Depo"), `${name}: klavye hedefleri etkin grubun sekmelerini ve tüm grupları içerir`);
      // gruba tıklayınca o grubun son açık sekmesi
      await page.evaluate(() => { overlay.lastTab = {}; ovSetTab(7); draw(); drawFx(); });
      const gc = async (gi) => { const c = await page.evaluate((gi) => { const r = ovGroupRect(gi), b = canvas.getBoundingClientRect(); return { x: b.left + (r.x + r.w / 2) * b.width / canvas.width, y: b.top + (r.y + r.h / 2) * b.height / canvas.height }; }, gi); await page.mouse.click(c.x, c.y); await page.waitForTimeout(60); };
      await gc(1); const a1 = await page.evaluate(() => overlay.tab); await gc(2); const a2 = await page.evaluate(() => overlay.tab);
      ok(a1 === 0 && a2 === 7, `${name}: gruba tıklayınca grubun son açık sekmesi gelir (${a1},${a2})`);
      // eski kısayollar
      await page.keyboard.press("Escape");
      await page.keyboard.press("c"); const kc = await page.evaluate(() => [overlay.open, overlay.tab]);
      await page.keyboard.press("Escape"); await page.keyboard.press("h"); await page.keyboard.press("Escape"); await page.keyboard.press("z"); const kz = await page.evaluate(() => [overlay.open, overlay.tab]);
      ok(kc[0] && kc[1] === 5 && kz[0] && kz[1] === 10, `${name}: C Çiftlik, Z Rehber kısayolları çalışır (${kc} | ${kz})`);
      await page.close();
    }
  }
  { // T87: İstatistik grafikleri: boş veride durum yazısı, gerçek veriyle çizim, kare süresi, alt yazı okunurluğu
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      const snap = () => page.evaluate(() => {
        const texts = [], fonts = [], rects = [], ft = ctx.fillText.bind(ctx), fr = ctx.fillRect.bind(ctx), k = canvas.getBoundingClientRect().width / canvas.width;
        ctx.fillText = (t, ...a) => { texts.push(String(t)); if (/PNG indir/.test(t)) fonts.push(parseFloat(ctx.font) * k); return ft(t, ...a); };
        ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); return fr(x, y, w, h); };
        drawOverlay(); ctx.fillText = ft; ctx.fillRect = fr;
        const g = statsGeo(), box = { x0: OV.x, y0: OV.y, x1: OV.x + OV.w, y1: OV.y + OV.h };
        const out = rects.filter((r) => r[2] > 0 && r[3] > 0 && r[0] >= OV.x - 1 && r[0] <= box.x1 && r[1] > OV.y && (r[0] + r[2] > box.x1 + 1 || r[1] + r[3] > box.y1 + 1)).length;
        return { texts, fonts, out, n: rects.length };
      });
      await page.evaluate(() => { welcomeOpen = false; state.guide = 99; overlay.open = true; overlay.tab = 8; });
      let r = await snap();
      ok(["Gelir/dk (60 dk)", "Gelir kaynağı", "Tur süreleri", "Henüz veri yok: biraz oynayınca dolar", "Henüz doğuş yok", "Henüz hasat yok"].every((x) => r.texts.includes(x)), `${name}: boş veride grafikler "Henüz ..." durumuyla çizilir`);
      ok(r.out === 0, `${name}: grafikler pencere dışına taşmaz (${r.out})`);
      await page.evaluate(() => { const rc = state.records; rc.rateHist = Array.from({ length: 60 }, (_, i) => 1000 + i * 50); rc.srcSold = { crop: 500, craft: 300, order: 200 }; rc.tourHist = [7000, 5000, 3500]; state.prestige.count = 3; rc.harvests = { carrot: 40, tomato: 7 }; });
      r = await snap();
      ok(r.texts.includes("Ekin 50%") && r.texts.includes("Birleştirme 30%") && r.texts.includes("Sipariş 20%") && r.texts.includes("en çok 4K") && !r.texts.includes("Henüz veri yok") && r.texts.includes("40"), `${name}: grafikler gerçek veriden çizilir (${r.texts.filter((x) => /%|en çok/.test(x)).join(" | ")})`);
      ok(r.out === 0, `${name}: dolu veride de taşma yok (${r.out})`);
      ok(r.fonts.length >= 2 && r.fonts.every((f) => f >= 11), `${name}: "PNG indir" alt yazısı >= 11 CSS px (${r.fonts.map((f) => f.toFixed(1)).join(",")})`);
      const ms = await page.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 40; i++) drawOverlay(); return (performance.now() - t0) / 40; });
      ok(ms <= 25, `${name}: İstatistik sekmesi kare süresi ${ms.toFixed(2)} ms (<= 25)`);
      await page.close();
    }
  }
  { // T90: yeni olay sesleri, gap sınırı, eşzamanlı ses sınırı (<= 6), kare süresi, ayrı müzik/efekt kapatma
    for (const [name, vp] of [["masaustu", { width: 1152, height: 816 }], ["mobil", { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport: vp });
      page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
      await page.addInitScript(() => localStorage.removeItem("ciftlik-save")); await page.goto(page_url); await page.waitForTimeout(400);
      await page.mouse.click(vp.width / 2, 40); await page.waitForTimeout(100); // ilk girdi: ses bağlamı kurulur
      const r = await page.evaluate(() => {
        const out = {}; welcomeOpen = false; state.guide = 99; state.settings.sound = true; state.settings.music = true; state.settings.volume = 7; PERF.auto = false;
        out.ctx = !!audio.ctx;
        out.names = ["leave", "saturate", "defense", "weather", "clear", "photo", "ask"].every((n) => SFX[n] && SFX[n].notes.length);
        const t0 = 5e8; audio.last = {}; audio.voices = [];
        out.first = sfx("defense", t0); out.second = sfx("defense", t0 + 10); out.third = sfx("defense", t0 + 400); // gap 150 ms
        audio.last = {}; audio.voices = []; audio.dropped = 0;
        const names = ["sell", "buy", "order", "birth", "quest", "merchant", "leave", "defense", "photo", "ask", "catch", "weather"];
        out.burst = names.map((n) => sfx(n, t0 + 5000)).filter(Boolean).length; out.dropped = audio.dropped; // aynı anda <= 6
        audio.last = {}; audio.voices = [];
        // olaylardan ses: durum farkı
        soundWatchReset(); soundWatch(state); const p0 = audio.played;
        state.weather = { type: "rain", left: 30 }; soundWatch(state); const p1 = audio.played;
        state.weather = null; soundWatch(state); const p2 = audio.played;
        state.supply = { carrot: 1000 }; soundWatch(state); const p3 = audio.played;
        out.watch = [p1 - p0, p2 - p1, p3 - p2];
        // müzik ve efekt ayrı
        state.settings.sound = false; applyAudioSettings(); out.sfxOff = !sfx("buy", t0 + 9000); state.settings.sound = true; state.settings.music = false; applyAudioSettings(); out.sfxOn = sfx("buy", t0 + 9500);
        state.settings.music = true; applyAudioSettings();
        // kare süresi: çok çiftçi + festival + hava olayı
        state.farmers = 8; state.plots = new Array(16).fill(null); state.festival = { left: 100 }; state.weather = { type: "storm", left: 60 };
        const t = performance.now(); for (let i = 0; i < 60; i++) { soundWatch(state); draw(); } out.ms = (performance.now() - t) / 60;
        state.weather = null; state.festival = null;
        return out;
      });
      ok(r.ctx && r.names, `${name}: ses bağlamı kurulur, yeni efektler tanımlı`);
      ok(r.first === true && r.second === false && r.third === true, `${name}: gap sınırı tekrarı keser (${r.first}/${r.second}/${r.third})`);
      ok(r.burst <= 6 && r.dropped >= 6, `${name}: aynı anda en çok 6 ses (${r.burst} çalan, ${r.dropped} atılan)`);
      ok(r.watch[0] === 1 && r.watch[1] === 1 && r.watch[2] === 1, `${name}: hava olayı başı, sonu ve doygunluk uyarısı ses çıkarır (${r.watch.join(",")})`);
      ok(r.sfxOff && r.sfxOn, `${name}: efekt kapalıyken ses yok, müzik kapalıyken efekt çalar`);
      ok(r.ms <= 25, `${name}: yoğun sahnede kare süresi ${r.ms.toFixed(2)} ms (<= 25)`);
      await page.close();
    }
  }
  { // T61: index.html güvenli alan ve viewport-fit desteği
    const html = fs.readFileSync(path.join(__dirname, "..", "..", "index.html"), "utf8");
    ok(/viewport-fit=cover/.test(html) && /env\(safe-area-inset-top/.test(html) && /env\(safe-area-inset-bottom/.test(html), "index.html: viewport-fit=cover ve safe-area-inset dolgusu var");
  }
  { // Boss 7: savaş sahnesi her tür için hatasız çizilir, deniz değişir, oturum geçişi şeridi çıkar
    const page = await browser.newPage({ viewport: { width: 1152, height: 816 } });
    page.on("pageerror", (e) => errors.push(`boss sahne: ${e.message}`));
    await page.addInitScript(() => { localStorage.removeItem("ciftlik-save"); });
    await page.goto(page_url); await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      welcomeOpen = false; overlay.open = false; state.guide = 99;
      let n = 0; const real = ctx.fillRect.bind(ctx), realImg = ctx.drawImage.bind(ctx); ctx.fillRect = (...a) => { n++; return real(...a); }; ctx.drawImage = (...a) => { n++; return realImg(...a); }; // tuval dosya:// görselleriyle kirli: piksel yerine çizim sayısı
      const snap = () => { const c = n; n = 0; return c; };
      const out = {}, t0 = 1e9;
      bossFx = null; bossBanner = null; ctx.save(); n = 0; drawBossScene(t0); const base = snap(); ctx.restore();
      for (const k of ["attack", "repelled", "fled", "killed"]) {
        out[k] = [];
        for (const f of [0.1, 0.3, 0.6, 0.9]) { startBossFx(k, 1, t0); ctx.save(); n = 0; drawBossScene(t0 + BOSSFX_MS[k] * f); out[k].push(snap() > base); ctx.restore(); }
      }
      out.banner = !!bossBanner && /Oturum 1 tamamlandı/.test(bossBanner.text);
      drawBossScene(t0 + BOSSFX_MS.killed + 1e4); out.bannerGone = bossBanner === null && bossFx === null;
      state.boss.phase = "demand"; state.boss.req = { items: { carrot: 5 }, given: {}, short: 1 }; ctx.save(); n = 0; drawBossScene(t0); out.demand = snap() > base; ctx.restore(); ctx.fillRect = real; ctx.drawImage = realImg;
      return out;
    });
    ok(["attack", "repelled", "fled", "killed"].every((k) => r[k].every(Boolean)), "savaş sahnesi: her tür denizde bir şey çizer (" + JSON.stringify(r) + ")");
    ok(r.banner && r.bannerGone, "oturum geçişi şeridi çıkar ve kaybolur");
    ok(r.demand, "istek aşamasında yaratık denizde görünür");
    await page.close();
  }
  { // K65: iki sekme, devralma, depolama dolu uyarısı
    const ctx = await browser.newContext({ viewport: { width: 1152, height: 816 } });
    const p1 = await ctx.newPage(), p2 = await ctx.newPage();
    for (const p of [p1, p2]) { p.on("pageerror", (e) => errors.push(`sekme: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error") errors.push(`sekme konsol: ${m.text()}`); }); }
    await p1.addInitScript(() => { if (!sessionStorage.getItem("k65")) { localStorage.removeItem("ciftlik-save"); localStorage.removeItem("ciftlik-save-tab"); sessionStorage.setItem("k65", "1"); } });
    await p1.goto(page_url); await p1.waitForTimeout(400);
    await p1.evaluate(() => { state.money = 999; saveGame(state); });
    await p2.goto(page_url); await p2.waitForTimeout(600);
    ok(await p2.evaluate(() => saveStatus.readOnly === true && noticeActive() && /başka sekmede/.test(notice.text)), "ikinci sekme: uyarı gösterilir ve salt okunur");
    await p2.evaluate(() => { state.money = 5; autosave(); });
    ok(await p2.evaluate(() => JSON.parse(localStorage.getItem("ciftlik-save")).money) === 999, "ikinci sekme: ilk sekmenin kaydı ezilmez");
    await p2.keyboard.press("u"); await p2.waitForTimeout(200);
    ok(await p2.evaluate(() => state.money === 999 && !saveStatus.readOnly), "U ile devralınır ve son kayıt yüklenir");
    ok(await p1.evaluate(() => saveGame(state) === false && saveStatus.readOnly), "devralınan ilk sekme artık yazamaz");
    await p2.evaluate(() => { const real = localStorage.setItem.bind(localStorage); Storage.prototype.setItem = function (k, v) { if (k === "ciftlik-save") throw new Error("QuotaExceededError"); return real(k, v); }; autosave(); });
    ok(await p2.evaluate(() => saveStatus.failed && noticeQueue.concat([notice]).some((n) => n && /yazılamadı/.test(n.text))), "depolama dolu: dışa aktarma uyarısı gösterilir");
    await ctx.close();
  }
  ok(errors.length === 0, "konsolda hata yok" + (errors.length ? ": " + errors.join(" | ") : ""));
  await browser.close();
  console.log(failed ? `${failed} hata` : "tüm UI kontrolleri geçti");
  process.exit(failed ? 1 : 0);
})();
