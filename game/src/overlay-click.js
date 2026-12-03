// Pencere 4/4 (K49): overlayClick ve overlayTargets (tıklama yönlendirme).
// Pencere açıkken tıklamayı o işler; true döner
function overlayClick(x, y, bulk = false) {
  ovFixTab(); ovFit();
  // dokunmatik için tıklama alanı en az 44 CSS px; komşular arasında en yakını seçilir (pickButton, main.js)
  const top = pickButton(OV_GROUPS.map((_, g) => ({ ...ovGroupRect(g), g })).concat(ovVisibleTabs().map((t) => ({ ...ovTabRect(t), t })), [{ ...OV_CLOSE, close: true }]), x, y);
  if (top) {
    if (top.close) overlay.open = false;
    else if (top.g !== undefined) { if (top.g !== ovGroupOf(overlay.tab)) ovSetTab(overlay.lastTab[top.g] ?? OV_GROUPS[top.g].tabs[0]); } // T86: gruba tıkla = son açık sekmesi
    else if (top.t !== overlay.tab) ovSetTab(top.t);
    return true;
  }
  return ovShifted(() => overlayClickBody(x, y, bulk));
}
function overlayClickBody(x, y, bulk = false) {
  const times = bulk ? 5 : 1;
  if (overlay.tab === 0) {
    const list = mergeList(), b = pickButton(list.map((rec, i) => (rec.lockedRow ? { ...ovRecipeRow(i), rec, vis: mergeVisible(i) } : { ...ovCraftBtn(i), rec, vis: mergeVisible(i) })).filter((r) => r.vis).concat([{ ...ovMergeFilter(), filter: true }]), x, y);
    if (b && b.filter) { overlay.mergeOnly = !overlay.mergeOnly; overlay.mergeScroll = 0; } else if (b && b.rec.lockedRow) overlay.mergeLockedOpen = !overlay.mergeLockedOpen; else if (b) { const first = !recipeFound(b.rec); let n = 0; for (let k = 0; k < times && craft(state, b.rec); k++) n++; if (n) { if (first) { notify(`Yeni tarif keşfedildi: ${EVOLVED[b.rec.output].name}!`, 3000); sfx("quest"); } else sfx("defense", performance.now()); } }
  }
  else if (overlay.tab === 1) {
    if (pickButton([ovBaitBtn()], x, y)) { if (buyBait(state)) { sfx("achievement", performance.now()); notify(`Yem: ${FISHING.bait[state.bait].name}`, 1800); } else if (baitCost(state) !== null) notify(`Yem için ${formatNumber(baitCost(state))} para gerek`, 1500); }
  }
  else if (overlay.tab === 8) {
    const b = pickButton([{ ...ovStatsBtn(0), photo: true }, { ...ovStatsBtn(1), card: true }], x, y); // T80
    if (b && b.photo) photoDownload(); else if (b) cardDownload();
  }
  else if (overlay.tab === 10) {
    const b = pickButton(GUIDE_SECTIONS.slice(0, guideSecCount()).map((_, i) => ({ ...guideTabRect(i), i })), x, y);
    if (b) guideSetSec(b.i);
  }
  else if (overlay.tab === 4 && overlay.helperView === 1) {
    if (pickButton([ovPlanBack()], x, y)) overlay.helperView = 0;
    else { const a = pickButton(planActs(), x, y); if (a) coordOverride(state, a.act, a.id); }
    return true;
  }
  else if (overlay.tab === 4) {
    const plan = helperCount(state, "coord") > 0 && pickButton([ovPlanBtn()], x, y);
    if (plan) { overlay.helperView = 1; return true; }
    const b = pickButton(HELPER_ORDER.map((id, i) => ({ ...ovHelperBtn(i), id })).concat(HELPER_SET_KEYS.map((key, i) => ({ ...ovHelperSetting(i), key }))), x, y);
    if (b && b.key) cycleHelperSetting(state, b.key); else if (b) { for (let k = 0; k < times && buyHelper(state, b.id); k++); }
  }
  else if (overlay.tab === 5) {
    if (overlay.farmView === 1) {
      if (overlay.perkConfirm) { // T91: tuval içi onay penceresi; dışına dokunmak vazgeçer
        const d = pickButton([{ ...ovPerkDlgBtn(true), yes: true }, { ...ovPerkDlgBtn(false), yes: false }], x, y);
        overlay.perkConfirm = false;
        if (d && d.yes && respecPerks(state)) { sfx("achievement", performance.now()); notify("Güçler yeniden dağıtılabilir", 1500); }
        return true;
      }
      const b = pickButton(perkTargets().concat([{ ...ovPerkBack(), back: true }, { ...ovPerkRespec(), respec: true }]), x, y);
      if (b && b.back) overlay.farmView = 0; else if (b && b.respec) { if (perkRespecFee(state) > 0) overlay.perkConfirm = true; } else if (b && buyPerk(state, b.perk)) { sfx("achievement", performance.now()); notify(`${PERKS[b.perk].name} alındı`, 1500); }
      return true;
    }
    if (overlay.farmView === 2) { // T83: doğuş kartı
      const b = pickButton([{ ...ovPerkBack(), back: true }, { ...ovRebirthGo(), go: true }].concat(state.prestige.count >= LEGEND.minCount ? [{ ...ovLegendBtn(), legend: true }] : []), x, y);
      if (b && b.back) overlay.farmView = 0; else if (b && b.go) rebirthUI(); else if (b && b.legend) legendUI();
      return true;
    }
    const b = pickButton(UPGRADE_ORDER.map((id, i) => ({ ...ovUpgradeBtn(i), up: id })).concat([{ ...ovFarmGHBtn(), gh: true }, { ...ovRebirthBtn(), rb: true }, { ...ovPerkOpenBtn(), perks: true }]), x, y);
    if (b && b.up) { let n = 0; for (let k = 0; k < times && buyUpgrade(state, b.up); k++) n++; if (n) sfx("buy", performance.now()); } else if (b && b.gh) { if (buyGreenhouse(state)) sfx("buy", performance.now()); } else if (b && b.rb) overlay.farmView = 2; else if (b && b.perks) { overlay.farmView = 1; overlay.perkConfirm = false; }
  }
  else if (overlay.tab === DEFTER_TAB) defterClick(x, y);
  else if (overlay.tab === TESIS_TAB) tesisClick(x, y);
  else if (overlay.tab === MELEZ_TAB) { const b = pickButton(hybridButtons(), x, y); if (b) b.run(); }
  else if (overlay.tab === 9) {
    const b = pickButton(DEFENSE_ORDER.map((id, i) => ({ ...ovDefenseBtn(i), id })), x, y);
    if (b && buyDefense(state, b.id)) { sfx("defense", performance.now()); notify(`${DEFENSES[b.id].name} alındı`, 1500); }
  }
  else if (overlay.tab === 6) {
    const b = pickButton(ORCHARD.trees.map((t, i) => ({ ...ovTreeBtn(i), i })), x, y);
    if (b && buyTree(state, b.i)) { sfx("achievement", performance.now()); notify(`${ORCHARD.trees[b.i].name} dikildi`, 1500); }
  }
  else if (overlay.tab === 2) {
    const vis = depoIds().map((id, i) => ({ id, i })).filter((r) => depoVisible(r.i));
    const b = pickButton(vis.map((r) => ({ ...ovDepoHold(r.i), id: r.id })).concat(vis.map((r) => ({ ...ovDepoSell(r.i), id: r.id, sell: true }))), x, y);
    if (b && b.sell) sellItem(state, b.id); else if (b) state.hold[b.id] = !state.hold[b.id];
  }
  else if (overlay.tab === 3) {
    const chips = Array.from({ length: SK_ROWCOUNT() }, (_, i) => ({ ...skillChipRect(i), chip: i }));
    const n = pickButton(SKILLS.filter(skillVisible).map((sk) => ({ ...skillRect(sk), sk })).concat([{ ...SK_BUY, buy: true }], chips), x, y);
    if (n && n.buy) { if (buySkill(state, skillById(overlay.skillSel))) sfx("defense", performance.now()); } else if (n && n.chip !== undefined) skillChipPick(n.chip); else if (n) overlay.skillSel = n.sk.id;
  }
  return true;
}

// Dokunmatik denetimi için: açık pencerenin tıklanabilir görünür dikdörtgenleri ({ad, rect, en az CSS px}); hit alanı pickButton ile ayrıca 44 CSS px'e genişler
function overlayTargets() {
  ovFixTab(); ovFit();
  const out = OV_GROUPS.map((g, i) => ({ name: "grup " + g.name, rect: ovGroupRect(i), min: 28 })).concat(ovVisibleTabs().map((t) => ({ name: "sekme " + OV_TABS[t], rect: ovTabRect(t), min: 28 })), [{ name: "kapat", rect: OV_CLOSE, min: 28 }]);
  const add = (name, rect, min = 28) => out.push({ name, rect, min });
  const up = ovUp(); OV.y -= up; OV.h += up; // T103: gövde hedefleri kaydırılmış çerçevede
  if (overlay.tab === 0) mergeList().forEach((rec, i) => { if (mergeVisible(i)) { if (rec.lockedRow) add("kilitli tarifler", ovRecipeRow(i)); else add("birleştir " + rec.output, ovCraftBtn(i)); } });
  else if (overlay.tab === 1) add("yem al", ovBaitBtn(), 16);
  else if (overlay.tab === 2) depoIds().forEach((id, i) => { if (depoVisible(i)) { add("sakla " + id, ovDepoHold(i)); add("sat " + id, ovDepoSell(i)); } });
  else if (overlay.tab === 3) { SKILLS.filter(skillVisible).forEach((sk) => add("yetenek " + sk.id, skillRect(sk), 32)); add("yetenek al", SK_BUY); for (let i = 0; i < SK_ROWCOUNT(); i++) add("dal " + i, skillChipRect(i), 24); }
  else if (overlay.tab === 4 && overlay.helperView === 1) { add("plan geri", ovPlanBack(), 18); planActs().forEach((a) => add("plan " + a.act + " " + a.id, a, 18)); }
  else if (overlay.tab === 4) { if (helperCount(state, "coord") > 0) add("koordinatör planı", ovPlanBtn(), 24); HELPER_ORDER.forEach((id, i) => add("yardımcı " + id, ovHelperBtn(i))); HELPER_SET_KEYS.forEach((key, i) => add("ayar " + key, ovHelperSetting(i))); }
  else if (overlay.tab === 8) { add("fotoğraf çek", ovStatsBtn(0), 24); add("çiftliğim kartı", ovStatsBtn(1), 24); }
  else if (overlay.tab === DEFTER_TAB) defterTargets().forEach((t) => add(t.name, t.rect, t.min));
  else if (overlay.tab === TESIS_TAB) tesisTargets().forEach((t) => add(t.name, t.rect, t.min));
  else if (overlay.tab === MELEZ_TAB) hybridButtons().forEach((hb) => add(hb.name, hb, 24));
  else if (overlay.tab === 10) GUIDE_SECTIONS.slice(0, guideSecCount()).forEach((n, i) => add("rehber " + n, guideTabRect(i), 24));
  else if (overlay.tab === 9) DEFENSE_ORDER.forEach((id, i) => add("önlem " + id, ovDefenseBtn(i)));
  else if (overlay.tab === 6) ORCHARD.trees.forEach((t, i) => add("ağaç " + t.id, ovTreeBtn(i)));
  else if (overlay.tab === 5) {
    if (overlay.farmView === 2) { add("geri", ovPerkBack(), 24); add("yeniden doğ", ovRebirthGo(), 24); if (state.prestige.count >= LEGEND.minCount) add("efsane", ovLegendBtn(), 24); }
    else if (overlay.farmView === 1) { if (overlay.perkConfirm) { add("onayla", ovPerkDlgBtn(true), 24); add("vazgeç", ovPerkDlgBtn(false), 24); } else { perkTargets().forEach((t) => add("tohum " + t.perk, t, 26)); add("geri", ovPerkBack(), 24); add("dağıt", ovPerkRespec(), 24); } }
    else { UPGRADE_ORDER.forEach((id, i) => add("yatırım " + id, ovUpgradeBtn(i))); add("sera", ovFarmGHBtn()); add("yeniden doğ", ovRebirthBtn()); add("tohum harca", ovPerkOpenBtn()); }
  }
  OV.y += up; OV.h -= up;
  return out;
}
