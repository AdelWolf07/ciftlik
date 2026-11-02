# pixelapi ile hareketsiz objeler

Maden ocağı, oduncu, demirci ve pazar tezgâhı `api.pixelapi.dev` (FLUX schnell, `POST /v1/image/generate`) ile üretilir; karakterler Pixellab'da kalır.

- `istemler.json`: obje istemleri. `uret.py <ad> [tohum]`: üretir, `ham/` altına kaydeder (git dışı). Anahtar yalnız `PIXELAPI_KEY` ortam değişkeninden okunur; repoya yazılmaz.
- `yap.py`: `ham/` görsellerini şeffaflaştırır (kenardan taşırma), filigran şeridini kırpar, küçültüp 24 renge indirir ve `assets/village.png` şeridini yazar (maden/oduncu/demirci 64x56, tezgâh 48x48, alta hizalı).
- Deneme planı: 300 kredi, görsel başına 1,2 kredi (arka plan silme 18 kredi, bu yüzden düz magenta zemin + kendi kodumuzla silinir). Üretilen görselin köşesinde "Trial usage" filigranı çıkar; `yap.py` kırpar.
- `yap_damar.py`: `ham/damar_*` -> `assets/damarlar.png` (demir, kömür, gümüş, altın damarı, 40x40 kareler).
- Görseller palet testinden muaftır (`ui.js`), Pixellab görselleri gibi.
- Hasat ikonları: `istemler_urun.json` + `uret_urun.py <ad|hepsi> [tohum]` (512 px, görsel başına 1,2 kredi; hız sınırına takılırsa bekleyip yeniden dene), `yap_urun.py` -> `assets/produce.png` (16x16, dikey şerit, sıra `HARVEST_ART` ile aynı: core.js). Oyunda `drawHarvest()` önce bu şeridi kullanır, yüklenmezse crops.png olgun karesine döner. Seçilen tohumlar `yap_urun.py` içindeki `TOHUM`'da; ejder meyvesi cyan zeminde üretilir (pembe silinmesin diye).
