// T53: gün ışığı katmanı (yalnız görsel; oyun mantığına ve kayıt biçimine dokunmaz).
// Gün saati seasonClock'tan türer: her mevsim bir gündür ve şafakla başlar (kayıtta ek alan yok, çevrimdışı geçen süre de doğru yansır).
// Renkler paletten (assets/palette.json) alınır; ara tonlar iki palet renginin karışımıdır. Ayarlar > "Gün ışığı efekti" kapatır.
const LIGHT_PAL = { pinkLight: "#ffd1e0", pumpkinLight: "#f59a4a", magicDark: "#5b3a99", shirtDark: "#2b4d85", outline: "#2b1d14", corn: "#f4d03f", cornLight: "#fbe88a", silverDark: "#6f8499", ice: "#8fc1e3" };
// [gün oranı, palet adı, saydamlık]: şafak pembe, öğlen yok, akşam turuncu, alacakaranlık mor, gece mavi (en çok 0,38: yazı okunur kalır)
const LIGHT_KEYS = [[0, "pinkLight", 0.1], [0.1, "pinkLight", 0], [0.55, "pinkLight", 0], [0.65, "pumpkinLight", 0.12], [0.75, "magicDark", 0.26], [0.85, "shirtDark", 0.38], [0.95, "shirtDark", 0.34], [1, "pinkLight", 0.1]];
const LIGHT_MAX_ALPHA = 0.38, RAIN_DIM = 0.12;
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const dayPhase = (st) => (st.seasonClock % CONFIG.seasonSeconds) / CONFIG.seasonSeconds;
const daylightOn = () => state.settings.daylight !== false && !state.settings.contrast; // yüksek kontrast: katman kapalı (okunurluk önce)

// Günün bu anındaki ışık rengi ve saydamlığı (yağmur eklenir)
function lightTint(phase, raining = false) {
  let a = LIGHT_KEYS[0], b = LIGHT_KEYS[1];
  for (let i = 0; i < LIGHT_KEYS.length - 1; i++) if (phase >= LIGHT_KEYS[i][0]) { a = LIGHT_KEYS[i]; b = LIGHT_KEYS[i + 1]; }
  const k = (phase - a[0]) / (b[0] - a[0] || 1), ca = hexRgb(LIGHT_PAL[a[1]]), cb = hexRgb(LIGHT_PAL[b[1]]);
  let rgb = ca.map((v, i) => Math.round(v + (cb[i] - v) * k)), alpha = a[2] + (b[2] - a[2]) * k;
  if (raining) { // yağmur: gri-mavi karartma; gündüz de hissedilir, gece aşılmaz
    const w = hexRgb(LIGHT_PAL.silverDark), tot = alpha + RAIN_DIM * (1 - alpha / LIGHT_MAX_ALPHA);
    rgb = rgb.map((v, i) => Math.round((v * alpha + w[i] * (tot - alpha)) / (tot || 1))); alpha = Math.min(LIGHT_MAX_ALPHA, tot);
  }
  return { rgb, alpha };
}
// 0 gündüz .. 1 gece: pencere ışıkları ve fener bunun üstüne açılır
const nightFactor = (phase) => Math.max(0, Math.min(1, (lightTint(phase).alpha - 0.08) / 0.3)) * (phase > 0.5 ? 1 : 0);
// güneşin gücü: gölge uzunluğu ve koyuluğu; öğleden sonra solar, gece yok
const sunStrength = (phase) => (phase < 0.05 ? 0.5 + phase * 10 : phase < 0.62 ? 1 : Math.max(0, 1 - (phase - 0.62) / 0.16));

const lightWorldRect = () => ({ w: LAYOUT.mode === "wide" ? PANEL_X : canvas.width, h: PLAY.y + PLAY.h + 14 });

// Bina gölgeleri: sabah sola, akşam sağa uzar, öğlen kısa; binaların hemen yanındaki yarı saydam eğik şerit (sprite'lardan önce çizilir)
function drawSunShadows() {
  if (!daylightOn()) return;
  const phase = dayPhase(state), sun = sunStrength(phase);
  if (sun <= 0) return;
  const dir = Math.max(-1, Math.min(1, (phase / 0.62) * 2 - 1)), len = Math.round(4 + 12 * Math.abs(dir)), side = dir < 0 ? -1 : 1;
  const boxes = [HOUSE, DEPO, COOP_BOX]; if (state.greenhouse > 0) boxes.push(SERA); if (state.barn) boxes.push(BARN_BOX);
  ctx.save(); ctx.fillStyle = `rgba(43,29,20,${(0.26 * sun).toFixed(3)})`;
  for (const b of boxes) {
    const base = b.y + b.h - 2, x0 = side > 0 ? b.x + b.w - 4 : b.x + 4;
    for (let s = 0; s < 4; s++) { // eğik gölge: her şerit biraz daha dar ve aşağıda (piksel basamağı)
      const w = Math.round(len * (1 - s * 0.18)), y = base - 9 + s * 3;
      ctx.fillRect(side > 0 ? x0 : x0 - w, y, w, 3);
    }
  }
  ctx.restore();
}

// Işık katmanı: oyun alanının üstüne tek yarı saydam dolgu (HUD'dan önce; HUD karartılmaz). Yağmurda ek kararma.
function drawDaylight() {
  if (!daylightOn()) return;
  const raining = !!(state.weather && state.weather.type === "rain"), t = lightTint(dayPhase(state), raining);
  if (t.alpha <= 0.004) return;
  const r = lightWorldRect();
  ctx.fillStyle = `rgba(${t.rgb[0]},${t.rgb[1]},${t.rgb[2]},${t.alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, r.w, r.h);
}

// Akşam ve gece: ev pencereleri ve fenerler yanar (tinten sonra çizilir, karartılmaz)
function drawNightLights() {
  if (!daylightOn() || overlay.open) return;
  const n = nightFactor(dayPhase(state));
  if (n <= 0.02) return;
  const warm = hexRgb(LIGHT_PAL.corn), pale = hexRgb(LIGHT_PAL.cornLight), W = lightWorldRect().w;
  ctx.save();
  const hs = HOUSE.w / 48, ww = Math.round(9 * hs), wy = HOUSE.y + Math.round(30 * hs);
  for (const wx of [HOUSE.x + Math.round(6 * hs), HOUSE.x + Math.round(33 * hs)]) { // pencere: parlak çekirdek + iki halka + zemine düşen ışık
    ctx.fillStyle = `rgba(${warm},${(0.12 * n).toFixed(3)})`; ctx.fillRect(wx - 4, wy - 4, ww + 8, ww + 8);
    ctx.fillStyle = `rgba(${warm},${(0.18 * n).toFixed(3)})`; ctx.fillRect(wx - 2, wy - 2, ww + 4, ww + 4);
    ctx.fillStyle = `rgba(${pale},${(0.95 * n).toFixed(3)})`; ctx.fillRect(wx, wy, ww, ww);
    ctx.fillStyle = `rgba(${warm},${(0.08 * n).toFixed(3)})`; ctx.fillRect(wx - 3, HOUSE.y + HOUSE.h, ww + 6, 7);
  }
  const lamps = [[106, 66]]; if (LAYOUT.mode === "wide") lamps.push([304, 64], [336, 64]);
  for (const [lx, ly] of lamps) { // fener: sığ, sıcak, kare halkalar
    if (lx > W + 40) continue;
    for (const [s, a] of [[24, 0.06], [16, 0.1], [8, 0.2]]) { ctx.fillStyle = `rgba(${warm},${(a * n).toFixed(3)})`; ctx.fillRect(lx - s / 2, ly - s / 2, s, s); }
    ctx.fillStyle = `rgba(${pale},${(0.9 * n).toFixed(3)})`; ctx.fillRect(lx - 1, ly - 1, 3, 3);
  }
  if (!motionOff() && currentSeason(state).id !== "winter") { // ateş böcekleri: gece çimenlerde süzülüp yanıp söner (zamandan hesaplanır, kışın yok)
    const t = Date.now() / 1000;
    for (let k = 0; k < 7; k++) {
      const x = 12 + ((Math.sin(t * 0.25 + k * 2.3) + 1) / 2) * (W - 24), y = PLAY.y + 40 + ((Math.sin(t * 0.33 + k * 1.9) + 1) / 2) * (PLAY.h - 50), glow = Math.max(0, Math.sin(t * 2 + k * 1.3));
      if (glow < 0.2) continue;
      ctx.fillStyle = `rgba(${warm},${(0.2 * n * glow).toFixed(3)})`; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
      ctx.fillStyle = `rgba(${pale},${(0.95 * n * glow).toFixed(3)})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
  ctx.restore();
}

// T64: mevsim tonu: yaz sıcak, sonbahar turuncu, kış soğuk mavi; ilkbahar yalın. Geçişte iki ton 2 sn'de karışır. Yüksek kontrastta kapalı.
const SEASON_TINT = { spring: null, summer: ["cornLight", 0.09], autumn: ["pumpkinLight", 0.17], winter: ["ice", 0.15] };
function seasonTintAt(id) { const t = SEASON_TINT[id]; return t ? { rgb: hexRgb(LIGHT_PAL[t[0]]), alpha: t[1] } : { rgb: [255, 255, 255], alpha: 0 }; }
function drawSeasonTint(season) {
  if (state.settings.contrast) return;
  const k = seasonBlend(), to = seasonTintAt(season.id), from = seasonFx.prev && k < 1 ? seasonTintAt(seasonFx.prev) : to;
  const alpha = from.alpha + (to.alpha - from.alpha) * k;
  if (alpha <= 0.004) return;
  const base = to.alpha >= from.alpha ? to : from, rgb = base.rgb; // renk: baskın olan; yalnız saydamlık karışır (yeni renk gelirken eskiye göre ara tonlar)
  const c = k >= 1 || from === to ? to.rgb : rgb.map((v, i) => Math.round(from.rgb[i] + (to.rgb[i] - from.rgb[i]) * k));
  const r = lightWorldRect();
  ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`; ctx.fillRect(0, 0, r.w, r.h);
}
