# The clockwork town, modelled part by part. Coordinates and sizes match site/workshop/src/town.js
# (three.js axes); keep the two in step. build.py calls make_all().
import math

import lib
from lib import (PI, Part, circle, rr_outline, WOOD, BRASS, IRON, PLASTER, FELT, ENAMEL, GLASS, COPPER, LAMP, PAINT, INK, WATER, PAPER)

VERD = 13
cos, sin = math.cos, math.sin


class C:
    paper = 0xf8f3e7; ink = 0x3d3433; green = 0x405a50; rust = 0x985333; plum = 0x654e60
    brass = 0xcba569; brassL = 0xecd6a2; brassD = 0x6f513b; iron = 0x3a322c; ivory = 0xefe6cf
    enamel = 0xb0352a; lamp = 0xf3c46b; cloth = 0xe2894d
    maple = 0xe6cfa2; mapleD = 0xcdb181; oak = 0xc7a273; walnut = 0x74503a; walnutD = 0x4e3629
    verd = 0x6c9384; sage = 0xa9b792; sageD = 0x8ba07f; moss = 0x64836a; mossD = 0x4f6c58
    copper = 0xb4714c; blueE = 0x3f6a8e; glass = 0xd3e2d6; kraft = 0xc9a878; baize = 0x4d745b; baize2 = 0x567e64
    wood = 0xe9d3ab; seat = 0x4f3720; skirt = 0x5d4031; pond = 0x86a9ae; thread = 0xd9cfb6; tape = 0x8f6f48
    g0 = 0x7d9a78; g1 = 0x5f7c62; pink = 0xc98f86


lib.AUTO.update({
    C.brass: BRASS, C.brassL: BRASS, C.brassD: BRASS, C.iron: IRON, C.copper: COPPER, C.verd: VERD,
    C.enamel: ENAMEL, C.blueE: ENAMEL, C.glass: GLASS, C.lamp: LAMP, C.ivory: PLASTER, C.paper: PAPER,
    C.sage: FELT, C.sageD: FELT, C.moss: FELT, C.mossD: FELT, C.baize: FELT, C.baize2: FELT, C.cloth: FELT, C.rust: PAINT,
    C.green: PAINT, C.plum: PAINT, C.ink: INK, C.pond: WATER, C.kraft: PAPER, C.thread: PAPER, C.tape: PAPER,
    C.g0: PAINT, C.g1: PAINT, C.pink: FELT,
})

ISL = (12.0, 10.0)
A = {
    'ssd': (-6.3, 5.0, 0.22), 'proxy': (-0.3, 5.9, 0.0), 'soccer': (6.5, 4.4, -0.2),
    'weather': (6.6, -4.4, -0.2), 'mania': (-2.7, -2.9, 0.0),
}
YOMA = (0.35, -3.0)
GROUND = -2.77
LAMPS = []  # world positions of every lamp head, for the night bake: (x, y, z, strength)
GP, GA = 0.06, 0.085


def island(a):
    r = 1 + 0.022 * cos(3 * a + 0.5) + 0.014 * cos(5 * a + 1.2)
    return (cos(a) * ISL[0] * r, sin(a) * ISL[1] * r)


NOUT = 112
OUT = [island(i / NOUT * 2 * PI) for i in range(NOUT)]


def sc(pts, s):
    return [(x * s, z * s) for x, z in pts]


def area(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def slab(P, col, pts_xz, y0, y1, b=0.02, **kw):
    """Plan outline [(x, z)] raised from y0 to y1; no underside."""
    o = [(x, -z) for x, z in pts_xz]
    if area(o) < 0:
        o.reverse()
    kw.setdefault('back', False)
    holes = []
    for h in kw.pop('holes', ()):
        h = [(x, -z) for x, z in h]
        if area(h) < 0:
            h.reverse()
        holes.append(h)
    return P.prism(col, o, y1 - y0, 0, y0, 0, rx=-PI / 2, b=b, holes=holes, **kw)


def rim(P, col, s_out, s_in, y0, y1, b=0.02, **kw):
    """A band round the island between two scales of its outline (unrolled in the lightmap)."""
    o, i = sc(OUT, s_out), sc(OUT, s_in)
    mid = [((a[0] + c[0]) / 2, (a[1] + c[1]) / 2) for a, c in zip(o, i)]
    return P.ribbon(col, mid, 0, y0, y1, closed=True, b=b, edges=(o, i), **kw)


def clip(poly, ax, az, c):
    """Keep the part of a polygon where ax*x + az*z <= c."""
    out = []
    for i in range(len(poly)):
        p, q = poly[i - 1], poly[i]
        dp, dq = ax * p[0] + az * p[1] - c, ax * q[0] + az * q[1] - c
        if dp <= 0:
            out.append(p)
        if (dp < 0) != (dq < 0) and dp != dq:
            t = dp / (dp - dq)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


def band_at(a, s):
    p = island(a)
    return p[0] * s, p[1] * s, math.atan2(cos(a) * ISL[1], sin(a) * ISL[0])


# ------------------------------------------------------------------ small props
def screw(P, x, y, z, r=0.05, rx=0, ry=0, rz=0, col=C.brassD, slot=0.6):
    """Slotted screw head; its axis is local +y."""
    m = lib.xf(x, y, z, rx, ry, rz)
    S = Part('_')
    S.lathe(col, [(r, 0), (r, r * 0.25), (r * 0.72, r * 0.5), (0, r * 0.56)], seg=10, cls=BRASS)
    S.box(C.ink, r * 1.5, r * 0.12, r * 0.26, 0, r * 0.47, 0, b=0.001, ry=slot, cls=INK)
    P._merge(S, m)


def rivet(P, x, y, z, r=0.06, rx=0, ry=0, rz=0, col=C.brassD):
    P.sph(col, r, x, y, z, seg=8, rings=3, a0=0, a1=PI / 2, rx=rx, ry=ry, rz=rz, cls=BRASS)


def person(P, x, y, z, col, s=1.0):
    """Turned peg doll: painted body, bare maple head, a brass collar line."""
    P.lathe(col, [(0.088, 0), (0.092, 0.015), (0.086, 0.06), (0.062, 0.2), (0.05, 0.245), (0.036, 0.262)], x, y, z, seg=12, s=s, cls=PAINT)
    P.lathe(C.brass, [(0.038, 0.255), (0.044, 0.265), (0.038, 0.275)], x, y, z, seg=10, s=s, cls=BRASS)
    P.sph(C.wood, 0.082 * s, x, y + 0.34 * s, z, seg=12, rings=7, cls=WOOD)


GREENS = [C.g0, C.g1, C.green]


def tree(P, x, z, s=1.0, kind=0, y=0.0, felt=True):
    """Handmade trees: 0 turned beads, 1 layered felt discs, 2 a turned fir with a brass bud."""
    if felt:
        P.lathe(C.sageD, [(0.34, 0), (0.34, 0.012), (0.31, 0.022), (0, 0.022)], x, y, z, seg=14, s=s, cls=FELT)
    P.lathe(C.walnut, [(0.085, 0), (0.07, 0.03), (0.05, 0.1), (0.045, 0.52)], x, y, z, seg=8, s=s)
    if kind == 2:
        prof, yy = [], 0.3
        for r, h in ((0.34, 0.3), (0.27, 0.27), (0.2, 0.25), (0.13, 0.22)):
            prof += [(r * 0.55, yy), (r, yy + 0.02), (r * 0.96, yy + 0.05), (r * 0.5, yy + h)]
            yy += h * 0.86
        prof += [(0.03, yy + 0.04)]
        P.lathe(GREENS[2], prof, x, y, z, seg=20, s=s, smooth=25, cls=PAINT)
        P.lathe(C.brass, [(0.03, yy + 0.03), (0.05, yy + 0.07), (0.035, yy + 0.11), (0, yy + 0.13)], x, y, z, seg=8, s=s, cls=BRASS)
    elif kind == 1:
        yy = 0.44
        for i, (r, h) in enumerate(((0.4, 0.2), (0.36, 0.2), (0.3, 0.19), (0.22, 0.18), (0.13, 0.16))):
            P.lathe(GREENS[i % 2], [(r * 0.7, yy), (r, yy + h * 0.25), (r, yy + h * 0.7), (r * 0.72, yy + h), (0, yy + h)], x, y, z, seg=20, s=s, cls=FELT, vary=0.08)
            yy += h + 0.012
    else:
        P.sph(GREENS[0], 1, x, y + 0.76 * s, z, seg=20, rings=10, s=(0.41 * s, 0.37 * s, 0.41 * s), cls=PAINT)
        P.lathe(C.walnut, [(0.2, 1.02), (0.22, 1.04), (0.2, 1.06)], x, y, z, seg=12, s=s)
        P.sph(GREENS[1], 1, x, y + 1.22 * s, z, seg=18, rings=8, s=(0.27 * s, 0.24 * s, 0.27 * s), cls=PAINT)
        P.lathe(C.brass, [(0.03, 1.44), (0.045, 1.48), (0, 1.52)], x, y, z, seg=8, s=s, cls=BRASS)


def lamp(P, x, z, y=0.0, h=0.95, e=1.0):
    w = lib.xf(P.pos[0], P.pos[1], P.pos[2], 0, P.ry, 0) @ lib.Vector((x, y + h + 0.085, z))
    LAMPS.append((w.x, w.y, w.z, e))
    P.lathe(C.brassD, [(0.1, 0), (0.1, 0.02), (0.06, 0.05), (0.035, 0.08)], x, y, z, seg=10, cls=BRASS)
    P.lathe(C.brass, [(0.03, 0.07), (0.022, h * 0.45), (0.034, h * 0.47), (0.022, h * 0.5), (0.02, h - 0.04), (0.05, h - 0.02), (0.06, h)], x, y, z, seg=8, cls=BRASS)
    P.sph(C.lamp, 0.095, x, y + h + 0.085, z, seg=12, rings=7, cls=LAMP)
    P.lathe(C.brassD, [(0.13, h + 0.12), (0.115, h + 0.15), (0.05, h + 0.2), (0.02, h + 0.22), (0.03, h + 0.25), (0, h + 0.28)], x, y, z, seg=10, cls=BRASS)
    for k in range(3):
        a = k / 3 * 2 * PI
        P.tube(C.brassD, [(x + sin(a) * 0.055, y + h, z + cos(a) * 0.055), (x + sin(a) * 0.105, y + h + 0.08, z + cos(a) * 0.105), (x + sin(a) * 0.11, y + h + 0.13, z + cos(a) * 0.11)], 0.008, seg=4)


def posts(P, x, z, y0, y1, half):
    """Two turned brass posts on walnut feet that carry a viewing case."""
    for sg in (-1, 1):
        px = x + sg * half
        P.rbox(C.walnut, 0.36, 0.09, 0.36, px, y0, z, R=0.1, b=0.025)
        h = y1 - y0
        P.lathe(C.brass, [(0.12, 0.09), (0.12, 0.12), (0.075, 0.16), (0.062, 0.2), (0.062, h * 0.5 - 0.03), (0.08, h * 0.5), (0.062, h * 0.5 + 0.03), (0.06, h - 0.02), (0.06, h)], px, y0, z, seg=12, cls=BRASS)
        for a in (0.8, 2.4, 3.9, 5.5):
            screw(P, px + sin(a) * 0.13, y0 + 0.09, z + cos(a) * 0.13, 0.022)


def window(P, w, h, x, y, z, ry=0, bars=(1, 1), col=C.walnut, depth=0.05, glow=True):
    """Framed window: glass set back in a frame with muntins. Faces local +z; origin = centre."""
    S = Part('_')
    t = min(0.05, w * 0.16)
    S.prism(col, rr_outline(w, h, 0.012, 1), depth, b=0.01, holes=[rr_outline(w - 2 * t, h - 2 * t, 0.008, 1)], back=False, grain='y')
    S.box(C.glass if glow else C.ink, w - 2 * t + 0.01, h - 2 * t + 0.01, 0.01, 0, -(h - 2 * t + 0.01) / 2, depth * 0.3, b=0.001, cls=GLASS, vary=0.0)
    for i in range(bars[0]):
        S.box(col, 0.022, h - 2 * t, 0.02, -w / 2 + t + (w - 2 * t) * (i + 1) / (bars[0] + 1), -h / 2 + t, depth * 0.5, b=0.004, grain='y')
    for i in range(bars[1]):
        S.box(col, w - 2 * t, 0.022, 0.02, 0, -h / 2 + t + (h - 2 * t) * (i + 1) / (bars[1] + 1) - 0.011, depth * 0.5, b=0.004, grain='x')
    S.box(col, w + 0.06, 0.03, depth + 0.04, 0, -h / 2 - 0.03, (depth + 0.04) / 2, b=0.008, grain='x')
    P._merge(S, lib.xf(x, y, z, 0, ry, 0))


def house(P, x, z, ry, w, d, h, roof, kind=0, y=0.0):
    """Plaster cottages with real roofs. kind: 0 gable with tile rows, 1 barrel roof with seams, 2 hipped with a dormer."""
    S = Part('_')
    S.rbox(C.walnut, w + 0.05, 0.06, d + 0.05, 0, 0, 0, R=0.04, b=0.015)
    if kind == 0:
        rise = w * 0.42
        S.prism(C.ivory, [(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + rise), (-w / 2, h)], d, 0, 0.05, -d / 2, b=0.012, cls=PLASTER)
        sl = math.hypot(w / 2, rise) + 0.1
        ang = math.atan2(rise, w / 2)
        rows = 4
        for sg in (-1, 1):
            for i in range(rows):
                t = (i + 0.5) / rows
                cx = sg * (w / 2 + 0.08 * cos(ang)) * (1 - t) + 0 * t
                cy = 0.05 + h - 0.08 * sin(ang) + (rise + 0.08 * sin(ang)) * t
                S.box(roof, sl / rows + 0.035, 0.03, d + 0.14, cx - sg * 0.0, cy + 0.012 + 0.006 * (rows - i), 0, rz=-sg * ang + sg * 0.07, b=0.008, grain='z', vary=0.1)
        S.tube(C.brassD if roof != C.copper else C.copper, [(0, 0.05 + h + rise + 0.035, -d / 2 - 0.09), (0, 0.05 + h + rise + 0.035, d / 2 + 0.09)], 0.028, seg=6)
    elif kind == 1:
        S.rbox(C.ivory, w, h, d, 0, 0.05, 0, R=0.05, b=0.02, cls=PLASTER)
        n = 10
        arc = [(cos(PI * i / n) * (w / 2 + 0.05), sin(PI * i / n) * w * 0.4) for i in range(n + 1)]
        S.prism(roof, arc, d + 0.12, 0, 0.05 + h - 0.005, -d / 2 - 0.06, b=0.012, smooth=50)
        for k in range(4):
            zz = -d / 2 - 0.03 + (d + 0.06) * k / 3
            S.prism(C.brassD, [(p[0] * 1.02, p[1] * 1.03) for p in arc], 0.022, 0, 0.05 + h - 0.005, zz - 0.011, b=0.004, smooth=50, cls=BRASS)
    else:
        S.rbox(C.ivory, w, h, d, 0, 0.05, 0, R=0.04, b=0.02, cls=PLASTER)
        rise = w * 0.5
        S.lathe(roof, [(0.76, 0), (0.78, 0.025), (0.5, rise * 0.42), (0.47, rise * 0.45), (0.2, rise * 0.92), (0, rise)], 0, 0.05 + h - 0.01, 0, seg=4, s=(w, 1, d), ry=PI / 4, smooth=10)
        S.lathe(C.brass, [(0.03, rise - 0.02), (0.045, rise + 0.03), (0.02, rise + 0.07), (0, rise + 0.1)], 0, 0.05 + h, 0, seg=8, cls=BRASS)
    f = d / 2
    # door with a frame, a knob and a step
    dx = -w * 0.2
    S.box(C.walnutD, w * 0.26, h * 0.56, 0.03, dx, 0.05, f + 0.004, b=0.008, grain='y')
    S.box(roof if roof != C.copper else C.green, w * 0.2, h * 0.5, 0.03, dx, 0.05, f + 0.014, b=0.008, grain='y', cls=PAINT)
    S.sph(C.brass, 0.018, dx + w * 0.06, 0.05 + h * 0.26, f + 0.045, seg=6, rings=4)
    S.box(C.maple, w * 0.3, 0.035, 0.09, dx, 0.0, f + 0.045, b=0.008)
    window(S, w * 0.3, h * 0.34, w * 0.21, 0.05 + h * 0.56, f - 0.008, bars=(1, 1), depth=0.04)
    window(S, d * 0.36, h * 0.34, w / 2 - 0.008, 0.05 + h * 0.56, 0, ry=PI / 2, bars=(1, 0), depth=0.04)
    # chimney
    cx, cz = w * 0.24, -d * 0.2
    top = 0.05 + h + (w * 0.2 if kind != 2 else w * 0.3)
    S.box(C.rust if kind != 1 else C.brass, 0.1, 0.3, 0.1, cx, top - 0.1, cz, b=0.01, cls=PAINT if kind != 1 else BRASS)
    S.box(C.walnutD, 0.13, 0.03, 0.13, cx, top + 0.2, cz, b=0.008)
    P._merge(S, lib.xf(x, y, z, 0, ry, 0))


# ------------------------------------------------------------------ gears and key
def gear_outline(teeth):
    rp = teeth * GP
    pts = []
    for i in range(teeth):
        # root, flank (two points for an involute-looking curve), tip, and back down
        for f, r in ((0.0, rp - GA), (0.06, rp - GA * 0.55), (0.12, rp + GA * 0.25), (0.17, rp + GA), (0.33, rp + GA), (0.38, rp + GA * 0.25), (0.44, rp - GA * 0.55), (0.5, rp - GA), (0.75, rp - GA * 1.06)):
            a = (i + f) / teeth * 2 * PI
            pts.append((cos(a) * r, sin(a) * r))
    return pts


def spoke_holes(n, r0, r1, gap, a_off=0.3, seg=6):
    """Annular windows between n spokes."""
    holes = []
    for i in range(n):
        a0 = i / n * 2 * PI + a_off
        da = 2 * PI / n
        g0, g1 = gap / r0, gap / r1
        h = [(cos(a0 + g1 + (da - 2 * g1) * j / seg) * r1, sin(a0 + g1 + (da - 2 * g1) * j / seg) * r1) for j in range(seg + 1)]
        h += [(cos(a0 + da - g0 - (da - 2 * g0) * j / 3) * r0, sin(a0 + da - g0 - (da - 2 * g0) * j / 3) * r0) for j in range(4)]
        holes.append(h)
    return holes


def make_gear(name, teeth, col, cls, spokes):
    P = Part(name)
    rp = teeth * GP
    depth = 0.15
    holes = spoke_holes(spokes, rp * 0.36, rp - GA - 0.1, 0.07) if spokes else []
    P.prism(col, gear_outline(teeth), depth, 0, 0, -depth / 2, b=0.016, holes=holes, cls=cls, smooth=30, hb=0.012)
    # hub boss, washer and a slotted arbor
    P.lathe(col, [(rp * 0.36, 0.0), (rp * 0.34, 0.035), (rp * 0.2, 0.05), (0, 0.05)], 0, 0, depth / 2 - 0.005, rx=PI / 2, seg=16, cls=cls)
    P.lathe(C.brassD, [(0.1, 0), (0.1, 0.03), (0.075, 0.05), (0, 0.05)], 0, 0, depth / 2 + 0.04, rx=PI / 2, seg=10, cls=BRASS)
    P.box(C.ink, 0.15, 0.012, 0.03, 0, 0, depth / 2 + 0.086, rx=PI / 2, b=0.002, cls=INK)
    return P


def make_key():
    """Butterfly winding key: shaft along +z, wings in the xy plane."""
    P = Part('key')
    for cx in (-0.62, 0.62):
        P.prism(C.brassL, circle(0.5, 28, cx), 0.14, 0, 0, 1.1, b=0.035, holes=[circle(0.27, 20, cx)], cls=BRASS, hb=0.03)
    P.rbox(C.brassL, 0.42, 0.14, 0.34, 0, 0, 1.1, rx=PI / 2, R=0.1, b=0.03, cls=BRASS, bot=True)
    P.lathe(C.brassL, [(0.085, 0.0), (0.085, 1.0)], 0, 0, 0.1, rx=PI / 2, seg=6, cls=BRASS, smooth=10)
    P.lathe(C.brassD, [(0.1, 0), (0.16, 0.02), (0.16, 0.08), (0.12, 0.12), (0.1, 0.12)], 0, 0, 0.1, rx=PI / 2, seg=14, cls=BRASS)
    P.lathe(C.brassD, [(0.09, 0), (0.13, 0.02), (0.14, 0.07), (0.1, 0.1)], 0, 0, 1.0, rx=PI / 2, seg=14, cls=BRASS)
    return P


def gear_train():
    """Positions of the nine gears along the front (same arithmetic as src/town.js)."""
    GS = 0.99
    pos = lambda a: (island(a)[0] * GS, island(a)[1] * GS)

    def step(a, d):
        p0, c = pos(a), a
        for _ in range(4000):
            c += d * 0.0004
            p = pos(c)
            if math.hypot(p[0] - p0[0], p[1] - p0[1]) >= 20 * GP:
                break
        return c
    ang = {0: PI / 2}
    for j in range(1, 5):
        ang[j] = step(ang[j - 1], -1); ang[-j] = step(ang[1 - j], 1)
    return [(j, band_at(ang[j], GS)) for j in range(-4, 5)]


# ------------------------------------------------------------------ the board
def make_board():
    P = Part('board')
    rnd = lib._rnd
    lib.seed(31)
    # turned brass feet
    for k in range(6):
        x, z = island(PI / 6 + k * PI / 3)
        P.lathe(C.brass, [(0.56, 0), (0.56, 0.05), (0.5, 0.08), (0.42, 0.1), (0.36, 0.2), (0.44, 0.26), (0.5, 0.3), (0.5, 0.36)], x * 0.9, GROUND, z * 0.9, seg=20, cls=BRASS)
    rim(P, C.walnut, 0.955, 0.925, -2.42, -2.2, b=0.03, lm=0.6)
    # skirt of walnut staves with real gaps, on a dark core
    slab(P, C.walnutD, sc(OUT, 0.922), -2.2, -1.06, b=0.0, front=False, lm=0.2)
    n = 84
    for i in range(n):
        a0, a1 = i / n * 2 * PI, (i + 1) / n * 2 * PI
        p0, p1 = island(a0), island(a1)
        mx, mz = (p0[0] + p1[0]) / 2 * 0.931, (p0[1] + p1[1]) / 2 * 0.931
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 0.931
        P.box(C.skirt, L - 0.02, 1.14, 0.07, mx, -2.2, mz, ry=math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]), b=0.012, grain='y', vary=0.09, bot=False, top=False, lm=0.6, skip=((2, -1),))
    # brass band with rivets, walnut rim, maple edge
    rim(P, C.brass, 1.024, 0.995, -1.06, -0.7, b=0.03, cls=BRASS, lm=0.7)
    rim(P, C.brassD, 1.031, 1.012, -0.93, -0.83, b=0.02, cls=BRASS, lm=0.7)
    for i in range(64):
        a = PI * (-0.3 + 1.6 * i / 63)
        x, z, ry = band_at(a, 1.031)
        rivet(P, x, -0.88, z, 0.05, rx=PI / 2, ry=ry)
    rim(P, C.walnut, 1.014, 0.985, -0.78, -0.3, b=0.035)
    rim(P, C.maple, 1.0, 0.972, -0.34, -0.05, b=0.03)
    slab(P, C.mapleD, sc(OUT, 0.98), -0.2, -0.014, b=0.0, lm=0.1)
    # the top: maple planks, each its own board
    top = sc(OUT, 0.985)
    zb = [-11] + [-8.25 + k * 1.5 for k in range(12)] + [11]
    g = 0.011
    for k in range(len(zb) - 1):
        strip = clip(clip(top, 0, 1, zb[k + 1] - g), 0, -1, -(zb[k] + g))
        if len(strip) < 3:
            continue
        xs = [p[0] for p in strip]
        x0, x1 = min(xs), max(xs)
        cuts = sorted([x0 - 1] + [rnd.uniform(x0 + 2.5, x1 - 2.5) for _ in range(3 if x1 - x0 > 14 else 2 if x1 - x0 > 8 else 0)] + [x1 + 1])
        cuts = [c for i, c in enumerate(cuts) if i == 0 or c - cuts[i - 1] > 2.0]
        if cuts[-1] < x1:
            cuts[-1] = x1 + 1
        for i in range(len(cuts) - 1):
            piece = clip(clip(strip, 1, 0, cuts[i + 1] - g), -1, 0, -(cuts[i] + g))
            if len(piece) >= 3 and abs(area(piece)) > 0.05:
                slab(P, C.maple, piece, -0.05, 0.0, b=0.012, vary=0.055, smooth=20)
    # inlaid walnut and brass lines round the edge
    rim(P, C.walnut, 0.928, 0.906, 0.0, 0.004, b=0.0015, vary=0.02, sides=False)
    rim(P, C.brass, 0.901, 0.892, 0.0, 0.005, b=0.0015, vary=0.02, sides=False)
    # felt lawns
    for x, z, rx, rz in ((-6.6, -0.6, 2.7, 1.4), (5.6, 1.3, 2.3, 1.2), (-1.6, 8.0, 3.0, 0.8), (7.2, -6.8, 2.6, 1.1), (-8.6, 3.2, 1.3, 1.3), (1.2, -8.0, 3.4, 1.0), (9.4, -1.0, 1.1, 1.9), (-5.6, -7.4, 2.4, 0.9)):
        P.lathe(C.sage, [(1, 0), (1, 0.014), (0.985, 0.024), (0, 0.024)], x, 0, z, seg=36, s=(rx, 1, rz), cls=FELT, vary=0.04)
    # brass plates with warm portholes
    for f in (0.11, 0.19, 0.81, 0.89):
        x, z, ry = band_at(PI * f, 0.936)
        S = Part('_')
        S.prism(C.brass, rr_outline(0.66, 0.46, 0.14), 0.05, 0, 0, 0, b=0.015, holes=[rr_outline(0.46, 0.26, 0.09)], cls=BRASS)
        S.prism(C.lamp, rr_outline(0.47, 0.27, 0.09), 0.02, 0, 0, 0, b=0.0, cls=LAMP, back=False)
        for sx in (-1, 1):
            for sy in (-1, 1):
                screw(S, sx * 0.27, sy * 0.17, 0.05, 0.022, rx=PI / 2)
        P._merge(S, lib.xf(x, -1.57, z, 0, ry, 0))
    # bearings and arbors for the going train
    for j, (x, z, ry) in gear_train():
        S = Part('_')
        S.lathe(C.brassD, [(0.2, 0), (0.2, 0.03), (0.13, 0.06), (0.07, 0.07), (0.07, 0.8)], 0, 0, -0.72, rx=PI / 2, seg=12, cls=BRASS)
        P._merge(S, lib.xf(x, -1.76, z, 0, ry, 0))
    return P


# ------------------------------------------------------------------ viewing cases
def make_frame(name):
    """Brass-framed viewing case, 3.86 x 2.6, facing +z. The picture sits at z = 0.14."""
    P = Part(name)
    P.prism(C.walnutD, rr_outline(3.8, 2.54, 0.26, 5), 0.07, 0, 0, 0, b=0.012, grain='x', front=False, back=False, lm=0.5)
    P.prism(C.brass, rr_outline(3.86, 2.6, 0.28, 6), 0.15, 0, 0, 0.05, b=0.04, holes=[rr_outline(3.5, 2.24, 0.15, 5)], cls=BRASS, back=False, hb=0.012, lm=0.7)
    P.prism(C.seat, rr_outline(3.52, 2.26, 0.16, 5), 0.11, 0, 0, 0.05, b=0.0, holes=[rr_outline(3.42, 2.16, 0.115, 5)], back=False, cls=IRON)
    P.prism(C.brassL, rr_outline(3.44, 2.18, 0.125, 5), 0.125, 0, 0, 0.05, b=0.01, holes=[rr_outline(3.36, 2.1, 0.1, 5)], back=False, cls=BRASS, hb=0.022)
    for sx in (-1, 1):
        for sy in (-1, 1):
            screw(P, sx * 1.79, sy * 1.16, 0.195, 0.05, rx=PI / 2, slot=0.5 + sx * 0.4 + sy)
    return P


# ------------------------------------------------------------------ ssd: the cutaway workshop room
def make_ssd():
    P = Part('ssd', (A['ssd'][0], 0, A['ssd'][1]), A['ssd'][2])
    lib.seed(101)
    P.rbox(C.walnut, 4.36, 0.1, 3.0, 0, 0, 0.03, R=0.22, b=0.025, front=False, bot=False)
    # floorboards
    for k in range(7):
        zz = -1.21 + k * 0.405
        P.box(C.oak, 4.26, 0.07, 0.39, 0, 0.09, zz, b=0.012, grain='x', vary=0.07, bot=False)
    # back wall: plaster over a panelled dado, walnut cap
    P.box(C.ivory, 4.3, 3.66, 0.24, 0, 0, -1.42, b=0.03, cls=PLASTER, bot=False, skip=((2, -1),))
    P.rbox(C.walnut, 4.44, 0.16, 0.38, 0, 3.66, -1.42, R=0.08, b=0.04)
    P.box(C.walnutD, 4.36, 0.05, 0.3, 0, 3.6, -1.42, b=0.012)
    for i in range(10):
        P.box(C.walnut, 0.395, 0.52, 0.035, -1.83 + i * 0.407, 0.16, -1.283, b=0.012, grain='y', vary=0.08, bot=False)
    P.box(C.walnutD, 4.1, 0.06, 0.06, 0, 0.68, -1.275, b=0.015)
    P.box(C.walnutD, 4.1, 0.07, 0.05, 0, 0.16, -1.265, b=0.015)
    # side wall with a real window
    P.box(C.ivory, 0.24, 1.55, 2.6, -2.03, 0, 0.05, b=0.03, cls=PLASTER, bot=False)
    P.rbox(C.walnut, 0.34, 0.12, 2.72, -2.03, 1.55, 0.05, R=0.07, b=0.035)
    window(P, 1.18, 0.72, -1.912, 0.98, 0.35, ry=PI / 2, bars=(2, 1), depth=0.05)
    P.box(C.walnutD, 0.05, 0.07, 2.3, -1.89, 0.16, 0.16, b=0.015)
    # round rug: felt rings
    for r, col, yy in ((0.86, C.rust, 0.16), (0.74, C.ivory, 0.168), (0.68, C.cloth, 0.172), (0.3, C.rust, 0.18), (0.24, C.cloth, 0.184)):
        P.lathe(col, [(r, 0), (r, 0.012), (r - 0.012, 0.02), (0, 0.02)], -1.0, yy, 0.42, seg=28, cls=FELT, vary=0.03)
    # workbench with a drawer
    P.rbox(C.walnut, 1.5, 0.07, 0.72, -1.05, 0.6, -0.5, R=0.04, b=0.02)
    P.box(C.walnutD, 1.36, 0.12, 0.6, -1.05, 0.48, -0.5, b=0.012)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.lathe(C.walnutD, [(0.04, 0), (0.03, 0.04), (0.035, 0.1), (0.045, 0.3), (0.045, 0.34)], -1.05 + sx * 0.64, 0.16, -0.5 + sz * 0.26, seg=8)
    P.box(C.walnut, 0.5, 0.09, 0.02, -1.05, 0.495, -0.192, b=0.008)
    P.sph(C.brass, 0.022, -1.05, 0.54, -0.165, seg=8, rings=4)
    # brass-cased display
    P.lathe(C.brassD, [(0.14, 0), (0.14, 0.015), (0.05, 0.035), (0.035, 0.05), (0.035, 0.16)], -1.05, 0.67, -0.68, seg=10, cls=BRASS)
    P.prism(C.brass, rr_outline(0.86, 0.56, 0.06), 0.09, -1.05, 1.06, -0.7, b=0.018, cls=BRASS)
    P.prism(C.glass, rr_outline(0.74, 0.44, 0.03), 0.012, -1.05, 1.06, -0.612, b=0.0, cls=GLASS, back=False, vary=0)
    for w, col, xx, yy in ((0.3, C.rust, -1.2, 1.16), (0.42, C.green, -1.14, 1.06), (0.2, C.ink, -1.25, 0.96), (0.16, C.lamp, -0.84, 1.16), (0.16, C.ivory, -0.84, 0.96)):
        P.box(col, w, 0.05, 0.008, xx, yy - 0.025, -0.598, b=0.002, cls=ENAMEL, vary=0)
    # keyboard: ivory keys on a walnut tray
    P.box(C.walnutD, 0.5, 0.025, 0.2, -1.05, 0.67, -0.3, b=0.008)
    for r in range(3):
        for k in range(9):
            P.box(C.ivory, 0.042, 0.022, 0.042, -1.05 - 0.2 + k * 0.05, 0.69, -0.35 + r * 0.052, b=0.006, cls=ENAMEL, vary=0.03)
    # the machine: a walnut cabinet with a brass dial, vents and a pilot lamp
    P.rbox(C.walnut, 0.34, 0.68, 0.62, -0.13, 0.16, -0.5, R=0.04, b=0.025, grain='y')
    P.lathe(C.brass, [(0.12, 0), (0.12, 0.02), (0.1, 0.035), (0.095, 0.02)], -0.13, 0.62, -0.19, rx=PI / 2, seg=16, cls=BRASS)
    P.lathe(C.ivory, [(0.095, 0.0), (0.095, 0.022), (0, 0.022)], -0.13, 0.62, -0.19, rx=PI / 2, seg=16, cls=ENAMEL)
    P.box(C.enamel, 0.014, 0.085, 0.008, -0.13, 0.62, -0.166, rz=0.7, b=0.002)
    for yy in (0.3, 0.37, 0.44):
        P.box(C.brass, 0.2, 0.028, 0.02, -0.13, yy, -0.19, b=0.006)
    for sx in (-1, 1):
        for yy in (0.22, 0.78):
            screw(P, -0.13 + sx * 0.13, yy, -0.19, 0.016, rx=PI / 2)
    P.lathe(C.brassD, [(0.05, 0), (0.05, 0.02), (0.03, 0.03)], -0.13, 0.84, -0.3, seg=8, cls=BRASS)
    P.sph(C.lamp, 0.04, -0.13, 0.9, -0.3, seg=10, rings=6)
    # stool and the peg doll at the bench
    for k in range(3):
        a = k / 3 * 2 * PI + 0.5
        P.tube(C.walnutD, [(-1.05 + sin(a) * 0.17, 0.16, 0.12 + cos(a) * 0.17), (-1.05 + sin(a) * 0.1, 0.42, 0.12 + cos(a) * 0.1)], 0.022, seg=6, cls=WOOD)
    P.lathe(C.walnut, [(0.2, 0), (0.23, 0.02), (0.23, 0.05), (0.2, 0.07), (0, 0.07)], -1.05, 0.41, 0.12, seg=14)
    person(P, -1.05, 0.48, 0.12, C.green)
    # the shelf: a walnut base with brass label holders, two turned-top uprights, a maple step in front
    P.rbox(C.walnut, 2.12, 0.42, 0.76, 0.95, 0.16, -0.45, R=0.04, b=0.02)
    for xx in (-0.05, 1.95):
        P.rbox(C.walnutD, 0.1, 1.0, 0.74, xx, 0.58, -0.45, R=0.03, b=0.02, grain='y')
        P.sph(C.brass, 0.04, xx, 1.6, -0.15, seg=8, rings=5)
    P.tube(C.brass, [(-0.05, 1.42, -0.78), (1.95, 1.42, -0.78)], 0.02, seg=6)
    P.box(C.brass, 1.9, 0.12, 0.012, 0.95, 0.3, -0.07, b=0.004)
    for i in range(7):
        P.box(C.enamel if i < 6 else C.ivory, 0.2, 0.065, 0.01, 0.2 + i * 0.25, 0.328, -0.062, b=0.003, cls=PAPER if i == 6 else ENAMEL, vary=0.02)
        screw(P, 0.2 + i * 0.25 - 0.115, 0.36, -0.064, 0.008, rx=PI / 2)
    P.rbox(C.maple, 2.12, 0.2, 0.62, 0.95, 0.16, 0.23, R=0.04, b=0.02)
    P.box(C.brass, 2.0, 0.012, 0.03, 0.95, 0.36, 0.5, b=0.004)
    return P


BLOCKS = dict(W=[0.3, 0.22, 0.36, 0.2, 0.3, 0.26, 0.4], H=[0.8, 0.6, 0.92, 0.55, 0.74, 0.66, 0.86],
              col=[C.green, C.rust, C.sageD, C.plum, C.oak, C.blueE, C.lamp])


def make_blocks():
    """Seven book-like blocks: cloth-bound, with a paper label and brass bands on the spine (+z)."""
    out = []
    lib.seed(77)
    for i in range(7):
        P = Part(f'block{i}')
        w, h, d = BLOCKS['W'][i], BLOCKS['H'][i], 0.52
        col = BLOCKS['col'][i]
        cls = FELT if i in (0, 2, 3) else PAINT
        P.rbox(col, w, h, d, 0, 0, 0, R=min(0.05, w * 0.2), b=0.025, cls=cls, grain='y', bot=True, vary=0.0)
        for yy in (0.12, h - 0.16):
            P.box(C.brass, w + 0.004, 0.022, 0.2, 0, yy, d / 2 - 0.096, b=0.004)
        P.box(C.ivory, w * 0.62, min(0.2, h * 0.24), 0.008, 0, h * 0.5, d / 2 - 0.002, b=0.002, cls=PAPER)
        P.box(C.ink, w * 0.4, 0.02, 0.004, 0, h * 0.5 + min(0.2, h * 0.24) * 0.6, d / 2 + 0.004, b=0.001)
        P.box(C.paper, w - 0.05, 0.012, d - 0.05, 0, h - 0.004, 0, b=0.004, cls=PAPER)
        out.append(P)
    return out


# ------------------------------------------------------------------ proxy: the family office
def make_proxy():
    P = Part('proxy', (A['proxy'][0], 0, A['proxy'][1]), A['proxy'][2])
    lib.seed(202)
    P.rbox(C.ivory, 6.9, 0.1, 3.5, 0.2, 0, 0.35, R=0.5, b=0.03, seg=5, cls=PLASTER, bot=False)
    # the office: plaster walls on a walnut plinth, a seamed green roof with a brass gutter
    P.box(C.walnut, 1.96, 0.16, 1.56, -2.2, 0.1, 0.7, b=0.02, bot=False, top=False)
    P.box(C.paper, 1.9, 1.75, 1.5, -2.2, 0.1, 0.7, b=0.025, cls=PLASTER, bot=False, top=False)
    P.box(C.brass, 1.98, 0.06, 1.58, -2.2, 1.8, 0.7, b=0.015, bot=False, top=False)
    P.rbox(C.green, 2.14, 0.16, 1.74, -2.2, 1.85, 0.7, R=0.1, b=0.03, cls=PAINT)
    P.lathe(C.green, [(1.0, 0), (0.98, 0.03), (0.3, 0.3), (0, 0.33)], -2.2, 2.0, 0.7, seg=4, s=(1.4, 1, 1.12), ry=PI / 4, smooth=10, cls=PAINT)
    for i in range(7):
        xx = -3.1 + i * 0.3
        P.box(C.green, 0.03, 0.035, 1.62, xx, 2.005, 0.7, b=0.008, cls=PAINT, vary=0.08)
    P.box(C.ivory, 0.36, 0.42, 0.3, -2.62, 2.1, 0.5, b=0.02, cls=PLASTER)
    P.rbox(C.copper, 0.44, 0.06, 0.38, -2.62, 2.52, 0.5, R=0.04, b=0.02)
    P.lathe(C.brass, [(0.03, 0), (0.02, 0.05), (0.016, 0.62), (0.03, 0.64)], -1.7, 2.2, 0.4, seg=6, cls=BRASS)
    P.sph(C.enamel, 0.07, -1.7, 2.9, 0.4, seg=10, rings=6)
    # door, awning, sign
    P.box(C.walnutD, 0.54, 0.82, 0.03, -2.75, 0.1, 1.452, b=0.01, grain='y')
    P.box(C.green, 0.44, 0.74, 0.04, -2.75, 0.1, 1.462, b=0.012, cls=PAINT, grain='y')
    for yy in (0.2, 0.52):
        P.box(C.green, 0.32, 0.24, 0.012, -2.75, yy, 1.484, b=0.006, cls=PAINT, vary=0.1)
    P.sph(C.brass, 0.035, -2.6, 0.48, 1.5, seg=8, rings=5)
    P.box(C.maple, 0.62, 0.05, 0.16, -2.75, 0.1, 1.53, b=0.012)
    P.box(C.rust, 0.7, 0.03, 0.4, -2.75, 0.98, 1.6, b=0.01, rx=0.42, cls=FELT)
    for sx in (-1, 1):
        P.tube(C.brassD, [(-2.75 + sx * 0.32, 0.86, 1.46), (-2.75 + sx * 0.32, 0.92, 1.76)], 0.012, seg=5)
    P.box(C.brass, 0.5, 0.12, 0.015, -2.2, 1.6, 1.452, b=0.005)
    for xx in (-2.12, -1.62):
        window(P, 0.4, 0.44, xx, 0.62, 1.45, bars=(1, 1), depth=0.045)
    for xx in (-2.75, -2.2, -1.65):
        window(P, 0.4, 0.4, xx, 1.33, 1.45, bars=(1, 1), depth=0.045)
    window(P, 0.5, 0.4, -3.15, 1.33, 0.7, ry=-PI / 2, bars=(1, 1), depth=0.045)
    P.box(C.iron, 0.04, 0.4, 0.5, -1.245, 0.42, 0.9, b=0.008)
    # wooden conveyor: slats on a walnut bed, brass end rollers, thin brass guide rails
    P.rbox(C.walnut, 4.2, 0.14, 0.52, 0.85, 0.28, 0.9, R=0.04, b=0.02)
    for k in range(20):
        P.box(C.maple, 0.19, 0.022, 0.38, -1.1 + k * 0.205, 0.413, 0.9, b=0.006, grain='z', vary=0.08, bot=False)
    for xx in (-0.6, 0.85, 2.3):
        for sz in (-1, 1):
            P.lathe(C.walnutD, [(0.05, 0), (0.04, 0.03), (0.035, 0.1), (0.045, 0.16), (0.045, 0.19)], xx, 0.1, 0.9 + sz * 0.17, seg=8)
        P.box(C.walnutD, 0.06, 0.04, 0.3, xx, 0.16, 0.9, b=0.01)
    for xx in (-1.1, 2.82):
        P.lathe(C.brass, [(0.06, 0), (0.1, 0.02), (0.1, 0.54), (0.06, 0.56)], xx, 0.35, 0.62, rx=PI / 2, seg=12, cls=BRASS)
    for sz in (-1, 1):
        P.tube(C.brass, [(-1.0, 0.5, 0.9 + sz * 0.235), (0.55, 0.5, 0.9 + sz * 0.235)], 0.012, seg=5)
        P.tube(C.brass, [(1.45, 0.5, 0.9 + sz * 0.235), (2.7, 0.5, 0.9 + sz * 0.235)], 0.012, seg=5)
        for xx in (-1.0, -0.2, 0.55, 1.45, 2.1, 2.7):
            P.tube(C.brass, [(xx, 0.42, 0.9 + sz * 0.235), (xx, 0.5, 0.9 + sz * 0.235)], 0.01, seg=4)
    # brass inspection arch with a warm inner light and a red lens
    P.torus(C.brass, 0.54, 0.085, 1.0, 0.24, 0.9, seg=20, tseg=8, arc=PI, ry=PI / 2)
    P.torus(C.lamp, 0.455, 0.03, 1.0, 0.24, 0.9, seg=20, tseg=5, arc=PI, ry=PI / 2, cls=LAMP)
    for zz in (0.36, 1.44):
        P.rbox(C.brassD, 0.28, 0.2, 0.28, 1.0, 0.1, zz, R=0.06, b=0.03, cls=BRASS)
        for sx in (-1, 1):
            rivet(P, 1.0 + sx * 0.09, 0.3, zz + (0.09 if zz > 1 else -0.09), 0.02)
    P.lathe(C.brassD, [(0.11, 0), (0.12, 0.03), (0.1, 0.06)], 1.0, 0.82, 0.9, seg=12, cls=BRASS)
    P.sph(C.enamel, 0.085, 1.0, 0.9, 0.9, seg=12, rings=6, cls=LAMP)
    # tray for flagged parcels, with a chute
    P.prism(C.walnut, rr_outline(0.86, 0.66, 0.08), 0.16, 0.3, 0.1, 1.82, rx=-PI / 2, b=0.02, holes=[rr_outline(0.7, 0.5, 0.04)], back=False)
    P.box(C.walnutD, 0.72, 0.03, 0.52, 0.3, 0.1, 1.82, b=0.005, bot=False)
    P.box(C.maple, 0.36, 0.035, 0.52, 0.3, 0.31, 1.36, rx=0.33, b=0.01, grain='z')
    P.box(C.kraft, 0.22, 0.22, 0.22, 0.1, 0.13, 1.9, ry=0.3, b=0.015)
    P.lathe(C.enamel, [(0.08, 0), (0.08, 0.012), (0.06, 0.02), (0, 0.02)], 0.1, 0.35, 1.9, seg=10)
    # the outside world: a little armillary globe
    P.lathe(C.walnut, [(0.22, 0), (0.22, 0.03), (0.17, 0.06), (0.12, 0.09)], 3.2, 0.1, 0.9, seg=14)
    P.lathe(C.brass, [(0.05, 0.08), (0.035, 0.14), (0.03, 0.36), (0.05, 0.4), (0.03, 0.44), (0.03, 0.56)], 3.2, 0.1, 0.9, seg=8, cls=BRASS)
    P.sph(C.verd, 0.3, 3.2, 0.95, 0.9, seg=18, rings=10, cls=ENAMEL)
    P.torus(C.brass, 0.42, 0.024, 3.2, 0.95, 0.9, seg=28, tseg=5, rx=1.25, rz=0.3)
    P.torus(C.brass, 0.42, 0.024, 3.2, 0.95, 0.9, seg=28, tseg=5, ry=0.5)
    P.torus(C.brassD, 0.34, 0.016, 3.2, 0.95, 0.9, seg=24, tseg=4, rx=PI / 2)
    posts(P, 1.3, -1.52, 0.1, 1.5, 1.2)
    person(P, -2.2, 0.1, 1.85, C.rust); person(P, 1.35, 0.1, 1.95, C.blueE)
    lamp(P, -0.75, 1.9, 0.1)
    return P


def make_parcel():
    P = Part('parcel')
    P.box(C.kraft, 0.22, 0.2, 0.22, 0, 0, 0, b=0.014, cls=PAPER, vary=0)
    P.box(C.tape, 0.226, 0.204, 0.035, 0, -0.002, 0, b=0.004, cls=PAPER, vary=0)
    P.box(C.tape, 0.035, 0.206, 0.226, 0, -0.003, 0, b=0.004, cls=PAPER, vary=0)
    P.box(C.ivory, 0.08, 0.05, 0.004, 0.05, 0.1, 0.111, b=0.001, cls=PAPER, vary=0)
    return P


def make_seal():
    P = Part('seal')
    P.lathe(0xffffff, [(0.075, 0), (0.078, 0.008), (0.07, 0.02), (0.05, 0.022), (0.045, 0.016), (0, 0.016)], seg=12, cls=ENAMEL, vary=0)
    return P


# ------------------------------------------------------------------ soccer: green baize in a wooden tray
def make_soccer():
    P = Part('soccer', (A['soccer'][0], 0, A['soccer'][1]), A['soccer'][2])
    lib.seed(303)
    P.rbox(C.walnut, 4.9, 0.16, 3.4, 0, 0, 0, R=0.3, b=0.03, seg=4, bot=False, front=False)
    for sg in (-1, 1):
        P.box(C.walnut, 4.5, 0.1, 0.2, 0, 0.14, sg * 1.6, b=0.03, bot=False)
        P.box(C.walnut, 0.2, 0.1, 3.4, sg * 2.35, 0.14, 0, b=0.03, bot=False, grain='z')
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.rbox(C.brass, 0.3, 0.012, 0.3, sx * 2.32, 0.24, sz * 1.57, R=0.06, b=0.004, cls=BRASS, bot=False)
            screw(P, sx * 2.35, 0.25, sz * 1.6, 0.03)
    # baize, mown in stripes, with painted lines
    for i in range(10):
        P.box(C.baize if i % 2 else C.baize2, 0.45, 0.04, 3.0, -2.025 + i * 0.45, 0.14, 0, b=0.0, cls=FELT, vary=0.02, bot=False, skip=((0, 1), (0, -1)) if 0 < i < 9 else ())
    def L(w, d, x, z):
        P.box(C.ivory, w, 0.004, d, x, 0.18, z, b=0.001, cls=PAPER, vary=0, bot=False)
    L(4.04, 0.04, 0, -1.25); L(4.04, 0.04, 0, 1.25); L(0.04, 2.5, -2, 0); L(0.04, 2.5, 2, 0); L(0.04, 2.5, 0, 0)
    for sg in (-1, 1):
        L(0.04, 1.2, sg * 1.5, 0); L(0.5, 0.04, sg * 1.75, -0.6); L(0.5, 0.04, sg * 1.75, 0.6)
    P.disc(C.ivory, 0.38, 0, 0.185, 0, seg=36, r0=0.34, cls=PAPER, vary=0)
    P.disc(C.ivory, 0.045, 0, 0.185, 0, seg=10, cls=PAPER, vary=0)
    # goals: brass tube frames with a net of threads
    for sg in (-1, 1):
        x0, x1 = sg * 2.0, sg * 2.2
        for zz in (-0.34, 0.34):
            P.tube(C.brass, [(x0, 0.18, zz), (x0, 0.42, zz), (x1, 0.3, zz), (x1, 0.18, zz)], 0.016, seg=6)
        P.tube(C.brass, [(x0, 0.42, -0.34), (x0, 0.42, 0.34)], 0.016, seg=6)
        P.tube(C.brass, [(x1, 0.3, -0.34), (x1, 0.3, 0.34)], 0.012, seg=5)
        for k in range(1, 6):
            zz = -0.34 + k * 0.68 / 6
            P.tube(C.thread, [(x0, 0.42, zz), (x1, 0.3, zz), (x1, 0.185, zz)], 0.005, seg=3, cls=PAPER)
        P.tube(C.thread, [((x0 + x1) / 2, 0.36, -0.34), ((x0 + x1) / 2, 0.36, 0.34)], 0.005, seg=3, cls=PAPER)
    # brass camera on a mast
    P.lathe(C.brassD, [(0.09, 0), (0.09, 0.02), (0.05, 0.05)], 2.3, 0.24, -1.56, seg=10, cls=BRASS)
    P.lathe(C.brass, [(0.04, 0.03), (0.03, 0.1), (0.028, 1.7), (0.045, 1.73), (0.03, 1.76)], 2.3, 0.24, -1.56, seg=8, cls=BRASS)
    S = Part('_')
    S.rbox(C.walnut, 0.3, 0.2, 0.24, 0, 0, 0, R=0.04, b=0.02)
    S.lathe(C.brass, [(0.075, 0), (0.08, 0.02), (0.07, 0.08), (0.085, 0.1), (0.085, 0.12), (0.06, 0.12)], 0, 0.1, 0.12, rx=PI / 2, seg=12, cls=BRASS)
    S.sph(C.glass, 0.06, 0, 0.1, 0.225, seg=10, rings=5, cls=GLASS)
    S.lathe(C.brass, [(0.03, 0), (0.03, 0.04), (0.012, 0.05)], -0.08, 0.2, -0.04, seg=8, cls=BRASS)
    P._merge(S, lib.xf(2.24, 1.92, -1.48, 0.5, -0.7, 0))
    # score cards on the far rail
    P.box(C.walnutD, 0.5, 0.05, 0.12, 0, 0.24, -1.6, b=0.012)
    for sx, col in ((-1, C.blueE), (1, C.enamel)):
        P.box(C.ivory, 0.18, 0.24, 0.02, sx * 0.12, 0.28, -1.6, b=0.006, cls=PAPER, rx=-0.15)
        P.box(col, 0.1, 0.12, 0.006, sx * 0.12, 0.34, -1.585, b=0.002, rx=-0.15)
    person(P, -1.45, 0.24, -1.6, C.blueE); person(P, -0.95, 0.24, -1.6, C.enamel)
    posts(P, 0, -2.5, 0, 1.4, 1.2)
    return P


def make_robot(name, col):
    """Small-size-league robot: round body with a flat kicker face (+x), brass lid, marker dots."""
    P = Part(name)
    n = 20
    out = [(cos(a) * 0.16, sin(a) * 0.16) for a in [(-PI + 0.45) + i / n * (2 * PI - 0.9) for i in range(n + 1)]]
    out = [(-x, y) for x, y in out][::-1]
    S = Part('_')
    S.prism(C.iron, out, 0.035, 0, 0, 0, b=0.006, cls=IRON, vary=0)
    S.prism(col, [(x * 0.97, y * 0.97) for x, y in out], 0.095, 0, 0, 0.035, b=0.012, cls=ENAMEL, vary=0)
    S.prism(C.brass, [(x * 1.0, y * 1.0) for x, y in out], 0.03, 0, 0, 0.13, b=0.01, cls=BRASS, vary=0)
    P._merge(S, lib.xf(0, 0, 0, -PI / 2, 0, 0))
    P.lathe(col, [(0.055, 0), (0.055, 0.008), (0, 0.008)], 0, 0.16, 0, seg=10, cls=ENAMEL, vary=0)
    for i, c2 in enumerate((C.ivory, C.lamp, C.ivory, C.g0)):
        a = PI / 4 + i * PI / 2
        P.lathe(c2, [(0.032, 0), (0.032, 0.007), (0, 0.007)], cos(a) * 0.098, 0.16, sin(a) * 0.098, seg=8, cls=ENAMEL, vary=0)
    for a in (0.9, 2.3, 4.0, 5.4):
        P.lathe(C.iron, [(0.045, 0), (0.045, 0.03), (0, 0.03)], sin(a) * 0.145, 0.045, cos(a) * 0.145, rx=PI / 2, ry=a, seg=8, cls=IRON, vary=0)
    P.box(C.iron, 0.02, 0.05, 0.14, 0.142, 0.03, 0, b=0.004, cls=IRON, vary=0)
    return P


def make_ball():
    P = Part('ball')
    P.sph(C.cloth, 0.075, 0, 0, 0, seg=14, rings=8, cls=ENAMEL, vary=0)
    return P


# ------------------------------------------------------------------ weather: the instrument tower
def make_weather():
    P = Part('weather', (A['weather'][0], 0, A['weather'][1]), A['weather'][2])
    lib.seed(404)
    P.lathe(C.ivory, [(2.55, 0), (2.55, 0.06), (2.52, 0.08), (0, 0.08)], 0.35, 0, 0.45, seg=48, cls=PLASTER)
    P.lathe(C.brass, [(2.33, 0.08), (2.33, 0.088), (2.25, 0.088), (2.25, 0.08)], 0.35, 0, 0.45, seg=48, cls=BRASS)
    tx, tz = 2.2, 0.25
    # tower: walnut foot, riveted brass column, gallery with a railing, lantern, copper cap
    P.lathe(C.walnut, [(0.78, 0), (0.78, 0.06), (0.72, 0.1), (0.66, 0.38), (0.62, 0.45)], tx, 0.08, tz, seg=24)
    P.lathe(C.brassD, [(0.52, 0), (0.52, 0.04), (0.44, 0.07)], tx, 0.53, tz, seg=20, cls=BRASS)
    P.lathe(C.brass, [(0.42, 0.06), (0.3, 2.2)], tx, 0.53, tz, seg=20, cls=BRASS)
    for yy in (1.2, 1.9, 0.75):
        r = 0.42 - (yy - 0.59) / 2.14 * 0.12
        P.lathe(C.brassD, [(r + 0.005, 0), (r + 0.02, 0.015), (r + 0.02, 0.075), (r + 0.002, 0.09)], tx, yy, tz, seg=20, cls=BRASS)
        for k in range(10):
            a = k / 10 * 2 * PI
            rivet(P, tx + sin(a) * (r + 0.02), yy + 0.045, tz + cos(a) * (r + 0.02), 0.018, rx=PI / 2, ry=a)
    P.lathe(C.walnut, [(0.3, 0), (0.5, 0.02), (0.82, 0.16), (0.86, 0.2), (0.86, 0.22)], tx, 2.71, tz, seg=20)
    P.lathe(C.ivory, [(0.74, 0), (0.74, 0.26)], tx, 2.93, tz, seg=16, cls=PLASTER, smooth=10)
    for k in range(8):
        a = (k + 0.5) / 8 * 2 * PI
        window(P, 0.36, 0.2, tx + sin(a) * 0.722, 3.06, tz + cos(a) * 0.722, ry=a, bars=(1, 0), depth=0.03, col=C.walnutD)
    for k in range(16):
        a = k / 16 * 2 * PI
        P.tube(C.brass, [(tx + sin(a) * 0.83, 2.93, tz + cos(a) * 0.83), (tx + sin(a) * 0.83, 3.09, tz + cos(a) * 0.83)], 0.01, seg=4)
    P.tube(C.brass, [(tx + sin(k / 24 * 2 * PI) * 0.83, 3.09, tz + cos(k / 24 * 2 * PI) * 0.83) for k in range(24)], 0.014, seg=5, closed=True)
    P.lathe(C.brass, [(0.8, 0), (0.84, 0.02), (0.84, 0.06), (0.7, 0.08)], tx, 3.19, tz, seg=20, cls=BRASS)
    P.sph(C.copper, 1, tx, 3.26, tz, seg=20, rings=7, a0=0, a1=PI / 2, s=(0.68, 0.52, 0.68))
    for k in range(8):
        a = k / 8 * 2 * PI
        P.tube(C.copper, [(tx + sin(a) * 0.685 * cos(t), 3.26 + 0.525 * sin(t), tz + cos(a) * 0.685 * cos(t)) for t in [j / 6 * PI / 2 for j in range(7)]], 0.014, seg=4, cls=COPPER)
    P.lathe(C.brass, [(0.1, 0), (0.06, 0.03), (0.03, 0.06), (0.028, 0.42), (0.05, 0.44), (0.03, 0.47)], tx, 3.76, tz, seg=8, cls=BRASS)
    P.box(C.walnutD, 0.38, 0.58, 0.05, tx, 0.56, tz + 0.4, b=0.01, grain='y')
    P.rbox(C.green, 0.3, 0.5, 0.05, tx, 0.56, tz + 0.415, R=0.02, b=0.012, cls=PAINT)
    P.sph(C.brass, 0.025, tx + 0.09, 0.8, tz + 0.455, seg=6, rings=4)
    # seismograph: paper drum, pen, weight
    P.rbox(C.walnut, 1.5, 0.4, 0.8, 0.45, 0.08, 1.35, R=0.06, b=0.03, bot=False)
    P.box(C.brass, 0.6, 0.1, 0.012, 0.3, 0.22, 1.752, b=0.004)
    P.lathe(C.paper, [(0.27, 0), (0.27, 0.9)], 0.8, 0.76, 1.35, rz=PI / 2, seg=20, cls=PAPER, smooth=10)
    for xx in (0.13, 0.38, 0.6):
        P.lathe(C.enamel if xx == 0.38 else C.ink, [(0.273, 0), (0.273, 0.014)], 0.8 - xx, 0.76, 1.35, rz=PI / 2, seg=20, cls=INK, smooth=10)
    for xx in (-0.16, 0.85):
        P.rbox(C.brass, 0.08, 0.44, 0.34, xx, 0.48, 1.35, R=0.03, b=0.02, cls=BRASS)
        P.lathe(C.brassD, [(0.06, 0), (0.06, 0.02), (0.03, 0.03)], xx + (0.04 if xx > 0 else -0.04), 0.76, 1.35, rz=-PI / 2 if xx > 0 else PI / 2, seg=10, cls=BRASS)
    P.rbox(C.brassD, 0.26, 0.34, 0.3, 1.04, 0.48, 1.35, R=0.05, b=0.03, cls=BRASS)
    P.tube(C.iron, [(0.47, 1.06, 1.5), (0.97, 1.06, 1.5)], 0.016, seg=5, cls=IRON)
    P.tube(C.iron, [(0.5, 1.06, 1.5), (0.5, 1.0, 1.42)], 0.01, seg=4, cls=IRON)
    P.tube(C.brass, [(0.97, 0.82, 1.5), (0.97, 1.08, 1.5)], 0.02, seg=6)
    # pendulum frame
    px, pz = -1.15, 0.55
    for zz in (pz - 0.42, pz + 0.42):
        P.lathe(C.walnut, [(0.1, 0), (0.1, 0.03), (0.065, 0.07), (0.055, 0.5), (0.07, 0.54), (0.055, 0.58), (0.05, 1.5), (0.065, 1.53)], px, 0.08, zz, seg=10)
        P.sph(C.brass, 0.055, px, 1.76, zz, seg=10, rings=6)
    P.box(C.walnut, 0.14, 0.12, 1.1, px, 1.6, pz, b=0.03, grain='z')
    P.lathe(C.brass, [(0.03, 0), (0.03, 0.05)], px, 1.56, pz, seg=8, cls=BRASS)
    # cloud on a wire, rain on threads, over a felt garden
    gx, gz = 4.0, 3.3
    P.lathe(C.walnut, [(0.8, 0), (0.8, 0.04), (0.76, 0.06)], gx, 0, gz, seg=24)
    P.lathe(C.sageD, [(0.74, 0.04), (0.74, 0.07), (0.7, 0.085), (0, 0.085)], gx, 0, gz, seg=24, cls=FELT)
    tree(P, gx - 0.3, gz - 0.12, 0.6, 0, 0.08, felt=False)
    for x, z, h in ((0.3, 0.2, C.cloth), (0.1, 0.42, C.lamp), (0.42, -0.2, C.ivory), (-0.1, 0.36, C.enamel), (0.25, -0.42, C.lamp)):
        flower(P, gx + x, 0.085, gz + z, h)
    P.lathe(C.brass, [(0.05, 0), (0.03, 0.03), (0.022, 0.1), (0.02, 2.36)], gx + 0.25, 0.085, gz - 0.3, seg=6, cls=BRASS)
    P.tube(C.brass, [(gx + 0.25, 2.44, gz - 0.3), (gx + 0.2, 2.56, gz - 0.2), (gx + 0.1, 2.6, gz - 0.05)], 0.016, seg=5)
    for x, z in ((-0.36, 0.1), (-0.2, -0.12), (-0.04, 0.16), (0.12, -0.06), (0.3, 0.12), (0.42, -0.1)):
        P.tube(C.thread, [(gx + x, 0.3, gz + z), (gx + x, 2.3, gz + z)], 0.006, seg=3, cls=PAPER)
        P.sph(C.brassD, 0.018, gx + x, 0.3, gz + z, seg=6, rings=4, cls=BRASS)
    # paper cloud
    for r, x, y, z, s in ((0.42, 0, 0, 0, (0.5, 0.36, 0.42)), (0.34, -0.42, -0.06, 0.04, (0.36, 0.27, 0.32)), (0.3, 0.44, -0.08, -0.03, (0.34, 0.25, 0.3)),
                          (0.3, 0.1, -0.16, 0.12, (0.62, 0.16, 0.34)), (0.3, -0.12, 0.14, -0.06, (0.3, 0.26, 0.28))):
        P.sph(C.paper, 1, gx + x, 2.5 + y, gz + z, seg=14, rings=8, s=s, cls=PAPER, vary=0.02)
    posts(P, -0.4, -2.12, 0, 2.0, 1.2)
    person(P, 0.1, 0.08, 2.15, C.plum); lamp(P, 1.6, 2.35, 0.08)
    return P


def flower(P, x, y, z, col):
    P.tube(C.g1, [(x, y, z), (x, y + 0.07, z)], 0.008, seg=4, cls=PAINT)
    P.sph(col, 0.045, x, y + 0.085, z, seg=7, rings=4, cls=FELT, s=(0.05, 0.035, 0.05))
    P.sph(C.lamp if col != C.lamp else C.rust, 0.018, x, y + 0.11, z, seg=5, rings=3, cls=FELT)


def make_dish():
    P = Part('dish')
    for k in range(3):
        a = k / 3 * 2 * PI
        c, s = cos(a), sin(a)
        P.tube(C.iron, [(0, 0, 0), (c * 0.5, 0, -s * 0.5)], 0.014, seg=5, cls=IRON)
        P.sph(C.brass, 0.13, c * 0.56, 0, -s * 0.56, seg=14, rings=6, a0=-PI / 2, a1=0.0, rx=PI / 2, ry=a + PI, cls=BRASS)
    P.lathe(C.brassD, [(0.05, -0.06), (0.065, -0.04), (0.065, 0.03), (0.04, 0.05), (0.035, 0.1), (0, 0.12)], seg=10, cls=BRASS)
    return P


def make_pendulum():
    P = Part('pendulum')
    P.tube(C.iron, [(0, -0.9, 0), (0, 0, 0)], 0.014, seg=5, cls=IRON)
    P.lathe(C.brass, [(0, -0.07), (0.1, -0.055), (0.17, 0), (0.1, 0.055), (0, 0.07)], 0, -1.02, 0, rx=PI / 2, seg=18, cls=BRASS)
    P.lathe(C.brassD, [(0.02, 0), (0.008, 0.12)], 0, -1.3, 0, seg=6, cls=BRASS)
    P.lathe(C.brassD, [(0.03, 0), (0.03, 0.04)], 0, -0.02, 0, seg=8, cls=BRASS)
    return P


def make_drop():
    P = Part('drop')
    P.lathe(C.blueE, [(0, -1.0), (0.7, -0.75), (1.0, -0.2), (0.75, 0.35), (0.25, 0.85), (0, 1.1)], seg=8, s=(0.036, 0.062, 0.036), smooth=80, cls=ENAMEL, vary=0)
    return P


# ------------------------------------------------------------------ mania: station, viaduct, steam train
RA, RR, ST, RAIL_Y = 7.0, 3.0, 2.4, 0.8
RL = 2 * RA + 2 * PI * RR


def rail_at(s):
    s = (s + ST) % RL
    if s < RA / 2:
        return (-s, -RR, -1, 0)
    s -= RA / 2
    if s < PI * RR:
        f = s / RR
        return (-RA / 2 - RR * sin(f), -RR * cos(f), -cos(f), sin(f))
    s -= PI * RR
    if s < RA:
        return (-RA / 2 + s, RR, 1, 0)
    s -= RA
    if s < PI * RR:
        f = s / RR
        return (RA / 2 + RR * sin(f), RR * cos(f), cos(f), -sin(f))
    s -= PI * RR
    return (RA / 2 - s, -RR, -1, 0)


def spline(pts, n):
    """Catmull-Rom through [(x, z)...], n samples per span."""
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n
            q = []
            for k in range(2):
                p0, p1, p2, p3 = P[i - 1][k], P[i][k], P[i + 1][k], P[i + 2][k]
                q.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
            out.append(tuple(q))
    out.append(tuple(pts[-1]))
    return out


def make_mania():
    P = Part('mania', (A['mania'][0], 0, A['mania'][1]), A['mania'][2])
    lib.seed(505)
    NP = 96
    pts = [rail_at(i / NP * RL)[:2] for i in range(NP)]
    # viaduct: walnut beam, sleepers, brass rails, turned piers
    P.ribbon(C.walnut, pts, 0.2, RAIL_Y - 0.15, RAIL_Y - 0.02, closed=True, b=0.02)
    for i in range(110):
        x, z, tx, tz = rail_at((i + 0.5) / 110 * RL)
        P.box(C.oak, 0.11, 0.03, 0.36, x, RAIL_Y - 0.022, z, ry=math.atan2(-tz, tx), b=0.008, grain='z', vary=0.1, bot=False, lm=0.8)
    for off in (-0.11, 0.11):
        rp = []
        for i in range(NP):
            x, z, tx, tz = rail_at(i / NP * RL)
            rp.append((x + tz * off, z - tx * off))
        P.ribbon(C.brass, rp, 0.016, RAIL_Y + 0.006, RAIL_Y + 0.04, closed=True, b=0.006, cls=BRASS)
    for i in range(14):
        x, z, tx, tz = rail_at((i + 0.5) / 14 * RL)
        ry = math.atan2(-tz, tx)
        P.box(C.walnut, 0.28, 0.07, 0.5, x, 0, z, ry=ry, b=0.02, bot=False, grain='z')
        S = Part('_')
        for sz in (-1, 1):
            S.lathe(C.oak, [(0.055, 0), (0.045, 0.04), (0.04, 0.3), (0.05, 0.33), (0.04, 0.36), (0.04, 0.52), (0.055, 0.56), (0.055, 0.585)], 0, 0.07, sz * 0.13, seg=8)
        S.box(C.oak, 0.1, 0.045, 0.34, 0, 0.3, 0, b=0.01, grain='z')
        P._merge(S, lib.xf(x, 0, z, 0, ry, 0))
    # wooden platform inside the loop, with planks, a brass edge line, stairs and a railing
    P.rbox(C.walnut, 3.68, 0.3, 0.98, -2.4, 0, -2.3, R=0.06, b=0.025, bot=False, front=False)
    P.box(C.maple, 3.6, 0.92, 0.9, -2.4, 0, -2.3, b=0.02, bot=False, top=False)
    for k in range(12):
        P.box(C.maple, 0.29, 0.04, 0.92, -4.05 + k * 0.3, 0.91, -2.3, b=0.008, grain='z', vary=0.08, bot=False)
    P.box(C.brass, 3.5, 0.006, 0.05, -2.4, 0.95, -2.66, b=0.002, bot=False)
    for k in range(3):
        P.box(C.maple, 0.72, 0.235, 0.26, -1.5, 0.475 - k * 0.235, -1.74 + k * 0.24, b=0.015, bot=False)
        P.box(C.walnut, 0.76, 0.03, 0.27, -1.5, 0.705 - k * 0.235, -1.735 + k * 0.24, b=0.01)
    for x0, x1 in ((-4.15, -1.92), (-1.08, -0.66)):
        P.tube(C.brass, [(x0, 1.27, -1.9), (x1, 1.27, -1.9)], 0.016, seg=6)
        P.tube(C.brass, [(x0, 1.12, -1.9), (x1, 1.12, -1.9)], 0.009, seg=4)
        n = max(1, int(round((x1 - x0) / 0.37)))
        for k in range(n + 1):
            xx = x0 + (x1 - x0) * k / n
            P.lathe(C.brass, [(0.026, 0), (0.014, 0.03), (0.012, 0.3), (0.022, 0.32)], xx, 0.95, -1.9, seg=6, cls=BRASS)
    # bench
    P.box(C.walnut, 0.6, 0.03, 0.2, -3.55, 1.1, -2.05, b=0.01)
    P.box(C.walnut, 0.6, 0.14, 0.025, -3.55, 1.17, -1.96, b=0.008, rx=-0.15)
    for sx in (-1, 1):
        P.box(C.iron, 0.03, 0.15, 0.18, -3.55 + sx * 0.25, 0.95, -2.05, b=0.006, cls=IRON)
    # brass posts carry the canopy and the case
    for xx in (-3.7, -1.3):
        P.rbox(C.walnut, 0.36, 0.09, 0.36, xx, 0, -3.72, R=0.1, b=0.025, bot=False)
        P.lathe(C.brass, [(0.13, 0.09), (0.13, 0.12), (0.09, 0.16), (0.075, 0.2), (0.07, 1.1), (0.09, 1.13), (0.07, 1.16), (0.07, 2.12), (0.1, 2.17), (0.07, 2.2), (0.065, 2.95)], xx, 0, -3.72, seg=12, cls=BRASS)
        P.tube(C.brass, [(xx, 1.9, -3.7), (xx, 2.12, -3.3), (xx, 2.18, -2.6)], 0.018, seg=5)
    # canopy: ivory beam, copper vault going green, seams, a scalloped valance
    P.rbox(C.ivory, 3.96, 0.08, 1.26, -2.4, 2.2, -3.1, R=0.08, b=0.02, cls=PAINT)
    n = 12
    arc = [(cos(PI * i / n) * 0.62, sin(PI * i / n) * 0.32) for i in range(n + 1)]
    P.prism(C.copper, arc, 3.9, -4.35, 2.28, -3.1, ry=PI / 2, b=0.015, smooth=50, cls=COPPER)
    for k in range(9):
        P.prism(C.copper, [(p[0] * 1.03, p[1] * 1.06) for p in arc], 0.03, -4.33 + k * 0.4825 - 0.015, 2.28, -3.1, ry=PI / 2, b=0.006, smooth=50, cls=COPPER, vary=0.1)
    P.tube(C.brass, [(-4.38, 2.63, -3.1), (-0.42, 2.63, -3.1)], 0.022, seg=6)
    for xx in (-4.38, -0.42):
        P.sph(C.brass, 0.045, xx, 2.63, -3.1, seg=8, rings=5)
    for k in range(18):
        xx = -4.27 + k * 0.22
        P.prism(C.ivory, [(-0.1, 0), (0.1, 0), (0.1, -0.1), (0, -0.17), (-0.1, -0.1)], 0.02, xx, 2.2, -2.5, b=0.004, cls=PAINT, vary=0.06)
    P.box(C.brass, 3.9, 0.035, 0.03, -2.4, 2.2, -2.47, b=0.008)
    # departure board: split flaps on an iron plate, hung from the beam
    for xx in (-3.75, -2.75):
        P.tube(C.brass, [(xx, 2.2, -2.56), (xx, 2.12, -2.56)], 0.012, seg=5)
    P.rbox(C.walnutD, 1.34, 0.5, 0.08, -3.25, 1.66, -2.56, R=0.03, b=0.015)
    P.box(C.brass, 1.26, 0.008, 0.008, -3.25, 2.115, -2.515, b=0.002)
    for r in range(3):
        yy = 1.99 - r * 0.125
        P.box(C.lamp, 0.2, 0.085, 0.012, -3.72, yy, -2.513, b=0.003, cls=LAMP, vary=0)
        for k in range(5 - r):
            P.box(C.ivory, 0.085, 0.085, 0.012, -3.52 + k * 0.095, yy, -2.513, b=0.003, cls=PAPER, vary=0.04)
            P.box(C.ink, 0.085, 0.004, 0.004, -3.52 + k * 0.095, yy + 0.04, -2.505, b=0.001)
        P.box(C.enamel if r == 1 else C.sage, 0.16, 0.085, 0.012, -2.78, yy, -2.513, b=0.003, cls=ENAMEL, vary=0)
    # station clock on a brass post
    cx, cy, cz = -0.92, 2.3, -2.05
    P.lathe(C.brassD, [(0.1, 0), (0.1, 0.02), (0.06, 0.05)], cx, 0.95, cz - 0.08, seg=10, cls=BRASS)
    P.lathe(C.brass, [(0.05, 0.03), (0.04, 0.1), (0.035, 0.5), (0.05, 0.53), (0.035, 0.56), (0.035, 0.9)], cx, 0.95, cz - 0.08, seg=8, cls=BRASS)
    P.lathe(C.brass, [(0.0, 0), (0.44, 0.0), (0.5, 0.03), (0.5, 0.13), (0.47, 0.17), (0.44, 0.19), (0.41, 0.17)], cx, cy, cz - 0.17, rx=PI / 2, seg=32, cls=BRASS)
    P.lathe(C.paper, [(0.415, 0), (0.0, 0)], cx, cy, cz - 0.004, rx=PI / 2, seg=32, cls=PAPER, polar=True)
    for i in range(12):
        a = i / 12 * 2 * PI
        P.box(C.ink, 0.045 if i % 3 == 0 else 0.022, 0.1 if i % 3 == 0 else 0.055, 0.006, cx + sin(a) * 0.33, cy + cos(a) * 0.33 - (0.05 if i % 3 == 0 else 0.0275) * cos(0), cz, rz=-a, b=0.001)
    P.prism(C.ink, [(-0.02, -0.04), (0.02, -0.04), (0.012, 0.2), (0, 0.23), (-0.012, 0.2)], 0.008, cx, cy, cz + 0.004, rz=-1.0, b=0.002, cls=INK)
    P.lathe(C.brass, [(0.03, 0), (0.05, 0.03), (0.02, 0.07), (0, 0.08)], cx, cy + 0.5, cz - 0.08, seg=8, cls=BRASS)
    person(P, -3.35, 0.95, -2.2, C.blueE); person(P, -2.75, 0.95, -2.38, C.rust); person(P, -2.0, 0.95, -2.2, C.green)
    lamp(P, -0.4, -1.2); lamp(P, -4.6, -1.3)
    # inlaid footpath to the stairs
    wp = [(-4.9, 4.4), (-4.5, 3.4), (-3.6, 1.4), (-2.4, -0.1), (-1.6, -0.9), (-1.5, -1.5)]
    P.ribbon(C.oak, spline(wp, 5), 0.24, 0, 0.022, b=0.006, sides=True)
    return P


def make_hand():
    P = Part('hand')
    P.prism(C.enamel, [(-0.018, -0.06), (0.018, -0.06), (0.012, 0.28), (0, 0.32), (-0.012, 0.28)], 0.01, 0, 0, 0, b=0.003, cls=ENAMEL, vary=0)
    P.lathe(C.brassD, [(0.04, 0), (0.04, 0.012), (0.025, 0.022), (0, 0.022)], 0, 0, 0.008, rx=PI / 2, seg=10, cls=BRASS)
    return P


def make_wheel():
    """Spoked wheel, axis z, outer face at +z. Radius 0.125."""
    P = Part('wheel')
    P.prism(C.enamel, circle(0.112, 24), 0.035, 0, 0, -0.02, b=0.006, holes=spoke_holes(6, 0.035, 0.088, 0.012, seg=3), cls=ENAMEL, vary=0, hb=0.003)
    P.lathe(C.iron, [(0.105, 0), (0.132, 0.0), (0.132, 0.012), (0.125, 0.016), (0.125, 0.045), (0.105, 0.045)], 0, 0, -0.024, rx=PI / 2, seg=24, cls=IRON, vary=0)
    P.lathe(C.brass, [(0.034, 0), (0.034, 0.012), (0.02, 0.02), (0, 0.02)], 0, 0, 0.012, rx=PI / 2, seg=10, cls=BRASS, vary=0)
    P.lathe(C.brassD, [(0.016, 0), (0.016, 0.03), (0, 0.03)], 0.07, 0, 0.012, rx=PI / 2, seg=8, cls=BRASS, vary=0)
    return P


def make_rod():
    """Coupling rod joining the three crank pins (x = -0.36, 0, 0.36)."""
    P = Part('rod')
    P.box(C.brassL, 0.76, 0.03, 0.012, 0, -0.015, 0, b=0.004, cls=BRASS, vary=0)
    for xx in (-0.36, 0, 0.36):
        P.lathe(C.brassL, [(0.028, 0), (0.028, 0.016), (0.012, 0.022), (0, 0.022)], xx, 0, -0.008, rx=PI / 2, seg=10, cls=BRASS, vary=0)
    return P


def make_loco():
    """Tank engine, x forward, standing on the rail top."""
    P = Part('loco')
    lib.seed(606)
    P.box(C.iron, 1.24, 0.07, 0.36, 0, 0.13, 0, b=0.012, cls=IRON)
    for sz in (-1, 1):
        P.box(C.walnut, 1.0, 0.02, 0.07, 0.05, 0.2, sz * 0.215, b=0.006)
    # buffer beams and buffers
    for sx in (-1, 1):
        P.box(C.enamel, 0.04, 0.1, 0.44, sx * 0.63, 0.1, 0, b=0.01)
        for sz in (-1, 1):
            P.lathe(C.brass, [(0.02, 0), (0.02, 0.04), (0.04, 0.045), (0.04, 0.06), (0, 0.065)], sx * 0.65, 0.15, sz * 0.14, rz=-sx * PI / 2, seg=10, cls=BRASS)
    # boiler with bands, smokebox and door
    P.lathe(C.brass, [(0.2, 0), (0.2, 0.7)], -0.16, 0.42, 0, rz=-PI / 2, seg=20, cls=BRASS, smooth=10)
    for xx in (-0.02, 0.2, 0.42):
        P.lathe(C.brassD, [(0.203, 0), (0.208, 0.008), (0.208, 0.03), (0.203, 0.038)], xx, 0.42, 0, rz=-PI / 2, seg=20, cls=BRASS)
    P.lathe(C.iron, [(0.215, 0), (0.215, 0.1), (0.2, 0.115), (0.16, 0.135), (0, 0.145)], 0.5, 0.42, 0, rz=-PI / 2, seg=20, cls=IRON)
    P.lathe(C.brass, [(0.03, 0), (0.03, 0.012), (0, 0.016)], 0.642, 0.42, 0, rz=-PI / 2, seg=8, cls=BRASS)
    P.box(C.brass, 0.01, 0.012, 0.3, 0.632, 0.414, 0, b=0.003)
    # funnel, dome, safety valve, whistle, headlamp
    P.lathe(C.iron, [(0.085, 0), (0.06, 0.04), (0.055, 0.2), (0.075, 0.24), (0.085, 0.26)], 0.44, 0.6, 0, seg=12, cls=IRON)
    P.lathe(C.brass, [(0.08, 0.25), (0.095, 0.265), (0.09, 0.285), (0.07, 0.285)], 0.44, 0.6, 0, seg=12, cls=BRASS)
    P.lathe(C.brassL, [(0.1, 0), (0.095, 0.03), (0.09, 0.07), (0.06, 0.12), (0.02, 0.135), (0.02, 0.15), (0, 0.155)], 0.14, 0.6, 0, seg=14, cls=BRASS)
    P.lathe(C.brass, [(0.03, 0), (0.025, 0.06), (0.035, 0.07), (0.02, 0.09)], -0.06, 0.61, 0, seg=8, cls=BRASS)
    P.lathe(C.brassD, [(0.05, 0), (0.05, 0.05), (0.03, 0.06)], 0.6, 0.63, 0, seg=10, cls=BRASS)
    P.sph(C.lamp, 0.035, 0.632, 0.655, 0, seg=8, rings=5, cls=LAMP)
    # cylinders and slide bars
    for sz in (-1, 1):
        P.lathe(C.iron, [(0.0, 0), (0.06, 0.0), (0.065, 0.01), (0.065, 0.17), (0.06, 0.18), (0, 0.18)], 0.36, 0.17, sz * 0.25, rz=-PI / 2, seg=12, cls=IRON)
        P.lathe(C.brass, [(0.067, 0), (0.067, 0.02)], 0.44, 0.17, sz * 0.25, rz=-PI / 2, seg=12, cls=BRASS, smooth=10)
    # cab with real openings, curved roof, bunker
    S = Part('_')
    for sz in (-1, 1):
        S.prism(C.green, [(-0.21, 0), (0.21, 0), (0.21, 0.5), (-0.21, 0.5)], 0.025, 0, 0, sz * 0.2175 - 0.0125, b=0.006, holes=[[(x + 0.02, y + 0.33) for x, y in rr_outline(0.2, 0.17, 0.03)]], cls=PAINT, vary=0)
        S.box(C.brass, 0.012, 0.2, 0.012, -0.12, 0.08, sz * 0.236, b=0.003)
    S.prism(C.green, [(-0.2, 0), (0.2, 0), (0.2, 0.5), (-0.2, 0.5)], 0.025, 0.1975, 0, 0, ry=PI / 2, b=0.006, holes=[circle(0.055, 12, -0.11, 0.38), circle(0.055, 12, 0.11, 0.38)], cls=PAINT, vary=0)
    S.box(C.green, 0.025, 0.26, 0.4, -0.2, 0, 0, b=0.006, cls=PAINT, vary=0)
    S.box(C.walnutD, 0.36, 0.02, 0.4, 0, 0.0, 0, b=0.004)
    n = 8
    arc = [(cos(PI * (0.12 + 0.76 * i / n)) * 0.36, sin(PI * (0.12 + 0.76 * i / n)) * 0.16 - 0.055) for i in range(n + 1)]
    S.prism(C.walnutD, arc + [(p[0] * 0.94, p[1] - 0.02) for p in arc[::-1]], 0.54, -0.27, 0.5, 0, ry=PI / 2, b=0.006, smooth=50)
    P._merge(S, lib.xf(-0.38, 0.2, 0))
    P.box(C.green, 0.16, 0.26, 0.4, -0.66, 0.2, 0, b=0.015, cls=PAINT, vary=0)
    P.box(C.iron, 0.12, 0.03, 0.34, -0.66, 0.45, 0, b=0.01, cls=IRON)
    # cowcatcher
    P.prism(C.brass, [(0, 0), (0.12, 0), (0, 0.1)], 0.36, 0.65, 0.03, -0.18, b=0.006, cls=BRASS)
    return P


def make_car():
    """Carriage, x along the track."""
    P = Part('car')
    lib.seed(707)
    P.box(C.iron, 1.04, 0.05, 0.36, 0, 0.12, 0, b=0.01, cls=IRON)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.lathe(C.brass, [(0.016, 0), (0.016, 0.03), (0.03, 0.034), (0.03, 0.045), (0, 0.05)], sx * 0.52, 0.145, sz * 0.12, rz=-sx * PI / 2, seg=8, cls=BRASS)
    for sz in (-1, 1):
        holes = [[(x - 0.3 + k * 0.2, y + 0.26) for x, y in rr_outline(0.13, 0.14, 0.025)] for k in range(4)]
        P.prism(C.green, [(-0.44, 0), (0.44, 0), (0.44, 0.4), (-0.44, 0.4)], 0.025, 0, 0.17, sz * 0.2175 - 0.0125, b=0.006, holes=holes, cls=PAINT, vary=0)
        P.box(C.brass, 0.86, 0.016, 0.008, 0, 0.3, sz * 0.232, b=0.003)
        P.box(C.ivory, 0.84, 0.17, 0.006, 0, 0.345, sz * 0.2, b=0.001, cls=GLASS, vary=0)
    for sx in (-1, 1):
        P.prism(C.green, [(-0.2, 0), (0.2, 0), (0.2, 0.4), (-0.2, 0.4)], 0.025, sx * 0.4275 - 0.0125, 0.17, 0, ry=PI / 2, b=0.006, holes=[[(x, y + 0.2) for x, y in rr_outline(0.14, 0.3, 0.03)]], cls=PAINT, vary=0)
        P.box(C.walnutD, 0.008, 0.3, 0.14, sx * 0.425, 0.22, 0, b=0.002)
        P.tube(C.brass, [(sx * 0.5, 0.17, -0.17), (sx * 0.5, 0.36, -0.17), (sx * 0.5, 0.36, 0.17), (sx * 0.5, 0.17, 0.17)], 0.008, seg=4)
    P.box(C.walnutD, 0.84, 0.02, 0.4, 0, 0.17, 0, b=0.004)
    n = 8
    arc = [(cos(PI * (0.12 + 0.76 * i / n)) * 0.34, sin(PI * (0.12 + 0.76 * i / n)) * 0.13 - 0.045) for i in range(n + 1)]
    P.prism(C.walnutD, arc + [(p[0] * 0.94, p[1] - 0.02) for p in arc[::-1]], 1.02, -0.51, 0.57, 0, ry=PI / 2, b=0.006, smooth=50)
    P.box(C.walnutD, 0.7, 0.04, 0.16, 0, 0.66, 0, b=0.012)
    return P


def make_puff():
    P = Part('puff')
    P.sph(C.paper, 1, 0, 0, 0, seg=10, rings=6, cls=PAPER, vary=0)
    return P


def make_walker():
    P = Part('walker')
    person(P, 0, 0, 0, C.cloth)
    return P


# ------------------------------------------------------------------ the rest of the town
def make_deco():
    P = Part('deco')
    lib.seed(2112)
    rnd = lib._rnd
    yx, yz = YOMA
    # plaza under the author: a plaster clock dial in a brass bezel
    P.lathe(C.ivory, [(2.34, 0.0), (2.34, 0.06), (0, 0.06)], yx, 0, yz, seg=56, cls=PLASTER, polar=True)
    P.lathe(C.brass, [(2.52, 0), (2.52, 0.05), (2.47, 0.085), (2.36, 0.085), (2.32, 0.062)], yx, 0, yz, seg=56, cls=BRASS, polar=True)
    P.lathe(C.brassD, [(2.12, 0.06), (2.12, 0.066), (2.08, 0.066), (2.08, 0.06)], yx, 0, yz, seg=56, cls=BRASS, polar=True)
    for i in range(60):
        a = i / 60 * 2 * PI
        if i % 5:
            P.box(C.ink, 0.02, 0.005, 0.09, yx + sin(a) * 1.95, 0.06, yz + cos(a) * 1.95, ry=a, b=0.001, bot=False, vary=0)
        else:
            big = (i // 5) % 3 == 0
            P.box(C.enamel if big else C.ink, 0.11 if big else 0.06, 0.012, 0.34 if big else 0.22, yx + sin(a) * 1.82, 0.06, yz + cos(a) * 1.82, ry=a, b=0.004, bot=False, vary=0, cls=ENAMEL if big else INK)
    P.lathe(C.brass, [(0.2, 0.06), (0.2, 0.08), (0.14, 0.1), (0.1, 0.14), (0.06, 0.15), (0, 0.15)], yx, 0, yz, seg=16, cls=BRASS)
    # inlaid oak roads
    def road(p, hw=0.26):
        P.ribbon(C.oak, spline(p, 6), hw, 0, 0.022, b=0.006)
    road([(-4.3, 2.3), (-2.2, 1.75), (0.3, 1.6), (2.6, 1.7), (4.3, 2.3)], 0.3)
    road([(0.3, -0.6), (0.3, 1.6)], 0.3)
    road([(0.3, 1.6), (-1.0, 2.9), (-1.4, 4.1)], 0.24)
    road([(2.75, -3.0), (3.7, -3.3), (4.6, -3.6)], 0.24)
    road([(4.3, 2.3), (5.0, 0.6), (5.6, -1.2), (5.9, -2.2)], 0.24)
    road([(-4.3, 2.3), (-6.4, 1.9), (-8.6, 1.5)], 0.24)
    # houses, each a little different
    for i, (x, z, ry, w, d, h, roof) in enumerate((
            (-9.5, 1.3, 0.5, 0.95, 0.85, 0.72, C.copper), (-8.9, -0.1, 0.9, 0.8, 0.8, 0.9, C.green), (-3.0, 2.9, 0.25, 0.9, 0.8, 0.7, C.verd),
            (3.1, 2.75, -0.2, 0.95, 0.85, 0.78, C.copper), (4.2, 0.55, -0.5, 0.8, 0.75, 0.62, C.green), (10.5, 1.9, -0.9, 0.95, 0.85, 0.76, C.verd),
            (8.0, -0.9, -0.5, 0.8, 0.8, 0.95, C.copper), (3.2, -7.6, -0.15, 1.0, 0.9, 0.8, C.green), (-9.3, -5.6, 0.6, 0.9, 0.85, 0.74, C.verd),
            (-0.6, -8.2, 0, 0.9, 0.8, 0.7, C.copper))):
        house(P, x, z, ry, w, d, h, roof, kind=(0, 2, 1, 0, 1, 2, 0, 2, 0, 1)[i])
    # trees
    for x, z, s, k in ((-10.4, -0.9, 1.1, 0), (-10.2, -2.6, 0.9, 2), (-9.9, 2.9, 1.0, 1), (-8.0, 2.3, 0.8, 0), (-7.6, -6.6, 1.0, 2), (-8.6, -6.2, 0.8, 0),
                       (-5.0, -8.1, 1.0, 1), (-2.6, -8.4, 0.9, 2), (1.6, -8.7, 1.0, 0), (4.4, -8.3, 0.85, 2), (9.6, -6.0, 0.9, 1), (10.6, -2.6, 1.0, 0),
                       (10.9, -1.4, 0.85, 2), (9.9, 3.2, 1.0, 1), (3.9, 7.9, 0.9, 0), (4.4, 3.4, 0.8, 1), (-4.1, 8.3, 0.9, 2), (-3.9, 3.7, 0.75, 0),
                       (-5.2, 0.9, 0.9, 1), (2.2, 0.75, 0.8, 0), (-1.6, 1.0, 0.7, 2), (5.2, -1.0, 0.8, 0), (-6.9, -2.3, 0.85, 0), (-5.9, -3.4, 0.7, 2), (6.4, 0.3, 0.9, 1),
                       (8.9, 0.9, 0.8, 2), (-7.4, 0.6, 0.8, 2)):
        tree(P, x + (rnd.random() - 0.5) * 0.2, z + (rnd.random() - 0.5) * 0.2, s * (0.92 + rnd.random() * 0.16), k)
    for x, z in ((-2.2, 2.2), (2.6, 2.2), (0.75, 0.2), (5.3, 0.6), (-6.4, 2.35), (3.9, -2.9), (-8.4, -3.0), (7.2, -0.3), (1.9, -7.4)):
        lamp(P, x, z)
    # enamel pond in a brass rim, benches, felt flowers
    P.lathe(C.brass, [(1.0, 0), (1.0, 0.03), (0.96, 0.05), (0.86, 0.05), (0.84, 0.035)], -5.0, 0, 8.0, seg=32, s=(1.25, 1, 0.8), cls=BRASS, polar=True)
    P.lathe(C.pond, [(0.85, 0.034), (0, 0.034)], -5.0, 0, 8.0, seg=32, s=(1.25, 1, 0.8), cls=WATER, polar=True, vary=0)
    for x, z, ry in ((-6.6, 7.9, 0.3), (5.6, 7.4, -0.3)):
        S = Part('_')
        for zz in (-0.06, 0.0, 0.06):
            S.box(C.walnut, 0.7, 0.02, 0.05, 0, 0.13, zz, b=0.006, vary=0.08)
        S.box(C.walnut, 0.7, 0.07, 0.02, 0, 0.21, -0.1, b=0.006, rx=-0.2)
        for sx in (-1, 1):
            S.box(C.iron, 0.03, 0.13, 0.2, sx * 0.28, 0, 0, b=0.006, cls=IRON)
            S.box(C.iron, 0.025, 0.16, 0.025, sx * 0.28, 0.12, -0.1, b=0.005, cls=IRON, rx=-0.2)
        P._merge(S, lib.xf(x, 0, z, 0, ry, 0))
    for i, (x, z) in enumerate(((-3.0, 8.7), (6.4, 7.3), (-10.4, 1.0), (8.3, -1.9), (-6.2, 0.9), (2.9, 4.2), (-7.6, -4.6), (5.2, -8.0), (10.2, 3.4), (-2.2, 0.9))):
        for k in range(4):
            flower(P, x + (rnd.random() - 0.5) * 0.7, 0.0, z + (rnd.random() - 0.5) * 0.5, (C.ivory, C.lamp, C.cloth, C.pink)[(i + k) % 4])
    # clipped moss hedges at the author's feet
    for x, z, s in ((-1.75, -1.5, 0.3), (-1.4, -1.25, 0.24), (2.35, -1.4, 0.3), (2.0, -1.15, 0.22)):
        P.sph(C.moss, 1, yx + x - 0.35, 0.0, z, seg=12, rings=5, a0=0, a1=PI / 2, s=(s * 1.25, s * 1.5, s * 1.1), cls=FELT)
    # picket fences by two cottages
    for x0, z0, x1, z1 in ((-10.1, 2.2, -8.9, 2.5), (7.4, -1.7, 8.6, -1.5), (2.4, -8.3, 3.9, -8.4)):
        n = int(math.hypot(x1 - x0, z1 - z0) / 0.11)
        ry = math.atan2(-(z1 - z0), x1 - x0)
        for k in range(n + 1):
            f = k / n
            P.prism(C.ivory, [(-0.03, 0), (0.03, 0), (0.03, 0.17), (0, 0.21), (-0.03, 0.17)], 0.015, x0 + (x1 - x0) * f, 0, z0 + (z1 - z0) * f, ry=ry, b=0.003, cls=PAINT, vary=0.06, lm=0.7)
        P.tube(C.ivory, [(x0, 0.1, z0 - 0.012), (x1, 0.1, z1 - 0.012)], 0.012, seg=4, cls=PAINT)
    return P


def make_dials():
    out = []
    for i, (ln, w) in enumerate(((1.75, 0.07), (1.2, 0.1))):
        P = Part(f'dial{i}')
        tip = ln - 0.2
        out_ = [(-w * 0.6, -0.2), (w * 0.6, -0.2), (w * 0.5, tip - 0.36), (w * 1.5, tip - 0.3), (w * 1.5, tip - 0.16), (w * 0.4, tip - 0.1), (0, tip), (-w * 0.4, tip - 0.1), (-w * 1.5, tip - 0.16), (-w * 1.5, tip - 0.3), (-w * 0.5, tip - 0.36)]
        P.prism(C.iron, out_, 0.02, 0, 0.02, 0, rx=PI / 2, b=0.005, holes=[circle(w * 0.8, 10, 0, tip - 0.23)], cls=IRON, vary=0)
        P.lathe(C.iron, [(w * 1.6, 0), (w * 1.6, 0.012), (w * 1.2, 0.02), (0, 0.02)], 0, 0.02, 0, seg=12, cls=IRON, vary=0)
        out.append(P)
    return out


def make_stand():
    """Turned walnut foot with brass jaws that hold the author's drawing upright."""
    P = Part('stand')
    P.lathe(C.walnut, [(0.8, 0), (0.82, 0.03), (0.8, 0.07), (0.72, 0.1), (0.68, 0.14), (0.55, 0.17), (0, 0.17)], seg=36, polar=True, vary=0)
    for sz in (-1, 1):
        P.rbox(C.brass, 1.2, 0.16, 0.05, 0, 0.16, sz * 0.045, R=0.02, b=0.012, cls=BRASS, vary=0)
        for xx in (-0.45, 0.45):
            screw(P, xx, 0.25, sz * 0.07, 0.03, rx=sz * PI / 2)
    return P


def make_static():
    parts = [make_board(), make_deco(), make_ssd(), make_proxy(), make_soccer(), make_weather(), make_mania()]
    if ONLY:
        parts = [p for p in parts if p.name in ONLY or p.name == 'board']
    return parts


def make_dynamic():
    return ([make_gear('gear12', 12, C.brass, BRASS, 5), make_gear('gear8', 8, C.verd, VERD, 4), make_key()] + make_blocks()
            + [make_parcel(), make_seal(), make_robot('robot_blue', C.blueE), make_robot('robot_red', C.enamel), make_ball(),
               make_dish(), make_pendulum(), make_drop(), make_hand(), make_wheel(), make_rod(), make_loco(), make_car(),
               make_puff(), make_walker(), make_stand()] + make_dials())


def casters():
    """Moving parts that stay in one place and should cast baked shadows: (mesh name, matrix)."""
    out = []
    train = gear_train()
    for j, (x, z, ry) in train:
        out.append(('gear12' if j % 2 == 0 else 'gear8', lib.xf(x, -1.76, z, 0, ry, 0)))
    j0 = [g for g in train if g[0] == 0][0][1]
    out.append(('key', lib.xf(j0[0], -1.76, j0[1], 0, j0[2], 0)))
    place = lambda k: lib.xf(A[k][0], 0, A[k][1], 0, A[k][2], 0)
    out.append(('dish', place('weather') @ lib.xf(2.2, 4.26, 0.25)))
    out.append(('pendulum', place('weather') @ lib.xf(-1.15, 1.62, 0.55)))
    out.append(('stand', lib.xf(YOMA[0], 0.06, YOMA[1])))
    for i, (x, w) in enumerate(((0.04 + 0.15, 0), (0.375 + 0.11, 1), (0.63 + 0.18, 2), (1.03 + 0.1, 3), (1.265 + 0.15, 4), (1.6 + 0.13, 5))):
        out.append((f'block{i}', place('ssd') @ lib.xf(x, 0.58, -0.45)))
    return out


FRAMES = {'ssd': (0, 2.22, -1.265, 0.035, 0), 'proxy': (1.3, 2.0, -1.4, 0.2, 0), 'soccer': (0, 1.95, -2.38, 0.2, 0),
          'weather': (-0.4, 2.55, -2.0, 0.2, 0), 'mania': (-2.5, 4.1, -3.66, 0.2, 0.13)}
ONLY = None


def make_frames():
    out = []
    for k, (x, y, z, tilt, yaw) in FRAMES.items():
        P = make_frame(f'frame_{k}')
        P.matrix = lib.xf(A[k][0], 0, A[k][1], 0, A[k][2], 0) @ lib.xf(x, y, z, -tilt, yaw, 0)
        out.append(P)
    return out
