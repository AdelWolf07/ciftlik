// T99: ilk 10 dakika: sistemler açıldıkça tek seferlik kısa ipucu (tüccar, hava/önlem, doygunluk, ilk çiftçi, bahçe ağacı). Yalnız arayüz; kayda yazılmaz.
// Görülenler ayrı localStorage anahtarında tutulur (oyun kaydı göç sürümü artmaz). Otomasyon tarayıcılarında (navigator.webdriver) çıkmaz: ekran karşılaştırmaları
// ve testler sabit kalsın; testler HINTS.force ile açar.
const HINTS = {
  key: "ciftlik-ipuclari", force: false, seen: null,
  list: [
    { id: "surukle", when: () => state.harvests >= 5, text: () => (LAYOUT.mode === "tall" ? "İpucu: Parmağını tarlaların üzerinde sürükleyerek toplu ekim ve hasat yapabilirsin" : "İpucu: Fareyi basılı tutup tarlalarda sürükleyerek (veya Q / Shift+Q ile) toplu hasat/ekim yapabilirsin") },
    { id: "tuccar", when: () => traderPresent(), text: () => `Gezgin tüccar geldi! Kampına ${tapWord()}: ürün sat, tohum al` },
    { id: "hava", when: () => !!state.weather, text: "Hava olayı! Önlem sekmesinden ürünlerini koruyabilirsin" },
    { id: "doygunluk", when: () => depoIds().some((id) => (state.inventory[id] || 0) > 0 && satTier(id) >= 2), text: "Bir ürün doydu: fiyatı düşer. Depoda beklet ya da başka ürün sat" },
    { id: "yardimci", when: () => helperCount(state, "farmer") === 0 && state.money >= helperCost(state, "farmer"), text: "Yardımcı sekmesinde çiftçi tutabilirsin: tarlayı senin yerine toplar ve eker" },
    { id: "kovan", when: () => state.hives === 0 && henCost(state) === Infinity && state.money >= hiveCost(state), text: () => `Kümes doldu! Kümese ${tapWord()}: kovan alabilirsin, ilkbahar ve yazın bal verir` },
    { id: "ahir", when: () => !state.barn && state.hives > 0 && state.money >= BARN.barnCost, text: () => `Ahır alınabilir! Ahıra ${tapWord()}: inekler depodaki mısırla beslenir, süt verir` },
    { id: "koyun", when: () => state.barn && cowCost(state) === Infinity && state.sheep === 0 && state.money >= penCost(state), text: () => `Ahır doldu! Ahıra ${tapWord()}: koyun alabilirsin, kırkım mevsiminde yün verir` },
    { id: "koordinator", when: () => helperCount(state, "coord") === 0 && state.money >= helperCost(state, "coord"), text: "Yardımcı sekmesinde Koordinatör tutabilirsin: sipariş, yem ve teslimleri senin yerine yönetir" },
    { id: "melezlik", when: () => factoryInfo(state, "lab").canBuy, text: "Üretim penceresinden Melezlik'i alabilirsin: iki tohumu karıştırıp yeni ekin keşfedersin" },
    { id: "maden", when: () => CONFIG.mineEnabled && state.village.ore >= VILLAGE.toolOre && state.village.wood >= VILLAGE.toolWood && state.village.tool === 0, text: "Maden köyünde cevher ve odun birikti! Maden simgesine bas: demirci alet yapar, her alet satışına bonus verir" },
    { id: "dogus", when: () => canRebirth(state), text: "Yeniden doğuşa hazırsın! Çiftlik sekmesinden sıfırdan başla, Altın Tohum kazan" },
    { id: "agac", when: () => state.money >= ORCHARD.trees[0].cost, text: "Bahçe sekmesinde meyve ağacı alabilirsin: yıllarca ürün verir" },
  ],
};
function hintsLoad() {
  if (HINTS.seen) return HINTS.seen;
  try { HINTS.seen = new Set(JSON.parse(localStorage.getItem(HINTS.key) || "[]")); } catch (e) { HINTS.seen = new Set(); }
  return HINTS.seen;
}
function hintsSave() { try { localStorage.setItem(HINTS.key, JSON.stringify([...HINTS.seen])); } catch (e) { /* depolama kapalı: bu oturumda bir kez gösterilir */ } }
function hintsTick() {
  if (!HINTS.force && typeof navigator !== "undefined" && navigator.webdriver) return null;
  if (overlay.open || setOpen || achOpen || ordOpen || awayReport || tutorialActive(state) || noticeActive() || (typeof welcomeShown === "function" && welcomeShown())) return null;
  if (state.guide < 4) return null; // ilk 4 rehber adımı (ek, hasat, depo, çiftçi) bitince sistem ipuçları açılır
  const seen = hintsLoad();
  for (const h of HINTS.list) {
    if (seen.has(h.id) || !h.when()) continue;
    seen.add(h.id); hintsSave(); notify(typeof h.text === "function" ? h.text() : h.text, 5000); return h.id;
  }
  return null;
}
