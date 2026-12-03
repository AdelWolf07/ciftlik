// Sentezlenmiş ses (WebAudio, ses dosyası yok): efektler, sakin müzik döngüsü ve mevsim ambiyansı.
// Tarayıcı ilk kullanıcı girdisine kadar ses izni vermez: o zamana dek sessiz kalınır. Çevrimdışı oynatma ve sekme gizliyken ses çıkmaz.
// Ayarlar state.settings: sound (efekt), music (müzik ve doğa sesi), volume (0-10 ana seviye); kayıtta tutulur.
// notes: [frekans Hz, süre sn, (isteğe bağlı) bitiş frekansı]; noise: kısa filtreli gürültü (tık, sıçrama, ıslık)
const SFX = {
  harvest: { notes: [[660, 0.05]], type: "square", vol: 0.04, gap: 70 },
  sell: { notes: [[880, 0.07], [1175, 0.1]], type: "triangle", vol: 0.07, gap: 120 },
  achievement: { notes: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.2]], type: "triangle", vol: 0.08, gap: 0 },
  golden: { notes: [[1047, 0.07], [1319, 0.07], [1568, 0.16]], type: "sine", vol: 0.08, gap: 0 },
  season: { notes: [[392, 0.18], [523, 0.28]], type: "sine", vol: 0.06, gap: 0 },
  // T52: yeni efektler
  click: { notes: [[1400, 0.025]], type: "square", vol: 0.025, gap: 40 },
  plant: { notes: [[300, 0.05, 220], [200, 0.05]], type: "triangle", vol: 0.05, gap: 60 },
  buy: { notes: [[523, 0.06], [659, 0.06], [880, 0.1]], type: "triangle", vol: 0.06, gap: 150 },
  cast: { notes: [[900, 0.12, 300]], type: "sine", vol: 0.05, gap: 200, noise: { dur: 0.1, freq: 2500, vol: 0.04 } },
  bite: { notes: [[1200, 0.05], [1200, 0.05]], type: "sine", vol: 0.06, gap: 300 },
  catch: { notes: [[440, 0.07], [660, 0.07], [988, 0.14]], type: "sine", vol: 0.07, gap: 300, noise: { dur: 0.12, freq: 1800, vol: 0.05 } },
  order: { notes: [[784, 0.08], [988, 0.08], [1175, 0.08], [1568, 0.18]], type: "triangle", vol: 0.07, gap: 200 },
  cluck: { notes: [[620, 0.04, 480], [560, 0.05, 700], [520, 0.05, 400]], type: "square", vol: 0.025, gap: 900 },
  baa: { notes: [[330, 0.12, 280], [300, 0.18, 240]], type: "triangle", vol: 0.03, gap: 2500 }, // T98: koyun (tıklama, kırkım)
  buzz: { notes: [[210, 0.07, 230], [230, 0.07, 210]], type: "sawtooth", vol: 0.012, gap: 1800 }, // T98: kovan balı
  bark: { notes: [[420, 0.06, 300], [380, 0.08, 260]], type: "square", vol: 0.03, gap: 700 }, // köpek (tıklama)
  meow: { notes: [[700, 0.08, 900], [820, 0.12, 560]], type: "triangle", vol: 0.03, gap: 900 }, // kedi (tıklama)
  moo: { notes: [[150, 0.3, 120], [130, 0.25, 100]], type: "sawtooth", vol: 0.03, gap: 2500 },
  birth: { notes: [[392, 0.12], [523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]], type: "sine", vol: 0.07, gap: 0 },
  quest: { notes: [[659, 0.07], [784, 0.07], [988, 0.12]], type: "triangle", vol: 0.07, gap: 200 },
  merchant: { notes: [[1760, 0.06], [2093, 0.06], [1760, 0.06], [2093, 0.14]], type: "sine", vol: 0.05, gap: 600 },
  // T90: yeni olay sesleri
  leave: { notes: [[2093, 0.06], [1760, 0.06], [1319, 0.06], [1047, 0.14]], type: "sine", vol: 0.04, gap: 600 }, // tüccar ayrıldı: inen dörtlü
  saturate: { notes: [[330, 0.09], [262, 0.16]], type: "triangle", vol: 0.06, gap: 1500 }, // doygunluk uyarısı: alçak iki ses
  defense: { notes: [[392, 0.06], [587, 0.06], [784, 0.12]], type: "triangle", vol: 0.06, gap: 150 }, // önlem satın alındı
  weather: { notes: [[220, 0.2, 140]], type: "sawtooth", vol: 0.035, gap: 1500, noise: { dur: 0.35, freq: 900, vol: 0.05 } }, // hava olayı başladı
  clear: { notes: [[523, 0.12], [659, 0.18]], type: "sine", vol: 0.04, gap: 1500 }, // hava olayı bitti
  photo: { notes: [[1500, 0.03], [900, 0.05]], type: "square", vol: 0.04, gap: 400, noise: { dur: 0.06, freq: 3500, vol: 0.05 } }, // deklanşör
  ask: { notes: [[440, 0.08], [660, 0.12]], type: "sine", vol: 0.05, gap: 300 }, // yeniden doğuş onay penceresi
  boss: { notes: [[130, 0.22, 98], [98, 0.34, 73]], type: "sawtooth", vol: 0.06, gap: 800, noise: { dur: 0.3, freq: 350, vol: 0.06 } }, // yaratık çıkışı / saldırısı
};
const SFX_MAX_VOICES = 6; // aynı anda çalan efekt sınırı (çok çiftçi + festival + hava olayı yığılmasın)

const audio = { ctx: null, last: {}, played: 0, voices: [], dropped: 0, bus: null, noise: null, wind: null, rain: null, nextBar: 0, bars: 0, timer: 0 };

// İlk tıklama/tuşla çağrılır; AudioContext yoksa (eski tarayıcı, test) sessiz kalır
function unlockAudio() {
  if (audio.ctx || typeof window === "undefined") return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    audio.ctx = new AC(); if (audio.ctx.state === "suspended") audio.ctx.resume();
    buildAudioGraph();
    audio.timer = setInterval(audioTick, 400);
    if (typeof document !== "undefined") { setAudioActive(!document.hidden); document.addEventListener("visibilitychange", () => setAudioActive(!document.hidden)); }
  } catch (e) { audio.ctx = null; audio.bus = null; }
}

// ana kazanç -> {efekt, müzik} kolları; ana kazanç ayarlardaki ses seviyesini taşır
function buildAudioGraph() {
  const c = audio.ctx, master = c.createGain(), sfxBus = c.createGain(), musicBus = c.createGain();
  let outNode = c.destination;
  if (c.createDynamicsCompressor) { const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6; comp.connect(c.destination); outNode = comp; } // üst üste binen sesler patlamasın
  master.connect(outNode); sfxBus.connect(master); musicBus.connect(master);
  audio.bus = { master, sfx: sfxBus, music: musicBus };
  const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  audio.noise = buf;
  audio.wind = noiseBed("lowpass", 420, 0); audio.rain = noiseBed("bandpass", 3200, 0);
  applyAudioSettings();
}
function noiseBed(type, freq, gain) {
  const c = audio.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = audio.noise; src.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(audio.bus.music); src.start();
  return g;
}
// Ayar değişince çağrılır: seviye, efekt ve müzik kolları
function applyAudioSettings() {
  if (!audio.bus || typeof state === "undefined") return;
  const s = state.settings, t = audio.ctx.currentTime, v = Math.max(0, Math.min(10, +s.volume)) / 10;
  audio.bus.master.gain.setTargetAtTime(v * v, t, 0.05);
  audio.bus.sfx.gain.setTargetAtTime(s.sound ? 1 : 0, t, 0.03);
  audio.bus.music.gain.setTargetAtTime(s.music ? 1 : 0, t, 0.2);
}
// Sekme gizliyken müzik ve ambiyans durur, dönünce kaldığı yerden sürer
function setAudioActive(on) {
  const c = audio.ctx;
  if (!c || !c.suspend) return;
  try { on ? c.resume() : c.suspend(); } catch (e) { /* sessiz */ }
}

// Çalınacak sesi çıkış fonksiyonuna verir; test bu fonksiyonu değiştirebilir. Çalındıysa true
// T61: dokunma titreşimi (yalnız dokunmatik cihazda ve Ayarlar > "Dokunma titreşimi" açıkken); ses kapalı olsa da çalışır. Desen ms cinsinden.
const HAPTIC = { click: 6, plant: 8, harvest: 8, sell: 12, buy: 14, bite: [12, 30, 12], catch: 22, order: [15, 40, 15], quest: [20, 50, 20], golden: [10, 30, 10, 30, 10], defense: 14, photo: 10, weather: [20, 40, 20], achievement: [15, 40, 15, 40, 25], birth: [20, 40, 20, 40, 40] };
const haptic = { touch: false, last: {}, count: 0, lastPattern: null };
function buzz(name, now = Date.now()) {
  const p = HAPTIC[name];
  if (p === undefined || !haptic.touch || (state && state.settings && state.settings.haptic === false)) return false;
  if (now - (haptic.last[name] || 0) < 120) return false; // arka arkaya çok çiftçi olayı titreşimi bulandırmasın
  haptic.last[name] = now; haptic.count++; haptic.lastPattern = p;
  try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* desteklenmiyor */ }
  return true;
}
function sfx(name, now = Date.now()) {
  buzz(name, now);
  const def = SFX[name];
  if (!def || !state.settings.sound || !audio.ctx) return false;
  if (def.gap && now - (audio.last[name] || 0) < def.gap) return false; // çok sık tekrarı sınırla (çok çiftçi)
  audio.voices = audio.voices.filter((e) => e > now);
  if (audio.voices.length >= SFX_MAX_VOICES) { audio.dropped++; return false; }
  audio.voices.push(now + def.notes.reduce((a, n) => a + n[1], 0) * 1000);
  audio.last[name] = now;
  audio.played++;
  const c = audio.ctx, out = audio.bus ? audio.bus.sfx : c.destination;
  let t = c.currentTime;
  for (const [freq, dur, to] of def.notes) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = def.type; o.frequency.value = freq;
    if (to && o.frequency.exponentialRampToValueAtTime) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(def.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
    t += dur;
  }
  if (def.noise && audio.noise) blip(def.noise, c.currentTime, out);
  return true;
}
function blip(n, t, out) { // kısa filtreli gürültü: sıçrama, tık
  const c = audio.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = audio.noise; f.type = "bandpass"; f.frequency.value = n.freq;
  g.gain.setValueAtTime(n.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + n.dur + 0.02);
}

// --- Müzik: mevsime göre kök ve dizi; 4 ölçülük sakin döngü (pad + bas + seyrek pentatonik çalgı) ---
const MUSIC = {
  spring: { root: 261.63, scale: [0, 2, 4, 7, 9], prog: [[0, 0], [-3, 1], [-7, 0], [-5, 0]], pluck: 3, bed: 0.012 },
  summer: { root: 293.66, scale: [0, 2, 4, 7, 9], prog: [[0, 0], [-5, 0], [-3, 1], [-7, 0]], pluck: 4, bed: 0.008 },
  autumn: { root: 220, scale: [0, 3, 5, 7, 10], prog: [[0, 1], [-4, 0], [-7, 0], [-2, 0]], pluck: 3, bed: 0.026 },
  winter: { root: 196, scale: [0, 2, 4, 7, 9], prog: [[0, 0], [-3, 1], [-5, 0], [-7, 0]], pluck: 2, bed: 0.03 },
};
const BEAT = 0.95; // sn; bir ölçü 4 vuruş
let musicSeed = 7;
const mrand = () => (musicSeed = (musicSeed * 1664525 + 1013904223) % 4294967296) / 4294967296; // sabit tohum: döngü tekrarlanabilir, Math.random harcamaz
const semi = (f, n) => f * Math.pow(2, n / 12);

function tone(type, f, t, dur, vol, attack, out) {
  const c = audio.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function scheduleBar(t, season) {
  const m = MUSIC[season] || MUSIC.spring, out = audio.bus.music, [off, minor] = m.prog[audio.bars % m.prog.length], root = semi(m.root, off), len = BEAT * 4;
  for (const iv of [0, minor ? 3 : 4, 7]) tone("sine", semi(root, iv), t, len + 0.6, 0.016, 1.0, out); // pad
  tone("sine", root / 2, t, len, 0.03, 0.15, out); // bas
  const slots = new Set();
  const fest = typeof state !== "undefined" && !!state.festival; // T68: festivalde daha canlı: üç nota daha, tiz oktav
  while (slots.size < m.pluck + (fest ? 3 : 0)) slots.add(Math.floor(mrand() * 8));
  for (const s of slots) { // çalgı: sekizlik ızgarada seyrek notalar
    const deg = m.scale[Math.floor(mrand() * m.scale.length)] + (mrand() < 0.35 ? 12 : 0);
    tone(season === "winter" && !fest ? "sine" : "triangle", semi(m.root * (fest ? 4 : 2), deg), t + s * BEAT / 2, season === "winter" ? 2.2 : 1.3, 0.02, 0.01, out);
  }
  audio.bars++;
}
function chirp(t, base) { // kuş: 2-3 kısa yükselen cıvıltı
  const n = 2 + Math.floor(mrand() * 2);
  for (let i = 0; i < n; i++) { const c = audio.ctx, o = c.createOscillator(), g = c.createGain(), s = t + i * 0.11, f = base * (0.9 + mrand() * 0.3); o.type = "sine"; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * 1.35, s + 0.07); g.gain.setValueAtTime(0.014, s); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.09); o.connect(g); g.connect(audio.bus.music); o.start(s); o.stop(s + 0.1); }
}
// 400 ms'de bir: müzik ölçüsünü ileriden planlar; rüzgâr/yağmur seviyesi mevsim ve havaya uyar; kuş ve çan serpiştirir
function audioTick() {
  const c = audio.ctx;
  if (!c || !audio.bus || c.state !== "running" || typeof state === "undefined" || !state.settings.music || typeof document !== "undefined" && document.hidden) return;
  const season = currentSeason(state).id, m = MUSIC[season] || MUSIC.spring, now = c.currentTime;
  if (audio.nextBar < now) audio.nextBar = now + 0.1;
  while (audio.nextBar < now + 2) { scheduleBar(audio.nextBar, season); audio.nextBar += BEAT * 4; }
  const raining = state.weather && state.weather.type === "rain";
  audio.wind.gain.setTargetAtTime(m.bed + (raining ? 0.01 : 0), now, 1.5);
  audio.rain.gain.setTargetAtTime(raining ? 0.035 : 0, now, 1.0);
  if (!raining && (season === "spring" || season === "summer") && mrand() < 0.12) chirp(now + 0.05, season === "spring" ? 2600 : 2200);
  if (season === "winter" && mrand() < 0.05) tone("sine", semi(m.root * 4, m.scale[Math.floor(mrand() * 5)]), now + 0.05, 2.5, 0.012, 0.01, audio.bus.music);
  if (season === "autumn" && mrand() < 0.08) { audio.wind.gain.setTargetAtTime(m.bed * 2.4, now, 0.4); } // rüzgâr esintisi
}

// --- Oyundaki olaylardan ses: durum farkından türetilir, mantık koduna dokunmaz. Çevrimdışı/arka plan dönüşünde sıfırlanır (ses çıkmaz). ---
let soundPrev = null;
function soundWatchReset() { soundPrev = null; }
function soundWatch(s) {
  const cur = { eggs: s.stats.eggs, milk: s.stats.milk, honey: s.stats.honey || 0, wool: s.stats.wool || 0, hives: s.hives || 0, sheep: s.sheep || 0, fish: s.stats.fish, hens: s.hens, cows: s.cows, rebirths: s.prestige.count, fishing: s.fishing ? s.fishing.phase : "", planted: s.plots.reduce((a, p) => a + (p ? 1 : 0), 0), owned: s.farmers + s.plots.length + Object.values(s.helpers).reduce((a, n) => a + n, 0), weather: s.weather ? s.weather.type : "", glut: Object.keys(s.supply).filter((id) => satTier(id) >= 3).length };
  const p = soundPrev; soundPrev = cur;
  if (!p) return;
  if (cur.fishing === "wait" && p.fishing === "") sfx("cast");
  else if (cur.fishing === "bite" && p.fishing === "wait") sfx("bite");
  if (cur.fish > p.fish) sfx("catch");
  if (cur.eggs > p.eggs) sfx("cluck");
  if (cur.milk > p.milk) sfx("moo");
  if (cur.honey > p.honey) sfx("buzz");
  if (cur.wool > p.wool) sfx("baa");
  if (cur.hens > p.hens || cur.cows > p.cows || cur.hives > p.hives || cur.sheep > p.sheep) sfx("birth");
  if (cur.rebirths > p.rebirths) sfx("birth");
  if (cur.planted > p.planted) sfx("plant");
  if (cur.owned > p.owned) sfx("buy");
  if (cur.weather && !p.weather) sfx("weather"); else if (!cur.weather && p.weather) sfx("clear"); // T90
  if (cur.glut > p.glut) sfx("saturate"); // T90: bir ürün "çok doygun" kademesine girdi
}

// HUD simgesi ve N tuşu: hepsini sustur / geri aç; ayarlar penceresinde efekt ve müzik ayrı ayrı açılıp kapanır
const soundOn = () => state.settings.sound || state.settings.music;
function toggleSound() {
  const on = !soundOn();
  state.settings.sound = on; state.settings.music = on;
  notify(on ? "Ses açık" : "Ses kapalı", 1500);
  applyAudioSettings();
  if (on) sfx("sell");
  saveGame(state);
}
function toggleEffects() {
  state.settings.sound = !state.settings.sound;
  applyAudioSettings();
  if (state.settings.sound) sfx("sell");
  saveGame(state);
}
function toggleMusic() { state.settings.music = !state.settings.music; applyAudioSettings(); saveGame(state); }
function stepVolume(d) {
  state.settings.volume = Math.max(0, Math.min(10, Math.round(state.settings.volume) + d));
  applyAudioSettings(); sfx("click"); saveGame(state);
}
