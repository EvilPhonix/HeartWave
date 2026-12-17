#!/usr/bin/env python3
"""Render the composite README graphics from the captured app screenshots.

    python scripts/build-docs-images.py

Reads docs/screenshots/*.png (captured from the app at 390x844 @3x) and writes
docs/hero.png, docs/screens.png, docs/social-preview.png, docs/protocol.png and
docs/alarm-policy.png. Everything is drawn in code (Pillow) with the app's own
Playfair Display and Manrope fonts from node_modules/@expo-google-fonts.
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "screenshots"
DOCS = ROOT / "docs"

BODY_DIR = ROOT / "node_modules" / "@expo-google-fonts" / "manrope"
DISPLAY_DIR = ROOT / "node_modules" / "@expo-google-fonts" / "playfair-display"

S = 2

# App palette (src/ui/theme.ts)
INK = (59, 31, 43)
MUTED = (107, 82, 96)
ROSE = (194, 37, 92)
ROSE_DEEP = (156, 27, 73)
ROSE_SOFT = (251, 233, 228)
PAPER = (255, 249, 245)
SCREEN_GRADIENT = [(255, 249, 246), (255, 238, 233), (250, 221, 226)]
WHITE = (255, 253, 252)
GOLD = (138, 94, 18)
SUCCESS = (46, 107, 79)
BORDER = (238, 211, 214)

_font_cache: dict[tuple[str, str, int], ImageFont.FreeTypeFont] = {}


def manrope(weight: str, px: float) -> ImageFont.FreeTypeFont:
    key = ("manrope", weight, int(px * S))
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(
            str(BODY_DIR / weight / f"Manrope_{weight}.ttf"), int(px * S)
        )
    return _font_cache[key]


def playfair(weight: str, px: float) -> ImageFont.FreeTypeFont:
    key = ("playfair", weight, int(px * S))
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(
            str(DISPLAY_DIR / weight / f"PlayfairDisplay_{weight}.ttf"), int(px * S)
        )
    return _font_cache[key]


def lerp_rgb(a, b, t: float):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(width: int, height: int, stops) -> Image.Image:
    column = Image.new("RGB", (1, height))
    px = column.load()
    segments = len(stops) - 1
    for y in range(height):
        pos = y / max(height - 1, 1) * segments
        index = min(int(pos), segments - 1)
        px[0, y] = lerp_rgb(stops[index], stops[index + 1], pos - index)
    return column.resize((width, height), Image.BILINEAR)


def heart_points(cx: float, cy: float, height: float, angle_deg: float = 0.0):
    raw = []
    for step in range(360):
        t = 2 * math.pi * step / 360
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        raw.append((x, -y))
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    scale = height / (max(ys) - min(ys))
    mid_x = (max(xs) + min(xs)) / 2
    mid_y = (max(ys) + min(ys)) / 2
    cos_a = math.cos(math.radians(angle_deg))
    sin_a = math.sin(math.radians(angle_deg))
    out = []
    for x, y in raw:
        dx = (x - mid_x) * scale
        dy = (y - mid_y) * scale
        out.append((dx * cos_a - dy * sin_a + cx, dx * sin_a + dy * cos_a + cy))
    return out


def background(width: int, height: int) -> Image.Image:
    canvas = vertical_gradient(width * S, height * S, SCREEN_GRADIENT).convert("RGBA")
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.polygon(
        heart_points(width * S * 0.9, height * S * 0.08, height * S * 0.72, 14),
        fill=ROSE + (20,),
    )
    draw.polygon(
        heart_points(width * S * 0.06, height * S * 0.98, height * S * 0.52, -18),
        fill=ROSE + (16,),
    )
    canvas = Image.alpha_composite(canvas, layer)
    return canvas


def chip(
    canvas: Image.Image,
    text: str,
    x: float,
    y: float,
    *,
    font: ImageFont.FreeTypeFont,
    fg=ROSE_DEEP,
    fill=WHITE,
    outline=BORDER,
    dot: bool = False,
    pad_x: float = 34,
    pad_y: float = 16,
) -> tuple[float, float]:
    """Draw a pill whose left edge is x and vertical centre is y."""
    draw = ImageDraw.Draw(canvas)
    probe = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    left, top, right, bottom = probe.textbbox((0, 0), text, font=font)
    tw, th = right - left, bottom - top
    dot_space = 26 * S if dot else 0
    width = tw + dot_space + pad_x * 2 * S
    height = th + pad_y * 2 * S
    box = [x * S, y * S - height / 2, x * S + width, y * S + height / 2]
    draw.rounded_rectangle(box, radius=height / 2, fill=fill, outline=outline, width=max(2, int(2 * S)))
    if dot:
        r = 8 * S
        cx = x * S + pad_x * S + 10 * S
        draw.ellipse([cx - r, y * S - r, cx + r, y * S + r], fill=ROSE)
    draw.text(
        (x * S + pad_x * S + dot_space, y * S - 1 * S),
        text,
        font=font,
        fill=fg,
        anchor="lm",
    )
    return (x + width / S, height / S)


def soft_shadow(canvas: Image.Image, box, radius: float, blur: float = 26, offset=(0, 18), alpha=36):
    x0, y0, x1, y1 = [v * S for v in box]
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(
        [x0 + offset[0] * S, y0 + offset[1] * S, x1 + offset[0] * S, y1 + offset[1] * S],
        radius=radius * S,
        fill=(138, 74, 94, alpha),
    )
    layer = layer.filter(ImageFilter.GaussianBlur(blur * S))
    return Image.alpha_composite(canvas, layer)


def rounded_card(canvas: Image.Image, box, radius: float, *, fill=WHITE, outline=BORDER, shadow=True, alpha=250):
    if shadow:
        canvas = soft_shadow(canvas, box, radius)
    draw = ImageDraw.Draw(canvas)
    x0, y0, x1, y1 = [v * S for v in box]
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=radius * S,
        fill=fill + (alpha,) if len(fill) == 3 else fill,
        outline=outline + (255,) if outline and len(outline) == 3 else outline,
        width=max(2, int(2 * S)),
    )
    return canvas


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, font, max_width: float) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = word if not current else f"{current} {word}"
        if draw.textlength(candidate, font=font) <= max_width * S:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def draw_paragraph(
    draw: ImageDraw.ImageDraw,
    text: str,
    x: float,
    y: float,
    *,
    font,
    fill,
    max_width: float,
    line_height: float,
) -> float:
    for line in wrap_lines(draw, text, font, max_width):
        draw.text((x * S, y * S), line, font=font, fill=fill, anchor="la")
        y += line_height
    return y


def load_screen(name: str, width: float, *, radius: float = 56, border: float = 14) -> Image.Image:
    """Phone-shaped RGBA frame containing a captured screenshot."""
    screen = Image.open(SHOTS / name).convert("RGB")
    sw = int(width * S)
    sh = int(round(sw * screen.height / screen.width))
    screen = screen.resize((sw, sh), Image.LANCZOS)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, sw, sh], radius=radius * S, fill=255
    )
    b = int(border * S)
    frame = Image.new("RGBA", (sw + 2 * b, sh + 2 * b), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle(
        [0, 0, frame.width, frame.height],
        radius=(radius + border) * S,
        fill=INK + (255,),
    )
    # thin rose highlight around the bezel edge
    fd.rounded_rectangle(
        [1 * S, 1 * S, frame.width - 1 * S, frame.height - 1 * S],
        radius=(radius + border) * S,
        outline=(255, 249, 247, 46),
        width=int(2 * S),
    )
    frame.paste(screen, (b, b), mask)
    return frame


def paste_phone(
    canvas: Image.Image,
    screen_name: str,
    *,
    center: tuple[float, float],
    width: float,
    angle: float = 0.0,
    shadow_alpha: int = 70,
) -> None:
    phone = load_screen(screen_name, width)
    if angle:
        phone = phone.rotate(angle, resample=Image.BICUBIC, expand=True)
    # shadow from the phone silhouette
    alpha = phone.getchannel("A")
    shadow = Image.new("RGBA", phone.size, (59, 31, 43, 0))
    shadow.putalpha(alpha.point(lambda v: int(v * shadow_alpha / 255)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(30 * S))
    cx, cy = center[0] * S, center[1] * S
    sx = int(cx - phone.width / 2)
    sy = int(cy - phone.height / 2)
    canvas.alpha_composite(shadow, (sx, sy + 30 * S))
    canvas.alpha_composite(phone, (sx, sy))


def label_value(
    draw: ImageDraw.ImageDraw,
    text: str,
    x: float,
    y: float,
    *,
    font,
    fg,
    bg,
    pad_x: float = 18,
    pad_y: float = 8,
    radius: float = 999,
) -> float:
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    tw, th = right - left, bottom - top
    width = tw + pad_x * 2 * S
    height = th + pad_y * 2 * S
    draw.rounded_rectangle(
        [x * S, y * S, x * S + width, y * S + height],
        radius=radius * S,
        fill=bg,
    )
    draw.text((x * S + pad_x * S, y * S + pad_y * S - top), text, font=font, fill=fg)
    return x + width / S


def save(canvas: Image.Image, width: int, height: int, name: str) -> None:
    out = DOCS / name
    img = canvas.convert("RGB").resize((width, height), Image.LANCZOS)
    img.save(out, "PNG", optimize=True)
    print(f"wrote docs/{name} ({out.stat().st_size:,} bytes)")


# ---------------------------------------------------------------- screens.png


def build_screens() -> None:
    W, H = 3200, 1920
    canvas = background(W, H)
    draw = ImageDraw.Draw(canvas)

    chip(
        canvas,
        "Screens",
        x=200,
        y=198,
        font=manrope("700Bold", 44),
        fg=ROSE_DEEP,
        fill=(255, 252, 251, 235),
    )
    draw = ImageDraw.Draw(canvas)
    draw.text((196 * S, 282 * S), "What the phone actually shows", font=playfair("700Bold", 120), fill=INK, anchor="la")
    draw_paragraph(
        draw,
        "Nearby is the home screen; Admirers keeps one-sided likes behind a lock; Profile holds your code and counts; Settings holds alerts, Ring in your pocket and erase.",
        203,
        470,
        font=manrope("400Regular", 44),
        fill=MUTED,
        max_width=2770,
        line_height=64,
    )

    items = [
        ("01-nearby.png", "Nearby", "Fingerprint heart, live radar and nearby likes"),
        ("03-likes.png", "Admirers", "Hearts before names, with Like back in reach"),
        ("05-profile.png", "Profile", "Your card, HeartWave code and counts"),
        ("06-settings.png", "Settings", "Discovery, alerts, pocket mode and erase"),
    ]
    screen_w = 430
    frame_w = screen_w + 28
    gap = 138
    total = 4 * frame_w + 3 * gap
    start_x = (W - total) / 2
    center_y = 1140
    for index, (name, title, caption) in enumerate(items):
        cx = start_x + frame_w / 2 + index * (frame_w + gap)
        paste_phone(canvas, name, center=(cx, center_y), width=screen_w, shadow_alpha=84)
        draw = ImageDraw.Draw(canvas)
        draw.text((cx * S, 1738 * S), title, font=playfair("600SemiBold", 58), fill=INK, anchor="mm")
        # centered caption block
        lines = wrap_lines(draw, caption, manrope("400Regular", 32), 400)
        for row, line in enumerate(lines):
            draw.text((cx * S, (1786 + row * 44) * S), line, font=manrope("400Regular", 32), fill=MUTED, anchor="ma")

    save(canvas, W, H, "screens.png")


# ---------------------------------------------------------------- hero.png


def build_hero() -> None:
    W, H = 3200, 1400
    canvas = background(W, H)
    draw = ImageDraw.Draw(canvas)

    end_x, _ = chip(
        canvas,
        "Offline · Bluetooth LE · Android",
        x=200,
        y=196,
        font=manrope("700Bold", 42),
        fg=ROSE_DEEP,
        fill=(255, 252, 251, 235),
        dot=True,
        pad_x=40,
        pad_y=20,
    )
    draw = ImageDraw.Draw(canvas)
    draw.text((188 * S, 282 * S), "HeartWave", font=playfair("700Bold", 232), fill=INK, anchor="la")
    # rose heart after the wordmark
    word_w = draw.textlength("HeartWave", font=playfair("700Bold", 232))
    heart_cx = 188 * S + word_w + 86 * S
    draw.polygon(
        heart_points(heart_cx, 282 * S + 116 * S, 96 * S, 14),
        fill=ROSE,
    )
    draw.text(
        (190 * S, 548 * S),
        "Love is closer than you think.",
        font=playfair("700Bold_Italic", 68),
        fill=ROSE_DEEP,
        anchor="la",
    )
    draw_paragraph(
        draw,
        "Your phone rings when someone nearby likes you. Like someone quietly and names unlock only when you both choose each other.",
        200,
        668,
        font=manrope("400Regular", 46),
        fill=INK,
        max_width=1520,
        line_height=66,
    )

    # Feature pills.
    px = 200
    pill_font = manrope("600SemiBold", 38)
    for label in ["Offline", "No account", "No backend", "MIT"]:
        next_x, _ = chip(
            canvas,
            label,
            x=px,
            y=1010,
            font=pill_font,
            fg=INK,
            fill=(255, 252, 251, 235),
            pad_x=38,
            pad_y=22,
        )
        px = next_x + 22
    draw = ImageDraw.Draw(canvas)
    draw.line([200 * S, 1158 * S, 300 * S, 1158 * S], fill=ROSE, width=int(7 * S))
    draw.text(
        (328 * S, 1158 * S),
        "github.com/EvilPhonix/HeartWave",
        font=manrope("600SemiBold", 44),
        fill=INK,
        anchor="lm",
    )

    # Two tilted phones on the right.
    paste_phone(canvas, "03-likes.png", center=(2300, 690), width=432, angle=-7, shadow_alpha=72)
    paste_phone(canvas, "08-alarm.png", center=(2716, 682), width=470, angle=4.5, shadow_alpha=86)
    save(canvas, W, H, "hero.png")


# ---------------------------------------------------------------- social-preview.png


def build_social() -> None:
    W, H = 2560, 1280
    canvas = background(W, H)
    draw = ImageDraw.Draw(canvas)

    chip(
        canvas,
        "Offline · Bluetooth LE · Android",
        x=170,
        y=168,
        font=manrope("700Bold", 36),
        fg=ROSE_DEEP,
        fill=(255, 252, 251, 235),
        dot=True,
        pad_x=34,
        pad_y=17,
    )
    draw = ImageDraw.Draw(canvas)
    draw.text((160 * S, 240 * S), "HeartWave", font=playfair("700Bold", 176), fill=INK, anchor="la")

    # Auto-fit the two-line headline to the left column so it never runs under
    # the tilted phones.
    line_one = "Your phone rings when someone"
    line_two = "nearby "
    line_two_accent = "likes you."
    head_size = 72
    while head_size > 48:
        font_one = playfair("700Bold", head_size)
        font_two = playfair("700Bold", head_size)
        font_accent = playfair("700Bold_Italic", head_size)
        widest = max(
            draw.textlength(line_one, font=font_one),
            draw.textlength(line_two, font=font_two)
            + draw.textlength(line_two_accent, font=font_accent),
        )
        if widest <= 1440 * S:
            break
        head_size -= 2
    x = 170 * S
    draw.text((x, 488 * S), line_one, font=font_one, fill=INK, anchor="la")
    line_two_y = (488 + head_size * 1.12) * S
    draw.text((x, line_two_y), line_two, font=font_two, fill=INK, anchor="la")
    draw.text(
        (x + draw.textlength(line_two, font=font_two), line_two_y),
        line_two_accent,
        font=font_accent,
        fill=ROSE_DEEP,
        anchor="la",
    )

    draw_paragraph(
        draw,
        "No accounts, no servers. Two phones, Bluetooth LE and one quiet chime — likes stay hidden until they are mutual.",
        170,
        712,
        font=manrope("400Regular", 40),
        fill=MUTED,
        max_width=1280,
        line_height=58,
    )
    px = 170
    for label in ["Open source", "MIT", "Android 8.0+"]:
        next_x, _ = chip(
            canvas,
            label,
            x=px,
            y=900,
            font=manrope("600SemiBold", 34),
            fg=INK,
            fill=(255, 252, 251, 235),
            pad_x=34,
            pad_y=20,
        )
        px = next_x + 20
    draw = ImageDraw.Draw(canvas)
    draw.line([170 * S, 1030 * S, 258 * S, 1030 * S], fill=ROSE, width=int(6 * S))
    draw.text(
        (286 * S, 1030 * S),
        "github.com/EvilPhonix/HeartWave",
        font=manrope("600SemiBold", 40),
        fill=INK,
        anchor="lm",
    )

    paste_phone(canvas, "01-nearby.png", center=(1860, 640), width=396, angle=-6, shadow_alpha=72)
    paste_phone(canvas, "03-likes.png", center=(2240, 624), width=424, angle=4.5, shadow_alpha=86)
    save(canvas, W, H, "social-preview.png")


# ---------------------------------------------------------------- protocol.png


def build_protocol() -> None:
    W, H = 3200, 1960
    canvas = background(W, H)
    draw = ImageDraw.Draw(canvas)

    chip(
        canvas,
        "Protocol",
        x=180,
        y=170,
        font=manrope("700Bold", 42),
        fg=ROSE_DEEP,
        fill=(255, 252, 251, 235),
    )
    draw = ImageDraw.Draw(canvas)
    draw.text(
        (176 * S, 238 * S),
        "One service, three characteristics, no server",
        font=playfair("700Bold", 104),
        fill=INK,
        anchor="la",
    )
    draw_paragraph(
        draw,
        "Every phone advertises the same service and runs a GATT server, while also scanning and connecting as a central. UUIDs below are shortened after the shared prefix.",
        182,
        404,
        font=manrope("400Regular", 42),
        fill=MUTED,
        max_width=2800,
        line_height=60,
    )

    # Two cards.
    left_box = [180, 568, 1556, 1722]
    right_box = [1644, 568, 3020, 1722]
    canvas = rounded_card(canvas, left_box, 46)
    canvas = rounded_card(canvas, right_box, 46)
    draw = ImageDraw.Draw(canvas)

    # Left: service + characteristics
    draw.text((248 * S, 640 * S), "The service", font=playfair("600SemiBold", 66), fill=INK, anchor="la")
    draw.text(
        (248 * S, 734 * S),
        "f0e1d2c3-b4a5-4678-9abc-def012340001",
        font=manrope("600SemiBold", 34),
        fill=ROSE_DEEP,
        anchor="la",
    )
    draw.line([248 * S, 808 * S, 1488 * S, 808 * S], fill=BORDER, width=int(2 * S))

    chars = [
        ("Identity", "READ", (252, 233, 238), ROSE_DEEP,
         "JSON identity, including a per-reader likesYou flag. A peer never gets the whole list of who you liked."),
        ("Inbox", "WRITE", (253, 236, 231), (176, 72, 44),
         "Directed messages: hello, like / unlike, profile_request."),
        ("Profile", "NOTIFY", (251, 240, 220), GOLD,
         "Length-prefixed profile frames, chunked to the negotiated MTU, reassembled by message id, length and offset."),
    ]
    y = 852
    for index, (name, badge, badge_bg, badge_fg, text) in enumerate(chars):
        if index > 0:
            draw.line([248 * S, (y - 26) * S, 1488 * S, (y - 26) * S], fill=BORDER, width=int(2 * S))
        draw.text((248 * S, y * S), name, font=manrope("700Bold", 42), fill=INK, anchor="la")
        label_value(
            draw,
            badge,
            520,
            y - 4,
            font=manrope("700Bold", 25),
            fg=badge_fg,
            bg=badge_bg,
            pad_x=18,
            pad_y=8,
        )
        draw_paragraph(
            draw,
            text,
            686,
            y + 2,
            font=manrope("400Regular", 36),
            fill=MUTED,
            max_width=800,
            line_height=52,
        )
        y += 274 if index == 2 else 242

    # Right: what one sync does
    draw.text((1712 * S, 640 * S), "What one sync does", font=playfair("600SemiBold", 66), fill=INK, anchor="la")
    steps = [
        ("Connect", "to a discovered peer and request a larger MTU on Android."),
        ("Write hello", " — identity, profile version, chunk size. Inbox characteristic."),
        ("Read the peer identity.", "The reply is targeted at this reader."),
        ("Record the peer", "and its incoming like state."),
        ("Subscribe to profile notifications;", "request the profile if it is new."),
        ("Write the directed like / unlike", "for that peer."),
        ("Disconnect.", "Retry in ~10 s on success, ~25 s after a failure. Deduped by stable userId."),
    ]
    y = 794
    for index, (lead, rest) in enumerate(steps):
        cx, cy, r = 1750, y + 38, 34
        draw.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=ROSE_SOFT)
        draw.text((cx * S, cy * S), str(index + 1), font=manrope("700Bold", 32), fill=ROSE_DEEP, anchor="mm")
        lead_font = manrope("700Bold", 38)
        rest_font = manrope("400Regular", 38)
        # Simple two-tone wrapping measured word by word.
        tokens = (lead + " " + rest).split()
        lines: list[list[tuple[str, ImageFont.FreeTypeFont]]] = [[]]
        cur_width = 0.0
        max_width = 1170 * S
        lead_words = len(lead.split())
        for w_index, word in enumerate(tokens):
            font = lead_font if w_index < lead_words + (0 if lead.endswith(" ") else 1) and (w_index <= lead_words and not rest.startswith(" ")) else rest_font
            # approximate: words belonging to the lead phrase stay bold; punctuation attached to lead too
            is_lead = w_index < lead_words or (w_index == lead_words and lead.endswith("."))
            font = lead_font if is_lead else rest_font
            space = "" if not lines[-1] else " "
            token = f"{space}{word}"
            w = draw.textlength(token, font=font)
            if cur_width + w > max_width and lines[-1]:
                lines.append([])
                cur_width = 0.0
                token = word
                w = draw.textlength(token, font=font)
            lines[-1].append((token, font))
            cur_width += w
        for row, line_tokens in enumerate(lines):
            tx = 1824 * S
            ty = (y + row * 50) * S
            for token, font in line_tokens:
                draw.text((tx, ty), token, font=font, fill=INK if font is lead_font else MUTED, anchor="la")
                tx += draw.textlength(token, font=font)
        y += max(1, len(lines)) * 50 + 26

    draw = ImageDraw.Draw(canvas)
    draw.text(
        (184 * S, 1814 * S),
        "src/ble/bleEngine.ts  ·  src/core/protocol.ts  ·  src/core/likes.ts",
        font=manrope("500Medium", 36),
        fill=MUTED,
        anchor="la",
    )
    save(canvas, W, H, "protocol.png")


# ---------------------------------------------------------------- alarm-policy.png


def build_alarm_policy() -> None:
    W, H = 3200, 1280
    canvas = background(W, H)
    draw = ImageDraw.Draw(canvas)

    chip(
        canvas,
        "Alarm policy",
        x=180,
        y=152,
        font=manrope("700Bold", 42),
        fg=ROSE_DEEP,
        fill=(255, 252, 251, 235),
    )
    draw = ImageDraw.Draw(canvas)
    draw.text(
        (176 * S, 224 * S),
        "When the phone actually rings",
        font=playfair("700Bold", 108),
        fill=INK,
        anchor="la",
    )
    draw_paragraph(
        draw,
        "One bundled 3-second soft chime, haptics, and a short inline note on Nearby that always appears — even when the ringer is silent and the sound cannot play.",
        182,
        408,
        font=manrope("400Regular", 42),
        fill=MUTED,
        max_width=2800,
        line_height=60,
    )

    stages = [
        ("New like", "First sighting", "A like that has never been seen rings immediately, so the person is noticed while still in range."),
        ("Stays nearby", "Silence", "No repeat rings while they remain nearby, with a hard minimum of 20 seconds between rings for the same person."),
        ("Leaves", "75 seconds out of range", "After that gap the person counts as gone, and they no longer hold the ring open."),
        ("Returns", "Rings again", "A returning admirer can ring a second time — the same person is not a permanent mute."),
    ]
    card_w, gap, x0, row_y = 680, 40, 180, 682
    line_y = 612
    xs = [x0 + i * (card_w + gap) for i in range(4)]
    draw.line([xs[0] * S + 44 * S, line_y * S, xs[3] * S + 44 * S, line_y * S], fill=ROSE, width=int(4 * S))
    for index, (kicker, title, text) in enumerate(stages):
        cx = xs[index] + 44
        r = 38
        circle_fill = ROSE if index in (0, 3) else WHITE
        circle_fg = WHITE if index in (0, 3) else ROSE_DEEP
        draw.ellipse(
            [(cx - r) * S, (line_y - r) * S, (cx + r) * S, (line_y + r) * S],
            fill=circle_fill,
            outline=ROSE,
            width=int(4 * S),
        )
        draw.text((cx * S, line_y * S), str(index + 1), font=manrope("700Bold", 38), fill=circle_fg, anchor="mm")
        draw.text(
            (cx * S, (line_y - 78) * S),
            kicker,
            font=manrope("700Bold", 32),
            fill=ROSE_DEEP if index in (0, 3) else INK,
            anchor="mm",
        )

        canvas = rounded_card(canvas, [xs[index], row_y, xs[index] + card_w, row_y + 420], 38)
        draw = ImageDraw.Draw(canvas)
        draw.text(
            ((xs[index] + 46) * S, (row_y + 54) * S),
            title,
            font=manrope("700Bold", 46),
            fill=INK,
            anchor="la",
        )
        draw_paragraph(
            draw,
            text,
            xs[index] + 46,
            row_y + 132,
            font=manrope("400Regular", 36),
            fill=MUTED,
            max_width=card_w - 92,
            line_height=52,
        )

    draw = ImageDraw.Draw(canvas)
    draw.text(
        (184 * S, 1180 * S),
        "src/core/likes.ts  ·  shouldRing()  ·  covered by src/core/likes.test.ts",
        font=manrope("500Medium", 36),
        fill=MUTED,
        anchor="la",
    )
    save(canvas, W, H, "alarm-policy.png")


if __name__ == "__main__":
    build_screens()
    build_hero()
    build_social()
    build_protocol()
    build_alarm_policy()
