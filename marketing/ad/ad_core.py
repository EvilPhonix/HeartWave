#!/usr/bin/env python3
"""HeartWave 2D-arcade ad — core drawing helpers, palette, background, phone."""

from __future__ import annotations

import math
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BUILD = HERE / "build"
POSTER = ROOT / "marketing" / "poster" / "heartwave-endcard.png"
FONT_DIR = ROOT / "node_modules" / "@expo-google-fonts" / "manrope"

W, H = 1080, 1920
FPS = 30
DURATION = 18.5
S = 2  # supersample
SW, SH = W * S, H * S

# palette
INK = (18, 47, 56)
CREAM = (255, 245, 230)
WHITE = (255, 255, 255)
CYAN = (0, 210, 227)
CYAN_D = (0, 170, 192)
CYAN_DD = (0, 138, 160)
CYAN_L = (128, 232, 241)
ROSE = (255, 92, 138)
ROSE_D = (214, 52, 104)
ROSE_L = (255, 168, 194)
YELLOW = (255, 209, 102)
ORANGE = (255, 150, 66)
SKIN = (255, 214, 184)
SKIN_D = (238, 180, 150)
ASPHALT = (35, 64, 86)
ASPHALT_D = (25, 48, 66)
SIDEWALK = (255, 240, 220)
CURB = (201, 224, 229)
FG = (21, 51, 68)
FG_D = (28, 66, 88)
SKY1 = (40, 201, 218)
SKY2 = (74, 216, 229)
SKY3 = (124, 232, 240)
STRIPE = (255, 247, 236)


def sc(v: float) -> float:
    return v * S


@lru_cache(maxsize=256)
def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    path = FONT_DIR / weight / f"Manrope_{weight}.ttf"
    return ImageFont.truetype(str(path), int(round(size * S)))


def spt(p):
    return (p[0] * S, p[1] * S)


# ---------------------------------------------------------------- primitives

def line(d, pts, fill, w, cap=True, closed=False):
    pp = [spt(p) for p in pts]
    if closed:
        pp = pp + [pp[0]]
    d.line(pp, fill=fill, width=max(1, int(round(w * S))), joint="curve")
    if cap and not closed:
        r = w * S / 2
        for p in (pp[0], pp[-1]):
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=fill)


def circle(d, cx, cy, r, fill=None, outline=None, ow=0):
    d.ellipse(
        [sc(cx - r), sc(cy - r), sc(cx + r), sc(cy + r)],
        fill=fill,
        outline=outline,
        width=int(round(ow * S)) if outline else 0,
    )


def ellipse(d, cx, cy, rx, ry, fill=None, outline=None, ow=0):
    d.ellipse(
        [sc(cx - rx), sc(cy - ry), sc(cx + rx), sc(cy + ry)],
        fill=fill,
        outline=outline,
        width=int(round(ow * S)) if outline else 0,
    )


def rrect(d, cx, cy, w, h, r, fill=None, outline=None, ow=0):
    d.rounded_rectangle(
        [sc(cx - w / 2), sc(cy - h / 2), sc(cx + w / 2), sc(cy + h / 2)],
        radius=sc(r),
        fill=fill,
        outline=outline,
        width=int(round(ow * S)) if outline else 0,
    )


def poly(d, pts, fill=None, outline=None, ow=0, closed=True):
    pp = [spt(p) for p in pts]
    if fill is not None:
        d.polygon(pp, fill=fill)
    if outline is not None and ow:
        seq = pp + ([pp[0]] if closed else [])
        d.line(seq, fill=outline, width=max(1, int(round(ow * S))), joint="curve")


def arc(d, cx, cy, r, a0, a1, fill, w):
    d.arc(
        [sc(cx - r), sc(cy - r), sc(cx + r), sc(cy + r)],
        start=a0, end=a1, fill=fill, width=max(1, int(round(w * S))),
    )


def chain(d, pts, width, colors, ow=0, outline=INK):
    """Capsule chain with an outer outline and per-segment colours."""
    if ow:
        line(d, pts, outline, width + 2 * ow)
        for p in pts:
            circle(d, p[0], p[1], width / 2 + ow, fill=outline)
    for i in range(len(pts) - 1):
        line(d, [pts[i], pts[i + 1]], colors[min(i, len(colors) - 1)], width)
    for i, p in enumerate(pts):
        col = colors[min(i, len(colors) - 1)] if i < len(colors) else colors[-1]
        circle(d, p[0], p[1], width / 2, fill=col)


def rrect_pts(cx, cy, w, h, r, seg=5):
    pts = []
    corners = [
        (cx + w / 2 - r, cy - h / 2 + r, -90, 0),
        (cx + w / 2 - r, cy + h / 2 - r, 0, 90),
        (cx - w / 2 + r, cy + h / 2 - r, 90, 180),
        (cx - w / 2 + r, cy - h / 2 + r, 180, 270),
    ]
    for ox, oy, a0, a1 in corners:
        for i in range(seg + 1):
            a = math.radians(a0 + (a1 - a0) * i / seg)
            pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return pts


def rot(x, y, ang):
    c, s = math.cos(ang), math.sin(ang)
    return (x * c - y * s, x * s + y * c)


# ---------------------------------------------------------------- shapes

@lru_cache(maxsize=64)
def heart_local(size: int, n: int = 88):
    """Heart outline points centred on origin, bounding height = size, tip down."""
    raw = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        raw.append((x, -y))
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    k = size / (max(ys) - min(ys))
    mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    return tuple(((x - mx) * k, (y - my) * k) for x, y in raw)


def heart(d, cx, cy, size, fill=ROSE, outline=None, ow=0, ang=0.0, squash=1.0):
    ca, sa = math.cos(ang), math.sin(ang)
    pts = []
    for lx, ly in heart_local(max(8, int(round(size)))):
        ly *= squash
        pts.append((cx + lx * ca - ly * sa, cy + lx * sa + ly * ca))
    poly(d, pts, fill=fill, outline=outline, ow=ow)
    return pts


def star4(d, cx, cy, r, fill=WHITE, outline=None, ow=0, ang=0.0, inner=0.26):
    pts = []
    for i in range(8):
        rr = r if i % 2 == 0 else r * inner
        a = ang + i * math.pi / 4
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    poly(d, pts, fill=fill, outline=outline, ow=ow)


def star_burst(cx, cy, r_out, r_in, spikes, ang=0.0):
    pts = []
    for i in range(spikes * 2):
        a = ang + i * math.pi / spikes
        rr = r_out if i % 2 == 0 else r_in
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


# ---------------------------------------------------------------- glows

_glow_cache: dict = {}


def glow(img, cx, cy, r, color, strength=1.0):
    """Soft radial glow composited onto an RGBA image."""
    r = max(4.0, round(r / 4) * 4)
    strength = max(0.05, min(1.0, round(strength / 0.1) * 0.1))
    key = (int(r), tuple(color), round(strength, 2))
    sprite = _glow_cache.get(key)
    if sprite is None:
        n = int(r * S * 2)
        n = max(8, min(n, 1400))
        yy, xx = np.mgrid[0:n, 0:n]
        rr = np.hypot(xx + 0.5 - n / 2, yy + 0.5 - n / 2) / (n / 2)
        a = np.clip(1.0 - rr, 0.0, 1.0) ** 2.4 * 255.0 * strength
        arr = np.zeros((n, n, 4), dtype=np.uint8)
        arr[..., 0] = color[0]
        arr[..., 1] = color[1]
        arr[..., 2] = color[2]
        arr[..., 3] = a.astype(np.uint8)
        sprite = Image.fromarray(arr, "RGBA")
        if len(_glow_cache) > 96:
            _glow_cache.clear()
        _glow_cache[key] = sprite
    img.alpha_composite(sprite, (int(cx * S - sprite.width / 2), int(cy * S - sprite.height / 2)))


# ---------------------------------------------------------------- text

def text(d, xy, msg, weight, size, fill, anchor="mm", stroke=0, stroke_fill=None):
    d.text(
        spt(xy), msg, font=font(weight, size), fill=fill, anchor=anchor,
        stroke_width=int(round(stroke * S)), stroke_fill=stroke_fill,
    )


def text_width(d, msg, weight, size):
    return d.textlength(msg, font=font(weight, size)) / S


# ---------------------------------------------------------------- background

def _win_grid(d, x0, y0, x1, y1, cols, rows, fill, pad_x=22, pad_y=26, ww=26, wh=30):
    gw = (x1 - x0 - pad_x * 2)
    gh = (y1 - y0 - pad_y * 2)
    cw = gw / cols
    ch = gh / rows
    for r in range(rows):
        for c in range(cols):
            cx = x0 + pad_x + cw * (c + 0.5)
            cy = y0 + pad_y + ch * (r + 0.5)
            rrect(d, cx, cy, ww, wh, 6, fill=fill)


def _building(d, x0, x1, top, base, fill, win_fill, cols, rows, ow=6, roof=None):
    rrect(d, (x0 + x1) / 2, (top + base) / 2, x1 - x0, base - top, 10, fill=fill, outline=INK, ow=ow)
    if roof:
        rrect(d, (x0 + x1) / 2, top + 14, x1 - x0 - 14, 26, 9, fill=roof)
    _win_grid(d, x0, top + 40, x1, base - 10, cols, rows, win_fill)


def _tree(d, x, base, r, crown=(47, 190, 155), dark=(34, 158, 130)):
    rrect(d, x, base - 62, 16, 96, 7, fill=(139, 92, 62), outline=INK, ow=7)
    circle(d, x, base - 64 - r, r, fill=crown, outline=INK, ow=8)
    # shaded lower crescent
    arc(d, x, base - 64 - r, r - 14, 20, 160, dark, 12)
    circle(d, x - r * 0.35, base - 64 - r * 1.35, r * 0.16, fill=(150, 232, 204))


def _cloud(d, x, y, k=1.0, fill=CREAM):
    rrect(d, x, y, 236 * k, 58 * k, 29 * k, fill=fill)
    circle(d, x - 52 * k, y - 26 * k, 42 * k, fill=fill)
    circle(d, x + 4 * k, y - 44 * k, 52 * k, fill=fill)
    circle(d, x + 58 * k, y - 22 * k, 36 * k, fill=fill)


def draw_clouds(d, t):
    # three drifting chunky clouds
    for bx, by, k, sp in [(180, 380, 1.0, 9), (700, 520, 0.78, 6), (480, 210, 0.62, 4)]:
        x = (bx + t * sp) % (W + 360) - 180
        _cloud(d, x, by, k)
        rrect(d, x - 80 * k, y_shadow(by, k), 180 * k, 14 * k, 7 * k, fill=(255, 236, 214))


def y_shadow(by, k):
    return by + 34 * k


def build_background() -> Image.Image:
    img = Image.new("RGBA", (SW, SH), SKY1 + (255,))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, SW, sc(640)], fill=SKY1 + (255,))
    d.rectangle([0, sc(640), SW, sc(900)], fill=SKY2 + (255,))
    d.rectangle([0, sc(900), SW, sc(1048)], fill=SKY3 + (255,))
    # crisp arcade band lines
    for y, col in [(640, (112, 226, 236)), (900, (160, 238, 244))]:
        d.rectangle([0, sc(y - 3), SW, sc(y + 3)], fill=col)
    # sun
    circle(d, 868, 268, 150, fill=(255, 249, 226))
    circle(d, 868, 268, 112, fill=(255, 246, 212))
    circle(d, 908, 246, 82, fill=(255, 250, 228))

    # ---- far skyline
    far = [
        (0, 150, 770, (98, 203, 215)), (150, 300, 700, (84, 190, 204)),
        (300, 470, 800, (108, 212, 222)), (470, 620, 728, (86, 193, 206)),
        (620, 800, 778, (104, 208, 219)), (800, 960, 690, (84, 190, 204)),
        (960, 1080, 792, (108, 212, 222)),
    ]
    for x0, x1, top, col in far:
        _building(d, x0 - 4, x1 + 4, top, 1050, col, (164, 230, 236),
                  max(1, (x1 - x0) // 44), max(1, (1030 - top) // 62), ow=5)
    # far rooftops: tiny antenna blocks
    rrect(d, 240, 676, 26, 48, 5, fill=(84, 190, 204), outline=INK, ow=5)
    rrect(d, 890, 664, 22, 54, 5, fill=(84, 190, 204), outline=INK, ow=5)

    # ---- near row
    # left cream shop
    rrect(d, 92, (852 + 1050) / 2, 252, 1050 - 852, 14, fill=(255, 235, 214), outline=INK, ow=8)
    rrect(d, 92, 866, 252, 34, 12, fill=ROSE, outline=INK, ow=8)
    # striped awning
    for i in range(6):
        col = ROSE if i % 2 == 0 else CREAM
        rrect(d, 30 + i * 44 + 8, 938, 44, 46, 10, fill=col, outline=INK, ow=6)
    # windows + door
    rrect(d, 54, 1010, 76, 66, 10, fill=(126, 226, 240), outline=INK, ow=7)
    rrect(d, 140, 1010, 40, 80, 8, fill=(26, 62, 84), outline=INK, ow=7)
    circle(d, 152, 1016, 4, fill=YELLOW)

    # centre-left yellow shop
    rrect(d, 328, (884 + 1050) / 2, 176, 1050 - 884, 14, fill=YELLOW, outline=INK, ow=8)
    rrect(d, 328, 900, 176, 34, 12, fill=CYAN, outline=INK, ow=8)
    for i in range(4):
        col = CYAN if i % 2 == 0 else CREAM
        rrect(d, 258 + i * 46 + 10, 962, 44, 42, 10, fill=col, outline=INK, ow=6)
    rrect(d, 300, 1014, 70, 64, 10, fill=(126, 226, 240), outline=INK, ow=7)
    rrect(d, 386, 1014, 42, 76, 8, fill=ROSE, outline=INK, ow=7)

    # trees in the centre gap
    _tree(d, 470, 1048, 56)
    _tree(d, 640, 1048, 50)

    # right pink shop
    rrect(d, 794, (872 + 1050) / 2, 220, 1050 - 872, 14, fill=(255, 178, 194), outline=INK, ow=8)
    rrect(d, 794, 888, 220, 34, 12, fill=(255, 235, 214), outline=INK, ow=8)
    for i in range(5):
        col = CREAM if i % 2 == 0 else ROSE
        rrect(d, 700 + i * 44 + 8, 946, 42, 44, 10, fill=col, outline=INK, ow=6)
    rrect(d, 742, 1016, 70, 68, 10, fill=(126, 226, 240), outline=INK, ow=7)
    rrect(d, 840, 1014, 44, 78, 8, fill=(26, 62, 84), outline=INK, ow=7)
    circle(d, 828, 1016, 4, fill=YELLOW)

    # far-right cream building
    rrect(d, 1008, (900 + 1050) / 2, 150, 1050 - 900, 14, fill=(255, 235, 214), outline=INK, ow=8)
    rrect(d, 1008, 918, 150, 34, 12, fill=CYAN, outline=INK, ow=8)
    _win_grid(d, 940, 960, 1076, 1040, 2, 2, (126, 226, 240), pad_x=12, pad_y=10, ww=34, wh=30)

    # street lamp
    rrect(d, 926, 880, 12, 232, 5, fill=INK)
    rrect(d, 926, 760, 12, 52, 5, fill=INK)
    rrect(d, 902, 742, 48, 30, 12, fill=YELLOW, outline=INK, ow=7)
    circle(d, 926, 760, 8, fill=CREAM)

    # ---- sidewalk
    d.rectangle([0, sc(1050), SW, sc(1130)], fill=SIDEWALK)
    for x in range(60, W, 120):
        line(d, [(x, 1058), (x, 1122)], (236, 219, 198), 5, cap=False)
    line(d, [(0, 1052), (W, 1052)], INK, 8, cap=False)
    d.rectangle([0, sc(1130), SW, sc(1154)], fill=CURB)
    line(d, [(0, 1130), (W, 1130)], INK, 8, cap=False)
    line(d, [(0, 1154), (W, 1154)], INK, 9, cap=False)

    # a little planter on the sidewalk
    rrect(d, 580, 1024, 48, 40, 9, fill=(255, 150, 66), outline=INK, ow=7)
    circle(d, 566, 994, 18, fill=(47, 190, 155), outline=INK, ow=6)
    circle(d, 594, 990, 20, fill=(47, 190, 155), outline=INK, ow=6)
    circle(d, 580, 976, 17, fill=(60, 205, 168), outline=INK, ow=6)

    # ---- road
    d.rectangle([0, sc(1154), SW, sc(1560)], fill=ASPHALT)
    # subtle lane dashes at the far edges
    for x in (-40, 40, 880, 960):
        rrect(d, x, 1356, 70, 16, 8, fill=(52, 86, 110))
    # zebra crossing stripes
    for i in range(6):
        y = 1178 + i * 64
        rrect(d, 540, y + 21, 486, 43, 9, fill=STRIPE)
    line(d, [(0, 1560), (W, 1560)], INK, 10, cap=False)

    # ---- foreground pavement
    d.rectangle([0, sc(1560), SW, SH], fill=FG)
    d.rectangle([0, sc(1560), SW, sc(1576)], fill=CURB)
    line(d, [(0, 1560), (W, 1560)], INK, 10, cap=False)
    line(d, [(0, 1578), (W, 1578)], INK, 8, cap=False)
    for x in range(-60, W + 120, 180):
        line(d, [(x, 1588), (x + 90, 1920)], FG_D, 8, cap=False)
    # faint chalk hearts on the foreground
    for hx, hy, hs, col in [(140, 1760, 34, (32, 74, 96)), (930, 1700, 28, (32, 74, 96)),
                            (850, 1840, 22, (30, 70, 92)), (250, 1880, 20, (30, 70, 92))]:
        heart(d, hx, hy, hs, fill=col)
    return img


# ---------------------------------------------------------------- phone

def _ph_pts():
    return rrect_pts(0, 0, 62, 104, 15, seg=4)


def draw_phone(d, cx, cy, ang_deg=0.0, scale=1.0, mode="off", pulse=0.0):
    ang = math.radians(ang_deg)
    ca, sa = math.cos(ang), math.sin(ang)

    def P(lx, ly, pts):
        return [(cx + (x * ca - y * sa) * scale, cy + (x * sa + y * ca) * scale) for x, y in pts]

    # body
    poly(d, P(0, 0, _ph_pts()), fill=(28, 46, 70), outline=INK, ow=7 * scale)
    # screen
    scr = rrect_pts(0, 0, 48, 82, 10, seg=4)
    if mode == "off":
        fill = (16, 28, 42)
    elif mode == "dim":
        fill = (24, 92, 112)
    else:
        fill = (198, 246, 251)
    poly(d, P(0, 0, scr), fill=fill)
    # notch
    line(d, P(0, 0, [(-9, -43), (9, -43)]), (58, 82, 104), 4 * scale)
    if mode == "dim":
        pts = []
        for lx, ly in heart_local(22):
            pts.append((lx, ly - 2))
        poly(d, P(0, 0, pts), fill=ROSE)
    elif mode == "on":
        # bright screen: big heart + sparkles
        hs = 34 + 6 * pulse
        pts = [(lx, ly - 3) for lx, ly in heart_local(int(hs))]
        poly(d, P(0, 0, pts), fill=ROSE, outline=WHITE, ow=2.5 * scale)
        for sx, sy, sr in [(-14, -26, 6), (16, 22, 5), (-16, 20, 4)]:
            star4(d, cx + (sx * ca - sy * sa) * scale, cy + (sx * sa + sy * ca) * scale,
                  sr * scale, fill=WHITE, ang=ang)
