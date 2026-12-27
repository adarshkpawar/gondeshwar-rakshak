// गोंदेश्वर मंदिर समूह, सिन्नर — कलात्मक 3D पुनर्रचना. 1 unit = 1 मीटर, +X = पूर्व, +Z = दक्षिण.
// आधार: 125×95 फूट जगती (≈38×29 m), पंचायतन रचना (मुख्य शिवमंदिर + 4 उपमंदिरे), पूर्वेला नंदी मंडप.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ashlar, rough, paving, frieze, panel, arches } from './textures.js';
import { buildNature } from './nature.js';

export const PLAT = { x: 19, z: 14.5, h: 2.2 };
export const STAIRS = [
  { x1: 19, x2: 22.8, z1: -3, z2: 3, axis: 'x', dir: 1, foot: [23.8, 0], top: [17.5, 0] },
  { x1: -2, x2: 5, z1: 14.5, z2: 18.3, axis: 'z', dir: 1, foot: [1.5, 19.3], top: [1.5, 13] },
  { x1: -2, x2: 5, z1: -18.3, z2: -14.5, axis: 'z', dir: -1, foot: [1.5, -19.3], top: [1.5, -13] },
];
export const colliders = [];            // {x1,x2,z1,z2,y1,y2}
export const camBlocks = [];            // फक्त कॅमेऱ्यासाठी
export const SHRINES = [
  { id: 'ganesh', name: 'गणेश मंदिर', x: 14, z: 10.5 },
  { id: 'vishnu', name: 'विष्णू मंदिर', x: -14, z: 10.5 },
  { id: 'surya', name: 'सूर्य मंदिर', x: -14, z: -10.5 },
  { id: 'parvati', name: 'पार्वती मंदिर', x: 14, z: -10.5 },
];

export function groundHeight(x, z) {
  if (Math.abs(x) <= PLAT.x && Math.abs(z) <= PLAT.z) return PLAT.h;
  for (const s of STAIRS) {
    if (x < s.x1 || x > s.x2 || z < s.z1 || z > s.z2) continue;
    let t;
    if (s.axis === 'x') t = (s.x2 - x) / (s.x2 - s.x1);
    else t = s.dir > 0 ? (s.z2 - z) / (s.z2 - s.z1) : (z - s.z1) / (s.z2 - s.z1);
    return PLAT.h * Math.min(1, Math.max(0, t));
  }
  return 0;
}

function collide(x, z, w, d, y1, y2) { colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1, y2 }); }

// ---------- geometry bucket (merge by material) ----------
// 'carved' = उंचीत बरोबर बसणारा कोरीव पट्टा, 'panel' = एक पूर्ण चित्र, बाकी = जगाच्या मापाने box projection
function Builder(mats) {
  const buckets = {};
  const add = (mat, geo, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    g.computeBoundingBox(); const bb = g.boundingBox, hgt = bb.max.y - bb.min.y || 1;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), side = ax > az;
      const along = side ? (n.getX(i) > 0 ? -p.getZ(i) : p.getZ(i)) : (n.getZ(i) > 0 ? p.getX(i) : -p.getX(i));
      if (mat === 'panel' && ay < 0.7) {
        const lo = side ? (n.getX(i) > 0 ? -bb.max.z : bb.min.z) : (n.getZ(i) > 0 ? bb.min.x : -bb.max.x), span = side ? bb.max.z - bb.min.z : bb.max.x - bb.min.x;
        uv.setXY(i, (along - lo) / (span || 1), (p.getY(i) - bb.min.y) / hgt);
      } else if (mat === 'carved' && ay < 0.7) uv.setXY(i, along / (hgt * 4), (p.getY(i) - bb.min.y) / hgt);
      else if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
      else uv.setXY(i, along / 3, p.getY(i) / 3);
    }
    (buckets[mat] ||= []).push(g);
  };
  return {
    add,
    box: (m, w, h, d, x, y, z, ry) => add(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry),
    cyl: (m, rt, rb, h, x, y, z, seg = 12, ry) => add(m, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, ry),
    lathe: (m, pts, x, y, z, seg = 16, ry) => add(m, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), x, y, z, ry),
    finish(group) {
      for (const k in buckets) {
        const mesh = new THREE.Mesh(mergeGeometries(buckets[k]), mats[k]); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      }
      return group;
    },
  };
}

// ---------- architectural parts ----------
// रथ-प्रक्षेपांची (तारकाकृती) तलरचना
function planShape(w, out = 0, depth = 1) {
  const a = w / 2 + out, b1 = w * 0.33 + out, b2 = w * 0.18 + out, k = (w / 7) * depth, p1 = 0.24 * k, p2 = 0.48 * k;
  const side = [[-a, a], [-b1, a], [-b1, a + p1], [-b2, a + p1], [-b2, a + p2], [b2, a + p2], [b2, a + p1], [b1, a + p1], [b1, a]];
  const pts = [];
  for (let r = 0; r < 4; r++) for (let [x, y] of side) { for (let i = 0; i < r; i++) [x, y] = [y, -x]; pts.push(new THREE.Vector2(x, y)); }
  return new THREE.Shape(pts);
}
function prism(B, m, w, out, h, x, y, z, depth) {
  const g = new THREE.ExtrudeGeometry(planShape(w, out, depth), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  B.add(m, g, x, y, z); return y + h;
}
// अधिष्ठान / कपोत: [उंची, बाहेर, material] थर
function mouldings(B, x, z, w, y, layers) { for (const [h, out, m] of layers) y = prism(B, m || 'stone', w, out, h, x, y, z); return y; }

// भिंत: तारकाकृती गाभा + कोरीव पट्टे + देवकोष्ठ + अर्धस्तंभ
function wall(B, x, z, w, y, h, skip) {
  prism(B, 'stone', w, 0, h, x, y, z);
  for (const [f, t, out, m] of [[0.0, 0.11, 0.09, 'carved'], [0.11, 0.035, 0.2, 'light'], [0.71, 0.035, 0.14, 'light'], [0.745, 0.13, 0.08, 'carved'], [0.93, 0.07, 0.2, 'light']]) prism(B, m, w, out, h * t, x, y + h * f, z);
  const k = w / 7, faces = [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]];
  for (const [nx, nz, turn] of faces) {
    if (skip && nx === skip) continue;
    const at = (off, out) => [x + (turn ? nx * (w / 2 + out) : off), z + (turn ? off : nz * (w / 2 + out))];
    const box = (m, bw, bh, bd, off, yy, out) => { const [px, pz] = at(off, out); B.box(m, turn ? bd : bw, bh, turn ? bw : bd, px, yy, pz); };
    const out = 0.48 * k, ph = h * 0.46, pw = w * 0.2;
    box('panel', pw, ph, 0.14, 0, y + h * 0.18, out + 0.05);
    for (const s of [-1, 1]) {
      box('light', 0.11 * k + 0.03, ph + 0.16, 0.22, s * (pw / 2 + 0.07), y + h * 0.16, out + 0.06);
      box('panel', w * 0.1, ph * 0.82, 0.1, s * w * 0.255, y + h * 0.2, 0.24 * k + 0.04);
      box('light', 0.1, h * 0.55, 0.12, s * w * 0.47, y + h * 0.16, 0.03); box('light', 0.1, h * 0.55, 0.12, s * w * 0.385, y + h * 0.16, 0.03);
    }
    let yy = y + h * 0.16 + ph + 0.16;                                             // कोष्ठावरील उतरते छोटे शिखर
    for (let i = 0; i < 4; i++) { box('dark', pw * (1.25 - i * 0.27), h * 0.03, 0.34 - i * 0.05, 0, yy, out + 0.08); yy += h * 0.03; }
    box('light', pw * 1.35, h * 0.035, 0.36, 0, y + h * 0.135, out + 0.08);
  }
}
function kalasha(B, x, y, z, s, m = 'light') {
  B.lathe(m, [[0, 0], [0.34, 0.02], [0.22, 0.14], [0.52, 0.32], [0.55, 0.5], [0.3, 0.68], [0.16, 0.72], [0.3, 0.8], [0.12, 0.9], [0.2, 1.02], [0.07, 1.14], [0, 1.34]].map(([r, h]) => [r * s, h * s]), x, y, z, 16);
}
function ribbed(r, ribs = 20) {   // पन्हळ्या असलेला आमलक
  const g = new THREE.SphereGeometry(r, ribs * 6, 10); g.scale(1, 0.46, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.14 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * ribs / 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
function amalaka(B, x, y, z, r) {
  B.cyl('stone', r * 0.66, r * 0.72, r * 0.34, x, y, z, 24);
  B.add('stone', ribbed(r * 1.08), x, y + r * 0.34 + r * 0.46, z);
  B.cyl('light', r * 0.5, r * 0.62, r * 0.18, x, y + r * 1.2, z, 20);
  kalasha(B, x, y + r * 1.36, z, r * 0.8);
  return y + r * 2.2;
}
// लघुशिखर (कूट)
function kuta(B, x, y, z, s, h) {
  B.box('dark', s * 1.25, h * 0.2, s * 1.25, x, y, z);
  B.lathe('stone', [[s * 0.72, 0], [s * 0.6, h * 0.16], [s * 0.6, h * 0.3], [s * 0.46, h * 0.34], [s * 0.3, h * 0.56], [s * 0.45, h * 0.64], [s * 0.12, h * 0.72], [s * 0.16, h * 0.8], [0, h * 0.9]], x, y + h * 0.2, z, 8, Math.PI / 8);
}
// भूमिज शिखर: चार लता (गवाक्ष-जाळीचे मधले पट्टे) + कोपऱ्यांत लघुशिखरांच्या रांगा
function shikhara(B, x, z, y, w, h, tiers = 15, rows = 5) {
  const rad = (t) => (w / 2) * (1 - 0.7 * Math.pow(t, 1.7));
  const th = h / tiers;
  for (let i = 0; i < tiers; i++) {
    const r = rad(i / tiers), r2 = rad((i + 1) / tiers);
    prism(B, i % 2 ? 'dark' : 'stone', r * 1.56, 0, th * 0.74, x, y + i * th, z, 0.8);
    prism(B, 'light', r * 1.56, r * 0.07, th * 0.26, x, y + i * th + th * 0.74, z, 0.8);
    const sw = r * 0.52;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {   // लता
      const reach = (r + r2) / 2 * 0.97;
      B.box('gava', nx ? 0.3 : sw, th * 1.02, nx ? sw : 0.3, x + nx * reach, y + i * th, z + nz * reach);
      B.box('light', nx ? 0.36 : sw * 1.16, th * 0.14, nx ? sw * 1.16 : 0.36, x + nx * reach, y + i * th + th * 0.86, z + nz * reach);
    }
  }
  for (let k = 0; k < rows; k++) {
    const t = k / (rows + 0.6), r = rad(t), s = (w / 10.5) * (1 - t * 0.5), yy = y + t * h;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [fa, fb] of [[0.8, 0.8], [0.5, 0.92], [0.92, 0.5]])
      kuta(B, x + a * r * fa, yy, z + b * r * fb, s * (fa === fb ? 1.12 : 0.94), h / (rows + 0.9));
  }
  // शुकनास (पूर्वेकडील मोठी कमान)
  const sx = x + w / 2 - 0.45;
  B.box('stone', 1.0, h * 0.2, w * 0.4, sx, y, z); B.box('light', 1.2, h * 0.025, w * 0.45, sx, y + h * 0.2, z);
  B.add('gava', new THREE.CylinderGeometry(w * 0.17, w * 0.17, 0.7, 24, 1, false, 0, Math.PI), sx + 0.2, y + h * 0.225, z, 0, 0, Math.PI / 2);
  B.add('light', new THREE.TorusGeometry(w * 0.175, w * 0.016, 8, 24, Math.PI), sx + 0.56, y + h * 0.225, z, Math.PI / 2);
  kalasha(B, sx + 0.2, y + h * 0.225 + w * 0.17, z, w * 0.06);
  return amalaka(B, x, y + h, z, rad(1) * 1.02);
}
function pillar(B, x, z, y, h, r = 0.32) {
  const R = r / 0.32;
  B.box('stone', r * 2.9, 0.2, r * 2.9, x, y, z); B.box('light', r * 2.55, 0.12, r * 2.55, x, y + 0.2, z);
  let yy = y + 0.32;
  const sq = h * 0.3; B.box('dark', r * 2.1, sq, r * 2.1, x, yy, z);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B.box('panel', nx ? 0.04 : r * 1.5, sq * 0.78, nx ? r * 1.5 : 0.04, x + nx * r * 1.06, yy + sq * 0.1, z + nz * r * 1.06);
  yy += sq;
  B.box('light', r * 2.3, 0.08, r * 2.3, x, yy, z); yy += 0.08;
  B.cyl('stone', r * 0.98, r * 1.02, h * 0.25, x, yy, z, 8, Math.PI / 8); yy += h * 0.25;
  B.cyl('carved', r * 1.08, r * 1.08, h * 0.09, x, yy, z, 24); yy += h * 0.09;
  B.cyl('stone', r * 0.86, r * 0.92, h * 0.12, x, yy, z, 24); yy += h * 0.12;
  B.lathe('light', [[r * 0.86, 0], [r * 1.2, 0.04], [r * 1.05, 0.1], [r * 1.55, 0.2], [r * 1.5, 0.27], [r * 1.05, 0.3]], x, yy, z, 24); yy += 0.3;
  const left = y + h - yy;                                                                    // भरणी + कीचक-हस्त
  B.box('stone', r * 2, left, r * 2, x, yy, z);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B.add('dark', new THREE.BoxGeometry(nx ? r * 1.3 : r * 0.9, left * 0.55, nx ? r * 0.9 : r * 1.3), x + nx * r * 1.35, y + h - left * 0.45, z + nz * r * 1.35, 0, nz * -0.3, nx * 0.3);
  B.box('light', r * 3.3, 0.14 * R, r * 3.3, x, y + h - 0.14 * R, z);
}
// फांसना छत: उतरते थर + कडेला कूट
function slope(B, m, wb, db, wt, dt, h, x, y, z) {   // आयताकार छिन्न-पिरॅमिड
  const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setX(i, p.getX(i) * (top ? wt : wb)); p.setZ(i, p.getZ(i) * (top ? dt : db)); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); B.add(m, flat, x, y + h / 2, z);
}
function tierRoof(B, x, z, y, w, d, n) {
  B.box('light', w + 0.7, 0.1, d + 0.7, x, y, z); slope(B, 'dark', w + 0.7, d + 0.7, w * 0.96, d * 0.96, 0.28, x, y + 0.1, z); y += 0.38;
  for (let i = 0; i < n; i++) {
    const f = 1 - i / (n + 0.5), ww = w * f, dd = d * f;
    B.box('carved', ww * 0.9, 0.2, dd * 0.9, x, y, z); y += 0.2;
    slope(B, 'stone', ww + 0.3, dd + 0.3, ww * 0.86, dd * 0.86, 0.24, x, y, z); y += 0.24;
    const nx = Math.max(2, Math.round(ww / 0.85)), nz = Math.max(2, Math.round(dd / 0.85));
    for (const s of [-1, 1]) {
      for (let k = 0; k <= nx; k++) kuta(B, x - ww * 0.43 + (ww * 0.86 * k) / nx, y - 0.04, z + s * dd * 0.43, 0.2 * (0.7 + f * 0.3), 0.42);
      for (let k = 1; k < nz; k++) kuta(B, x + s * ww * 0.43, y - 0.04, z - dd * 0.43 + (dd * 0.86 * k) / nz, 0.2 * (0.7 + f * 0.3), 0.42);
    }
  }
  return amalaka(B, x, y, z, Math.min(w, d) * 0.12);
}
function nandi(B, x, y, z, s) {
  const V = (a, b, c) => new THREE.Vector3(x + a * s, y + b * s, z + c * s);
  const ell = (m, rx, ry, rz, a, b, c, rot = 0) => { const g = new THREE.SphereGeometry(1, 28, 20); g.scale(rx * s, ry * s, rz * s); g.rotateZ(rot); const p = V(a, b, c); B.add(m, g, p.x, p.y, p.z); };
  const limb = (a, b, r0, r1 = r0, m = 'nandi') => {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1 * s, r0 * s, d.length(), 16); g.translate(0, d.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); B.add(m, g, a.x, a.y, a.z);
    for (const [p, r] of [[a, r0], [b, r1]]) B.add(m, new THREE.SphereGeometry(r * s, 14, 10), p.x, p.y, p.z);
  };
  B.box('carved', 3.3 * s, 0.34 * s, 1.95 * s, x, y, z); B.box('light', 3.45 * s, 0.09 * s, 2.1 * s, x, y + 0.34 * s, z);
  ell('nandi', 1.1, 0.62, 0.66, 0.2, 1.0, 0); ell('nandi', 0.62, 0.66, 0.6, 0.85, 1.02, 0); ell('nandi', 0.6, 0.62, 0.55, -0.55, 1.08, 0); ell('nandi', 0.36, 0.36, 0.32, -0.35, 1.68, 0);
  limb(V(-0.72, 1.2, 0), V(-1.22, 1.88, 0), 0.4, 0.24);                          // मान
  limb(V(-0.85, 0.95, 0), V(-1.28, 1.62, 0), 0.13, 0.07);                        // गळकंबळ
  ell('nandi', 0.3, 0.29, 0.27, -1.34, 2.0, 0); limb(V(-1.4, 1.98, 0), V(-1.78, 1.7, 0), 0.22, 0.13);
  for (const k of [-1, 1]) {
    ell('nandi', 0.035, 0.05, 0.05, -1.55, 2.08, k * 0.21); ell('nandi', 0.09, 0.07, 0.24, -1.24, 2.02, k * 0.38);
    limb(V(-1.3, 2.22, k * 0.14), V(-1.36, 2.44, k * 0.27), 0.065, 0.045, 'light'); limb(V(-1.36, 2.44, k * 0.27), V(-1.47, 2.55, k * 0.27), 0.045, 0.012, 'light');
    limb(V(-0.6, 0.86, k * 0.44), V(-1.12, 0.6, k * 0.58), 0.2, 0.13); limb(V(-1.12, 0.6, k * 0.58), V(-0.55, 0.55, k * 0.68), 0.13, 0.1);
    ell('nandi', 0.5, 0.38, 0.22, 0.85, 0.82, k * 0.55); limb(V(0.92, 0.58, k * 0.68), V(0.25, 0.54, k * 0.72), 0.16, 0.1);
  }
  limb(V(1.4, 1.15, 0), V(1.45, 0.62, 0.45), 0.08, 0.045); ell('nandi', 0.2, 0.09, 0.09, 1.3, 0.52, 0.56);
  for (const [r, a, b, m] of [[0.4, -0.93, 1.45, 'saffron'], [0.33, -1.07, 1.65, 'gold']]) { const p = V(a, b, 0); B.add(m, new THREE.TorusGeometry(r * s, 0.035 * s, 8, 28), p.x, p.y, p.z, Math.PI / 2, 0, -0.62); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; const p = V(-0.93 + Math.cos(a) * 0.33, 1.43 + Math.cos(a) * 0.23, Math.sin(a) * 0.4); B.add('gold', new THREE.SphereGeometry(0.045 * s, 8, 6), p.x, p.y, p.z); }
  B.box('saffron', 0.7 * s, 0.05 * s, 0.95 * s, x + 0.35 * s, y + 1.6 * s, z);
}
function doorway(B, x, z, y, w, h, face) {   // अनेक शाखांची कोरीव द्वारचौकट; face = ±1 (x दिशा)
  B.box('void', 0.06, h, w, x, y, z);
  [['carved', 0.1], ['light', 0.07], ['carved', 0.16], ['dark', 0.1]].reduce((off, [m, t], i) => {
    const fx = x + face * (0.03 + (3 - i) * 0.035);
    for (const k of [-1, 1]) B.box(m === 'carved' ? 'panel' : m, 0.14 - i * 0.012, h + off + t, t, fx, y, z + k * (w / 2 + off + t / 2));
    B.box(m, 0.14 - i * 0.012, t, w + 2 * (off + t), fx, y + h + off, z);
    return off + t;
  }, 0);
  B.box('carved', 0.24, 0.4, w + 1.1, x + face * 0.06, y + h + 0.45, z); B.box('gold', 0.05, 0.05, w + 0.3, x + face * 0.17, y + h + 0.02, z);
  B.cyl('light', 0.55, 0.62, 0.07, x + face * 0.55, y, z, 24);                       // चंद्रशिळा
}

function smallShrine(B, sx, sz, face) {   // face: +1 = +x कडे तोंड
  const y0 = PLAT.h, cx = sx - face * 0.9;
  const y = mouldings(B, cx, sz, 2.7, y0, [[0.22, 0.42], [0.1, 0.28, 'light'], [0.3, 0.2, 'carved'], [0.14, 0.34, 'dark'], [0.12, 0.14, 'light']]);
  wall(B, cx, sz, 2.7, y, 2.8, face);
  const top = mouldings(B, cx, sz, 2.7, y + 2.8, [[0.16, 0.42, 'light'], [0.14, 0.25, 'dark'], [0.14, 0.38, 'stone']]);
  shikhara(B, cx, sz, top, 3.0, 4.2, 10, 3);
  for (const k of [-1, 1]) pillar(B, sx + face * 0.9, sz + k * 1.15, y, 2.8, 0.2);
  B.box('carved', 1.9, 0.3, 2.9, sx + face * 0.1, y0, sz); B.box('light', 2.0, y - y0 - 0.3, 3.0, sx + face * 0.1, y0 + 0.3, sz);
  doorway(B, sx + face * 0.55, sz, y, 0.95, 1.9, face);
  B.box('stone', 0.2, 2.8, 2.3, sx + face * 0.45, y, sz);
  B.box('carved', 1.7, 0.34, 3.3, sx + face * 0.6, y + 2.8, sz);
  tierRoof(B, sx + face * 0.6, sz, y + 3.14, 1.8, 3.0, 2);
  collide(sx - face * 0.9, sz, 3.4, 3.4, y0, y0 + 9);
  camBlocks.push({ x1: sx - 2.9, x2: sx + 2.9, z1: sz - 2.2, z2: sz + 2.2, y1: y0, y2: y0 + 9.5 });
  for (const k of [-1, 1]) collide(sx + face * 0.9, sz + k * 1.15, 0.6, 0.6, y0, y0 + 4);
}

export function buildWorld(scene) {
  const std = (tex, o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.92, ...tex, ...o });
  const mats = {
    stone: std(ashlar('#66574e', 7)), dark: std(ashlar('#4b403a', 9)), light: std(ashlar('#79695d', 5, { lichen: 0.004 })), rubble: std(rough('#564a43')),
    carved: std(frieze('#6a5a50')), panel: std(panel('#69594f')), gava: std(arches('#66574e')),
    paving: std(paving('#6e665d'), { roughness: 1 }),
    nandi: std(ashlar('#3d3633', 2, { strength: 0.5, lichen: 0 }), { roughness: 0.38, metalness: 0.15 }),
    saffron: new THREE.MeshStandardMaterial({ color: '#ff7a14', roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f0b93a', roughness: 0.28, metalness: 0.95 }),
    void: new THREE.MeshBasicMaterial({ color: '#0b0705' }),
  };
  const world = new THREE.Group(); scene.add(world);
  const B = Builder(mats);

  // जगती: कोरीव थरांचा चौथरा
  B.box('dark', PLAT.x * 2, PLAT.h - 0.12, PLAT.z * 2, 0, 0, 0);
  for (const [y, h, out, m] of [[0, 0.34, 0.55, 'stone'], [0.34, 0.14, 0.4, 'light'], [0.48, 0.2, 0.18, 'dark'], [0.68, 0.42, 0.24, 'carved'], [1.1, 0.16, 0.42, 'light'], [1.26, 0.46, 0.14, 'stone'], [1.72, 0.14, 0.3, 'dark'], [1.86, 0.34, 0.46, 'stone']]) {
    B.box(m, PLAT.x * 2 + out * 2, h, out, 0, y, PLAT.z + out / 2); B.box(m, PLAT.x * 2 + out * 2, h, out, 0, y, -PLAT.z - out / 2);
    B.box(m, out, h, PLAT.z * 2, PLAT.x + out / 2, y, 0); B.box(m, out, h, PLAT.z * 2, -PLAT.x - out / 2, y, 0);
  }
  for (let v = -18; v <= 18; v += 2.4) for (const s of [-1, 1]) B.box('light', 0.3, 0.46, 0.24, v, 1.26, s * (PLAT.z + 0.14));
  for (let v = -13.2; v <= 13.5; v += 2.4) for (const s of [-1, 1]) B.box('light', 0.24, 0.46, 0.3, s * (PLAT.x + 0.14), 1.26, v);
  B.box('paving', PLAT.x * 2, 0.12, PLAT.z * 2, 0, PLAT.h - 0.12, 0);
  for (const s of STAIRS) {
    const N = 10, ax = s.axis === 'x', len = ax ? s.x2 - s.x1 : s.z2 - s.z1, wide = ax ? s.z2 - s.z1 : s.x2 - s.x1;
    const mid = ax ? (s.z1 + s.z2) / 2 : (s.x1 + s.x2) / 2, start = ax ? s.x1 : s.dir > 0 ? s.z1 : s.z2, dir = ax ? 1 : s.dir;
    const put = (m, w, h, d, along, across, y) => (ax ? B.box(m, d, h, w, along, y, across) : B.box(m, w, h, d, across, y, along));
    for (let i = 0; i < N; i++) {
      const h = PLAT.h * (N - i) / N, d = len / N, c = start + dir * d * (i + 0.5);
      put('stone', wide - i * 0.02, h - 0.05, d, c, mid, 0); put('light', wide + 0.06 - i * 0.02, 0.06, d + 0.05, c, mid, h - 0.06);
      // कठडे
      for (const k of [-1, 1]) { put('dark', 0.34, h + 0.3, d, c, mid + k * (wide / 2 + 0.17), 0); put('light', 0.44, 0.1, d + 0.02, c, mid + k * (wide / 2 + 0.17), h + 0.3); }
    }
    for (let j = 0; j < 3; j++) for (const k of [-1, 1]) {
      const c = start + dir * (len * (j + 0.5) / 3), a = mid + k * (wide / 2 + 0.17), t = len / 3;
      collide(ax ? c : a, ax ? a : c, ax ? t : 0.34, ax ? 0.34 : t, 0, PLAT.h * (1 - j / 3) + 0.35);
    }
    // पायथ्याची अर्धवर्तुळाकार शिळा (चंद्रशिळा)
    const foot = start + dir * len, a0 = ax ? 0 : s.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const [r, h] of [[wide * 0.36, 0.05], [wide * 0.25, 0.1]]) B.add('light', new THREE.CylinderGeometry(r, r, h, 40, 1, false, a0, Math.PI), ax ? foot : mid, h / 2, ax ? mid : foot);
  }

  // ----- मुख्य मंदिर: गर्भगृह → अंतराळ → सभामंडप -----
  const y0 = PLAT.h;
  const y = mouldings(B, -9, 0, 7, y0, [[0.34, 0.6], [0.14, 0.42, 'light'], [0.22, 0.25, 'dark'], [0.36, 0.34, 'carved'], [0.14, 0.52, 'light'], [0.2, 0.18]]);
  wall(B, -9, 0, 7, y, 4.5, 1);
  const eave = mouldings(B, -9, 0, 7, y + 4.5, [[0.2, 0.55, 'light'], [0.26, 0.3, 'carved'], [0.14, 0.62, 'light'], [0.2, 0.25, 'dark']]);
  const top = shikhara(B, -9, 0, eave, 7.8, 11.2, 18, 6);
  collide(-9, 0, 8.6, 8.6, y0, 30);
  B.box('stone', 2.4, 5.4, 5, -4, y0, 0); collide(-4, 0, 2.4, 5, y0, 9);
  for (const [h0, h, o, m] of [[0, 0.3, 0.3, 'light'], [0.6, 0.36, 0.1, 'carved'], [4.2, 0.4, 0.12, 'carved'], [5.0, 0.2, 0.35, 'light']]) for (const k of [-1, 1]) B.box(m, 2.4, h, o, -4, y0 + h0, k * (2.5 + o / 2));
  for (const k of [-1, 1]) B.box('panel', 1.0, 2.2, 0.12, -4, y0 + 1.4, k * 2.56);
  tierRoof(B, -4, 0, y0 + 5.4, 2.0, 4.6, 3);
  doorway(B, -2.75, 0, y0, 1.6, 2.6, 1);
  B.cyl('light', 0.7, 0.8, 0.25, -1.7, y0, 0, 32);
  B.lathe('nandi', [[0, 0], [0.3, 0], [0.27, 0.45], [0.2, 0.62], [0, 0.68]], -1.7, y0 + 0.25, 0, 32);   // शिवलिंग
  B.add('saffron', new THREE.TorusGeometry(0.29, 0.045, 8, 32), -1.7, y0 + 0.45, 0, 0, Math.PI / 2);
  collide(-1.7, 0, 1.3, 1.3, y0, y0 + 1.1);

  // सभामंडप (आत चालता येते) — पूर्व, दक्षिण, उत्तर मुखमंडप
  const R = Builder(mats);   // छत वेगळे: खेळाडू आत असताना लपते
  const M = { x1: -3, x2: 7, z1: -5, z2: 5 };
  for (const x of [-2.4, 0.8, 4, 6.4]) for (const z of [-4.4, -1.9, 1.9, 4.4]) {
    if (x === -2.4 && Math.abs(z) < 3) continue;
    pillar(B, x, z, y0, 4.4); collide(x, z, 0.75, 0.75, y0, y0 + 4.4);
  }
  for (const [wx, wz, w, d] of [[-1.3, 5, 3.2, 0.5], [5.4, 5, 3.0, 0.5], [-1.3, -5, 3.2, 0.5], [5.4, -5, 3.0, 0.5], [7, 3.4, 0.5, 2.8], [7, -3.4, 0.5, 2.8]]) {
    B.box('stone', w, 0.62, d, wx, y0, wz); B.box('carved', w + 0.08, 0.48, d + 0.08, wx, y0 + 0.62, wz); B.box('light', w + 0.3, 0.14, d + 0.3, wx, y0 + 1.1, wz); collide(wx, wz, w, d, y0, y0 + 1.3);
    // कक्षासन: बाहेर कललेली पाठ
    const alongX = w > d, out = alongX ? Math.sign(wz) : Math.sign(wx - 2);
    B.add('carved', new THREE.BoxGeometry(alongX ? w : 0.14, 0.55, alongX ? 0.14 : d), wx + (alongX ? 0 : out * 0.34), y0 + 1.46, wz + (alongX ? out * 0.34 : 0), 0, alongX ? out * 0.33 : 0, alongX ? 0 : -out * 0.33);
  }
  const cx = (M.x1 + M.x2) / 2;
  R.box('carved', 10.6, 0.55, 10.6, cx, y0 + 4.4, 0); R.box('light', 11.4, 0.2, 11.4, cx, y0 + 4.95, 0);
  for (let i = 0; i < 4; i++) R.add('light', new THREE.TorusGeometry(3 - i * 0.62, 0.13, 6, i % 2 ? 8 : 24), cx, y0 + 4.38 - i * 0.02, 0, 0, Math.PI / 2);   // वर्तुळाकार वितान
  tierRoof(R, cx, 0, y0 + 5.15, 10.4, 10.4, 6);
  // मुखमंडप
  for (const [px, pz, w, d, ax] of [[8.4, 0, 2.6, 4.6, 'x'], [2, 6.4, 4.6, 2.6, 'z'], [2, -6.4, 4.6, 2.6, 'z']]) {
    for (const k of [-1, 1]) {
      const qx = ax === 'x' ? px + 0.9 : px + k * 1.85, qz = ax === 'x' ? k * 1.85 : pz + Math.sign(pz) * 0.9;
      pillar(B, qx, qz, y0, 3.6, 0.27); collide(qx, qz, 0.65, 0.65, y0, y0 + 3.6);
    }
    R.box('carved', w + 0.4, 0.45, d + 0.4, px, y0 + 3.6, pz); tierRoof(R, px, pz, y0 + 4.05, w, d, 3);
  }

  // ----- नंदी मंडप -----
  const ny = mouldings(B, 14, 0, 3.9, y0, [[0.14, 0.3], [0.1, 0.18, 'carved'], [0.08, 0.26, 'light']]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { pillar(B, 14 + a * 1.9, b * 1.9, ny, 3.3, 0.27); collide(14 + a * 1.9, b * 1.9, 0.7, 0.7, y0, y0 + 5); }
  R.box('carved', 4.9, 0.42, 4.9, 14, ny + 3.3, 0);
  tierRoof(R, 14, 0, ny + 3.72, 4.6, 4.6, 4);
  nandi(B, 14.15, ny, 0, 0.92); collide(14.2, 0, 3, 1.8, y0, y0 + 2.6);

  // ----- चार उपमंदिरे -----
  for (const s of SHRINES) smallShrine(B, s.x, s.z, s.x < 0 ? 1 : -1);

  // ध्वज-स्तंभ
  B.cyl('dark', 0.07, 0.07, 3.4, -9, top - 0.2, 0, 8);
  // पडझड झालेली तटबंदी
  let q = 3; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let a = -40; a <= 40; a += 4) {
    for (const [x, z, rot] of [[a, -34, 0], [a, 34, 0], [-40, a * 0.85, 1], [40, a * 0.85, 1]]) {
      if (Math.abs(x) < 5 && !rot) continue; if (rot && Math.abs(z) < 5) continue;
      const h = 0.7 + Math.abs(Math.sin(a * 7.3 + x + z)) * 1.3, len = rot ? 3.45 : 3.9;
      for (let yy = 0; yy < h; yy += 0.34) for (let u = -len / 2; u < len / 2 - 0.2;) {
        const bw = Math.min(0.5 + rr() * 0.6, len / 2 - u);
        if (yy + 0.6 < h || rr() < 0.7) B.box('rubble', rot ? 0.9 + rr() * 0.2 : bw - 0.03, 0.32, rot ? bw - 0.03 : 0.9 + rr() * 0.2, x + (rot ? 0 : u + bw / 2), yy, z + (rot ? u + bw / 2 : 0), (rr() - 0.5) * 0.08);
        u += bw;
      }
      collide(x, z, rot ? 1.1 : 3.9, rot ? 3.45 : 1.1, 0, h);
    }
  }
  // पायवाटा
  B.box('paving', 34, 0.05, 4.4, 39.5, 0, 0); B.box('paving', 4.4, 0.05, 15, 1.5, 0, 25.8); B.box('paving', 4.4, 0.05, 15, 1.5, 0, -25.8);
  B.box('paving', 46, 0.04, 36, 0, 0, 0);
  B.finish(world);
  const roof = R.finish(new THREE.Group()); world.add(roof);

  // भगवा ध्वज
  const flagGeo = new THREE.PlaneGeometry(2.2, 1.2, 12, 1); flagGeo.translate(1.1, 0, 0);
  const fp = flagGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) if (fp.getX(i) > 0.01) fp.setY(i, fp.getY(i) * (1 - fp.getX(i) / 2.3));
  const flagBase = fp.array.slice();
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: '#ff6a00', side: THREE.DoubleSide }));
  flag.position.set(-9, top + 2.6, 0); world.add(flag);

  // सुवर्ण कलश — खेळ जिंकल्यावरच दिसतो
  const kalash = new THREE.Group();
  const part = (g, yy) => { const m = new THREE.Mesh(g, mats.gold); m.position.y = yy; kalash.add(m); };
  part(new THREE.SphereGeometry(0.65, 20, 14), 0.6); part(new THREE.CylinderGeometry(0.25, 0.45, 0.35, 16), 1.3);
  part(new THREE.SphereGeometry(0.3, 16, 10), 1.65); part(new THREE.ConeGeometry(0.16, 0.7, 12), 2.2);
  kalash.position.set(-9, top - 0.1, 0); kalash.visible = false; world.add(kalash);

  // ----- निसर्ग -----
  const nature = buildNature(scene, world, collide, (x, z) => (Math.abs(x) < 23.6 && Math.abs(z) < 18.6) || (Math.abs(z) < 3 && x > 0) || (x > -1.2 && x < 4.2 && Math.abs(z) < 34) || Math.abs(Math.abs(z) - 34) < 0.8 || Math.abs(Math.abs(x) - 40) < 0.8);
  // floodlight खांब (व्हिडिओमध्ये दिसणारे)
  const metal = new THREE.MeshStandardMaterial({ color: '#8d949c', metalness: 0.5, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#dfe8f0' });
  for (const [x, z] of [[30, 17], [30, -17], [-30, 17], [-30, -17]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 6), metal); p.position.set(x, 3.5, z); world.add(p); collide(x, z, 0.4, 0.4, 0, 7);
    for (const k of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.25), lampMat); l.position.set(x + k, 7, z); l.lookAt(0, 3, 0); world.add(l); }
  }
  return {
    roof, kalash, sky: nature.sky, mandapa: M, topY: top,
    update(t) {
      nature.update(t);
      for (let i = 0; i < fp.count; i++) { const x = flagBase[i * 3]; fp.setZ(i, Math.sin(x * 3 - t * 6) * 0.14 * x); }
      fp.needsUpdate = true;
    },
  };
}
