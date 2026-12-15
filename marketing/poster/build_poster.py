"""Builds the LoveAlarm 4-panel comic poster from the character cutouts.

    python marketing/poster/build_poster.py

Design space is 1080x1920 (9:16); the script renders at SS x that and downsamples
to 1600x2844, then writes both copies used by the repo:

    docs/poster.png
    marketing/poster/lovealarm-poster.png

Inputs (committed, so the poster is reproducible):
    marketing/poster/characters/boy.webp
    marketing/poster/characters/girl.webp
    assets/icon.png
    node_modules/@expo-google-fonts/dm-sans/**  (the app's own DM Sans)
"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE_W, BASE_H = 1080, 1920
SS = 3                 # supersampling factor for the render
OUT_W, OUT_H = 1600, 2844

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

BOY = HERE / "characters" / "boy.webp"
GIRL = HERE / "characters" / "girl.webp"
ICON = ROOT / "assets" / "icon.png"
DM = ROOT / "node_modules" / "@expo-google-fonts" / "dm-sans"
FONT_BLACK = DM / "900Black" / "DMSans_900Black.ttf"
FONT_BOLD = DM / "700Bold" / "DMSans_700Bold.ttf"
FONT_SEMI = DM / "600SemiBold" / "DMSans_600SemiBold.ttf"
FONT_MED = DM / "500Medium" / "DMSans_500Medium.ttf"
FONT_REG = DM / "400Regular" / "DMSans_400Regular.ttf"

OUTS = [ROOT / "docs" / "poster.png", HERE / "lovealarm-poster.png"]

INK = (28, 24, 26)
PAGE = (251, 243, 234)
WHITE = (255, 253, 248)


def S(*vals):
    return tuple(int(round(v * SS)) for v in vals)


def font(path, size):
    return ImageFont.truetype(path, int(round(size * SS)))


def vgrad(w, h, top, bottom):
    """Vertical gradient RGB image in SS pixels."""
    t = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    cols = np.array(top, np.float32) + (np.array(bottom, np.float32) - np.array(top, np.float32)) * t
    arr = np.repeat(cols[:, None, :], w, axis=1)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def hgrad(w, h, left, right, mid=None):
    t = np.linspace(0.0, 1.0, w, dtype=np.float32)[:, None]
    if mid is None:
        cols = np.array(left, np.float32) + (np.array(right, np.float32) - np.array(left, np.float32)) * t
    else:
        first = np.array(left, np.float32) + (np.array(mid, np.float32) - np.array(left, np.float32)) * (t / 0.5)
        second = np.array(mid, np.float32) + (np.array(right, np.float32) - np.array(mid, np.float32)) * ((t - 0.5) / 0.5)
        cols = np.where(t < 0.5, first, second)
    arr = np.repeat(cols[None, :, :], h, axis=0)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def diag_grad(w, h, c0, c1):
    """Diagonal gradient RGB image (c0 top-left, c1 bottom-right)."""
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    t = x * 0.72 + y * 0.28
    arr = np.array(c0, np.float32)[None, None, :] + (
        np.array(c1, np.float32) - np.array(c0, np.float32)
    )[None, None, :] * t[:, :, None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


_CHAR_CACHE = {}

# The two cutouts were authored at 1728x2304; all placement numbers below are in
# that space, so resize to it regardless of the committed file size.
SRC_W, SRC_H = 1728, 2304


def load_char(path, scale):
    key = (path, scale)
    if key not in _CHAR_CACHE:
        im = Image.open(path).convert("RGBa")
        size = (int(round(SRC_W * scale * SS)), int(round(SRC_H * scale * SS)))
        _CHAR_CACHE[key] = im.resize(size, Image.LANCZOS).convert("RGBA")
    return _CHAR_CACHE[key]


def heart_points(cx, cy, size, n=80):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * size / 32.0, cy + y * size / 32.0))
    return pts


def draw_heart_signal(d, cx, cy, heart_size, ring_radii, color, width, with_cross_ticks=False, arcs=((20, 160), (-160, -20))):
    """Radar-style heart icon: heart in the middle + signal arcs on both sides."""
    for r in ring_radii:
        for a0, a1 in arcs:
            d.arc(S(cx - r, cy - r, cx + r, cy + r), a0, a1, fill=color, width=int(round(width * SS)))
    pts = heart_points(cx, cy - heart_size * 0.04, heart_size)
    d.polygon([S(x, y) for x, y in pts], fill=color)


def blossom_cluster(d, cx, cy, rx, ry, rng, palette, n=26, rmin=14, rmax=30):
    for _ in range(n):
        a = rng.uniform(0, math.tau)
        rad = rng.uniform(0, 1) ** 0.6
        x = cx + math.cos(a) * rx * rad
        y = cy + math.sin(a) * ry * rad
        r = rng.uniform(rmin, rmax)
        col = rng.choice(palette)
        d.ellipse(S(x - r, y - r * 0.9, x + r, y + r * 0.9), fill=col)


def blob(d, x, y, r, color):
    d.ellipse(S(x - r, y - r, x + r, y + r), fill=color)


def soften(img, radius=0.9):
    """Blur the painted backdrop so it reads as depth-of-field behind the art."""
    return img.filter(ImageFilter.GaussianBlur(radius * SS))


def vignette(img, amount=0.10):
    arr = np.asarray(img.convert("RGBA")).astype(np.float32)
    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    f = 1 - amount * np.clip((r - 0.55) / 0.9, 0, 1) ** 1.5
    arr[..., :3] *= f[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def petal(d, x, y, size, angle, color):
    pet = Image.new("RGBA", (int(size * 2 * SS), int(size * 2 * SS)), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pet)
    pd.ellipse(S(2, size * 0.45, size * 2 - 2, size * 1.55), fill=color + (235,))
    pet = pet.rotate(angle, resample=Image.BICUBIC)
    return pet, (int(round(x * SS - pet.size[0] / 2)), int(round(y * SS - pet.size[1] / 2)))


def paste_rotated(base, sprite, center):
    """Paste RGBA sprite centered at (base-unit) center onto base (SS pixel coords)."""
    x = int(round(center[0] * SS - sprite.size[0] / 2))
    y = int(round(center[1] * SS - sprite.size[1] / 2))
    base.alpha_composite(sprite, (x, y)) if base.mode == "RGBA" else base.paste(sprite, (x, y), sprite)


def wrap(d, text, fnt, max_w_base):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=fnt) <= max_w_base * SS or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def fit(d, text, path, size, max_w):
    """Largest size <= size whose rendered width fits max_w base units."""
    while size > 8 and d.textlength(text, font=font(path, size)) > max_w * SS:
        size -= 0.5
    return font(path, size)


def draw_lines_centered(d, lines, cx, top, fnt, fill, line_h):
    y = top
    for ln in lines:
        d.text(S(cx, y), ln, font=fnt, fill=fill, anchor="ma")
        y += line_h


# ----------------------------------------------------------------------------
# Panel 1: boy close-up on a sunny city street
# ----------------------------------------------------------------------------
def build_panel1(w=496, h=620):
    W, H = w * SS, h * SS
    img = vgrad(W, H, (176, 219, 240), (233, 244, 246)).convert("RGBA")
    d = ImageDraw.Draw(img)

    # distant buildings
    def building(x0, y0, x1, y1, col, win_col=None):
        d.rectangle(S(x0, y0, x1, y1), fill=col)
        if win_col:
            for wy in range(y0 + 16, y1 - 18, 34):
                for wx in range(x0 + 12, x1 - 16, 26):
                    d.rectangle(S(wx, wy, wx + 13, wy + 19), fill=win_col)

    building(0, 150, 108, 460, (219, 204, 189), (196, 182, 170))
    building(96, 88, 216, 460, (203, 216, 226), (178, 195, 209))
    building(292, 140, 408, 460, (228, 212, 194), (206, 190, 174))
    building(400, 76, 496, 460, (196, 211, 223), (172, 190, 204))

    # trees
    for cx, cy, r, col in [(64, 404, 46, (160, 198, 152)), (88, 372, 34, (176, 212, 164)),
                           (438, 398, 42, (162, 200, 154)), (420, 366, 30, (180, 216, 168))]:
        blob(d, cx, cy, r, col)

    # sidewalk / street
    d.rectangle(S(0, 446, w, h), fill=(236, 222, 204))
    d.rectangle(S(0, 446, w, 454), fill=(214, 196, 176))
    d.rectangle(S(0, 520, w, 540), fill=(228, 212, 192))

    # soft sun haze top
    haze = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze)
    hd.ellipse(S(-60, -120, 280, 200), fill=(255, 255, 240, 80))
    img.alpha_composite(haze.filter(ImageFilter.GaussianBlur(18 * SS)))

    # boy
    scale = 0.30
    img = vignette(soften(img))
    ch = load_char(BOY, scale)
    px = 18  # base units, relative to panel
    py = 75 - 136 * scale
    img.alpha_composite(ch, (int(px * SS), int(round(py * SS))))
    return img


# ----------------------------------------------------------------------------
# Panel 2: girl close-up on a cherry-blossom street
# ----------------------------------------------------------------------------
def build_panel2(w=496, h=620):
    W, H = w * SS, h * SS
    rng = random.Random(7)
    img = vgrad(W, H, (250, 226, 236), (252, 242, 240)).convert("RGBA")
    d = ImageDraw.Draw(img)

    # distant buildings
    d.rectangle(S(0, 190, 92, 470), fill=(231, 218, 210))
    for wy in range(210, 450, 34):
        for wx in range(12, 80, 26):
            d.rectangle(S(wx, wy, wx + 13, wy + 19), fill=(210, 196, 190))
    d.rectangle(S(392, 150, 496, 470), fill=(236, 223, 216))
    for wy in range(170, 450, 34):
        for wx in range(404, 480, 26):
            d.rectangle(S(wx, wy, wx + 13, wy + 19), fill=(214, 200, 194))

    # blossom trees
    pal = [(247, 196, 214), (251, 216, 230), (241, 176, 200), (253, 229, 237)]
    for tx in (58, 410, 120, 462):
        d.rectangle(S(tx - 5, 300, tx + 5, 472), fill=(156, 116, 108))
    blossom_cluster(d, 56, 252, 78, 92, rng, pal, n=34, rmin=16, rmax=32)
    blossom_cluster(d, 430, 226, 82, 104, rng, pal, n=36, rmin=16, rmax=34)
    blossom_cluster(d, 250, 60, 150, 46, rng, pal, n=26, rmin=16, rmax=30)
    blossom_cluster(d, 110, 330, 44, 40, rng, pal, n=10, rmin=12, rmax=22)
    blossom_cluster(d, 400, 326, 40, 36, rng, pal, n=9, rmin=12, rmax=20)

    # lamp post
    d.rectangle(S(120, 250, 125, 472), fill=(128, 120, 118))
    d.rounded_rectangle(S(106, 226, 140, 258), radius=S(8)[0], fill=(104, 96, 96))
    d.rounded_rectangle(S(112, 232, 134, 252), radius=S(5)[0], fill=(255, 244, 214))

    # ground
    d.rectangle(S(0, 470, w, h), fill=(247, 236, 231))
    d.rectangle(S(0, 470, w, 478), fill=(228, 210, 206))
    d.polygon([S(150, 478), S(300, 478), S(380, h), S(30, h)], fill=(242, 228, 223))
    # park strip
    d.rectangle(S(0, 446, 90, 474), fill=(178, 208, 168))
    d.rectangle(S(400, 446, w, 474), fill=(178, 208, 168))

    # petals
    for _ in range(9):
        x = rng.uniform(20, w - 20)
        y = rng.uniform(60, 440)
        sp, pos = petal(d, x, y, rng.uniform(6, 11), rng.uniform(0, 180), rng.choice(pal))
        img.alpha_composite(sp, pos)

    # girl
    scale = 0.30
    img = vignette(soften(img))
    ch = load_char(GIRL, scale)
    px = -13
    py = 74 - 169 * scale
    img.alpha_composite(ch, (int(px * SS), int(round(py * SS))))
    return img


# ----------------------------------------------------------------------------
# Panel 3: street scene, both walking toward each other, signal waves
# ----------------------------------------------------------------------------
def build_panel3(w=1000, h=392):
    W, H = w * SS, h * SS
    rng = random.Random(21)
    img = vgrad(W, H, (198, 229, 244), (250, 236, 240)).convert("RGBA")
    # sky occupies top 200 base units
    sky_h = int(202 * SS)
    sky = vgrad(W, sky_h, (190, 226, 243), (250, 238, 240)).convert("RGBA")
    img.paste(sky, (0, 0))
    d = ImageDraw.Draw(img)

    horizon = 200

    # ground / road
    d.rectangle(S(0, horizon, w, h), fill=(243, 227, 215))
    # road trapezoid toward vanishing point
    d.polygon([S(466, horizon), S(534, horizon), S(742, h), S(258, h)], fill=(206, 196, 192))
    # curbs
    d.polygon([S(466, horizon), S(452, horizon), S(238, h), S(258, h)], fill=(226, 212, 202))
    d.polygon([S(534, horizon), S(548, horizon), S(762, h), S(742, h)], fill=(226, 212, 202))
    # paving lines on the sidewalks
    for i in range(1, 8):
        yy = horizon + (h - horizon) * (i / 8.0) ** 1.7
        d.line(S(0, yy, 240, yy), fill=(232, 214, 203), width=int(1.4 * SS))
        d.line(S(760, yy, w, yy), fill=(232, 214, 203), width=int(1.4 * SS))
    d.line(S(0, horizon, w, horizon), fill=(224, 206, 192), width=int(2 * SS))

    # buildings left/right in soft perspective
    def block(x0, y0, x1, y1, col, win):
        d.rectangle(S(x0, y0, x1, y1), fill=col)
        for wy in range(y0 + 12, y1 - 12, 26):
            for wx in range(x0 + 10, x1 - 12, 22):
                d.rectangle(S(wx, wy, wx + 10, wy + 14), fill=win)

    block(-4, 20, 150, horizon + 6, (226, 208, 192), (202, 184, 170))
    block(150, 78, 262, horizon + 6, (214, 200, 191), (192, 178, 170))
    block(262, 118, 336, horizon + 6, (232, 216, 204), (210, 194, 182))
    block(856, 26, 1004, horizon + 6, (228, 210, 196), (204, 186, 172))
    block(738, 84, 856, horizon + 6, (216, 202, 193), (194, 180, 172))
    block(664, 120, 738, horizon + 6, (232, 218, 206), (210, 196, 184))

    # trees
    pal = [(247, 196, 214), (251, 216, 230), (241, 176, 200), (253, 229, 237)]
    for tx, ty, rx, ry in [(42, 112, 56, 48), (212, 124, 44, 38),
                           (958, 114, 58, 50), (788, 126, 42, 36)]:
        d.rectangle(S(tx - 4, ty + ry * 0.4, tx + 4, horizon + 14), fill=(150, 112, 104))
        blossom_cluster(d, tx, ty, rx, ry, rng, pal, n=26, rmin=13, rmax=25)
        d.rectangle(S(tx - 4, ty + ry * 0.4, tx + 4, horizon + 14), fill=(150, 112, 104))
    for tx, ty, rx, ry in [(42, 128, 48, 34), (958, 130, 50, 36)]:
        blossom_cluster(d, tx, ty, rx, ry, rng, pal, n=14, rmin=13, rmax=23)

    # lamp posts
    d.rectangle(S(304, 108, 308, horizon + 20), fill=(116, 108, 106))
    d.rounded_rectangle(S(296, 96, 316, 118), radius=S(6)[0], fill=(96, 90, 90))
    d.rounded_rectangle(S(676, 112, 680, horizon + 20), fill=(116, 108, 106))
    d.rounded_rectangle(S(668, 100, 688, 122), radius=S(6)[0], fill=(96, 90, 90))

    # distant building closing the street, plus flanking trees
    d.rectangle(S(404, 96, 596, horizon + 2), fill=(226, 212, 200))
    for wy in range(112, horizon - 14, 24):
        for wx in range(418, 582, 26):
            d.rectangle(S(wx, wy, wx + 13, wy + 14), fill=(205, 191, 182))
    d.rectangle(S(404, 96, 596, 106), fill=(212, 198, 188))
    blossom_cluster(d, 372, 150, 46, 34, rng, pal, n=16, rmin=11, rmax=21)
    blossom_cluster(d, 628, 148, 46, 34, rng, pal, n=16, rmin=11, rmax=21)

    # tiny far pedestrians
    for px_, s_ in [(482, 0.62), (521, 0.56), (462, 0.5), (540, 0.5)]:
        col = (198, 188, 184)
        d.ellipse(S(px_ - 4 * s_, horizon - 34 * s_, px_ + 4 * s_, horizon - 26 * s_), fill=col)
        d.rounded_rectangle(S(px_ - 5 * s_, horizon - 26 * s_, px_ + 5 * s_, horizon - 2 * s_), radius=S(3)[0], fill=col)

    # falling petals
    for _ in range(10):
        x = rng.uniform(20, w - 20)
        y = rng.uniform(20, h - 40)
        sp, pos = petal(d, x, y, rng.uniform(6, 10), rng.uniform(0, 180), rng.choice(pal))
        img.alpha_composite(sp, pos)

    # characters
    s = 0.205
    img = vignette(soften(img))
    ch_b = load_char(BOY, s)
    bx, by = 25, 46 - 136 * s
    img.alpha_composite(ch_b, (int(round(bx * SS)), int(round(by * SS))))
    ch_g = load_char(GIRL, s)
    gx, gy = 617, 46 - 169 * s
    img.alpha_composite(ch_g, (int(round(gx * SS)), int(round(gy * SS))))

    # signal waves radiating from the middle
    d = ImageDraw.Draw(img)
    cx, cy = 500, 250
    for r, alpha_w in [(24, 7), (42, 6), (60, 5)]:
        for a0, a1 in [(-42, 42), (138, 222)]:
            d.arc(S(cx - r, cy - r, cx + r, cy + r), a0, a1, fill=(58, 176, 214), width=int(alpha_w * SS))
    d.ellipse(S(cx - 7, cy - 7, cx + 7, cy + 7), fill=(58, 176, 214))

    # foreground blossom framing (blurred, depth of field)
    fg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    fg_pal = [(243, 183, 205), (247, 199, 217), (238, 166, 193)]
    blossom_cluster(fd, -14, 392, 62, 44, rng, fg_pal, n=16, rmin=14, rmax=28)
    blossom_cluster(fd, 1014, 394, 66, 46, rng, fg_pal, n=17, rmin=14, rmax=28)
    fg = fg.filter(ImageFilter.GaussianBlur(1.6 * SS))
    img.alpha_composite(fg)

    return img


# ----------------------------------------------------------------------------
# Panel 4: split panel, alert cards, MUTUAL MATCH bubble
# ----------------------------------------------------------------------------
def build_alert_card(rot):
    cw, chh = 158, 244
    W, H = cw * SS, chh * SS
    card = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    # body gradient
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    for y in range(H):
        t = y / H
        c = (int(255 - 6 * t), int(132 - 44 * t), int(158 - 34 * t), 255)
        bd.line([(0, y), (W, y)], fill=c)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle(S(0, 0, cw, chh), radius=int(20 * SS), fill=255)
    card.paste(body, (0, 0), mask)
    d = ImageDraw.Draw(card)
    d.rounded_rectangle(S(5, 5, cw - 5, chh - 5), radius=int(17 * SS), outline=(255, 236, 242), width=int(3.5 * SS))

    # heart signal icon
    draw_heart_signal(d, cw / 2, 72, 38, [25, 39], (255, 255, 255), 3.0)
    f_small = font(FONT_BOLD, 11.5)
    d.text(S(cw / 2, 112), "Someone nearby", font=f_small, fill=(255, 240, 244), anchor="ma")
    d.text(S(cw / 2, 128), "likes you", font=f_small, fill=(255, 240, 244), anchor="ma")
    f_big = font(FONT_BLACK, 21.5)
    d.text(S(cw / 2, 154), "R-RING!", font=f_big, fill=(255, 255, 255), anchor="ma")
    d.text(S(cw / 2, 186), "R-RING!", font=f_big, fill=(255, 255, 255), anchor="ma")
    return card.rotate(rot, resample=Image.BICUBIC, expand=True)


def build_panel4(w=1000, h=392):
    W, H = w * SS, h * SS
    rng = random.Random(33)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    left = vgrad(W, H, (254, 240, 232), (252, 228, 212)).convert("RGBA")
    right = vgrad(W, H, (254, 238, 244), (250, 222, 234)).convert("RGBA")
    lmask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(lmask).polygon([S(0, 0), S(516, 0), S(470, h), S(0, h)], fill=255)
    img.paste(left, (0, 0), lmask)
    img.paste(right, (0, 0), Image.eval(lmask, lambda v: 255 - v))
    d = ImageDraw.Draw(img)

    # diagonal divider
    d.line(S(516, 0, 470, h), fill=INK, width=int(4 * SS))

    # petals behind
    pal = [(247, 196, 214), (251, 216, 230), (241, 176, 200)]
    for _ in range(14):
        x = rng.uniform(30, w - 30)
        y = rng.uniform(20, h - 30)
        if 280 < x < 720 and 100 < y < 300:
            continue
        sp, pos = petal(d, x, y, rng.uniform(7, 12), rng.uniform(0, 180), rng.choice(pal))
        img.alpha_composite(sp, pos)

    # characters
    s = 0.205
    ch_b = load_char(BOY, s)
    bx, by = 165 - 880 * s, 22 - 136 * s
    img.alpha_composite(ch_b, (int(round(bx * SS)), int(round(by * SS))))
    ch_g = load_char(GIRL, s)
    gx, gy = 855 - 870 * s, 22 - 169 * s
    img.alpha_composite(ch_g, (int(round(gx * SS)), int(round(gy * SS))))

    # cards
    c1 = build_alert_card(-8)
    c2 = build_alert_card(8)
    paste_rotated(img, c1, (372, 170))
    paste_rotated(img, c2, (556, 182))

    # bubble
    d = ImageDraw.Draw(img)
    bub = (318, 292, 702, 380)
    d.rounded_rectangle(S(*bub), radius=int(22 * SS), fill=(255, 221, 231), outline=(228, 120, 152), width=int(4 * SS))
    d.text(S(510, 300), "MUTUAL MATCH!", font=font(FONT_BLACK, 31), fill=(214, 44, 96), anchor="ma")
    d.text(S(510, 341), "You both said yes.", font=font(FONT_BOLD, 21), fill=INK, anchor="ma")
    return img


# ----------------------------------------------------------------------------
# Bottom banner
# ----------------------------------------------------------------------------
def build_banner(w=1000, h=320):
    W, H = w * SS, h * SS
    grad = hgrad(W, H, (94, 206, 230), (243, 163, 190), mid=(150, 205, 226)).convert("RGBA")
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle(S(0, 0, w, h), radius=int(28 * SS), fill=255)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    img.paste(grad, (0, 0), mask)

    # soft highlight blobs
    hi = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    hd.ellipse(S(-80, -140, 420, 160), fill=(255, 255, 255, 36))
    hd.ellipse(S(560, 180, 1080, 460), fill=(255, 255, 255, 26))
    img.alpha_composite(hi.filter(ImageFilter.GaussianBlur(10 * SS)))

    # logo icon
    ic = Image.open(ICON).convert("RGBA").resize((int(88 * SS), int(88 * SS)), Image.LANCZOS)
    imask = Image.new("L", ic.size, 0)
    ImageDraw.Draw(imask).rounded_rectangle((0, 0, ic.size[0] - 1, ic.size[1] - 1), radius=int(20 * SS), fill=255)
    img.paste(ic, (int(72 * SS), int(40 * SS)), imask)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle(S(71, 39, 161, 129), radius=int(21 * SS), outline=(255, 255, 255, 235), width=int(3 * SS))

    # wordmark
    d.text(S(178, 84), "LoveAlarm", font=font(FONT_BLACK, 62), fill=(255, 255, 255), anchor="lm")

    # copy
    d.text(S(74, 150), "Rings when someone who likes you is close.", font=fit(d, "Rings when someone who likes you is close.", FONT_BOLD, 30.5, 620), fill=(255, 255, 255), anchor="la")
    d.text(S(74, 204), "PUBLIC BETA TEST · v1.1.1 · ANDROID 8.0+", font=fit(d, "PUBLIC BETA TEST · v1.1.1 · ANDROID 8.0+", FONT_BOLD, 24, 620), fill=(255, 255, 255), anchor="la")
    d.text(S(74, 242), "Offline · Bluetooth LE · Open Source · MIT", font=fit(d, "Offline · Bluetooth LE · Open Source · MIT", FONT_SEMI, 23, 620), fill=(240, 250, 253), anchor="la")
    d.text(S(74, 277), "github.com/EvilPhonix/lovealarm", font=font(FONT_SEMI, 23), fill=(240, 250, 253), anchor="la")

    # phone mockup on the right
    phone = Image.new("RGBA", (int(220 * SS), int(352 * SS)), (0, 0, 0, 0))
    pd = ImageDraw.Draw(phone)
    pw, ph = 220, 352
    pd.rounded_rectangle(S(0, 0, pw, ph), radius=int(34 * SS), fill=(26, 28, 38))
    pd.rounded_rectangle(S(4, 4, pw - 4, ph - 4), radius=int(31 * SS), outline=(92, 96, 112), width=int(2 * SS))
    scr = hgrad(int((pw - 16) * SS), int((ph - 16) * SS), (104, 208, 230), (244, 168, 194))
    smask = Image.new("L", scr.size, 0)
    ImageDraw.Draw(smask).rounded_rectangle((0, 0, scr.size[0] - 1, scr.size[1] - 1), radius=int(25 * SS), fill=255)
    phone.paste(scr, (int(8 * SS), int(8 * SS)), smask)
    pd = ImageDraw.Draw(phone)
    # notch
    pd.rounded_rectangle(S(pw / 2 - 30, 16, pw / 2 + 30, 28), radius=int(6 * SS), fill=(26, 28, 38))
    # icon + copy
    draw_heart_signal(pd, pw / 2, 96, 44, [28, 44], (255, 255, 255), 3.2)
    pd.text(S(pw / 2, 146), "Someone nearby", font=font(FONT_BOLD, 19), fill=(255, 255, 255), anchor="ma")
    pd.text(S(pw / 2, 170), "likes you", font=font(FONT_BOLD, 19), fill=(255, 255, 255), anchor="ma")
    f_sm = font(FONT_REG, 12.5)
    lines = wrap(pd, "The app keeps one-sided admirers masked until you like them back.", f_sm, 168)
    y = 214
    for ln in lines:
        pd.text(S(pw / 2, y), ln, font=f_sm, fill=(255, 246, 249), anchor="ma")
        y += 19

    # clip phone to banner rounded mask
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    layer.alpha_composite(phone, (int(790 * SS), int(4 * SS)))
    clipped = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    clipped.paste(layer, (0, 0), mask)
    img.alpha_composite(clipped)
    return img


# ----------------------------------------------------------------------------
# Compose
# ----------------------------------------------------------------------------
def main():
    canvas = Image.new("RGBA", (BASE_W * SS, BASE_H * SS), PAGE + (255,))

    def frame(x0, y0, x1, y1):
        ImageDraw.Draw(canvas).rectangle(S(x0, y0, x1, y1), outline=INK, width=int(3.5 * SS))

    p1 = build_panel1()
    canvas.alpha_composite(p1, (int(40 * SS), int(40 * SS)))
    frame(40, 40, 536, 660)

    p2 = build_panel2()
    canvas.alpha_composite(p2, (int(544 * SS), int(40 * SS)))
    frame(544, 40, 1040, 660)

    p3 = build_panel3()
    canvas.alpha_composite(p3, (int(40 * SS), int(676 * SS)))
    frame(40, 676, 1040, 1068)

    p4 = build_panel4()
    canvas.alpha_composite(p4, (int(40 * SS), int(1088 * SS)))
    frame(40, 1088, 1040, 1480)

    banner = build_banner()
    canvas.alpha_composite(banner, (int(40 * SS), int(1548 * SS)))

    d = ImageDraw.Draw(canvas)

    # caption box (top centre)
    cap = (352, 52, 728, 206)
    d.rounded_rectangle(S(*cap), radius=int(4 * SS), fill=WHITE, outline=INK, width=int(3.5 * SS))
    d.text(S(540, 68), "Two people. One secret.", font=fit(d, "Two people. One secret.", FONT_BLACK, 28, 340), fill=INK, anchor="ma")
    d.text(S(540, 112), "They secretly liked each other", font=font(FONT_REG, 19.5), fill=INK, anchor="ma")
    d.text(S(540, 138), "on LoveAlarm…", font=font(FONT_REG, 19.5), fill=INK, anchor="ma")
    d.text(S(540, 168), "but neither knew.", font=font(FONT_REG, 19.5), fill=INK, anchor="ma")

    # panel 3 captions
    c3a = (58, 682, 340, 734)
    d.rounded_rectangle(S(*c3a), radius=int(4 * SS), fill=WHITE, outline=INK, width=int(3 * SS))
    d.text(S(199, 694), "Just one street apart…", font=fit(d, "Just one street apart…", FONT_BOLD, 21, 262), fill=INK, anchor="ma")

    c3b = (426, 988, 654, 1056)
    d.rounded_rectangle(S(*c3b), radius=int(4 * SS), fill=WHITE, outline=INK, width=int(3 * SS))
    d.text(S(540, 998), "Bluetooth LE finding", font=fit(d, "Bluetooth LE finding", FONT_BOLD, 17.5, 208), fill=INK, anchor="ma")
    d.text(S(540, 1024), "a nearby phone…", font=fit(d, "a nearby phone…", FONT_BOLD, 17.5, 208), fill=INK, anchor="ma")

    final = canvas.convert("RGB").resize((OUT_W, OUT_H), Image.LANCZOS)
    for out in OUTS:
        final.save(out, optimize=True)
        print("saved", out, final.size)


if __name__ == "__main__":
    main()
