# माठ (painted terracotta water pot) and its broken pieces.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop_lib import *
from mathutils import Vector, noise
from mathutils.geometry import tessellate_polygon

reset()
CLAY, CLAY_D = lin('#a9532b'), lin('#86391d')
WHITE, RED, BLACK = lin('#e8d9bc'), lin('#7c1a12'), lin('#2a1710')
INNER, BREAK = lin('#6e3a24'), lin('#c9764a')

# outer profile (r, z); same footprint as the game collision: height .6, belly radius .33
PROF = [(.001, .006), (.10, 0), (.17, .016), (.245, .07), (.298, .14), (.321, .19), (.328, .215), (.332, .235),
        (.33, .285), (.325, .305), (.31, .345), (.295, .37), (.268, .415), (.228, .455), (.178, .485), (.140, .502),
        (.126, .525), (.130, .55), (.158, .565), (.188, .578), (.194, .592), (.178, .604), (.156, .600)]


def paint(z, a, p):
    """hand painted bands and motifs, as a function of height and angle"""
    k = grain(p, 9, .16)
    base = mix(CLAY_D, CLAY, (z / .3))
    if .215 <= z < .235 or .285 <= z < .305:
        return shade(WHITE, k)
    if .235 <= z < .285:          # red band (its white triangles are real geometry, see pot())
        return shade(RED, k)
    if .345 <= z < .37:
        return shade(BLACK, k)
    if .37 <= z < .415:           # dots on the shoulder
        return shade(WHITE if int(a / TAU * 24 + 48) % 3 == 0 else base, k)
    if .415 <= z < .455 or .14 <= z < .19 and int(a / TAU * 24 + 48) % 4 == 2:
        return shade(RED, k)
    if .55 <= z < .578:
        return shade(RED, k)
    soot = 1 - max(0, .09 - z) * 4
    return shade(base, k * soot)


def radius_at(t):
    """arc length t (from the foot) -> (r, z, normal_r, normal_z)"""
    acc = 0
    for (r0, z0), (r1, z1) in zip(PROF, PROF[1:]):
        d = math.hypot(r1 - r0, z1 - z0)
        if t <= acc + d or (r1, z1) == PROF[-1]:
            u = max(0, min(1, (t - acc) / d))
            return r0 + (r1 - r0) * u, z0 + (z1 - z0) * u, (z1 - z0) / d, -(r1 - r0) / d
        acc += d


ARC = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(PROF, PROF[1:]))


def pot():
    seg = 24
    P = Part('clay', 50)
    # refine the profile so every paint band has its own rows
    zs = [.19, .215, .235, .285, .305, .345, .37, .415, .455]
    prof = []
    for (r0, z0), (r1, z1) in zip(PROF, PROF[1:]):
        prof.append((r0, z0))
        for z in zs:
            if z0 + .002 < z < z1 - .002:
                prof.append((r0 + (r1 - r0) * (z - z0) / (z1 - z0), z))
    prof.append(PROF[-1])
    rows = [[Vector((math.cos(TAU * i / seg) * r, math.sin(TAU * i / seg) * r, z)) for i in range(seg)] for r, z in prof]

    def col(j, i):
        a, z = TAU * (i + .5) / seg, (prof[j][1] + prof[j + 1][1]) / 2
        return paint(z, a, rows[j][i])
    P.grid(rows, perface(col))
    for i in range(seg):          # saw-tooth of white triangles on the red belly band
        a0, a1 = TAU * i / seg, TAU * (i + 1) / seg
        pts = [Vector((math.cos(a) * r, math.sin(a) * r, z)) for a, r, z in
               ((a0, .3342, .238), (a1, .3342, .238), ((a0 + a1) / 2, .3335, .282))]
        P.face([P.vert(q) for q in pts], shade(WHITE, grain(pts[0], 9, .16)))
    # inside of the neck, so the mouth reads as hollow
    P.lathe([(.156, .600), (.12, .585), (.105, .53), (.15, .48), (.001, .42)], seg, lambda p: shade(INNER, .25 + max(0, p.z - .5) * 8))
    return P


def crossings(a, b, ss, ts):
    """points where segment a-b crosses a grid line, in order along the segment"""
    out = []
    for axis, lines in ((0, ss), (1, ts)):
        d = b[axis] - a[axis]
        if abs(d) < 1e-9:
            continue
        for l in lines:
            f = (l - a[axis]) / d
            if 1e-4 < f < 1 - 1e-4:
                out.append((f, (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)))
    return [q for _, q in sorted(out)]


def clip(poly, axis, lo, hi):
    for limit, sign in ((lo, 1), (hi, -1)):
        out = []
        for i, a in enumerate(poly):
            b = poly[(i + 1) % len(poly)]
            ina, inb = (a[axis] - limit) * sign >= -1e-7, (b[axis] - limit) * sign >= -1e-7
            if ina:
                out.append(a)
            if ina != inb:
                f = (limit - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
        poly = out
        if not poly:
            break
    return [p for i, p in enumerate(poly) if math.dist(p, poly[i - 1]) > 1e-5]


BAND_Z = [.215, .235, .285, .305, .345, .37, .415, .455, .55, .578]


def arc_of(z):
    acc = 0
    for (r0, z0), (r1, z1) in zip(PROF, PROF[1:]):
        d = math.hypot(r1 - r0, z1 - z0)
        if z0 <= z <= z1:
            return acc + d * (z - z0) / max(z1 - z0, 1e-6)
        acc += d
    return acc


def shard(theta, t0, outline, thick=.022):
    """outline: counter-clockwise polygon in surface metres (s around, t up the profile) centred on (theta, t0)"""
    P = Part('clay', 35)
    jag = []                       # jagged broken boundary
    for i, (s0, u0) in enumerate(outline):
        s1, u1 = outline[(i + 1) % len(outline)]
        for k in range(3):
            f = k / 3
            j = 0 if k == 0 else random.uniform(-.013, .013)
            nx, ny = -(u1 - u0), s1 - s0
            l = math.hypot(nx, ny) or 1
            jag.append((s0 + (s1 - s0) * f + nx / l * j, u0 + (u1 - u0) * f + ny / l * j))
    lo = [min(p[i] for p in jag) for i in (0, 1)]
    hi = [max(p[i] for p in jag) for i in (0, 1)]
    ss = [lo[0] + (hi[0] - lo[0]) * i / 4 for i in range(5)]
    ts = sorted(set([lo[1], hi[1]] + [a - t0 for a in [arc_of(z) for z in BAND_Z] + [.03, .09, .15] if lo[1] + .008 < a - t0 < hi[1] - .008]))
    edge = []
    for i, a in enumerate(jag):
        edge += [a] + crossings(a, jag[(i + 1) % len(jag)], ss[1:-1], ts[1:-1])

    def surf(s, u, depth):
        r, z, nr, nz = radius_at(max(.005, min(ARC, t0 + u)))
        a = theta + s / max(r, .12)
        rr, zz = r - nr * depth, z - nz * depth
        return Vector((math.cos(a) * rr, math.sin(a) * rr, zz))
    c = surf(0, 0, thick / 2)
    cells = []
    for i in range(len(ss) - 1):
        for j in range(len(ts) - 1):
            poly = clip(clip(jag, 0, ss[i], ss[i + 1]), 1, ts[j], ts[j + 1])
            if len(poly) >= 3:
                cells.append(poly)
    for depth, flip in ((0, False), (thick, True)):
        for poly in cells:
            pts = [surf(s, u, depth) for s, u in poly]
            mu = sum(u for _, u in poly) / len(poly)
            _, mz, _, _ = radius_at(max(.005, min(ARC, t0 + mu)))
            mid = sum(pts, Vector()) / len(pts)
            col = shade(INNER, grain(mid, 25, .25)) if flip else paint(mz, math.atan2(mid.y, mid.x), mid)
            for tri in tessellate_polygon([[Vector((s, u, 0)) for s, u in poly]]):
                q = list(tri)
                a, b, d = (poly[k] for k in q)
                if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0) != flip:
                    q.reverse()
                P.face([P.vert(pts[k] - c) for k in q], col)
    for i, a in enumerate(edge):
        b = edge[(i + 1) % len(edge)]
        q = [surf(*a, 0) - c, surf(*a, thick) - c, surf(*b, thick) - c, surf(*b, 0) - c]
        P.face([P.vert(p) for p in q], lambda p: shade(BREAK, grain(p + c, 60, .35)))
    return P


parts = {'pot': [pot()]}
# outlines are counter-clockwise in (s, t)
parts['shard0'] = [shard(.3, .26, [(-.11, -.07), (.02, -.12), (.12, -.03), (.08, .09), (-.03, .11), (-.09, .05)])]
parts['shard1'] = [shard(2.0, .34, [(-.09, -.09), (.10, -.08), (.03, .02), (.07, .12), (-.11, .05)])]
parts['shard2'] = [shard(3.7, .20, [(-.07, -.06), (.08, -.09), (.10, .04), (-.01, .10), (-.10, .02)])]
parts['shard3'] = [shard(4.9, ARC - .085, [(-.12, -.07), (-.01, -.10), (.11, -.04), (.13, .085), (-.12, .085)])]   # rim
parts['shard4'] = [shard(1.1, .12, [(-.09, -.08), (.09, -.10), (.12, .06), (-.02, .08), (-.11, .04)])]            # foot
export('prop_pots.glb', parts)
