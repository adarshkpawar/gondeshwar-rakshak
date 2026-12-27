# Shared helpers for the prop scripts:  blender -b -P tools/blender/prop_<x>.py [-- --preview DIR]
# Models are built Z-up (front = -Y). export() writes three.js space (Y-up, front = +Z) as a compact
# quantized GLB (KHR_mesh_quantization: int16 positions, uint8 vertex colours, no textures). Normals are
# not stored: vertices stay split along hard edges, so src/props.js gets them back with computeVertexNormals().
import bpy, math, json, struct, sys, os, random
from mathutils import Vector, Matrix, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MODELS = os.path.join(ROOT, 'assets', 'models')
TAU = math.tau

# name -> (metallic, roughness) used for the preview render; src/props.js has the in-game twins
MATS = {'clay': (0, .82), 'brass': (.85, .34), 'gold': (.9, .24), 'steel': (.95, .22), 'iron': (.6, .5),
        'cloth': (0, .95), 'matte': (0, .8), 'stone': (0, .97), 'flame': (0, 1)}


def lin(c):
    """'#rrggbb' (sRGB) -> linear rgb"""
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def shade(c, k):
    return tuple(max(0.0, min(1.0, x * k)) for x in c)


def grain(p, scale=8.0, amp=.25):
    """brightness multiplier from smooth noise (tarnish, soot, dye variation)"""
    return 1.0 + noise.noise(Vector(p) * scale) * amp


class Part:
    """one mesh with one material; col is rgb tuple or function(pos)->rgb"""

    def __init__(self, mat, smooth=40):
        self.mat, self.smooth = mat, smooth
        self.v, self.f, self.c = [], [], []

    def vert(self, p):
        self.v.append(Vector(p))
        return len(self.v) - 1

    def face(self, idx, col):
        self.f.append(list(idx))
        if callable(col):
            self.c.append([col(self.v[i]) for i in idx])
        else:
            self.c.append([col] * len(idx))

    def grid(self, rows, col, closed=True, flip=False):
        """rows: list of equal-length point lists. closed = each row is a loop. col may be f(row, i)->rgb
        for per-face colour (col.perface = True)"""
        base = [[self.vert(p) for p in r] for r in rows]
        n = len(rows[0])
        if getattr(col, 'pervert', False):          # smooth colour per grid vertex: col(row, i)
            table = {base[j][i]: col(j, i) for j in range(len(rows)) for i in range(n)}
            for j in range(len(rows) - 1):
                for i in range(n if closed else n - 1):
                    k = (i + 1) % n
                    q = [base[j][i], base[j][k], base[j + 1][k], base[j + 1][i]]
                    if flip:
                        q.reverse()
                    self.f.append(q)
                    self.c.append([table[v] for v in q])
            return base
        for j in range(len(rows) - 1):
            for i in range(n if closed else n - 1):
                k = (i + 1) % n
                q = [base[j][i], base[j][k], base[j + 1][k], base[j + 1][i]]
                if flip:
                    q.reverse()
                c = col(j, i) if getattr(col, 'perface', False) else col
                self.face(q, c)
        return base

    def lathe(self, profile, seg, col, at=(0, 0, 0), rfn=None, zfn=None, phase=0.0, M=None):
        """profile [(r,z)] bottom->top. rfn(theta, j)->radius factor, zfn(theta, j)->z offset"""
        rows = []
        for j, (r, z) in enumerate(profile):
            row = []
            for i in range(seg):
                a = TAU * i / seg + phase
                rr = r * (rfn(a, j) if rfn else 1)
                p = Vector((math.cos(a) * rr, math.sin(a) * rr, z + (zfn(a, j) if zfn else 0)))
                if M is not None:
                    p = M @ p
                row.append(p + Vector(at))
            rows.append(row)
        return self.grid(rows, col)

    def tube(self, path, radii, sides, col, closed=False, cap=True, flat=1.0, up=None):
        """sweep a circle (optionally flattened) along path"""
        path = [Vector(p) for p in path]
        n = len(path)
        if not isinstance(radii, (list, tuple)):
            radii = [radii] * n
        rows, prev = [], None
        for i, p in enumerate(path):
            a = path[(i - 1) % n] if (closed or i > 0) else p
            b = path[(i + 1) % n] if (closed or i < n - 1) else p
            t = (b - a).normalized()
            if up is not None:
                u = Vector(up(i) if callable(up) else up)
            else:
                u = prev if prev is not None else (Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0)))
            u = (u - t * u.dot(t)).normalized()
            prev = u
            s = t.cross(u)
            rows.append([p + (u * math.cos(TAU * k / sides) * flat + s * math.sin(TAU * k / sides)) * radii[i]
                         for k in range(sides)])
        if closed:
            rows.append(rows[0])
        base = self.grid(rows, col, flip=True)
        if cap and not closed:
            c = col if not getattr(col, 'perface', False) else col(0, 0)
            self.face(base[0][:], c)
            self.face(base[-1][::-1], c)

    def ball(self, at, r, col, seg=8, rings=5, scale=(1, 1, 1), M=None, bump=0.0):
        prof = [(max(1e-4, math.sin(math.pi * j / rings)) * r, -math.cos(math.pi * j / rings) * r) for j in range(rings + 1)]
        rows = []
        for j, (rr, z) in enumerate(prof):
            row = []
            for i in range(seg):
                a = TAU * i / seg + (j % 2) * math.pi / seg
                k = 1 + (bump if (i + j) % 2 else -bump)
                p = Vector((math.cos(a) * rr * k * scale[0], math.sin(a) * rr * k * scale[1], z * scale[2]))
                if M is not None:
                    p = M @ p
                row.append(p + Vector(at))
            rows.append(row)
        self.grid(rows, col)

    def box(self, at, size, col, M=None):
        sx, sy, sz = (s / 2 for s in size)
        pts = [Vector((x, y, z)) for z in (-sz, sz) for y in (-sy, sy) for x in (-sx, sx)]
        if M is not None:
            pts = [M @ p for p in pts]
        ids = [self.vert(p + Vector(at)) for p in pts]
        for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
            self.face([ids[i] for i in q], col)


def perface(fn):
    fn.perface = True
    return fn


def pervert(fn):
    fn.pervert = True
    return fn


def rot(axis, ang):
    return Matrix.Rotation(ang, 3, axis)


# ---------- Blender objects ----------
def material(name):
    key = 'prop_' + name
    m = bpy.data.materials.get(key)
    if m:
        return m
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    att = nt.nodes.new('ShaderNodeAttribute')
    att.attribute_name = 'col'
    nt.links.new(att.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value, bsdf.inputs['Roughness'].default_value = MATS[name]
    if name == 'flame':
        nt.links.new(att.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 3
    return m


def to_object(name, part):
    me = bpy.data.meshes.new(name)
    me.from_pydata(part.v, [], part.f)
    col = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER')
    li = 0
    for poly, cs in zip(me.polygons, part.c):
        for c in cs:
            col.data[li].color = (*c, 1)
            li += 1
        poly.use_smooth = part.smooth > 0
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(part.smooth or 0)
    me.materials.append(material(part.mat))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(7)


# ---------- GLB ----------
def _prim_data(ob):
    me = ob.data
    me.calc_normals_split()
    me.calc_loop_triangles()
    cols = me.color_attributes['col'].data
    pos, nor, col, idx, seen = [], [], [], [], {}
    for t in me.loop_triangles:
        if t.area < 1e-10:
            continue
        for k in range(3):
            v = me.vertices[t.vertices[k]].co
            n = t.split_normals[k]
            c = cols[t.loops[k]].color
            p = (v.x, v.z, -v.y)
            nn = tuple(int(round(max(-1, min(1, a)) * 127)) for a in (n[0], n[2], -n[1]))
            cc = tuple(int(round(max(0, min(1, a)) * 255)) for a in c[:3])
            key = (tuple(round(a, 5) for a in p), tuple(a // 6 for a in nn), cc)
            i = seen.get(key)
            if i is None:
                i = seen[key] = len(pos)
                pos.append(p), nor.append(nn), col.append(cc)
            idx.append(i)
    return pos, nor, col, idx


def export(filename, props):
    """props: {name: [Part, ...]}. One node per prop, one primitive per part (material name = key)."""
    objs = {name: [to_object(f'{name}.{i}', p) for i, p in enumerate(parts) if p.f] for name, parts in props.items()}
    blob = bytearray()
    views, accs, meshes, nodes, mats = [], [], [], [], []
    tris = 0

    def view(data, stride=None, target=34962):
        while len(blob) % 4:
            blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target}
        if stride:
            v['byteStride'] = stride
        blob.extend(data)
        views.append(v)
        return len(views) - 1

    def acc(v, ctype, count, typ, **kw):
        accs.append({'bufferView': v, 'componentType': ctype, 'count': count, 'type': typ, **kw})
        return len(accs) - 1

    for name, obs in objs.items():
        data = [_prim_data(o) for o in obs]
        allp = [p for d in data for p in d[0]]
        lo = [min(p[i] for p in allp) for i in range(3)]
        hi = [max(p[i] for p in allp) for i in range(3)]
        cen = [(a + b) / 2 for a, b in zip(lo, hi)]
        half = max(max(b - a for a, b in zip(lo, hi)) / 2, 1e-6)
        prims = []
        for o, (pos, nor, col, idx) in zip(obs, data):
            assert len(pos) < 65536, name
            mname = o.data.materials[0].name[5:]
            if mname not in mats:
                mats.append(mname)
            q = [[int(round((p[i] - cen[i]) / half * 32767)) for i in range(3)] for p in pos]
            a_p = acc(view(b''.join(struct.pack('<3hH', *p, 0) for p in q), 8), 5122, len(q), 'VEC3', normalized=True,
                      min=[min(p[i] for p in q) for i in range(3)], max=[max(p[i] for p in q) for i in range(3)])
            a_c = acc(view(b''.join(struct.pack('<4B', *c, 255) for c in col), 4), 5121, len(col), 'VEC4', normalized=True)
            a_i = acc(view(struct.pack(f'<{len(idx)}H', *idx), target=34963), 5123, len(idx), 'SCALAR')
            prims.append({'attributes': {'POSITION': a_p, 'COLOR_0': a_c}, 'indices': a_i, 'material': mats.index(mname)})
            tris += len(idx) // 3
            if '--stats' in sys.argv:
                print(f'STAT {name}.{mname}: {len(pos)} verts {len(idx) // 3} tris')
        meshes.append({'primitives': prims})
        nodes.append({'name': name, 'mesh': len(meshes) - 1, 'translation': cen, 'scale': [half] * 3})
    gltf = {'asset': {'version': '2.0', 'generator': 'prop_lib'}, 'extensionsUsed': ['KHR_mesh_quantization'],
            'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
            'nodes': nodes, 'meshes': meshes, 'materials': [{'name': m} for m in mats],
            'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    blob += b'\0' * (-len(blob) % 4)
    os.makedirs(MODELS, exist_ok=True)
    path = os.path.join(MODELS, filename)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)))
        f.write(struct.pack('<I4s', len(js), b'JSON') + js)
        f.write(struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(f'EXPORT {filename}: {tris} tris, {os.path.getsize(path) / 1024:.0f} KB')
    preview(filename, objs)


# ---------- preview render ----------
def preview(filename, objs, size=(1400, 900)):
    if '--preview' not in sys.argv:
        return
    out = sys.argv[sys.argv.index('--preview') + 1]
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    sc = bpy.context.scene
    items = []
    for name, obs in objs.items():
        if only and name not in only:
            for o in obs:
                o.hide_render = True
            continue
        pts = [o.matrix_world @ v.co for o in obs for v in o.data.vertices]
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        items.append((obs, lo, hi))
    # normalise every prop to the same visual size, lay out in a grid
    cols = math.ceil(math.sqrt(len(items) * size[0] / size[1]))
    rows = math.ceil(len(items) / cols)
    for k, (obs, lo, hi) in enumerate(items):
        ext = hi - lo
        s = .9 / max(ext.x, ext.z, ext.y * .8)
        cx, cz = (k % cols) - (cols - 1) / 2, (rows - 1) / 2 - k // cols
        c = (lo + hi) / 2
        for o in obs:
            o.scale = (s, s, s)
            o.location = Vector((cx, 0, cz)) - c * s
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(cols, rows * size[0] / size[1]) * 1.04
    co = bpy.data.objects.new('cam', cam)
    elev = math.radians(float(sys.argv[sys.argv.index('--elev') + 1]) if '--elev' in sys.argv else 18)
    az = math.radians(float(sys.argv[sys.argv.index('--az') + 1]) if '--az' in sys.argv else 0)
    if az:
        for obs, lo, hi in items:
            for o in obs:
                piv = o.location + (lo + hi) / 2 * o.scale.x
                o.rotation_euler.z = az
                o.location = piv - Matrix.Rotation(az, 3, 'Z') @ ((lo + hi) / 2 * o.scale.x)
    co.location = (0, -10 * math.cos(elev), 10 * math.sin(elev))
    co.rotation_euler = (math.pi / 2 - elev, 0, 0)
    sc.collection.objects.link(co)
    sc.camera = co
    for nm, energy, ang in (('sun', 3.2, (50, 0, 35)), ('fill', 1.0, (70, 0, -60))):
        l = bpy.data.lights.new(nm, 'SUN')
        l.energy = energy
        lo_ = bpy.data.objects.new(nm, l)
        lo_.rotation_euler = [math.radians(a) for a in ang]
        sc.collection.objects.link(lo_)
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.32, .38, .48, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = .9
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 20
    sc.cycles.use_denoising = False
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 2
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.filepath = os.path.join(out, filename.replace('.glb', '.png'))
    bpy.ops.render.render(write_still=True)
