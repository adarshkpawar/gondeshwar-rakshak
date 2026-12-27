# मंदिर परिसर: तोरण, तुळशी वृंदावन, दीपमाळ, पितळी घंटा, पाण्याची भांडी, फुलांची टोपली.
# Origins: toran = middle of the lintel (hangs down, faces -Y); ghanta = hanging point; the rest = ground centre.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop_lib import *
from mathutils import noise
from mathutils import Vector

reset()
MARI, MARI_Y, LEAF, LEAF_L = lin('#ff8303'), lin('#ffc20e'), lin('#2f7d1f'), lin('#58a62c')
BRASS, BRASS_L, COPPER = lin('#c0892c'), lin('#e6bb55'), lin('#b8603a')
STONE, STONE_D, STONE_L = lin('#5c5049'), lin('#3c332f'), lin('#7b6e63')


def flower(P, at, r, col, seg=6, rings=3):
    P.ball(at, r, lambda p: shade(col, grain(p, 130, .55)), seg, rings, (1, 1, .8), bump=.2)


def mango_leaf(P, top, length, width, lean, col):
    """folded pointed leaf hanging from `top`; faces -Y"""
    top = Vector(top)
    d = Vector((lean, 0, -1)).normalized()
    s = Vector((-d.z, 0, d.x))
    mids = [top + d * length * t + Vector((0, -.012 * math.sin(math.pi * t), 0)) for t in (0, .3, .62, 1)]
    w = [.06, .5, .42, 0]
    for k in (-1, 1):
        edge = [m + s * k * width * wi + Vector((0, .008 * (1 if wi else 0), 0)) for m, wi in zip(mids, w)]
        a = [P.vert(p) for p in mids]
        b = [P.vert(p) for p in edge]
        for i in range(3):
            q = [a[i], a[i + 1], b[i + 1], b[i]] if i < 2 else [a[i], a[i + 1], b[i]]
            P.face(q if k > 0 else q[::-1], shade(col, .85 if k > 0 else 1.15))


def toran(w, sag, drop):
    P = Part('matte', 85)
    rope = lambda t: Vector(((t - .5) * w, 0, -sag * 4 * t * (1 - t)))
    P.tube([rope(i / 12) for i in range(13)], .006, 4, lin('#d8c9a0'), cap=False)
    n = max(8, int(w / .095))
    for i in range(n):
        t = (i + .5) / n
        p = rope(t)
        mango_leaf(P, p + Vector((0, .006, 0)), random.uniform(.15, .19), .062, random.uniform(-.12, .12), LEAF if i % 2 else LEAF_L)
        flower(P, rope(i / n) + Vector((0, -.018, -.004)), .031, MARI if i % 3 else MARI_Y)
    flower(P, rope(1) + Vector((0, -.018, -.004)), .036, MARI)
    for s in (-1, 1):                      # end strings of झेंडू
        x = s * w / 2
        for k in range(int(drop / .055)):
            flower(P, (x + random.uniform(-.006, .006), -.015, -.052 - k * .052), .029, (MARI, MARI, MARI_Y)[k % 3])
        mango_leaf(P, (x, -.012, -drop - .02), .14, .06, s * .08, LEAF)
    return [P]


def square(P, profile, col):
    """square-plan lathe; profile r = half side"""
    P.lathe([(r * math.sqrt(2), z) for r, z in profile], 4, col, phase=math.pi / 4)


def tulsi():
    st, pl, fl = Part('matte', 30), Part('matte', 45), Part('flame', 60)
    OCHRE, CREAM, RED = lin('#d9a441'), lin('#efe2c2'), lin('#9c1f16')

    def paint(c):
        return lambda p: shade(c, grain(p, 14, .16) * (1 - max(0, .16 - p.z) * 1.6))
    # base steps, body, planter — every colour band gets its own solid so edges stay crisp
    for prof, c in ([[(.44, 0), (.44, .09), (.40, .10)], STONE], [[(.40, .10), (.40, .15), (.34, .165)], RED],
                    [[(.34, .165), (.345, .205), (.285, .225)], CREAM], [[(.285, .225), (.27, .70)], OCHRE],
                    [[(.27, .70), (.31, .725), (.31, .755), (.28, .765)], CREAM], [[(.28, .765), (.30, .80)], RED],
                    [[(.30, .80), (.39, .99), (.39, 1.01)], OCHRE], [[(.39, 1.01), (.405, 1.02), (.405, 1.065), (.335, 1.065)], CREAM],
                    [[(.335, 1.065), (.32, .99)], RED]):
        square(st, prof, paint(c))
    square(st, [(.32, 1.01), (.001, 1.02)], lin('#3a2418'))
    # corner posts and arched niche on all four faces
    for k in range(4):
        M = rot('Z', k * math.pi / 2)
        for s in (-1, 1):
            st.box(M @ Vector((s * .252, -.262, .46)), (.05, .05, .47), paint(CREAM), M)
        arch = [(-.095, .30), (-.095, .50), (-.070, .555), (0, .60), (.070, .555), (.095, .50), (.095, .30)]
        ids = [st.vert(M @ Vector((x, -.281, z))) for x, z in arch]
        st.face(ids, lin('#4a120c') if k == 0 else CREAM)
        st.tube([M @ Vector((x * 1.12, -.285, z + .008)) for x, z in arch], .012, 4, paint(RED), cap=False, up=M @ Vector((0, 1, 0)))
        if k:                                   # painted lotus on the side faces
            for j in range(8):
                a = TAU * j / 8
                pts = [(0, 0), (math.cos(a - .28) * .045, math.sin(a - .28) * .045), (math.cos(a) * .075, math.sin(a) * .075), (math.cos(a + .28) * .045, math.sin(a + .28) * .045)]
                st.face([st.vert(M @ Vector((x, -.284, .42 + z))) for x, z in pts], paint(RED))
        # leaf-shaped merlons
        for x, h in ((-.36, .13), (0, .085), (.36, .13)):
            pts = [(-.055, 0), (.055, 0), (.045, h * .55), (0, h), (-.045, h * .55)]
            f = [st.vert(M @ Vector((x + a * (.75 if x else 1), -.385, 1.06 + b))) for a, b in pts]
            st.face(f, paint(RED if x else OCHRE))
    # diya in the front niche
    st.lathe([(.001, .0), (.035, .004), (.055, .030), (.045, .032), (.001, .022)], 12, paint(lin('#b0582c')), at=(0, -.31, .30))
    st.box((0, -.30, .295), (.16, .06, .012), paint(CREAM))
    fl.lathe([(.001, 0), (.012, .010), (.014, .024), (.008, .045), (.001, .075)], 8, lambda p: mix(lin('#fff2a8'), lin('#ff6a00'), (p.z - .36) / .05), at=(0, -.325, .33))
    # तुळस: stems, small leaves, purple मंजिरी
    for s in range(13):
        a = s * 2.4
        lean = .05 + .15 * (s / 13)
        tip = Vector((math.cos(a) * lean * 1.35, math.sin(a) * lean * 1.35, 1.40 - .16 * (s / 13) + random.uniform(-.04, .04)))
        foot = Vector((math.cos(a) * .05, math.sin(a) * .05, 1.01))
        mid = foot.lerp(tip, .5) + Vector((-math.cos(a) * .03, -math.sin(a) * .03, .02))
        pl.tube([foot, mid, tip], [.008, .005, .0025], 4, lin('#4a3a1c'), cap=False)
        for k in range(18):
            t = .15 + .85 * k / 18
            p = foot.lerp(mid, t * 2) if t < .5 else mid.lerp(tip, t * 2 - 1)
            ang = k * 2.4 + s
            d = Vector((math.cos(ang), math.sin(ang), random.uniform(-.25, .35))).normalized()
            side = d.cross(Vector((0, 0, 1))).normalized() * .027
            ln = .075 * (1 - .35 * t)
            q = [p, p + d * ln * .55 + side, p + d * ln, p + d * ln * .55 - side]
            pl.face([pl.vert(v) for v in q], shade(LEAF if k % 3 else LEAF_L, random.uniform(.75, 1.2)))
        if s % 2 == 0:
            for k in range(4):
                pl.ball(tip + Vector((0, 0, .012 + k * .022)), .012 - k * .0016, lin('#6d3d78' if k % 2 else '#4f7a2e'), 4, 2)
    # रांगोळी
    for r0, r1, c, n in ((.50, .56, '#efe9dc', 32), (.56, .66, '#d63a6a', 16), (.66, .70, '#efe9dc', 32)):
        for i in range(n):
            a0, a1 = TAU * i / n, TAU * (i + 1) / n
            if n == 16:
                q = [(r0, a0), (r0, a1), (r1, (a0 + a1) / 2)]
            else:
                q = [(r0, a0), (r0, a1), (r1, a1), (r1, a0)]
            st.face([st.vert((math.cos(a) * r, math.sin(a) * r, .006)) for r, a in q][::-1], lin(c))
    return [st, pl, fl]


def deepmal():
    st, fl = Part('stone', 50), Part('flame', 75)

    def stone(c=STONE):
        return lambda p: shade(mix(c, STONE_L, max(0, noise.noise(Vector(p) * 2.3)) * .8), grain(p, 11, .28))
    square(st, [(.001, 0), (.82, 0), (.82, .22), (.64, .24), (.64, .46), (.52, .48), (.001, .48)], stone(STONE_D))
    N = 8
    st.lathe([(.50, .46), (.53, .56), (.40, .66), (.45, .78), (.37, .86)], N, stone(), phase=math.pi / N)
    z0, z1, r0, r1 = .86, 4.45, .34, .17
    prof = [(r0, z0)]
    rows = 6
    for k in range(rows):
        z = z0 + (z1 - z0) * (k + .62) / rows
        r = r0 + (r1 - r0) * (z - z0) / (z1 - z0)
        prof += [(r, z - .06), (r + .045, z - .045), (r + .045, z + .02), (r - .004, z + .04)]
    prof.append((r1, z1))
    st.lathe(prof, N, stone(), phase=math.pi / N)
    flames = []
    for k in range(rows):
        z = z0 + (z1 - z0) * (k + .62) / rows
        r = (r0 + (r1 - r0) * (z - z0) / (z1 - z0)) * math.cos(math.pi / N)
        for i in range(N):
            a = TAU * i / N + (k % 2) * math.pi / N * 0
            M = rot('Z', a)
            reach = .25 - k * .012
            # curved stone lamp bracket (हस्त)
            pts = [M @ Vector((r - .03, 0, z - .04)), M @ Vector((r + reach * .55, 0, z - .035)), M @ Vector((r + reach, 0, z + .045))]
            st.tube(pts, [.052, .038, .030], 4, stone(STONE_D if (i + k) % 3 == 0 else STONE))
            tip = pts[-1]
            st.lathe([(.022, -.01), (.062, .032), (.001, .022)], 6, stone(STONE_D), at=tip)
            if (i * 3 + k) % 4 == 0:
                flames.append(tip + Vector((0, 0, .03)))
    st.lathe([(.17, 4.45), (.28, 4.52), (.22, 4.58), (.30, 4.66), (.46, 4.80), (.47, 4.86), (.38, 4.85), (.24, 4.76), (.001, 4.74)], 16, stone())
    flames.append(Vector((0, 0, 4.78)))
    for n, p in enumerate(flames):
        s = 2.6 if n == len(flames) - 1 else 1
        fl.lathe([(.001, 0), (.018 * s, .014 * s), (.022 * s, .035 * s), (.012 * s, .068 * s), (.001, .11 * s)], 6,
                 lambda q, p=p, s=s: mix(lin('#ffe27a'), lin('#ff5a00'), (q.z - p.z) / (.08 * s)), at=p)
    return [st, fl]


def ghanta():
    P = Part('brass', 65)
    c = lambda p: shade(mix(BRASS, BRASS_L, noise.noise(Vector(p) * 9)), grain(p, 40, .15))
    for i in range(7):                                        # chain
        z = -.035 - i * .062
        M = rot('Z', (i % 2) * math.pi / 2)
        P.tube([M @ Vector((math.cos(TAU * k / 6) * .022, 0, math.sin(TAU * k / 6) * .042)) + Vector((0, 0, z)) for k in range(6)],
               .007, 4, c, closed=True, up=M @ Vector((0, 1, 0)))
    b = -.46
    P.lathe([(.035, b - .005), (.015, b), (.05, b - .035), (.032, b - .055), (.082, b - .075), (.112, b - .12), (.122, b - .19),
             (.135, b - .25), (.175, b - .30), (.180, b - .325), (.160, b - .33), (.125, b - .27), (.10, b - .14), (.001, b - .09)], 18, c)
    for dz, r in ((-.135, .1225), (-.255, .14), (-.30, .179)):
        P.tube([(math.cos(TAU * k / 18) * r, math.sin(TAU * k / 18) * r, b + dz) for k in range(18)], .0075, 4, c, closed=True)
    P.tube([(0, 0, b - .09), (0, 0, b - .37)], .008, 5, lin('#4a3a22'))
    P.ball((0, 0, b - .385), .032, c, 8, 6)
    return [P]


def water_pots():
    br, cu = Part('brass', 65), Part('brass', 65)

    def c(base):
        return lambda p: shade(base, grain(p, 16, .2))
    kalshi = [(.001, 0), (.075, 0), (.085, .025), (.13, .07), (.155, .14), (.148, .20), (.11, .255), (.062, .285),
              (.052, .33), (.062, .355), (.095, .375), (.098, .39), (.080, .392), (.05, .36), (.001, .33)]
    handa = [(.001, 0), (.12, 0), (.185, .05), (.215, .13), (.21, .21), (.17, .27), (.125, .29), (.12, .31), (.155, .34),
             (.158, .355), (.13, .355), (.105, .31), (.001, .27)]

    def put(P, prof, at, k, col, bands):
        P.lathe([(r * k, z * k) for r, z in prof], 18, c(col), at=at)
        for r, z in bands:
            P.tube([(at[0] + math.cos(TAU * i / 18) * r * k, at[1] + math.sin(TAU * i / 18) * r * k, at[2] + z * k) for i in range(18)], .006, 4, c(BRASS_L), closed=True)
    put(cu, handa, (0, 0, 0), 1.0, COPPER, [(.215, .13), (.208, .215)])
    put(br, kalshi, (0, 0, .30), .82, BRASS, [(.155, .14), (.149, .19)])
    put(br, kalshi, (.34, -.06, 0), 1.0, BRASS, [(.156, .15), (.113, .253)])
    put(cu, kalshi, (.14, -.30, 0), .62, COPPER, [(.155, .15)])
    return [br, cu]


def basket():
    m = Part('matte', 100)
    S = 12
    R = lambda z: .185 + .10 * (z / .2) ** .6
    cane = lambda k: (lambda p: shade(lin('#b98b45'), grain(p, 40, .35) * k))
    for ring in range(6):
        z = .018 + ring * .034
        path = []
        for i in range(S * 2):
            th = TAU * i / (S * 2)
            r = R(z) + .008 * math.cos(th * S / 2 + ring * math.pi)
            path.append((math.cos(th) * r, math.sin(th) * r, z))
        m.tube(path, .017, 4, cane(1.12 if ring % 2 else .9), closed=True, flat=1.0, up=(0, 0, 1))
    for i in range(S):
        th = TAU * i / S
        m.tube([(math.cos(th) * R(z), math.sin(th) * R(z), z) for z in (.002, .07, .14, .205)], .007, 4, cane(.7), cap=False)
    m.tube([(math.cos(TAU * i / 28) * .292, math.sin(TAU * i / 28) * .292, .215 + .006 * (i % 2)) for i in range(28)], .022, 5, cane(.95), closed=True)
    m.lathe([(.001, .012), (.19, .012), (.27, .19), (.001, .16)], 20, lin('#3d2a12'))
    for i in range(19):
        a = i * 2.39996
        r = .245 * math.sqrt((i + .5) / 19)
        flower(m, (math.cos(a) * r, math.sin(a) * r, .215 + .05 * (1 - (r / .245) ** 2) - (.02 if i % 3 == 0 else 0)), .050,
               (MARI, MARI_Y, MARI, lin('#e8361c'), lin('#f4f0e0'))[i % 5], 6, 3)
    # नारळ
    m.ball((.04, .03, .31), .085, lambda p: shade(lin('#7d4b22'), grain(p, 60, .55)), 10, 8, (1, 1, 1.18))
    for i in range(7):
        a = TAU * i / 7
        m.tube([(.04, .03, .405), (.04 + math.cos(a) * .02, .03 + math.sin(a) * .02, .455)], [.009, .001], 3, lin('#a8763c'), cap=False)
    for i in range(5):
        a = TAU * i / 5 + .5
        mango_leaf(m, (math.cos(a) * .26, math.sin(a) * .26, .235), .11, .055, .0, LEAF)
    return [m]


export('prop_decor.glb', {'toran': toran(1.2, .06, .34), 'tulsi': tulsi(),
                          'deepmal': deepmal(), 'ghanta': ghanta(), 'pani': water_pots(), 'topli': basket()})
