# बाळूचा फेटा (wound turban fitted on the actual 'strong' head mesh, with तुरा and शेमला) and आजीची पूजा थाळी.
# The pheta is exported in the character's rest-pose coordinates (attach at 0,0,0 in rest space).
import sys, os, math, random, json, base64, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop_lib import *
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

reset()
SAFF, SAFF_D, SAFF_L = lin('#e66c08'), lin('#96370a'), lin('#fb8d16')
JARI, JARI_D = lin('#e2ad33'), lin('#8a5c12')
MAROON = lin('#7a1210')


# ---------- head ----------
def load_head():
    d = json.load(open(os.path.join(ROOT, 'assets', 'human', 'human.json')))
    n, bones = d['n'], d['bones']
    ji = base64.b64decode(d['ji'])
    body = struct.unpack('<%dH' % (len(base64.b64decode(d['body'])) // 2), base64.b64decode(d['body']))
    var = d['variants']['strong']
    pos = struct.unpack('<%dh' % (n * 3), base64.b64decode(var['pos']))
    P = [Vector((pos[i * 3] / 1e4, -pos[i * 3 + 2] / 1e4, pos[i * 3 + 1] / 1e4)) for i in range(n)]   # -> Z up
    head = [i for i in range(n) if bones[ji[i * 4]] == 'head']
    hs = set(head)
    tris = [body[t:t + 3] for t in range(0, len(body), 3) if all(v in hs for v in body[t:t + 3])]
    return BVHTree.FromPolygons(P, tris), var


HEAD, VAR = load_head()
EYE = VAR['eye_L'][1]
C = Vector((0, -.038, EYE + .034))


def head_r(th, el):
    """distance from C to the head surface; th = azimuth (0 = front), el = elevation"""
    d = Vector((math.sin(th) * math.cos(el), -math.cos(th) * math.cos(el), math.sin(el)))
    hit = HEAD.ray_cast(C, d, .4)
    return hit[3] if hit[0] is not None else .07


def smooth_r(th, el):
    vals = [head_r(th + a, el + b) for a in (-.22, 0, .22) for b in (-.16, 0, .16)]
    return max(vals) * .55 + sum(vals) / len(vals) * .45


def band_el(th):
    """elevation of the lower edge: high on the forehead, low at the nape"""
    f = (1 - math.cos(th)) / 2        # 0 front .. 1 back
    keys = [(0, .27), (.25, .14), (.5, .06), (.75, -.20), (1, -.38)]
    for (a, va), (b, vb) in zip(keys, keys[1:]):
        if f <= b:
            return va + (vb - va) * (f - a) / (b - a)
    return keys[-1][1]


def surf(th, el, off):
    el = min(el, math.pi / 2 - .01)
    e0 = band_el(th)
    s = max(0, (el - e0) / (math.pi / 2 - e0))          # 0 at the edge, 1 at the crown
    r = smooth_r(th, el) + .010 + off + .014 * math.sin(math.pi * min(1, s * 1.15)) ** .8
    d = Vector((math.sin(th) * math.cos(el), -math.cos(th) * math.cos(el), math.sin(el)))
    p = C + d * r
    # crown: taller, leaning a little to the wearer's right and back
    lift = max(0, math.sin(el)) ** 2
    p.z += .030 * lift * (1 + .45 * math.sin(th))
    p.y += .008 * lift
    return p


def pheta():
    cloth = Part('cloth', 55)
    seg = 32

    def cc(c, k=.16):
        return lambda p: shade(c, grain(p, 70, k))
    # base cap
    rows = []
    for j in range(8):
        row = []
        for i in range(seg):
            th = TAU * i / seg
            e0 = band_el(th)
            row.append(surf(th, e0 + (math.pi / 2 - e0) * j / 7, 0))
        rows.append(row)
    ids = cloth.grid(rows, cc(SAFF_D))
    cloth.face(ids[-1], SAFF_D)
    cloth.lathe([(.040, -.004), (.026, .006), (.001, .009)], 10, cc(SAFF), at=surf(0, math.pi / 2, .006))
    # rolled rim where cloth meets the head
    rim = [surf(TAU * i / seg, band_el(TAU * i / seg) + .025, .002) for i in range(seg)]
    cloth.tube(rim, .0075, 7, cc(SAFF), closed=True)
    cloth.tube([surf(TAU * i / seg, band_el(TAU * i / seg) + .115, .0085) for i in range(seg)], .0026, 4, cc(JARI), closed=True)
    # wound layers: tilted bands crossing each other
    #          centre   tilt  phase  width  layer
    wraps = [(.24, .10, .3, .34, .002), (.37, .22, 1.9, .34, .005), (.47, .27, -1.3, .32, .008),
             (.62, .20, 2.9, .34, .006), (.74, .24, .9, .32, .009), (.93, .20, -2.2, .34, .007),
             (1.10, .17, 1.4, .34, .009), (1.30, .12, -.4, .30, .010)]
    prof = [(-.5, -.004), (-.30, .0085), (.02, .0040), (.30, .0100), (.5, -.003)]
    for k, (c0, tilt, ph, w, layer) in enumerate(wraps):
        rows = [[] for _ in prof]
        for i in range(seg):
            th = TAU * i / seg
            mid = c0 + tilt * math.sin(th + ph) + .03 * math.sin(3 * th + k)
            e0 = band_el(th)
            mid = e0 + mid * (1 - e0 / (math.pi / 2))
            for j, (u, h) in enumerate(prof):
                el = max(e0 + .015, mid + u * w)
                if el > math.pi / 2 - .05:                      # fold over the pole
                    el = math.pi / 2 - .05 - (el - (math.pi / 2 - .05)) * .1
                wr = noise.noise(Vector((th * 2.2, j * .9, k * 3.1))) * .0022
                rows[j].append(surf(th, el, layer + h + wr))
        tint = [1.0, 1.1, .93, 1.06][k % 4]

        def col(j, i, tint=tint):
            base = [SAFF_D, SAFF_L, SAFF_D, SAFF_L, SAFF_D][j]
            return shade(base, tint * grain(rows[j][i], 80, .12))
        cloth.grid(rows, pervert(col), flip=True)
        if k in (2, 4, 6):       # zari border along one edge
            cloth.tube([rows[3][i] * 1.0 for i in range(seg)], .0019, 4, cc(JARI), closed=True)

    # तुरा: pleated fan standing on the crown (wearer's right, towards the back)
    root = surf(math.radians(115), 1.02, .006)
    out = Vector((.55, .10, .83)).normalized()
    side = out.cross(Vector((0, -1, 0))).normalized()
    nrm = side.cross(out).normalized()
    n = 16
    ribs = []
    for i in range(n + 1):
        a = math.radians(-52 + 104 * i / n)
        d = out * math.cos(a) + side * math.sin(a)
        ln = .098 * (1 - .18 * abs(i / n - .5) * 2)
        z = .0075 if i % 2 else -.0075
        ribs.append([root + d * ln * f + nrm * z * f + out * -.012 * (f ** 3) * abs(math.sin(a)) for f in (0, .35, .68, .86, 1.0)])
    rows = [[r[j] for r in ribs] for j in range(5)]
    cloth.grid(rows, perface(lambda j, i: shade([SAFF, SAFF_L, SAFF_L, JARI][j], .9 if i % 2 else 1.06)), closed=False)
    cloth.ball(root + out * .006, .014, cc(JARI_D), 8, 5)

    # शेमला: the loose end down the back
    ctrl = [(.020, .030, 1.585), (.030, .082, 1.545), (.036, .092, 1.485), (.042, .082, 1.425),
            (.047, .097, 1.365), (.052, .128, 1.290), (.055, .136, 1.215), (.056, .139, 1.150)]   # (x, y back, z)
    ctrl = [Vector(p) for p in ctrl]

    def spline(t):
        t *= len(ctrl) - 1
        i = min(int(t), len(ctrl) - 2)
        f = t - i
        p0, p1, p2, p3 = ctrl[max(i - 1, 0)], ctrl[i], ctrl[i + 1], ctrl[min(i + 2, len(ctrl) - 1)]
        return .5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3)
    N, W = 16, 12
    rows = []
    for j in range(N + 1):
        t = j / N
        p = spline(t)
        width = .048 + .058 * t ** .7
        row = []
        for i in range(W + 1):
            u = i / W - .5
            pleat = math.cos(u * TAU * 3) * (.0075 * (1 - t * .45)) + .006 * math.sin(t * 7 + u * 4)
            row.append(p + Vector((u * width, pleat, .006 * math.sin(u * 5 + t * 9))))
        rows.append(row)

    def tail(j, i):
        t = j / N
        if i == 0 or i == W - 1 or .80 <= t < .84 or .90 <= t < .94:
            return shade(JARI, grain(rows[j][i], 90, .2))
        if .84 <= t < .90:
            return MAROON
        return shade(SAFF_L if i % 4 in (1, 2) else SAFF, grain(rows[j][i], 60, .14))
    cloth.grid(rows, perface(tail), closed=False)
    for i in range(0, W + 1):      # fringe
        a = rows[N][i]
        cloth.tube([a, a + Vector((0, .002, -.022))], [.0022, .001], 3, cc(JARI), cap=False)
    return [cloth]


# ---------- पूजा थाळी ----------
def flower(P, at, r, col, k=1.0):
    P.ball(at, r, lambda p: shade(col, grain(p, 220, .5)), 8, 4, (1, 1, .68), bump=.22 * k)


def thali():
    brass, matte = Part('brass', 55), Part('matte', 85)
    b = lambda p: shade(lin('#c9922c'), grain(p, 30, .16) * (1.12 if math.hypot(p.x, p.y) > .12 else 1))
    brass.lathe([(.001, -.008), (.105, -.008), (.122, -.003), (.142, .016), (.146, .020), (.139, .021), (.118, .002),
                 (.105, -.001), (.088, .001), (.084, -.001), (.001, -.001)], 28, b)
    for i in range(22):
        a = TAU * i / 22
        brass.ball((math.cos(a) * .1425, math.sin(a) * .1425, .0215), .0048, b, 4, 2)
    # निरांजन (brass lamp) with ghee and wick
    brass.lathe([(.020, 0), (.022, .004), (.008, .010), (.009, .018), (.022, .026), (.028, .040), (.023, .040), (.018, .032), (.001, .030)],
                16, b, at=(0, .062, -.001))
    matte.tube([(0, .062, .030), (0, .062, .046)], .0022, 5, lin('#efe6cc'))
    # हळद-कुंकू
    for x, y, c in ((-.066, .010, '#eeb70e'), (.066, .010, '#c3101c')):
        brass.lathe([(.016, 0), (.027, .012), (.030, .022), (.026, .022), (.022, .012)], 16, b, at=(x, y, 0))
        matte.lathe([(.025, .014), (.017, .024), (.007, .030), (.001, .031)], 14,
                    lambda p, c=c: shade(lin(c), grain(p, 250, .25)), at=(x, y, 0))
    # अक्षता
    for i in range(22):
        a, r = random.random() * TAU, math.sqrt(random.random()) * .026
        matte.ball((-.030 + math.cos(a) * r, -.062 + math.sin(a) * r, .002 + (.026 - r) * .5), .0046,
                   shade(lin('#f4ecd2'), random.uniform(.8, 1.05)), 4, 2, (1.6, .8, .7), rot('Z', random.random() * 3))
    # फुले
    for x, y, r, c in ((.040, -.064, .024, '#ff8f06'), (.082, -.034, .019, '#ffc412'), (.012, -.096, .018, '#ff7206'),
                       (.072, .060, .017, '#ffc412'), (-.090, -.040, .018, '#ff8f06')):
        flower(matte, (x, y, r * .55), r, lin(c))
    for i in range(5):           # जास्वंद
        a = TAU * i / 5
        M = rot('Z', a)
        pts = [Vector((0, 0, .008)), Vector((.022, -.012, .014)), Vector((.033, 0, .022)), Vector((.022, .012, .014))]
        ids = [matte.vert(M @ p + Vector((-.062, .058, 0))) for p in pts]
        matte.face(ids, lambda p: shade(lin('#c8141c'), grain(p, 90, .3)))
    matte.tube([(-.062, .058, .008), (-.052, .070, .034)], .0022, 5, lin('#f2c230'))
    # सुपारी, विड्याचे पान
    leaf = [(0, -.040), (.024, -.018), (.026, .008), (.012, .024), (0, .018), (-.012, .024), (-.026, .008), (-.024, -.018)]
    ids = [matte.vert((-.064 + x, -.030 + y * .9, .003 + abs(x) * .25)) for x, y in leaf]
    mid = matte.vert((-.064, -.030, .002))
    for i in range(len(ids)):
        matte.face([ids[i], ids[(i + 1) % len(ids)], mid], shade(lin('#2f7a22'), .85 + .3 * (i % 2)))
    matte.ball((-.064, -.028, .016), .013, lambda p: shade(lin('#7a431c'), grain(p, 160, .4)), 8, 6)
    # अगरबत्ती
    for dx in (-.007, .007):
        matte.tube([(.020 + dx, .085, .004), (.028 + dx * 2.4, .128, .105)], .0017, 4, lin('#3a241a'), cap=False)
        matte.ball((.028 + dx * 2.4, .128, .106), .0028, lin('#ff6a10'), 5, 3)
    return [brass, matte]


def flame():
    P = Part('flame', 60)
    P.lathe([(.0005, 0), (.0075, .006), (.0095, .014), (.0065, .026), (.0028, .037), (.0002, .048)], 10,
            lambda p: mix(lin('#fff2a8'), lin('#ff6a00'), p.z / .036))
    return [P]


export('prop_wear.glb', {'pheta': pheta(), 'thali': thali(), 'flame': flame()})
