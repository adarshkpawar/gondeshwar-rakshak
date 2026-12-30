// सिन्नरचा विस्तीर्ण परिसर: मंदिर-गावाभोवती डोंगर, जंगल, बारव, शेतं, वाडा आणि बारा वेशी.
// ही काल्पनिक खेळभूमी आहे; सर्वेक्षण केलेला खरा नकाशा नाही.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { architecture, colliders } from '../world.js';
import { lakeDepth, lakeGround } from '../lake.js';
import { planted } from '../flora.js';
import { level } from '../../tour/structure.js';
import { materials, mesh, box, crag, diya } from './regions.js';
import { grove, scatter, fallenLog } from './foliage.js';
import { oxBody } from './animals.js';
import { buildWada } from './wada.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { clamp, smoothstep } = THREE.MathUtils;
let seed = 4129;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const cyl = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);

export const EDGE = 405;   // शापाची सीमा
export const HILLS = [
  { x: -300, z: -90, r: 105, top: 17, h: 30, color: '#c3cf7c' },     // विष्णू डोंगर
  { x: 40, z: -300, r: 125, top: 34, h: 40, color: '#8d7a78' },      // धाग्या डोंगर
  { x: 250, z: 210, r: 90, top: 8, h: 18, color: '#cfc57e' },
  { x: -190, z: -270, r: 85, top: 6, h: 15, color: '#bcba78' },
  { x: 300, z: -120, r: 80, top: 6, h: 16, color: '#bcba78' },
];
export function hillY(x, z) {
  let y = 0;
  for (const h of HILLS) {
    const d = Math.hypot(x - h.x, z - h.z);
    if (d < h.r) y = Math.max(y, h.h * smoothstep((h.r - d) / (h.r - h.top), 0, 1));
  }
  return y;
}
export const worldHeight = (x, z) => level(x, z) + hillY(x, z);

// नाव, जागा, शोधण्याची त्रिज्या, प्रकार; lamp = विश्रांतीचा दीप (तिथे जलद प्रवास)
export const PLACES = [
  { id: 'temple', name: ['गोंदेश्वर मंदिर', 'Gondeshwar Temple'], x: 0, z: 0, r: 34, kind: 'temple', lamp: [29, 6], darshan: 'shiva' },
  { id: 'chowk', name: ['गाव चौक आणि बाजार', 'Village square'], x: 1.5, z: 54, r: 16, kind: 'village', lamp: [4, 51] },
  { id: 'home', name: ['आजीचं घर', "Aaji's house"], x: -12.5, z: 38, r: 7, kind: 'home' },
  { id: 'gate1', name: ['पहिली वेस', 'The first gate'], x: -42, z: 24, r: 9, kind: 'gate' },
  { id: 'stable', name: ['गोठा आणि पागा', 'Stables'], x: -66, z: 74, r: 14, kind: 'stable', lamp: [-60, 70] },
  { id: 'akhada', name: ['तालीम', 'The akhada'], x: -112, z: 92, r: 18, kind: 'akhada', lamp: [-101, 92], darshan: 'hanuman' },
  { id: 'barav', name: ['जुनी बारव', 'The old stepwell'], x: -96, z: -86, r: 17, kind: 'water', lamp: [-84, -77] },
  { id: 'aishwarya', name: ['ऐश्वर्य मंदिर', 'Aishwarya temple'], x: -176, z: 30, r: 20, kind: 'shrine', lamp: [-164, 36] },
  { id: 'farms', name: ['दक्षिणेची शेतं', 'Southern farms'], x: 10, z: 178, r: 45, kind: 'farm', lamp: [8, 150] },
  { id: 'forest', name: ['सावल्यांचं रान', 'The shadow wood'], x: -225, z: 195, r: 75, kind: 'forest', lamp: [-168, 150] },
  { id: 'vishnu', name: ['विष्णू डोंगर', 'Vishnu hill'], x: -300, z: -90, r: 26, kind: 'hill', lamp: [-290, -82], darshan: 'vishnu' },
  { id: 'tower', name: ['पूर्व बुरुज', 'The eastern watchtower'], x: 128, z: -176, r: 18, kind: 'tower', lamp: [120, -168] },
  { id: 'ruins', name: ['पैलतीरीचे अवशेष', 'Far-bank ruins'], x: 214, z: 44, r: 28, kind: 'ruin', lamp: [198, 52] },
  { id: 'wada', name: ['धाग्या डोंगर — शापित वाडा', 'Dhagya Dongar — the cursed wada'], x: 40, z: -300, r: 70, kind: 'wada' },
];
export const TOWER = { x: 128, z: -176, top: 17, base: [128, -171.6] };

export const GATES = [...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2; return { id: `G${String(i + 1).padStart(2, '0')}`, x: Math.cos(a) * 392, z: Math.sin(a) * 392, a }; });

export const ROADS = [
  [[-42, 24], [-60, 40], [-66, 66], [-100, 92], [-168, 150], [-225, 195], [-277, 277]],
  [[-42, 24], [-80, 22], [-130, 30], [-164, 36], [-230, 0], [-258, -50], [-295, -86], [-320, -100]],
  [[-42, 24], [-60, -20], [-84, -77], [-60, -150], [-20, -220], [20, -268], [40, -286]],
  [[-42, 24], [-30, 66], [-2, 92], [2, 130], [8, 150], [0, 240], [0, 392]],
  [[-20, -40], [30, -80], [80, -130], [120, -168], [180, -230], [196, -339]],
  [[80, -130], [190, -80], [210, -20], [198, 52], [200, 140], [170, 200], [277, 277]],
  [[-320, -100], [-392, 0]],
];
export const CAMPS = [
  { id: 'c1', x: -62, z: -152, foes: [['revenant', -3, 0], ['revenant', 3, 1], ['revenant', 0, -3]] },
  { id: 'c2', x: -214, z: -6, foes: [['revenant', -3, 2], ['revenant', 3, -2], ['revenant', 0, -4], ['revenant', 4, 3]] },
  { id: 'c3', x: -188, z: 172, foes: [['brute', 0, 0], ['revenant', 5, 2], ['revenant', -5, -2]] },
  { id: 'c4', x: 108, z: -112, foes: [['revenant', -3, 0], ['revenant', 3, 1], ['revenant', 0, -3]] },
  { id: 'c5', x: 196, z: 150, foes: [['brute', 0, 0], ['revenant', 4, 3], ['revenant', -4, 2], ['revenant', 0, -5]] },
  { id: 'c6', x: 6, z: 268, foes: [['revenant', -3, 0], ['revenant', 3, 1], ['revenant', 0, -3], ['revenant', 5, 4]] },
  { id: 'c7', x: 8, z: -236, foes: [['brute', 0, 0], ['brute', 6, 3], ['revenant', -5, 3], ['revenant', 0, -6]] },
];
// लपवलेले ताम्रपट — खेळासाठी रचलेली काल्पनिक नोंद
export const PLATES = [
  [-22, -34, 'रक्षक पहिला: "वेस बंद झाली तरी मन बंद होऊ देऊ नका."', 'First guardian: "When the gates close, do not let your heart close."'],
  [-103, -96, 'बारवेचं पाणी सगळ्यांचं; त्याला जात नाही, वेस नाही.', 'The water of the well belongs to all; it knows no caste and no gate.'],
  [-118, 104, 'गदा उचलण्याआधी श्वास उचलायला शिका.', 'Before you lift the mace, learn to lift your breath.'],
  [-187, 18, 'ज्याने दिवा लावला, तो अंधाराशी अर्धं युद्ध जिंकला.', 'Who lights a lamp has won half the war with darkness.'],
  [-258, 226, 'रानात आवाज दोनदा आला तर पहिल्यावर विश्वास ठेवू नका.', 'If a voice comes twice in the wood, do not trust the first.'],
  [-312, -74, 'डोंगर चढताना ओझं खाली ठेवलं, तर शिखर जवळ येतं.', 'Set your burden down on the climb and the summit comes nearer.'],
  [141, -188, 'पहारेकऱ्याची खूण: वाड्याकडे जाणारी वाट एकच नाही.', 'The watchman notes: there is more than one way to the wada.'],
  [226, 30, 'पैलतीरी एक मूळ राहिलं की झाड पुन्हा येतं.', 'Leave one root on the far bank and the tree returns.'],
  [44, 196, 'शेतकऱ्याची नोंद: पहिली पेंढी गावाच्या कोठाराला.', 'A farmer writes: the first sheaf goes to the village store.'],
  [-236, -196, 'माझा भाऊ सत्ता मागू लागला, तेव्हाच तो रक्षक राहिला नाही.', 'The day my brother asked for power, he stopped being a guardian.'],
  [268, 222, 'तीन मोहरा, चार मुकुट — एकट्याने काहीच उघडत नाही.', 'Three seals, four crowns — nothing opens for one alone.'],
  [70, -262, 'वाड्याच्या सावलीत जाण्याआधी घरी निरोप ठेवा.', 'Before you enter the shadow of the wada, leave word at home.'],
];

const nearRoad = (x, z, d) => ROADS.some((road) => road.some((p, i) => {
  if (!i) return false;
  const [ax, az] = road[i - 1], [bx, bz] = p, vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(x - ax - vx * t, z - az - vz * t) < d;
}));
const clear = (x, z) => Math.hypot(x, z) > 118 && lakeDepth(x, z) < -4 && !nearRoad(x, z, 6) && !PLACES.some((p) => p.id !== 'forest' && Math.hypot(x - p.x, z - p.z) < (p.kind === 'hill' ? 24 : p.r + 8)) && !CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 16);

// एकाच साहित्याचे ठोकळे एकत्र: कमी draw calls
function bake(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map(), gone = [], inv = group.matrixWorld.clone().invert();
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep || o.material.vertexColors) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if (o.material.userData.tile) {   // मोठ्या भिंतींवर पोत ताणला जाऊ नये
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
        else uv.setXY(i, (ax > az ? p.getZ(i) : p.getX(i)) / 3, p.getY(i) / 3);
      }
    }
    (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(g); gone.push(o);
  });
  for (const o of gone) o.removeFromParent();
  for (const [mat, list] of byMat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; group.add(m); }
}

export function buildOpenWorld(r) {
  const G = r.group, m = materials();
  const out = { lamps: {}, plates: [], villagers: [], sites: [], trees: [] };
  const site = (x, z) => { const g = new THREE.Group(); g.position.set(x, hillY(x, z), z); G.add(g); out.sites.push(g); return g; };
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: .95, ...extra });
  const textured = (color) => { const t = std(color, { map: m.lime.map, normalMap: m.lime.normalMap }); t.userData.tile = true; return t; };
  const stone = textured('#cfccc6'), darkStone = textured('#7a7076'), crop = std('#9a9b3a'), water = m.water;
  const wall = (g, x, z, w, d, h, mat = stone, cam = true) => {
    const wx = g.position.x + x, wz = g.position.z + z, y = g.position.y;
    mesh(box(w, h, d), mat, x, h / 2, z, g);
    r.solid(wx, wz, w, d, y - 1, y + h);
    if (cam && h > 2) r.camBlocks.push({ x1: wx - w / 2, x2: wx + w / 2, z1: wz - d / 2, z2: wz + d / 2, y1: y, y2: y + h });
  };
  const hut = (g, x, z, a = 0) => {
    const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = a; g.add(h);
    mesh(box(4, 2.3, 3.2), m.lime, 0, 1.15, 0, h); mesh(new THREE.ConeGeometry(3.4, 1.9, 4), m.thatch, 0, 3.2, 0, h).rotation.y = Math.PI / 4;
    mesh(box(1, 1.7, .1), m.dark, 0, .85, 1.62, h);
    const w = Math.abs(Math.cos(a)) * 4 + Math.abs(Math.sin(a)) * 3.2, d = Math.abs(Math.sin(a)) * 4 + Math.abs(Math.cos(a)) * 3.2;
    r.solid(g.position.x + x, g.position.z + z, w, d, g.position.y - 1, g.position.y + 2.4);
  };
  const shrine = (x, z, face, y) => {
    const mats = architecture.masonry(), B = architecture.Builder(mats), n = colliders.length, g = new THREE.Group(); G.add(g);
    architecture.smallShrine(B, x, z, face, y); B.finish(g);
    r.colliders.push(...colliders.splice(n));
  };
  const flag = (g, x, z, h = 7) => {
    mesh(cyl(.06, .08, h, 8), m.wood, x, h / 2, z, g);
    const f = mesh(new THREE.ConeGeometry(.55, 1.7, 3), m.saffron, x + .85, h - .4, z, g); f.rotation.z = -Math.PI / 2; f.scale.z = .08; f.userData.keep = true;
    r.updates.push((t) => (f.rotation.y = Math.sin(t * 2.4 + x) * .3));
  };

  // ---------- डोंगर ----------
  for (const h of HILLS) {
    const rings = 34, segs = 72, pos = [], col = [], uv = [], idx = [], base = new THREE.Color(h.color), rock = new THREE.Color('#c2a283'), c = new THREE.Color();
    for (let i = 0; i <= rings; i++) {
      const d = h.r * 1.01 * i / rings;
      for (let j = 0; j <= segs; j++) {
        const a = j / segs * Math.PI * 2, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, y = hillY(x, z);
        pos.push(x, y + .03 - (i === rings ? .12 : 0), z); uv.push(x / 9, z / 9);
        const steep = y > 1 && y < h.h - .5 ? .5 + .5 * Math.sin(y * 1.3 + x * .07) : 0;
        c.copy(base).lerp(rock, steep * .55).multiplyScalar(.9 + .2 * Math.sin(x * .21) * Math.sin(z * .17));
        col.push(c.r, c.g, c.b);
      }
    }
    const row = segs + 1;
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * row + j; idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const tile = m.grass.map.clone(); tile.repeat.set(1, 1); tile.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: tile, vertexColors: true, roughness: 1 });
    const hillMesh = new THREE.Mesh(geo, mat); hillMesh.receiveShadow = true; G.add(hillMesh);
  }

  // ---------- रस्ते ----------
  {
    const pos = [], idx = [], uv = [];
    for (const road of ROADS) {
      const curve = new THREE.CatmullRomCurve3(road.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), n = Math.ceil(curve.getLength() / 2.5), start = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const p = curve.getPoint(i / n), t = curve.getTangent(i / n), sx = -t.z, sz = t.x, w = 2.1 + Math.sin(i * .7) * .2;
        for (const s of [-1, 1]) { const x = p.x + sx * w * s, z = p.z + sz * w * s; pos.push(x, hillY(x, z) + .055, z); uv.push(x / 3, z / 3); }
        if (i) { const a = start + i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b39468', roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    road.receiveShadow = true; G.add(road);
  }

  // ---------- गोठा ----------
  {
    const g = site(-68, 76);
    for (const x of [-5, 0, 5]) for (const z of [-3, 3]) { mesh(cyl(.12, .15, 3, 8), m.wood, x, 1.5, z, g); r.solid(-68 + x, 76 + z, .3, .3, 0, 3); }
    mesh(box(11.6, .22, 7.4), m.thatch, 0, 3.15, 0, g).rotation.x = .1;
    for (let i = 0; i < 9; i++) mesh(cyl(.5, .6, .7, 10), m.thatch, rnd(-6, 6), .35, rnd(4, 6.5), g);
    for (const [x, z] of [[-3, 0], [3, .5]]) { const ox = new THREE.Group(); ox.position.set(x, 0, z); ox.rotation.y = x > 0 ? -.3 : .4; g.add(ox); oxBody(ox, m.dark, m.brass); }
    r.solid(-71, 76, 1.2, 2.4, 0, 1.6); r.solid(-65, 76.5, 1.2, 2.4, 0, 1.6);
  }
  // ---------- तालीम ----------
  {
    const g = site(-112, 92);
    for (const [x, z, w, d] of [[0, -13, 27, .9], [0, 13, 27, .9], [-13, 0, .9, 26], [13, -8, .9, 10], [13, 8, .9, 10]]) wall(g, x, z, w, d, 2.6, m.lime);
    mesh(cyl(5, 5, .08, 40), m.sand, 0, .04, 1, g);
    mesh(box(2.4, .5, .8), m.floor, 0, .25, -11, g); mesh(box(1.5, 1.9, .25), m.floor, 0, 1.45, -11.3, g);
    const idol = mesh(new THREE.SphereGeometry(.45, 18, 14), std('#e4551b'), 0, 1.15, -11.1, g); idol.scale.set(.85, 1.45, .4);
    for (let i = 0; i < 4; i++) mesh(cyl(.06, .22, .95, 12), m.wood, -10 + i * .8, .48, -5, g);
    flag(g, -11, -11, 8); hut(g, 8, -8.5, -.2);
  }
  // ---------- बारव ----------
  {
    const g = site(-96, -86);
    for (let k = 0; k < 3; k++) {
      const s = 11 - k * 1.6, h = .32 * (k + 1);
      for (const [x, z, w, d] of [[0, -s, s * 2 + .8, .8], [0, s, s * 2 + .8, .8], [-s, 0, .8, s * 2 - .8], [s, 0, .8, s * 2 - .8]]) { mesh(box(w, h, d), m.floor, x, h / 2, z, g); r.solid(-96 + x, -86 + z, w, d, -1, h); }
    }
    const pool = mesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), water, 0, .72, 0, g); pool.userData.keep = true; pool.castShadow = false;
    for (const x of [-12.5, 12.5]) for (const z of [-12.5, 12.5]) { wall(g, x, z, 1.8, 1.8, 2.2, m.floor); mesh(new THREE.ConeGeometry(1.5, 2.4, 8), stone, x, 3.4, z, g); }
  }
  // ---------- ऐश्वर्य मंदिर ----------
  {
    const g = site(-176, 30);
    shrine(-179, 30, 1, 0);
    mesh(box(14, .25, 12), m.floor, 1, .1, 0, g);
    for (const x of [2, 5.5]) for (const z of [-4, 4]) { mesh(cyl(.28, .36, 3.2, 10), stone, x, 1.8, z, g); r.solid(-176 + x, 30 + z, .7, .7, 0, 3.4); }
    mesh(box(6, .4, 10), stone, 3.75, 3.6, 0, g);
    flag(g, -8, -6, 9);
  }
  // ---------- शेतं ----------
  {
    const spots = [];
    for (let px = -90; px <= 110; px += 25) for (let pz = 120; pz <= 250; pz += 22) {
      if (Math.abs(px - 8) < 16 || rnd() < .18) continue;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) spots.push([px - 9 + i * 2.2 + rnd(-.4, .4), pz - 8 + j * 1.2 + rnd(-.3, .3)]);
      for (const s of [-1, 1]) { const g = site(px, pz); mesh(box(21, .3, .5), m.soil, 0, .12, s * 9.4, g); mesh(box(.5, .3, 19), m.soil, s * 10.8, .12, 0, g); }
    }
    const blade = new THREE.ConeGeometry(.05, .8, 3).translate(0, .4, 0), geo = mergeGeometries([0, 1, 2, 3].map((i) => blade.clone().rotateZ((i - 1.5) * .22).rotateY(i * 1.6)));
    for (let k = 0; k < spots.length; k += 900) {   // तुकड्यांत, म्हणजे न दिसणारे वगळता येतात
      const part = spots.slice(k, k + 900), inst = new THREE.InstancedMesh(geo, crop, part.length), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
      part.forEach(([x, z], i) => { mat.compose(V(x, hillY(x, z), z), q.setFromAxisAngle(V(0, 1, 0), rnd(0, 6)), V(1, rnd(.7, 1.3), 1)); inst.setMatrixAt(i, mat); inst.setColorAt(i, col.setHSL(rnd(.12, .22), rnd(.45, .7), rnd(.45, .65))); });
      G.add(inst);
    }
    const g = site(8, 160);
    hut(g, -9, 0, .3); hut(g, 11, 6, -.4);
    mesh(new THREE.TorusGeometry(1.5, .35, 8, 24), stone, 9, .35, -8, g).rotation.x = Math.PI / 2; r.solid(17, 152, 3.4, 3.4, 0, .7);
    for (const s of [-1, 1]) mesh(cyl(.08, .1, 2.4), m.wood, 9 + s * 1.6, 1.2, -8, g); mesh(box(3.4, .12, .12), m.wood, 9, 2.4, -8, g);
  }
  // ---------- पूर्व बुरुज ----------
  {
    const g = site(TOWER.x, TOWER.z), h = TOWER.top;
    mesh(cyl(3.4, 4.4, h, 10), stone, 0, h / 2, 0, g);
    mesh(cyl(4.3, 3.6, .5, 10), m.floor, 0, h - .25, 0, g);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(box(.9, .9, .5), stone, Math.cos(a) * 3.9, h + .45, Math.sin(a) * 3.9, g).rotation.y = -a + Math.PI / 2; }
    for (let y = 1; y < h - .5; y += .8) mesh(box(1.1, .14, .3), m.wood, 0, y, 4.4 - y / h - .02, g);   // लाकडी पायऱ्या
    r.solid(TOWER.x, TOWER.z, 7.2, 7.2, -1, h);
    r.camBlocks.push({ x1: TOWER.x - 3.4, x2: TOWER.x + 3.4, z1: TOWER.z - 3.4, z2: TOWER.z + 3.4, y1: 0, y2: h - 1 });
    flag(g, 0, 0, h + 7);
  }
  // ---------- पैलतीरीचे अवशेष ----------
  {
    const g = site(214, 44);
    for (let i = 0; i < 26; i++) {
      const x = -14 + (i % 7) * 4.6 + rnd(-1, 1), z = -12 + Math.floor(i / 7) * 7 + rnd(-1.5, 1.5);
      if (i % 3 === 0) wall(g, x, z, rnd(2, 4), .8, rnd(.8, 2.6), stone, false);
      else { const h = rnd(1, 4.2); mesh(cyl(.35, .45, h, 10), stone, x, h / 2, z, g); r.solid(214 + x, 44 + z, .9, .9, -1, h); }
    }
    for (let i = 0; i < 18; i++) mesh(box(rnd(.4, 1.4), rnd(.2, .6), rnd(.4, 1.2)), stone, rnd(-18, 18), .2, rnd(-16, 16), g).rotation.set(rnd(-.3, .3), rnd(0, 3), rnd(-.3, .3));
    shrine(226, 44, -1, 0);
  }
  // ---------- विष्णू डोंगराचं शिखर ----------
  {
    const top = hillY(-300, -90), g = site(-300, -90);
    shrine(-308, -90, 1, top);
    mesh(cyl(12, 13, .3, 32), m.floor, 0, .05, 0, g);
    for (const z of [-5, 5]) { flag(g, -6, z, 8); mesh(cyl(.05, .09, 1.3), m.brass, 2, .65, z, g); diya(g, 2, 1.3, z).userData.keep = true; }
  }
  // ---------- शापित वाडा ----------
  {
    const top = hillY(40, -300);
    out.wadaFx = buildWada(r, { x: 40, z: -300, y: top, strike: (d) => out.onThunder?.(d) });
    out.wada = { x: 40, z: -300, r: 30, y: top };
  }
  // ---------- बारा वेशी ----------
  for (const gate of GATES) {
    const g = site(gate.x, gate.z); g.rotation.y = -gate.a - Math.PI / 2;
    for (const s of [-1, 1]) { mesh(box(3, 9, 3), stone, s * 5, 4.5, 0, g); mesh(new THREE.ConeGeometry(2.3, 2.6, 4), darkStone, s * 5, 10.3, 0, g).rotation.y = Math.PI / 4; }
    mesh(box(13, 1.6, 2.4), stone, 0, 8.4, 0, g); mesh(box(9, .4, 2.6), m.saffron, 0, 7.4, 0, g);
    const veil = mesh(new THREE.PlaneGeometry(7, 7.4), new THREE.MeshBasicMaterial({ color: '#6a2ab0', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }), 0, 3.7, 0, g); veil.userData.keep = true; veil.castShadow = false;
    r.updates.push((t) => (veil.material.opacity = .22 + .1 * Math.sin(t * 1.5 + gate.a * 3)));
  }

  // ---------- झाडे ----------
  const trees = [], plant = (x, z, h, kind) => { trees.push([x, hillY(x, z), z, h, kind]); out.trees.push([x, z]); };
  const forest = PLACES.find((p) => p.id === 'forest');
  const free = (x, z) => !nearRoad(x, z, 4.6) && !CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 12) && !PLATES.some(([px, pz]) => Math.hypot(x - px, z - pz) < 4) && Math.hypot(x + 168, z - 150) > 8;
  for (let i = 0, n = 0; n < 700 && i < 9000; i++) { const a = rnd(0, 6.28), d = 118 + Math.sqrt(rnd()) * 270, x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z) && !(Math.abs(x - 8) < 118 && z > 108 && z < 260) && Math.hypot(x - 40, z + 300) > 105 && Math.hypot(x - forest.x, z - forest.z) > 88) { const k = rnd(); plant(x, z, rnd(6.5, 11), k < .05 ? 'banyan' : k < .25 ? 'tall' : 'broad'); n++; } }
  // सावल्यांचं रान: दाट, उंच, पारंब्यांचे वड
  const placed = [];
  for (let i = 0, n = 0; n < 640 && i < 12000; i++) {
    const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * 92, x = forest.x + Math.cos(a) * d, z = forest.z + Math.sin(a) * d;
    const big = rnd() < .09, gap = big ? 8 : 4.2;
    if (!free(x, z) || placed.some(([px, pz, pg]) => Math.hypot(x - px, z - pz) < (gap + pg) / 2)) continue;
    placed.push([x, z, gap]); n++;
    plant(x, z, big ? rnd(11, 15) : rnd(9, 16), big ? 'banyan' : rnd() < .72 ? 'tall' : 'broad');
    if (big) r.solid(x, z, 1.9, 1.9, -1, hillY(x, z) + 5); else r.solid(x, z, .7, .7, -1, hillY(x, z) + 5);
  }
  // वाड्याभोवती वाळलेली झाडं
  for (let i = 0, n = 0; n < 130 && i < 2000; i++) { const a = rnd(0, 6.28), d = 36 + rnd() * 75, x = 40 + Math.cos(a) * d, z = -300 + Math.sin(a) * d; if (nearRoad(x, z, 4.5) || Math.hypot(x, z) > EDGE - 8) continue; n++; plant(x, z, rnd(4, 9.5), 'dead'); }
  // मंदिराभोवतीची जुनी साधी झाडं बदलून त्याच जागी नवी
  for (const m of planted.meshes || []) m.visible = false;
  for (const [x, z, , kind, s] of planted) trees.push([x, hillY(x, z), z, ({ neem: 9, peepal: 10.5, banyan: 9.5, young: 4.6 }[kind] || 8) * s, kind === 'banyan' ? 'banyan' : 'broad']);
  grove(G, trees);
  const spotsIn = (n, cx, cz, radius, s0, s1) => { const list = []; for (let i = 0; list.length < n && i < n * 3; i++) { const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * radius, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!nearRoad(x, z, 2.6) && lakeDepth(x, z) < -2) list.push([x, hillY(x, z), z, rnd(s0, s1)]); } return list; };
  scatter(G, 'fern', spotsIn(2600, forest.x, forest.z, 92, .55, 1.35));
  scatter(G, 'bush', spotsIn(650, forest.x, forest.z, 98, .8, 2));
  scatter(G, 'fern', spotsIn(160, -96, -86, 30, .4, .8));
  const wild = []; for (let i = 0; wild.length < 1100 && i < 6000; i++) { const a = rnd(0, 6.28), d = 110 + Math.sqrt(rnd()) * 280, x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z) && !(Math.abs(x - 8) < 118 && z > 108 && z < 260)) wild.push([x, hillY(x, z), z, rnd(.6, 1.7)]); }
  scatter(G, 'bush', wild);
  for (let i = 0, n = 0; n < 34 && i < 600; i++) { const a = rnd(0, 6.28), d = Math.sqrt(rnd()) * 80, x = forest.x + Math.cos(a) * d, z = forest.z + Math.sin(a) * d; if (!free(x, z)) continue; n++; const len = rnd(3, 7); fallenLog(G, x, hillY(x, z), z, len, rnd(.28, .55), rnd(0, 3)); r.solid(x, z, len * .5, len * .5, -1, hillY(x, z) + .7); }
  // खडक
  for (let i = 0, n = 0; n < 70 && i < 2000; i++) { const a = rnd(0, 6.28), d = 125 + rnd() * 265, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z)) continue; n++; const y = hillY(x, z), w = rnd(1.2, 4); crag(G, x, x + w, z, z + rnd(1.2, 3.5), y - 1.2, y + rnd(.6, 2.4), rnd(.7, 1)); r.solid(x + w / 2, z + 1.2, w, 2.4, y - 1, y + 1.2); }

  // ---------- दीपस्तंभ (विश्रांती) ----------
  for (const p of PLACES) {
    if (!p.lamp) continue;
    const [x, z] = p.lamp, y = worldHeight(x, z), g = new THREE.Group(); g.position.set(x, y, z); G.add(g);
    mesh(cyl(.3, .42, .35, 8), m.floor, 0, .17, 0, g); mesh(cyl(.1, .16, 2, 10), stone, 0, 1.3, 0, g); mesh(cyl(.42, .2, .18, 10), m.brass, 0, 2.38, 0, g);
    const flame = mesh(new THREE.ConeGeometry(.16, .55, 10), m.flame, 0, 2.75, 0, g); flame.castShadow = false;
    const halo = mesh(new THREE.SphereGeometry(.6, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffb24a', transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 2.72, 0, g); halo.castShadow = false;
    flame.visible = halo.visible = false;
    r.solid(x, z, .6, .6, y, y + 2.4);
    r.updates.push((t) => { flame.scale.y = 1 + .2 * Math.sin(t * 12 + x); halo.scale.setScalar(1 + .12 * Math.sin(t * 7 + z)); });
    out.lamps[p.id] = { x, z, light: (on) => (flame.visible = halo.visible = on) };
  }
  // ---------- ताम्रपट ----------
  out.plates = PLATES.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, worldHeight(x, z), z); G.add(g);
    mesh(box(.5, .5, .4), stone, 0, .25, 0, g);
    const plate = mesh(box(.42, .3, .04), new THREE.MeshStandardMaterial({ color: '#e0873a', metalness: .9, roughness: .3, emissive: '#5a2a08' }), 0, .72, 0, g);
    r.updates.push((t) => (plate.rotation.y = t * 1.2));
    return g;
  });

  for (const s of out.sites) bake(s);
  // मंदिराभोवतीची आधीची झाडं: आता तिथेही चालता येतं, म्हणून टक्कर
  for (const [x, z, w] of planted) { out.trees.push([x, z]); if (Math.hypot(x, z) >= 60) r.solid(x, z, w, w, -1, hillY(x, z) + 4); }
  r.height = (x, z) => (x > 57 && x < 161 && z > -38 && z < 107 ? lakeGround(x, z) : worldHeight(x, z));
  r.lake = false;
  r.bounds = (p) => {
    const far = Math.hypot(p.x, p.z); if (far > EDGE) { p.x *= EDGE / far; p.z *= EDGE / far; }
    const dx = p.x - 40, dz = p.z + 300, d = Math.hypot(dx, dz);   // वाड्याभोवती शापाचं आवरण
    if (d < 29) { p.x = 40 + dx / d * 29; p.z = -300 + dz / d * 29; }
    // तलावात खोल पाण्यात जाता येत नाही
    if (p.x > 58 && lakeDepth(p.x, p.z) > .9) { for (let i = 0; i < 40 && lakeDepth(p.x, p.z) > .9; i++) { const ax = lakeDepth(p.x + .4, p.z) - lakeDepth(p.x - .4, p.z), az = lakeDepth(p.x, p.z + .4) - lakeDepth(p.x, p.z - .4), n = Math.hypot(ax, az) || 1; p.x -= ax / n * .15; p.z -= az / n * .15; } }
  };
  r.fog = .0028;
  return out;
}
