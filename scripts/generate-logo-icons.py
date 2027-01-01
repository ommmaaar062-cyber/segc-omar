"""Generate SEGC icons from Omar's logo (معًا نحو النجاح).

Source: workspace/user/files/1000041027_0_ke53.png (1254x1254, black corners).
Outputs PWA icons, logo, share image and Android launcher PNGs.
Run: python3 scripts/generate-logo-icons.py
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.expanduser("~/workspace/user/files/1000041027_0_ke53.png")
ICONS = os.path.join(ROOT, "public", "icons")
RES = os.path.join(ROOT, "android-app", "app", "src", "main", "res")
WHITE = (255, 255, 255, 255)

src = Image.open(SRC).convert("RGB")
w, h = src.size
# Crop inset to remove black corners outside the rounded blue frame.
inset = int(w * 0.022)
logo = src.crop((inset, inset, w - inset, h - inset)).convert("RGBA")
# Fill any remaining near-black corner pixels with white.
px = logo.load()
lw, lh = logo.size
for y in range(lh):
    for x in range(lw):
        r, g, b, a = px[x, y]
        if r < 18 and g < 18 and b < 18:
            px[x, y] = WHITE

os.makedirs(ICONS, exist_ok=True)

def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    print(path, img.size)

# Full logo + PWA icons (any purpose: logo fills the tile).
save(logo.resize((1024, 1024), Image.LANCZOS), os.path.join(ICONS, "logo.png"))
save(logo.resize((512, 512), Image.LANCZOS), os.path.join(ICONS, "icon-512.png"))
save(logo.resize((192, 192), Image.LANCZOS), os.path.join(ICONS, "icon-192.png"))
save(logo.resize((180, 180), Image.LANCZOS), os.path.join(ICONS, "apple-touch-icon.png"))
save(logo.resize((64, 64), Image.LANCZOS), os.path.join(ICONS, "favicon-64.png"))

# Maskable: logo inside safe zone on white.
mask = Image.new("RGBA", (512, 512), WHITE)
inner = logo.resize((410, 410), Image.LANCZOS)
mask.alpha_composite(inner, (51, 51))
save(mask, os.path.join(ICONS, "maskable-512.png"))

# Share image 1200x630: logo centered on white.
share = Image.new("RGBA", (1200, 630), WHITE)
s = logo.resize((600, 600), Image.LANCZOS)
share.alpha_composite(s, (300, 15))
save(share, os.path.join(ICONS, "share.png"))

# Android legacy launcher PNGs, square + round.
for name, size in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    folder = os.path.join(RES, "mipmap-" + name)
    save(logo.resize((size, size), Image.LANCZOS), os.path.join(folder, "ic_launcher.png"))
    rnd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    m = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, size * 4, size * 4], fill=255)
    m = m.resize((size, size), Image.LANCZOS)
    rnd.paste(logo.resize((size, size), Image.LANCZOS), (0, 0), m)
    save(rnd, os.path.join(folder, "ic_launcher_round.png"))

# Adaptive foreground (API 26+): logo padded into safe zone, transparent bg.
for name, size in {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}.items():
    fg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    inner_size = int(size * 0.78)
    off = (size - inner_size) // 2
    fg.alpha_composite(logo.resize((inner_size, inner_size), Image.LANCZOS), (off, off))
    save(fg, os.path.join(RES, "drawable-" + name, "ic_launcher_foreground.png"))
print("done")
