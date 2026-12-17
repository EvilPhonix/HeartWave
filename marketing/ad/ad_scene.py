#!/usr/bin/env python3
"""HeartWave ad — frame renderer, effects, captions and CLI (stills / video)."""

from __future__ import annotations

import argparse
import math
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

from ad_core import (
    ASPHALT_D, BUILD, CREAM, CYAN, CYAN_L, H, INK, POSTER, ROSE, ROSE_D, ROSE_L, S, SH, SW, W,
    WHITE, YELLOW, build_background, circle, draw_phone, ellipse, font, glow, heart, poly,
    rrect, sc, spt, star4, star_burst, text, text_width, line, arc,
)
from ad_chars import draw_char
from ad_actors import (
    GROUND_Y, PHONE_BOY_LAND, PHONE_GIRL_LAND, T_BURST, T_FADE0, T_FADE1, T_FLY1,
    T_RING0, T_RING1, TOTAL, actor, ease_out, ease_out_back, lerp, seg, smooth,
)


def rnd(i, salt=0.0):
    x = math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
    return x - math.floor(x)

BG = build_background()
CREAM_IMG = Image.new("RGB", (W, H), CREAM)
WHITE_IMG = Image.new("RGB", (W, H), WHITE)
_POSTER = Image.open(POSTER).convert("RGB").resize((W, H), Image.LANCZOS)

CAPTIONS = [
    (0.65, 3.30, ["Eyes on their phones."], 300),
    (3.55, 6.25, ["Neither saw the other."], 300),
    (6.50, 9.28, ["Both phones ring.", "Someone nearby likes you."], 324),
    (9.70, 13.25, ["Love at first bump."], 300),
]

POSTER_SPARKLES = [
    (128, 430, 20, 0.0), (948, 520, 16, 1.3), (108, 760, 13, 2.1), (972, 846, 18, 0.7),
    (120, 1706, 18, 3.0), (958, 1610, 14, 1.9), (238, 300, 12, 4.1), (842, 286, 15, 2.6),
    (904, 1748, 12, 5.0), (176, 1540, 11, 0.4),
]


# ---------------------------------------------------------------- small overlays

def _ped(d, x, base, col, t, i):
    bob = 6.5 * math.sin(t * 4.2 + i * 1.7)
    sway = 9.0 * math.sin(t * 1.9 + i)
    x = x + sway
    y = base + bob
    # legs
    for sx in (-12, 12):
        rr = 8 * math.sin(t * 5 + i + sx)
        line(d, [(x + sx, y - 46), (x + sx + rr, y - 4)], (74, 104, 118), 14)
    rrect(d, x, y - 78, 60, 78, 22, fill=col, outline=INK, ow=5.5)
    circle(d, x, y - 132, 24, fill=(255, 224, 200), outline=INK, ow=5.5)


def draw_pedestrians(d, t):
    _ped(d, 84, 1068, (126, 214, 206), t, 0)
    _ped(d, 252, 1078, (255, 206, 150), t, 1)
    _ped(d, 846, 1072, (255, 170, 184), t, 2)
    _ped(d, 1006, 1080, (245, 236, 220), t, 3)


def draw_hud(d):
    label = "HeartWave"
    tw = text_width(d, label, "700Bold", 29)
    icon_w = 30
    pad_l, pad_r, gap = 34, 34, 14
    w = pad_l + icon_w + gap + tw + pad_r
    left = 540 - w / 2
    rrect(d, 540, 158, w, 58, 29, fill=ROSE)
    rrect(d, 540, 151, w, 58, 29, fill=CREAM, outline=INK, ow=6)
    heart(d, left + pad_l + icon_w / 2, 150, 27, fill=ROSE, outline=INK, ow=4)
    text(d, (left + pad_l + icon_w + gap + tw / 2, 151), label, "700Bold", 29, INK)


_cap_cache: dict = {}


def _caption_img(lines):
    key = tuple(lines)
    if key in _cap_cache:
        return _cap_cache[key]
    d = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    f1 = font("800ExtraBold", 66)
    f2 = font("600SemiBold", 38)
    w1 = d.textlength(lines[0], font=f1)
    h1 = 74 * S
    w2 = d.textlength(lines[1], font=f2) if len(lines) > 1 else 0
    h2 = 46 * S if len(lines) > 1 else 0
    gap = 8 * S if len(lines) > 1 else 0
    pad_x, pad_y = 52 * S, 30 * S
    cw = max(w1, w2) + 2 * pad_x
    ch = h1 + gap + h2 + 2 * pad_y
    im = Image.new("RGBA", (int(cw + 24 * S), int(ch + 34 * S)), (0, 0, 0, 0))
    dd = ImageDraw.Draw(im)
    ox, oy = 12 * S, 10 * S
    dd.rounded_rectangle([ox, oy + 9 * S, ox + cw, oy + ch + 9 * S], radius=34 * S, fill=ROSE)
    dd.rounded_rectangle([ox, oy, ox + cw, oy + ch], radius=34 * S, fill=CREAM,
                         outline=INK, width=int(7 * S))
    cx = ox + cw / 2
    ty = oy + pad_y
    dd.text((cx, ty + h1 / 2), lines[0], font=f1, fill=INK, anchor="mm")
    if len(lines) > 1:
        dd.text((cx, ty + h1 + gap + h2 / 2), lines[1], font=f2, fill=(60, 88, 98), anchor="mm")
    _cap_cache[key] = im
    return im


def draw_captions(img, t):
    for t0, t1, lines, y in CAPTIONS:
        if t0 <= t < t1:
            base = _caption_img(lines)
            u = seg(t, t0, t0 + 0.26)
            scale = 0.55 + 0.45 * ease_out_back(u)
            if t > t1 - 0.13:
                scale *= 1.0 - 0.08 * smooth(seg(t, t1 - 0.13, t1))
            w2 = max(2, int(base.width * scale))
            h2 = max(2, int(base.height * scale))
            im = base.resize((w2, h2), Image.LANCZOS)
            img.alpha_composite(im, (int(540 * S - w2 / 2), int(y * S - h2 / 2)))


_bonk_cache = None


def _bonk_img():
    global _bonk_cache
    if _bonk_cache is not None:
        return _bonk_cache
    lw, lh = 460, 340
    im = Image.new("RGBA", (int(lw * S), int(lh * S)), (0, 0, 0, 0))
    dd = ImageDraw.Draw(im)
    cx, cy = lw / 2, lh / 2 - 6
    outer = star_burst(cx, cy, 168, 106, 11, 0.18)
    poly(dd, [(x, y) for x, y in outer], fill=INK)
    inner = [(cx + (x - cx) * 0.93, cy + (y - cy) * 0.93) for x, y in outer]
    poly(dd, inner, fill=YELLOW)
    inner2 = [(cx + (x - cx) * 0.70, cy + (y - cy) * 0.70) for x, y in outer]
    poly(dd, inner2, fill=(255, 226, 146))
    # rotated text, auto-fitted inside the star
    txt = Image.new("RGBA", (int(380 * S), int(140 * S)), (0, 0, 0, 0))
    td = ImageDraw.Draw(txt)
    big = font("800ExtraBold", 68)
    tw = td.textlength("BONK!", font=big)
    if tw > 262 * S:
        k = 262 * S / tw
        big = font("800ExtraBold", max(20, int(68 * k)))
    td.text((190 * S, 70 * S), "BONK!", font=big, fill=INK, anchor="mm")
    txt = txt.rotate(7, resample=Image.BICUBIC, expand=False)
    im.alpha_composite(txt, (int(cx * S - 190 * S), int(cy * S - 70 * S)))
    _bonk_cache = im
    return im


def draw_bonk(img, t):
    if not (3.75 <= t < 4.30):
        return
    base = _bonk_img()
    u = seg(t, 3.75, 4.08)
    if u < 0.32:
        scale = 0.25 + 0.75 * ease_out_back(u / 0.32, 2.2)
    else:
        scale = 1.0 + 0.025 * math.sin((t - 3.75) * 22)
    alpha = 1.0
    if t > 4.14:
        k = smooth(seg(t, 4.14, 4.30))
        scale *= 1.0 - 0.35 * k
        alpha = 1.0 - k
    w2, h2 = max(2, int(base.width * scale)), max(2, int(base.height * scale))
    im = base.resize((w2, h2), Image.LANCZOS)
    if alpha < 0.999:
        im.putalpha(im.getchannel("A").point(lambda v: int(v * alpha)))
    img.alpha_composite(im, (int(540 * S - w2 / 2), int(892 * S - h2 / 2)))


# ---------------------------------------------------------------- fx overlay

def _fx_heart(fd, x, y, size, fill, outline=None, ang=0.0):
    heart(fd, x, y, size, fill=fill, outline=outline, ow=3, ang=ang)


def draw_fx(fd, t, boy_info, girl_info):
    infos = (boy_info, girl_info)

    # dust puffs at landing
    if T_FLY1 <= t < 4.78:
        u = seg(t, T_FLY1, 4.78)
        a = int(210 * (1 - u))
        for lx, ly in (PHONE_BOY_LAND, PHONE_GIRL_LAND):
            for k, (dx, dy) in enumerate([(-1, 0.1), (1, 0.15), (-0.6, -0.4), (0.7, -0.35)]):
                rr = 8 + 18 * u
                circle(fd, lx + dx * (30 + 52 * u), ly + 40 + dy * 24 * u, rr * (1 - 0.4 * u),
                       fill=CREAM + (max(0, a),))

    # ring pulses + sparkles around ringing phones
    if T_RING0 <= t < T_RING1:
        fade = 1.0 - smooth(seg(t, T_RING1 - 0.12, T_RING1))
        for info in infos:
            ph = info["phone"]
            px, py = ph["x"], ph["y"]
            for j in range(3):
                u = (((t - T_RING0) / 0.62) + j / 3.0) % 1.0
                rr = 46 + 132 * ease_out(u)
                a = int(160 * (1 - u) * fade)
                if a > 3:
                    fd.ellipse([sc(px - rr), sc(py - rr * 1.15), sc(px + rr), sc(py + rr * 1.15)],
                               outline=(255, 150, 188, a), width=max(1, int(sc(7 * (1 - 0.4 * u)))))
            for i in range(5):
                pH = (((t - T_RING0) * 1.9) + i / 5.0) % 1.0
                ang = i * 1.256 + (t - T_RING0) * 0.7
                rad = 58 + 40 * pH
                sx, sy = px + rad * math.cos(ang), py + rad * math.sin(ang) - 8
                size = (11 * (1 - pH) + 2) * fade
                if size > 1 and pH < 0.86:
                    a = int(235 * (1 - pH) * fade)
                    star4(fd, sx, sy, size, fill=(255, 238, 170, a), ang=pH * 2.0)

    # floating hearts rising from the phones
    for i in range(16):
        birth = 7.40 + i * 0.40
        age = t - birth
        if 0.0 <= age < 1.5:
            info = infos[i % 2]
            ph = info["phone"]
            x = ph["x"] + 26.0 * math.sin(age * 3.4 + i * 1.3)
            y = ph["y"] - 62.0 - age * 138.0 + 14.0 * age * age
            pop = ease_out_back(seg(age, 0.0, 0.22)) if age < 0.22 else 1.0
            fade = 1.0 - smooth(seg(age, 1.0, 1.5))
            size = 34 * pop * fade
            if size > 2:
                col = [ROSE, (255, 140, 172), YELLOW, CREAM][i % 4]
                a = int(255 * min(1.0, fade * 1.4))
                _fx_heart(fd, x, y, size, col + (a,), ROSE_D + (a,), ang=0.25 * math.sin(age * 4 + i))

    # celebration burst from the big heart
    dt = t - T_BURST
    if 0.0 <= dt < 2.35:
        fade = 1.0 - smooth(seg(dt, 1.55, 2.35))
        for i in range(22):
            kind = int(rnd(i, 1.0) * 3.0)  # 0 heart, 1 star, 2 dot
            ang = -math.pi / 2 + (rnd(i, 2.0) - 0.5) * 2.9
            speed = 240 + 470 * rnd(i, 3.0)
            dist = speed * (1 - math.exp(-dt * 3.0)) / 3.0
            x = 540 + math.cos(ang) * dist
            y = 1185 + math.sin(ang) * dist + 175 * dt * dt
            pop = ease_out_back(seg(dt, i * 0.008, i * 0.008 + 0.16)) if dt < 0.42 else 1.0
            size = (20 + 26 * rnd(i, 4.0)) * pop * (0.55 + 0.45 * fade)
            if size < 2:
                continue
            col = [ROSE, YELLOW, CREAM, (255, 150, 180), CYAN_L][int(rnd(i, 5.0) * 5) % 5]
            a = int(255 * fade)
            spin = dt * 3.0 * (rnd(i, 6.0) - 0.5) * 2.0
            if kind == 0:
                _fx_heart(fd, x, y, size * 1.25, col + (a,), None, ang=spin)
            elif kind == 1:
                star4(fd, x, y, size * 0.8, fill=col + (a,), ang=spin)
            else:
                circle(fd, x, y, size * 0.26, fill=col + (a,))

    # shockwave rings from the heart burst
    for start in (T_BURST, T_BURST + 0.18):
        u = seg(t, start, start + 0.62)
        if 0.0 < u < 1.0:
            rr = 150 + 560 * ease_out(u)
            a = int(215 * (1 - u) ** 1.3)
            fd.ellipse([sc(540 - rr), sc(1185 - rr), sc(540 + rr), sc(1185 + rr)],
                       outline=(255, 246, 232, a), width=max(1, int(sc(16 * (1 - u) + 3))))

    # poster-phase twinkles are drawn separately on the logical frame


# ---------------------------------------------------------------- big heart

def draw_burst_heart(img, t):
    u = seg(t, T_BURST, T_BURST + 0.42)
    pop = ease_out_back(u, 2.4)
    fly = smooth(seg(t, 9.98, 10.62))
    cx = 540.0
    cy = lerp(1190.0, 934.0, fly) + 7.0 * math.sin((t - 10.85) * 2.0) * fly
    pulse = 1.0 + 0.045 * math.sin((t - T_BURST) * 2 * math.pi * 1.5)
    s = max(0.02, pop * lerp(1.0, 0.56, fly) * pulse)
    glow(img, cx, cy, (255 * s + 46), (255, 118, 162), 0.55 * min(1.0, u * 2.0 + 0.15))
    d = ImageDraw.Draw(img)
    heart(d, cx, cy - 5 * s, 336 * s, fill=INK)
    heart(d, cx, cy - 1 * s, 320 * s, fill=CREAM)
    heart(d, cx, cy + 3 * s, 298 * s, fill=ROSE)
    ellipse(d, cx - 78 * s, cy - 74 * s, 31 * s, 15 * s, fill=(255, 186, 206))
    star4(d, cx + 96 * s, cy - 92 * s, 25 * s, fill=CREAM, ang=0.3)
    star4(d, cx - 112 * s, cy + 2 * s, 13 * s, fill=CREAM, ang=0.2)
    star4(d, cx + 78 * s, cy + 48 * s, 11 * s, fill=YELLOW, ang=0.6)
    if fly > 0.0:
        for k, (dx, dy, size, ph) in enumerate([(-168, 26, 34, 0.0), (166, -6, 28, 1.7), (-132, -58, 20, 3.1)]):
            bx = cx + dx + 9.0 * math.sin(t * 2.3 + ph)
            by = cy + dy + 11.0 * math.sin(t * 3.1 + ph * 1.4)
            k2 = fly * (0.72 + 0.28 * math.sin(t * 4.0 + ph))
            if k2 > 0.05:
                heart(d, bx, by, size * k2, fill=[ROSE_L, YELLOW, ROSE][k], outline=INK, ow=3.5,
                      ang=0.18 * math.sin(t * 2.6 + ph))


# ---------------------------------------------------------------- poster

_poster_cache: dict = {}


def poster_frame(zoom):
    z = round(zoom, 4)
    img = _poster_cache.get(z)
    if img is None:
        if z <= 1.0001:
            img = _POSTER
        else:
            zw, zh = int(round(W * z)), int(round(H * z))
            big = _POSTER.resize((zw, zh), Image.BICUBIC)
            left, top = (zw - W) // 2, (zh - H) // 2
            img = big.crop((left, top, left + W, top + H))
        if len(_poster_cache) > 12:
            _poster_cache.clear()
        _poster_cache[z] = img
    return img


def draw_poster_sparkles(frame, t, pa):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    for i, (x, y, size, ph) in enumerate(POSTER_SPARKLES):
        k = 0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 3.1 + ph))
        r = size * k * pa
        if r < 1.5:
            continue
        col = [(255, 255, 255), (255, 238, 170), (255, 176, 200)][i % 3]
        pts = []
        for j in range(8):
            rr = r if j % 2 == 0 else r * 0.26
            a = j * math.pi / 4 + 0.2
            pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
        ld.polygon(pts, fill=col + (int(235 * k * pa),))
    frame.paste(lay, (0, 0), lay)


# ---------------------------------------------------------------- shake

def shake(t):
    dx = dy = 0.0
    for t0, amp, tau, f1, f2 in [(3.75, 10.0, 0.11, 19.0, 23.0), (6.40, 4.0, 0.08, 21.0, 17.0),
                                  (9.45, 8.0, 0.13, 18.0, 22.0)]:
        if t0 <= t < t0 + tau * 5.5:
            dt = t - t0
            k = math.exp(-dt / tau)
            dy += amp * k * math.sin(2 * math.pi * f1 * dt)
            dx += amp * 0.5 * k * math.sin(2 * math.pi * f2 * dt + 1.0)
    return dx, dy


# ---------------------------------------------------------------- frame

def render_frame(t: float) -> Image.Image:
    img = BG.copy()
    d = ImageDraw.Draw(img)
    from ad_core import draw_clouds
    draw_clouds(d, t)
    draw_pedestrians(d, t)

    boy_cfg, boy_info = actor("boy", t)
    girl_cfg, girl_info = actor("girl", t)
    infos = (boy_info, girl_info)

    for info in infos:
        ellipse(d, info["cx"], GROUND_Y + 9, 94, 19, fill=ASPHALT_D)
    for info in infos:
        ph = info["phone"]
        if ph["y"] > 1330:
            ellipse(d, ph["x"], 1544, 34, 8, fill=(228, 218, 202))

    draw_char(d, boy_info["cx"], boy_info["gy"], boy_cfg)
    draw_char(d, girl_info["cx"], girl_info["gy"], girl_cfg)

    # phone glows then phones
    for info in infos:
        ph = info["phone"]
        if ph["mode"] == "on":
            if ph["ringing"]:
                glow(img, ph["x"], ph["y"], 132 + 46 * ph["pulse"], (140, 240, 250), 0.85)
                glow(img, ph["x"], ph["y"], 78 + 20 * ph["pulse"], (255, 118, 166), 0.6)
            else:
                glow(img, ph["x"], ph["y"], 92 + 22 * ph["pulse"], (255, 130, 175), 0.55)
        elif ph["mode"] == "dim":
            glow(img, ph["x"], ph["y"], 58, (140, 235, 248), 0.45)
    d = ImageDraw.Draw(img)
    for info in infos:
        ph = info["phone"]
        draw_phone(d, ph["x"], ph["y"], ph["ang"], 1.0, ph["mode"], ph["pulse"])

    # translucent fx overlay
    fx = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fx)
    _draw_fx(fd, t, boy_info, girl_info)
    img.alpha_composite(fx)

    if t >= T_BURST:
        draw_burst_heart(img, t)
    draw_bonk(img, t)

    d = ImageDraw.Draw(img)
    if t < T_FADE0:
        draw_hud(d)
    draw_captions(img, t)

    frame = img.convert("RGB").resize((W, H), Image.LANCZOS)

    dx, dy = shake(t)
    if abs(dx) + abs(dy) > 0.05:
        z = 1.035
        a = 1.0 / z
        frame = frame.transform(
            (W, H), Image.Transform.AFFINE,
            (a, 0, W / 2 * (1 - a) + dx, 0, a, H / 2 * (1 - a) + dy),
            resample=Image.BICUBIC,
        )
    if t < 0.55:
        frame = Image.blend(CREAM_IMG, frame, smooth(t / 0.55))

    if t >= T_FADE0:
        pa = smooth(seg(t, T_FADE0, T_FADE1))
        dip = math.sin(math.pi * pa)
        frame = Image.blend(frame, CREAM_IMG, dip)
        z = 1.0 + 0.03 * smooth(seg(t, 13.95, TOTAL))
        pimg = poster_frame(z)
        frame = Image.blend(frame, pimg, pa)
        flash = 0.5 * math.exp(-((t - 13.50) / 0.10) ** 2) if 13.0 < t < 14.0 else 0.0
        if flash > 0.01:
            frame = Image.blend(frame, WHITE_IMG, min(0.8, flash))
        if pa > 0.2:
            draw_poster_sparkles(frame, t, pa)
    return frame


# build_fx needs to be defined before render_frame uses it
def _draw_fx(fd, t, boy_info, girl_info):
    draw_fx(fd, t, boy_info, girl_info)


# ---------------------------------------------------------------- CLI

def _ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def cmd_stills(args):
    out = BUILD / "stills"
    out.mkdir(parents=True, exist_ok=True)
    for ts in args.times:
        t = float(ts)
        im = render_frame(t)
        p = out / f"still_{t:05.2f}.png"
        im.save(p)
        print("wrote", p)


def cmd_video(args):
    out = Path(args.out) if args.out else BUILD / "video_silent.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)
    start = float(args.start) if args.start is not None else 0.0
    end = float(args.end) if args.end is not None else TOTAL
    f0 = int(round(start * FPS))
    f1 = int(round(end * FPS))
    cmd = [
        _ffmpeg(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-s", f"{W}x{H}", "-pix_fmt", "rgb24",
        "-r", str(FPS), "-i", "-", "-an",
        "-c:v", "libx264", "-preset", args.preset, "-crf", str(args.crf),
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for f in range(f0, f1):
            t = f / FPS
            im = render_frame(t)
            proc.stdin.write(im.tobytes())
            if (f - f0) % 30 == 0:
                print(f"frame {f - f0}/{f1 - f0}  t={t:.2f}s", flush=True)
    finally:
        proc.stdin.close()
        rc = proc.wait()
    print("ffmpeg rc", rc, "->", out)
    if rc != 0:
        raise SystemExit(rc)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    p_st = sub.add_parser("stills")
    p_st.add_argument("times", nargs="+")
    p_st.set_defaults(fn=cmd_stills)
    p_v = sub.add_parser("video")
    p_v.add_argument("--start", default=None)
    p_v.add_argument("--end", default=None)
    p_v.add_argument("--out", default=None)
    p_v.add_argument("--preset", default="medium")
    p_v.add_argument("--crf", default=18)
    p_v.set_defaults(fn=cmd_video)
    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
