#!/usr/bin/env python3
"""HeartWave ad — timeline + per-character pose/phone state at time t (seconds)."""

from __future__ import annotations

import math

# ---- key timings (seconds)
T_BUMP = 3.75
T_FLY0 = 3.78
T_FLY1 = 4.42
T_RING0 = 6.40
T_RING1 = 9.40
T_BURST = 9.45
T_FADE0 = 13.35
T_FADE1 = 13.95
T_VOICE = 14.20
TOTAL = 18.5

GROUND_Y = 1458.0
PHONE_BOY_LAND = (500.0, 1496.0)
PHONE_GIRL_LAND = (580.0, 1496.0)
PHONE_BOY_RELEASE = (584.0, 1068.0)
PHONE_GIRL_RELEASE = (496.0, 1068.0)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def seg(t, a, b):
    if b == a:
        return 1.0 if t >= b else 0.0
    return clamp((t - a) / (b - a))


def smooth(x):
    x = clamp(x)
    return x * x * (3.0 - 2.0 * x)


def ease_out(x):
    x = clamp(x)
    return 1.0 - (1.0 - x) ** 2


def ease_in(x):
    x = clamp(x)
    return x * x


def ease_out_back(x, k=1.9):
    x = clamp(x)
    x1 = x - 1.0
    return 1.0 + (k + 1.0) * x1 ** 3 + k * x1 ** 2


def lerp(a, b, u):
    return a + (b - a) * u


def lerp2(a, b, u):
    return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)


def cx_at(kind, t):
    boy = kind == "boy"
    if t < 3.55:
        p = clamp((t - 0.20) / 3.35)
        return (-180.0 + 678.0 * p) if boy else (1260.0 - 678.0 * p)
    if t < 3.75:
        u = smooth(seg(t, 3.55, 3.75))
        return (498.0 + 14.0 * u) if boy else (582.0 - 14.0 * u)
    if t < 4.35:
        u = ease_out(seg(t, 3.75, 4.35))
        return (512.0 - 146.0 * u) if boy else (568.0 + 146.0 * u)
    if t < 9.80:
        return 366.0 if boy else 714.0
    if t < 10.35:
        u = smooth(seg(t, 9.80, 10.35))
        return (366.0 + 86.0 * u) if boy else (714.0 - 86.0 * u)
    return 452.0 if boy else 628.0


def hop_at(kind, t):
    off = 0.03 if kind == "girl" else 0.0
    hop = 0.0
    ts = t - off
    if 3.76 <= ts < 4.16:
        hop -= 28.0 * math.sin(math.pi * (ts - 3.76) / 0.40)
    if 6.40 <= ts < 6.64:
        hop -= 11.0 * math.sin(math.pi * (ts - 6.40) / 0.24)
    if 9.45 <= ts < 10.45:
        u = (ts - 9.45) / 1.0
        hop -= 34.0 * abs(math.sin(math.pi * u * 2.0)) * (1.0 - 0.35 * u)
    hop -= 2.2 * math.sin(t * 2.4 + (0.0 if kind == "boy" else 1.3))
    return hop


def bend_at(t):
    return smooth(seg(t, 4.95, 5.85)) * (1.0 - smooth(seg(t, 6.95, 7.65)))


def _tilt_at(t):
    if t < 3.50:
        return 0.10
    if t < 3.75:
        return lerp(0.10, -0.06, smooth(seg(t, 3.50, 3.68)))
    if t < 4.35:
        return lerp(-0.06, 0.16, smooth(seg(t, 3.80, 4.30)))
    if t < 4.95:
        return 0.16
    if t < 6.95:
        return 0.16 + 0.10 * bend_at(t)
    if t < 7.65:
        return lerp(0.26, 0.14, smooth(seg(t, 6.95, 7.65)))
    if t < 8.55:
        return 0.14
    if t < 8.95:
        return lerp(0.14, -0.05, smooth(seg(t, 8.55, 8.95)))
    return -0.05 + 0.018 * math.sin(t * 2.1)


def _hand_front(t, bend, side):
    if t < 3.52:
        return (70.0, -318.0 + 2.5 * math.sin(t * 7.0))
    if t < 3.75:
        return lerp2((70.0, -316.0), (54.0, -284.0), smooth(seg(t, 3.52, 3.70)))
    if t < 3.80:
        return lerp2((54.0, -284.0), (74.0, -352.0), smooth(seg(t, 3.75, 3.80)))
    if t < 4.35:
        return lerp2((74.0, -352.0), (94.0, -284.0), smooth(seg(t, 3.86, 4.35)))
    if t < 6.95:
        p = lerp2((94.0, -284.0), (134.0, -32.0), bend)
        bob = 4.0 * math.sin(t * 9.0) * bend
        if t >= T_RING0:
            bob += 2.5 * math.sin(t * 2 * math.pi * 24.0) * bend
        return (p[0], p[1] + bob)
    if t < 7.65:
        return lerp2((134.0, -32.0), (72.0, -255.0), smooth(seg(t, 6.95, 7.65)))
    if t < 8.60:
        return (72.0, -255.0 + 2.0 * math.sin(t * 6.0))
    if t < 9.25:
        return lerp2((72.0, -255.0), (44.0, -232.0), smooth(seg(t, 8.60, 9.25)))
    return (44.0, -232.0 + 3.5 * math.sin(t * 4.6 + side))


def _hand_back(t, bend, side):
    if t < 3.52:
        phase = (t - 0.20) * 2 * math.pi * 1.9
        return (-78.0 - 22.0 * math.sin(phase), -178.0)
    if t < 3.75:
        return lerp2((-82.0, -180.0), (-86.0, -192.0), smooth(seg(t, 3.52, 3.75)))
    if t < 4.35:
        up = ease_out(seg(t, 3.75, 3.98))
        down = smooth(seg(t, 4.00, 4.35))
        b = lerp2((-86.0, -192.0), (-94.0, -330.0), up)
        return lerp2(b, (-80.0, -250.0), down)
    if t < 6.95:
        p = lerp2((-80.0, -250.0), (86.0, -62.0), bend)
        bob = 5.0 * math.sin(t * 9.0 + 1.0) * bend
        if t >= T_RING0:
            bob += 2.5 * math.sin(t * 2 * math.pi * 24.0 + 0.8) * bend
        return (p[0], p[1] + bob)
    if t < 7.65:
        return lerp2((86.0, -62.0), (-80.0, -244.0), smooth(seg(t, 6.95, 7.65)))
    if t < 9.25:
        return (-80.0, -244.0 + 2.5 * math.sin(t * 5.2 + side))
    if t < 9.80:
        return lerp2((-80.0, -244.0), (-70.0, -230.0), smooth(seg(t, 9.25, 9.80)))
    return (-70.0, -230.0 + 3.5 * math.sin(t * 4.6 + side + 1.1))


def _held_phone(cx, gy, facing, hf, side):
    wob = 1.5 * math.sin(side + (cx + gy) * 0.01)
    return (cx + facing * (hf[0] + 8.0), gy + hf[1] - 44.0 - wob)


def actor(kind, t):
    boy = kind == "boy"
    facing = 1 if boy else -1
    side = 0.0 if boy else 0.9
    cx = cx_at(kind, t)
    bend = bend_at(t)
    crouch = 108.0 * bend
    lean = 0.20 * bend
    moving = 1.0 if t < 3.52 else 1.0 - smooth(seg(t, 3.52, 3.66))
    phase = (t - 0.20) * 2 * math.pi * 1.9 if t < 3.72 else 0.0
    hop = hop_at(kind, t)
    walk_bob = -5.0 * abs(math.sin(phase)) * moving
    gy = GROUND_Y + hop + walk_bob

    hf = _hand_front(t, bend, side)
    hb = _hand_back(t, bend, side)
    tilt = _tilt_at(t)

    # eyes
    if t < 3.50:
        eyes, look = "focus", (0.35, 0.9)
    elif t < T_RING0:
        eyes, look = "wide", ((0.1, 1.0) if t < 4.35 or t > 4.95 else (0.35, 0.95))
    elif t < 7.75:
        eyes, look = "heart", (0.15, 0.65)
    elif t < 8.55:
        eyes, look = "wide", (0.35, 0.9)
    elif t < T_BURST:
        eyes, look = "wide", (0.92, -0.05)
    elif t < 10.15:
        eyes, look = "smile", (0.9, 0.0)
    elif t < 11.6:
        eyes, look = "heart", (0.85, 0.0)
    else:
        eyes, look = "smile", (0.9, 0.0)

    # mouth
    if t < 3.50:
        mouth = "flat"
    elif t < 4.60:
        mouth = "o"
    elif t < T_RING0:
        mouth = "tiny"
    elif t < 9.00:
        mouth = "o"
    else:
        mouth = "open"

    # blush
    blush = 0.55
    if T_RING0 <= t:
        blush = lerp(0.55, 1.0, smooth(seg(t, T_RING0, 7.4)))
    if t >= 8.55:
        blush = 1.0

    # ---------------------------------------------------------- phone
    land = PHONE_BOY_LAND if boy else PHONE_GIRL_LAND
    rel = PHONE_BOY_RELEASE if boy else PHONE_GIRL_RELEASE
    p_land_ang = 8.0 if boy else -8.0
    p_hold_ang = -facing * 10.0

    held_x, held_y = _held_phone(cx, gy, facing, hf, side)
    mode = "off"
    pulse = 0.0
    ringing = False
    jx = jy = 0.0

    if t < T_FLY0:
        px, py, ang = held_x, held_y, p_hold_ang + 2.0 * math.sin(t * 3.0 + side)
        mode = "dim"
    elif t < T_FLY1:
        u = seg(t, T_FLY0, T_FLY1)
        px = lerp(rel[0], land[0], u)
        py = lerp(rel[1], land[1], u) - 250.0 * 4.0 * u * (1.0 - u)
        a0 = -facing * 18.0
        ang = lerp(a0, p_land_ang, u) + facing * 360.0 * u
    elif t < 6.95:
        bounce = 0.0
        if t < 4.66:
            bounce = -22.0 * math.sin(math.pi * seg(t, T_FLY1, 4.66))
        px, py, ang = land[0], land[1] + bounce, p_land_ang
        if t >= 6.08:
            if t < T_RING0:
                bl = seg(t, 6.08, T_RING0)
                if ((t * 13.0) % 1.0) < 0.25 + 0.65 * bl:
                    mode = "dim"
            else:
                mode = "on"
                ringing = True
    else:
        # lifting off the stripes into the hand, then held
        gx, gy0 = land
        u = smooth(seg(t, 6.95, 7.40))
        rise = -64.0 * math.sin(math.pi * u)
        px = lerp(gx, held_x, u)
        py = lerp(gy0, held_y, u) + rise
        ang = lerp(p_land_ang, p_hold_ang + 2.0 * math.sin(t * 3.0 + side), u)
        if t < T_RING1:
            mode = "on"
            ringing = True
        else:
            mode = "on"

    if mode == "on":
        if ringing:
            pulse = 0.5 + 0.5 * math.sin((t - T_RING0) * 2 * math.pi * 2.2 + side)
        else:
            pulse = 0.35 + 0.25 * math.sin((t - T_RING1) * 2 * math.pi * 1.4 + side)
    if ringing:
        jx = 3.5 * math.sin(t * 2 * math.pi * 24.0 + side)
        jy = 1.5 * math.sin(t * 2 * math.pi * 24.0 + side + 1.0)

    phone = {
        "x": px + jx, "y": py + jy, "ang": ang, "mode": mode, "pulse": pulse,
        "ringing": ringing, "held": t < T_FLY0 or t >= 7.40,
    }

    cfg = {
        "kind": kind, "facing": facing, "phase": phase, "moving": moving,
        "crouch": crouch, "lean": lean, "head_tilt": tilt,
        "eyes": eyes, "mouth": mouth, "look": look, "blush": blush,
        "hand_front": hf, "hand_back": hb,
    }
    info = {"cx": cx, "gy": gy, "facing": facing, "phone": phone, "bend": bend}
    return cfg, info
