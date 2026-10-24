// Büyük sayı biçimlendirici: 1.2K, 3.4M, ...
const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi"];

function formatNumber(n) {
  if (!isFinite(n)) return "∞";
  const sign = n < 0 ? "-" : "";
  n = Math.abs(n);
  if (n < 1000) return sign + (Number.isInteger(n) ? n : n.toFixed(1));
  if (n >= 1e21) return sign + n.toExponential(2).replace("e+", "e"); // kısaltmalar bitince bilimsel gösterim
  let tier = Math.min(Math.floor(Math.log10(n) / 3), SUFFIXES.length - 1);
  let scaled = n / Math.pow(1000, tier);
  if (scaled.toFixed(1) === "1000.0" && tier < SUFFIXES.length - 1) { tier++; scaled = 1; }
  return sign + scaled.toFixed(1).replace(/\.0$/, "") + SUFFIXES[tier];
}
