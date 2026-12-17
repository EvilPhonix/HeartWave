#!/usr/bin/env python3
"""HeartWave ad — chibi 2D arcade characters (boy in cyan hoodie, girl in rose dress)."""

from __future__ import annotations

import math

from ad_core import (
    CREAM, CYAN, CYAN_D, CYAN_L, INK, ORANGE, ROSE, ROSE_D, ROSE_L, SKIN, SKIN_D, WHITE, YELLOW,
    arc, chain, circle, ellipse, heart, line, poly, rrect_pts, star4,
)

ARM_L = 72.0  # upper and forearm length


def _rrect_tf(local_pts, tp):
    return [tp(x, y) for x, y in local_pts]


def _smooth_ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def draw_char(d, cx, gy, c):
    """Draw one chibi character. All config values are logical pixels / radians."""
    kind = c.get("kind", "boy")
    boy = kind == "boy"
    facing = c.get("facing", 1)
    phase = c.get("phase", 0.0)
    moving = c.get("moving", 0.0)
    crouch = c.get("crouch", 0.0)
    lean = c.get("lean", 0.0)
    head_tilt = c.get("head_tilt", 0.0)
    eyes = c.get("eyes", "focus")
    mouth = c.get("mouth", "flat")
    look = c.get("look", (0.3, 0.8))
    blush = c.get("blush", 0.65)
    hf = c.get("hand_front", (62, -262))
    hb = c.get("hand_back", (-52, -190))
    hf_show = c.get("hand_front_show", True)
    hb_show = c.get("hand_back_show", True)

    hair = (26, 38, 68) if boy else (58, 38, 84)
    hair_hi = (60, 86, 132) if boy else (110, 80, 140)
    pant = (30, 62, 86) if boy else (255, 238, 222)
    shoe = CREAM
    hip_y = -150.0 + crouch
    ang_head = lean + head_tilt
    ca, sa = math.cos(lean), math.sin(lean)
    cha, sha = math.cos(ang_head), math.sin(ang_head)

    def g(lx, ly):
        return (cx + facing * lx, gy + ly)

    def tp(lx, ly):
        rx, ry = lx, ly - hip_y
        return (rx * ca - ry * sa, hip_y + rx * sa + ry * ca)

    hc = tp(0.0, hip_y - 242.0)

    def hp(dx, dy):
        return (hc[0] + dx * cha - dy * sha, hc[1] + dx * sha + dy * cha)

    def tpoly(local_pts, fill, outline=INK, ow=8):
        poly(d, [g(*tp(x, y)) for x, y in local_pts], fill=fill, outline=outline, ow=ow)

    def tline(pts, fill, w, outline=None, ow=0):
        glob = [g(*tp(x, y)) for x, y in pts]
        if outline:
            line(d, glob, outline, w + 2 * ow)
        line(d, glob, fill, w)

    def hpoly(rel_pts, fill, outline=INK, ow=8):
        poly(d, [g(*hp(x, y)) for x, y in rel_pts], fill=fill, outline=outline, ow=ow)

    # ------------------------------------------------------------ legs
    step = math.sin(phase) * moving
    lift_a = max(0.0, math.sin(phase + math.pi / 2)) * moving * 18.0
    lift_b = max(0.0, -math.sin(phase + math.pi / 2)) * moving * 18.0
    feet = [
        (24 + step * 40, -9 - lift_a),
        (-26 + step * 40, -9 - lift_b),
    ]
    hips = [(22, hip_y + 8), (-22, hip_y + 8)]
    for (hx, hy), (fx, fy) in zip(hips, feet):
        kx = (hx + fx) * 0.5 + 8 + crouch * 0.52
        ky = (hy + fy) * 0.5 + 4
        chain(d, [g(hx, hy), g(kx, ky), g(fx, fy)], 40, [pant, pant], 8, INK)
        # shoe: chunky rounded capsule + rose toe
        chain(d, [g(fx - 14, fy - 6), g(fx + 18, fy - 6)], 26, [shoe], 8, INK)
        circle(d, *g(fx + 21, fy - 7), 12, fill=ROSE, outline=INK, ow=7)
        line(d, [g(fx - 12, fy + 7), g(fx + 12, fy + 7)], ROSE_D, 5)

    # ------------------------------------------------------------ back item
    if boy:
        tpoly(rrect_pts(-80, hip_y - 96, 66, 132, 22), ORANGE, INK, 8)
        tpoly(rrect_pts(-92, hip_y - 74, 36, 42, 11), (255, 184, 106), INK, 6)
        tline([(-70, hip_y - 150), (-78, hip_y - 128)], CREAM, 7)
    else:
        # tote bag hanging on the back side
        tline([(-26, hip_y - 158), (-72, hip_y - 88)], CREAM, 10, INK, 6)
        tpoly(rrect_pts(-96, hip_y - 52, 60, 76, 13), CREAM, INK, 8)
        hc_bag = g(*tp(-96, hip_y - 56))
        heart(d, hc_bag[0], hc_bag[1], 26, fill=ROSE, outline=ROSE_D, ow=2)

    # ------------------------------------------------------------ torso
    if boy:
        tpoly(rrect_pts(0, hip_y - 80, 134, 170, 38), CYAN, INK, 9)
        # hood behind neck
        tpoly(rrect_pts(-6, hip_y - 166, 108, 48, 24), CYAN, INK, 8)
        ellipse(d, *g(*tp(-2, hip_y - 160)), 38 * 1.0, 15, fill=CYAN_D)
        # kangaroo pocket
        tpoly(rrect_pts(16, hip_y - 34, 68, 42, 16), CYAN_D, INK, 6)
        # drawstrings
        tline([(10, hip_y - 150), (10, hip_y - 114)], CREAM, 6)
        tline([(24, hip_y - 150), (24, hip_y - 116)], CREAM, 6)
        # shoulder strap of backpack
        tline([(34, hip_y - 152), (46, hip_y - 64)], (255, 196, 128), 9, INK, 5)
    else:
        dress = [
            (-46, hip_y - 158), (46, hip_y - 158), (62, hip_y - 70), (80, hip_y + 20),
            (44, hip_y + 34), (-44, hip_y + 34), (-80, hip_y + 20), (-62, hip_y - 70),
        ]
        tpoly(dress, ROSE, INK, 9)
        # hem band
        hem = [(-76, hip_y + 8), (76, hip_y + 8), (80, hip_y + 20), (44, hip_y + 34),
               (-44, hip_y + 34), (-80, hip_y + 20)]
        tpoly(hem, (236, 72, 120), None, 0)
        tline([(-80, hip_y + 20), (-44, hip_y + 34), (44, hip_y + 34), (80, hip_y + 20)], INK, 7)
        # cream collar
        for sxn in (-19, 19):
            circle(d, *g(*tp(sxn, hip_y - 150)), 16, fill=CREAM, outline=INK, ow=6)
        # little waist bow
        bx, by = g(*tp(6, hip_y - 96))
        heart(d, bx, by, 22, fill=CREAM, outline=INK, ow=3)

    # ------------------------------------------------------------ neck
    chain(d, [g(*tp(0, hip_y - 144)), g(*hp(0, 52))], 26, [SKIN_D], 7, INK)

    # ------------------------------------------------------------ head
    hcx, hcy = g(*hc)
    if not boy:
        # back bob
        ex, ey = g(*hp(-4, 14))
        ellipse(d, ex, ey, 84, 88, fill=hair, outline=INK, ow=9)
    circle(d, hcx, hcy, 68, fill=SKIN, outline=INK, ow=9)

    if boy:
        spikes = [
            (-68, 2), (-86, -38), (-56, -104), (-38, -72), (-12, -122), (6, -78),
            (38, -114), (44, -74), (78, -88), (70, -40), (52, -22), (38, -46),
            (22, -22), (8, -46), (-8, -22), (-24, -46), (-42, -18),
        ]
        hpoly(spikes, hair, INK, 8)
        line(d, [g(*hp(-30, -86)), g(*hp(-6, -94)), g(*hp(18, -90))], hair_hi, 6)
    else:
        # side locks
        chain(d, [g(*hp(-64, -34)), g(*hp(-72, 40))], 30, [hair], 8, INK)
        chain(d, [g(*hp(64, -34)), g(*hp(70, 36))], 28, [hair], 8, INK)
        # fringe cap: arc on top + zigzag bangs
        cap = []
        for i in range(15):
            a = math.radians(184 + (360 - 184 + 4) * i / 14)
            cap.append((78 * math.cos(a), 78 * math.sin(a)))
        cap += [(58, -20), (44, -4), (26, -22), (8, -4), (-10, -22), (-28, -4), (-46, -22), (-62, -6)]
        hpoly(cap, hair, INK, 8)
        line(d, [g(*hp(-36, -62)), g(*hp(-8, -74)), g(*hp(22, -68))], hair_hi, 6)
        # rose hair clip
        cxp, cyp = g(*hp(52, -44))
        ellipse(d, cxp, cyp, 15, 9, fill=CREAM, outline=INK, ow=5)
        ellipse(d, cxp, cyp, 6, 4, fill=ROSE)

    # ------------------------------------------------------------ face
    if blush > 0.02:
        bc = (255, 170, 178) if blush > 0.3 else (255, 196, 186)
        for bx_, by_ in [(-10, 22), (52, 20)]:
            px, py = g(*hp(bx_, by_))
            ellipse(d, px, py, 15 * min(1.0, 0.6 + blush * 0.5), 10, fill=bc)

    lx, ly = look
    ln = math.hypot(lx, ly) or 1.0
    lx, ly = lx / ln, ly / ln
    eyes_pos = [(8, -4), (42, -4)]

    def eye_at(pos, idx):
        px, py = g(*hp(*pos))
        if eyes == "focus":
            ellipse(d, px, py, 7.5, 9.5, fill=INK)
            circle(d, px + 2.5, py - 3.5, 2.4, fill=WHITE)
            # brows
            b0 = g(*hp(pos[0] - 11, pos[1] - 19))
            b1 = g(*hp(pos[0] + 11, pos[1] - 23 + idx * 3))
            line(d, [b0, b1], INK, 5.5)
        elif eyes == "wide":
            circle(d, px, py, 17, fill=WHITE, outline=INK, ow=5)
            circle(d, px + lx * 6.5, py + ly * 6.5, 7, fill=INK)
            circle(d, px + lx * 6.5 - 2, py + ly * 6.5 - 2.5, 2.2, fill=WHITE)
            b0 = g(*hp(pos[0] - 12, pos[1] - 27))
            b1 = g(*hp(pos[0] + 12, pos[1] - 29))
            line(d, [b0, b1], INK, 5)
        elif eyes == "heart":
            circle(d, px, py, 18, fill=WHITE, outline=INK, ow=5)
            heart(d, px + lx * 1.5, py + ly * 1.5, 21, fill=ROSE, outline=ROSE_D, ow=2)
            b0 = g(*hp(pos[0] - 12, pos[1] - 29))
            b1 = g(*hp(pos[0] + 12, pos[1] - 31))
            line(d, [b0, b1], INK, 5)
        else:  # smile / happy arcs
            r = 14
            arc(d, px, py + 4, r, 200, 340, INK, 7.5)
            b0 = g(*hp(pos[0] - 11, pos[1] - 24))
            b1 = g(*hp(pos[0] + 11, pos[1] - 26))
            line(d, [b0, b1], INK, 5)

    for i, pos in enumerate(eyes_pos):
        eye_at(pos, i)

    mx, my = g(*hp(26, 25))
    if mouth == "flat":
        line(d, [g(*hp(14, 25)), g(*hp(38, 25))], INK, 6.5)
    elif mouth == "tiny":
        line(d, [g(*hp(19, 25)), g(*hp(31, 25))], INK, 6)
    elif mouth == "o":
        ellipse(d, mx, my, 8, 10, fill=(104, 34, 56), outline=INK, ow=4.5)
    elif mouth == "open":
        ellipse(d, mx, my + 1, 16, 14, fill=(112, 36, 60), outline=INK, ow=6)
        ellipse(d, mx, my + 7, 8.5, 5, fill=ROSE)
    else:  # smile
        arc(d, mx, my - 4, 15, 20, 160, INK, 7)

    # ------------------------------------------------------------ arms (IK)
    def ik_arm(shoulder, target, upper, lower, hand_r=15, show_hand=True, width=34):
        sx, sy = shoulder
        tx, ty = target
        dx, dy = tx - sx, ty - sy
        dist = math.hypot(dx, dy)
        maxlen = 2 * ARM_L - 1.0
        if dist > maxlen:
            k = maxlen / dist
            tx, ty = sx + dx * k, sy + dy * k
            dx, dy = tx - sx, ty - sy
            dist = maxlen
        dist = max(dist, 0.01)
        ux, uy = dx / dist, dy / dist
        a = dist / 2.0
        h = math.sqrt(max(0.0, ARM_L * ARM_L - a * a))
        bx, by = sx + ux * a, sy + uy * a
        e1 = (bx - uy * h, by + ux * h)
        e2 = (bx + uy * h, by - ux * h)
        elbow = e1 if e1[1] > e2[1] else e2
        pts = [g(sx, sy), g(*elbow), g(tx, ty)]
        chain(d, pts, width, [upper, lower], 8, INK)
        if show_hand:
            circle(d, *g(tx, ty), hand_r, fill=SKIN, outline=INK, ow=7)
        return (tx, ty)

    sh_front = tp(46, hip_y - 128)
    sh_back = tp(-46, hip_y - 128)
    if boy:
        ik_arm(sh_back, hb, CYAN_D, CYAN_D, 15, hb_show, 34)
    else:
        ik_arm(sh_back, hb, ROSE_D, ROSE_D, 13.5, hb_show, 31)

    # front arm is drawn after head so it sits in front of the body
    if boy:
        ik_arm(sh_front, hf, CYAN, CYAN, 15, hf_show, 34)
    else:
        ik_arm(sh_front, hf, ROSE, SKIN, 13.5, hf_show, 31)
    return {"hf": g(*hf), "hb": g(*hb), "head": (hcx, hcy)}
