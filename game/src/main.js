const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let state = loadGame();
let last = performance.now();
let sinceSave = 0;

function update(dt) {
  sinceSave += dt;
  if (sinceSave >= CONFIG.autosaveSeconds) { saveGame(state); sinceSave = 0; }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = "16px monospace";
  ctx.fillText("Para: " + formatNumber(state.money), 8, 20);
  ctx.font = "10px monospace";
  ctx.fillText("Tıkla: +" + formatNumber(CONFIG.clickIncome) + "   (R: sıfırla)", 8, canvas.height - 8);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 1);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

canvas.addEventListener("click", () => { state.money += CONFIG.clickIncome; });
window.addEventListener("keydown", (e) => { if (e.key === "r" || e.key === "R") state = resetGame(); });
window.addEventListener("beforeunload", () => saveGame(state));
document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(state); });

requestAnimationFrame(frame);
