#!/usr/bin/env python3
"""Render the HeartWave reel end card (1080 x 1920, 9:16).

Shown for the final few seconds of the ad, over the soft line
"HeartWave 1.0 is live on GitHub."

    python marketing/poster/build_endcard.py

Writes marketing/poster/heartwave-endcard.png. Reuses the heart, gradient and
font helpers from build_poster.py, so both assets stay in sync.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from build_poster import (  # noqa: E402
    GRADIENT,
    INK,
    MUTED,
    ROSE,
    ROSE_DEEP,
    WHITE,
    S,
    fingerprint_heart,
    font,
    glow,
    pill,
    serif,
    vertical_gradient,
)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "marketing" / "poster" / "heartwave-endcard.png"

W, H = 1080, 1920


def main() -> None:
    canvas = vertical_gradient(W * S, H * S, GRADIENT).convert("RGBA")

    glow_side = 1000 * S
    canvas.alpha_composite(
        glow(glow_side, 470 * S, (255, 255, 255), 60 * S, 100),
        (int((W * S - glow_side) / 2), int(240 * S)),
    )

    draw = ImageDraw.Draw(canvas)
    pill(
        draw,
        "Official release · Android",
        font("600SemiBold", 24),
        (W * S / 2, 96 * S),
        28 * S,
        12 * S,
        (255, 253, 252, 225),
        ROSE_DEEP,
    )
    draw.text(
        (W * S / 2, 182 * S),
        "HeartWave",
        font=serif("700Bold", 82),
        fill=INK,
        anchor="mm",
    )

    heart = fingerprint_heart(420 * S)
    canvas.alpha_composite(heart, (int((W * S - heart.width) / 2), int(255 * S)))

    # Headline, auto-fitted to the 900-unit safe width.
    draw = ImageDraw.Draw(canvas)
    line_one = "HeartWave 1.0 is"
    line_two = "live on GitHub"
    size = 98
    while size > 60:
        headline = serif("700Bold", size)
        widest = max(
            draw.textlength(line_one, font=headline),
            draw.textlength(line_two, font=headline),
        )
        if widest <= 920 * S:
            break
        size -= 2
    y_one = 900
    draw.text((W * S / 2, y_one * S), line_one, font=headline, fill=INK, anchor="mm")
    draw.text(
        (W * S / 2, (y_one + size * 1.12) * S), line_two, font=headline, fill=ROSE_DEEP, anchor="mm"
    )

    draw.text(
        (W * S / 2, 1148 * S),
        "An offline dating alarm. No account, no server.",
        font=font("400Regular", 30),
        fill=MUTED,
        anchor="mm",
    )

    # CTA button.
    draw.rounded_rectangle([110 * S, 1212 * S, 970 * S, 1334 * S], radius=44 * S, fill=ROSE)
    draw.text(
        (W * S / 2, 1250 * S), "Download free APK", font=font("700Bold", 40), fill=WHITE, anchor="mm"
    )
    draw.text(
        (W * S / 2, 1302 * S),
        "github.com/EvilPhonix/HeartWave",
        font=font("500Medium", 29),
        fill=WHITE + (238,),
        anchor="mm",
    )

    # Chips.
    chips = ["Android 8.0+", "Free · MIT", "v1.0.0"]
    chip_font = font("600SemiBold", 22)
    probe = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    widths = []
    for text in chips:
        left, _, right, _ = probe.textbbox((0, 0), text, font=chip_font)
        widths.append(right - left)
    gap = 18 * S
    pad_x = 22 * S
    total = sum(widths) + len(chips) * pad_x * 2 + gap * (len(chips) - 1)
    x = W * S / 2 - total / 2
    for text, width in zip(chips, widths):
        pill(
            draw,
            text,
            chip_font,
            (x + (width + pad_x * 2) / 2, 1422 * S),
            pad_x,
            11 * S,
            (255, 253, 252, 225),
            INK,
        )
        x += width + pad_x * 2 + gap

    draw.text(
        (W * S / 2, 1510 * S),
        "Two phones needed for real discovery · Demo mode works alone",
        font=font("400Regular", 22),
        fill=MUTED,
        anchor="mm",
    )

    # Nothing important below 1620: Reels/TikTok UI covers the bottom strip.
    card = canvas.convert("RGB").resize((W, H), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    card.save(OUT, "PNG", optimize=True)
    print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
