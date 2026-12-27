# खेळातील वस्तू: उकडीचा मोदक, दिवा, आणि सुवर्ण कलशाचे चार तुकडे (पाया, कुंभ, मान, टोक).
# Pickups are modelled at their in-game (oversized) pickup scale, centred on the origin.
# Kalash pieces are centred on z=0; 'PIECE_H' below = their stacked heights (see src/props.js).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop_lib import *
from mathutils import Vector

reset()
GOLD, GOLD_D, GOLD_L = lin('#e8a92a'), lin('#8a5608'), lin('#ffd866')
BRASS, BRASS_L = lin('#b9842a'), lin('#e6bb55')
RICE, RICE_D = lin('#fbf3df'), lin('#d9c9a2')
RUBY, EMERALD = lin('#b50f22'), lin('#0f7a3a')


def modak():
    m, leaf = Part('matte', 45), Part('matte', 75)
    n = 11                                                     # कळ्या (pleats)
    prof = [(.001, -.17), (.12, -.172), (.21, -.135), (.255, -.06), (.252, .015), (.215, .085),
            (.160, .140), (.102, .190), (.060, .240), (.030, .290), (.014, .325), (.001, .345)]
    depth = [0, 0, .02, .05, .09, .13, .17, .20, .22, .20, .12, 0]
    seg = n * 4

    def pleat(a, j):
        u = ((a - .08 * j) / TAU * n) % 1                      # twisted towards the tip
        ridge = abs(u - .5) * 2                                # sharp crease, rounded petal
        return 1 + depth[j] * (ridge ** 2.2 - .35)
    rows = []
    for j, (r, z) in enumerate(prof):
        rows.append([Vector((math.cos(TAU * i / seg) * r * pleat(TAU * i / seg, j), math.sin(TAU * i / seg) * r * pleat(TAU * i / seg, j), z)) for i in range(seg)])

    def col(j, i):
        r = prof[j][0]
        k = math.hypot(rows[j][i].x, rows[j][i].y) / max(r, .02)
        return shade(mix(RICE_D, RICE, (k - .93) * 8 + (.3 if depth[j] < .03 else 0)), grain(rows[j][i], 30, .05))
    m.grid(rows, pervert(col))
    # केशर काड्या
    for a in (.4, .9, 1.5):
        m.tube([(math.cos(a) * .06, math.sin(a) * .06 - .02, .262), (math.cos(a) * .035 + .02, math.sin(a) * .035 - .02, .292)], .005, 4, lin('#d8540a'))
    # केळीचे पान
    seg = 24
    rim = []
    for i in range(seg):
        a = TAU * i / seg
        r = .34 * (1 - .36 * abs(math.sin(a)) ** 1.5) * (1 + (.14 * max(0, math.cos(a)) ** 8))
        rim.append(Vector((math.cos(a) * r * 1.14, math.sin(a) * r, -.165 + .05 * (math.cos(a) ** 2) + (.008 if i % 2 else -.004))))
    mid = [Vector((p.x * .55, p.y * .55, -.182 + .012 * (p.x ** 2) * 10)) for p in rim]
    ids = leaf.grid([mid, rim], pervert(lambda j, i: shade(lin('#3c8a24'), (1.25 if j else .85) * (1.12 if i % 2 else .9))))
    leaf.face(ids[0], lin('#2f7a1e'))
    leaf.tube([(-.34, 0, -.13), (-.2, 0, -.17), (.36, 0, -.11)], .006, 4, lin('#a9c95a'))
    return [m, leaf]


def diya():
    clay, brass, wick, flame = Part('clay', 50), Part('brass', 40), Part('matte', 80), Part('flame', 60)

    def spout(a, j):                     # pinched lip towards +x
        k = max(0, math.cos(a)) ** 14
        return 1 + [0, 0, .06, .22, .46, .50, .42, .30][j] * k
    prof = [(.001, -.10), (.11, -.10), (.20, -.055), (.262, .012), (.292, .062), (.262, .072), (.225, .038), (.001, .002)]
    clay.lathe(prof, 32, lambda p: shade(lin('#b0582c') if p.z < .05 or math.hypot(p.x, p.y) < .255 else lin('#d07a3e'), grain(p, 14, .18)),
               rfn=spout, zfn=lambda a, j: (.028 * max(0, math.cos(a)) ** 14 if j in (3, 4, 5) else 0))
    # तेल
    clay.lathe([(.228, .036), (.12, .040), (.001, .041)], 32, lambda p: shade(lin('#5a3408'), grain(p, 12, .2)))
    # पांढरे ठिपके व लाल पट्टा
    for i in range(20):
        a = TAU * (i + .5) / 20
        wick.ball((math.cos(a) * .266, math.sin(a) * .266, .016), .014, lin('#f4e6c4' if i % 2 else '#8c1a12'), 6, 3, (1, 1, 1))
    # पितळी बैठक
    brass.lathe([(.001, -.19), (.16, -.19), (.17, -.168), (.09, -.150), (.065, -.125), (.115, -.098), (.001, -.095)], 24,
                lambda p: shade(BRASS, grain(p, 20, .2)))
    wick.tube([(.14, 0, .042), (.25, 0, .062), (.345, 0, .092)], [.018, .017, .012], 6, lambda p: lin('#2a1a10') if p.x > .32 else lin('#efe6cc'))
    flame.lathe([(.001, 0), (.040, .026), (.052, .066), (.040, .118), (.020, .170), (.001, .245)], 12,
                lambda p: mix(lin('#fff4b0'), lin('#ff5a00'), (p.z - .12) / .14), at=(.35, 0, .085))
    return [clay, brass, wick, flame]


# ---------- कलश ----------
def g(k=.1, s=9):
    return lambda p: shade(GOLD, grain(p, s, k))


def gl(p):
    return shade(GOLD_L, grain(p, 9, .06))


def gems(P, n, r, z, size, phase=0.0):
    for i in range(n):
        a = TAU * i / n + phase
        P.ball((math.cos(a) * r, math.sin(a) * r, z), size, RUBY if i % 2 else EMERALD, 6, 3, (1, 1, 1.25))


def beads(P, n, r, z, size):
    for i in range(n):
        a = TAU * i / n
        P.ball((math.cos(a) * r, math.sin(a) * r, z), size * 1.12, gl, 4, 2)


def petals(P, n, r0, r1, z0, z1, width, col, flare=.04, phase=0.0):
    """ring of lotus petals from radius r0 at z0 out to r1 at z1"""
    for i in range(n):
        a = TAU * i / n + phase
        rows = []
        for t in (0, .4, .75, 1.0):
            r = r0 + (r1 - r0) * t + flare * math.sin(math.pi * t)
            z = z0 + (z1 - z0) * t
            w = width * (.55 + .75 * math.sin(math.pi * min(1, t * .85))) * (1 - t ** 3)
            row = []
            for u in (-1, 0, 1):
                aa = a + u * w / 2
                rr = r + (.022 if u == 0 else -.006)
                row.append(Vector((math.cos(aa) * rr, math.sin(aa) * rr, z)))
            rows.append(row)
        P.grid(rows, col, closed=False)


def base():          # पाया: stepped lotus plinth, height .56
    P, s = Part('gold', 62), Part('matte', 80)
    P.lathe([(.001, -.28), (.56, -.28), (.57, -.235), (.53, -.215), (.53, -.175), (.46, -.165), (.44, -.12), (.34, -.11),
             (.27, -.01), (.245, .09), (.27, .17), (.33, .20), (.335, .25), (.29, .28), (.001, .28)], 32, g())
    petals(P, 14, .40, .60, -.02, -.155, TAU / 14 * 1.02, gl, .02)
    petals(P, 14, .26, .44, .05, .19, TAU / 14 * .95, g(.14), .02, TAU / 28)
    beads(P, 24, .545, -.20, .020)
    gems(s, 12, .332, .225, .026)
    return [P, s]


def pot():           # कुंभ: the big belly, height .84
    P, s = Part('gold', 62), Part('matte', 80)
    prof = [(.001, -.42), (.27, -.42), (.30, -.385), (.27, -.365), (.38, -.32), (.485, -.235), (.545, -.12), (.56, -.005),
            (.54, .11), (.475, .225), (.37, .31), (.255, .355), (.215, .37), (.255, .39), (.255, .42), (.001, .42)]
    seg = 28
    P.lathe(prof, seg, lambda p: shade(mix(GOLD_D, GOLD, .75 + (p.z + .42) * .5), grain(p, 6, .1)))
    for z, r in ((-.06, .564), (.045, .556), (.31, .372), (-.30, .405)):
        P.tube([(math.cos(TAU * i / seg) * r, math.sin(TAU * i / seg) * r, z) for i in range(seg)], .018, 5, gl, closed=True)
    beads(P, 28, .567, -.008, .019)
    for i in range(8):          # कीर्तिमुख-सारखी पदके
        a = TAU * i / 8
        d = Vector((math.cos(a), math.sin(a), 0))
        c = d * .535 + Vector((0, 0, .12))
        M = rot('Z', a) @ rot('Y', -.35)
        P.ball(c, .062, gl, 8, 4, (.35, 1, 1.15), M)
        s.ball(c + d * .02, .030, RUBY if i % 2 else EMERALD, 8, 5, (.6, 1, 1.2), M)
    petals(P, 14, .30, .545, -.385, -.17, TAU / 14, g(.2), .045)
    petals(P, 12, .25, .46, .385, .245, TAU / 12 * .9, g(.2), .02)
    return [P, s]


def neck():          # मान: ringed neck with flared amalaka collar, height .54
    P, s = Part('gold', 55), Part('matte', 80)
    P.lathe([(.001, -.27), (.25, -.27), (.265, -.23), (.19, -.21), (.165, -.14), (.175, -.08), (.215, -.065), (.175, -.045)], 24, g())
    n = 16
    rows = []
    for j, (r, z) in enumerate([(.20, -.045), (.34, -.025), (.375, .025), (.34, .075), (.20, .095)]):
        rows.append([Vector((math.cos(TAU * i / (n * 3)) * r * (.88 + .12 * abs(math.sin(TAU * i / (n * 3) * n / 2)) ** .6),
                             math.sin(TAU * i / (n * 3)) * r * (.88 + .12 * abs(math.sin(TAU * i / (n * 3) * n / 2)) ** .6), z)) for i in range(n * 3)])
    P.grid(rows, lambda p: shade(mix(GOLD_D, GOLD_L, (math.hypot(p.x, p.y) - .30) * 14), grain(p, 8, .08)))
    P.lathe([(.20, .095), (.15, .11), (.14, .16), (.185, .19), (.29, .23), (.31, .255), (.27, .27), (.001, .27)], 24, gl)
    beads(P, 16, .306, .247, .019)
    beads(P, 14, .258, -.245, .020)
    gems(s, 8, .148, .135, .022)
    return [P, s]


def tip():           # टोक: बीजपूरक finial, height .74
    P, s = Part('gold', 62), Part('matte', 80)
    P.lathe([(.001, -.37), (.245, -.37), (.255, -.33), (.16, -.305), (.12, -.27), (.175, -.235), (.235, -.165), (.242, -.10),
             (.20, -.03), (.125, .025), (.085, .045), (.155, .075), (.16, .10), (.08, .125), (.06, .15), (.10, .19), (.108, .23),
             (.07, .28), (.03, .32), (.001, .37)], 24, g())
    petals(P, 10, .14, .262, -.29, -.135, TAU / 10, gl, .022)
    beads(P, 14, .248, -.335, .018)
    gems(s, 8, .158, .088, .018)
    return [P, s]


export('prop_pickups.glb', {'modak': modak(), 'diya': diya(), 'kalash0': base(), 'kalash1': pot(), 'kalash2': neck(), 'kalash3': tip()})
