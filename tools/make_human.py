#!/usr/bin/env python3
"""MakeHuman (CC0 assets) -> assets/human/human.json : game साठी हलका मानवी mesh + सांधे + weights.
वापर: python3 -I tools/make_human.py <makehuman-files-folder>"""
import sys, json, base64, struct, os
src = sys.argv[1]
def rd(n): return os.path.join(src, n)

verts, faces, group = [], {}, None
for line in open(rd('base.obj')):
    p = line.split()
    if not p: continue
    if p[0] == 'v': verts.append([float(p[1]), float(p[2]), float(p[3])])
    elif p[0] == 'g': group = p[1]
    elif p[0] == 'f': faces.setdefault(group, []).append([int(a.split('/')[0]) - 1 for a in p[1:]])

def target(name):
    d = {}
    for line in open(rd(name + '.target')):
        p = line.split()
        if len(p) == 4 and not p[0].startswith('#'): d[int(p[0])] = (float(p[1]), float(p[2]), float(p[3]))
    return d

VARIANTS = {
    'man':    [('asian-male-young', 1.0)],
    'woman':  [('asian-female-young', 1.0)],
    'strong': [('asian-male-young', 1.0), ('universal-male-young-maxmuscle-averageweight', 1.0)],
    'elder':  [('asian-female-old', 1.0)],
}
skel = json.load(open(rd('default.mhskel')))
weights = json.load(open(rd('default_weights.mhw')))['weights']

# 163 हाडे -> game ची 27 हाडे
ORDER = ['hips', 'spine', 'chest', 'neck', 'head']
for s in 'LR': ORDER += [f'{b}_{s}' for b in ('clav', 'uarm', 'farm', 'hand', 'fing', 'fingb', 'thigh', 'shin', 'foot')]
PIVOT = {'hips': 'spine05', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'LR':
    PIVOT.update({f'clav_{s}': f'clavicle.{s}', f'uarm_{s}': f'upperarm01.{s}', f'farm_{s}': f'lowerarm01.{s}',
                  f'hand_{s}': f'wrist.{s}', f'fing_{s}': f'finger3-1.{s}', f'fingb_{s}': f'finger3-2.{s}',
                  f'thigh_{s}': f'upperleg01.{s}', f'shin_{s}': f'lowerleg01.{s}', f'foot_{s}': f'foot.{s}'})
def game_bone(b):
    s = b[-1] if b.endswith(('.L', '.R')) else ''
    n = b[:-2] if s else b
    if n in ('root', 'pelvis', 'spine05'): return 'hips'
    if n == 'spine04' or n == 'spine03': return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'clav_' + s
    if n.startswith('upperarm'): return 'uarm_' + s
    if n.startswith('lowerarm'): return 'farm_' + s
    if n == 'wrist' or n.startswith('metacarpal') or n.startswith('finger1'): return 'hand_' + s
    if n.startswith('finger'): return ('fing_' if n.endswith('-1') else 'fingb_') + s
    if n.startswith('upperleg'): return 'thigh_' + s
    if n.startswith('lowerleg'): return 'shin_' + s
    if n.startswith(('foot', 'toe')): return 'foot_' + s
    return 'head'

body_faces = faces['body']
eye_faces = faces['helper-l-eye'] + faces['helper-r-eye']
used = sorted({i for f in body_faces + eye_faces for i in f})
remap = {v: i for i, v in enumerate(used)}
infl = [dict() for _ in used]
for bone, lst in weights.items():
    gi = ORDER.index(game_bone(bone))
    for vi, w in lst:
        if vi in remap: infl[remap[vi]][gi] = infl[remap[vi]].get(gi, 0) + w
eye_set = {i for f in eye_faces for i in f}
ji, jw = bytearray(), bytearray()
for k, v in enumerate(used):
    d = infl[k]
    if v in eye_set or not d: d = {ORDER.index('head'): 1.0}
    top = sorted(d.items(), key=lambda x: -x[1])[:4]
    tot = sum(w for _, w in top)
    q = [round(w / tot * 255) for _, w in top]
    q[0] += 255 - sum(q)
    while len(top) < 4: top.append((0, 0)); q.append(0)
    ji += bytes(i for i, _ in top); jw += bytes(q)

def tris(fs):
    out = []
    for f in fs:
        a = [remap[i] for i in f]
        out += [a[0], a[1], a[2]]
        if len(a) == 4: out += [a[0], a[2], a[3]]
    return out
b64 = lambda b: base64.b64encode(bytes(b)).decode()
u16 = lambda a: b64(struct.pack('<%dH' % len(a), *a))

def mean(ids, co): return [sum(co[i][k] for i in ids) / len(ids) for k in range(3)]
out = {'bones': ORDER, 'n': len(used), 'body': u16(tris(body_faces)), 'eyes': u16(tris(eye_faces)), 'ji': b64(ji), 'jw': b64(jw), 'variants': {}}
for name, mix in VARIANTS.items():
    co = [v[:] for v in verts]
    for t, w in mix:
        for i, d in target(t).items():
            for k in range(3): co[i][k] += d[k] * w
    floor = min(co[i][1] for f in body_faces for i in f)
    M = lambda p: [round(p[0] * 0.1, 5), round((p[1] - floor) * 0.1, 5), round(p[2] * 0.1, 5)]
    def joint(bone, end): return M(mean(skel['joints'][skel['bones'][bone][end]], co))
    pos = []
    for v in used: pos += [int(round(c * 10000)) for c in M(co[v])]
    piv = {g: joint(PIVOT[g], 'head') for g in ORDER}
    ends = {f'fingb_{s}': joint(f'finger3-3.{s}', 'tail') for s in 'LR'}
    for s in 'LR': ends[f'foot_{s}'] = joint(f'toe3-3.{s}', 'tail')
    ends['head'] = joint('head', 'tail')
    out['variants'][name] = {
        'pos': b64(struct.pack('<%dh' % len(pos), *pos)), 'pivot': piv, 'end': ends,
        'eye_L': M(mean(sorted({i for f in faces['helper-l-eye'] for i in f}), co)),
        'eye_R': M(mean(sorted({i for f in faces['helper-r-eye'] for i in f}), co)),
        'mouth': joint('oris05', 'tail'),
        'height': round((max(co[i][1] for f in body_faces for i in f) - floor) * 0.1, 3),
    }
dst = os.path.join(os.path.dirname(__file__), '..', 'assets', 'human', 'human.json')
json.dump(out, open(dst, 'w'), separators=(',', ':'))
print('vertices', len(used), 'size KB', os.path.getsize(dst) // 1024)
for n, v in out['variants'].items():
    print(n, v['height'], 'eyeL', v['eye_L'], 'eyeR', v['eye_R'], 'mouth', v['mouth'])
p = out['variants']['man']['pivot']
for k in ('hips', 'chest', 'neck', 'head', 'uarm_L', 'farm_L', 'hand_L', 'fing_L', 'thigh_L', 'shin_L', 'foot_L'): print(k, p[k])
