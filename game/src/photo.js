// Fotoğraf modu ve "Çiftliğim" kartı (T80): arayüzsüz sahne ve istatistik kartı PNG olarak indirilir.
// Ölçek tamsayıdır (en yakın komşu), piksel sanatı bozulmaz; kayıt kodu ya da kişisel veri yazılmaz.
let photoMode = false; // true iken draw() yalnız sahneyi çizer (HUD, hotbar, paneller yok)
const PHOTO_WIDE = { w: 1280, h: 720 }, PHOTO_TALL = { w: 720, h: 1280 };
const photoDate = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };

// Sahneyi arayüzsüz çizip kopyalar; kırpma yüksekliği alt hotbar şeridini dışarıda bırakır
function photoScene() {
  const keep = hiS; if (keep !== 1) setCanvasRes(1); // kopya mantıksal çözünürlükte alınır
  photoMode = true;
  try { draw(); } finally { photoMode = false; }
  const tall = LAYOUT.mode === "tall", sw = canvas.width, sh = tall ? Math.min(canvas.height, 340) : 240;
  const c = document.createElement("canvas"); c.width = sw; c.height = sh;
  const g = c.getContext("2d"); g.drawImage(canvas, 0, 0, sw, sh, 0, 0, sw, sh);
  if (keep !== 1) setCanvasRes(keep);
  return c;
}
function photoDrawScaled(g, scene, x, y, k) {
  g.imageSmoothingEnabled = false;
  g.drawImage(scene, 0, 0, scene.width, scene.height, x, y, scene.width * k, scene.height * k);
}
function photoPlaque(g, text, x, y, size) {
  g.font = `bold ${size}px monospace`;
  const w = Math.ceil(g.measureText(text).width) + size, h = Math.round(size * 1.8);
  g.fillStyle = "rgba(30,18,8,0.8)"; g.fillRect(x, y - h, w, h);
  g.fillStyle = "#ffe082"; g.textAlign = "left"; g.fillText(text, x + size / 2, y - h / 2 + size * 0.35);
}
// Fotoğraf: sahne tamsayı ölçekle çerçeve içinde, köşede tarih etiketi
function photoCanvas() {
  const tall = LAYOUT.mode === "tall", dim = tall ? PHOTO_TALL : PHOTO_WIDE, scene = photoScene();
  const k = Math.max(1, Math.floor(Math.min(dim.w / scene.width, dim.h / scene.height)));
  const c = document.createElement("canvas"); c.width = dim.w; c.height = dim.h;
  const g = c.getContext("2d");
  g.fillStyle = "#3b2a1a"; g.fillRect(0, 0, dim.w, dim.h);
  const x = Math.floor((dim.w - scene.width * k) / 2), y = Math.floor((dim.h - scene.height * k) / 2);
  photoDrawScaled(g, scene, x, y, k);
  g.strokeStyle = "#c9955a"; g.lineWidth = 6; g.strokeRect(x - 3, y - 3, scene.width * k + 6, scene.height * k + 6);
  photoPlaque(g, `Çiftliğim · ${photoDate()}`, x + 10, y + scene.height * k - 10, 22);
  return c;
}
// "Çiftliğim" kartı: küçük sahne ve sayılar
function photoCardRows() {
  const best = state.records.bestTour;
  const done = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  return [
    ["Yeniden doğuş", formatNumber(state.prestige.count)],
    ["Toplam kazanç", formatNumber(state.soldTotal)],
    ["En iyi tur", best ? formatDuration(best) : "-"],
    ["Başarım", `${done}/${ACHIEVEMENTS.length}`],
  ];
}
function cardCanvas() {
  const tall = LAYOUT.mode === "tall", dim = tall ? PHOTO_TALL : PHOTO_WIDE, scene = photoScene();
  const c = document.createElement("canvas"); c.width = dim.w; c.height = dim.h;
  const g = c.getContext("2d");
  g.fillStyle = "#3b2a1a"; g.fillRect(0, 0, dim.w, dim.h);
  g.strokeStyle = "#c9955a"; g.lineWidth = 8; g.strokeRect(12, 12, dim.w - 24, dim.h - 24);
  g.textAlign = "left"; g.fillStyle = "#ffe082"; g.font = "bold 56px monospace"; g.fillText("Çiftliğim", 48, 96);
  g.fillStyle = "#cdbb9a"; g.font = "28px monospace"; g.fillText(photoDate(), 48, 138);
  const rows = photoCardRows();
  if (!tall) {
    const k = 2, x = 48, y = 190;
    photoDrawScaled(g, scene, x, y, k);
    g.strokeStyle = "#c9955a"; g.lineWidth = 4; g.strokeRect(x - 2, y - 2, scene.width * k + 4, scene.height * k + 4);
    rows.forEach(([l, v], i) => { const ry = 230 + i * 110; g.textAlign = "left"; g.fillStyle = "#cdbb9a"; g.font = "30px monospace"; g.fillText(l, 860, ry); g.fillStyle = "#fff"; g.font = "bold 46px monospace"; g.fillText(v, 860, ry + 48, 360); });
  } else {
    const k = 2, x = Math.floor((dim.w - scene.width * k) / 2), y = 190;
    photoDrawScaled(g, scene, x, y, k);
    g.strokeStyle = "#c9955a"; g.lineWidth = 4; g.strokeRect(x - 2, y - 2, scene.width * k + 4, scene.height * k + 4);
    rows.forEach(([l, v], i) => { const ry = y + scene.height * k + 70 + i * 90; g.textAlign = "left"; g.fillStyle = "#cdbb9a"; g.font = "28px monospace"; g.fillText(l, 60, ry); g.fillStyle = "#fff"; g.font = "bold 44px monospace"; g.textAlign = "right"; g.fillText(v, dim.w - 60, ry, 360); });
  }
  return c;
}
function photoSave(c, name) {
  try {
    c.toBlob((b) => {
      if (!b) { notify("Fotoğraf kaydedilemedi", 2500); return; }
      const a = document.createElement("a"), url = URL.createObjectURL(b);
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify("PNG indirildi", 2200);
    }, "image/png");
  } catch (e) { notify("Fotoğraf kaydedilemedi", 2500); }
}
const photoStamp = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };
const photoDownload = () => (sfx("photo"), photoSave(photoCanvas(), `ciftlik-foto-${photoStamp()}.png`));
const cardDownload = () => (sfx("photo"), photoSave(cardCanvas(), `ciftligim-${photoStamp()}.png`));
