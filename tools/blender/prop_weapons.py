# गदा (brass + iron mace) and तलवार (curved talwar with disc-pommel hilt).
# Origin = middle of the grip, weapon points up (+Z here, +Y in the game).
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prop_lib import *
from mathutils import Vector

reset()
BRASS, BRASS_D, BRASS_L = lin('#b9842a'), lin('#5d3c12'), lin('#e6bb55')
IRON, RED, RED_D = lin('#3a3531'), lin('#8e1d16'), lin('#4e0e0b')
STEEL, STEEL_D, STEEL_L = lin('#b9c2c9'), lin('#5d656d'), lin('#eef3f7')


def tarnish(c, k=.22, s=40):
    return lambda p: shade(c, grain(p, s, k))


def ringband(P, z, r, h, col, seg=14):
    P.lathe([(r * .82, z - h / 2), (r, z - h / 4), (r, z + h / 4), (r * .82, z + h / 2)], seg, col)


def gada():
    brass, iron, cloth = Part('brass', 42), Part('iron', 40), Part('cloth', 60)
    # pommel
    brass.lathe([(.001, -.150), (.014, -.146), (.010, -.134), (.030, -.124), (.040, -.108), (.032, -.092), (.022, -.084), (.030, -.076), (.019, -.066)], 14, tarnish(BRASS))
    # iron core shaft
    iron.lathe([(.019, -.07), (.019, .10), (.0185, .22), (.022, .36)], 12, tarnish(IRON, .35))
    # wound red cloth on the grip (two-start spiral)
    for turn in (0, 1):
        path = []
        for i in range(49):
            t = i / 48
            a = t * TAU * 6 + turn * math.pi
            path.append((math.cos(a) * .0205, math.sin(a) * .0205, -.064 + t * .145))
        cloth.tube(path, .0052, 4, tarnish(RED if turn == 0 else RED_D, .3, 90), cap=False, flat=.8)
    for z, r in ((-.066, .029), (.086, .031), (.150, .026), (.285, .027)):
        ringband(brass, z, r, .018, tarnish(BRASS_L))
    # neck: stacked collars and a lotus cup that holds the head
    brass.lathe([(.022, .345), (.040, .356), (.028, .368), (.046, .382), (.034, .394)], 16, tarnish(BRASS))
    n = 12
    petal = lambda a, j: 1 + (.16 * abs(math.cos(a * n / 2)) ** .5 - .08 if j in (1, 2) else 0)
    brass.lathe([(.034, .390), (.056, .402), (.078, .428), (.070, .432)], 32, tarnish(BRASS_L), rfn=petal,
                zfn=lambda a, j: (abs(math.cos(a * n / 2)) ** 3 * .016 if j >= 2 else 0))
    # fluted head: eight rounded lobes, dark grooves
    cz, R, flutes, seg, rings = .522, .116, 8, 32, 10
    rows = []
    for j in range(rings + 1):
        ph = -math.pi / 2 * .9 + (math.pi * .9) * j / rings
        row = []
        for i in range(seg):
            a = TAU * i / seg
            lobe = abs(math.sin(a * flutes / 2)) ** .45
            r = R * math.cos(ph) * (.86 + .14 * lobe)
            row.append(Vector((math.cos(a) * r, math.sin(a) * r, cz + R * .98 * math.sin(ph))))
        rows.append(row)

    def headcol(p):
        a = math.atan2(p.y, p.x)
        lobe = abs(math.sin(a * flutes / 2)) ** .45
        return shade(mix(BRASS_D, mix(BRASS, BRASS_L, (p.z - cz) / R), lobe), grain(p, 28, .18))
    brass.grid(rows, headcol)
    # beaded equator band, rivets on top and bottom collars
    brass.tube([(math.cos(TAU * i / 24) * .1165, math.sin(TAU * i / 24) * .1165, cz) for i in range(24)], .0055, 4, tarnish(BRASS_L), closed=True)
    for i in range(8):
        a = TAU * (i + .5) / 8
        brass.ball((math.cos(a) * .121, math.sin(a) * .121, cz), .0095, tarnish(BRASS_L), 5, 3)
    ringband(brass, cz + R * .93, .056, .016, tarnish(BRASS_L), 24)
    ringband(brass, cz - R * .93, .056, .016, tarnish(BRASS_L), 24)
    # kalash finial
    brass.lathe([(.040, .628), (.058, .642), (.030, .654), (.020, .662), (.036, .680), (.038, .692), (.020, .706),
                 (.012, .712), (.024, .720), (.010, .730), (.009, .742), (.0005, .768)], 14, tarnish(BRASS_L, .12))
    return [brass, iron, cloth]


def talwar():
    steel, gold, cloth = Part('steel', 28), Part('gold', 40), Part('cloth', 60)
    z0, z1, N = .072, .93, 30

    def centre(t):
        return .175 * t ** 2.1 - .006 * math.sin(math.pi * t)

    def width(t):
        w = .053 - .010 * math.sin(math.pi * min(t / .9, 1))
        w += .011 * math.exp(-((t - .80) / .09) ** 2)          # yelman: the flare near the tip
        if t > .84:
            w *= max(0.0, 1 - ((t - .84) / .16) ** 1.7)
        return max(w, .0008)
    rows = []
    for j in range(N + 1):
        t = j / N
        cx, w, z = centre(t), width(t), z0 + (z1 - z0) * t
        th = .0062 * (1 - .65 * t)
        # edge (-x, convex side) -> flat -> fuller groove -> spine (+x)
        sec = [(-.5, 0), (-.18, th), (.08, th * .9), (.18, th * .45), (.28, th * .9), (.5, th * .75)]
        ring = [(u, v) for u, v in sec] + [(u, -v) for u, v in reversed(sec[1:])]
        rows.append([Vector((cx + u * w, v, z)) for u, v in ring])
    SEC = 11
    cols = [STEEL_L, STEEL, STEEL, STEEL_D, STEEL_D, shade(STEEL_D, 1.3), STEEL_D, STEEL_D, STEEL, STEEL, STEEL_L]
    steel.grid(rows, perface(lambda j, i: shade(cols[i % SEC], grain(rows[j][i] * Vector((3, 1, 1)), 30, .14))), flip=False)
    # hilt ----------------------------------------------------------------
    g = tarnish(BRASS_L, .2, 60)
    # disc pommel with raised boss
    gold.lathe([(.001, -.112), (.008, -.111), (.010, -.102), (.026, -.098), (.049, -.089), (.050, -.082), (.040, -.079), (.014, -.072), (.016, -.064)], 24, g)
    for i in range(12):
        a = TAU * i / 12
        gold.ball((math.cos(a) * .044, math.sin(a) * .044, -.078), .0042, tarnish(STEEL_L, .1), 5, 3)
    # swelling grip with bound leather
    cloth.lathe([(.0150, -.066), (.0175, -.035), (.0205, -.004), (.0178, .028), (.0158, .052)], 14, tarnish(RED_D, .4, 120))
    path = [(math.cos(i / 60 * TAU * 6) * (.0158 + .0047 * math.sin(math.pi * i / 60)),
             math.sin(i / 60 * TAU * 6) * (.0158 + .0047 * math.sin(math.pi * i / 60)), -.064 + i / 60 * .114) for i in range(61)]
    gold.tube(path, .0017, 4, g, cap=False)
    for z, r in ((-.064, .020), (.052, .021)):
        ringband(gold, z, r, .012, g, 16)
    # crossguard: quillons with bud ends
    gold.tube([(-.070, 0, .058), (-.040, 0, .068), (0, 0, .072), (.040, 0, .068), (.070, 0, .058)], [.0065, .009, .014, .009, .0065], 8, g, flat=1.0)
    for s in (-1, 1):
        gold.ball((s * .074, 0, .056), .0105, g, 8, 5)
    # langets climbing the blade
    for s in (-1, 1):
        for y in (.0075, -.0075):
            pts = [(-.022, y, .072), (.022, y, .072), (.005, y * .8, .155), (-.005, y * .8, .155)]
            ids = [gold.vert(p) for p in pts]
            gold.face(ids if y < 0 else ids[::-1], g)
    # knuckle bow on the edge side, curving down to the pommel
    bow = [(-.052, 0, .064), (-.078, 0, .032), (-.082, 0, -.012), (-.070, 0, -.060), (-.046, 0, -.084)]
    gold.tube(bow, [.0058, .0050, .0062, .0050, .0058], 8, g)
    gold.ball((-.082, 0, -.012), .0085, g, 8, 5)
    return [steel, gold, cloth]


export('prop_weapons.glb', {'gada': gada(), 'talwar': talwar()})
