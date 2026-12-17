#!/usr/bin/env python3
"""Render the official HeartWave 1.0.0 poster.

A clean, typographic 9:16 poster: brand gradient, a fingerprint heart drawn from
code, the headline, three feature cards and the download URL. No characters, no
phone mockups and no video frames — everything here is vector-style drawing.

    python marketing/poster/build_poster.py

Writes marketing/poster/heartwave-poster.png and docs/poster.png (same bytes),
1600 x 2844 px, rendered at 2x and downsampled for clean edges.
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT_LOCAL = ROOT / "marketing" / "poster" / "heartwave-poster.png"
OUT_DOCS = ROOT / "docs" / "poster.png"

W, H = 1600, 2844
S = 2  # supersample

BODY_FONT_DIR = ROOT / "node_modules" / "@expo-google-fonts" / "manrope"
DISPLAY_FONT_DIR = ROOT / "node_modules" / "@expo-google-fonts" / "playfair-display"

PAPER = (255, 249, 246)
ROSE = (194, 37, 92)
ROSE_DEEP = (156, 27, 73)
INK = (59, 31, 43)
MUTED = (107, 82, 96)
WHITE = (255, 249, 247)

GRADIENT = [PAPER, (255, 238, 233), (250, 221, 226)]


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(BODY_FONT_DIR / weight / f"Manrope_{weight}.ttf"), int(size * S))


def serif(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(
        str(DISPLAY_FONT_DIR / weight / f"PlayfairDisplay_{weight}.ttf"), int(size * S)
    )


def lerp(a, b, t: float):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(width: int, height: int, stops) -> Image.Image:
    """One-pixel column stretched — cheap and smooth."""
    column = Image.new("RGB", (1, height))
    px = column.load()
    segments = len(stops) - 1
    for y in range(height):
        pos = y / max(height - 1, 1) * segments
        index = min(int(pos), segments - 1)
        px[0, y] = lerp(stops[index], stops[index + 1], pos - index)
    return column.resize((width, height), Image.BILINEAR)


def heart_points(cx: float, cy: float, height: float) -> list[tuple[float, float]]:
    """Classic parametric heart, scaled so its bounding box is `height` tall."""
    raw = []
    for step in range(720):
        t = 2 * math.pi * step / 720
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        raw.append((x, -y))
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    scale = height / (max(ys) - min(ys))
    mid_x = (max(xs) + min(xs)) / 2
    mid_y = (max(ys) + min(ys)) / 2
    return [((x - mid_x) * scale + cx, (y - mid_y) * scale + cy) for x, y in raw]


def fingerprint_heart(height: float) -> Image.Image:
    """A white heart with rose fingerprint ridges, transparent background."""
    pad = int(height * 0.16)
    side = int(height + pad * 2)
    cx = cy = side / 2
    mask = Image.new("L", (side, side), 0)
    ImageDraw.Draw(mask).polygon(heart_points(cx, cy, height), fill=255)

    heart = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    drawn = ImageDraw.Draw(heart)
    drawn.polygon(heart_points(cx, cy, height), fill=(255, 253, 252, 250))

    # Fingerprint whorl: concentric ellipse arcs clipped to the heart.
    ridges = Image.new("L", (side, side), 0)
    ridge_draw = ImageDraw.Draw(ridges)
    centre_y = cy - height * 0.04
    steps = int(height * 0.62)
    width = max(3, int(height * 0.012))
    for index, radius in enumerate(range(int(height * 0.045), steps, max(8, int(height * 0.028)))):
        rx = radius
        ry = radius * 0.94
        start = (index * 41) % 360
        end = start + 300 - (index % 3) * 34
        ridge_draw.arc(
            [cx - rx, centre_y - ry, cx + rx, centre_y + ry],
            start=start,
            end=end,
            fill=255,
            width=width,
        )
    ridges = ridges.rotate(-9, resample=Image.BICUBIC)
    ridges = Image.composite(ridges, Image.new("L", (side, side), 0), mask)

    ridges_layer = Image.new("RGBA", (side, side), ROSE + (0,))
    ridges_layer.putalpha(ridges)
    heart = Image.alpha_composite(heart, ridges_layer)

    outline = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    ImageDraw.Draw(outline).line(
        heart_points(cx, cy, height) + [heart_points(cx, cy, height)[0]],
        fill=ROSE + (255,),
        width=max(5, int(height * 0.02)),
        joint="curve",
    )
    return Image.alpha_composite(heart, outline)


def glow(size: int, height: float, colour, blur: int, alpha: int) -> Image.Image:
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(layer).polygon(
        heart_points(size / 2, size / 2, height), fill=colour + (alpha,)
    )
    return layer.filter(ImageFilter.GaussianBlur(blur))


def pill(draw: ImageDraw.ImageDraw, text: str, fnt, centre, pad_x, pad_y, fill, fg):
    left, top, right, bottom = draw.textbbox((0, 0), text, font=fnt)
    tw, th = right - left, bottom - top
    x, y = centre
    box = [x - tw / 2 - pad_x, y - th / 2 - pad_y, x + tw / 2 + pad_x, y + th / 2 + pad_y]
    draw.rounded_rectangle(box, radius=(box[3] - box[1]) / 2, fill=fill)
    draw.text((x, y), text, font=fnt, fill=fg, anchor="mm")


def card(draw: ImageDraw.ImageDraw, box, text: str, fnt):
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=34 * S, fill=(255, 253, 252, 246))
    dot = (y0 + y1) / 2
    draw.ellipse(
        [x0 + 44 * S, dot - 22 * S, x0 + 88 * S, dot + 22 * S], fill=ROSE
    )
    draw.line(
        [x0 + 56 * S, dot, x0 + 66 * S, dot + 11 * S, x0 + 80 * S, dot - 12 * S],
        fill=WHITE,
        width=int(5 * S),
        joint="curve",
    )
    draw.text((x0 + 124 * S, dot), text, font=fnt, fill=INK, anchor="lm")


def main() -> None:
    canvas = vertical_gradient(W * S, H * S, GRADIENT).convert("RGBA")

    # Soft light behind the heart.
    glow_side = int(1500 * S)
    canvas.alpha_composite(
        glow(glow_side, 820 * S, (255, 255, 255), 70 * S, 110),
        (int((W * S - glow_side) / 2), int(170 * S)),
    )
    canvas.alpha_composite(
        glow(int(900 * S), 520 * S, ROSE, 80 * S, 26),
        (int((W * S - 900 * S) / 2), int(390 * S)),
    )

    # Wordmark.
    draw = ImageDraw.Draw(canvas)
    pill(
        draw,
        "Official release · Android",
        font("600SemiBold", 28),
        (W * S / 2, 132 * S),
        36 * S,
        16 * S,
        (255, 253, 252, 220),
        ROSE_DEEP,
    )
    draw.text(
        (W * S / 2, 246 * S),
        "HeartWave",
        font=serif("700Bold", 108),
        fill=INK,
        anchor="mm",
    )

    # Heart.
    heart = fingerprint_heart(700 * S)
    canvas.alpha_composite(heart, (int((W * S - heart.width) / 2), int(325 * S)))

    # Headline: shrink until both lines fit the safe width. "likes you" is set
    # in rose italic serif for a warmer, more romantic close.
    line_one = "Your phone rings when"
    line_two_a = "someone nearby "
    line_two_b = "likes you"
    headline_size = 108
    while headline_size > 64:
        head_font = serif("700Bold", headline_size)
        head_italic = serif("700Bold_Italic", headline_size)
        widest = max(
            draw.textlength(line_one, font=head_font),
            draw.textlength(line_two_a, font=head_font)
            + draw.textlength(line_two_b, font=head_italic),
        )
        if widest <= 1320 * S:
            break
        headline_size -= 2
    draw.text(
        (W * S / 2, 1284 * S),
        line_one,
        font=head_font,
        fill=INK,
        anchor="mm",
    )
    line_two_y = 1284 * S + headline_size * 1.13 * S
    width_a = draw.textlength(line_two_a, font=head_font)
    width_b = draw.textlength(line_two_b, font=head_italic)
    start_x = W * S / 2 - (width_a + width_b) / 2
    draw.text((start_x, line_two_y), line_two_a, font=head_font, fill=INK, anchor="lm")
    draw.text((start_x + width_a, line_two_y), line_two_b, font=head_italic, fill=ROSE_DEEP, anchor="lm")
    draw.text(
        (W * S / 2, 1508 * S),
        "An offline dating alarm. No account, no server — just Bluetooth.",
        font=font("400Regular", 40),
        fill=MUTED,
        anchor="mm",
    )

    # Feature cards: soft shadows first, then the card faces on top.
    card_font = font("600SemiBold", 38)
    features = [
        "Rings with the app closed or in your pocket",
        "Likes stay hidden until they're mutual",
        "No sign-up, no server, no feed",
    ]
    top = 1580
    boxes = [
        [150 * S, (top + index * 160) * S, 1450 * S, (top + index * 160) * S + 128 * S]
        for index in range(len(features))
    ]
    shadow_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow_layer)
    for x0, y0, x1, y1 in boxes:
        shadow_draw.rounded_rectangle(
            [x0 + 10 * S, y0 + 14 * S, x1 + 10 * S, y1 + 14 * S],
            radius=34 * S,
            fill=(138, 74, 94, 38),
        )
    canvas = Image.alpha_composite(canvas, shadow_layer.filter(ImageFilter.GaussianBlur(16 * S)))

    draw = ImageDraw.Draw(canvas)
    for box, line in zip(boxes, features):
        card(draw, box, line, card_font)

    # Call to action.
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(
        [150 * S, 2128 * S, 1450 * S, 2328 * S], radius=54 * S, fill=ROSE
    )
    draw.text(
        (W * S / 2, 2194 * S),
        "Download free APK",
        font=font("700Bold", 52),
        fill=WHITE,
        anchor="mm",
    )
    draw.text(
        (W * S / 2, 2270 * S),
        "github.com/EvilPhonix/HeartWave",
        font=font("500Medium", 38),
        fill=WHITE + (238,),
        anchor="mm",
    )

    # Footer chips.
    chip_font = font("600SemiBold", 28)
    chips = ["Android 8.0+", "Open source · MIT", "v1.0.0"]
    widths = []
    probe = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    for text in chips:
        left, _, right, _ = probe.textbbox((0, 0), text, font=chip_font)
        widths.append(right - left)
    gap = 24 * S
    total = sum(widths) + gap * (len(chips) - 1)
    x = W * S / 2 - total / 2
    for text, width in zip(chips, widths):
        pill(
            draw,
            text,
            chip_font,
            (x + width / 2 + 26 * S, 2436 * S),
            26 * S,
            14 * S,
            (255, 253, 252, 225),
            INK,
        )
        x += width + 52 * S + gap

    draw.text(
        (W * S / 2, 2536 * S),
        "Two phones needed for real discovery · Demo mode works alone",
        font=font("400Regular", 28),
        fill=MUTED,
        anchor="mm",
    )

    poster = canvas.convert("RGB").resize((W, H), Image.LANCZOS)
    OUT_LOCAL.parent.mkdir(parents=True, exist_ok=True)
    poster.save(OUT_LOCAL, "PNG", optimize=True)
    poster.save(OUT_DOCS, "PNG", optimize=True)
    print(f"wrote {OUT_LOCAL.relative_to(ROOT)} ({OUT_LOCAL.stat().st_size:,} bytes)")
    print(f"wrote {OUT_DOCS.relative_to(ROOT)} ({OUT_DOCS.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
