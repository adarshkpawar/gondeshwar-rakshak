"""गाभारा व मूर्तींसाठी लहान Blender toolkit.

मॉडेल-अक्ष (Python मध्ये): +x उजवीकडे, +y वर, +z पुढे (दर्शनी बाजू). 1 unit = 1 m.
Normals साठवत नाही (vertices कडांवर आधीच विभागलेले आहेत; game मध्ये computeVertexNormals).
Part = [V (n,3), F (list), C (n,3) linear rgb].
bake() : auto-smooth normals + AO baked vertex colours.  Glb : quantized .glb (KHR_mesh_quantization).
रंग sqrt-encoded bytes म्हणून साठवले जातात (गडद दगडात पट्टे दिसू नयेत); src/sanctum.js ते परत square करते.
"""
import json
import math
import struct

import bpy
import numpy as np
from mathutils import Euler, Vector, bvhtree, kdtree, noise

TAU = math.pi * 2


def col(hexstr):
    """sRGB hex -> linear rgb"""
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


def part(V, F, color):
    V = np.asarray(V, float).reshape(-1, 3)
    C = np.tile(col(color) if isinstance(color, str) else np.asarray(color, float), (len(V), 1))
    return [V, [tuple(int(i) for i in f) for f in F], C]


def rotm(rot):
    return np.array(Euler(rot, 'XYZ').to_matrix())


def xform(p, move=(0, 0, 0), rot=None, scale=None, pivot=(0, 0, 0)):
    V, F, C = p
    V = V - np.array(pivot, float)
    flip = False
    if scale is not None:
        s = np.array(scale, float) * np.ones(3)
        V = V * s
        flip = np.prod(s) < 0
    if rot is not None:
        V = V @ rotm(rot).T
    if flip:
        F = [f[::-1] for f in F]
    return [V + np.array(pivot, float) + np.array(move, float), F, C.copy()]


def mirror(p):
    return xform(p, scale=(-1, 1, 1))


def grid_faces(rows, cols):
    F = []
    for r in range(rows - 1):
        for c in range(cols):
            a, b = r * cols + c, r * cols + (c + 1) % cols
            F.append((a, a + cols, b + cols, b))
    return F


def orient(p):
    """बंद आकाराचे face बाहेरच्या दिशेने आहेत याची खात्री."""
    V, F, C = p
    mid = V.mean(0)
    vol = 0.0
    for f in F:
        a = V[f[0]] - mid
        for i in range(1, len(f) - 1):
            vol += np.dot(a, np.cross(V[f[i]] - mid, V[f[i + 1]] - mid))
    return [V, [f[::-1] for f in F], C] if vol < 0 else p


def ellipsoid(c, r, color, rot=None, seg=16, rings=10):
    V, F = [(0, -1, 0)], []
    for i in range(1, rings):
        t = -math.pi / 2 + math.pi * i / rings
        for j in range(seg):
            a = TAU * j / seg
            V.append((math.cos(t) * math.cos(a), math.sin(t), math.cos(t) * math.sin(a)))
    V.append((0, 1, 0))
    top = len(V) - 1
    for j in range(seg):
        F.append((0, 1 + j, 1 + (j + 1) % seg))
        F.append((top, 1 + (rings - 2) * seg + (j + 1) % seg, 1 + (rings - 2) * seg + j))
    for f in grid_faces(rings - 1, seg):
        F.append(tuple(i + 1 for i in f))
    V = np.array(V) * np.array(r)
    if rot is not None:
        V = V @ rotm(rot).T
    return orient(part(V + np.array(c), F, color))


def spline(pts, n):
    """Catmull-Rom; pts (k,d) -> (n,d)"""
    P = np.asarray(pts, float)
    if len(P) == 2:
        return np.array([P[0] + (P[1] - P[0]) * i / (n - 1) for i in range(n)])
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    k = len(P) - 3
    out = []
    for i in range(n):
        u = i / (n - 1) * k
        s = min(int(u), k - 1)
        t = u - s
        p0, p1, p2, p3 = P[s:s + 4]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                          + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.array(out)


def tube(pts, radii, color, sides=10, n=None, caps=True, flat=1.0, up=(0, 0, 1)):
    """गोल टोकांची निमुळती नळी. flat: up दिशेत चपटेपणा."""
    pts = np.asarray(pts, float)
    radii = [radii] * len(pts) if np.isscalar(radii) else radii
    n = n or max(2, (len(pts) - 1) * 5 + 1)
    P = spline(pts, n)
    R = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    N = np.array(up, float)
    frames = []
    for t in T:
        N = N - t * np.dot(N, t)
        if np.linalg.norm(N) < 1e-5:
            N = np.array((1.0, 0, 0)) - t * t[0]
        N = N / np.linalg.norm(N)
        frames.append((N.copy(), np.cross(t, N)))
    rows = []
    if caps:
        for k in (2, 1):
            a = k / 3 * math.pi / 2
            rows.append((P[0] - T[0] * R[0] * math.sin(a), R[0] * math.cos(a), frames[0]))
    rows += [(P[i], R[i], frames[i]) for i in range(n)]
    if caps:
        for k in (1, 2):
            a = k / 3 * math.pi / 2
            rows.append((P[-1] + T[-1] * R[-1] * math.sin(a), R[-1] * math.cos(a), frames[-1]))
    V = []
    for p, r, (u, v) in rows:
        for j in range(sides):
            a = TAU * j / sides
            V.append(p + u * math.cos(a) * r * flat + v * math.sin(a) * r)
    F = grid_faces(len(rows), sides)
    F.append(tuple(range(sides))[::-1])
    F.append(tuple(range((len(rows) - 1) * sides, len(rows) * sides)))
    return orient(part(V, F, color))


def lathe(profile, color, c=(0, 0, 0), seg=24, sx=1.0, sz=1.0, rib=0, ribs=0, phase=0.0):
    """profile: [(r, y)] खालून वर."""
    V = []
    for r, y in profile:
        for j in range(seg):
            a = TAU * j / seg + phase
            k = 1 - rib + rib * abs(math.sin(a * ribs / 2)) if ribs else 1
            V.append((math.cos(a) * r * k * sx, y, math.sin(a) * r * k * sz))
    F = grid_faces(len(profile), seg)
    F.append(tuple(range(seg))[::-1])
    F.append(tuple(range((len(profile) - 1) * seg, len(profile) * seg)))
    return orient(part(np.array(V) + np.array(c), F, color))


def torus(c, R, r, color, rot=None, arc=(0, TAU), seg=32, sides=6, sx=1.0, sy=1.0):
    """XY प्रतलातील कडे (z कडे तोंड)."""
    full = abs(arc[1] - arc[0] - TAU) < 1e-4
    if not full:
        pts = []
        for i in range(seg + 1):
            a = arc[0] + (arc[1] - arc[0]) * i / seg
            pts.append((math.cos(a) * R * sx, math.sin(a) * R * sy, 0))
        p = tube(pts, r, color, sides=sides, n=seg + 1)
        V = p[0]
    else:
        V, F = [], []
        for i in range(seg):
            a = TAU * i / seg
            for j in range(sides):
                b = TAU * j / sides
                V.append(((R + r * math.cos(b)) * math.cos(a) * sx, (R + r * math.cos(b)) * math.sin(a) * sy, r * math.sin(b)))
        F = grid_faces(seg, sides)
        for j in range(sides):
            a, b = (seg - 1) * sides + j, (seg - 1) * sides + (j + 1) % sides
            F.append((a, j, (j + 1) % sides, b))
        p = orient(part(V, F, color))
        V = p[0]
    if rot is not None:
        V = V @ rotm(rot).T
    return [V + np.array(c), p[1], p[2]]


def box(c, size, color, rot=None):
    s = np.array(size) / 2
    V = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * s
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    if rot is not None:
        V = V @ rotm(rot).T
    return orient(part(V + np.array(c), F, color))


def plate(outline, depth, color, c=(0, 0, 0), rot=None, bulge=0.0):
    """XY मधील (star-shaped) बहुभुज, z मध्ये जाडी."""
    O = np.asarray(outline, float)
    n = len(O)
    mid = O.mean(axis=0)
    V = [(x, y, depth / 2) for x, y in O] + [(x, y, -depth / 2) for x, y in O]
    V += [(mid[0], mid[1], depth / 2 + bulge), (mid[0], mid[1], -depth / 2)]
    F = []
    for i in range(n):
        j = (i + 1) % n
        F += [(2 * n, i, j), (2 * n + 1, n + j, n + i), (i, n + i, n + j, j)]
    p = orient(part(V, F, color))
    V = p[0]
    if rot is not None:
        V = V @ rotm(rot).T
    return [V + np.array(c), p[1], p[2]]


def petal_ring(y, r, h, w, color, n=16, lean=0.5, depth=0.01, sx=1.0, sz=1.0, down=False):
    """कमळ पाकळ्यांची ओळ."""
    out = []
    O = [(-w / 2, 0), (w / 2, 0), (w * 0.52, h * 0.45), (w * 0.2, h * 0.82), (0, h), (-w * 0.2, h * 0.82), (-w * 0.52, h * 0.45)]
    if down:
        O = [(x, -v) for x, v in O]
    for i in range(n):
        a = TAU * i / n
        p = plate(O, depth, color, bulge=depth * 1.8)
        p = xform(p, rot=((-lean if down else lean), 0, 0))
        p = xform(p, move=(0, 0, r))
        p = xform(p, rot=(0, a, 0))
        p[0] = p[0] * np.array((sx, 1, sz)) + np.array((0, y, 0))
        out.append(p)
    return out


def merge(parts):
    V, F, C, n = [], [], [], 0
    for p in parts:
        v, f, c = p[:3]
        V.append(v)
        C.append(c)
        F += [tuple(i + n for i in face) for face in f]
        n += len(v)
    return [np.vstack(V), F, np.vstack(C)]


def place(parts, **kw):
    return [xform(p, **kw) for p in parts]


def _evaluated(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    V = np.array([v.co[:] for v in me.vertices])
    F = [tuple(f.vertices) for f in me.polygons]
    ev.to_mesh_clear()
    return V, F


def fuse(parts, voxel=0.012, tris=2000, smooth=4):
    """भाग एकजीव करा (voxel remesh) -> गुळगुळीत -> decimate. रंग जवळच्या मूळ भागातून."""
    src = merge(parts)
    me = bpy.data.meshes.new('tmp')
    me.from_pydata(src[0].tolist(), [], src[1])
    me.update()
    ob = bpy.data.objects.new('tmp', me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('r', 'REMESH')
    m.mode = 'VOXEL'
    m.voxel_size = voxel
    s = ob.modifiers.new('s', 'SMOOTH')
    s.factor = 0.6
    s.iterations = smooth
    ob.modifiers.new('t', 'TRIANGULATE')
    V, F = _evaluated(ob)
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio = min(1.0, tris / max(1, len(F)))
    V, F = _evaluated(ob)
    bpy.data.objects.remove(ob)
    trees, cols = [], []
    for p in parts:
        trees.append(bvhtree.BVHTree.FromPolygons([Vector(v) for v in p[0]], p[1]))
        cols.append(p[2][0])
    C = []
    for v in V:
        best, bd = 0, 1e9
        for i, tr in enumerate(trees):
            hit = tr.find_nearest(Vector(v))
            if hit[0] is not None and hit[3] < bd:
                best, bd = i, hit[3]
        C.append(cols[best])
    return [V, F, np.array(C)]


def ntris(p):
    return sum(len(f) - 2 for f in p[1])


def decimate(p, ratio):
    """एका भागाचे त्रिकोण कमी करा (रंग जवळच्या मूळ vertex चा)."""
    me = bpy.data.meshes.new('tmp')
    me.from_pydata(p[0].tolist(), [], p[1])
    me.update()
    ob = bpy.data.objects.new('tmp', me)
    bpy.context.scene.collection.objects.link(ob)
    ob.modifiers.new('t', 'TRIANGULATE')
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio = ratio
    V, F = _evaluated(ob)
    bpy.data.objects.remove(ob)
    if np.ptp(p[2], axis=0).max() < 1e-6:
        C = np.tile(p[2][0], (len(V), 1))
    else:
        tree = kdtree.KDTree(len(p[0]))
        for i, v in enumerate(p[0]):
            tree.insert(v, i)
        tree.balance()
        C = np.array([p[2][tree.find(v)[1]] for v in V])
    return [V, F, C]


def keep(p):
    """या भागाचे त्रिकोण budget साठी कमी करू नका."""
    return list(p[:3]) + ['keep']


def speckle(p, amount=0.14, scale=26.0):
    """दगडाचा नैसर्गिक डागाळपणा."""
    V, F, C = p
    k = np.array([1 + amount * noise.noise(Vector(v) * scale) for v in V])
    return [V, F, np.clip(C * k[:, None], 0, 1)]


# ---------- normals + AO ----------
def split_normals(p, angle=44.0):
    V, F, C = p
    fn = []
    for f in F:
        q = V[list(f)]
        nx = np.zeros(3)
        for i in range(len(q)):
            nx += np.cross(q[i], q[(i + 1) % len(q)])
        ln = np.linalg.norm(nx)
        fn.append((nx / ln if ln > 1e-12 else np.zeros(3), ln))
    inc = [[] for _ in V]
    for fi, f in enumerate(F):
        for i in f:
            inc[i].append(fi)
    cos = math.cos(math.radians(angle))
    newV, newC, newN, remap = [], [], [], {}
    for vi, faces in enumerate(inc):
        groups = []
        for fi in sorted(faces, key=lambda k: -fn[k][1]):
            n, a = fn[fi]
            for g in groups:
                if np.dot(n, g[0]) >= cos:
                    g[1].append(fi)
                    g[2] += n * a
                    break
            else:
                groups.append([n, [fi], n * a])
        for _, fl, acc in groups:
            ln = np.linalg.norm(acc)
            for fi in fl:
                remap[(fi, vi)] = len(newV)
            newV.append(V[vi])
            newC.append(C[vi])
            newN.append(acc / ln if ln > 1e-12 else np.array((0, 1.0, 0)))
    tris = []
    for fi, f in enumerate(F):
        ids = [remap[(fi, v)] for v in f]
        for i in range(1, len(ids) - 1):
            tris.append((ids[0], ids[i], ids[i + 1]))
    return np.array(newV), np.array(tris), np.array(newC), np.array(newN)


def _hemi(n=20):
    out = []
    for i in range(n):
        z = 1 - (i + 0.5) / n
        r = math.sqrt(1 - z * z)
        a = i * 2.39996
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    return out


def ao_bake(V, N, tree, dist, strength):
    dirs = _hemi()
    out = np.ones(len(V))
    for i, (v, n) in enumerate(zip(V, N)):
        nv = Vector(n)
        q = Vector((0, 0, 1)).rotation_difference(nv)
        o = Vector(v) + nv * 0.004
        hits = 0.0
        for d in dirs:
            h = tree.ray_cast(o, q @ d, dist)
            if h[0] is not None:
                hits += 1 - 0.6 * h[3] / dist
        out[i] = 1 - strength * min(1.0, hits / len(dirs) * 1.25)
    return out


def bake(model, dist=0.16, strength=0.72, budget=None):
    """model: {material: [parts]} -> {material: (V,T,C,N)} AO सहित. budget: कमाल त्रिकोण."""
    if budget:
        sizes = [ntris(p) for ps in model.values() for p in ps]
        small = sum(n for n in sizes if n <= 40)
        big = sum(sizes) - small
        ratio = min(1.0, max(0.2, (budget - small) / max(1, big)))
        if ratio < 0.98:
            model = {m: [decimate(p, max(ratio, 36 / ntris(p))) if ntris(p) > 40 and len(p) == 3 else p for p in ps] for m, ps in model.items()}
    allp = merge([p for ps in model.values() for p in ps])
    tree = bvhtree.BVHTree.FromPolygons([Vector(v) for v in allp[0]], allp[1])
    out = {}
    for mat, ps in model.items():
        V, T, C, N = split_normals(merge(ps))
        C = C * ao_bake(V, N, tree, dist, strength)[:, None]
        out[mat] = (V, T, C, N)
    return out


# ---------- quantized GLB ----------
class Glb:
    def __init__(self):
        self.bin = bytearray()
        self.views, self.acc, self.meshes, self.nodes = [], [], [], []
        self.stats = []

    def view(self, data, target, stride=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(data), 'target': target}
        if stride:
            v['byteStride'] = stride
        self.bin += data
        self.views.append(v)
        return len(self.views) - 1

    def accessor(self, view, ctype, count, typ, norm=False, mn=None, mx=None):
        a = {'bufferView': view, 'componentType': ctype, 'count': count, 'type': typ}
        if norm:
            a['normalized'] = True
        if mn is not None:
            a['min'], a['max'] = mn, mx
        self.acc.append(a)
        return len(self.acc) - 1

    def add(self, name, baked):
        V, T, C, N = baked
        assert len(V) < 65535, name + ' too big: %d' % len(V)
        lo, hi = V.min(0), V.max(0)
        mid = (lo + hi) / 2
        sc = max(1e-6, float((hi - lo).max()) / 2 / 32000)
        q = np.round((V - mid) / sc).astype(np.int16)
        qp = np.zeros((len(V), 4), np.int16)
        qp[:, :3] = q
        qc = np.full((len(V), 4), 255, np.uint8)
        qc[:, :3] = np.clip(np.round(np.sqrt(np.clip(C, 0, 1)) * 255), 0, 255)
        P = self.accessor(self.view(qp.tobytes(), 34962, 8), 5122, len(V), 'VEC3', False,
                          q.min(0).tolist(), q.max(0).tolist())
        Cc = self.accessor(self.view(qc.tobytes(), 34962, 4), 5121, len(V), 'VEC4', True)
        I = self.accessor(self.view(T.astype(np.uint16).tobytes(), 34963), 5123, T.size, 'SCALAR')
        self.meshes.append({'primitives': [{'attributes': {'POSITION': P, 'COLOR_0': Cc}, 'indices': I}]})
        self.nodes.append({'name': name, 'mesh': len(self.meshes) - 1, 'translation': mid.tolist(), 'scale': [sc] * 3})
        self.stats.append((name, len(V), len(T)))

    def save(self, path):
        doc = {'asset': {'version': '2.0', 'generator': 'gondeshwar tools/blender'},
               'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
               'scene': 0, 'scenes': [{'nodes': list(range(len(self.nodes)))}], 'nodes': self.nodes,
               'meshes': self.meshes, 'accessors': self.acc, 'bufferViews': self.views,
               'buffers': [{'byteLength': len(self.bin)}]}
        js = json.dumps(doc, separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        bn = bytes(self.bin) + b'\0' * (-len(self.bin) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)))
            f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
            f.write(struct.pack('<II', len(bn), 0x004E4942) + bn)
        for s in self.stats:
            print('  %-24s verts %6d tris %6d' % s)
        print('saved', path, (28 + len(js) + len(bn)) // 1024, 'KB; tris', sum(s[2] for s in self.stats))


# ---------- preview ----------
MATS = {'stone': (0.42, 0.0), 'paint': (0.65, 0.0), 'gold': (0.32, 0.85), 'polish': (0.2, 0.05)}


def preview(baked, path, yaw=0.3, size=(560, 660), samples=20, elev=0.12, zoom=1.0, center=None):
    sc = bpy.context.scene
    for o in list(bpy.data.objects):   # factory default cube/light सुद्धा काढा
        bpy.data.objects.remove(o)
    lo, hi = np.full(3, 1e9), np.full(3, -1e9)
    for mat, (V, T, C, N) in baked.items():
        lo, hi = np.minimum(lo, V.min(0)), np.maximum(hi, V.max(0))
        W = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
        me = bpy.data.meshes.new(mat)
        me.from_pydata(W.tolist(), [], T.tolist())
        me.update()
        for poly in me.polygons:
            poly.use_smooth = True
        a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(C):
            a.data[i].color = (c[0], c[1], c[2], 1)
        m = bpy.data.materials.new(mat)
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = MATS[mat.split('.')[0]]
        at = nt.nodes.new('ShaderNodeAttribute')
        at.attribute_name = 'c'
        nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
        me.materials.append(m)
        sc.collection.objects.link(bpy.data.objects.new(mat, me))
    mid = (lo + hi) / 2 if center is None else np.array(center, float)
    ext = max(hi[1] - lo[1], (hi[0] - lo[0]) * size[1] / size[0]) * 1.12 / zoom
    cam = bpy.data.cameras.new('c')
    cam.lens = 85
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    d = ext * 85 / 36 * (1 if size[1] >= size[0] else size[0] / size[1])
    target = Vector((mid[0], -mid[2], mid[1]))
    pos = target + Vector((math.sin(yaw) * math.cos(elev), -math.cos(yaw) * math.cos(elev), math.sin(elev))) * d
    co.location = pos
    co.rotation_euler = (target - pos).to_track_quat('-Z', 'Y').to_euler()
    for loc, power, color in [((-2, -3, 2.6), 150, (1, 0.93, 0.82)), ((3, -2, 0.6), 55, (0.75, 0.82, 1)), ((1.5, 1.5, 2.5), 110, (1, 0.7, 0.45))]:
        li = bpy.data.lights.new('l', 'AREA')
        li.energy, li.color, li.size = power * ext * ext / 4, color, 1.5
        o = bpy.data.objects.new('l', li)
        o.location = target + Vector(loc) * ext / 1.8
        o.rotation_euler = (target - o.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)
    w = sc.world or bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.16, 0.15, 0.16, 1)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
