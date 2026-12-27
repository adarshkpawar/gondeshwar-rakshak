// पात्रे. स्वतःचे पात्र जोडण्यासाठी HEROES मध्ये एक entry वाढवा आणि `npm run build`.
import * as THREE from 'three';
import { makeHuman } from './human.js';
import { Rig, animate } from './anim.js';
import ready from '../assets/characters/adarsh_ready.webp';
import hurt from '../assets/characters/adarsh_hurt.webp';
import low from '../assets/characters/adarsh_low.webp';
import lost from '../assets/characters/adarsh_lost.webp';
import face from '../assets/characters/adarsh_face.webp';

export const HEROES = [
  { id: 'adarsh', name: 'आदर्श', tag: 'मुख्य नायक · गदा · संतुलित', variant: 'man', skin: '#c8895f', shirt: '#29262a', pants: '#2f4a70', shoes: '#d8d4cc', hair: '#120d0c',
    hairStyle: 'quiff', glasses: true, weapon: 'gada', size: 1.09, hp: 120, speed: 6.4, power: 26, face, portraits: { ready, hurt, low, lost } },
  { id: 'meera', name: 'मीरा', tag: 'वेगवान · तलवार', variant: 'woman', skin: '#bd8460', shirt: '#0f6e6a', sleeve: 0.45, pants: '#33243f', shoes: '#4a2c1c', hair: '#140e0c',
    hairStyle: 'braid', weapon: 'sword', size: 1.12, hp: 95, speed: 7.6, power: 22 },
  { id: 'balu', name: 'बाळू पैलवान', tag: 'ताकदवान · मोठी गदा', variant: 'strong', skin: '#9c6441', shirt: '#b5441b', sleeve: 0.2, pants: '#d9cfb8', pantsBottom: 0.4, dhoti: true, shoes: '#5a3a22', hair: '#1a1310',
    hairStyle: 'short', mustache: '#140f0c', pheta: true, weapon: 'gada', size: 1.16, bulk: 1.07, hp: 160, speed: 5.4, power: 36 },
];

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
export function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent?.add(o); return o;
}
const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);

function glasses(h) {
  const g = new THREE.Group(), e = h.V.eye_L, frame = std('#111013', { roughness: 0.25, metalness: 0.4 }), green = std('#3f7d2c', { roughness: 0.4 });
  const w = 0.023, ht = 0.0165, rr = 0.007;
  const shape = [[-w + rr, -ht], [w - rr, -ht], [w, -ht + rr], [w, ht - rr], [w - rr, ht], [-w + rr, ht], [-w, ht - rr], [-w, -ht + rr]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shape, true, 'catmullrom', 0.2), 40, 0.0019, 6, true);
  for (const k of [-1, 1]) {
    mesh(tube, frame, k * 0.0315, 0, 0, g);
    mesh(new THREE.PlaneGeometry(w * 2, ht * 2), new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.6, depthWrite: false }), k * 0.0315, 0, 0, g);
    const t = mesh(new THREE.BoxGeometry(0.0035, 0.005, 0.11), green, k * 0.066, 0.008, -0.054, g); t.rotation.y = k * 0.12;
    mesh(new THREE.BoxGeometry(0.012, 0.004, 0.003), frame, k * 0.06, 0.008, -0.001, g);
  }
  mesh(new THREE.BoxGeometry(0.017, 0.0028, 0.0028), frame, 0, 0.007, 0.001, g);
  h.attach('head', g, [0, e[1] - 0.004, e[2] + 0.033]);
}

function weapon(h, rig, kind) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const gold = std('#d99b2b', { metalness: 0.85, roughness: 0.3 }), wood = std('#3b2314', { roughness: 0.8 });
  if (kind === 'gada') {
    mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.62, 10), wood, 0, 0.19, 0, inner);
    for (const y of [-0.11, 0.1, 0.45]) mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 12), gold, 0, y, 0, inner);
    const prof = [[0.02, 0], [0.07, 0.02], [0.115, 0.08], [0.125, 0.14], [0.1, 0.21], [0.05, 0.25], [0.025, 0.28], [0.04, 0.3], [0.012, 0.36], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(prof, 24), gold, 0, 0.48, 0, inner);
    for (let i = 0; i < 8; i++) { const rib = mesh(new THREE.TorusGeometry(0.108, 0.006, 6, 20, Math.PI), gold, 0, 0.62, 0, inner); rib.rotation.set(0, (i / 8) * Math.PI, Math.PI / 2); }
  } else {
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), wood, 0, -0.02, 0, inner);
    const s = new THREE.Shape(); s.moveTo(-0.025, 0); s.lineTo(0.025, 0); s.bezierCurveTo(0.04, 0.35, 0.075, 0.62, 0.02, 0.88); s.bezierCurveTo(0.0, 0.62, -0.02, 0.35, -0.025, 0);
    mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 }), std('#dfe7ee', { metalness: 0.95, roughness: 0.18 }), 0, 0.09, -0.003, inner);
    mesh(new THREE.TorusGeometry(0.055, 0.009, 6, 16, Math.PI), gold, 0, 0.09, 0, inner).rotation.z = Math.PI;
    mesh(sph(0.024, 10, 8), gold, 0, -0.12, 0, inner);
  }
  inner.scale.setScalar(kind === 'gada' ? 0.78 : 0.95);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rig.grip.R);
  const at = h.rest.hand_R.clone().addScaledVector(rig.dir.hand_R, 0.085).add(new THREE.Vector3(0.022, -0.02, 0));
  h.attach('hand_R', g, at.toArray());
}

function finish(h, size, bulk = 1) { h.root.scale.set(size * bulk, size, size * bulk); h.rigger = new Rig(h); return h; }

export function makeHero(def) {
  const h = makeHuman({ ...def });
  finish(h, def.size || 1.08, def.bulk);
  const top = h.V.end.head[1], e = h.V.eye_L;
  if (def.glasses) glasses(h);
  if (def.weapon) weapon(h, h.rigger, def.weapon);
  if (def.hairStyle === 'braid') {
    const hair = std(def.hair, { roughness: 0.6 });
    for (let i = 0; i < 11; i++) { const b = mesh(sph(0.036 - i * 0.0019, 10, 8), hair, 0, 0, 0); b.scale.set(1, 1.25, 0.8); h.attach(i < 4 ? 'head' : 'chest', b, [Math.sin(i * 2.4) * 0.008, e[1] - 0.03 - i * 0.04, -0.075 - (i > 3 ? 0.04 : 0)]); }
    h.attach('head', mesh(sph(0.007), std('#c4232c')), [0, e[1] + 0.033, e[2] + 0.022]);
  }
  if (def.pheta) {
    const g = new THREE.Group(), ph = std('#e39a17', { roughness: 0.85 });
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.083 - i * 0.012, 0.019, 8, 28), ph, 0, i * 0.022, 0, g); t.rotation.set(Math.PI / 2 + (i % 2 ? 0.08 : -0.08), 0, 0); }
    mesh(new THREE.BoxGeometry(0.06, 0.24, 0.01), ph, 0.03, -0.1, -0.095, g);
    h.attach('head', g, [0, top - 0.055, e[2] - 0.09]);
  }
  return h;
}

export function animateHero(h, s) { animate(h.rigger, { armed: true, ...s }); }

// ----- गोदा आजी -----
export function makeAaji() {
  const h = finish(makeHuman({ variant: 'elder', skin: '#a96f4e', shirt: '#7a1632', sleeve: 0.5, pants: '#17683a', pantsBottom: 0.09, hair: '#cfccc4', hairStyle: 'short', shoes: '#4a2c1c' }), 1.08);
  const saree = std('#17683a', { roughness: 0.9, side: THREE.DoubleSide }), border = std('#d79a1f', { metalness: 0.4, roughness: 0.5 });
  const waist = h.rest.hips.y + 0.12, prof = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.265 - Math.sin(t * Math.PI) * 0.012 - t * 0.085, t * (waist - 0.05))); }
  const skirt = new THREE.LatheGeometry(prof, 40); const sp = skirt.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 17) * 0.045 * (1 - sp.getY(i) / waist); sp.setX(i, x * k); sp.setZ(i, z * k * 0.9 + 0.025 * (1 - sp.getY(i) / waist)); }
  skirt.computeVertexNormals();
  h.attach('hips', mesh(skirt, saree), [0, 0.05, 0]);
  h.attach('hips', mesh(new THREE.TorusGeometry(0.232, 0.014, 6, 36), border), [0, 0.075, 0]).rotation.x = Math.PI / 2;
  const pallu = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.12, 0.98, 0.1], [0.0, 1.13, 0.155], [-0.13, 1.27, 0.09], [-0.15, 1.31, -0.06], [-0.08, 1.05, -0.12]].map((p) => new THREE.Vector3(...p))), 30, 0.035, 8);
  h.attach('chest', mesh(pallu, saree), [0, 0, 0]);
  const bun = mesh(sph(0.05), std('#d5d2ca')); h.attach('head', bun, [0, h.V.eye_L[1] - 0.01, -0.095]);
  h.attach('head', mesh(sph(0.007), std('#c4232c')), [0, h.V.eye_L[1] + 0.033, h.V.eye_L[2] + 0.022]);
  const thali = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.025, 20), std('#d99b2b', { metalness: 0.8, roughness: 0.3 }), 0, 0, 0, thali);
  const lamp = mesh(new THREE.ConeGeometry(0.016, 0.06, 8), new THREE.MeshBasicMaterial({ color: '#ffb21c' }), 0, 0.045, 0, thali);
  h.attach('chest', thali, [0, 1.0, 0.3]);
  h.root.userData.lamp = lamp;
  return h;
}
export function animateAaji(h, t, dt) {
  animate(h.rigger, { dt, t, speed: 0, still: true });
  for (const [s, k] of [['L', 1], ['R', -1]]) h.rigger.arm(s, new THREE.Vector3(k * 0.14, -1, 0.12).normalize(), new THREE.Vector3(-k * 0.3, 0.05, 1).normalize(), null, 0.2);
  h.root.userData.lamp.scale.y = 1 + Math.sin(t * 17) * 0.2;
}

// चिकू माकड — साथीदार, दगड फेकतो
export function makeChiku() {
  const g = new THREE.Group(), skin = std('#b98a6c', { roughness: 0.8 }), dark = std('#0d0906', { roughness: 0.15 });
  const fur = std('#6d5438', { roughness: 1 }), belly = std('#a88d68', { roughness: 1 });
  const hairGeo = new THREE.ConeGeometry(0.0045, 0.055, 3); hairGeo.translate(0, 0.025, 0);
  const spots = [];   // केस: पृष्ठभागावर, मागे-खाली वळलेले
  const coat = (o, n, len = 1) => {
    o.updateMatrix(); const p = o.geometry.attributes.position, nr = o.geometry.attributes.normal, rot = new THREE.Matrix3().getNormalMatrix(o.matrix);
    for (let i = 0; i < n; i++) {
      const k = (Math.random() * p.count) | 0, pos = new THREE.Vector3().fromBufferAttribute(p, k).applyMatrix4(o.matrix), dir = new THREE.Vector3().fromBufferAttribute(nr, k).applyMatrix3(rot).normalize();
      dir.add(new THREE.Vector3((Math.random() - 0.5) * 0.5, -0.55, -0.75)).normalize(); spots.push({ pos, dir, len: len * (0.6 + Math.random() * 0.8) });
    }
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (r0, r1, a, b, n = 70, m = fur) => {
    const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 14, 4), m, 0, 0, 0, g);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); mesh(sph(r0), m, a.x, a.y, a.z, g); mesh(sph(r1), m, b.x, b.y, b.z, g); if (n) coat(o, n); return o;
  };
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, n = 0, len = 1) => { const o = mesh(sph(r, 28, 20), m, x, y, z, g); o.scale.set(sx, sy, sz); if (n) coat(o, n, len); return o; };
  ball(0.125, fur, 0, 0.36, -0.09, 1, 1, 1.1, 260); limb(0.115, 0.13, V(0, 0.37, -0.08), V(0, 0.55, 0.07), 280); ball(0.135, fur, 0, 0.55, 0.06, 1, 1, 0.95, 220);
  ball(0.09, belly, 0, 0.45, 0.05, 0.9, 1.4, 0.7, 90, 0.7);
  ball(0.105, fur, 0, 0.775, 0.12, 1, 0.95, 0.95, 300, 0.8); ball(0.072, skin, 0, 0.765, 0.175, 1, 1.05, 0.75); ball(0.045, skin, 0, 0.732, 0.228, 1.05, 0.75, 0.95);
  ball(0.014, skin, 0, 0.805, 0.215, 3.6, 0.8, 1);                                  // भुवई
  for (const k of [-1, 1]) {
    ball(0.034, skin, k * 0.108, 0.805, 0.11, 0.45, 1, 1); ball(0.013, dark, k * 0.03, 0.787, 0.226); ball(0.0045, dark, k * 0.011, 0.742, 0.27);
    limb(0.05, 0.033, V(k * 0.11, 0.57, 0.06), V(k * 0.17, 0.33, 0.07), 90); limb(0.033, 0.022, V(k * 0.17, 0.33, 0.07), V(k * 0.12, 0.05, 0.2), 70);
    limb(0.07, 0.045, V(k * 0.09, 0.34, -0.1), V(k * 0.16, 0.23, 0.09), 110); limb(0.042, 0.024, V(k * 0.16, 0.23, 0.09), V(k * 0.12, 0.05, -0.05), 50);
    for (const [hx, hz] of [[0.12, 0.215], [0.12, -0.04]]) { ball(0.03, skin, k * hx, 0.025, hz, 0.9, 0.55, 1.3); for (let f = -1; f <= 1; f++) limb(0.009, 0.006, V(k * hx + f * 0.018, 0.022, hz + 0.025), V(k * hx + f * 0.024, 0.008, hz + 0.075), 0, skin); }
  }
  const tail = new THREE.CatmullRomCurve3([V(0, 0.34, -0.2), V(0, 0.3, -0.45), V(0, 0.55, -0.6), V(0, 0.85, -0.5), V(0, 0.8, -0.34)]);
  coat(mesh(new THREE.TubeGeometry(tail, 40, 0.022, 10), fur, 0, 0, 0, g), 260);
  mesh(new THREE.TorusGeometry(0.092, 0.012, 8, 28), std('#c92a1f'), 0, 0.685, 0.1, g).rotation.x = Math.PI / 2 - 0.5;
  const hairs = new THREE.InstancedMesh(hairGeo, std('#7a5f3f', { roughness: 1 }), spots.length), d = new THREE.Object3D(), col = new THREE.Color();
  spots.forEach((s, i) => { d.position.copy(s.pos); d.quaternion.setFromUnitVectors(V(0, 1, 0), s.dir); d.scale.set(1, s.len, 1); d.updateMatrix(); hairs.setMatrixAt(i, d.matrix); hairs.setColorAt(i, col.setScalar(0.75 + Math.random() * 0.55)); });
  g.add(hairs);
  return g;
}

// ----- शत्रू (सावली सेना) -----
export const ENEMY = {
  shadow: { hp: 52, speed: 3.9, dmg: 8, range: 1.6, radius: 0.45, mass: 1, score: 100 },
  brute: { hp: 150, speed: 2.5, dmg: 18, range: 2.3, radius: 0.75, mass: 3, score: 300 },
  flyer: { hp: 40, speed: 3.4, dmg: 9, range: 11, radius: 0.6, mass: 0.6, score: 200 },
  boss: { hp: 1100, speed: 3.0, dmg: 24, range: 3.8, radius: 1.3, mass: 14, score: 3000 },
};
const LOOK = {
  shadow: { variant: 'man', skin: '#3b2f4a', pants: '#3a0d14', pantsBottom: 0.36, dhoti: true, eye: '#ff3df0', size: 1.06, horn: 0.09 },
  brute: { variant: 'strong', skin: '#565a62', pants: '#2b2118', pantsBottom: 0.36, dhoti: true, eye: '#ffb000', size: 1.5, horn: 0.15, roughness: 0.9, mustache: '#111' },
  boss: { variant: 'strong', skin: '#241736', pants: '#5c0c12', pantsBottom: 0.2, dhoti: true, eye: '#ff2a00', size: 2.5, horn: 0.24, mustache: '#0a0710', hair: '#08050c', hairStyle: 'quiff' },
};
export function makeEnemy(type) {
  if (type === 'flyer') return makeFlyer();
  const L = LOOK[type], h = finish(makeHuman(L), L.size, type === 'brute' ? 1.12 : 1);
  const e = h.V.eye_L, eye = new THREE.MeshBasicMaterial({ color: L.eye }), bone = std('#bcae93', { roughness: 0.5 }), gold = std('#c8901f', { metalness: 0.85, roughness: 0.35 });
  for (const k of [-1, 1]) {
    h.attach('head', mesh(sph(0.0095, 8, 6), eye), [k * e[0], e[1], e[2] + 0.013]);
    const horn = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [k * 0.3, 0.5, 0.05], [k * 0.3, 1, 0.3]].map((p) => new THREE.Vector3(...p).multiplyScalar(L.horn))), 12, L.horn * 0.13, 8), bone);
    h.attach('head', horn, [k * 0.052, h.V.end.head[1] - 0.055, 0.075]);
    for (const [b, a] of [[`uarm_${k > 0 ? 'L' : 'R'}`, 0.55], [`farm_${k > 0 ? 'L' : 'R'}`, 0.8]]) {   // वाकी, कडे
      const s = b.slice(-1), from = h.rest[b], to = h.rest[(b[0] === 'u' ? 'farm_' : 'hand_') + s], d = to.clone().sub(from);
      const t = mesh(new THREE.TorusGeometry(b[0] === 'u' ? 0.056 : 0.033, 0.009, 6, 20), type === 'shadow' ? std('#6a6a70', { metalness: 0.7 }) : gold);
      h.attach(b, t, from.clone().addScaledVector(d, a).toArray()); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
      if (type !== 'shadow' && b[0] === 'u') t.scale.setScalar(1.18);
    }
  }
  if (type === 'boss') {
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; const s = mesh(new THREE.ConeGeometry(0.014, 0.13 + (i % 2 ? 0 : 0.05), 6), gold); h.attach('head', s, [Math.sin(a) * 0.1, h.V.end.head[1] - 0.05 + Math.cos(a) * 0.09, -0.015]); s.rotation.z = -a; }
    h.attach('neck', mesh(new THREE.TorusGeometry(0.088, 0.017, 8, 30), gold), [0, h.rest.neck.y - 0.01, 0.01]).rotation.x = 1.9;
    h.attach('hips', mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 30), gold), [0, h.rest.hips.y + 0.08, 0]).rotation.x = Math.PI / 2;
  }
  return h;
}
function makeFlyer() {   // वटवाघूळ-भूत
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = std('#35213a', { roughness: 0.8, side: THREE.DoubleSide }), membrane = std('#4a1f3a', { roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }), eye = new THREE.MeshBasicMaterial({ color: '#ff3df0' });
  mesh(new THREE.CapsuleGeometry(0.2, 0.3, 6, 14), skin, 0, 0, 0, body).rotation.x = 1.1; mesh(sph(0.17), skin, 0, 0.14, 0.32, body);
  const wings = [];
  for (const k of [-1, 1]) {
    mesh(sph(0.033, 8, 6), eye, k * 0.065, 0.17, 0.47, body); mesh(new THREE.ConeGeometry(0.05, 0.22, 8), skin, k * 0.1, 0.33, 0.3, body).rotation.z = -k * 0.4;
    const s = new THREE.Shape(); s.moveTo(0, 0.1); s.quadraticCurveTo(0.6, 0.55, 1.45, 0.3);
    for (const [x, y, cx, cy] of [[1.1, -0.15, 1.15, 0.12], [0.75, -0.3, 0.82, 0], [0.4, -0.32, 0.5, -0.05], [0, -0.2, 0.15, -0.05]]) s.quadraticCurveTo(cx, cy, x, y);
    const w = new THREE.Group(); w.position.set(k * 0.14, 0.03, 0); const m = mesh(new THREE.ShapeGeometry(s, 10), membrane, 0, 0, 0, w); m.rotation.x = -Math.PI / 2.3; m.scale.x = k;
    body.add(w); wings.push(w);
  }
  return { root, body, wings, mats: [skin, membrane] };
}
