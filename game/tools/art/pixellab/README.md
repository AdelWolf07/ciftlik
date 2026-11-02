# Pixellab karakter kaynakları (32x32)

`build_chars32.py` bu klasörden `assets/chars.png` (640x224: 20 sütun x 7 satır, kare 32x32) üretir.
- farmer: Pixellab `walking-4-frames` (güney, kuzey, doğu) + 4 yönlü duruş.
- planter, seller, fisher, coord, trader: duruş (yön) kareleri + Pixellab yürüme (satıcıda 3 yön, hepsinde var); eylem kareleri (act/): çiftçi dört eylem, ekici kazma, satıcı ve tüccar uzatma, balıkçı olta; koordinatörün eylemi yok (yer tutucu).
- miner: Pixellab v3 duruş (4 yön, kimlik 1d613587-2661-4e4d-9b58-e04189634f29); yürüme/eylem duruştan türetilir (yer tutucu).
- fisher, coord, trader: Pixellab duruş kareleri (yön); yürüme ve eylem kareleri duruştan türetilir (yer tutucu). Kimlikler: fisher 8a247c74-632b-4ce0-9765-67a81cb07747, coord e1b05203-1e0c-4c37-8f0b-7d0b4c362404, trader 6eaecd8a-183b-4c01-80b6-2c6d7dede537.
Kimlikler: farmer 660d4c59-08ea-46be-8ff5-4b4de8c2e622, planter 69aeaefe-c697-4337-aafe-3d5ae3ae5330, seller 6b590111-7161-4f32-8160-7e76e9eb0559.
