// T107: Hedef zinciri arayüzü. Veri kaynağı: K95'in goalChainSteps(state) işlevi varsa o; yoksa gerçek sayaçlardan türeyen geçici zincir (ödülsüz).
// Sözleşme: goalChainSteps(state) -> [{ id, name, desc, progress (0..1), done (bool), reward (metin, isteğe bağlı) }] (sıralı)
const CHAIN_PLACEHOLDER = [
  { id: "p_harvest1", name: "İlk hasat", desc: "Bir ürün hasat et", f: (s) => s.harvests / 1 },
  { id: "p_sell1", name: "İlk satış", desc: "Ürünlerini sat", f: (s) => s.soldTotal / 100 },
  { id: "p_harvest10", name: "10 hasat", desc: "Toplam 10 hasat", f: (s) => s.harvests / 10 },
  { id: "p_farmer1", name: "İlk çiftçi", desc: "Bir çiftçi tut", f: (s) => s.farmers / 1 },
  { id: "p_plots6", name: "6 tarla", desc: "Tarla sayısını 6 yap", f: (s) => s.plots.length / 6 },
  { id: "p_hen1", name: "İlk tavuk", desc: "Kümese tavuk al", f: (s) => s.hens / 1 },
  { id: "p_sell5k", name: "5K satış", desc: "Toplam 5.000 satış yap", f: (s) => s.soldTotal / 5000 },
  { id: "p_harvest100", name: "100 hasat", desc: "Toplam 100 hasat", f: (s) => s.harvests / 100 },
  { id: "p_plots12", name: "12 tarla", desc: "Tarla sayısını 12 yap", f: (s) => s.plots.length / 12 },
  { id: "p_sell100k", name: "100K satış", desc: "Toplam 100.000 satış yap", f: (s) => s.soldTotal / 100000 },
];
function chainSteps(st) {
  if (typeof goalChainSteps === "function") return goalChainSteps(st);
  return CHAIN_PLACEHOLDER.map((c) => { const p = Math.max(0, Math.min(1, c.f(st))); return { id: c.id, name: c.name, desc: c.desc, progress: p, done: p >= 1, reward: "" }; });
}
// Geçerli hedef: bitmemişler arasında ilerlemesi en yüksek olan (eşitse listede önce gelen). Liste zamansal sıralı olmadığından "ilk bitmemiş" tek zor hedefe (ör. sipariş) takılıp şeridi dakikalarca değiştirmiyordu.
const chainCurrent = (st) => {
  const list = chainSteps(st); let i = -1;
  list.forEach((x, k) => { if (!x.done && (i < 0 || x.progress > list[i].progress)) i = k; });
  return i < 0 ? null : { step: list[i], index: i, total: list.length, done: i };
};
// kutlama: yeni tamamlanan adım şeritte 2,4 sn "tamam" gösterir, sonra yeni hedef sağdan kayarak gelir (hareketi azalt / düşük güç: kayma yok)
const chainFx = { seen: null, flash: null, slide: 0 };
function chainTick(dt) {
  const list = chainSteps(state), done = new Set(list.filter((x) => x.done).map((x) => x.id));
  if (chainFx.seen === null) { chainFx.seen = done; return; } // yükleme: eski adımlar kutlanmaz
  const fresh = list.filter((x) => x.done && !chainFx.seen.has(x.id));
  if (fresh.length) { // birden çok adım aynı anda biterse tek kutlama
    fresh.forEach((x) => chainFx.seen.add(x.id));
    const last = fresh[fresh.length - 1];
    chainFx.flash = { name: fresh.length > 1 ? `${fresh.length} hedef` : last.name, reward: fresh.length > 1 ? "" : last.reward || "", t: 2.4 }; chainFx.slide = 0.45;
    sfx("quest", performance.now()); if (!reducedMotion()) addFloater(canvas.width / 2, 60, "Hedef tamam: " + chainFx.flash.name, "#8bc34a");
  }
  if (chainFx.flash) { chainFx.flash.t -= dt; if (chainFx.flash.t <= 0) chainFx.flash = null; }
  else if (chainFx.slide > 0) chainFx.slide = Math.max(0, chainFx.slide - dt);
}
const chainAnimated = () => !reducedMotion() && !perfLite();
