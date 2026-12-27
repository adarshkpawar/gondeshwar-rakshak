"""मूर्ती: गणेश, विष्णू, सूर्य (सात घोड्यांचा रथ), पार्वती, आणि नंदी.
वापर: blender -b --factory-startup -P tools/blender/murtis.py -- [preview-folder] [ganesh vishnu ...]
मॉडेल +z = दर्शनी बाजू, +x = पाहणाऱ्याच्या उजवीकडे (मूर्तीचा डावा हात). origin जमिनीवर मध्यभागी.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = os.path.join(HERE, '..', '..', 'assets', 'models')

ROCK, ROCK2, BASALT = '#4a4240', '#5d5250', '#46424c'
GOLD, GOLD2, BRASS = '#dfa93c', '#f0c558', '#b8862b'
WHITE, BLACK, RED, KUMKUM = '#efeade', '#0e0c0e', '#a5141d', '#c4121d'
YELLOW, ORANGE, GREEN, PINK, LOTUS2 = '#e6ab1c', '#ec6a0c', '#12603a', '#d8607c', '#f09ab0'
SINDOOR, SINDOOR2 = '#dc4f12', '#ef7a2c'


class M:
    """material नुसार भाग गोळा करणे"""
    def __init__(self):
        self.d = {}

    def add(self, mat, *parts):
        for p in parts:
            if isinstance(p, list) and p and isinstance(p[0], list):
                self.add(mat, *p)
            else:
                self.d.setdefault(mat, []).append(p)


def aim(a, b):
    """+y अक्ष a->b दिशेला नेणारे euler"""
    d = Vector((b[0] - a[0], b[1] - a[1], b[2] - a[2]))
    return tuple(Vector((0, 1, 0)).rotation_difference(d).to_euler('XYZ'))


def stem(a, b, r, color, sides=6):
    return tube([a, b], r, color, sides=sides, n=2)


# ---------- सामायिक: पीठ, प्रभावळ ----------
def pedestal(m, w, d, h, color=ROCK, petal=ROCK2):
    m.add('stone', box((0, h * 0.14, 0), (w * 1.1, h * 0.28, d * 1.1), color))
    m.add('stone', box((0, h * 0.38, 0), (w, h * 0.2, d), petal))
    rx, rz = w * 0.46, d * 0.46
    rr = max(rx, rz)
    m.add('stone', petal_ring(h * 0.47, rr, h * 0.36, rr * 0.33, petal, n=22, lean=0.45, sx=rx / rr, sz=rz / rr))
    m.add('stone', lathe([(rr * 0.9, h * 0.47), (rr * 0.82, h * 0.7), (rr * 0.98, h * 0.84), (rr * 0.98, h)], color, seg=36, sx=rx / rr, sz=rz / rr))


def prabhaval(m, half, spring, top, base, z=-0.17, color=GOLD, back=ROCK, flames=19):
    path = [(-half * 0.95, base, z), (-half, (base + spring) / 2, z), (-half, spring, z), (-half * 0.74, spring + (top - spring) * 0.66, z),
            (0, top, z), (half * 0.74, spring + (top - spring) * 0.66, z), (half, spring, z), (half, (base + spring) / 2, z), (half * 0.95, base, z)]
    m.add('gold', tube(path, 0.022, color, sides=6, n=44))
    inner = [(x * 0.89, y if y <= base + 0.01 else y - (y - base) * 0.055, zz) for x, y, zz in path]
    m.add('gold', tube(inner, 0.01, color, sides=4, n=36))
    o = spline([(x, y) for x, y, _ in path], 30)
    m.add('stone', plate(o, 0.035, back, c=(0, 0, z - 0.035)))
    P = spline(path, flames + 2)[1:-1]
    mid = np.array((0, (base + spring) / 2, z))
    for p in P:
        d = p - mid
        d[2] = 0
        d /= np.linalg.norm(d)
        a = math.atan2(-d[0], d[1])
        leaf = plate([(-0.028, 0), (0.028, 0), (0.033, 0.03), (0.004, 0.085), (-0.008, 0.05), (-0.03, 0.03)], 0.012, color, bulge=0.012)
        m.add('gold', xform(leaf, rot=(0, 0, a), move=tuple(p + d * 0.012)))
    y = top + 0.035   # शिखरावर कमळचक्र आणि कलश
    for i in range(12):
        a = TAU * i / 12
        q = plate([(-0.018, 0.025), (0.018, 0.025), (0.02, 0.055), (0, 0.085), (-0.02, 0.055)], 0.012, color, bulge=0.008)
        m.add('gold', xform(q, rot=(0, 0, a), move=(0, y, z + 0.012)))
    m.add('gold', ellipsoid((0, y, z + 0.022), (0.042, 0.042, 0.022), GOLD2, seg=12, rings=8),
          lathe([(0.012, 0.07), (0.032, 0.095), (0.012, 0.118), (0.022, 0.13), (0.002, 0.165)], color, c=(0, y, z), seg=10))
    m.add('paint', ellipsoid((0, y, z + 0.044), (0.014, 0.014, 0.008), RED, seg=8, rings=5))


# ---------- चेहरा, हात, दागिने ----------
def face(m, c, s, skin, lips=RED, eye_open=0.62):
    """c: डोक्याचा केंद्र, s: डोक्याची अर्धरुंदी"""
    x0, y0, z0 = c
    zf = z0 + s * 0.93
    for k in (-1, 1):
        ex, ey = x0 + k * s * 0.4, y0 + s * 0.06
        m.add('paint', ellipsoid((ex, ey, zf - s * 0.07), (s * 0.24, s * 0.115 * eye_open / 0.62, s * 0.09), WHITE, rot=(0, k * 0.32, k * 0.12), seg=12, rings=7))
        m.add('paint', ellipsoid((ex, ey - s * 0.008, zf + s * 0.014), (s * 0.075, s * 0.075 * eye_open / 0.62, s * 0.03), BLACK, seg=8, rings=5))
        m.add('stone', tube([(x0 + k * s * 0.14, ey + s * 0.02, zf - 0.002), (ex, ey + s * 0.135, zf + s * 0.012), (x0 + k * s * 0.68, ey + s * 0.05, zf - s * 0.16)], s * 0.035, skin, sides=5))
        m.add('paint', tube([(x0 + k * s * 0.09, ey + s * 0.19, zf), (ex, ey + s * 0.33, zf - s * 0.02), (x0 + k * s * 0.73, ey + s * 0.19, zf - s * 0.24)], [s * 0.03, s * 0.028, s * 0.012], BLACK, sides=4))
    m.add('stone', tube([(x0, y0 + s * 0.14, zf - s * 0.05), (x0, y0 - s * 0.14, zf + s * 0.1), (x0, y0 - s * 0.26, zf + s * 0.13)], [s * 0.06, s * 0.09, s * 0.12], skin, sides=8),
          *[ellipsoid((x0 + k * s * 0.1, y0 - s * 0.27, zf + s * 0.06), (s * 0.08, s * 0.065, s * 0.08), skin, seg=8, rings=5) for k in (-1, 1)])
    u = s * 0.028
    m.add('paint', tube([(x0 - s * 0.23, y0 - s * 0.43 + u, zf - s * 0.1), (x0 - s * 0.08, y0 - s * 0.42, zf), (x0, y0 - s * 0.44, zf - s * 0.005), (x0 + s * 0.08, y0 - s * 0.42, zf), (x0 + s * 0.23, y0 - s * 0.43 + u, zf - s * 0.1)], [s * 0.015, s * 0.045, s * 0.04, s * 0.045, s * 0.015], lips, sides=6),
          tube([(x0 - s * 0.18, y0 - s * 0.48, zf - s * 0.09), (x0, y0 - s * 0.535, zf - s * 0.01), (x0 + s * 0.18, y0 - s * 0.48, zf - s * 0.09)], [s * 0.015, s * 0.06, s * 0.015], lips, sides=6))


def head(m, c, s, skin, **kw):
    x, y, z = c
    m.add('stone', fuse([ellipsoid((x, y + s * 0.1, z - s * 0.05), (s, s * 1.12, s * 0.98), skin, seg=18, rings=12),
                         ellipsoid((x, y - s * 0.35, z + s * 0.1), (s * 0.76, s * 0.7, s * 0.78), skin),
                         ellipsoid((x, y - s * 0.78, z + s * 0.48), (s * 0.28, s * 0.22, s * 0.28), skin)],
                        voxel=s * 0.1, tris=700, smooth=3))
    face(m, c, s, skin, **kw)
    for k in (-1, 1):   # लांब कान + कुंडले
        m.add('stone', ellipsoid((x + k * s * 1.0, y - s * 0.1, z - s * 0.05), (s * 0.13, s * 0.42, s * 0.2), skin, seg=8, rings=6))
        m.add('gold', torus((x + k * s * 1.07, y - s * 0.7, z + s * 0.08), s * 0.24, s * 0.07, GOLD, rot=(0, k * 0.45, 0), seg=14, sides=5),
              ellipsoid((x + k * s * 1.07, y - s * 0.95, z + s * 0.1), (s * 0.09, s * 0.11, s * 0.09), GOLD, seg=8, rings=5))


def hand(m, wrist, color, up, palm=(0, 0, 1), k=1, curl=0.0, s=1.0):
    """मनगटापासून हात. up: बोटांची दिशा, palm: तळहाताचा normal, k: अंगठ्याची बाजू, curl: मूठ 0..1"""
    w = np.array(wrist, float)
    u = np.array(up, float)
    u /= np.linalg.norm(u)
    n = np.array(palm, float)
    n -= u * np.dot(n, u)
    n /= np.linalg.norm(n)
    t = np.cross(u, n) * k

    def P(a, b, c):
        return tuple(w + (t * a + u * b + n * c) * s)
    m.add('stone', tube([P(0, -0.005, 0), P(0, 0.035, 0), P(0, 0.06, 0)], [0.025 * s, 0.034 * s, 0.032 * s], color, sides=8, flat=0.5, up=tuple(n)))
    for a, ln in ((-0.024, 0.046), (-0.008, 0.056), (0.008, 0.055), (0.023, 0.048)):
        tip = P(a * 1.1, 0.062 + ln * (1 - curl * 0.75), curl * 0.055)
        midp = P(a * 1.05, 0.062 + ln * 0.55 * (1 - curl * 0.2), curl * 0.022)
        m.add('stone', tube([P(a, 0.052, 0), midp, tip], [0.0095 * s, 0.0088 * s, 0.007 * s], color, sides=5, n=5))
    m.add('stone', tube([P(0.022, 0.012, 0), P(0.048, 0.04, curl * 0.025 + 0.008), P(0.05 - curl * 0.035, 0.07, curl * 0.055 + 0.01)], [0.014 * s, 0.01 * s, 0.008 * s], color, sides=5, n=5))


def bangle(m, p, q, f, r, color=GOLD, thick=0.008):
    """p->q रेषेवर f ठिकाणी कडे"""
    c = tuple(p[i] + (q[i] - p[i]) * f for i in range(3))
    t = torus((0, 0, 0), r, thick, color, rot=(math.pi / 2, 0, 0), seg=14, sides=5)
    m.add('gold', xform(t, rot=aim(p, q), move=c))


def arm_jewels(m, sh, el, wr):
    bangle(m, el, wr, 0.82, 0.032)
    bangle(m, el, wr, 0.9, 0.03, thick=0.006)
    bangle(m, sh, el, 0.55, 0.048, thick=0.012)


def arm_flesh(sh, el, wr, skin, k=1.0):
    return [tube([sh, el], [0.058 * k, 0.038 * k], skin), tube([el, wr], [0.04 * k, 0.026 * k], skin), ellipsoid(sh, (0.064 * k, 0.062 * k, 0.062 * k), skin)]


def neckline(m, c, w, drop, z, r, color=GOLD, pendant=True):
    x, y = c
    path = [(x - w, y, z - 0.03), (x - w * 0.7, y - drop * 0.62, z + 0.008), (x, y - drop, z + 0.02), (x + w * 0.7, y - drop * 0.62, z + 0.008), (x + w, y, z - 0.03)]
    m.add('gold', tube(path, r, color, sides=5, n=20))
    if pendant:
        m.add('gold', ellipsoid((x, y - drop - r * 2.4, z + 0.024), (r * 2.2, r * 2.8, r * 1.2), color, seg=10, rings=6))
        m.add('paint', ellipsoid((x, y - drop - r * 2.4, z + 0.024 + r * 1.3), (r, r * 1.2, r * 0.6), RED, seg=8, rings=5))


def crown(m, c, r, h, tiers=4, color=GOLD):
    x, y, z = c
    prof = [(r * 1.04, 0), (r * 1.12, h * 0.07), (r * 0.98, h * 0.12)]
    for i in range(tiers):
        t = i / tiers
        rr = r * (0.95 - 0.55 * t)
        yy = h * (0.12 + 0.7 * t)
        prof += [(rr, yy + h * 0.02), (rr * 0.82, yy + h * 0.55 / tiers), (rr * 0.98, yy + h * 0.68 / tiers)]
    prof += [(r * 0.26, h * 0.84), (r * 0.36, h * 0.89), (r * 0.18, h * 0.94), (r * 0.08, h * 1.02), (0.002, h * 1.08)]
    m.add('gold', lathe(prof, color, c=c, seg=20))
    m.add('gold', xform(torus((0, 0, 0), r * 1.11, h * 0.035, GOLD2, seg=20, sides=5), rot=(math.pi / 2, 0, 0), move=(x, y + h * 0.075, z)))
    for i in range(5):   # पुढचे पान-अलंकार
        a = (i - 2) * 0.55
        q = plate([(-r * 0.22, 0), (r * 0.22, 0), (r * 0.16, h * 0.1), (0, h * (0.24 if i == 2 else 0.17)), (-r * 0.16, h * 0.1)], 0.008, GOLD2, bulge=0.006)
        m.add('gold', xform(xform(q, rot=(-0.12, 0, 0), move=(0, 0, r * 1.1)), rot=(0, a, 0), move=(x, y + h * 0.09, z)))
    for i, a in enumerate((-0.55, 0, 0.55)):
        m.add('paint', ellipsoid((x + math.sin(a) * r * 1.22, y + h * 0.075, z + math.cos(a) * r * 1.22), (r * 0.11, h * 0.03, r * 0.06), RED if i == 1 else GREEN, seg=8, rings=5))


def lotus(m, c, s, color=PINK, tilt=0.0):
    out = petal_ring(0, s * 0.3, s * 1.0, s * 0.7, color, n=8, lean=0.55, depth=0.006) + petal_ring(0.004, s * 0.14, s * 0.9, s * 0.55, LOTUS2 if color == PINK else color, n=6, lean=0.22, depth=0.005)
    out.append(ellipsoid((0, s * 0.15, 0), (s * 0.34, s * 0.3, s * 0.34), YELLOW, seg=10, rings=6))
    for p in out:
        m.add('paint', xform(xform(p, rot=(tilt, 0, 0)), move=c))


def toes(m, a, b, color, r=0.038):
    """पाऊल a (घोटा) -> b (पुढचे टोक)"""
    m.add('stone', tube([a, b], [r, r * 0.8], color, sides=8, flat=0.7, up=(0, 1, 0)))
    d = np.array(b) - np.array(a)
    d /= np.linalg.norm(d)
    side = np.cross((0, 1, 0), d)
    for k in (-1.3, -0.45, 0.4, 1.2):
        p = np.array(b) + side * k * r * 0.5 + d * r * 0.5
        m.add('stone', ellipsoid(tuple(p), (r * 0.26, r * 0.24, r * 0.4), color, rot=(0, math.atan2(d[0], d[2]), 0), seg=7, rings=5))


def skirt(m, hip, foot_y, w_hip, w_foot, color, border=GOLD, cx_foot=0.0):
    """धोतर/साडी: कंबरेपासून घोट्यापर्यंत, पुढे निऱ्या"""
    x, y, z = hip
    n, seg = 9, 36
    V = []
    for i in range(n):
        t = i / (n - 1)
        yy = y + (foot_y - y) * t
        cx = x + (cx_foot - x) * t
        rx = w_hip + (w_foot - w_hip) * t - math.sin(t * math.pi) * 0.012
        for j in range(seg):
            a = TAU * j / seg
            rip = 1 + 0.055 * t * math.sin(a * 12)
            front = max(0.0, math.sin(a)) ** 14   # पुढच्या निऱ्या फुगलेल्या
            pleat = 0.02 * front * min(1, t * 3) * (1 + math.cos(a * 36)) / 2
            V.append((cx + math.cos(a) * rx * rip, yy, z + math.sin(a) * rx * 0.76 * rip + pleat))
    F = grid_faces(n, seg)
    F.append(tuple(range(seg))[::-1])
    F.append(tuple(range((n - 1) * seg, n * seg)))
    m.add('paint', keep(orient(part(V, F, color))))
    for t, th in ((0.975, 0.011), (0.0, 0.018)):
        rx = w_hip + (w_foot - w_hip) * t
        m.add('gold', xform(torus((0, 0, 0), rx + 0.004, th, border, seg=30, sides=5, sy=0.76), rot=(math.pi / 2, 0, 0), move=(x + (cx_foot - x) * t, y + (foot_y - y) * t, z)))
    # मधली सोन्याची काठ-पट्टी
    path = []
    for t in (0.02, 0.3, 0.6, 0.93):
        rx = w_hip + (w_foot - w_hip) * t - math.sin(t * math.pi) * 0.012
        path.append((x + (cx_foot - x) * t, y + (foot_y - y) * t, z + rx * 0.76 + 0.02 * min(1, t * 3) + 0.004))
    m.add('gold', tube(path, 0.008, border, sides=5, n=14))


# ---------- गणेश ----------
def ganesh():
    m = M()
    S, S2 = SINDOOR, SINDOOR2
    pedestal(m, 0.86, 0.56, 0.24)
    prabhaval(m, 0.5, 0.92, 1.43, 0.24, z=-0.22)
    m.add('paint', lathe([(0.2, 0.24), (0.33, 0.265), (0.34, 0.3), (0.31, 0.325), (0.02, 0.33)], RED, seg=32, sz=0.75))
    m.add('gold', xform(torus((0, 0, 0), 0.337, 0.012, GOLD, seg=36, sides=5, sy=0.76), rot=(math.pi / 2, 0, 0), move=(0, 0.292, 0)))
    body = [ellipsoid((0, 0.53, 0.035), (0.215, 0.19, 0.19), S), ellipsoid((0, 0.7, -0.01), (0.185, 0.145, 0.13), S),
            ellipsoid((0, 0.42, 0), (0.22, 0.095, 0.17), S), ellipsoid((0, 0.84, 0), (0.1, 0.09, 0.09), S)]
    body += [ellipsoid((k * 0.085, 0.73, 0.075), (0.09, 0.065, 0.055), S) for k in (-1, 1)]
    FR = ((-0.19, 0.76, 0.0), (-0.325, 0.6, 0.06), (-0.27, 0.69, 0.2))
    FL = ((0.19, 0.76, 0.0), (0.325, 0.59, 0.07), (0.22, 0.6, 0.23))
    BR = ((-0.17, 0.79, -0.06), (-0.37, 0.78, -0.08), (-0.385, 0.96, -0.03))
    BL = ((0.17, 0.79, -0.06), (0.37, 0.78, -0.08), (0.385, 0.96, -0.03))
    for a in (FR, FL):
        body += arm_flesh(*a, S, 1.12)
    for a in (BR, BL):
        body += arm_flesh(*a, S, 0.95)
    # पाय: उजवा खाली सोडलेला, डावा दुमडलेला
    body += [tube([(-0.13, 0.42, 0.04), (-0.31, 0.4, 0.17)], [0.1, 0.07], S), tube([(-0.31, 0.4, 0.17), (-0.2, 0.18, 0.29)], [0.066, 0.04], S)]
    body += [tube([(0.13, 0.42, 0.04), (0.38, 0.375, 0.13)], [0.1, 0.072], S), tube([(0.38, 0.375, 0.13), (0.06, 0.36, 0.25)], [0.066, 0.042], S)]
    m.add('stone', fuse(body, voxel=0.0125, tris=3800, smooth=4))
    toes(m, (-0.2, 0.17, 0.29), (-0.19, 0.13, 0.36), S, 0.042)
    toes(m, (0.07, 0.355, 0.255), (-0.03, 0.365, 0.29), S, 0.038)
    lotus(m, (-0.19, 0.075, 0.355), 0.075)
    # डोके, गंडस्थळे, सोंड
    skull = [ellipsoid((0, 0.985, 0.0), (0.15, 0.135, 0.125), S, seg=20, rings=14),
             ellipsoid((0, 0.93, 0.045), (0.11, 0.1, 0.095), S)]
    skull += [ellipsoid((k * 0.062, 1.07, 0.052), (0.082, 0.072, 0.072), S) for k in (-1, 1)]
    skull.append(tube([(0, 0.99, 0.09), (0, 0.9, 0.165), (0.0, 0.77, 0.21), (0.025, 0.665, 0.245), (0.095, 0.62, 0.275), (0.17, 0.645, 0.28), (0.19, 0.695, 0.275)],
                      [0.085, 0.072, 0.054, 0.043, 0.034, 0.027, 0.022], S, sides=14, n=44))
    m.add('stone', fuse(skull, voxel=0.0085, tris=2600, smooth=3))
    for y, z, r in ((0.855, 0.19, 0.064), (0.81, 0.205, 0.058), (0.765, 0.217, 0.053)):
        m.add('stone', torus((0, y, z - 0.004), r, 0.005, S2, rot=(math.pi / 2 - 0.3, 0, 0), arc=(math.pi + 0.3, TAU - 0.3), seg=14, sides=5))
    ear = [(0.0, 0.115), (0.075, 0.15), (0.15, 0.13), (0.19, 0.06), (0.185, -0.03), (0.14, -0.1), (0.085, -0.145), (0.035, -0.11), (0.0, -0.05)]
    for k in (-1, 1):   # सुपासारखे कान
        o = [(x * k, y) for x, y in ear]
        for q in (plate(o, 0.026, S, bulge=-0.02),
                  tube([(x, y, 0.014) for x, y in o], 0.012, S2, sides=5, n=30),
                  tube([(k * 0.04, 0.06, 0.016), (k * 0.115, 0.065, 0.02), (k * 0.11, -0.02, 0.016), (k * 0.055, -0.07, 0.014)], [0.008, 0.011, 0.009, 0.004], S2, sides=5)):
            m.add('stone', xform(q, rot=(0, k * 0.28, 0), move=(k * 0.115, 0.985, 0.0)))
        m.add('gold', torus((k * 0.25, 0.855, 0.075), 0.028, 0.008, GOLD, seg=14, sides=5))
    for k in (-1, 1):   # डोळे
        m.add('paint', ellipsoid((k * 0.078, 1.0, 0.113), (0.034, 0.019, 0.016), WHITE, rot=(0, k * 0.55, k * 0.18), seg=12, rings=7),
              ellipsoid((k * 0.086, 0.999, 0.129), (0.012, 0.012, 0.006), BLACK, rot=(0, k * 0.55, 0), seg=8, rings=5),
              tube([(k * 0.042, 1.015, 0.132), (k * 0.085, 1.038, 0.131), (k * 0.122, 1.02, 0.105)], [0.006, 0.0075, 0.003], BLACK, sides=4))
    m.add('paint', plate([(-0.03, 0.04), (-0.012, -0.022), (0, -0.032), (0.012, -0.022), (0.03, 0.04), (0.016, 0.04), (0, -0.008), (-0.016, 0.04)], 0.01, YELLOW, c=(0, 1.07, 0.127), rot=(-0.3, 0, 0)))
    m.add('paint', ellipsoid((0, 1.062, 0.135), (0.009, 0.022, 0.008), KUMKUM, rot=(-0.3, 0, 0), seg=8, rings=5))
    # दात: डावा पूर्ण, उजवा तुटका (एकदंत)
    m.add('paint', tube([(0.072, 0.905, 0.13), (0.11, 0.85, 0.19), (0.133, 0.84, 0.235), (0.142, 0.862, 0.266)], [0.022, 0.018, 0.012, 0.003], WHITE, sides=7),
          tube([(-0.072, 0.905, 0.13), (-0.097, 0.865, 0.178), (-0.102, 0.853, 0.193)], [0.022, 0.018, 0.015], WHITE, sides=7))
    for k in (-1, 1):
        bangle(m, (k * 0.072, 0.905, 0.13), (k * 0.11, 0.85, 0.19), 0.3, 0.024, thick=0.005)
    crown(m, (0, 1.11, 0.0), 0.11, 0.25, tiers=3)
    # दागिने, जानवे, उदरबंध
    neckline(m, (0, 0.82), 0.14, 0.12, 0.13, 0.014)
    neckline(m, (0, 0.82), 0.17, 0.25, 0.18, 0.009, GOLD2, pendant=False)
    m.add('paint', tube([(0.15, 0.8, 0.07), (0.075, 0.68, 0.175), (-0.075, 0.55, 0.227), (-0.18, 0.46, 0.145)], 0.007, WHITE, sides=5, n=20))
    m.add('gold', xform(torus((0, 0, 0), 0.214, 0.012, GOLD, seg=28, sides=5, sy=0.9, arc=(0, math.pi)), rot=(math.pi / 2, 0, 0), move=(0, 0.485, 0.037)))
    dh = [tube([(-0.13, 0.425, 0.04), (-0.305, 0.4, 0.17)], [0.112, 0.08], YELLOW), tube([(-0.305, 0.4, 0.17), (-0.222, 0.225, 0.272)], [0.076, 0.052], YELLOW),
          tube([(0.13, 0.425, 0.04), (0.375, 0.378, 0.132)], [0.112, 0.082], YELLOW), tube([(0.375, 0.378, 0.132), (0.14, 0.366, 0.228)], [0.076, 0.054], YELLOW),
          ellipsoid((0, 0.43, 0.02), (0.225, 0.085, 0.185), YELLOW)]
    m.add('paint', fuse(dh, voxel=0.0125, tris=1300, smooth=3))
    for p, q, r in (((-0.305, 0.4, 0.17), (-0.222, 0.225, 0.272), 0.056), ((0.375, 0.378, 0.132), (0.14, 0.366, 0.228), 0.058)):
        bangle(m, p, q, 1.0, r, thick=0.01)
    m.add('paint', plate([(-0.05, 0.0), (0.05, 0.0), (0.075, -0.13), (0.0, -0.11), (-0.075, -0.13)], 0.02, RED, c=(0.01, 0.41, 0.205), rot=(-0.12, 0, 0), bulge=0.012))
    for k in (-1, 1):   # शेला
        m.add('paint', tube([(k * 0.13, 0.82, -0.02), (k * 0.215, 0.76, 0.02), (k * 0.25, 0.63, 0.0), (k * 0.29, 0.47, 0.02), (k * 0.33, 0.33, 0.04)], [0.028, 0.032, 0.022, 0.028, 0.008], RED, sides=6, flat=0.5))
    for a in (FR, FL, BR, BL):
        arm_jewels(m, *a)
    hand(m, FR[2], S, (0.0, 1, 0.05), (0, 0, 1), k=1, s=1.12)                    # अभय
    m.add('paint', ellipsoid((FR[2][0], FR[2][1] + 0.038, FR[2][2] + 0.022), (0.014, 0.014, 0.004), KUMKUM, seg=8, rings=5))
    hand(m, FL[2], S, (-0.7, 0.1, 0.6), (0, 1, 0), k=-1, curl=0.35, s=1.1)
    mod = (0.165, 0.645, 0.295)   # मोदक
    m.add('paint', lathe([(0.001, -0.035), (0.036, -0.03), (0.052, -0.005), (0.04, 0.022), (0.016, 0.04), (0.004, 0.058)], '#f2e2bb', c=mod, seg=22, rib=0.14, ribs=11))
    hand(m, BR[2], S, (0.1, 0.9, 0.2), (0.3, 0, 1), k=1, curl=0.9)
    hand(m, BL[2], S, (-0.1, 0.9, 0.2), (-0.3, 0, 1), k=-1, curl=0.9)
    # परशू, पाश
    m.add('gold', stem((-0.385, 0.92, 0.012), (-0.385, 1.22, 0.012), 0.012, BRASS),
          plate([(0, 0.03), (-0.05, 0.075), (-0.095, 0.085), (-0.105, 0.0), (-0.095, -0.075), (-0.05, -0.06), (0, -0.02)], 0.014, GOLD2, c=(-0.385, 1.15, 0.012), bulge=0.006),
          ellipsoid((-0.385, 1.235, 0.012), (0.018, 0.026, 0.018), GOLD, seg=8, rings=5))
    m.add('paint', torus((0.41, 1.15, 0.012), 0.062, 0.011, '#c9a25c', seg=24, sides=6, sy=1.2),
          tube([(0.388, 1.02, 0.015), (0.4, 1.08, 0.012), (0.405, 1.09, 0.012)], 0.011, '#c9a25c', sides=6))
    # मूषक
    g = '#6a615e'
    m.add('stone', fuse([ellipsoid((0.355, 0.285, 0.235), (0.052, 0.045, 0.062), g), ellipsoid((0.335, 0.33, 0.285), (0.03, 0.03, 0.034), g),
                         tube([(0.33, 0.325, 0.3), (0.32, 0.315, 0.34)], [0.022, 0.008], g)], voxel=0.007, tris=350, smooth=2))
    for k in (-1, 1):
        m.add('stone', ellipsoid((0.335 + k * 0.028, 0.362, 0.275), (0.017, 0.02, 0.008), '#96786f', seg=8, rings=5))
        m.add('paint', ellipsoid((0.33 + k * 0.016, 0.338, 0.312), (0.006, 0.006, 0.004), BLACK, seg=6, rings=4))
    m.add('stone', tube([(0.37, 0.27, 0.19), (0.43, 0.25, 0.16), (0.45, 0.25, 0.22)], [0.01, 0.007, 0.004], g, sides=5))
    m.add('stone', box((0.34, 0.247, 0.245), (0.15, 0.022, 0.15), ROCK2))
    m.add('paint', ellipsoid((0.29, 0.268, 0.29), (0.018, 0.016, 0.018), '#f2e2bb', seg=8, rings=5))
    return m.d


# ---------- विष्णू ----------
def vishnu():
    m = M()
    S, D = BASALT, '#d18f14'
    pedestal(m, 0.8, 0.46, 0.2)
    prabhaval(m, 0.5, 1.15, 1.71, 0.2, z=-0.18)
    body = [ellipsoid((0, 0.8, 0), (0.135, 0.1, 0.1), S), tube([(0, 0.82, 0), (0, 0.93, 0)], [0.092, 0.095], S),
            ellipsoid((0, 1.03, 0), (0.155, 0.12, 0.095), S), ellipsoid((0, 1.17, -0.005), (0.055, 0.075, 0.055), S)]
    body += [ellipsoid((k * 0.072, 1.055, 0.055), (0.076, 0.055, 0.045), S) for k in (-1, 1)]
    body += [ellipsoid((k * 0.155, 1.09, -0.01), (0.07, 0.05, 0.06), S) for k in (-1, 1)]
    FR = ((-0.175, 1.075, 0.0), (-0.27, 0.875, 0.015), (-0.285, 0.72, 0.13))
    FL = ((0.175, 1.075, 0.0), (0.27, 0.875, 0.015), (0.285, 0.72, 0.13))
    BR = ((-0.17, 1.09, -0.04), (-0.355, 0.99, -0.06), (-0.375, 1.18, -0.02))
    BL = ((0.17, 1.09, -0.04), (0.355, 0.99, -0.06), (0.375, 1.18, -0.02))
    for a in (FR, FL, BR, BL):
        body += arm_flesh(*a, S, 0.92)
    for k in (-1, 1):
        body += [tube([(k * 0.07, 0.78, 0), (k * 0.072, 0.52, 0.008), (k * 0.076, 0.28, 0)], [0.08, 0.05, 0.028], S)]
    m.add('stone', fuse(body, voxel=0.01, tris=3600, smooth=4))
    head(m, (0, 1.285, 0.012), 0.083, S)
    crown(m, (0, 1.365, 0.0), 0.085, 0.27, tiers=4)
    m.add('paint', tube([(0, 1.315, 0.098), (0, 1.355, 0.086)], [0.005, 0.007], KUMKUM, sides=5),
          *[tube([(k * 0.02, 1.362, 0.082), (k * 0.008, 1.32, 0.096), (0, 1.305, 0.098)], 0.0045, WHITE, sides=4) for k in (-1, 1)])
    for k in (-1, 1):
        toes(m, (k * 0.076, 0.235, 0.01), (k * 0.085, 0.222, 0.105), S, 0.034)
        bangle(m, (k * 0.072, 0.52, 0.008), (k * 0.076, 0.28, 0), 0.9, 0.034, thick=0.009)
    skirt(m, (0, 0.82, 0), 0.34, 0.14, 0.135, D)
    m.add('gold', ellipsoid((0, 0.815, 0.1), (0.04, 0.035, 0.015), GOLD2, seg=12, rings=8))
    m.add('paint', ellipsoid((0, 0.815, 0.115), (0.014, 0.012, 0.006), RED, seg=8, rings=5))
    for k in (-1, 1):   # उत्तरीयाचे टोक
        m.add('paint', tube([(k * 0.11, 0.81, 0.07), (k * 0.19, 0.7, 0.085), (k * 0.17, 0.58, 0.07), (k * 0.2, 0.44, 0.06)], [0.02, 0.028, 0.02, 0.006], RED, sides=6, flat=0.45))
    neckline(m, (0, 1.165), 0.08, 0.07, 0.085, 0.01)
    neckline(m, (0, 1.15), 0.12, 0.17, 0.108, 0.007, GOLD2)
    m.add('paint', tube([(0.13, 1.12, 0.06), (0.04, 0.98, 0.11), (-0.07, 0.86, 0.103)], 0.005, WHITE, sides=4, n=16))
    garland = [(-0.14, 1.13, 0.06), (-0.19, 0.93, 0.085), (-0.215, 0.68, 0.11), (-0.12, 0.54, 0.14), (0, 0.515, 0.147), (0.12, 0.54, 0.14), (0.215, 0.68, 0.11), (0.19, 0.93, 0.085), (0.14, 1.13, 0.06)]
    for i, p in enumerate(spline(garland, 54)):   # वनमाला
        c = (ORANGE, ORANGE, YELLOW, YELLOW, WHITE, '#3f7d27')[i % 6]
        m.add('paint', ellipsoid(tuple(p), (0.019, 0.019, 0.019), c, seg=6, rings=4))
    for a in (FR, FL, BR, BL):
        arm_jewels(m, *a)
    hand(m, FR[2], S, (-0.1, -0.35, 0.9), (0, 1, 0.2), k=1, curl=0.45)
    hand(m, FL[2], S, (0.0, -0.9, 0.45), (0, 0.3, 1), k=-1, curl=0.8)
    hand(m, BR[2], S, (0.05, 1, 0.1), (0.2, 0, 1), k=1, curl=0.8)
    hand(m, BL[2], S, (-0.05, 1, 0.1), (-0.2, 0, 1), k=-1, curl=0.6)
    lotus(m, (-0.29, 0.73, 0.215), 0.085, tilt=0.45)   # पद्म
    m.add('gold', stem((0.285, 0.34, 0.16), (0.285, 0.72, 0.16), 0.016, BRASS, sides=8),   # कौमोदकी गदा
          lathe([(0.02, 0.2), (0.055, 0.215), (0.085, 0.26), (0.082, 0.3), (0.05, 0.34), (0.02, 0.36)], GOLD, c=(0.285, 0, 0.16), seg=22, rib=0.12, ribs=12),
          torus((0.285, 0.285, 0.16), 0.086, 0.008, GOLD2, rot=(math.pi / 2, 0, 0), seg=20, sides=5),
          ellipsoid((0.285, 0.73, 0.16), (0.026, 0.02, 0.026), GOLD, seg=10, rings=6))
    cc = (-0.385, 1.325, 0.0)   # सुदर्शन चक्र
    m.add('gold', torus(cc, 0.075, 0.012, GOLD2, seg=30, sides=6), torus(cc, 0.03, 0.008, GOLD, seg=16, sides=5), ellipsoid(cc, (0.018, 0.018, 0.016), GOLD, seg=8, rings=5))
    for i in range(12):
        a = TAU * i / 12
        d = np.array((math.cos(a), math.sin(a), 0))
        m.add('gold', stem(tuple(np.array(cc) + d * 0.02), tuple(np.array(cc) + d * 0.072), 0.0048, GOLD, sides=4),
              tube([tuple(np.array(cc) + d * 0.085), tuple(np.array(cc) + d * 0.11 + np.array((-d[1], d[0], 0)) * 0.012)], [0.01, 0.002], GOLD2, sides=4, n=2))
    conch = [(0.003, -0.085), (0.02, -0.065), (0.04, -0.035), (0.058, 0.0), (0.05, 0.03), (0.035, 0.035), (0.041, 0.048), (0.024, 0.056), (0.028, 0.068), (0.01, 0.078), (0.002, 0.098)]
    sk = lathe(conch, '#f6f0e2', seg=20, rib=0.07, ribs=8)   # पांचजन्य शंख
    m.add('paint', xform(sk, rot=(0, 0, -0.25), move=(0.39, 1.32, 0.012)))
    m.add('gold', torus((0.385, 1.305, 0.012), 0.056, 0.006, GOLD, rot=(math.pi / 2, -0.25, 0), seg=20, sides=4))
    return m.d


# ---------- सूर्य ----------
def horse(m, x, y, z, s, k):
    c, mane = '#e8e1d2', '#c4621a'
    m.add('paint', tube([(x, y, z - 0.07 * s), (x, y + 0.04 * s, z - 0.01 * s), (x + k * 0.008, y + 0.13 * s, z + 0.035 * s)], [0.055 * s, 0.047 * s, 0.028 * s], c, sides=7),
          tube([(x + k * 0.008, y + 0.14 * s, z + 0.03 * s), (x + k * 0.014, y + 0.105 * s, z + 0.085 * s), (x + k * 0.017, y + 0.07 * s, z + 0.105 * s)], [0.034 * s, 0.023 * s, 0.017 * s], c, sides=7),
          tube([(x, y + 0.185 * s, z + 0.02 * s), (x, y + 0.11 * s, z - 0.028 * s), (x, y + 0.04 * s, z - 0.055 * s)], [0.006 * s, 0.016 * s, 0.01 * s], mane, sides=5, flat=0.5, up=(1, 0, 0)))
    for e in (-1, 1):
        m.add('paint', tube([(x + e * 0.016 * s, y + 0.155 * s, z + 0.035 * s), (x + e * 0.025 * s, y + 0.2 * s, z + 0.04 * s)], [0.01 * s, 0.002], c, sides=4, n=2),
              ellipsoid((x + e * 0.027 * s + k * 0.012, y + 0.128 * s, z + 0.068 * s), (0.006 * s, 0.007 * s, 0.006 * s), BLACK, seg=6, rings=4))
        lift = 0.035 if (e > 0) == (k >= 0) else 0.0
        m.add('paint', tube([(x + e * 0.028 * s, y - 0.01 * s, z - 0.01 * s), (x + e * 0.03 * s, y + (lift - 0.035) * s, z + 0.075 * s), (x + e * 0.03 * s, y + (lift - 0.105) * s, z + 0.065 * s)],
                            [0.02 * s, 0.012 * s, 0.009 * s], c, sides=5),
              ellipsoid((x + e * 0.03 * s, y + (lift - 0.112) * s, z + 0.068 * s), (0.013 * s, 0.012 * s, 0.015 * s), BLACK, seg=6, rings=4))
    m.add('gold', torus((x, y + 0.055 * s, z + 0.005), 0.047 * s, 0.006, GOLD, rot=(math.pi / 2 - 0.6, 0, 0), seg=14, sides=4))


def wheel(m, c, r):
    x, y, z = c
    rot = (0, math.pi / 2, 0)
    m.add('stone', torus(c, r, 0.022, ROCK2, rot=rot, seg=28, sides=6))
    m.add('gold', torus(c, r * 0.82, 0.007, GOLD, rot=rot, seg=28, sides=4), ellipsoid(c, (0.04, 0.045, 0.045), GOLD, seg=10, rings=6))
    for i in range(8):
        a = TAU * i / 8
        m.add('stone', stem((x, y, z), (x, y + math.sin(a) * r, z + math.cos(a) * r), 0.012, ROCK2, sides=5))


def surya():
    m = M()
    S, D = '#54454a', '#a8241c'
    m.add('stone', box((0, 0.045, 0), (1.14, 0.09, 0.56), ROCK), box((0, 0.2, -0.06), (0.9, 0.22, 0.36), ROCK2), box((0, 0.335, -0.04), (0.98, 0.05, 0.46), ROCK))
    m.add('gold', box((0, 0.312, 0.19), (0.99, 0.014, 0.012), GOLD), box((0, 0.36, 0.19), (0.99, 0.014, 0.012), GOLD))
    for k in (-1, 1):
        wheel(m, (k * 0.55, 0.19, -0.05), 0.17)
    for i in range(7):   # सप्ताश्व
        j = i - 3
        horse(m, j * 0.127, 0.17 + (0.022 if j == 0 else 0), 0.18 - abs(j) * 0.006, 1.08 if j == 0 else 0.95, 0 if j == 0 else (1 if j > 0 else -1))
    mark = {mat: len(ps) for mat, ps in m.d.items()}
    a = '#b4552a'   # अरुण (सारथी)
    m.add('stone', fuse([ellipsoid((0, 0.46, 0.11), (0.055, 0.07, 0.042), a), ellipsoid((0, 0.385, 0.11), (0.08, 0.035, 0.06), a),
                         tube([(-0.05, 0.49, 0.11), (-0.085, 0.43, 0.14), (-0.025, 0.44, 0.185)], [0.022, 0.017, 0.013], a),
                         tube([(0.05, 0.49, 0.11), (0.085, 0.43, 0.14), (0.025, 0.44, 0.185)], [0.022, 0.017, 0.013], a)], voxel=0.007, tris=500, smooth=2))
    head(m, (0, 0.575, 0.112), 0.038, a)
    crown(m, (0, 0.611, 0.11), 0.038, 0.08, tiers=2)
    k0 = 0.74   # अरुण लहान आणि थोडा पुढे: सूर्याचे पाय झाकू नयेत
    for mat, ps in m.d.items():
        for i in range(mark.get(mat, 0), len(ps)):
            ps[i] = xform(ps[i], scale=k0, pivot=(0, 0.36, 0.12), move=(0, 0, 0.035))
    for k in (-1, 1):
        m.add('gold', tube([(k * 0.02, 0.425, 0.21), (k * 0.1, 0.4, 0.22), (k * 0.3, 0.27, 0.21)], 0.004, BRASS, sides=4))
    prabhaval(m, 0.47, 1.1, 1.71, 0.36, z=-0.2, flames=15)
    hc = (0, 1.37, -0.13)   # प्रभामंडळ
    m.add('gold', torus(hc, 0.17, 0.016, GOLD2, seg=36, sides=6), torus(hc, 0.125, 0.007, GOLD, seg=32, sides=4))
    for i in range(22):
        an = TAU * i / 22
        ln = 0.29 if i % 2 == 0 else 0.245
        q = plate([(-0.02, 0.17), (0.02, 0.17), (0, ln)], 0.01, GOLD2 if i % 2 == 0 else '#e8871a', bulge=0.008)
        m.add('gold', xform(q, rot=(0, 0, an), move=hc))
    b = 0.36
    body = [ellipsoid((0, b + 0.53, 0), (0.128, 0.095, 0.095), S), tube([(0, b + 0.55, 0), (0, b + 0.66, 0)], [0.088, 0.092], S),
            ellipsoid((0, b + 0.745, 0), (0.15, 0.11, 0.092), S), ellipsoid((0, b + 0.875, -0.005), (0.052, 0.07, 0.052), S)]
    body += [ellipsoid((k * 0.15, b + 0.8, -0.01), (0.066, 0.05, 0.058), S) for k in (-1, 1)]
    AR = ((-0.17, b + 0.79, 0.0), (-0.285, b + 0.6, 0.02), (-0.285, b + 0.75, 0.12))
    AL = ((0.17, b + 0.79, 0.0), (0.285, b + 0.6, 0.02), (0.285, b + 0.75, 0.12))
    for arm in (AR, AL):
        body += arm_flesh(*arm, S, 0.95)
    for k in (-1, 1):
        body += [tube([(k * 0.065, b + 0.51, 0), (k * 0.07, b + 0.29, 0.005), (k * 0.075, b + 0.06, 0)], [0.076, 0.048, 0.03], S)]
    m.add('stone', fuse(body, voxel=0.01, tris=2800, smooth=4))
    head(m, (0, b + 0.985, 0.012), 0.08, S)
    crown(m, (0, b + 1.062, 0.0), 0.082, 0.24, tiers=4)
    skirt(m, (0, b + 0.545, 0), b + 0.19, 0.132, 0.14, D)
    for k in (-1, 1):   # सूर्याचे बूट (उदीच्य वेष)
        m.add('paint', tube([(k * 0.072, b + 0.21, 0.004), (k * 0.076, b + 0.035, 0.008)], [0.049, 0.038], '#6e2412', sides=10),
              tube([(k * 0.076, b + 0.032, 0.01), (k * 0.085, b + 0.025, 0.11)], [0.04, 0.03], '#6e2412', sides=8, flat=0.75, up=(0, 1, 0)))
        bangle(m, (k * 0.072, b + 0.21, 0.004), (k * 0.076, b + 0.035, 0.008), 0.05, 0.052, thick=0.009)
    neckline(m, (0, b + 0.87), 0.08, 0.07, 0.082, 0.01)
    neckline(m, (0, b + 0.855), 0.115, 0.17, 0.106, 0.007, GOLD2)
    m.add('gold', xform(torus((0, 0, 0), 0.098, 0.014, GOLD, seg=24, sides=5, sy=0.75), rot=(math.pi / 2, 0, 0), move=(0, b + 0.63, 0)))
    for arm, k in ((AR, 1), (AL, -1)):
        arm_jewels(m, *arm)
        hand(m, arm[2], S, (0, 1, 0.1), (k * 0.4, 0, 1), k=k, curl=0.8)
        x = arm[2][0]
        m.add('paint', tube([(x, b + 0.7, 0.14), (x, b + 0.82, 0.155), (x * 1.04, b + 0.94, 0.13)], 0.008, '#3f7d27', sides=5))
        lotus(m, (x * 1.04, b + 0.93, 0.13), 0.105, tilt=0.3)
    return m.d


# ---------- पार्वती ----------
def parvati():
    m = M()
    S, SARI, CHOLI = '#6a5550', '#10603c', '#a5141d'
    pedestal(m, 0.82, 0.48, 0.22)
    prabhaval(m, 0.47, 1.08, 1.66, 0.22, z=-0.18)
    # त्रिभंग: कंबर उजवीकडे, छाती डावीकडे
    body = [ellipsoid((0.035, 0.79, 0), (0.135, 0.1, 0.1), S), tube([(0.035, 0.81, 0), (0.0, 0.9, 0.005), (-0.012, 0.95, 0)], [0.085, 0.064, 0.075], S),
            ellipsoid((-0.012, 1.02, 0), (0.12, 0.1, 0.08), S), ellipsoid((-0.008, 1.15, -0.005), (0.042, 0.07, 0.042), S)]
    body += [ellipsoid((-0.012 + k * 0.048, 1.012, 0.045), (0.046, 0.042, 0.032), S) for k in (-1, 1)]
    body += [ellipsoid((-0.012 + k * 0.118, 1.07, -0.008), (0.052, 0.042, 0.048), S) for k in (-1, 1)]
    AR = ((-0.15, 1.06, 0.0), (-0.255, 0.885, 0.035), (-0.165, 0.955, 0.165))
    AL = ((0.125, 1.06, 0.0), (0.225, 0.875, -0.005), (0.255, 0.665, 0.05))
    body += arm_flesh(*AR, S, 0.8) + arm_flesh(*AL, S, 0.8)
    body += [tube([(0.09, 0.76, 0), (0.078, 0.5, 0), (0.07, 0.3, 0)], [0.074, 0.046, 0.026], S), tube([(-0.03, 0.76, 0), (-0.055, 0.52, 0.03), (-0.09, 0.3, 0.02)], [0.072, 0.045, 0.026], S)]
    m.add('stone', fuse(body, voxel=0.009, tris=3400, smooth=4))
    hy = 1.255
    head(m, (-0.022, hy, 0.012), 0.078, S, eye_open=0.55)
    skirt(m, (0.035, 0.82, 0), 0.265, 0.143, 0.125, SARI, cx_foot=-0.012)
    m.add('paint', keep(fuse([ellipsoid((-0.012, 1.018, 0.014), (0.128, 0.076, 0.092), CHOLI)], voxel=0.008, tris=500, smooth=4)))
    m.add('gold', xform(torus((0, 0, 0), 0.114, 0.007, GOLD, seg=28, sides=4, sy=0.78), rot=(math.pi / 2, 0, 0), move=(-0.012, 0.96, 0.006)))
    pad = [(0.1, 0.83, 0.095), (0.04, 0.95, 0.118), (0.075, 1.06, 0.095), (0.105, 1.125, 0.02), (0.11, 1.06, -0.09), (0.125, 0.85, -0.12), (0.15, 0.55, -0.11)]
    m.add('paint', tube(pad, [0.035, 0.045, 0.048, 0.04, 0.05, 0.07, 0.085], SARI, sides=8, flat=0.28, up=(0, 0, 1)))   # पदर
    m.add('gold', tube([(x - 0.03, y + 0.006, z + 0.012) for x, y, z in pad[:4]], 0.006, GOLD, sides=4))
    m.add('gold', ellipsoid((0.035, 0.815, 0.1), (0.032, 0.028, 0.014), GOLD2, seg=10, rings=6))
    m.add('stone', ellipsoid((-0.022, hy + 0.02, -0.075), (0.062, 0.058, 0.05), BLACK, seg=12, rings=8),
          *[tube([(-0.022, hy + 0.09, 0.052), (-0.022 + k * 0.065, hy + 0.07, 0.048), (-0.022 + k * 0.083, hy - 0.01, 0.01)], [0.012, 0.016, 0.01], BLACK, sides=6) for k in (-1, 1)])
    for p in spline([(-0.09, hy + 0.0, -0.075), (-0.022, hy - 0.04, -0.12), (0.045, hy + 0.0, -0.075)], 9):   # गजरा
        m.add('paint', ellipsoid(tuple(p), (0.014, 0.014, 0.014), WHITE, seg=6, rings=5))
    crown(m, (-0.022, hy + 0.08, 0.0), 0.073, 0.19, tiers=4)
    m.add('paint', ellipsoid((-0.022, hy + 0.033, 0.086), (0.009, 0.011, 0.005), KUMKUM, seg=8, rings=5))
    m.add('gold', torus((-0.047, hy - 0.035, 0.099), 0.014, 0.0026, GOLD2, rot=(0, -0.5, 0), seg=14, sides=4))   # नथ
    m.add('paint', ellipsoid((-0.05, hy - 0.049, 0.1), (0.005, 0.005, 0.005), WHITE, seg=6, rings=4))
    neckline(m, (-0.014, 1.155), 0.068, 0.055, 0.072, 0.008)
    for i, p in enumerate(spline([(-0.075, 1.15, 0.05), (-0.045, 1.05, 0.12), (-0.012, 0.975, 0.114), (0.02, 1.05, 0.12), (0.05, 1.15, 0.05)], 22)):   # मंगळसूत्र
        m.add('paint', ellipsoid(tuple(p), (0.0075, 0.0075, 0.0075), BLACK if i % 3 else GOLD2, seg=6, rings=4))
    for arm in (AR, AL):
        arm_jewels(m, *arm)
        bangle(m, arm[1], arm[2], 0.75, 0.029, color='#2a9a4a', thick=0.007)
        bangle(m, arm[1], arm[2], 0.68, 0.031, color='#2a9a4a', thick=0.007)
    hand(m, AR[2], S, (0.35, 0.9, 0.25), (0, 0, 1), k=1, curl=0.55, s=0.9)
    m.add('paint', tube([(-0.165, 0.9, 0.2), (-0.14, 1.02, 0.215), (-0.175, 1.13, 0.185)], 0.007, '#3f7d27', sides=5))
    lotus(m, (-0.175, 1.12, 0.185), 0.07, color='#5a6fd0', tilt=0.35)
    hand(m, AL[2], S, (0.12, -1, 0.1), (0, 0, 1), k=1, curl=0.2, s=0.9)
    for k, x in ((1, 0.07), (-1, -0.09)):
        toes(m, (x, 0.255, 0.012), (x + k * 0.012, 0.238, 0.1), S, 0.031)
        bangle(m, (x, 0.34, 0.01), (x, 0.26, 0.012), 0.8, 0.034, thick=0.009)
    # वाहन सिंह
    L, MANE = '#c9932f', '#8a5214'
    lx, lz = 0.285, 0.14
    m.add('stone', fuse([ellipsoid((lx + 0.015, 0.3, lz - 0.05), (0.072, 0.08, 0.09), L), ellipsoid((lx, 0.37, lz + 0.015), (0.062, 0.09, 0.06), L),
                         tube([(lx - 0.036, 0.36, lz + 0.05), (lx - 0.038, 0.235, lz + 0.085)], [0.026, 0.02], L),
                         tube([(lx + 0.036, 0.36, lz + 0.05), (lx + 0.038, 0.235, lz + 0.085)], [0.026, 0.02], L),
                         ellipsoid((lx - 0.04, 0.232, lz + 0.11), (0.028, 0.018, 0.038), L), ellipsoid((lx + 0.04, 0.232, lz + 0.11), (0.028, 0.018, 0.038), L)],
                        voxel=0.007, tris=900, smooth=3))
    m.add('stone', ellipsoid((lx, 0.465, lz + 0.012), (0.085, 0.088, 0.06), MANE, seg=14, rings=10),
          ellipsoid((lx, 0.467, lz + 0.055), (0.056, 0.054, 0.044), L, seg=12, rings=9),
          ellipsoid((lx, 0.447, lz + 0.098), (0.031, 0.024, 0.024), '#e0b866', seg=10, rings=7))
    for i in range(14):
        a = TAU * i / 14
        m.add('stone', tube([(lx + math.cos(a) * 0.06, 0.465 + math.sin(a) * 0.06, lz + 0.035), (lx + math.cos(a) * 0.105, 0.462 + math.sin(a) * 0.105, lz + 0.015)], [0.02, 0.004], MANE, sides=4, n=2))
    for k in (-1, 1):
        m.add('paint', ellipsoid((lx + k * 0.022, 0.48, lz + 0.095), (0.01, 0.008, 0.006), WHITE, seg=8, rings=5),
              ellipsoid((lx + k * 0.022, 0.48, lz + 0.101), (0.004, 0.005, 0.003), BLACK, seg=6, rings=4))
        m.add('stone', ellipsoid((lx + k * 0.05, 0.53, lz + 0.04), (0.017, 0.022, 0.01), L, seg=8, rings=5))
    m.add('paint', ellipsoid((lx, 0.462, lz + 0.119), (0.012, 0.009, 0.007), BLACK, seg=8, rings=5),
          tube([(lx - 0.022, 0.43, lz + 0.11), (lx, 0.436, lz + 0.122), (lx + 0.022, 0.43, lz + 0.11)], 0.0045, RED, sides=4))
    m.add('stone', box((lx, 0.215, lz), (0.17, 0.035, 0.24), ROCK2))
    return m.d


# ---------- नंदी ----------
def nandi():
    m = M()
    S, H = '#2b2a2f', '#17161a'
    body = [ellipsoid((0, 0.46, -0.12), (0.43, 0.36, 0.7), S, seg=22, rings=14), ellipsoid((0, 0.5, -0.66), (0.41, 0.4, 0.36), S),
            ellipsoid((0, 0.55, 0.38), (0.36, 0.42, 0.34), S), ellipsoid((0, 0.93, 0.2), (0.18, 0.17, 0.23), S, rot=(-0.25, 0, 0)),
            tube([(0, 0.66, 0.42), (0, 0.9, 0.66), (0, 1.08, 0.79)], [0.3, 0.21, 0.16], S, sides=16),
            tube([(0, 0.98, 0.86), (0, 0.8, 0.82), (0, 0.55, 0.7), (0, 0.3, 0.55)], [0.05, 0.13, 0.17, 0.09], S, flat=0.32, up=(1, 0, 0), sides=12)]
    for k in (-1, 1):
        body += [ellipsoid((k * 0.34, 0.36, -0.55), (0.2, 0.29, 0.35), S, rot=(0.35, 0, 0)),
                 tube([(k * 0.44, 0.14, -0.55), (k * 0.47, 0.1, -0.2), (k * 0.43, 0.085, 0.1)], [0.12, 0.085, 0.058], S)]
    body += [tube([(0.27, 0.45, 0.48), (0.33, 0.13, 0.82), (0.29, 0.085, 0.52)], [0.15, 0.1, 0.06], S),
             tube([(-0.27, 0.45, 0.48), (-0.37, 0.18, 0.72), (-0.32, 0.11, 1.0)], [0.15, 0.095, 0.064], S)]
    m.add('polish', speckle(fuse(body, voxel=0.021, tris=5200, smooth=4), 0.1))
    skull = [ellipsoid((0, 1.18, 0.86), (0.165, 0.17, 0.165), S), ellipsoid((0, 1.22, 0.95), (0.135, 0.1, 0.1), S),
             tube([(0, 1.16, 0.95), (0, 1.04, 1.06), (0, 1.0, 1.095)], [0.148, 0.118, 0.11], S, sides=16),
             ellipsoid((0, 0.975, 1.11), (0.132, 0.085, 0.08), S), ellipsoid((0, 1.02, 0.95), (0.12, 0.095, 0.12), S)]
    skull += [ellipsoid((k * 0.11, 1.215, 0.97), (0.055, 0.04, 0.05), S) for k in (-1, 1)]
    m.add('polish', speckle(fuse(skull, voxel=0.011, tris=2200, smooth=3), 0.08))
    for k in (-1, 1):
        m.add('paint', ellipsoid((k * 0.138, 1.188, 0.993), (0.028, 0.02, 0.035), WHITE, rot=(0, k * 0.65, 0), seg=10, rings=6),
              ellipsoid((k * 0.158, 1.186, 1.008), (0.014, 0.015, 0.017), BLACK, rot=(0, k * 0.65, 0), seg=8, rings=5))
        m.add('polish', torus((k * 0.14, 1.19, 0.995), 0.036, 0.012, S, rot=(0, k * 0.85, 0), arc=(0.1, math.pi - 0.1), seg=10, sides=5, sy=0.85),
              ellipsoid((k * 0.062, 1.005, 1.19), (0.024, 0.027, 0.013), BLACK, rot=(0, k * 0.4, k * 0.5), seg=8, rings=5),
              tube([(k * 0.127, 0.955, 1.11), (k * 0.09, 0.94, 1.175), (0, 0.935, 1.198)], 0.008, H, sides=5))
        m.add('polish', tube([(k * 0.09, 1.3, 0.86), (k * 0.17, 1.4, 0.84), (k * 0.18, 1.49, 0.87), (k * 0.15, 1.55, 0.91)], [0.048, 0.036, 0.022, 0.006], '#4a4440', sides=9))
        m.add('gold', xform(torus((0, 0, 0), 0.045, 0.011, GOLD, seg=14, sides=5), rot=(math.pi / 2, 0, -k * 0.7), move=(k * 0.13, 1.353, 0.851)))
        m.add('polish', tube([(k * 0.14, 1.22, 0.83), (k * 0.27, 1.19, 0.83), (k * 0.39, 1.11, 0.85)], [0.04, 0.085, 0.012], S, sides=10, flat=0.3, up=(0, 0.25, 1)))
        m.add('polish', ellipsoid((k * 0.43, 0.07, 0.14), (0.062, 0.058, 0.085), H, seg=10, rings=7))
    m.add('polish', ellipsoid((0.29, 0.085, 0.48), (0.065, 0.06, 0.09), H, seg=10, rings=7), ellipsoid((-0.32, 0.1, 1.06), (0.072, 0.075, 0.085), H, seg=10, rings=7))
    m.add('polish', tube([(0, 0.62, -0.97), (0.2, 0.48, -1.04), (0.4, 0.22, -0.93), (0.52, 0.11, -0.68), (0.55, 0.08, -0.5)], [0.055, 0.042, 0.03, 0.022, 0.022], S, sides=8),
          tube([(0.55, 0.08, -0.52), (0.56, 0.07, -0.4), (0.55, 0.07, -0.3)], [0.03, 0.055, 0.008], H, sides=8))

    def loop(cy, cz, rx, ry, tilt, n=40):
        out = []
        for i in range(n + 1):
            a = TAU * i / n
            x, y = math.sin(a) * rx, -math.cos(a) * ry
            out.append((x, cy + y * math.cos(tilt), cz + y * math.sin(tilt)))
        return out
    m.add('gold', tube(loop(0.87, 0.66, 0.245, 0.33, -0.72), 0.016, GOLD, sides=5, n=56))   # घंटामाळ
    for i in range(-5, 6):
        a = i * 0.27
        p = (math.sin(a) * 0.256, 0.87 - math.cos(a) * 0.345 * math.cos(-0.72), 0.66 - math.cos(a) * 0.345 * math.sin(-0.72) + 0.012)
        m.add('gold', lathe([(0.032, -0.06), (0.026, -0.04), (0.02, -0.012), (0.006, 0.0)], GOLD2, c=p, seg=9))
    for i, p in enumerate(spline(loop(0.98, 0.745, 0.21, 0.27, -0.85, 30), 46)[:-1]):   # फुलांचा हार
        m.add('paint', ellipsoid(tuple(p), (0.036, 0.036, 0.036), (ORANGE, ORANGE, YELLOW, WHITE)[i % 4], seg=6, rings=5))
    V, F = [], []   # पाठीवरील झूल
    na, nz = 15, 7
    for j in range(nz):
        z = -0.42 + 0.46 * j / (nz - 1)
        for i in range(na):
            a = -1.25 + 2.5 * i / (na - 1)
            V.append((math.sin(a) * 0.462, 0.46 + math.cos(a) * 0.396, z))
    for j in range(nz - 1):
        for i in range(na - 1):
            q = j * na + i
            F.append((q, q + na, q + na + 1, q + 1))
    m.add('paint', part(V, F, '#c2410c'))
    for j in (0, nz - 1):
        m.add('gold', tube([(x, y + 0.004, z) for x, y, z in V[j * na:(j + 1) * na]], 0.016, GOLD, sides=5, n=30))
    for i in (0, na - 1):
        edge = [V[j * na + i] for j in range(nz)]
        m.add('gold', tube(edge, 0.016, GOLD, sides=5, n=8))
        for x, y, z in edge:
            m.add('gold', ellipsoid((x, y - 0.035, z), (0.016, 0.03, 0.016), GOLD2, seg=6, rings=4))
    m.add('gold', ellipsoid((0, 0.862, -0.19), (0.085, 0.014, 0.085), GOLD2, seg=16, rings=5))
    m.add('gold', tube([(-0.12, 1.29, 0.955), (0, 1.3, 1.03), (0.12, 1.29, 0.955)], 0.012, GOLD, sides=5),
          ellipsoid((0, 1.27, 1.045), (0.035, 0.045, 0.014), GOLD2, seg=10, rings=6))
    m.add('paint', ellipsoid((0, 1.215, 1.052), (0.016, 0.03, 0.012), KUMKUM, seg=8, rings=5))
    return m.d


BUDGET = {'ganesh': 9500, 'vishnu': 8500, 'surya': 10000, 'parvati': 8500, 'nandi': 8000}
ALL = {'ganesh': ganesh, 'vishnu': vishnu, 'surya': surya, 'parvati': parvati, 'nandi': nandi}


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    pdir = argv[0] if argv else None
    only = argv[1:]
    for name, fn in ALL.items():
        if only and name not in only:
            continue
        random.seed(11)
        baked = bake(fn(), dist=0.2 if name == 'nandi' else 0.11, budget=BUDGET[name])
        glb = Glb()
        for mat, data in baked.items():
            glb.add(name + '.' + mat, data)
        glb.save(os.path.join(OUTDIR, 'gabhara_%s.glb' % name))
        if pdir:
            if name == 'nandi':
                preview(baked, os.path.join(pdir, 'p_nandi.png'), yaw=0.95, size=(760, 580), elev=0.2)
                preview(baked, os.path.join(pdir, 'p_nandi_f.png'), yaw=0.0, size=(520, 580), elev=0.1)
            else:
                preview(baked, os.path.join(pdir, 'p_%s.png' % name), yaw=0.0, size=(620, 800))
                preview(baked, os.path.join(pdir, 'p_%s_s.png' % name), yaw=0.6, size=(620, 800), samples=14)


main()
