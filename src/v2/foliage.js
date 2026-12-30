// झाडी: फांद्यांची खरी झाडं, वड, नेचे, झुडपं, ओंडके आणि खेळाडूबरोबर फिरणारं गवत.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { texture, relief } from '../textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 977;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const UP = V(0, 1, 0);

// ---------- पोत ----------
function barkCanvas() {
  const c = canvas(256, 512), g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 420; i++) {
    const x = rnd(0, 256), y = rnd(-60, 512), len = rnd(30, 150), dark = rnd() < .55;
    g.strokeStyle = dark ? `rgba(20,20,20,${rnd(.35, .8)})` : `rgba(230,230,230,${rnd(.15, .5)})`;
    g.lineWidth = rnd(1.5, dark ? 7 : 5);
    for (const off of [0, -256, 256]) { g.beginPath(); g.moveTo(x + off, y); g.bezierCurveTo(x + off + rnd(-9, 9), y + len * .33, x + off + rnd(-9, 9), y + len * .66, x + off + rnd(-6, 6), y + len); g.stroke(); }
  }
  return c;
}
// पानांचा गुच्छ: काड्या आणि शिरा असलेली पानं
function leafCanvas(hue, len, wide, count, light = 30) {
  const c = canvas(512), g = c.getContext('2d');
  const twigs = [...Array(9)].map((_, i) => { const a = i / 9 * 6.28 + rnd(-.3, .3), r = rnd(120, 215); return [256 + Math.cos(a) * r, 256 + Math.sin(a) * r]; });
  g.strokeStyle = '#3d2a17'; g.lineWidth = 5;
  for (const [x, y] of twigs) { g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + (x - 256) * .5 + rnd(-30, 30), 256 + (y - 256) * .5 + rnd(-30, 30), x, y); g.stroke(); }
  for (let i = 0; i < count; i++) {
    const [tx, ty] = twigs[i % 9], t = rnd(.18, 1.04), x = 256 + (tx - 256) * t + rnd(-26, 26), y = 256 + (ty - 256) * t + rnd(-26, 26);
    const a = Math.atan2(ty - 256, tx - 256) + rnd(-1.5, 1.5), L = len * rnd(.75, 1.2), W = wide * rnd(.8, 1.2), l = light + rnd(-9, 14) + (i / count) * 8;
    g.save(); g.translate(x, y); g.rotate(a);
    const grad = g.createLinearGradient(0, -W, 0, W); grad.addColorStop(0, `hsl(${hue + rnd(-8, 10)},48%,${l + 7}%)`); grad.addColorStop(1, `hsl(${hue + rnd(-8, 8)},52%,${l - 8}%)`);
    g.fillStyle = grad; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(-L * .1, -W, L / 2, 0); g.quadraticCurveTo(-L * .1, W, -L / 2, 0); g.fill();
    g.strokeStyle = `hsla(${hue - 6},45%,${l + 20}%,.65)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L * .42, 0); g.stroke();
    g.restore();
  }
  return c;
}
function frondCanvas() {   // नेच्याचं एक पान
  const c = canvas(128, 512), g = c.getContext('2d');
  g.strokeStyle = '#4d6b23'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 12); g.stroke();
  for (let y = 490; y > 26; y -= 15) {
    const k = Math.sin((y / 512) * Math.PI * .92 + .12), L = 8 + 56 * k;
    for (const s of [-1, 1]) {
      g.save(); g.translate(64, y); g.rotate(s * -.42); g.fillStyle = `hsl(${88 + rnd(-8, 12)},50%,${26 + rnd(-5, 14)}%)`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * L * .5, -10, s * L, -2); g.quadraticCurveTo(s * L * .5, 7, 0, 4); g.fill(); g.restore();
    }
  }
  return c;
}
const tex = (c) => { const t = texture(c, true, false); t.anisotropy = 8; return t; };

let MATS = null;
export function foliageMaterials() {
  if (MATS) return MATS;
  const bark = (color, strength = 3.4) => { const r = relief(barkCanvas(), color, { strength, mottle: .5, lichen: .004 }); r.map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: r.map, normalMap: r.normalMap, roughness: .95 }); };
  // पानं: दोन्ही बाजूंना छत्रीसारखा मऊ प्रकाश
  const leaf = (map, color = '#ffffff') => {
    const m = new THREE.MeshStandardMaterial({ map, color, alphaTest: .42, side: THREE.DoubleSide, roughness: .72, emissive: '#111c06' });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (length(vViewPosition) < 1.9) discard;'); };   // कॅमेऱ्यासमोरचं पान दृश्य झाकू नये
    m.customProgramCacheKey = () => 'leafcard';
    return m;
  };
  MATS = {
    bark: bark('#6b5443'), paleBark: bark('#8a7460', 2.6), deadBark: bark('#2b2224', 4),
    teak: leaf(tex(leafCanvas(92, 96, 34, 170, 27))), neem: leaf(tex(leafCanvas(84, 62, 17, 330, 29))), banyan: leaf(tex(leafCanvas(108, 66, 27, 260, 23))),
    shrub: leaf(tex(leafCanvas(76, 58, 22, 240, 31))), fern: leaf(tex(frondCanvas())),
    moss: new THREE.MeshStandardMaterial({ color: '#43522a', roughness: 1 }),
  };
  return MATS;
}

// ---------- लाकूड: निमुळत्या, वळणदार फांद्या ----------
function limb(points, r0, r1, sides = 6, steps = 5) {
  const curve = new THREE.CatmullRomCurve3(points), len = curve.getLength(), pos = [], nor = [], uv = [], idx = [];
  let side = V(1, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t), r = THREE.MathUtils.lerp(r0, r1, t) * (i === 0 && r0 > .2 ? 1.35 : 1);
    side = side.sub(d.clone().multiplyScalar(side.dot(d))).normalize();
    const other = d.clone().cross(side);
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2, wob = 1 + Math.sin(a * 3 + t * 7) * .09, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      pos.push(p.x + n.x * r * wob, p.y + n.y * r * wob, p.z + n.z * r * wob); nor.push(n.x, n.y, n.z);
      uv.push(j / sides * Math.max(1, Math.round(r0 * 6)), t * len / 2.6);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) { const a = i * row + j; idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// पानांचा पत्ता; प्रकाशासाठी normal छत्रीच्या केंद्रापासून बाहेर
function card(at, size, centre, out) {
  const g = new THREE.PlaneGeometry(size, size);
  g.applyMatrix4(new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-1.3, 1.3), rnd(0, 6.3), rnd(-.9, .9))), V(1, 1, 1)));
  const p = g.attributes.position, n = g.attributes.normal, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(centre).normalize().addScaledVector(UP, .45).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  out.push(g);
}
const jit = (v, k) => V(v.x + rnd(-k, k), v.y + rnd(-k, k), v.z + rnd(-k, k));

// प्रत्येक जात सुमारे १० मीटर उंच बनवली जाते
function makeTree(kind) {
  const wood = [], leaves = [], far = [], farWood = [];
  const branch = (from, to, r0, r1, lift = .6, sides = 5) => {
    const mid = from.clone().lerp(to, .5); mid.y += lift;
    wood.push(limb([from, jit(mid, .35), to], r0, r1, sides, 4));
  };
  const clump = (at, radius, n, size, centre) => { for (let i = 0; i < n; i++) card(jit(at, radius), size * rnd(.8, 1.2), centre, leaves); };
  if (kind === 'tall') {
    const pts = [V(), V(rnd(-.15, .15), 3, rnd(-.15, .15)), V(rnd(-.3, .3), 6.5, rnd(-.3, .3)), V(rnd(-.3, .3), 9.6, rnd(-.3, .3))];
    wood.push(limb(pts, .34, .07, 8, 9)); farWood.push(limb(pts, .36, .08, 5, 3));
    const centre = V(0, 7, 0), curve = new THREE.CatmullRomCurve3(pts);
    for (let i = 0; i < 11; i++) {
      const t = .44 + i / 11 * .55, p = curve.getPoint(t), a = i * 2.4 + rnd(-.3, .3), L = rnd(1.5, 3.1) * (1.25 - t * .55);
      const end = V(p.x + Math.cos(a) * L, p.y + rnd(.35, 1.2), p.z + Math.sin(a) * L);
      branch(p, end, .11, .03, .3); clump(end, .55, 6, 1.55, centre); clump(p.clone().lerp(end, .55), .45, 3, 1.25, centre);
    }
    clump(V(0, 9.8, 0), .8, 9, 1.6, centre);
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.3), r = rnd(0, 2.1); card(V(Math.cos(a) * r, rnd(5.2, 10), Math.sin(a) * r), 3.1, centre, far); }
  } else if (kind === 'broad') {
    const fork = V(rnd(-.2, .2), 3.1, rnd(-.2, .2));
    wood.push(limb([V(), V(rnd(-.2, .2), 1.6, rnd(-.2, .2)), fork], .46, .3, 9, 5)); farWood.push(limb([V(), fork], .46, .3, 5, 2));
    const centre = V(0, 6, 0);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.28 + rnd(-.4, .4), r = rnd(2.2, 3.6), end = V(Math.cos(a) * r, rnd(6, 8.6), Math.sin(a) * r);
      branch(fork, end, .24, .05, .9, 6); farWood.push(limb([fork, end], .2, .05, 4, 1)); clump(end, .9, 11, 1.7, centre);
      for (let k = 0; k < 2; k++) { const s = fork.clone().lerp(end, rnd(.45, .8)), e = jit(end, 1.6); branch(s, e, .09, .025, .4); clump(e, .7, 7, 1.5, centre); }
    }
    clump(V(0, 8.6, 0), 1.3, 14, 1.8, centre);
    for (let i = 0; i < 18; i++) { const a = rnd(0, 6.3), r = rnd(0, 3.6); card(V(Math.cos(a) * r, rnd(4.8, 9), Math.sin(a) * r), 3.3, centre, far); }
  } else if (kind === 'banyan') {
    const fork = V(0, 3.2, 0), centre = V(0, 5.5, 0);
    wood.push(limb([V(), V(.15, 1.7, -.1), fork], 1.05, .75, 11, 6)); farWood.push(limb([V(), fork], 1.05, .75, 6, 2));
    for (let i = 0; i < 6; i++) {   // आधारमुळं
      const a = i / 6 * 6.28 + rnd(-.3, .3);
      wood.push(limb([V(Math.cos(a) * .45, 2.2, Math.sin(a) * .45), V(Math.cos(a) * 1.15, .55, Math.sin(a) * 1.15), V(Math.cos(a) * 2.2, -.1, Math.sin(a) * 2.2)], .3, .07, 6, 6));
    }
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 6.28 + rnd(-.3, .3), r = rnd(4, 6.2), end = V(Math.cos(a) * r, rnd(5.2, 6.6), Math.sin(a) * r);
      branch(fork, end, .42, .08, 1.3, 7); farWood.push(limb([fork, end], .34, .1, 4, 1));
      clump(end, 1.1, 14, 1.8, centre); clump(fork.clone().lerp(end, .62).add(V(0, 1.6, 0)), 1, 10, 1.8, centre);
      for (let k = 0; k < 3; k++) {   // पारंब्या
        const s = fork.clone().lerp(end, rnd(.45, .92)); s.y += .45;
        wood.push(limb([s, V(s.x + rnd(-.2, .2), s.y * .5, s.z + rnd(-.2, .2)), V(s.x + rnd(-.3, .3), k === 0 && i % 2 ? -.1 : rnd(.8, 2.6), s.z + rnd(-.3, .3))], rnd(.035, .09), .012, 4, 5));
      }
    }
    clump(V(0, 7.6, 0), 1.8, 22, 1.9, centre);
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.3), r = rnd(0, 5.6); card(V(Math.cos(a) * r, rnd(4.6, 7.8), Math.sin(a) * r), 3.4, centre, far); }
  } else {   // वाळलेलं, पिळवटलेलं
    const grow = (from, dir, len, r, depth) => {
      const to = from.clone().addScaledVector(dir, len), mid = from.clone().lerp(to, .5).add(V(rnd(-.7, .7), rnd(-.3, .5), rnd(-.7, .7)).multiplyScalar(len * .28));
      wood.push(limb([from, mid, to], r, r * .5, depth > 2 ? 7 : 4, 4));
      if (depth > 2) farWood.push(limb([from, mid, to], r, r * .5, 4, 2));
      if (depth > 0) for (let i = 0; i < (depth > 2 ? 3 : 2); i++) grow(i ? from.clone().lerp(to, rnd(.5, .95)) : to, V(dir.x + rnd(-1, 1), dir.y * .5 + rnd(-.1, .9), dir.z + rnd(-1, 1)).normalize(), len * rnd(.55, .75), r * .5, depth - 1);
    };
    grow(V(), V(rnd(-.2, .2), 1, rnd(-.2, .2)).normalize(), 4.2, .5, 3);
  }
  const merge = (list) => (list.length ? mergeGeometries(list) : null);
  return { wood: merge(wood), leaves: merge(leaves), farWood: merge(farWood), far: merge(far) };
}
const LIBRARY = {};
const template = (kind, v) => (LIBRARY[kind + v] ||= makeTree(kind));
const LOOK = { tall: ['bark', 'teak', 2], broad: ['paleBark', 'neem', 3], banyan: ['bark', 'banyan', 2], dead: ['deadBark', null, 3] };

// झाडं लावणे. list: [x, y, z, उंची, जात]. तुकड्यांत; लांबची तुकडी साधी होते.
const SECTOR = 64, lods = [];
export function grove(parent, list) {
  const m = foliageMaterials(), groups = new Map();
  for (const [x, y, z, h, kind = 'broad'] of list) {
    const sx = Math.floor(x / SECTOR), sz = Math.floor(z / SECTOR), v = Math.abs(sx * 7 + sz * 13) % LOOK[kind][2], key = `${kind}|${v}|${sx}|${sz}`;
    (groups.get(key) || groups.set(key, []).get(key)).push([x, y, z, h]);
  }
  const q = new THREE.Quaternion(), e = new THREE.Euler(), mat = new THREE.Matrix4(), col = new THREE.Color();
  for (const [key, spots] of groups) {
    const [kind, v] = key.split('|'), t = template(kind, +v), [barkName, leafName] = LOOK[kind];
    const matrices = spots.map(([x, y, z, h]) => new THREE.Matrix4().compose(V(x, y - .12, z), q.setFromEuler(e.set(rnd(-.04, .04), rnd(0, 6.3), rnd(-.04, .04))), V(h / 10, h / 10, h / 10)));
    const tints = spots.map(() => col.setHSL(rnd(.17, .3), rnd(.1, .4), rnd(.62, .9)).clone());
    const make = (geo, material, tint, shadow) => {
      if (!geo) return null;
      const inst = new THREE.InstancedMesh(geo, material, spots.length);
      matrices.forEach((mm, i) => { inst.setMatrixAt(i, mm); if (tint) inst.setColorAt(i, tints[i]); });
      inst.castShadow = shadow; inst.receiveShadow = true; inst.computeBoundingSphere(); parent.add(inst);
      return inst;
    };
    const near = [make(t.wood, m[barkName], false, true), leafName && make(t.leaves, m[leafName], true, true)].filter(Boolean);
    const distant = [make(t.farWood, m[barkName], false, false), leafName && make(t.far, m[leafName], true, false)].filter(Boolean);
    distant.forEach((o) => (o.visible = false));
    const c = spots.reduce((s, [x, , z]) => (s.x += x / spots.length, s.z += z / spots.length, s), { x: 0, z: 0 });
    if (distant.length) lods.push({ near, distant, x: c.x, z: c.z });
  }
}
export function updateLOD(camera, range = 90, shadows = true) {
  for (const l of lods) {
    const d = Math.hypot(l.x - camera.position.x, l.z - camera.position.z), far = d > range;
    const cast = shadows && d < 75;
    if (cast !== l.cast) { l.cast = cast; for (const o of l.near) o.castShadow = cast; }
    if (far === l.far) continue;
    l.far = far; for (const o of l.near) o.visible = !far; for (const o of l.distant) o.visible = far;
  }
}

// ---------- खालची झाडी ----------
function fernGeo() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.PlaneGeometry(.34, 1.3, 1, 5); g.translate(0, .65, 0);
    const p = g.attributes.position, lean = rnd(.55, 1.05);
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 1.3; p.setXYZ(k, p.getX(k) * (1 - t * .15), Math.sin(t * 2.1) * .78 * (1.45 - lean), t * 1.15 * lean); }
    g.rotateY(i / 9 * 6.28 + rnd(-.3, .3)); g.computeVertexNormals();
    const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, n.getX(k) * .3, 1, n.getZ(k) * .3);
    parts.push(g);
  }
  return mergeGeometries(parts);
}
function bushGeo() {
  const parts = [], c = V(0, .2, 0);
  for (let i = 0; i < 16; i++) { const a = rnd(0, 6.3), r = Math.sqrt(rnd()) * .8; card(V(Math.cos(a) * r, rnd(.25, 1.1) - r * .25, Math.sin(a) * r), rnd(.65, 1), c, parts); }
  return mergeGeometries(parts);
}
// spots: [x, y, z, आकार]
export function scatter(parent, kind, spots) {
  if (!spots.length) return;
  const m = foliageMaterials(), geo = (LIBRARY['u' + kind] ||= kind === 'fern' ? fernGeo() : bushGeo()), groups = new Map();
  for (const s of spots) { const k = `${Math.floor(s[0] / SECTOR)}|${Math.floor(s[2] / SECTOR)}`; (groups.get(k) || groups.set(k, []).get(k)).push(s); }
  const q = new THREE.Quaternion(), mat = new THREE.Matrix4(), col = new THREE.Color();
  for (const list of groups.values()) {
    const inst = new THREE.InstancedMesh(geo, m[kind === 'fern' ? 'fern' : 'shrub'], list.length);
    list.forEach(([x, y, z, s = 1], i) => { inst.setMatrixAt(i, mat.compose(V(x, y - .05, z), q.setFromAxisAngle(UP, rnd(0, 6.3)), V(s, s * rnd(.8, 1.25), s))); inst.setColorAt(i, col.setHSL(rnd(.17, .3), rnd(.15, .45), rnd(.6, .85))); });
    inst.receiveShadow = true; inst.castShadow = kind !== 'fern'; inst.computeBoundingSphere(); parent.add(inst);
  }
}
export function fallenLog(parent, x, y, z, len, r, a) {
  const m = foliageMaterials(), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = a; parent.add(g);
  // ओंडका, फांद्या आणि शेवाळ मिळून फक्त तीन mesh: प्रत्येक तुकडा वेगळा काढला तर खेळ जड होतो
  const wood = [limb([V(-len / 2, r * .8, 0), V(0, r * .62, rnd(-.2, .2)), V(len / 2, r * .75, 0)], r, r * .8, 10, 8)], caps = [], moss = [];
  for (let i = 0; i < 3; i++) wood.push(limb([V(rnd(-len / 2, len / 2), r, 0), V(rnd(-len / 2, len / 2), r + rnd(.4, 1), rnd(-.8, .8))], r * .28, .02, 5, 2));
  for (const end of [-1, 1]) caps.push(new THREE.CircleGeometry(r * (end < 0 ? 1 : .8), 10).rotateY(end * Math.PI / 2).translate(end * len / 2, r * (end < 0 ? .8 : .75), 0));
  for (let i = 0; i < 9; i++) moss.push(new THREE.SphereGeometry(r * rnd(.3, .6), 7, 5).scale(1, .28, 1).translate(rnd(-len / 2, len / 2) * .9, r * 1.45, rnd(-.1, .1)));
  for (const [list, mat, cast] of [[wood, m.bark, true], [caps, m.deadBark, false], [moss, m.moss, false]]) {
    const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.castShadow = cast; mesh.receiveShadow = true; g.add(mesh);
  }

}

// ---------- गवत: खेळाडूभोवती फिरणारं ----------
const SPAN = 440, N = 1024;
export function createGrass(scene, { height, density, jungle, dead }) {
  // नकाशा-पोत: R दाटी, G जमिनीची उंची, B रान, A वाळलेलं
  const data = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat;
  const mask = canvas(N), g = mask.getContext('2d');
  g.scale(N / (SPAN * 2), N / (SPAN * 2)); g.translate(SPAN, SPAN); density(g);
  const px = g.getImageData(0, 0, N, N).data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SPAN + (i + .5) / N * SPAN * 2, z = -SPAN + (j + .5) / N * SPAN * 2, k = (j * N + i) * 4;
    data[k] = half(px[k] / 255); data[k + 1] = half(height(x, z)); data[k + 2] = half(jungle(x, z)); data[k + 3] = half(dead(x, z));
  }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;

  // एक जुडी: ७ वाकलेली पाती
  const pos = [], idx = [];
  for (let b = 0; b < 7; b++) {
    const a = b * 2.4, cx = Math.cos(a) * rnd(.02, .14), cz = Math.sin(a) * rnd(.02, .14), w = rnd(.012, .022), h = rnd(.17, .36), lx = Math.cos(a) * rnd(.02, .14), lz = Math.sin(a) * rnd(.02, .14), sx = -Math.sin(a) * w, sz = Math.cos(a) * w, base = pos.length / 3;
    pos.push(cx - sx, 0, cz - sz, cx + sx, 0, cz + sz, cx - sx * .65 + lx * .35, h * .6, cz - sz * .65 + lz * .35, cx + sx * .65 + lx * .35, h * .6, cz + sz * .65 + lz * .35, cx + lx, h, cz + lz);
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const uniforms = { gMap: { value: map }, gCentre: { value: new THREE.Vector2() }, gTime: { value: 0 }, gSpan: { value: 48 }, gHero: { value: new THREE.Vector3() } };
  const material = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, envMapIntensity: .5 });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = `uniform sampler2D gMap; uniform vec2 gCentre; uniform float gTime, gSpan; uniform vec3 gHero; attribute vec2 aOffset; attribute vec4 aRand; varying vec3 vBlade;\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(sin(aRand.z*6.28)*.35, 1., cos(aRand.z*6.28)*.35));')
      .replace('#include <begin_vertex>', `
      vec2 at = mod(aOffset - gCentre + gSpan*.5, gSpan) - gSpan*.5 + gCentre;
      vec4 m = texture2D(gMap, (at + ${SPAN}.0) / ${SPAN * 2}.0);
      float fade = 1. - smoothstep(gSpan*.34, gSpan*.49, length(at - gCentre));
      float size = fade * step(aRand.x, m.r - m.a*.45) * (.65 + .8*aRand.y) * (1. + m.b*.9*step(.6, aRand.w));
      float ang = aRand.z*6.28, c = cos(ang), sn = sin(ang);
      vec3 p = vec3(position.x*c - position.z*sn, position.y, position.x*sn + position.z*c) * size;
      float t = clamp(position.y/.3, 0., 1.);
      float wind = sin(gTime*1.7 + at.x*.35 + at.y*.27) * .06 + sin(gTime*3.9 + at.x*1.3) * .022;
      p.x += wind*t*t*size; p.z += wind*.6*t*t*size;
      vec2 away = at - gHero.xz; float near = 1. - smoothstep(.25, 1., length(away));
      p.xz += normalize(away + .001) * near * t * .28; p.y *= 1. - near*.45;
      vec3 transformed = vec3(at.x, m.g - .03, at.y) + p;
      vec3 root = mix(vec3(.055,.085,.018), vec3(.02,.05,.014), m.b);
      vec3 tip = mix(mix(vec3(.30,.38,.075), vec3(.50,.40,.11), aRand.w*aRand.w), vec3(.10,.24,.05), m.b);
      root = mix(root, vec3(.03,.026,.022), m.a); tip = mix(tip, vec3(.12,.11,.085), m.a);
      vBlade = mix(root, tip, t) * (.82 + .36*aRand.y);`);
    s.fragmentShader = 'varying vec3 vBlade;\n' + s.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vBlade;');
  };
  material.customProgramCacheKey = () => 'grassfield';
  let mesh = null;
  function build(quality) {
    const [side, span] = quality === 'high' ? [170, 52] : quality === 'medium' ? [120, 40] : [64, 24];
    const geo = new THREE.InstancedBufferGeometry();
    geo.setIndex(idx); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const off = new Float32Array(side * side * 2), rand = new Float32Array(side * side * 4);
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const k = j * side + i; off.set([(i + rnd()) / side * span, (j + rnd()) / side * span], k * 2); rand.set([rnd(), rnd(), rnd(), rnd()], k * 4); }
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 2)); geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rand, 4));
    geo.instanceCount = side * side; uniforms.gSpan.value = span;
    if (mesh) { mesh.geometry.dispose(); mesh.geometry = geo; return; }
    mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
  }
  return {
    build,
    update(t, camera, hero, visible) {
      if (!mesh) return;
      mesh.visible = visible; uniforms.gTime.value = t; uniforms.gHero.value.copy(hero);
      // पट्टा कॅमेरा ज्या दिशेला पाहतो तिकडे थोडा पुढे
      const d = camera.getWorldDirection(V()), k = uniforms.gSpan.value * .24;
      uniforms.gCentre.value.set(camera.position.x + d.x * k, camera.position.z + d.z * k);
    },
  };
}
