"""गाभाऱ्यातील वस्तू: शिवलिंग-शाळुंका, नाग, जलधारी कलश, समई, घंटा, फुले-बेल.
वापर: blender -b -P tools/blender/shiva.py -- [preview-folder]
मॉडेल +z = पूर्व (दार), +x = उत्तर (प्रणाल). प्रत्येकाचा origin जमिनीवर (घंटा: टांगण्याचा बिंदू).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa: E402,F403

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'models', 'gabhara_shiva.glb')
random.seed(7)

BLACK, DARK, ROCK = '#232127', '#3b3436', '#453d3b'
BRASS, COPPER, GOLD = '#c2933a', '#b0663a', '#d9a63e'
ASH, KUMKUM, CHANDAN = '#e9e4d6', '#b3121c', '#e6b95c'
ORANGE, YELLOW, WHITE, LEAF, LEAF2 = '#f07a0c', '#f4b814', '#f1ece0', '#3f7d27', '#5a9a34'


def marigold(c, r, color):
    p = ellipsoid((0, 0, 0), (r, r * 0.72, r), color, seg=7, rings=5)
    p[0] *= np.array([1 + random.uniform(-0.22, 0.22) for _ in p[0]])[:, None]
    return xform(p, move=c)


def bloom(c, r, color=WHITE, tilt=(0, 0, 0)):
    out = []
    for i in range(5):
        a = TAU * i / 5
        q = plate([(-r * 0.18, 0), (r * 0.18, 0), (r * 0.5, r * 0.65), (r * 0.25, r), (-r * 0.25, r), (-r * 0.5, r * 0.65)], r * 0.1, color)
        q = xform(q, rot=(math.pi / 2 - 0.35, 0, 0))
        q = xform(q, rot=(0, a, 0))
        out.append(q)
    out.append(ellipsoid((0, r * 0.18, 0), (r * 0.2, r * 0.18, r * 0.2), YELLOW, seg=6, rings=4))
    return [xform(xform(p, rot=tilt), move=c) for p in out]


def bilva(c, r, yaw):
    out = []
    for ang, k in ((0.0, 1.0), (1.15, 0.8), (-1.15, 0.8)):
        q = plate([(-r * 0.05, 0), (r * 0.05, 0), (r * 0.3, r * 0.45), (r * 0.16, r * 0.8), (0, r), (-r * 0.16, r * 0.8), (-r * 0.3, r * 0.45)],
                  0.004, LEAF if k == 1 else LEAF2, bulge=r * 0.05)
        q = xform(q, scale=(k, k, 1))
        q = xform(q, rot=(0, 0, ang))
        q = xform(q, rot=(-math.pi / 2, 0, 0))
        out.append(xform(xform(q, rot=(0, yaw, 0)), move=c))
    return out


# ---------- शाळुंका ----------
def pitha():
    stone = [box((0, 0.045, 0), (1.56, 0.09, 1.56), ROCK), box((0, 0.11, 0), (1.42, 0.05, 1.42), DARK)]
    prof = [(0.6, 0.13), (0.62, 0.17), (0.53, 0.2), (0.45, 0.25), (0.44, 0.3), (0.5, 0.33), (0.66, 0.37), (0.72, 0.4),
            (0.73, 0.475), (0.69, 0.5), (0.655, 0.49), (0.62, 0.455), (0.45, 0.445), (0.3, 0.45), (0.285, 0.47), (0.24, 0.47)]
    pol = [lathe(prof, BLACK, seg=44)]
    # प्रणाल (पाण्याची पन्हळ) उत्तरेकडे
    pol.append(box((0.83, 0.395, 0), (0.38, 0.05, 0.26), BLACK))
    for k in (-1, 1):
        pol.append(box((0.85, 0.45, k * 0.11), (0.36, 0.07, 0.045), BLACK))
    pol.append(tube([(1.0, 0.41, 0), (1.14, 0.4, 0)], [0.075, 0.035], BLACK, sides=8, flat=0.7, up=(0, 1, 0)))
    stone += petal_ring(0.135, 0.585, 0.11, 0.15, DARK, n=24, lean=0.2, down=False)
    stone += [torus((0, 0.33, 0), 0.5, 0.016, DARK, rot=(math.pi / 2, 0, 0), seg=40, sides=6)]
    return {'stone': stone, 'polish': pol}


# ---------- लिंग ----------
def linga():
    prof = [(0.245, 0.44), (0.232, 0.5), (0.228, 0.76), (0.224, 0.8), (0.212, 0.86), (0.185, 0.92), (0.14, 0.965), (0.08, 0.99), (0.02, 1.0)]
    pol = [lathe(prof, BLACK, seg=36)]
    paint = []
    for i, y in enumerate((0.75, 0.79, 0.83)):
        r = np.interp(y, [p[1] for p in prof], [p[0] for p in prof]) + 0.002
        q = torus((0, 0, 0), r, 0.0075, ASH, arc=(math.pi / 2 - 0.62, math.pi / 2 + 0.62), seg=14, sides=4)
        paint.append(xform(q, rot=(math.pi / 2, 0, 0), move=(0, y, 0)))
    paint.append(ellipsoid((0, 0.79, 0.232), (0.026, 0.038, 0.012), KUMKUM, seg=10, rings=6))
    paint.append(ellipsoid((0, 0.715, 0.232), (0.036, 0.016, 0.009), CHANDAN, seg=10, rings=6))
    return {'polish': pol, 'paint': paint}


# ---------- फणाधारी नाग (पितळी) ----------
def naga():
    g = []
    path, rad = [], []
    for i in range(52):   # शाळुंकेवर वेटोळे
        t = i / 51
        a = -math.pi / 2 - (1 - t) * TAU * 2.25
        R = 0.315 - 0.035 * t
        path.append((math.cos(a) * R, 0.472 + 0.085 * t + 0.02 * t * t, math.sin(a) * R))
        rad.append(0.01 + 0.034 * min(1, t * 2.2))
    path += [(0, 0.66, -0.31), (0, 0.86, -0.325), (0, 1.04, -0.3), (0, 1.13, -0.28)]
    rad += [0.045, 0.048, 0.052, 0.055]
    g.append(tube(path, rad, BRASS, sides=7, n=110))

    def bend(y):   # फणा पुढे लिंगावर झुकतो
        k = max(0.0, (y - 1.0) / 0.36)
        return -0.285 + 0.17 * k * k
    heads = [(-0.235, 1.28, 0.8), (-0.125, 1.345, 0.9), (0.0, 1.385, 1.05), (0.125, 1.345, 0.9), (0.235, 1.28, 0.8)]
    out = [(-0.045, 1.0), (-0.16, 1.08), (-0.265, 1.2), (-0.27, 1.28), (-0.18, 1.33), (-0.08, 1.37), (0, 1.385),
           (0.08, 1.37), (0.18, 1.33), (0.27, 1.28), (0.265, 1.2), (0.16, 1.08), (0.045, 1.0)]
    rows, V = 9, []
    ys = np.linspace(1.0, 1.375, rows)
    half = np.interp(ys, [1.0, 1.08, 1.2, 1.28, 1.33, 1.375], [0.05, 0.16, 0.265, 0.268, 0.18, 0.05])
    cols = 13
    for layer in (1, 0):
        for y, w in zip(ys, half):
            for j in range(cols):
                u = j / (cols - 1) * 2 - 1
                V.append((u * w, y, bend(y) - 0.04 * u * u + 0.028 * layer * (1 - u * u * 0.7)))
    F = []
    n = rows * cols
    for r in range(rows - 1):
        for c in range(cols - 1):
            a = r * cols + c
            F.append((a, a + 1, a + cols + 1, a + cols))
            F.append((n + a, n + a + cols, n + a + cols + 1, n + a + 1))
    border = [c for c in range(cols)] + [r * cols + cols - 1 for r in range(1, rows)] + [(rows - 1) * cols + c for c in range(cols - 2, -1, -1)] + [r * cols for r in range(rows - 2, 0, -1)]
    for i in range(len(border)):
        a, b = border[i], border[(i + 1) % len(border)]
        F.append((b, a, n + a, n + b))
    g.append(part(V, F, BRASS))
    eyes = []
    for x, y, s in heads:
        z = bend(y) + 0.02
        g.append(tube([(0, 1.04, bend(1.04) + 0.02), (x * 0.55, (1.04 + y) / 2 + 0.02, bend((1.04 + y) / 2) + 0.035), (x, y - 0.02, z + 0.005)], [0.022, 0.018, 0.02], GOLD, sides=5))
        g.append(tube([(x, y - 0.025, z), (x * 1.04, y + 0.012, z + 0.03), (x * 1.06, y + 0.0, z + 0.09 * s)], [0.028 * s, 0.031 * s, 0.014 * s], GOLD, sides=7, flat=0.75, up=(0, 1, 0)))
        for k in (-1, 1):
            eyes.append(ellipsoid((x * 1.05 + k * 0.022 * s, y + 0.022, z + 0.05 * s), (0.008, 0.008, 0.008), '#d5121a', seg=6, rings=4))
        eyes.append(tube([(x * 1.06, y - 0.002, z + 0.09 * s), (x * 1.06, y - 0.012, z + 0.13 * s)], [0.004, 0.002], KUMKUM, sides=4, caps=False))
    for i, y in enumerate((1.1, 1.17, 1.24)):   # फण्यावरील खवले
        for u in (-0.55, 0.55):
            w = np.interp(y, ys, half)
            g.append(ellipsoid((u * w, y, bend(y) + 0.018), (0.022, 0.016, 0.008), GOLD, seg=7, rings=4))
    return {'gold': g, 'paint': eyes}


# ---------- जलधारी (अभिषेक पात्र) ----------
def jaladhari(ceil=4.2):
    g = []
    pot = [(0.012, 1.74), (0.022, 1.79), (0.03, 1.8), (0.1, 1.82), (0.17, 1.88), (0.19, 1.95), (0.17, 2.02), (0.11, 2.07), (0.09, 2.1), (0.12, 2.13), (0.135, 2.14), (0.11, 2.145), (0.07, 2.12)]
    g.append(lathe(pot, COPPER, seg=26))
    g.append(torus((0, 1.95, 0), 0.19, 0.009, BRASS, rot=(math.pi / 2, 0, 0), seg=28, sides=4))
    for k in range(3):
        a = TAU * k / 3 + 0.5
        g.append(tube([(math.cos(a) * 0.125, 2.135, math.sin(a) * 0.125), (math.cos(a) * 0.06, 2.34, math.sin(a) * 0.06), (0, 2.52, 0)], 0.0075, BRASS, sides=4, n=3, caps=False))
    g.append(torus((0, 2.54, 0), 0.03, 0.009, BRASS, seg=10, sides=4))
    y, i = 2.6, 0
    while y < ceil:
        g.append(torus((0, y, 0), 0.026, 0.0065, BRASS, rot=(0, (i % 2) * math.pi / 2, 0), seg=8, sides=4, sy=1.5))
        y += 0.066
        i += 1
    return {'gold': g}


# ---------- समई ----------
def samai():
    prof = [(0.19, 0.0), (0.2, 0.025), (0.15, 0.05), (0.16, 0.075), (0.09, 0.11), (0.045, 0.16), (0.035, 0.24), (0.062, 0.27), (0.035, 0.3),
            (0.028, 0.46), (0.055, 0.5), (0.066, 0.53), (0.04, 0.57), (0.028, 0.6), (0.026, 0.77), (0.05, 0.8), (0.03, 0.83), (0.03, 0.9),
            (0.07, 0.93), (0.155, 0.97), (0.175, 1.0), (0.165, 1.01), (0.13, 0.985), (0.03, 0.98)]
    g = [lathe(prof, BRASS, seg=24)]
    g.append(lathe([(0.02, 0.98), (0.018, 1.08), (0.04, 1.1), (0.018, 1.13), (0.012, 1.2)], BRASS, seg=10))
    # मोराची कलगी
    g.append(ellipsoid((0, 1.24, 0), (0.028, 0.035, 0.045), GOLD, seg=10, rings=6))
    g.append(tube([(0, 1.25, 0.03), (0, 1.31, 0.055), (0, 1.33, 0.08)], [0.014, 0.011, 0.012], GOLD, sides=6))
    g.append(tube([(0, 1.33, 0.085), (0, 1.32, 0.11)], [0.006, 0.002], GOLD, sides=4, caps=False))
    for i in range(7):
        a = (i - 3) * 0.36
        g.append(tube([(0, 1.24, -0.03), (math.sin(a) * 0.08, 1.24 + math.cos(a) * 0.085, -0.05)], [0.005, 0.014], GOLD, sides=5))
    for k in range(5):
        a = TAU * k / 5 + math.pi / 2
        x, z = math.cos(a), math.sin(a)
        g.append(tube([(x * 0.14, 0.985, z * 0.14), (x * 0.2, 1.0, z * 0.2)], [0.028, 0.012], BRASS, sides=6))
    return {'gold': g}


# ---------- घंटा ----------
def ghanta():
    g = []
    y, i = -0.03, 0
    while y > -0.4:
        g.append(torus((0, y, 0), 0.022, 0.006, BRASS, rot=(0, (i % 2) * math.pi / 2, 0), seg=8, sides=4, sy=1.5))
        y -= 0.056
        i += 1
    g.append(torus((0, -0.43, 0), 0.04, 0.012, GOLD, seg=14, sides=5))
    prof = [(0.185, -0.77), (0.19, -0.745), (0.165, -0.72), (0.14, -0.66), (0.125, -0.58), (0.11, -0.52), (0.07, -0.485), (0.03, -0.47), (0.04, -0.455), (0.02, -0.44)]
    g.append(lathe(prof, BRASS, seg=28))
    g.append(lathe([(0.15, -0.765), (0.1, -0.64), (0.02, -0.52)], '#5a3d18', seg=20))
    for yy, r in ((-0.7, 0.155), (-0.6, 0.128)):
        g.append(torus((0, yy, 0), r, 0.007, GOLD, rot=(math.pi / 2, 0, 0), seg=28, sides=4))
    g.append(tube([(0, -0.52, 0), (0, -0.77, 0)], 0.008, DARK, sides=5, caps=False))
    g.append(ellipsoid((0, -0.79, 0), (0.035, 0.042, 0.035), DARK, seg=10, rings=7))
    return {'gold': g}


# ---------- फुले, बेलपत्र, पूजेचे ताट ----------
def flowers():
    g = []
    # लिंगावर: पांढरे फूल, बेल
    g += bloom((0.02, 0.999, 0.02), 0.07, WHITE)
    g += bilva((-0.03, 0.992, 0.05), 0.11, 0.5)
    g += bilva((0.06, 0.985, -0.03), 0.1, 2.4)
    g.append(marigold((-0.07, 0.985, -0.04), 0.034, ORANGE))
    g.append(marigold((0.085, 0.97, 0.07), 0.03, YELLOW))
    # शाळुंकेत
    for i in range(16):
        a = random.uniform(0, TAU)
        r = random.uniform(0.38, 0.58)
        x, z = math.cos(a) * r, math.sin(a) * r
        if i % 3 == 0:
            g += bloom((x, 0.452, z), 0.05, WHITE)
        elif i % 3 == 1:
            g += bilva((x, 0.455, z), 0.095, random.uniform(0, TAU))
        else:
            g.append(marigold((x, 0.468, z), 0.032, random.choice((ORANGE, YELLOW))))
    # पूर्वेकडील काठावरून लोंबणारा हार
    for i in range(29):
        t = i / 28
        a = math.pi / 2 + (t - 0.5) * 2.4
        sag = math.sin(t * math.pi)
        g.append(marigold((math.cos(a) * 0.755, 0.485 - 0.17 * sag, math.sin(a) * 0.755), 0.033, ORANGE if (i // 3) % 2 else YELLOW))
    # ताट
    paint = g
    gold = [lathe([(0.02, 0.135), (0.17, 0.14), (0.2, 0.17), (0.19, 0.175), (0.165, 0.152), (0.02, 0.15)], BRASS, c=(-0.5, 0, 0.62), seg=24)]
    for dx, c in ((-0.07, KUMKUM), (0.07, CHANDAN)):
        gold.append(lathe([(0.02, 0.15), (0.04, 0.19), (0.033, 0.19)], BRASS, c=(-0.5 + dx, 0, 0.58), seg=10))
        paint.append(ellipsoid((-0.5 + dx, 0.19, 0.58), (0.03, 0.02, 0.03), c, seg=8, rings=5))
    gold.append(lathe([(0.02, 0.15), (0.05, 0.19), (0.04, 0.195), (0.02, 0.18)], COPPER, c=(-0.5, 0, 0.7), seg=10))
    for i in range(5):
        a = TAU * i / 5
        paint.append(marigold((-0.5 + math.cos(a) * 0.11, 0.17, 0.62 + math.sin(a) * 0.11), 0.028, ORANGE if i % 2 else WHITE))
    # चौथऱ्यावर सांडलेली पाने-फुले
    for i in range(14):
        x, z = random.uniform(-0.65, 0.7), random.uniform(0.45, 0.74) * random.choice((1, -1))
        if x < -0.25 and z > 0.4:
            continue
        if i % 2:
            g += bilva((x, 0.14, z), 0.09, random.uniform(0, TAU))
        else:
            g.append(marigold((x, 0.155, z), 0.028, random.choice((ORANGE, YELLOW))))
    return {'paint': paint, 'gold': gold}


def main():
    pdir = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 1 else None
    models = {'pitha': pitha(), 'linga': linga(), 'naga': naga(), 'flowers': flowers(), 'jaladhari': jaladhari(), 'samai': samai(), 'ghanta': ghanta()}
    budget = {'jaladhari': 1700, 'samai': 1700, 'ghanta': 1200}
    baked = {n: bake(m, dist=0.14, budget=budget[n]) for n, m in models.items() if n not in ('pitha', 'linga', 'naga', 'flowers')}
    # एकत्र बसणारे भाग एकत्र AO घेतात
    asm = {}
    for n in ('pitha', 'linga', 'naga', 'flowers'):
        for mat, ps in models[n].items():
            asm.setdefault(mat, []).extend(ps)
    baked['linga_set'] = bake(asm, dist=0.14, budget=10500)
    glb = Glb()
    for n, b in baked.items():
        for mat, data in b.items():
            glb.add(n + '.' + mat, data)
    glb.save(OUT)
    if pdir:
        preview(baked['linga_set'], os.path.join(pdir, 'p_linga.png'), yaw=0.55, size=(800, 640), elev=0.38, samples=24)
        lamp = {k: v for k, v in baked['samai'].items()}
        preview(lamp, os.path.join(pdir, 'p_samai.png'), size=(360, 640), samples=16)
        preview(baked['ghanta'], os.path.join(pdir, 'p_ghanta.png'), size=(360, 560), samples=16)


main()
