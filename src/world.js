// गोंदेश्वर मंदिर समूह, सिन्नर — कलात्मक 3D पुनर्रचना. 1 unit = 1 मीटर, +X = पूर्व, +Z = दक्षिण.
// आधार: 125×95 फूट जगती (≈38×29 m), पंचायतन रचना (मुख्य शिवमंदिर + 4 उपमंदिरे), पूर्वेला नंदी मंडप.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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

// ---------- textures ----------
function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function speckle(g, s, n, cols, r = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * r, 1 + Math.random() * r); }
}
function stoneTex(base, mortar, rows) {
  return canvasTex(256, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    const h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * 30 - 40;
      while (x < s) {
        const w = 45 + Math.random() * 50;
        g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,225,190'},${Math.random() * 0.13})`; g.fillRect(x, r * h, w, h);
        g.fillStyle = mortar; g.fillRect(x, r * h, 2, h); x += w;
      }
      g.fillStyle = mortar; g.fillRect(0, r * h, s, 2);
    }
    speckle(g, s, 2600, ['rgba(0,0,0,.25)', 'rgba(255,240,215,.14)', 'rgba(120,150,70,.10)']);
  });
}

// ---------- geometry bucket (merge by material) ----------
function Builder(mats) {
  const buckets = {};
  const add = (mat, geo, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    (buckets[mat] ||= []).push(g);
  };
  return {
    add,
    box: (m, w, h, d, x, y, z, ry) => add(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry),
    cyl: (m, rt, rb, h, x, y, z, seg = 12, ry) => add(m, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, ry),
    finish(group) {
      for (const k in buckets) {
        const geo = mergeGeometries(buckets[k]);
        const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
        for (let i = 0; i < p.count; i++) {   // world-space box projection
          const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
          if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
          else if (ax > az) uv.setXY(i, p.getZ(i) / 3, p.getY(i) / 3);
          else uv.setXY(i, p.getX(i) / 3, p.getY(i) / 3);
        }
        const mesh = new THREE.Mesh(geo, mats[k]); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      }
      return group;
    },
  };
}

// ---------- architectural parts ----------
// थर असलेला अधिष्ठान (moulded plinth)
function mouldings(B, x, z, w, d, y, layers) {
  for (const [h, out, m] of layers) { B.box(m || 'stone', w + out * 2, h, d + out * 2, x, y, z); y += h; }
  return y;
}
// रथ-प्रक्षेप असलेली भिंत
function ribbedWall(B, x, z, w, d, y, h) {
  B.box('stone', w, h, d, x, y, z);
  B.box('stone', w * 0.62, h, d + 0.5, x, y, z); B.box('stone', w + 0.5, h, d * 0.62, x, y, z);
  B.box('dark', w * 0.28, h, d + 0.85, x, y, z); B.box('dark', w + 0.85, h, d * 0.28, x, y, z);
  for (const f of [0.18, 0.5, 0.8]) { B.box('light', w + 0.95, 0.14, d * 0.66, x, y + h * f, z); B.box('light', w * 0.66, 0.14, d + 0.95, x, y + h * f, z); }
  // देवकोष्ठ (niches)
  for (const s of [-1, 1]) {
    B.box('light', 0.7, 1.4, 0.2, x, y + h * 0.24, z + s * (d / 2 + 0.45)); B.box('light', 0.2, 1.4, 0.7, x + s * (w / 2 + 0.45), y + h * 0.24, z);
    B.add('light', new THREE.ConeGeometry(0.55, 0.6, 4), x, y + h * 0.24 + 1.7, z + s * (d / 2 + 0.45), Math.PI / 4);
  }
}
function amalaka(B, x, y, z, r) {
  B.cyl('stone', r * 0.6, r * 0.6, r * 0.4, x, y, z, 16);
  B.add('stone', new THREE.TorusGeometry(r * 0.75, r * 0.34, 8, 24), x, y + r * 0.65, z, 0, Math.PI / 2);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; B.add('dark', new THREE.SphereGeometry(r * 0.2, 6, 5), x + Math.cos(a) * r, y + r * 0.65, z + Math.sin(a) * r); }
  B.cyl('light', r * 0.35, r * 0.55, r * 0.35, x, y + r * 0.95, z, 14);
  return y + r * 1.3;
}
// भूमिज शिखर: चार लता (मध्य पट्टे) + कोपऱ्यांत लघुशिखरांच्या उभ्या रांगा
function shikhara(B, x, z, y, w, h, tiers = 15, rows = 5) {
  const rad = (t) => (w / 2) * (1 - 0.72 * Math.pow(t, 1.7));
  const th = h / tiers;
  for (let i = 0; i < tiers; i++) {
    const r = rad(i / tiers);
    B.box('dark', r * 1.62, th * 0.72, r * 1.62, x, y + i * th, z);
    B.box('stone', r * 1.45, th * 0.72, r * 1.45, x, y + i * th, z, Math.PI / 4);
    B.box('stone', r * 1.75, th * 0.28, r * 1.75, x, y + i * th + th * 0.72, z);
    // लता
    B.box('light', r * 0.55, th * 0.8, r * 2.06, x, y + i * th, z);
    B.box('light', r * 2.06, th * 0.8, r * 0.55, x, y + i * th, z);
  }
  for (let k = 0; k < rows; k++) {
    const t = k / (rows + 1), r = rad(t), s = (w / 11) * (1 - t * 0.5), yy = y + t * h;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const [fa, fb] of [[0.78, 0.78], [0.45, 0.93], [0.93, 0.45]]) {
      const px = x + a * r * fa, pz = z + b * r * fb, hh = h / (rows + 2);
      B.box('stone', s * 1.2, hh * 0.45, s * 1.2, px, yy, pz);
      B.cyl('stone', s * 0.28, s * 0.66, hh * 0.45, px, yy + hh * 0.45, pz, 8);
      B.cyl('light', s * 0.34, s * 0.34, s * 0.2, px, yy + hh * 0.9, pz, 8);
    }
  }
  // शुकनास
  B.box('stone', w * 0.34, h * 0.26, 0.9, x + w / 2 - 0.3, y, z, Math.PI / 2);
  B.add('stone', new THREE.ConeGeometry(w * 0.22, h * 0.14, 4), x + w / 2 - 0.3, y + h * 0.33, z, Math.PI / 4);
  return amalaka(B, x, y + h, z, rad(1) * 1.05);
}
function pillar(B, x, z, y, h, r = 0.32) {
  B.box('stone', r * 2.8, 0.35, r * 2.8, x, y, z);
  B.box('dark', r * 2.1, h * 0.3, r * 2.1, x, y + 0.35, z);
  B.cyl('stone', r * 0.85, r * 0.95, h * 0.32, x, y + 0.35 + h * 0.3, z, 8);
  B.cyl('light', r, r, h * 0.18, x, y + 0.35 + h * 0.62, z, 16);
  const top = y + 0.35 + h * 0.8;
  B.cyl('stone', r * 1.45, r * 0.8, 0.3, x, top, z, 16);
  B.box('stone', r * 3, y + h - top - 0.3, r * 3, x, top + 0.3, z);
}
// पिरॅमिडसारखे थरांचे मंडप-छत
function tierRoof(B, x, z, y, w, d, n) {
  for (let i = 0; i < n; i++) {
    const f = 1 - i / (n + 0.6);
    B.box('dark', w * f, 0.3, d * f, x, y, z); y += 0.3;
    B.box('stone', w * f + 0.45, 0.18, d * f + 0.45, x, y, z); y += 0.18;
    for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) {
      B.cyl('stone', 0.06, 0.2, 0.34, x + k * w * f / 5.2, y, z + s * d * f * 0.46, 6);
      B.cyl('stone', 0.06, 0.2, 0.34, x + s * w * f * 0.46, y, z + k * d * f / 5.2, 6);
    }
  }
  return amalaka(B, x, y, z, Math.min(w, d) * 0.13);
}
function nandi(B, x, y, z, s) {
  const P = (dx, dy, dz) => [x + dx * s, y + dy * s, z + dz * s];
  const ell = (m, rx, ry, rz, dx, dy, dz, rot = 0) => { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(rx * s, ry * s, rz * s); g.rotateZ(rot); B.add(m, g, ...P(dx, dy, dz)); };
  B.box('light', 2.9 * s, 0.35 * s, 1.7 * s, x, y, z);
  ell('nandi', 1.15, 0.68, 0.68, 0.15, 0.95, 0); ell('nandi', 0.4, 0.42, 0.42, -0.25, 1.62, 0);
  ell('nandi', 0.34, 0.62, 0.34, -0.85, 1.45, 0, 0.55); ell('nandi', 0.5, 0.34, 0.32, -1.3, 1.85, 0, 0.35);
  for (const k of [-1, 1]) {
    B.add('light', new THREE.ConeGeometry(0.08 * s, 0.42 * s, 8), ...P(-1.1, 2.25, k * 0.22), 0, k * 0.4);
    ell('nandi', 0.08, 0.1, 0.24, -1.0, 1.95, k * 0.42); ell('nandi', 0.6, 0.22, 0.24, -0.45, 0.5, k * 0.55); ell('nandi', 0.55, 0.3, 0.2, 0.7, 0.55, k * 0.6);
  }
  B.add('saffron', new THREE.TorusGeometry(0.4 * s, 0.07 * s, 8, 16), ...P(-0.78, 1.4, 0), Math.PI / 2, 0, -0.55);
}

function smallShrine(B, sx, sz, face) {   // face: +1 = +x कडे तोंड
  const y0 = PLAT.h;
  let y = mouldings(B, sx - face * 0.6, sz, 3.6, 3.6, y0, [[0.3, 0.35], [0.2, 0.15, 'dark'], [0.25, 0.3]]);
  ribbedWall(B, sx - face * 0.9, sz, 2.7, 2.7, y, 3.0);
  mouldings(B, sx - face * 0.9, sz, 2.9, 2.9, y + 3.0, [[0.25, 0.45, 'light'], [0.2, 0.2]]);
  shikhara(B, sx - face * 0.9, sz, y + 3.45, 3.1, 4.3, 9, 3);
  for (const k of [-1, 1]) pillar(B, sx + face * 0.9, sz + k * 1.15, y, 2.9, 0.22);
  B.box('dark', 0.2, 2.1, 1.1, sx + face * 0.5, y, sz);                 // गाभारा दार
  B.box('gold', 0.12, 0.16, 1.25, sx + face * 0.6, y + 2.1, sz);
  B.box('stone', 1.7, 0.4, 3.3, sx + face * 0.6, y + 2.9, sz);
  tierRoof(B, sx + face * 0.6, sz, y + 3.3, 2.0, 3.2, 2);
  collide(sx - face * 0.9, sz, 3.4, 3.4, y0, y0 + 9);
  camBlocks.push({ x1: sx - 2.9, x2: sx + 2.9, z1: sz - 2.2, z2: sz + 2.2, y1: y0, y2: y0 + 9.5 });
  for (const k of [-1, 1]) collide(sx + face * 0.9, sz + k * 1.15, 0.6, 0.6, y0, y0 + 4);
}

export function buildWorld(scene) {
  const mats = {
    stone: new THREE.MeshStandardMaterial({ map: stoneTex('#75655a', '#41362f', 6), roughness: 0.95 }),
    dark: new THREE.MeshStandardMaterial({ map: stoneTex('#57493f', '#2e2620', 8), roughness: 0.95 }),
    light: new THREE.MeshStandardMaterial({ map: stoneTex('#8d7b6b', '#54463b', 4), roughness: 0.9 }),
    paving: new THREE.MeshStandardMaterial({ map: stoneTex('#8b847a', '#4f4a43', 5), roughness: 1 }),
    nandi: new THREE.MeshStandardMaterial({ color: '#3b3532', roughness: 0.55, map: stoneTex('#999', '#777', 3) }),
    saffron: new THREE.MeshStandardMaterial({ color: '#ff7a14', roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f0b93a', roughness: 0.35, metalness: 0.7 }),
  };
  const world = new THREE.Group(); scene.add(world);
  const B = Builder(mats);

  // जगती: थरांचा प्लॅटफॉर्म
  B.box('dark', PLAT.x * 2, PLAT.h - 0.12, PLAT.z * 2, 0, 0, 0);
  for (const [y, h, out, m] of [[0, 0.4, 0.5, 'stone'], [0.55, 0.22, 0.3, 'light'], [1.2, 0.18, 0.2, 'stone'], [1.75, 0.3, 0.38, 'stone']]) {
    B.box(m, PLAT.x * 2 + out * 2, h, out, 0, y, PLAT.z + out / 2); B.box(m, PLAT.x * 2 + out * 2, h, out, 0, y, -PLAT.z - out / 2);
    B.box(m, out, h, PLAT.z * 2, PLAT.x + out / 2, y, 0); B.box(m, out, h, PLAT.z * 2, -PLAT.x - out / 2, y, 0);
  }
  B.box('paving', PLAT.x * 2, 0.12, PLAT.z * 2, 0, PLAT.h - 0.12, 0);
  for (const s of STAIRS) {
    const N = 9;
    for (let i = 0; i < N; i++) {
      const h = PLAT.h * (N - i) / N;
      if (s.axis === 'x') { const d = (s.x2 - s.x1) / N; B.box('stone', d, h, s.z2 - s.z1 - i * 0.02, s.x1 + d * (i + 0.5), 0, (s.z1 + s.z2) / 2); }
      else { const d = (s.z2 - s.z1) / N; B.box('stone', s.x2 - s.x1 - i * 0.02, h, d, (s.x1 + s.x2) / 2, 0, s.dir > 0 ? s.z1 + d * (i + 0.5) : s.z2 - d * (i + 0.5)); }
    }
  }

  // ----- मुख्य मंदिर: गर्भगृह → अंतराळ → सभामंडप -----
  const y0 = PLAT.h;
  let y = mouldings(B, -9, 0, 8, 8, y0, [[0.4, 0.55], [0.25, 0.25, 'dark'], [0.3, 0.45, 'light'], [0.25, 0.15]]);
  ribbedWall(B, -9, 0, 7, 7, y, 4.6);
  mouldings(B, -9, 0, 7.4, 7.4, y + 4.6, [[0.3, 0.6, 'light'], [0.25, 0.3, 'dark'], [0.3, 0.45]]);
  const top = shikhara(B, -9, 0, y + 5.45, 8, 11.5, 18, 6);
  collide(-9, 0, 8.6, 8.6, y0, 30);
  B.box('stone', 2.4, 5.4, 5, -4, y0, 0); collide(-4, 0, 2.4, 5, y0, 9);
  B.box('dark', 0.15, 2.7, 1.8, -2.75, y0, 0);                                // गाभारा द्वार
  B.box('gold', 0.2, 0.2, 2.2, -2.72, y0 + 2.7, 0);
  for (const k of [-1, 1]) B.box('light', 0.3, 2.7, 0.3, -2.7, y0, k * 1.05);
  B.cyl('light', 0.7, 0.8, 0.25, -1.7, y0, 0, 20); B.cyl('nandi', 0.26, 0.26, 0.65, -1.7, y0 + 0.25, 0, 16);
  B.add('nandi', new THREE.SphereGeometry(0.26, 16, 10), -1.7, y0 + 0.9, 0);   // शिवलिंग
  collide(-1.7, 0, 1.3, 1.3, y0, y0 + 1.1);

  // सभामंडप (आत चालता येते) — पूर्व, दक्षिण, उत्तर मुखमंडप
  const R = Builder(mats);   // छत वेगळे: खेळाडू आत असताना लपते
  const M = { x1: -3, x2: 7, z1: -5, z2: 5 };
  for (const x of [-2.4, 0.8, 4, 6.4]) for (const z of [-4.4, -1.9, 1.9, 4.4]) {
    if (x === -2.4 && Math.abs(z) < 3) continue;
    pillar(B, x, z, y0, 4.4); collide(x, z, 0.75, 0.75, y0, y0 + 4.4);
  }
  for (const [wx, wz, w, d] of [[-1.3, 5, 3.2, 0.5], [5.4, 5, 3.0, 0.5], [-1.3, -5, 3.2, 0.5], [5.4, -5, 3.0, 0.5], [7, 3.4, 0.5, 2.8], [7, -3.4, 0.5, 2.8]]) {
    B.box('stone', w, 1.1, d, wx, y0, wz); B.box('light', w + 0.3, 0.2, d + 0.3, wx, y0 + 1.1, wz); collide(wx, wz, w, d, y0, y0 + 1.3);
  }
  const cx = (M.x1 + M.x2) / 2;
  R.box('stone', 10.6, 0.55, 10.6, cx, y0 + 4.4, 0); R.box('light', 11.4, 0.2, 11.4, cx, y0 + 4.95, 0);
  tierRoof(R, cx, 0, y0 + 5.15, 10.4, 10.4, 6);
  // मुखमंडप
  for (const [px, pz, w, d, ax] of [[8.4, 0, 2.6, 4.6, 'x'], [2, 6.4, 4.6, 2.6, 'z'], [2, -6.4, 4.6, 2.6, 'z']]) {
    for (const k of [-1, 1]) {
      const qx = ax === 'x' ? px + 0.9 : px + k * 1.85, qz = ax === 'x' ? k * 1.85 : pz + Math.sign(pz) * 0.9;
      pillar(B, qx, qz, y0, 3.6, 0.27); collide(qx, qz, 0.65, 0.65, y0, y0 + 3.6);
    }
    R.box('stone', w + 0.4, 0.45, d + 0.4, px, y0 + 3.6, pz); tierRoof(R, px, pz, y0 + 4.05, w, d, 3);
  }

  // ----- नंदी मंडप -----
  const ny = mouldings(B, 14, 0, 4.4, 4.4, y0, [[0.2, 0.25], [0.15, 0.1, 'light']]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { pillar(B, 14 + a * 1.9, b * 1.9, ny, 3.3, 0.28); collide(14 + a * 1.9, b * 1.9, 0.7, 0.7, y0, y0 + 5); }
  R.box('stone', 5, 0.4, 5, 14, ny + 3.3, 0); R.box('light', 5.6, 0.18, 5.6, 14, ny + 3.7, 0);
  let dy = ny + 3.88;
  for (const [rr, hh] of [[2.3, 0.45], [1.95, 0.45], [1.5, 0.45], [1.0, 0.4]]) { R.cyl('stone', rr * 0.82, rr, hh, 14, dy, 0, 16); dy += hh; }
  amalaka(R, 14, dy, 0, 0.6);
  nandi(B, 14.2, ny, 0, 1.05); collide(14.2, 0, 3, 1.8, y0, y0 + 2.6);

  // ----- चार उपमंदिरे -----
  for (const s of SHRINES) smallShrine(B, s.x, s.z, s.x < 0 ? 1 : -1);

  // ध्वज-स्तंभ
  B.cyl('dark', 0.07, 0.07, 3.4, -9, top - 0.2, 0, 8);
  // पडझड झालेली तटबंदी
  for (let a = -40; a <= 40; a += 4) {
    for (const [x, z, rot] of [[a, -34, 0], [a, 34, 0], [-40, a * 0.85, 1], [40, a * 0.85, 1]]) {
      if (Math.abs(x) < 5 && !rot) continue; if (rot && Math.abs(z) < 5) continue;
      const h = 0.7 + Math.abs(Math.sin(a * 7.3 + x + z)) * 1.3;
      B.box('dark', rot ? 1.1 : 3.9, h, rot ? 3.45 : 1.1, x, 0, z); collide(x, z, rot ? 1.1 : 3.9, rot ? 3.45 : 1.1, 0, h);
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
  const grass = canvasTex(256, (g, s) => { g.fillStyle = '#6f9a35'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, ['#5c8a2a', '#84ad40', '#9ab84e', '#547a28', '#8a8a4a'], 3); });
  grass.repeat.set(50, 50);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; world.add(ground);

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 3, 6), new THREE.MeshStandardMaterial({ color: '#5a4030' }), 110);
  const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1 }), 330);
  const d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < 110; i++) {
    const a = rnd() * Math.PI * 2, r = 46 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.8 + rnd() * 0.9;
    const skip = x > 30 && Math.abs(z) < 9;
    d.position.set(x, skip ? -20 : 1.5 * s, z); d.scale.setScalar(s); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
    for (let k = 0; k < 3; k++) {
      d.position.set(x + (rnd() - 0.5) * 2.4 * s, skip ? -20 : (3.2 + rnd() * 1.6) * s, z + (rnd() - 0.5) * 2.4 * s);
      d.scale.setScalar(s * (0.6 + rnd() * 0.5)); d.updateMatrix(); leaf.setMatrixAt(i * 3 + k, d.matrix);
      leaf.setColorAt(i * 3 + k, col.setHSL(0.24 + rnd() * 0.08, 0.5, 0.22 + rnd() * 0.14));
    }
  }
  trunk.castShadow = leaf.castShadow = true; world.add(trunk, leaf);
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.45, 4), new THREE.MeshStandardMaterial({ color: '#7fae3c' }), 1400);
  for (let i = 0; i < 1400; i++) {
    let x, z; do { x = (rnd() - 0.5) * 100; z = (rnd() - 0.5) * 90; } while (Math.abs(x) < 25 && Math.abs(z) < 20 || Math.abs(z) < 3 && x > 0 || x > -1 && x < 4 && Math.abs(z) < 34);
    d.position.set(x, 0.18, z); d.scale.setScalar(0.6 + rnd()); d.updateMatrix(); tuft.setMatrixAt(i, d.matrix);
  }
  world.add(tuft);
  // दूरचे डोंगर आणि सिन्नरची घरे
  const hillMat = new THREE.MeshLambertMaterial({ color: '#6d8a72', flatShading: true });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rnd() * 0.3, h = 16 + rnd() * 26;
    const m = new THREE.Mesh(new THREE.ConeGeometry(45 + rnd() * 30, h, 7), hillMat); m.position.set(Math.cos(a) * 230, h / 2 - 2, Math.sin(a) * 230); world.add(m);
  }
  const house = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 90);
  for (let i = 0; i < 90; i++) {
    const a = -1.2 + rnd() * 1.9, r = 125 + rnd() * 50;
    d.position.set(Math.cos(a) * r, 2, Math.sin(a) * r); d.scale.set(3 + rnd() * 4, 3 + rnd() * 3, 3 + rnd() * 4); d.updateMatrix();
    house.setMatrixAt(i, d.matrix); house.setColorAt(i, col.set(['#e9dcc3', '#d9a98a', '#c9d3d8', '#efe7da'][i % 4]));
  }
  world.add(house);
  // floodlight खांब (व्हिडिओमध्ये दिसणारे)
  const metal = new THREE.MeshStandardMaterial({ color: '#8d949c', metalness: 0.5, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#dfe8f0' });
  for (const [x, z] of [[30, 17], [30, -17], [-30, 17], [-30, -17]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 6), metal); p.position.set(x, 3.5, z); world.add(p); collide(x, z, 0.4, 0.4, 0, 7);
    for (const k of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.25), lampMat); l.position.set(x + k, 7, z); l.lookAt(0, 3, 0); world.add(l); }
  }
  // आकाश
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color('#3f7fd6') }, bot: { value: new THREE.Color('#cfe4f7') } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,bot;varying vec3 v;void main(){gl_FragColor=vec4(mix(bot,top,pow(max(v.y/400.,0.),.6)),1.);\n#include <colorspace_fragment>\n}',
  }));
  scene.add(sky);
  const cloudTex = canvasTex(256, (g) => {
    for (let i = 0; i < 40; i++) { const x = 50 + Math.random() * 156, y = 105 + Math.random() * 50, r = 18 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  }, false);
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false }));
    const a = rnd() * Math.PI * 2; s.position.set(Math.cos(a) * 260, 40 + rnd() * 100, Math.sin(a) * 260); s.scale.set(70 + rnd() * 80, 45 + rnd() * 30, 1); clouds.add(s);
  }

  return {
    roof, kalash, sky, mandapa: M, topY: top,
    update(t) {
      clouds.rotation.y = t * 0.004;
      for (let i = 0; i < fp.count; i++) { const x = flagBase[i * 3]; fp.setZ(i, Math.sin(x * 3 - t * 6) * 0.14 * x); }
      fp.needsUpdate = true;
    },
  };
}
