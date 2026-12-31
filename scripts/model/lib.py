# Modelling helpers for the clockwork town (run inside Blender's Python, see README.md).
# Everything is written in the page's own coordinates (three.js: x right, y up, z toward the
# reader) and converted to Blender's z-up on the way out. Every helper writes explicit vertex
# normals (hardened chamfers, turned profiles), its own lightmap chart (so the unwrap splits no
# vertex), and a vertex colour whose alpha names the material class and the grain direction.
import math
import random

import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

PI = math.pi

# material classes (alpha of the vertex colour = (id + .5) / 16); keep in step with src/town.js
WOOD, BRASS, IRON, PLASTER, FELT, ENAMEL, GLASS, COPPER, LAMP, PAINT, INK, WATER, PAPER = range(13)

_rnd = random.Random(7)
CHUNK = 5.0  # longest lightmap strip, in world units
AUTO = {}  # colour -> class, filled by the town script


def resolve(col, cls):
    return AUTO.get(col, WOOD) if cls is None else cls


def seed(n):
    _rnd.seed(n)


def srgb(hexcol):
    def f(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f((hexcol >> 16) & 255), f((hexcol >> 8) & 255), f(hexcol & 255))


def rot(rx=0.0, ry=0.0, rz=0.0):
    """three.js Euler order YXZ."""
    return Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')


def xf(x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0, rz=0.0, s=None):
    m = Matrix.Translation((x, y, z)) @ rot(rx, ry, rz)
    if s is not None:
        if isinstance(s, (int, float)):
            s = (s, s, s)
        m = m @ Matrix.Diagonal((s[0], s[1], s[2], 1.0))
    return m


def rr_outline(w, h, r, seg=4):
    """Rounded rectangle, counter-clockwise, centred."""
    r = max(1e-4, min(r, w / 2 - 1e-4, h / 2 - 1e-4))
    pts = []
    for q, (cx, cy) in enumerate([(w / 2 - r, h / 2 - r), (-w / 2 + r, h / 2 - r), (-w / 2 + r, -h / 2 + r), (w / 2 - r, -h / 2 + r)]):
        for j in range(seg + 1):
            a = q * PI / 2 + j / seg * PI / 2
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def circle(r, seg=16, cx=0.0, cy=0.0, a0=0.0):
    return [(cx + r * math.cos(a0 + i / seg * 2 * PI), cy + r * math.sin(a0 + i / seg * 2 * PI)) for i in range(seg)]


def _inset(pts, d):
    """Offset a CCW outline inward by d (mitred, clamped)."""
    n, out = len(pts), []
    for i in range(n):
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        e0, e1 = (p1 - p0), (p2 - p1)
        if e0.length < 1e-9 or e1.length < 1e-9:
            out.append(tuple(p1)); continue
        e0.normalize(); e1.normalize()
        n0, n1 = Vector((-e0.y, e0.x)), Vector((-e1.y, e1.x))
        m = n0 + n1
        if m.length < 1e-6:
            out.append(tuple(p1 + n0 * d)); continue
        m.normalize()
        k = min(2.0, 1.0 / max(0.3, m.dot(n0)))
        out.append(tuple(p1 + m * d * k))
    return out


_CV = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def to_blender(m):
    """A transform written in the page's axes, as a Blender world matrix."""
    return _CV @ m @ _CV.inverted()


class Part:
    """One exported mesh (one draw call)."""

    def __init__(self, name, pos=(0, 0, 0), ry=0.0, matrix=None):
        self.name, self.pos, self.ry, self.matrix = name, pos, ry, matrix
        self.V, self.N, self.LM, self.C, self.F, self.ID = [], [], [], [], [], []
        self.pieces = 0

    # ------------------------------------------------------------ low level
    def emit(self, V, N, LM, F, col, cls, M, vary=0.05, flip=False, grain='x', lm=1.0):
        """Add one piece. LM is its lightmap chart in world units (one uv per vertex)."""
        self.pieces += 1
        base = len(self.V)
        R = M.to_3x3()
        try:
            NM = R.inverted().transposed()
        except ValueError:
            NM = R
        if isinstance(col, int):
            col = srgb(col)
        k = 1.0 + _rnd.uniform(-vary, vary)
        # the grain axis is kept in the part's own axes, next to the class, in the alpha byte
        g = R @ Vector([1.0 if 'xyz'[i] == grain else 0.0 for i in range(3)])
        axis = max(range(3), key=lambda i: abs(g[i]))
        tint = (min(1.0, col[0] * k), min(1.0, col[1] * k * (1.0 + _rnd.uniform(-vary, vary) * 0.3)), min(1.0, col[2] * k), (cls * 16 + axis * 4 + 2) / 255.0)
        if R.determinant() < 0:
            flip = not flip
        used = sorted({i for f in F for i in f})
        remap = {i: base + j for j, i in enumerate(used)}
        sx = Vector((R.col[0].length, R.col[1].length, R.col[2].length))
        k_lm = lm * (sx.x * sx.y * sx.z) ** (1 / 3)
        for i in used:
            self.V.append(M @ Vector(V[i]))
            nn = NM @ Vector(N[i])
            nn.normalize()
            self.N.append(nn)
            self.LM.append((LM[i][0] * k_lm, LM[i][1] * k_lm))
            self.C.append(tint)
            self.ID.append(self.pieces)
        for f in F:
            # wind every face to agree with its vertex normals, whatever the helper produced
            a, b, c = Vector(V[f[0]]), Vector(V[f[1]]), Vector(V[f[2]])
            gn = (b - a).cross(c - a)
            if len(f) > 3 and gn.length < 1e-12:
                gn = (c - a).cross(Vector(V[f[3]]) - a)
            vn = Vector(N[f[0]]) + Vector(N[f[1]]) + Vector(N[f[2]])
            wrong = gn.dot(vn) < 0
            f = tuple(remap[i] for i in f)
            self.F.append(f[::-1] if (wrong != flip) else f)
        return self

    # ------------------------------------------------------------ boxes
    def box(self, col, w, h, d, x=0, y=0, z=0, b=None, cls=None, grain=None, bot=True, rx=0, ry=0, rz=0, vary=0.05, top=True, lm=1.0, skip=(), **_):
        """Chamfered box, origin at the centre of its base. Normals are hardened, so one chamfer
        segment reads as a rounded edge. The lightmap chart is a flower: the largest face in the
        middle with its four neighbours folded out, so no vertex is split by the unwrap."""
        cls = resolve(col, cls)
        dims = (w, h, d)
        if b is None:
            b = min(0.022, min(dims) * 0.22)
        b = min(b, min(dims) * 0.49)
        if grain is None:
            grain = 'xyz'[max(range(3), key=lambda i: dims[i])]
        half = (w / 2, h / 2, d / 2)
        a2 = min((1, 0, 2), key=lambda i: dims[i])
        a0, a1 = [i for i in range(3) if i != a2]
        V, N, LM, idx, dup = [], [], [], {}, {}
        S = (1, -1)
        for sx in S:
            for sy in S:
                for sz in S:
                    sg = (sx, sy, sz)
                    for a in range(3):
                        p = [sg[i] * (half[i] - b) for i in range(3)]
                        p[a] = sg[a] * half[a]
                        n = [0, 0, 0]; n[a] = sg[a]
                        t = half[a2] - p[a2]
                        if a == a2:
                            uv = (p[a0], p[a1]) if sg[a2] > 0 else (-p[a0], p[a1])
                        elif a == a0:
                            uv = (sg[a0] * (half[a0] + t), p[a1])
                        else:
                            uv = (p[a0], sg[a1] * (half[a1] + t))
                        idx[(sg, a)] = len(V); V.append((p[0], p[1] + half[1], p[2])); N.append(n); LM.append(uv)
                        if a != a2 and sg[a2] < 0:  # copies that close the chart of the far face
                            uv = (-sg[a0] * (half[a0] + b), p[a1]) if a == a0 else (-p[a0], sg[a1] * (half[a1] + b))
                            dup[(sg, a)] = len(V); V.append((p[0], p[1] + half[1], p[2])); N.append(n); LM.append(uv)

        def ok(*faces):  # faces = (axis, sign) of the main faces an element touches
            for ax, sn in faces:
                if (ax == 1 and ((sn > 0 and not top) or (sn < 0 and not bot))) or (ax, sn) in skip:
                    return False
            return True

        def vid(sg, a, far):
            return dup[(sg, a)] if (far and a != a2) else idx[(sg, a)]

        F = []
        for a in range(3):  # main faces
            o = [i for i in range(3) if i != a]
            for sn in S:
                if not ok((a, sn)):
                    continue
                q = []
                for s0, s1 in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
                    sg = [0, 0, 0]; sg[a] = sn; sg[o[0]] = s0; sg[o[1]] = s1
                    q.append(idx[(tuple(sg), a)])
                F.append(q)
        for a in range(3):  # edges running along axis a, between the faces of the other two axes
            o = [i for i in range(3) if i != a]
            for s0 in S:
                for s1 in S:
                    if not ok((o[0], s0), (o[1], s1)):
                        continue
                    far = (o[0] == a2 and s0 < 0) or (o[1] == a2 and s1 < 0)
                    q = []
                    for ax, sa in ((o[0], 1), (o[0], -1), (o[1], -1), (o[1], 1)):
                        sg = [0, 0, 0]; sg[a] = sa; sg[o[0]] = s0; sg[o[1]] = s1
                        q.append(vid(tuple(sg), ax, far))
                    F.append(q)
        for sx in S:  # corners
            for sy in S:
                for sz in S:
                    sg = (sx, sy, sz)
                    if ok((0, sx), (1, sy), (2, sz)):
                        F.append([vid(sg, a, sg[a2] < 0) for a in range(3)])
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, rx, ry, rz), vary, grain=grain, lm=lm)

    # ------------------------------------------------------------ extrusions
    def prism(self, col, outline, depth, x=0, y=0, z=0, b=0.015, holes=(), cls=None, grain='x', rx=0, ry=0, rz=0, vary=0.05,
              smooth=40.0, back=True, front=True, hb=None, s=None, lm=1.0, **_):
        """Outline (CCW, in the local xy plane) extruded from z=0 to z=depth with chamfered rims.
        Charts: each wall unrolled as a strip with its chamfers, each cap flat."""
        cls = resolve(col, cls)
        V, N, LM, F = [], [], [], []
        b = min(b, depth * 0.45)
        hb = b if hb is None else hb
        cosl = math.cos(math.radians(smooth))

        def wall(pts, bb, sign):
            n = len(pts)
            en, el = [], []
            for i in range(n):
                p, q = pts[i], pts[(i + 1) % n]
                e = Vector((q[0] - p[0], q[1] - p[1]))
                el.append(e.length)
                e = e.normalized() if e.length > 1e-9 else Vector((1, 0))
                en.append(Vector((e.y, -e.x)) * sign)
            ins = _inset(pts, bb * sign) if bb > 0 else pts

            def vn(i, j, own):
                # normal at the vertex between edges i and j, as seen from edge `own`
                if en[i].dot(en[j]) <= cosl:
                    return en[own]
                if el[i] > el[j] * 2.5:
                    return en[i]
                if el[j] > el[i] * 2.5:
                    return en[j]
                return (en[i] + en[j]).normalized()
            u = 0.0
            for i in range(n):
                j = (i + 1) % n
                n0, n1 = vn(i - 1, i, i), vn(i, j, i)
                p, q = pts[i], pts[j]
                if u + el[i] > CHUNK and u > 0:
                    u = 0.0  # a new chart: long strips are cut so they pack well
                u0, u1 = u, u + el[i]
                u = u1
                k = len(V)
                V.extend([(p[0], p[1], bb), (q[0], q[1], bb), (q[0], q[1], depth - bb), (p[0], p[1], depth - bb)])
                N.extend([(n0.x, n0.y, 0), (n1.x, n1.y, 0), (n1.x, n1.y, 0), (n0.x, n0.y, 0)])
                LM.extend([(u0, bb), (u1, bb), (u1, depth - bb), (u0, depth - bb)])
                F.append([k, k + 1, k + 2, k + 3])
                if bb > 0:
                    a, c = ins[i], ins[j]
                    if front:
                        k = len(V)
                        V.extend([(p[0], p[1], depth - bb), (q[0], q[1], depth - bb), (c[0], c[1], depth), (a[0], a[1], depth)])
                        N.extend([(n0.x, n0.y, 0), (n1.x, n1.y, 0), (0, 0, 1), (0, 0, 1)])
                        LM.extend([(u0, depth - bb), (u1, depth - bb), (u1, depth + bb * 0.5), (u0, depth + bb * 0.5)])
                        F.append([k, k + 1, k + 2, k + 3])
                    if back:
                        k = len(V)
                        V.extend([(q[0], q[1], bb), (p[0], p[1], bb), (a[0], a[1], 0), (c[0], c[1], 0)])
                        N.extend([(n1.x, n1.y, 0), (n0.x, n0.y, 0), (0, 0, -1), (0, 0, -1)])
                        LM.extend([(u1, bb), (u0, bb), (u0, -bb * 0.5), (u1, -bb * 0.5)])
                        F.append([k, k + 1, k + 2, k + 3])
            return ins

        cap_o = wall(outline, b, 1)
        cap_h = [wall(list(h)[::-1], hb, -1)[::-1] for h in holes]  # holes are given CCW too
        loops = [[Vector((p[0], p[1], 0)) for p in cap_o]] + [[Vector((p[0], p[1], 0)) for p in h[::-1]] for h in cap_h]
        flat = [p for lp in loops for p in lp]
        tris = tessellate_polygon(loops)
        for zc, nz, on in ((depth, 1, front), (0.0, -1, back)):
            if not on:
                continue
            k = len(V)
            V.extend([(p.x, p.y, zc) for p in flat]); N.extend([(0, 0, nz)] * len(flat))
            LM.extend([(p.x * nz, p.y) for p in flat])
            for t in tris:
                F.append([k + t[0], k + t[1], k + t[2]])
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, rx, ry, rz, s), vary, grain=grain, lm=lm)

    def rbox(self, col, w, h, d, x=0, y=0, z=0, R=0.08, b=0.02, seg=3, **kw):
        """Box with rounded plan corners (radius R), standing on its base."""
        g = kw.pop('grain', 'x' if w >= d else 'z')
        kw['grain'] = {'x': 'x', 'y': 'z', 'z': 'y'}[g]  # the prism is modelled lying down
        ry = kw.pop('ry', 0); rx0 = kw.pop('rx', 0); rz0 = kw.pop('rz', 0)
        bot = kw.pop('bot', True)
        m = xf(x, y, z, rx0, ry, rz0) @ xf(0, 0, 0, -PI / 2)
        sub = Part('_')
        sub.prism(col, rr_outline(w, d, R, seg), h, b=b, back=bot, **kw)
        self._merge(sub, m)
        return self

    def _merge(self, sub, m):
        """Add another part's pieces, moved by m (a rigid transform)."""
        base = len(self.V)
        R = m.to_3x3()
        perm = [max(range(3), key=lambda i: abs(R.col[a][i])) for a in range(3)]  # where each axis goes
        for v, n, c in zip(sub.V, sub.N, sub.C):
            self.V.append(m @ v); self.N.append((R @ n).normalized())
            a = int(round(c[3] * 255))
            axis = perm[(a % 16) // 4]
            self.C.append((c[0], c[1], c[2], ((a // 16) * 16 + axis * 4 + 2) / 255.0))
        self.LM.extend(sub.LM)
        self.ID.extend(i + self.pieces for i in sub.ID)
        self.pieces += sub.pieces
        flip = R.determinant() < 0
        for f in sub.F:
            f = tuple(base + i for i in f)
            self.F.append(f[::-1] if flip else f)

    # ------------------------------------------------------------ turned parts
    def lathe(self, col, prof, x=0, y=0, z=0, seg=16, cls=None, rx=0, ry=0, rz=0, vary=0.05, smooth=38.0, s=None, arc=2 * PI, lm=1.0, grain='y', polar=None, **_):
        """Profile [(radius, height)...] from bottom to top, turned round the y axis.
        Chart: unrolled strip, or a flat rosette for wide low shapes (discs, domes)."""
        cls = resolve(col, cls)
        cosl = math.cos(math.radians(smooth))
        prof = [(max(r, 0.0), yy) for r, yy in prof]
        sn = []
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            dr, dy = r1 - r0, y1 - y0
            l = math.hypot(dr, dy) or 1.0
            sn.append((dy / l, -dr / l))  # (radial, axial)
        rings = []
        for i, (r, yy) in enumerate(prof):
            if i == 0:
                rings.append([(r, yy, *sn[0])])
            elif i == len(prof) - 1:
                rings.append([(r, yy, *sn[-1])])
            else:
                a, c = sn[i - 1], sn[i]
                if a[0] * c[0] + a[1] * c[1] > cosl:
                    m = (a[0] + c[0], a[1] + c[1]); l = math.hypot(*m) or 1.0
                    rings.append([(r, yy, m[0] / l, m[1] / l)])
                else:
                    rings.append([(r, yy, *a), (r, yy, *c)])
        V, N, LM, F = [], [], [], []
        rmax = max(p[0] for p in prof) or 1.0
        total = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(prof, prof[1:]))
        height = max(p[1] for p in prof) - min(p[1] for p in prof)
        if polar is None:
            polar = rmax > height * 1.2 and prof[0][0] > 1e-6
        rows, dist, prev = [], 0.0, None
        for ring in rings:
            if prev is not None:
                dist += math.hypot(ring[0][0] - prev[0], ring[0][1] - prev[1])
            prev = ring[0]
            for (r, yy, nr, ny) in ring:
                rows.append(len(V))
                for j in range(seg + 1):
                    a = j / seg * arc
                    c, sgn = math.cos(a), math.sin(a)
                    V.append((r * sgn, yy, r * c)); N.append((nr * sgn, ny, nr * c))
                    if polar:
                        rho = prof[-1][0] + (total - dist)
                        LM.append((rho * sgn, rho * c))
                    else:
                        LM.append((a * rmax, dist))
        ri = 0
        for i, ring in enumerate(rings[:-1]):
            a = rows[ri + len(ring) - 1]; c = rows[ri + len(ring)]
            ri += len(ring)
            r0, r1 = prof[i][0], prof[i + 1][0]
            for j in range(seg):
                if r0 < 1e-6 and r1 < 1e-6:
                    continue
                if r0 < 1e-6:
                    F.append([a + j, c + j + 1, c + j])
                elif r1 < 1e-6:
                    F.append([a + j, a + j + 1, c + j])
                else:
                    F.append([a + j, a + j + 1, c + j + 1, c + j])
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, rx, ry, rz, s), vary, grain=grain, lm=lm)

    def cyl(self, col, rt, rb, h, x=0, y=0, z=0, seg=16, b=None, cls=None, bot=False, **kw):
        if b is None:
            b = min(0.02, h * 0.3, max(rt, 1e-3) * 0.3)
        prof = ([(0, 0)] if bot else []) + [(rb, 0), (rt, h - b), (max(rt - b, 0), h), (0, h)]
        if rt < 1e-6:
            prof = ([(0, 0)] if bot else []) + [(rb, 0), (0, h)]
        return self.lathe(col, prof, x, y, z, seg=seg, cls=cls, **kw)

    def sph(self, col, r, x=0, y=0, z=0, seg=14, rings=8, cls=None, s=None, a0=-PI / 2, a1=PI / 2, **kw):
        prof = [(math.cos(a0 + (a1 - a0) * i / rings), math.sin(a0 + (a1 - a0) * i / rings)) for i in range(rings + 1)]
        if isinstance(s, (int, float)) or s is None:
            s = (r,) * 3 if s is None else (s,) * 3
        return self.lathe(col, prof, x, y, z, seg=seg, cls=cls, s=s, smooth=80, **kw)

    def torus(self, col, R, r, x=0, y=0, z=0, seg=24, tseg=8, arc=2 * PI, cls=None, rx=0, ry=0, rz=0, vary=0.04, s=None, lm=1.0):
        """Ring in the local xy plane (like three.js TorusGeometry)."""
        cls = resolve(col, cls)
        V, N, LM, F = [], [], [], []
        for i in range(seg + 1):
            a = i / seg * arc
            for j in range(tseg + 1):
                t = j / tseg * 2 * PI
                cr = R + r * math.cos(t)
                V.append((cr * math.cos(a), cr * math.sin(a), r * math.sin(t)))
                N.append((math.cos(t) * math.cos(a), math.cos(t) * math.sin(a), math.sin(t)))
                LM.append((a * R, t * r))
        for i in range(seg):
            for j in range(tseg):
                a, c = i * (tseg + 1) + j, (i + 1) * (tseg + 1) + j
                F.append([a, c, c + 1, a + 1])
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, rx, ry, rz, s), vary, grain='z', lm=lm)

    def tube(self, col, pts, r, seg=6, cls=None, closed=False, vary=0.04, x=0, y=0, z=0, ry=0, lm=1.0):
        """Round rod along a polyline (railings, wires, pipes)."""
        cls = resolve(col, cls)
        P = [Vector(p) for p in pts]
        n = len(P)
        V, N, LM, F = [], [], [], []
        dist = 0.0
        ref = Vector((0, 1, 0))
        for i in range(n):
            a = P[i - 1] if (i > 0 or closed) else P[i]
            c = P[(i + 1) % n] if (i < n - 1 or closed) else P[i]
            t = (c - a).normalized() if (c - a).length > 1e-9 else Vector((1, 0, 0))
            u = t.cross(ref)
            if u.length < 1e-3:
                u = t.cross(Vector((1, 0, 0)))
            u.normalize(); w = u.cross(t)
            if i > 0:
                dist += (P[i] - P[i - 1]).length
            for j in range(seg + 1):
                ang = j / seg * 2 * PI
                nn = u * math.cos(ang) + w * math.sin(ang)
                V.append(P[i] + nn * r); N.append(nn)
                LM.append((dist, ang * r))
        m = n if closed else n - 1
        for i in range(m):
            for j in range(seg):
                a, c = i * (seg + 1) + j, ((i + 1) % n) * (seg + 1) + j
                F.append([a, a + 1, c + 1, c])
        d = P[-1] - P[0]
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, 0, ry, 0), vary, grain='xyz'[max(range(3), key=lambda i: abs(d[i]))] if cls == WOOD else 'y', lm=lm)

    def ribbon(self, col, pts, hw, y0, y1, closed=False, cls=None, b=0.012, vary=0.04, sides=True, lm=1.0, edges=None, grain='x', **_):
        """Flat strip along a path [(x, z)...] with chamfered top edges."""
        cls = resolve(col, cls)
        n = len(pts)
        V, N, LM, F = [], [], [], []
        dist = 0.0
        b = min(b, hw * 0.4, (y1 - y0) * 0.45)
        rows = []
        for i in range(n + (1 if closed else 0)):
            p = pts[i % n]
            a = pts[(i - 1) % n] if closed else pts[max(i - 1, 0)]
            c = pts[(i + 1) % n] if closed else pts[min(i + 1, n - 1)]
            tx, tz = c[0] - a[0], c[1] - a[1]
            l = math.hypot(tx, tz) or 1.0
            nx, nz = tz / l, -tx / l
            if edges:  # explicit outer and inner edge instead of a constant half width
                o, q = edges[0][i % n], edges[1][i % n]
                hw = math.hypot(o[0] - q[0], o[1] - q[1]) / 2
                nx, nz = (o[0] - q[0]) / (2 * hw), (o[1] - q[1]) / (2 * hw)
            step = 0.0
            if i > 0:
                q = pts[(i - 1) % n]
                step = math.hypot(p[0] - q[0], p[1] - q[1])
            cut = dist + step > CHUNK and i > 0 and i < n - 1 + (1 if closed else 0)
            for rep in ((0, 1) if cut else (0,)):
                if rep == 0:
                    dist += step
                else:
                    dist = 0.0  # the same row again, starting a new chart
                rows.append(len(V))
                for sgn in (1, -1):
                    ex, ez = p[0] + nx * hw * sgn, p[1] + nz * hw * sgn
                    ix, iz = p[0] + nx * (hw - b) * sgn, p[1] + nz * (hw - b) * sgn
                    V.extend([(ix, y1, iz), (ex, y1 - b, ez), (ex, y0, ez)])
                    N.extend([(0, 1, 0), (nx * sgn, 0, nz * sgn), (nx * sgn, 0, nz * sgn)])
                    LM.extend([(dist, sgn * (hw - b)), (dist, sgn * (hw + b * 0.5)), (dist, sgn * (hw + b * 0.5 + y1 - y0))])
        for r in range(len(rows) - 1):
            a, c = rows[r], rows[r + 1]
            if LM[c][0] <= LM[a][0]:
                continue
            F.append([a, c, c + 3, a + 3])
            F.append([a + 1, c + 1, c, a])
            F.append([a + 3, c + 3, c + 4, a + 4])
            if sides:
                F.append([a + 2, c + 2, c + 1, a + 1])
                F.append([a + 4, c + 4, c + 5, a + 5])
        if not closed and sides:
            for e, t in ((0, Vector((pts[0][0] - pts[1][0], 0, pts[0][1] - pts[1][1]))), (rows[-1], Vector((pts[-1][0] - pts[-2][0], 0, pts[-1][1] - pts[-2][1])))):
                k = len(V)
                t.normalize()
                for q in (0, 2, 5, 3):
                    V.append(V[e + q]); N.append(tuple(t)); LM.append(LM[e + q])
                F.append([k, k + 1, k + 2, k + 3])
        return self.emit(V, N, LM, F, col, cls, Matrix.Identity(4), vary, grain=grain, lm=lm)

    def disc(self, col, r, x=0, y=0, z=0, seg=24, cls=None, s=None, r0=0.0, vary=0.03, ry=0, a0=0.0, arc=2 * PI, lm=1.0):
        """Flat ring or disc lying on the ground (decals: lines, felt, inlays)."""
        cls = resolve(col, cls)
        V, N, LM, F = [], [], [], []
        for i in range(seg + 1):
            a = a0 + i / seg * arc
            for rr in ((r0, r) if r0 > 0 else (r,)):
                p = (rr * math.sin(a), 0, rr * math.cos(a))
                V.append(p); N.append((0, 1, 0)); LM.append((p[0], p[2]))
        if r0 > 0:
            for i in range(seg):
                F.append([i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2])
        else:
            k = len(V); V.append((0, 0, 0)); N.append((0, 1, 0)); LM.append((0, 0))
            for i in range(seg):
                F.append([k, i, i + 1])
        return self.emit(V, N, LM, F, col, cls, xf(x, y, z, 0, ry, 0, s), vary, lm=lm)

    # ------------------------------------------------------------ out
    def tris(self):
        return sum(len(f) - 2 for f in self.F)

    def weld(self):
        """Weld vertices where position and lightmap chart agree, and find the charts."""
        key, remap, P, Cv = {}, [], [], []
        for i, v in enumerate(self.V):
            k = (self.ID[i], round(v[0], 5), round(v[1], 5), round(v[2], 5), round(self.LM[i][0], 5), round(self.LM[i][1], 5))
            j = key.get(k)
            if j is None:
                j = key[k] = len(P)
                P.append((v[0], -v[2], v[1])); Cv.append(self.C[i])
            remap.append(j)
        faces, corners = [], []
        for f in self.F:
            g = [remap[i] for i in f]
            if len(set(g)) < 3:
                continue
            if len(set(g)) < len(g):  # a quad that lost a corner
                seen, g2, f2 = set(), [], []
                for a, b in zip(g, f):
                    if a not in seen:
                        seen.add(a); g2.append(a); f2.append(b)
                g, f = g2, f2
            faces.append(g); corners.append(list(f))
        parent = list(range(len(P)))

        def find(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]; a = parent[a]
            return a
        for g in faces:
            r = find(g[0])
            for a in g[1:]:
                parent[find(a)] = r
        charts = {}
        for i, j in enumerate(remap):
            charts.setdefault(find(j), set()).add(i)
        self._w = (P, Cv, faces, corners)
        self.charts = [sorted(c) for c in charts.values()]
        return self

    def build(self, collection=None):
        """Create the Blender object (z-up); normals stay per face corner."""
        if not hasattr(self, '_w'):
            self.weld()
        P, Cv, faces, corners = self._w
        corners = [i for f in corners for i in f]
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(P, [], faces)
        me.update()
        uv = me.uv_layers.new(name='lm')
        uv.data.foreach_set('uv', [c for i in corners for c in self.LM[i]])
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', [c for col in Cv for c in col])
        me.color_attributes.active_color = ca
        me.color_attributes.render_color_index = 0
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.normals_split_custom_set([(self.N[i][0], -self.N[i][2], self.N[i][1]) for i in corners])
        ob = bpy.data.objects.new(self.name, me)
        ob.location = (self.pos[0], -self.pos[2], self.pos[1])
        ob.rotation_euler = (0, 0, self.ry)
        if self.matrix is not None:
            ob.matrix_world = to_blender(self.matrix)
        (collection or bpy.context.scene.collection).objects.link(ob)
        return ob


def pack(parts, size, gutter=3.0, fill=0.86):
    """Pack every chart of every part into one square lightmap of `size` pixels (skyline
    packing, charts keep their world scale relative to each other). Returns texels per unit."""
    rects = []
    for p in parts:
        p.weld()
        for ch in p.charts:
            us = [p.LM[i][0] for i in ch]; vs = [p.LM[i][1] for i in ch]
            u0, v0, w, h = min(us), min(vs), max(us) - min(us), max(vs) - min(vs)
            rects.append((p, ch, u0, v0, w, h))
    area = sum(r[4] * r[5] for r in rects) or 1.0
    scale = math.sqrt(fill * size * size / area)
    order = sorted(range(len(rects)), key=lambda i: -max(rects[i][4], rects[i][5]))
    while True:
        sky = [[0.0, 0.0, float(size)]]  # x, y, width
        place, okay = {}, True
        for i in order:
            _, _, _, _, w, h = rects[i]
            rot = h > w
            rw, rh = (h, w) if rot else (w, h)
            rw, rh = rw * scale + gutter, rh * scale + gutter
            if rw > size:
                okay = False; break
            best = None
            for k, (x, y, sw) in enumerate(sky):
                if x + rw > size + 1e-6:
                    break
                top, j, cover = y, k, sw
                while cover < rw - 1e-9:
                    j += 1
                    top = max(top, sky[j][1]); cover += sky[j][2]
                if best is None or top < best[0] - 1e-9:
                    best = (top, x, k)
            if best is None or best[0] + rh > size:
                okay = False; break
            top, x, k = best
            place[i] = (x, top, rot)
            # raise the skyline under the new rectangle
            end = x + rw
            new = [[x, top + rh, rw]]
            rest = []
            for seg in sky[k:]:
                if seg[0] + seg[2] <= end + 1e-9:
                    continue
                if seg[0] < end:
                    seg = [end, seg[1], seg[0] + seg[2] - end]
                rest.append(seg)
            sky = sky[:k] + new + rest
        if okay:
            break
        scale *= 0.96
    for i, (p, ch, u0, v0, w, h) in enumerate(rects):
        x, y, rot = place[i]
        for j in ch:
            u, v = p.LM[j][0] - u0, p.LM[j][1] - v0
            if rot:
                u, v = v, w - u
            p.LM[j] = ((x + gutter / 2 + u * scale) / size, (y + gutter / 2 + v * scale) / size)
    return scale
