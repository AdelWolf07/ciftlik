// T79: performans ve pil. Kare süresi kayan ortalaması 22 ms'yi aşarsa efektler kalıcı olarak azaltılır (bir kez bildirilir);
// "Düşük güç modu" ayarı bunu elle açar (30 kare/sn, sade efekt). Sekme gizliyken kare döngüsü durur.
const PERF = { slow: 22, window: 120, lowFps: 30, win: [], sum: 0, auto: false, lastDraw: 0 };
const perfLite = () => PERF.auto || !!(typeof state !== "undefined" && state.settings && state.settings.lowPower);
const perfLow = () => !!(typeof state !== "undefined" && state.settings && state.settings.lowPower);
function perfSample(ms) { // ms: iki kare arası süre; sekme dönüşü gibi sıçramalar (>250 ms) sayılmaz
  if (ms > 250 || PERF.auto) return;
  PERF.win.push(ms); PERF.sum += ms;
  if (PERF.win.length > PERF.window) PERF.sum -= PERF.win.shift();
  if (PERF.win.length >= PERF.window && PERF.sum / PERF.win.length > PERF.slow) {
    PERF.auto = true;
    if (typeof notify === "function") notify("Yavaş cihaz: efektler azaltıldı");
  }
}
// Düşük güçte çizim 30 kare/sn'ye iner (güncelleme her karede sürer); true = bu karede çiz
function perfShouldDraw(now) {
  if (perfLow() && now - PERF.lastDraw < 1000 / PERF.lowFps - 2) return false;
  PERF.lastDraw = now;
  return true;
}
