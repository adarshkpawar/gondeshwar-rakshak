// नव्या मोहिमेचे प्रदेश: मंदिर-गाव, आजीचं घर, विष्णू डोंगर, जंगल, तालीम.
// प्रत्येक प्रदेश = group + स्वतःची टक्कर + जमीन + सीमा. एकावेळी एकच सक्रिय.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colliders, camBlocks, bindTerrain, architecture } from '../world.js';
import { bounds } from '../physics.js';
import { makeTemple, level } from '../../tour/structure.js';
import { buildVillage } from '../village.js';
import { dressWorld, dressKalash, prop } from '../props.js';
import { rough, paving, leaves, lawn } from '../textures.js';
import { horseBody, oxBody } from './animals.js';

export const clamp = THREE.MathUtils.clamp;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 7;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- सामायिक साहित्य ----------
let M;
export function materials() {
  if (M) return M;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: .92, ...o });
  const tex = (t, o) => std({ map: t.map, normalMap: t.normalMap, ...o });
  M = {
    rock: tex(rough('#8d7f70'), { vertexColors: true }),
    soil: std({ color: '#7a5a3c' }), sand: std({ color: '#b08a58' }), dirt: std({ color: '#6d5138' }),
    grass: std({ map: lawn() }), floor: tex(paving('#a5947c')), lime: tex(rough('#d9cbb2')),
    wood: std({ color: '#5b3a22' }), dark: std({ color: '#2b1d14' }), thatch: std({ color: '#8d7238', side: THREE.DoubleSide }),
    brass: std({ color: '#c8943a', metalness: .85, roughness: .32 }), iron: std({ color: '#4a4846', metalness: .8, roughness: .5 }),
    cloth: std({ color: '#a32b23' }), white: std({ color: '#e8dfca' }), saffron: std({ color: '#e07b18', side: THREE.DoubleSide }),
    water: std({ color: '#2d6a6e', roughness: .08, metalness: .3, transparent: true, opacity: .82 }),
    flame: new THREE.MeshBasicMaterial({ color: '#ffc256', toneMapped: false }),
    mark: new THREE.MeshBasicMaterial({ color: '#f6e2b0' }),
    thread: std({ color: '#c41f1f', emissive: '#4a0505' }),
    leaf: std({ map: leaves(98), alphaTest: .45, side: THREE.DoubleSide, roughness: .85 }),
    bark: std({ color: '#4a3526' }),
  };
  M.leaf.color.set('#9fb58a');
  return M;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent?.add(m); return m;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);

function region(id, scene) {
  const group = new THREE.Group(); group.name = id; group.visible = false; scene.add(group);
  const r = {
    id, group, colliders: [], camBlocks: [], lake: false, height: () => 0, updates: [],
    day: .12, storm: 0, fog: .006,
    solid(x, z, w, d, y1, y2) { const c = { x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1, y2 }; r.colliders.push(c); return c; },
    bounds: null,
    update(t, dt) { for (const f of r.updates) f(t, dt); },
  };
  return r;
}
export function activate(r, all) {
  for (const other of all) other.group.visible = other === r;
  colliders.length = 0; for (const c of r.colliders) colliders.push(c);
  camBlocks.length = 0; for (const c of r.camBlocks) camBlocks.push(c);
  bindTerrain(r.height, r.lake);
  bounds.fn = r.bounds;
}
const rect = (x1, x2, z1, z2) => (p) => { p.x = clamp(p.x, x1, x2); p.z = clamp(p.z, z1, z2); };

// खडकाचा ठोकळा: वरचा पृष्ठभाग सपाट (चालण्यासाठी), बाजू खडबडीत
export function crag(parent, x1, x2, z1, z2, y1, y2, shade = 1) {
  const w = x2 - x1, h = y2 - y1, d = z2 - z1;
  const geo = mergeVertices(new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.3), Math.ceil(h / 1.3), Math.ceil(d / 1.3)).deleteAttribute('normal').deleteAttribute('uv'), .001);
  const p = geo.attributes.position, color = [], uv = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const top = y > h / 2 - .01, wx = x + x1, wy = y + y1, wz = z + z1;
    const n = Math.sin(wx * 2.1 + wy * 1.7) * Math.sin(wz * 2.3 - wy * 2.9) * .28 + Math.sin(wy * 5.3 + wx + wz) * .1;
    if (!top) {
      if (Math.abs(Math.abs(x) - w / 2) < .01) x += n * Math.sign(x) * .55;
      if (Math.abs(Math.abs(z) - d / 2) < .01) z += n * Math.sign(z) * .8;
      y += Math.sin(wx * 3.7 + wz * 3.1) * .08;
    }
    p.setXYZ(i, x, y, z);
    const strata = .82 + .18 * Math.sin(wy * 2.6 + Math.sin(wx * .3) * 2);
    c.setRGB(1, .96, .9).multiplyScalar(shade * (top ? 1.08 : strata * (.75 + .25 * clamp((y + h / 2) / h, 0, 1))));
    color.push(c.r, c.g, c.b);
    uv.push((wx + wz * .7) / 3.5, (wy + (top ? wz : 0)) / 3.5);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return mesh(geo, materials().rock, x1 + w / 2, y1 + h / 2, z1 + d / 2, parent);
}

export function diya(parent, x, y, z) {
  const m = materials();
  mesh(cyl(.09, .06, .05, 10), m.brass, x, y + .025, z, parent);
  const f = mesh(new THREE.ConeGeometry(.032, .11, 8), m.flame, x, y + .11, z, parent);
  f.castShadow = false; return f;
}
export function lampPost(r, x, z, y = 0, light = false) {
  const m = materials();
  mesh(cyl(.05, .09, 1.3), m.brass, x, y + .65, z, r.group);
  mesh(cyl(.16, .1, .08), m.brass, x, y + 1.3, z, r.group);
  const f = diya(r.group, x, y + 1.32, z);
  let l; if (light) { l = new THREE.PointLight('#ffb257', 9, 11, 1.8); l.position.set(x, y + 1.7, z); r.group.add(l); }
  r.updates.push((t) => { f.scale.y = 1 + .25 * Math.sin(t * 13 + x * 3); if (l) l.intensity = 8 + Math.sin(t * 9 + z) * 1.6; });
  r.solid(x, z, .25, .25, y, y + 1.3);
}

// ---------- झाडी ----------
export function grove(parent, spots) {
  const m = materials();
  const trunk = new THREE.CylinderGeometry(.16, .34, 1, 8).translate(0, .5, 0);
  const card = new THREE.PlaneGeometry(1.7, 1.7);
  const trunks = new THREE.InstancedMesh(trunk, m.bark, spots.length);
  const perTree = 30, foliage = new THREE.InstancedMesh(card, m.leaf, spots.length * perTree);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), mat = new THREE.Matrix4(), col = new THREE.Color();
  spots.forEach(([x, y, z, h], i) => {
    mat.compose(V(x, y - .1, z), q.setFromEuler(e.set(rnd(-.06, .06), rnd(0, 6), rnd(-.06, .06))), V(h / 6, h * .75, h / 6));
    trunks.setMatrixAt(i, mat);
    for (let j = 0; j < perTree; j++) {
      const a = rnd(0, 6.28), rr = Math.sqrt(rnd()) * h * .42, s = h / 5.5 * rnd(.75, 1.25);
      mat.compose(V(x + Math.cos(a) * rr, y + h * rnd(.62, 1.02) - rr * .18, z + Math.sin(a) * rr), q.setFromEuler(e.set(rnd(-1.2, 1.2), rnd(0, 6), rnd(-.6, .6))), V(s, s, s));
      foliage.setMatrixAt(i * perTree + j, mat);
      foliage.setColorAt(i * perTree + j, col.setHSL(rnd(.2, .31), rnd(.25, .5), rnd(.45, .75)));
    }
  });
  trunks.castShadow = foliage.castShadow = true; trunks.receiveShadow = true;
  parent.add(trunks, foliage);
}
function tufts(parent, n, place, color = '#6f8b3c') {
  const blade = new THREE.ConeGeometry(.035, .4, 3).translate(0, .2, 0), geo = mergeGeometries([0, 1, 2, 3, 4].map((i) => blade.clone().rotateZ((i - 2) * .22).rotateY(i * 1.3)));
  const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1 }), n);
  const q = new THREE.Quaternion(), mat = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p = place(); const s = rnd(.6, 1.5);
    mat.compose(V(p[0], p[1], p[2]), q.setFromAxisAngle(V(0, 1, 0), rnd(0, 6)), V(s, s, s)); inst.setMatrixAt(i, mat);
  }
  inst.receiveShadow = true; parent.add(inst);
}
function terrain(parent, x1, x2, z1, z2, height, mat, step = 1.2) {
  const nx = Math.ceil((x2 - x1) / step), nz = Math.ceil((z2 - z1) / step);
  const geo = new THREE.PlaneGeometry(x2 - x1, z2 - z1, nx, nz).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0, (z1 + z2) / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, height(p.getX(i), p.getZ(i))); uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); }
  geo.computeVertexNormals();
  const m = mesh(geo, mat, 0, 0, 0, parent); m.castShadow = false; return m;
}

// ---------- वाहने ----------
export function makeHorse() {
  const g = new THREE.Group(), { body, neck, tail, legs } = horseBody(g);
  g.userData.gait = (t, speed) => {
    const a = Math.min(1, speed / 6);
    for (const l of legs) { const s = Math.sin(t * 9 + l.o); l.hip.rotation.x = s * .5 * a; l.knee.rotation.x = (l.front ? 1 : -1) * Math.max(0, Math.cos(t * 9 + l.o)) * .75 * a; }
    body.position.y = Math.abs(Math.sin(t * 9)) * .045 * a; neck.rotation.x = Math.sin(t * 9) * .07 * a + Math.sin(t * .7) * .03;
    tail.rotation.x = Math.sin(t * 2.1) * .1 + a * .55;
  };
  return g;
}
export function makeCart() {
  const g = new THREE.Group(), m = materials();
  mesh(box(1.5, .14, 2.3), m.wood, 0, .92, -.2, g);
  for (const s of [-1, 1]) {
    mesh(box(.08, .34, 2.3), m.wood, s * .74, 1.14, -.2, g);
    const wheel = new THREE.Group(); wheel.position.set(s * .92, .66, -.3); g.add(wheel);
    mesh(new THREE.TorusGeometry(.6, .06, 8, 28), m.dark, 0, 0, 0, wheel).rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) mesh(box(.06, 1.16, .07), m.wood, 0, 0, 0, wheel).rotation.x = i / 6 * Math.PI;
    mesh(cyl(.1, .1, .2), m.brass, 0, 0, 0, wheel).rotation.z = Math.PI / 2;
    g.userData['wheel' + (s > 0 ? 'L' : 'R')] = wheel;
  }
  mesh(box(.1, .1, 2.1), m.wood, 0, .9, 1.7, g);
  for (const s of [-1, 1]) {   // बैल
    const ox = new THREE.Group(); ox.position.set(s * .55, 0, 2.5); g.add(ox);
    const legs = oxBody(ox, m.dark, m.brass);
    ox.userData.legs = legs;
    g.userData['ox' + (s > 0 ? 'L' : 'R')] = ox;
  }
  mesh(box(1.6, .1, .1), m.wood, 0, 1.3, 2.72, g);
  g.userData.roll = (t, dist) => {
    for (const k of ['wheelL', 'wheelR']) g.userData[k].rotation.x = dist / .66;
    for (const k of ['oxL', 'oxR']) g.userData[k].userData.legs.forEach((l, i) => (l.rotation.x = Math.sin(dist * 3.4 + [0, 3.14, 3.14, 0][i]) * .32));
  };
  return g;
}

// ---------- १. मंदिर आणि गाव ----------
function hub(scene) {
  const r = region('hub', scene), m = materials();
  colliders.length = 0; camBlocks.length = 0;
  const world = makeTemple(r.group, true, true);
  const village = buildVillage(r.group, architecture.collide);
  dressWorld(world, r.group); dressKalash(world.kalash);
  scene.add(world.nature.sky);   // आकाश सर्व प्रदेशांत हवं
  r.world = world; r.village = village;
  r.colliders.push(...colliders); r.camBlocks.push(...camBlocks);
  r.height = level; r.lake = true;
  r.bounds = (p) => {
    if (p.x > 54) p.x = 54;
    const far = Math.hypot(p.x, p.z), limit = p.z > 0 ? 55 + 27 * Math.min(1, p.z / 45) : 55;
    if (far > limit && p.x < 40) { p.x *= limit / far; p.z *= limit / far; }
  };
  // वेस क्रमांक १
  const gate = new THREE.Group(); gate.position.set(-42, 0, 24); gate.rotation.y = -1.08; r.group.add(gate);
  for (const s of [-1, 1]) {
    mesh(box(1.1, 4.2, 1.3), m.rock.clone(), s * 2.5, 2.1, 0, gate).material.vertexColors = false;
    mesh(box(1.45, .35, 1.65), m.floor, s * 2.5, 4.35, 0, gate);
    mesh(new THREE.ConeGeometry(.55, .9, 4), m.floor, s * 2.5, 5.5, 0, gate).rotation.y = Math.PI / 4;
    const dir = V(s * 2.5, 0, 0).applyAxisAngle(V(0, 1, 0), gate.rotation.y);
    r.solid(gate.position.x + dir.x, gate.position.z + dir.z, 1.2, 1.2, 0, 4.2);
  }
  mesh(box(6.2, .7, 1.2), m.floor, 0, 4.85, 0, gate); mesh(box(5, .24, 1.35), m.saffron, 0, 4.42, 0, gate);
  const veil = mesh(new THREE.PlaneGeometry(3.9, 4.2), new THREE.MeshBasicMaterial({ color: '#2a1140', transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }), 0, 2.1, 0, gate);
  veil.castShadow = false; r.veil = veil;
  r.updates.push((t) => (veil.material.opacity = .2 + .08 * Math.sin(t * 1.7)));
  // आजीच्या घराचं दार (तुळशी वृंदावनाजवळ)
  const home = new THREE.Group(); home.position.set(-12.5, 0, 38.5); r.group.add(home);
  mesh(box(5.4, 3, 3.6), m.lime, 0, 1.5, 1, home); mesh(box(6, .25, 4.6), m.thatch, 0, 3.1, .8, home);
  mesh(box(1.3, 2.15, .12), m.dark, 0, 1.08, -.84, home); mesh(box(1.6, .14, .2), m.wood, 0, 2.24, -.85, home);
  mesh(box(.5, .75, .5), m.cloth, 1.9, .38, -1.6, home); mesh(new THREE.IcosahedronGeometry(.28, 1), m.leaf, 1.9, 1.02, -1.6, home);
  diya(home, -.95, .02, -1.05); diya(home, .95, .02, -1.05);
  r.solid(-12.5, 39.5, 5.4, 3.6, 0, 3);
  // कोसळलेली टपरी आणि कुंभाराच्या टोपल्या
  const stall = new THREE.Group(); stall.position.set(-24, 0, 33); stall.rotation.y = .4; r.group.add(stall);
  mesh(box(2.6, .1, 1.5), m.cloth, .2, .62, 0, stall).rotation.z = .42;
  for (const [x, z, a] of [[-1.1, .5, 1.3], [1, -.5, .5], [.3, .7, 1.5]]) mesh(cyl(.06, .06, 1.9, 8), m.wood, x, .3, z, stall).rotation.z = a;
  r.baskets = [[-22.6, 33.8], [-23.3, 34.8], [-21.9, 34.9]].map(([x, z]) => {
    const b = new THREE.Group(); b.position.set(x, level(x, z), z); r.group.add(b);
    mesh(cyl(.34, .24, .4, 12), m.thatch, 0, .2, 0, b); mesh(new THREE.SphereGeometry(.17, 10, 8), m.soil, .06, .42, 0, b); return b;
  });
  return r;
}

// ---------- २. आजीचं घर ----------
function home(scene) {
  const r = region('home', scene), m = materials();
  r.bounds = rect(-4.1, 4.1, -3.6, 3.6); r.day = .72; r.fog = .004; r.indoor = true;
  const floor = mesh(box(9, .2, 8), m.dirt, 0, -.1, 0, r.group); floor.castShadow = false;
  for (const [x, z, w, d] of [[0, 4, 9, .3], [-4.5, 0, .3, 8], [4.5, 0, .3, 8], [-2.75, -4, 3.5, .3], [2.75, -4, 3.5, .3]]) {
    mesh(box(w, 3.2, d), m.lime, x, 1.6, z, r.group); r.solid(x, z, w, d, 0, 3.2); r.camBlocks.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1: 0, y2: 3.2 });
  }
  mesh(box(2, .5, .3), m.wood, 0, 2.95, -4, r.group);
  for (let i = -4; i <= 4; i += 1.6) mesh(box(.16, .2, 8), m.wood, i, 3.15, 0, r.group);
  const amb = new THREE.HemisphereLight('#ffdcae', '#4a2f22', .75); r.group.add(amb);
  lampPost(r, -3.6, 2.9, 0, true); lampPost(r, 3.6, 2.9, 0, true);
  // आजोबांची बैठक: पाट, लोड, उपरणं
  mesh(box(1.3, .16, .9), m.wood, 0, .16, 2.6, r.group); const load = mesh(new THREE.CapsuleGeometry(.2, .8, 6, 12), m.white, 0, .5, 3.05, r.group); load.rotation.z = Math.PI / 2;
  mesh(box(.5, .03, .7), m.saffron, .25, .26, 2.6, r.group);
  r.solid(0, 2.75, 1.4, 1, 0, .4);
  // सरावाची गदा
  const mace = new THREE.Group(); mace.position.set(-3.8, 0, .4); mace.rotation.z = -.14; r.group.add(mace);
  mesh(cyl(.035, .04, 1.1), m.wood, 0, .62, 0, mace); mesh(new THREE.SphereGeometry(.19, 16, 12), m.wood, 0, 1.24, 0, mace);
  // घडी केलेलं वस्त्र
  mesh(box(.7, .55, .6), m.dark, 3.7, .28, .6, r.group); mesh(box(.5, .09, .4), m.cloth, 3.7, .6, .6, r.group); mesh(box(.46, .06, .36), m.white, 3.7, .68, .6, r.group);
  r.solid(3.7, .6, .8, .7, 0, .55);
  // कोरीव मोहर
  mesh(cyl(.3, .36, .7), m.wood, 2.8, .35, -2.4, r.group); mesh(cyl(.13, .13, .05, 20), m.brass, 2.8, .73, -2.4, r.group);
  mesh(new THREE.TorusGeometry(.08, .014, 8, 24), m.brass, 2.8, .77, -2.4, r.group).rotation.x = Math.PI / 2;
  r.solid(2.8, -2.4, .65, .65, 0, .7);
  mesh(box(1.8, .3, 1), m.wood, -2.8, .15, -2.2, r.group); mesh(box(1.7, .12, .94), m.cloth, -2.8, .36, -2.2, r.group); r.solid(-2.8, -2.2, 1.8, 1, 0, .42);
  return r;
}

// ---------- ३. विष्णू डोंगर ----------
export const HILL = {
  climb: { x: 7.45, z: -3, top: 4 }, shimmy: { x: 21.55, from: -7, to: 6.4, top: 7 }, rope: { x: 47.5, anchor: [53, 15.4, 0], land: 59.6 },
  stones: [[70, 0], [73.1, 1.5], [76, -.5], [78.8, .6]], arch: { x: 86, z: 7 }, shrine: { x: 119, z: 0, y: 8 },
  pilgrim: { x: 99, z: -6 }, pond: { x: 101, z: 7 }, keeper: { x: 112, z: 6 }, mirrors: [[104, -5], [110, -5], [110, -1]],
  checkpoints: [[-66, 0], [-10, 0], [10, -3], [24, 4], [38.5, 0], [60, 0], [81.5, 0], [94, 0]],
};
function hill(scene) {
  const r = region('hill', scene), m = materials(), G = r.group;
  r.day = .2; r.fog = .0075; r.bounds = rect(-70, 128, -11.2, 11.2);
  r.height = (x, z) => {
    if (x < 8) return 0;
    if (x < 22) return 4;
    if (x < 34) return 7;
    if (x < 36.8) return -6;
    if (x < 48) return 7;
    if (x < 58) return -6;
    if (x < 68) return 7;
    if (x < 80) return HILL.stones.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 1.05) ? 7 : 5.5;
    if (x < 92) return 7;
    return 8;
  };
  terrain(G, -80, 8, -34, 34, (x, z) => -.02 - (x > 6 ? 0 : 0) + Math.max(0, Math.abs(z) - 13) * .12 * Math.sin(x * .2 + z * .13), m.grass, 2);
  const road = mesh(box(78, .04, 3.6), m.sand, -31, .005, 0, G); road.castShadow = false;
  crag(G, 8, 22, -12, 12, -8, 4); crag(G, 22, 34, -12, 12, -8, 7, .96); crag(G, 36.8, 48, -12, 12, -8, 7);
  crag(G, 58, 68, -12, 12, -8, 7, .95); crag(G, 68, 80, -12, 12, -8, 5.5, .8); crag(G, 80, 92, -12, 12, -8, 7); crag(G, 92, 132, -13, 13, -8, 8, 1.02);
  // डोंगराच्या बाजू आणि दूरचे कडे
  for (let x = 4; x < 140; x += 9) for (const s of [-1, 1]) {
    const h = x > 100 ? rnd(9, 13) : 6 + Math.min(14, x * .11) + rnd(0, 9);   // मंदिरामागे आकाश मोकळं
    crag(G, x, x + rnd(7, 11), s > 0 ? 15 : -15 - rnd(5, 9), s > 0 ? 15 + rnd(5, 9) : -15, -10, h, .72);
  }
  crag(G, 134, 150, -26, 26, -8, 7, .6);
  // चढाईच्या खुणा
  for (const [dy, dz] of [[.7, -.35], [1.35, .3], [2.05, -.25], [2.7, .35], [3.4, -.1]]) {
    mesh(box(.42, .2, .55), m.rock.clone(), 7.8, dy, HILL.climb.z + dz, G).material.vertexColors = false;
    mesh(new THREE.SphereGeometry(.045, 8, 6), m.mark, 7.57, dy + .1, HILL.climb.z + dz, G);
  }
  const ledge = mesh(box(.45, .18, 14), m.floor, 21.82, 6.9, -.3, G); ledge.castShadow = true;
  for (let z = -6.6; z <= 6.4; z += 1.3) mesh(new THREE.SphereGeometry(.05, 8, 6), m.mark, 21.58, 6.86, z, G);
  // लाल दोरे: पुढच्या वाटेच्या खुणा
  for (const [x, y, z] of [[20, 4, -7.5], [33, 7, 0], [47, 7, 1.4], [67, 7, 0], [82, 7, 7.5], [90.5, 7, 7]]) {
    mesh(cyl(.04, .05, 1.2, 8), m.wood, x, y + .6, z, G); const f = mesh(box(.34, .2, .02), m.thread, x + .16, y + 1.05, z, G);
    r.updates.push((t) => (f.rotation.y = Math.sin(t * 3 + x) * .5));
  }
  // दोरी आणि पडलेला ओंडका
  const [ax, ay] = HILL.rope.anchor;
  mesh(cyl(.42, .5, 27, 12), m.bark, ax, ay + .35, 0, G).rotation.x = Math.PI / 2;
  const rope = new THREE.Group(); rope.position.set(ax, ay, 0); G.add(rope);
  mesh(cyl(.035, .035, 8.5, 8), m.thatch, 0, -4.25, 0, rope);
  for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(.06, .025, 6, 12), m.thatch, 0, -8.5 + i * .12, 0, rope).rotation.x = Math.PI / 2;
  rope.rotation.z = -.7; r.rope = rope;
  // ओढा
  const water = mesh(new THREE.PlaneGeometry(12, 24, 24, 48).rotateX(-Math.PI / 2), m.water, 74, 6.35, 0, G); water.castShadow = false;
  r.updates.push((t) => { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 2.2 + t * 2.6) * .03 + Math.sin(p.getZ(i) * 1.7 - t * 3.3) * .045); p.needsUpdate = true; });
  for (const [x, z] of HILL.stones) mesh(cyl(1.05, 1.25, 1.7, 9), m.floor, x, 6.17, z, G).rotation.y = x;
  // आडवं पडलेलं झाड आणि कमान
  mesh(cyl(.85, 1.05, 17, 12), m.bark, 86, 7.85, -3.7, G).rotation.x = Math.PI / 2;
  grove(G, [[86.5, 8, -9, 4]]);
  r.solid(86, -3.6, 1.8, 17, 7, 11);
  crag(G, 85, 87, 4.9, 5.7, 7, 10); crag(G, 85, 87, 8.3, 11.2, 7, 10.2); crag(G, 84.8, 87.2, 4.9, 11.2, 8.15, 9.6);
  r.solid(86, 5.3, 2, .9, 7, 10); r.solid(86, 9.75, 2, 2.9, 7, 10.2); r.solid(86, 7, 2.2, 2.7, 8.12, 9.6);
  // शिखरावर: विष्णू मंदिर
  const mats = architecture.masonry(), B = architecture.Builder(mats), temp = colliders.length;
  architecture.smallShrine(B, HILL.shrine.x + 2, 0, -1, 8);
  B.finish(G);
  r.colliders.push(...colliders.splice(temp));
  const paving = mesh(box(30, .06, 16), m.floor, 108, 7.99, 0, G); paving.castShadow = false;
  for (const [x, z] of [[96, 3.2], [96, -3.2], [114, 3.2], [114, -3.2]]) lampPost(r, x, z, 8, x > 100);
  // यात्रेकरूवर पडलेला ओंडका
  r.log = mesh(cyl(.3, .34, 3.4, 10), m.bark, HILL.pilgrim.x, 8.5, HILL.pilgrim.z, G); r.log.rotation.z = Math.PI / 2;
  // पाण्याचा कुंड
  mesh(new THREE.TorusGeometry(1.35, .2, 8, 32), m.floor, HILL.pond.x, 8.05, HILL.pond.z, G).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(1.3, 32).rotateX(-Math.PI / 2), m.water, HILL.pond.x, 8.07, HILL.pond.z, G);
  // आरसे आणि प्रकाश किरण
  r.mirrors = HILL.mirrors.map(([x, z]) => {
    mesh(cyl(.13, .2, 1, 10), m.floor, x, 8.5, z, G); r.solid(x, z, .5, .5, 8, 9);
    const d = new THREE.Group(); d.position.set(x, 9.3, z); G.add(d);
    mesh(cyl(.38, .38, .05, 28), m.brass, 0, 0, 0, d).rotation.x = Math.PI / 2;
    return d;
  });
  const beam = () => { const b = mesh(cyl(.045, .045, 1, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, G); b.castShadow = false; b.visible = false; return b; };
  r.beams = [beam(), beam(), beam(), beam()];
  grove(G, [...Array(46)].map((_, i) => [rnd(-68, 4), 0, (i % 2 ? 1 : -1) * rnd(7.5, 30), rnd(4, 8)]));
  grove(G, [...Array(40)].map((_, i) => { const x = rnd(9, 130); return [x, r.height(clamp(x, 8, 33), 0) + 0, (i % 2 ? 1 : -1) * rnd(12.3, 14.5), rnd(3, 5.5)]; }));
  tufts(G, 1400, () => { const x = rnd(-68, 7), z = rnd(2.2, 16) * (rnd() < .5 ? -1 : 1); return [x, 0, z]; });
  return r;
}

// ---------- ४. जंगल ----------
export const FOREST = {
  branch: 14, roots: [23, 26], rock: [34, 40], slide: [40, 47], arena1: 55, arena2: 70, boss: 89, exit: 106,
  checkpoints: [[-8, 0], [18, 0], [31, 0], [49, 0], [63, 0], [80, 0]],
};
function forest(scene) {
  const r = region('forest', scene), m = materials(), G = r.group;
  r.day = .3; r.storm = .2; r.fog = .015; r.ambient = 1.55; r.sunBoost = 1.25; r.bounds = rect(-12, 108, -7.5, 7.5);
  r.height = (x, z) => {
    const bump = Math.sin(x * .31) * Math.sin(z * .42) * .1;
    if (x < 34) return bump;
    if (x < 40) return 1.4;
    if (x < 47) return 1.4 - (x - 40) / 7 * 3.6;
    return -2.2 + bump;
  };
  terrain(G, -30, 34, -30, 30, r.height, new THREE.MeshStandardMaterial({ color: '#4a4a2a', roughness: 1 }));
  terrain(G, 40, 130, -30, 30, r.height, new THREE.MeshStandardMaterial({ color: '#45442a', roughness: 1 }), .8);
  crag(G, 34, 40, -14, 14, -3, 1.4, .7);
  const path = mesh(box(46, .03, 2.6), m.dirt, 10, .09, 0, G); path.castShadow = false;
  const spots = [];
  for (let x = -26; x < 126; x += 2.6) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = s * (8.3 + i * 4.2 + rnd(-1, 1.6)), xx = x + rnd(-1.2, 1.2);
    spots.push([xx, r.height(xx, z), z, rnd(5, 10)]);
  }
  grove(G, spots);
  for (const s of [-1, 1]) for (let x = -12; x < 110; x += 6) {
    const xx = x + rnd(-2, 2), z = s * rnd(7.9, 9.2);
    crag(G, xx, xx + rnd(1, 2.4), z - .7, z + .7, r.height(xx, z) - 1, r.height(xx, z) + rnd(.5, 1.6), .55);
  }
  tufts(G, 2600, () => { const x = rnd(-24, 118), z = rnd(1.6, 12) * (rnd() < .5 ? -1 : 1); return [x, r.height(x, z), z]; }, '#4f6a2e');
  // वाकून जाण्यासारखी पडलेली फांदी
  mesh(cyl(.42, .56, 17, 10), m.bark, FOREST.branch, 1.62, 0, G).rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) mesh(cyl(.05, .09, rnd(.8, 1.5), 6), m.bark, FOREST.branch + rnd(-.4, .4), 2.25, rnd(-6, 6), G).rotation.set(rnd(-.7, .7), 0, rnd(-.7, .7));
  r.solid(FOREST.branch, 0, 1.1, 16, 1.12, 3);
  // उडी मारायची मुळे
  for (const x of FOREST.roots) {
    const pts = []; for (let i = 0; i <= 16; i++) { const z = -8 + i; pts.push(V(x + Math.sin(i * 1.7) * .22, .3 + Math.sin(i * 2.3) * .09, z)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .26, 8), m.bark, 0, 0, 0, G);
    r.solid(x, 0, .5, 16, -.5, .58);
  }
  // गडद धुक्याचे पट्टे
  const mist = new THREE.MeshBasicMaterial({ color: '#1b1430', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
  for (const x of [52, 68, 84, 100]) for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(9, 4), mist, x, 0, s * 8.4, G); p.castShadow = false; r.updates.push((t) => (p.position.y = -.6 + Math.sin(t * .6 + x) * .4)); }
  // राक्षसावर पडणारी सुटी फांदी
  r.limb = new THREE.Group(); r.limb.position.set(FOREST.boss + 2, 6.5, 0); G.add(r.limb);
  mesh(cyl(.3, .42, 5.5, 10), m.bark, 0, 0, 0, r.limb).rotation.x = Math.PI / 2;
  for (let i = 0; i < 26; i++) mesh(new THREE.PlaneGeometry(1.3, 1.3), m.leaf, rnd(-.8, .8), rnd(0, .8), rnd(-2.6, 2.6), r.limb).rotation.set(rnd(-1, 1), rnd(0, 6), 0);
  r.limb.visible = false;
  return r;
}

// ---------- ५. तालीम ----------
export const AKHADA = {
  marks: [[-5, -3], [-2, -6], [2.5, -5], [5, -1.5]], bags: { x: -10, z: 7 }, drop: { x: 9, z: 7 }, mudgar: { x: -8, z: -5 }, ring: { x: 0, z: 1 }, ustaad: { x: 8, z: -5 }, shrine: { x: 0, z: -12.4 },
};
function akhada(scene) {
  const r = region('akhada', scene), m = materials(), G = r.group;
  r.day = .14; r.fog = .005; r.bounds = rect(-13.4, 13.4, -12, 13);
  const ground = mesh(box(70, .2, 70), m.dirt, 0, -.11, 0, G); ground.castShadow = false;
  const pit = mesh(cyl(5.4, 5.4, .06, 48), m.sand, AKHADA.ring.x, .02, AKHADA.ring.z, G); pit.castShadow = false;
  mesh(new THREE.TorusGeometry(5.45, .16, 8, 64), m.floor, AKHADA.ring.x, .08, AKHADA.ring.z, G).rotation.x = Math.PI / 2;
  for (const [x, z, w, d] of [[0, -13.6, 29, .9], [-14.4, 0, .9, 28], [14.4, 0, .9, 28], [-8.6, 14, 12, .9], [8.6, 14, 12, .9]]) {
    mesh(box(w, 2.6, d), m.lime, x, 1.3, z, G); mesh(box(w + .3, .24, d + .3), m.floor, x, 2.7, z, G); r.solid(x, z, w, d, 0, 2.7);
  }
  // छप्पर आणि खांब
  for (const x of [-11, -5.5, 5.5, 11]) { mesh(cyl(.17, .2, 3.4), m.wood, x, 1.7, -9, G); r.solid(x, -9, .4, .4, 0, 3.4); }
  const roof = mesh(box(25, .2, 5.6), m.thatch, 0, 3.75, -11.2, G); roof.rotation.x = .12;
  // मारुतीचं देवळीतलं आसन (साधा पाषाण, शेंदूर, ध्वज)
  mesh(box(2.4, .5, .8), m.floor, 0, .25, -12.7, G); mesh(box(1.5, 1.9, .25), m.floor, 0, 1.45, -13, G);
  const idol = mesh(new THREE.SphereGeometry(.45, 20, 16), new THREE.MeshStandardMaterial({ color: '#e4551b', roughness: .75 }), 0, 1.15, -12.82, G); idol.scale.set(.85, 1.45, .4);
  mesh(new THREE.ConeGeometry(.3, .4, 8), m.brass, 0, 2.02, -12.8, G);
  r.solid(0, -12.7, 2.4, .9, 0, 2);
  lampPost(r, -1.8, -12, 0, true); lampPost(r, 1.8, -12, 0, true);
  mesh(cyl(.06, .08, 7, 8), m.wood, -12.6, 3.5, -11.8, G);
  const flag = mesh(new THREE.ConeGeometry(.55, 1.7, 3), m.saffron, -11.75, 6.55, -11.8, G); flag.rotation.z = -Math.PI / 2; flag.scale.z = .08;
  r.updates.push((t) => (flag.rotation.y = Math.sin(t * 2.4) * .25));
  // मुद्गल, वाळूच्या गोण्या, नाल
  for (let i = 0; i < 4; i++) {
    const x = -10.6 + i * .75, mu = new THREE.Group(); mu.position.set(x, 0, -5.6); G.add(mu);
    mesh(new THREE.LatheGeometry([[0, 0], [.2, .02], [.23, .12], [.12, .55], [.055, .68], [.045, .92], [.07, .96], [0, .99]].map(([a, b]) => new THREE.Vector2(a, b)), 20), m.wood, 0, 0, 0, mu);
    mesh(new THREE.TorusGeometry(.2, .018, 6, 24), m.brass, 0, .15, 0, mu).rotation.x = Math.PI / 2;
  }
  r.solid(-9.5, -5.6, 3, .6, 0, 1);
  r.sacks = [0, 1, 2].map((i) => { const s = mesh(new THREE.CapsuleGeometry(.24, .4, 6, 12), m.thatch, AKHADA.bags.x + i * .7, .25, AKHADA.bags.z + 1, G); s.rotation.z = Math.PI / 2; return s; });
  const plank = mesh(box(17, .12, .7), m.wood, -.5, .06, AKHADA.bags.z, G); plank.castShadow = false;
  for (const [x, z] of [[11, 2], [11.8, 2.8], [10.6, 3.2]]) mesh(new THREE.TorusGeometry(.32, .13, 8, 20), m.floor, x, .15, z, G).rotation.x = Math.PI / 2;
  // सरावाचा पुतळा
  const d = new THREE.Group(); d.position.set(5.6, 0, 5.5); G.add(d);
  mesh(cyl(.09, .12, 1.5, 8), m.wood, 0, .75, 0, d); mesh(new THREE.CapsuleGeometry(.3, .5, 6, 14), m.thatch, 0, 1.3, 0, d); mesh(box(1.2, .1, .1), m.wood, 0, 1.45, 0, d);
  r.dummy = d; r.solid(5.6, 5.5, .6, .6, 0, 1.8);
  r.marks = AKHADA.marks.map(([x, z]) => { const t = mesh(new THREE.TorusGeometry(.42, .07, 8, 32), new THREE.MeshBasicMaterial({ color: '#fff2c8' }), x, .09, z, G); t.rotation.x = Math.PI / 2; t.visible = false; return t; });
  grove(G, [...Array(34)].map((_, i) => { const a = i / 34 * 6.28; return [Math.cos(a) * rnd(19, 30), 0, Math.sin(a) * rnd(19, 30), rnd(5, 9)]; }));
  return r;
}

export function buildRegions(scene) {
  const all = [hub(scene), home(scene), hill(scene), forest(scene), akhada(scene)];
  return Object.fromEntries(all.map((r) => [r.id, r]));
}
