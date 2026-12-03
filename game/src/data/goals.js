// Hedef zinciri (K95): sıralı, ödüllü hedefler; ilk dakikalardan Efsane'ye kadar hep yakın bir hedef olsun diye.
// Zincir kalıcıdır (yeniden doğuşta sıfırlanmaz); biten hedefler state.goalsDone[id] = true. Her hedef: id, name, desc, f(state) -> ilerleme 0..1, reward { money | points | seeds }.
// Ödül küçük tutulur (sim zinciri çalıştırır, K99): para erken oyunda ivme verir; yetenek puanı yalnızca 4 kilometre taşında, Altın Tohum yalnızca geç hedeflerde. İlk 3 turda payı %8 altında.
const pr = (v, n) => v / n;
const skillCount = (s) => Object.keys(s.skills).length;
const GOALS = [
  { id: "g_harvest1", name: "İlk hasat", desc: "Bir ürün hasat et", f: (s) => pr(s.harvests, 1), reward: { money: 30 } },
  { id: "g_sell1", name: "İlk satış", desc: "Ürünlerini sat", f: (s) => pr(s.soldTotal, 40), reward: { money: 40 } },
  { id: "g_harvest10", name: "10 hasat", desc: "Toplam 10 hasat yap", f: (s) => pr(s.harvests, 10), reward: { money: 80 } },
  { id: "g_farmer1", name: "İlk çiftçi", desc: "Bir çiftçi tut", f: (s) => pr(s.farmers, 1), reward: { money: 120 } },
  { id: "g_plots11", name: "Daha geniş tarla", desc: "Tarla sayısını 11 yap", f: (s) => pr(s.plots.length, 11), reward: { money: 200 } },
  { id: "g_planter1", name: "Ekici", desc: "Bir ekici tut", f: (s) => pr(s.helpers.planter, 1), reward: { money: 250 } },
  { id: "g_order1", name: "İlk sipariş", desc: "Bir siparişi teslim et", f: (s) => pr(s.stats.orders, 1), reward: { money: 300 } },
  { id: "g_seller1", name: "Satıcı", desc: "Bir satıcı tut", f: (s) => pr(s.helpers.seller, 1), reward: { money: 400 } },
  { id: "g_sell1k", name: "1K satış", desc: "Toplam 1.000 satış yap", f: (s) => pr(s.soldTotal, 1e3), reward: { money: 400 } },
  { id: "g_hen1", name: "İlk tavuk", desc: "Kümese tavuk al", f: (s) => pr(s.hens, 1), reward: { money: 600 } },
  { id: "g_farmer3", name: "3 çiftçi", desc: "Üç çiftçi tut", f: (s) => pr(s.farmers, 3), reward: { money: 900 } },
  { id: "g_plots16", name: "Bütün tarla", desc: "Tarla sayısını 16 yap", f: (s) => pr(s.plots.length, 16), reward: { money: 1500 } },
  { id: "g_skill3", name: "Yetenek yolu", desc: "3 yetenek aç", f: (s) => pr(skillCount(s), 3), reward: { money: 1200 } },
  { id: "g_quest3", name: "Günlük görevler", desc: "3 günlük görev tamamla", f: (s) => pr(s.stats.quests, 3), reward: { money: 2000 } },
  { id: "g_sell10k", name: "10K satış", desc: "Toplam 10.000 satış yap", f: (s) => pr(s.soldTotal, 1e4), reward: { money: 2000 } },
  { id: "g_harvest100", name: "100 hasat", desc: "Toplam 100 hasat yap", f: (s) => pr(s.harvests, 100), reward: { money: 3000 } },
  { id: "g_barn", name: "Ahır", desc: "Ahırı satın al", f: (s) => (s.barn ? 1 : 0), reward: { money: 3000 } },
  { id: "g_upg5", name: "Yatırımcı", desc: "Yatırım seviyelerinin toplamını 5 yap", f: (s) => pr(s.upgrades.growth + s.upgrades.sell + s.upgrades.harvest, 5), reward: { money: 4000 } },
  { id: "g_cow2", name: "Süt çiftliği", desc: "2 inek al", f: (s) => pr(s.cows, 2), reward: { money: 6000 } },
  { id: "g_milk100", name: "Süt toplayıcısı", desc: "Toplam 100 süt topla", f: (s) => pr(s.stats.milk, 100), reward: { money: 9000 } },
  { id: "g_greenhouse", name: "Sera", desc: "Seranın ilk seviyesini al", f: (s) => pr(s.greenhouse, 1), reward: { money: 8000 } },
  { id: "g_coord", name: "Koordinatör", desc: "Koordinatör tut", f: (s) => pr(s.helpers.coord, 1), reward: { money: 15000 } },
  { id: "g_skill10", name: "10 yetenek", desc: "10 yetenek aç", f: (s) => pr(skillCount(s), 10), reward: { money: 20000 } },
  { id: "g_hive", name: "Arıcılık", desc: "Bir kovan kur", f: (s) => pr(s.hives, 1), reward: { money: 30000 } },
  { id: "g_honey50", name: "Bal hasadı", desc: "Toplam 50 bal topla", f: (s) => pr(s.stats.honey || 0, 50), reward: { money: 45000 } },
  { id: "g_tree", name: "Meyve bahçesi", desc: "Bir meyve ağacı dik", f: (s) => pr(s.orchard.filter(Boolean).length, 1), reward: { money: 40000 } },
  { id: "g_sell100k", name: "100K satış", desc: "Toplam 100.000 satış yap", f: (s) => pr(s.soldTotal, 1e5), reward: { points: 1 } },
  { id: "g_trade", name: "Tüccarla takas", desc: "Gezgin tüccarla bir takas yap", f: (s) => pr(s.stats.trades, 1), reward: { money: 50000 } },
  { id: "g_sheep", name: "Koyun sürüsü", desc: "Bir koyun al", f: (s) => pr(s.sheep, 1), reward: { money: 60000 } },
  { id: "g_order10", name: "Sipariş ustası", desc: "10 sipariş teslim et", f: (s) => pr(s.stats.orders, 10), reward: { money: 10000 } },
  { id: "g_defense", name: "Hazırlıklı çiftlik", desc: "Bir hava önlemi al", f: (s) => pr(s.defenses.cover + s.defenses.scarecrow + s.defenses.well, 1), reward: { money: 25000 } },
  { id: "g_fish30", name: "Balık avcısı", desc: "Toplam 30 balık tut", f: (s) => pr(s.stats.fish, 30), reward: { money: 12000 } },
  { id: "g_craft3", name: "Usta aşçı", desc: "3 farklı ürün birleştirerek keşfet", f: (s) => pr(Object.keys(s.crafted).filter((k) => s.crafted[k] > 0).length, 3), reward: { money: 8000 } },
  { id: "g_hybrid1", name: "İlk melez", desc: "İki tohumu melezle", f: (s) => pr(Object.keys(s.hybrids).length, 1), reward: { points: 1 } },
  { id: "g_sell300k", name: "300K satış", desc: "Toplam 300.000 satış yap", f: (s) => pr(s.soldTotal, 3e5), reward: { money: 20000 } },
  { id: "g_sell500k", name: "500K satış", desc: "Toplam 500.000 satış yap", f: (s) => pr(s.soldTotal, 5e5), reward: { money: 35000 } },
  { id: "g_golden5", name: "Altın Başak avcısı", desc: "5 Altın Başak yakala", f: (s) => pr(s.stats.golden, 5), reward: { money: 25000 } },
  { id: "g_harvest1000", name: "1000 hasat", desc: "Toplam 1.000 hasat yap", f: (s) => pr(s.harvests, 1000), reward: { money: 100000 } },
  { id: "g_sell1m", name: "1M satış", desc: "Toplam 1.000.000 satış yap", f: (s) => pr(s.soldTotal, 1e6), reward: { points: 1 } },
  { id: "g_rebirth1", name: "İlk yeniden doğuş", desc: "Yeniden doğ", f: (s) => pr(s.prestige.count, 1), reward: { money: 8000 } },
  { id: "g_skill20", name: "20 yetenek", desc: "20 yetenek aç", f: (s) => pr(skillCount(s), 20), reward: { money: 150000 } },
  { id: "g_harvest2000", name: "2000 hasat", desc: "Toplam 2.000 hasat yap", f: (s) => pr(s.harvests, 2000), reward: { money: 40000 } },
  { id: "g_rebirth3", name: "3 yeniden doğuş", desc: "Üç kez yeniden doğ", f: (s) => pr(s.prestige.count, 3), reward: { money: 20000 } },
  { id: "g_harvest3000", name: "3000 hasat", desc: "Toplam 3.000 hasat yap", f: (s) => pr(s.harvests, 3000), reward: { money: 60000 } },
  { id: "g_rebirth5", name: "5 yeniden doğuş", desc: "Beş kez yeniden doğ", f: (s) => pr(s.prestige.count, 5), reward: { seeds: 1 } },
  { id: "g_sell10m", name: "10M satış", desc: "Toplam 10.000.000 satış yap", f: (s) => pr(s.soldTotal, 1e7), reward: { points: 1 } },
  { id: "g_hybrid6", name: "Melez koleksiyonu", desc: "6 farklı melez keşfet", f: (s) => pr(Object.keys(s.hybrids).length, 6), reward: { points: 1 } },
  { id: "g_skill35", name: "35 yetenek", desc: "35 yetenek aç", f: (s) => pr(skillCount(s), 35), reward: { money: 1e6 } },
  { id: "g_rebirth8", name: "8 yeniden doğuş", desc: "Sekiz kez yeniden doğ", f: (s) => pr(s.prestige.count, 8), reward: { seeds: 2 } },
  { id: "g_skillall", name: "Ağacın sahibi", desc: "Bütün yetenekleri aç", f: (s) => pr(skillCount(s), SKILLS.length), reward: { money: 5e7 } },
  { id: "g_legend", name: "Efsane", desc: "Efsane Çiftlik'e ulaş", f: (s) => pr(s.legend.count, 1), reward: { seeds: 3 } },
];

// K102: günlük giriş serisi (cezasız: kaçırılırsa seri yarıya iner, sıfırlanmaz) ve haftalık sezon etkinliği.
// Ödüller para ve nadir "Altın Tohum parçası" olarak küçük tutulur: para, o turun gereken satışının (rebirthMinSold) yüzdesidir, oyunu hızlandırmaz.
const DAILY = { day: 86400000, moneyShare: 0.002, rewards: [1, 1, 2, 2, 3, 3, 0], shardDay: 7, shardsPerSeed: 4, recipes: { 3: "village_soup", 5: "corn_bread", 7: "smith" } }; // 7. günde para yerine 1 parça
const WEEKLY = {
  week: 7 * 86400000, offset: 3 * 86400000, tierMult: [1, 2.5, 5], tierShare: [0.003, 0.006, 0.012], scalePerTour: 0.5, // hafta Pazartesi başlar (epoch Perşembe)
  events: [
    { id: "w_eggs", name: "Yumurta haftası", desc: "Yumurta topla", stat: "eggs", base: 60 },
    { id: "w_fish", name: "Balık haftası", desc: "Balık tut", stat: "fish", base: 25 },
    { id: "w_orders", name: "Sipariş haftası", desc: "Sipariş teslim et", stat: "orders", base: 12 },
    { id: "w_milk", name: "Süt haftası", desc: "Süt topla", stat: "milk", base: 40 },
    { id: "w_fruit", name: "Meyve haftası", desc: "Meyve topla", stat: "fruit", base: 30 },
    { id: "w_quests", name: "Görev haftası", desc: "Günlük görev tamamla", stat: "quests", base: 7 },
    { id: "w_trades", name: "Tüccar haftası", desc: "Tüccarla takas yap", stat: "trades", base: 8 },
    { id: "w_honey", name: "Bal haftası", desc: "Bal topla", stat: "honey", base: 30 },
  ],
};
