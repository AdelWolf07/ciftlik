"""Pixellab 32x32 karakter karelerinden assets/chars.png üretir (sütun düzeni CHAR_COLS, satır düzeni CHAR_ROWS: src/scene.js)."""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "pixellab")
OUT = os.path.join(HERE, "..", "..", "assets", "chars.png")
C = 32
COLS = ["down0", "down1", "down2", "down3", "up0", "up1", "up2", "up3", "side0", "side1", "side2", "side3", "dig0", "dig1", "pull0", "pull1", "give0", "give1", "fish0", "fish1"]
ROWS = ["farmer", "planter", "seller", "fisher", "coord", "trader", "miner"]
DIR = {"down": "south", "up": "north", "side": "east"}


def shift(img, dx, dy):
    o = Image.new("RGBA", (C, C), (0, 0, 0, 0))
    o.alpha_composite(img, (dx, dy))
    return o


def load(p):
    return Image.open(p).convert("RGBA")


def role_frames(role):
    rot = {d: load(os.path.join(SRC, role, "rot", d + ".png")) for d in ("south", "east", "north")}
    walk_dir = os.path.join(SRC, role, "walk")
    f = {}
    for kind, d in DIR.items():
        for n in range(4):
            p = os.path.join(walk_dir, d, "frame_%03d.png" % n)
            if os.path.exists(p):
                f["%s%d" % (kind, n)] = load(p)
            else:  # yürüme karesi yok: duruş + 1 px sekme (yer tutucu)
                f["%s%d" % (kind, n)] = shift(rot[d], 0, 0 if n % 2 == 0 else -1)
    # eylem kareleri: Pixellab eylem animasyonundan 2. ve 4. kare (act/<eylem>/, doğuya bakar); yoksa duruşun küçük hareketi (yer tutucu)
    for kind in ("dig", "pull", "give", "fish"):
        act = [os.path.join(SRC, role, "act", kind, "frame_%03d.png" % n) for n in (2, 4)]
        if all(os.path.exists(p) for p in act):
            f[kind + "0"], f[kind + "1"] = load(act[0]), load(act[1])
        else:
            f[kind + "0"] = rot["east"]
            f[kind + "1"] = shift(rot["east"], 1, 1)
    return f


def old_role(role_idx, old):
    """Eski 16 px satırı 2 kat büyütür; ayak hizası Pixellab karelerine uysun diye 8 px aşağıdan başlar."""
    row = {}
    for c, name in enumerate(COLS):
        cell = old.crop((c * 16, role_idx * 16, c * 16 + 16, role_idx * 16 + 16)).resize((C, C), Image.NEAREST)
        row[name] = cell
    return row


def miner_frames():
    """Madenci (yer tutucu): çiftçi karelerinin hasır şapka sarısı çelik grisine boyanır (kask). Pixellab'lı gerçek madenci sonra çizilir (pixellab/miner/ varsa o kullanılır)."""
    f = role_frames("farmer")
    for name, img in f.items():
        img = img.copy(); px = img.load()
        for y in range(C):
            for x in range(C):
                r, g, b, a = px[x, y]
                if a and r > 190 and g > 140 and b < 100 and r > g:
                    lum = (r + g) / 2
                    px[x, y] = (159, 180, 199, a) if lum > 210 else (111, 132, 153, a)
        f[name] = img
    return f


def main():
    old = load(os.path.join(SRC, "chars16_eski.png"))
    sheet = Image.new("RGBA", (C * len(COLS), C * len(ROWS)), (0, 0, 0, 0))
    for r, role in enumerate(ROWS):
        frames = role_frames(role) if os.path.isdir(os.path.join(SRC, role)) else miner_frames() if role == "miner" else old_role(r, old)
        for c, name in enumerate(COLS):
            sheet.alpha_composite(frames[name], (c * C, r * C))
    sheet.save(OUT)
    print("yazıldı:", OUT, sheet.size)


if __name__ == "__main__":
    main()
