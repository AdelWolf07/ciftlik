// Sentezlenmiş sesler (WebAudio, ses dosyası yok). Tarayıcı ilk kullanıcı girdisine kadar ses izni vermez: o zamana dek sessiz kalınır.
// Ayar state.settings.sound ile kayıtta tutulur; çevrimdışı oynatma ve geri bildirim olmayan durumlar ses çıkarmaz.
const SFX = {
  harvest: { notes: [[660, 0.05]], type: "square", vol: 0.04, gap: 70 },
  sell: { notes: [[880, 0.07], [1175, 0.1]], type: "triangle", vol: 0.07, gap: 120 },
  achievement: { notes: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.2]], type: "triangle", vol: 0.08, gap: 0 },
  golden: { notes: [[1047, 0.07], [1319, 0.07], [1568, 0.16]], type: "sine", vol: 0.08, gap: 0 },
  season: { notes: [[392, 0.18], [523, 0.28]], type: "sine", vol: 0.06, gap: 0 },
};

const audio = { ctx: null, last: {}, played: 0 };

// İlk tıklama/tuşla çağrılır; AudioContext yoksa (eski tarayıcı, test) sessiz kalır
function unlockAudio() {
  if (audio.ctx || typeof window === "undefined") return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { audio.ctx = new AC(); if (audio.ctx.state === "suspended") audio.ctx.resume(); } catch (e) { audio.ctx = null; }
}

// Çalınacak sesi çıkış fonksiyonuna verir; test bu fonksiyonu değiştirebilir. Çalındıysa true
function sfx(name, now = Date.now()) {
  const def = SFX[name];
  if (!def || !state.settings.sound || !audio.ctx) return false;
  if (def.gap && now - (audio.last[name] || 0) < def.gap) return false; // çok sık tekrarı sınırla (çok çiftçi)
  audio.last[name] = now;
  audio.played++;
  const c = audio.ctx;
  let t = c.currentTime;
  for (const [freq, dur] of def.notes) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = def.type; o.frequency.value = freq;
    g.gain.setValueAtTime(def.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    t += dur;
  }
  return true;
}

function toggleSound() {
  state.settings.sound = !state.settings.sound;
  notify(state.settings.sound ? "Ses açık" : "Ses kapalı", 1500);
  if (state.settings.sound) sfx("sell");
}
