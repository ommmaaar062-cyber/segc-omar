"""Generate legacy launcher PNGs (all densities) matching the SEGC web
icon: blue rounded square, white open book, three rising arrows
(white / light blue / yellow). Run: python3 generate-icons.py
Requires Pillow. Adaptive icons (API 26+) live in mipmap-anydpi-v26/.
CI runs this before Gradle because PNGs are not pushed in snapshots."""
import os
from PIL import Image, ImageDraw

BLUE = (11, 83, 196, 255)
DARK = (10, 68, 168, 255)
LIGHT = (125, 190, 245, 255)
WHITE = (255, 255, 255, 255)
PALE = (232, 240, 252, 255)
YELLOW = (245, 197, 66, 255)
DENSITIES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    "app", "src", "main", "res")

def arrow(d, cx, top, bottom, color, u):
    w = 3.2 * u
    d.polygon([(cx - 5.5 * u, top + 8 * u), (cx + 5.5 * u, top + 8 * u),
               (cx, top)], fill=color)
    d.rounded_rectangle([cx - w / 2, top + 7 * u, cx + w / 2, bottom],
                        radius=w / 2, fill=color)

def draw(size):
    S = 4
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = size * S / 64.0
    d.rounded_rectangle([1 * u, 1 * u, 63 * u, 63 * u], radius=14 * u, fill=BLUE)
    d.ellipse([-18 * u, -14 * u, 26 * u, 22 * u], fill=DARK)
    d.ellipse([42 * u, 40 * u, 78 * u, 74 * u], fill=(28, 108, 212, 255))
    arrow(d, 19 * u, 20 * u, 33 * u, WHITE, u)
    arrow(d, 32 * u, 14 * u, 33 * u, LIGHT, u)
    arrow(d, 45 * u, 8 * u, 33 * u, YELLOW, u)
    d.polygon([(10 * u, 38 * u), (31 * u, 36.5 * u), (31 * u, 54 * u),
               (10 * u, 52.5 * u)], fill=WHITE)
    d.polygon([(54 * u, 38 * u), (33 * u, 36.5 * u), (33 * u, 54 * u),
               (54 * u, 52.5 * u)], fill=PALE)
    for y in (41, 45, 49):
        d.line([14 * u, y * u, 27 * u, (y - 0.7) * u], fill=LIGHT, width=int(1.8 * u))
        d.line([37 * u, (y - 0.7) * u, 50 * u, y * u], fill=LIGHT, width=int(1.8 * u))
    d.line([10 * u, 53.5 * u, 32 * u, 55 * u, 54 * u, 53.5 * u],
           fill=YELLOW, width=int(2 * u))
    d.rounded_rectangle([13 * u, 56.5 * u, 51 * u, 58.5 * u], radius=u, fill=DARK)
    return img.resize((size, size), Image.LANCZOS)

for name, px in DENSITIES.items():
    folder = os.path.join(BASE, "mipmap-" + name)
    os.makedirs(folder, exist_ok=True)
    icon = draw(px)
    icon.save(os.path.join(folder, "ic_launcher.png"))
    icon.save(os.path.join(folder, "ic_launcher_round.png"))
    print(name, px)
