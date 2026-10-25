// T66: ilk 10 dakika öğreticisi (mantık). 6 adım; her adımın bitişi oyun durumundan türer (hizmet eden kayıt: state.tutorial = { step, done, manual }).
// Görsel (vurgu, ok, kart) fx.js'te. Elle kip ("Öğreticiyi tekrarla"): koşullar zaten sağlandığı için adımlar "İleri" ile geçilir.
const TUTORIAL_STEPS = [
  { id: "plant", name: "Ekim", done: (s) => s.plots.some((p) => p) || s.harvests > 0 },
  { id: "harvest", name: "Hasat", done: (s) => s.harvests >= 1 },
  { id: "sell", name: "Satış", done: (s) => s.soldTotal > 0 },
  { id: "farmer", name: "Çiftçi", done: (s) => s.farmers >= 1 },
  { id: "plot", name: "Tarla", done: (s) => s.plots.length > EXPANSION.startPlots },
  { id: "order", name: "Sipariş", done: (s) => s.stats.orders >= 1 },
];
// Tüm metin rehberi bitmişse (ya da testlerde guide = 99) öğretici çıkmaz
const tutorialActive = (s) => !!s.tutorial && !s.tutorial.done && s.guide < GUIDE.length;
// Koşullar sağlandıkça ilerler (elle kipte ilerlemez); ilerlenen adım sayısını döndürür
function tutorialTick(s) {
  if (!tutorialActive(s) || s.tutorial.manual) return 0;
  let n = 0;
  while (s.tutorial.step < TUTORIAL_STEPS.length && TUTORIAL_STEPS[s.tutorial.step].done(s)) { s.tutorial.step++; n++; }
  if (s.tutorial.step >= TUTORIAL_STEPS.length) s.tutorial.done = true;
  return n;
}
function tutorialNext(s) { if (!tutorialActive(s)) return; s.tutorial.step++; if (s.tutorial.step >= TUTORIAL_STEPS.length) s.tutorial.done = true; }
function tutorialSkip(s) { if (s.tutorial) s.tutorial.done = true; }
function tutorialRestart(s) { s.tutorial = { step: 0, done: false, manual: true }; }
for (const st of TUTORIAL_STEPS) yerel(st, "ogr.step." + st.id, { name: "" }); // K72
