// गाभारा: अंतराळ-गर्भगृह (आत चालता येते), शिवलिंग, नाग, जलधारी, समई, घंटा, चार उपमंदिरांतील मूर्ती आणि नंदी.
// मॉडेल्स tools/blender/*.py मधून (assets/models/gabhara_*.glb). मूर्ती व शिवलिंग कधीही फुटत नाहीत वा लक्ष्य होत नाहीत.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import shivaGlb from '../assets/models/gabhara_shiva.glb';
import ganeshGlb from '../assets/models/gabhara_ganesh.glb';
import vishnuGlb from '../assets/models/gabhara_vishnu.glb';
import suryaGlb from '../assets/models/gabhara_surya.glb';
import parvatiGlb from '../assets/models/gabhara_parvati.glb';
import nandiGlb from '../assets/models/gabhara_nandi.glb';
import { sfx } from './audio.js';

const Y0 = 2.2;                                   // जगतीची उंची = गाभाऱ्याची फरशी
const ROOM = { x1: -11.4, x2: -6.4, z: 2.5, h: 4.2 };
const HALL = { x2: -2.8, z: 1.2, h: 3.1 };        // अंतराळ
const LINGA = { x: -9.4, z: 0 };
const BELL = { x: -3.55, z: 0, y: Y0 + 3.1 };

// ---------- पोकळ जागा: मंदिराचे थर (prisms) या चौकोनांतून कापले जातात ----------
const voids = [];
const addVoid = (x1, x2, z1, z2, y1, y2) => voids.push({ x1, x2, z1, z2, y1, y2 });
let shrines = [];
function carveInit(list) {
  shrines = list.map((s) => ({ ...s, face: s.x < 0 ? 1 : -1, fy: Y0 + 0.88 }));
  voids.length = 0;
  addVoid(ROOM.x1 - 0.1, ROOM.x2 + 0.1, -ROOM.z - 0.1, ROOM.z + 0.1, Y0, Y0 + ROOM.h + 0.1);
  addVoid(ROOM.x2, -2.5, -HALL.z - 0.1, HALL.z + 0.1, Y0, Y0 + HALL.h + 0.1);
  for (const s of shrines) {
    const a = s.x - s.face * 0.55, b = s.x + s.face * 0.9;
    addVoid(Math.min(a, b), Math.max(a, b), s.z - 0.8, s.z + 0.8, s.fy, s.fy + 2.27);
  }
}

const inPoly = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};

// world.js चा prism: पोकळीला छेदत असेल तर आयताकार तुकड्यांत बांधा आणि true द्या
function hollow(B, mat, shape, h, x, y, z) {
  const P = shape.getPoints().map((p) => [x + p.x, z - p.y]);
  const xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  const bb = { x1: Math.min(...xs), x2: Math.max(...xs), z1: Math.min(...zs), z2: Math.max(...zs) };
  const hit = voids.filter((v) => v.x2 > bb.x1 && v.x1 < bb.x2 && v.z2 > bb.z1 && v.z1 < bb.z2 && v.y2 > y + 1e-3 && v.y1 < y + h - 1e-3);
  if (!hit.length) return false;
  const uniq = (a, lo, hi) => [...new Set(a.filter((v) => v >= lo && v <= hi).map((v) => +v.toFixed(3)))].sort((p, q) => p - q);
  const cuts = uniq([y, y + h, ...hit.flatMap((v) => [v.y1, v.y2])], y - 0.001, y + h + 0.001);
  for (let k = 0; k + 1 < cuts.length; k++) {
    const lo = cuts[k], hi = cuts[k + 1], my = (lo + hi) / 2;
    if (hi - lo < 0.004) continue;
    const act = hit.filter((v) => v.y1 < my && v.y2 > my);
    const gx = uniq([...xs, ...act.flatMap((v) => [v.x1, v.x2])], bb.x1 - 0.001, bb.x2 + 0.001);
    const gz = uniq([...zs, ...act.flatMap((v) => [v.z1, v.z2])], bb.z1 - 0.001, bb.z2 + 0.001);
    for (let j = 0; j + 1 < gz.length; j++) {
      const cz = (gz[j] + gz[j + 1]) / 2, d = gz[j + 1] - gz[j];
      let run = null;
      for (let i = 0; i < gx.length; i++) {
        const cx = i + 1 < gx.length ? (gx[i] + gx[i + 1]) / 2 : null;
        const solid = cx !== null && inPoly(cx, cz, P) && !act.some((v) => cx > v.x1 && cx < v.x2 && cz > v.z1 && cz < v.z2);
        if (solid && run === null) run = gx[i];
        if (!solid && run !== null) { B.box(mat, gx[i] - run, hi - lo, d, (run + gx[i]) / 2, lo, cz); run = null; }
      }
    }
  }
  return true;
}

// ---------- साहित्य ----------
// आतल्या वस्तूंवर आकाशाचा प्रकाश कमी (amb), दिव्यांचा प्रकाश पूर्ण.
// glow: उपमंदिरांत खरे light न वापरता दिव्यांसारखी उबदार भर (phone साठी स्वस्त).
function dim(mat, amb, glow = 0) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uAmb = { value: amb }; s.uniforms.uGlow = { value: glow };
    s.fragmentShader = 'uniform float uAmb;\nuniform float uGlow;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow * vec3(1.0, 0.74, 0.5);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance *= uAmb; iblIrradiance *= uAmb; radiance *= uAmb;');
  };
  mat.customProgramCacheKey = () => 'gabhara-amb';
  return mat;
}
let gmats;
function makeMats(w) {
  const stone = (src, color, amb, glow) => dim(new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, color, roughness: 0.82 }), amb, glow);
  gmats = {
    stone: stone(w.stone, '#9a867a', 0.42), dark: stone(w.dark, '#86756b', 0.38), light: stone(w.light, '#988474', 0.46),
    carved: stone(w.carved, '#a48f7a', 0.46), panel: stone(w.panel, '#ac9582', 0.5), paving: stone(w.paving, '#6c615a', 0.36),
    alcove: stone(w.dark, '#9a8a80', 0.6, 0.16),
    gold: dim(new THREE.MeshStandardMaterial({ color: '#b98a34', roughness: 0.36, metalness: 0.9 }), 0.22, 0.03),
  };
  return gmats;
}
const modelMat = (kind, amb, glow) => dim(new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: { stone: 0.55, polish: 0.2, gold: 0.3, paint: 0.68 }[kind],
  metalness: { stone: 0.05, polish: 0.18, gold: 0.82, paint: 0 }[kind],
}), amb, glow);

// ---------- मॉडेल लोड ----------
async function parse(bytes) {
  let buf = bytes;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  else buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf, '', res, rej));
  const out = {};                                  // { "नाव": [{geo, kind}] }
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const [name, kind] = (o.userData.name || o.name).split('.');
    const g = o.geometry, c = g.attributes.color, col = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) col.set([c.getX(i) ** 2, c.getY(i) ** 2, c.getZ(i) ** 2], i * 3);   // sqrt-encoded रंग
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    (out[name] ||= []).push({ geo: g, kind, matrix: o.matrixWorld.clone() });
  });
  return out;
}
const matCache = new Map();
function instance(parts, amb, shadow, glow = 0) {
  const group = new THREE.Group();
  for (const p of parts) {
    const key = [p.kind, amb, glow].join();
    if (!matCache.has(key)) matCache.set(key, modelMat(p.kind, amb, glow));
    const m = new THREE.Mesh(p.geo, matCache.get(key));
    m.applyMatrix4(p.matrix); m.receiveShadow = true; m.castShadow = !!shadow;
    group.add(m);
  }
  return group;
}

// ---------- स्थिती ----------
const group = new THREE.Group();
let bell = null, bellAng = 0, bellVel = 0, bellCool = 0, blessed = -1, time = 0, inside = false, nandiAt = null;
const flames = [];                                // {pos, s, seed}
let flameMesh, glow, lamps = [], drops = [], ripples = [];
const solids = [];                                // collide साठी

function addFlame(x, y, z, s = 1) { flames.push({ p: new THREE.Vector3(x, y, z), s, seed: Math.random() * 9 }); }

function diya(G, x, y, z) {
  G.lathe('gold', [[0.02, 0], [0.05, 0.015], [0.085, 0.05], [0.07, 0.055], [0.02, 0.03]], x, y, z, 10);
  addFlame(x, y + 0.085, z, 0.8);
}

// गर्भगृह आणि अंतराळाचे आतील अस्तर
function interior(G) {
  const { x1, x2, z, h } = ROOM, w = x2 - x1, cx = (x1 + x2) / 2;
  G.box('paving', w + 0.1, 0.03, z * 2 + 0.1, cx, Y0, 0);
  G.box('paving', HALL.x2 - x2 + 0.1, 0.028, HALL.z * 2 + 0.1, (x2 + HALL.x2) / 2, Y0, 0);
  // भिंती
  G.box('stone', 0.12, h, z * 2 + 0.24, x1 - 0.06, Y0, 0);
  for (const k of [-1, 1]) {
    G.box('stone', w, h, 0.12, cx, Y0, k * (z + 0.06));
    G.box('stone', 0.12, h, z - HALL.z, x2 + 0.06, Y0, k * (HALL.z + (z - HALL.z) / 2));
  }
  G.box('stone', 0.12, h - HALL.h, HALL.z * 2, x2 + 0.06, Y0 + HALL.h, 0);
  // थर: पीठ, पट्टे, वरचा कोरीव पट्टा
  for (const [yy, hh, d, m] of [[0.03, 0.18, 0.16, 'dark'], [0.21, 0.36, 0.09, 'carved'], [0.57, 0.09, 0.15, 'light'], [2.62, 0.1, 0.13, 'light'], [3.2, 0.52, 0.08, 'carved'], [3.72, 0.1, 0.18, 'light'], [3.98, 0.22, 0.28, 'dark']]) {
    G.box(m, d, hh, z * 2, x1 + d / 2, Y0 + yy, 0);
    for (const k of [-1, 1]) {
      G.box(m, w, hh, d, cx, Y0 + yy, k * (z - d / 2));
      if (yy > HALL.h) G.box(m, d, hh, z * 2, x2 - d / 2, Y0 + yy, 0);
      else G.box(m, d, hh, z - HALL.z - 0.02, x2 - d / 2, Y0 + yy, k * (HALL.z + (z - HALL.z) / 2));
    }
  }
  // अर्धस्तंभ आणि देवकोष्ठ
  const post = (px, pz) => {
    G.box('light', 0.36, 0.14, 0.36, px, Y0 + 0.66, pz); G.box('carved', 0.24, 1.75, 0.24, px, Y0 + 0.8, pz);
    G.box('light', 0.32, 0.12, 0.32, px, Y0 + 2.55, pz); G.box('dark', 0.26, 0.55, 0.26, px, Y0 + 2.72, pz);
  };
  for (const k of [-1, 1]) {
    post(x1 + 0.12, k * (z - 0.12)); post(x2 - 0.12, k * (z - 0.12)); post(x1 + 0.12, k * 1.05); post(cx - 1.05, k * (z - 0.12)); post(cx + 1.05, k * (z - 0.12));
  }
  const niche = (nx, nz, ax) => {      // ax: भिंत x अक्षाला लंब
    const bw = (W, H, D, px, py, pz, m) => G.box(m, ax ? D : W, H, ax ? W : D, px, py, pz);
    bw(0.78, 1.3, 0.09, nx, Y0 + 1.0, nz, 'panel');
    for (const k of [-1, 1]) bw(0.12, 1.44, 0.17, nx + (ax ? 0 : k * 0.46), Y0 + 0.94, nz + (ax ? k * 0.46 : 0), 'light');
    bw(1.2, 0.1, 0.24, nx, Y0 + 2.34, nz, 'light'); bw(0.92, 0.08, 0.2, nx, Y0 + 2.44, nz, 'dark'); bw(0.6, 0.08, 0.17, nx, Y0 + 2.52, nz, 'dark'); bw(1.06, 0.1, 0.22, nx, Y0 + 0.86, nz, 'light');
  };
  niche(x1 + 0.05, 0, true); niche(cx, -z + 0.05, false); niche(cx, z - 0.05, false);
  // विताण: वर्तुळे आणि लोंबते पद्म
  G.box('dark', w + 0.24, 0.12, z * 2 + 0.24, cx, Y0 + h, 0);
  for (let i = 0; i < 4; i++) G.add('carved', new THREE.TorusGeometry(2.1 - i * 0.48, 0.11, 6, i % 2 ? 8 : 24), LINGA.x + 0.5, Y0 + h - 0.02 - i * 0.015, 0, 0, Math.PI / 2);
  G.lathe('light', [[0.02, -0.34], [0.12, -0.26], [0.07, -0.18], [0.34, -0.09], [0.4, 0]], LINGA.x + 0.5, Y0 + h, 0, 16);
  // अंतराळ
  for (const k of [-1, 1]) {
    const lw = HALL.x2 - x2 - 0.1, mx = x2 + 0.1 + lw / 2;
    G.box('stone', lw, HALL.h, 0.12, mx, Y0, k * (HALL.z + 0.06));
    for (const [yy, hh, d, m] of [[0.03, 0.2, 0.09, 'dark'], [0.23, 0.36, 0.05, 'carved'], [0.59, 0.08, 0.09, 'light'], [2.45, 0.42, 0.05, 'carved'], [2.87, 0.08, 0.1, 'light']]) G.box(m, lw, hh, d, mx, Y0 + yy, k * (HALL.z - d / 2));
    for (const px of [x2 + 0.35, -4.6, -3.05]) G.box('carved', 0.2, 2.4, 0.08, px, Y0 + 0.67, k * (HALL.z - 0.04));
    G.box('panel', 0.6, 1.0, 0.04, -3.85, Y0 + 1.1, k * (HALL.z - 0.025));
    // गर्भगृह द्वार: तीन शाखांची चौकट
    [['carved', 0.75, 0.13, 0.3], ['light', 0.88, 0.08, 0.24], ['dark', 0.96, 0.24, 0.18]].forEach(([m, z0, tw, d], i) => G.box(m, d, 2.45 + i * 0.1, tw, x2, Y0, k * (z0 + tw / 2)));
    solids.push([x2, k * 0.98, 0.34, 0.46, Y0, Y0 + 3.2]);
  }
  G.box('stone', HALL.x2 - x2, 0.12, HALL.z * 2 + 0.24, (x2 + HALL.x2) / 2, Y0 + HALL.h, 0);
  G.add('carved', new THREE.TorusGeometry(0.62, 0.08, 6, 24), -4.6, Y0 + HALL.h - 0.01, 0, 0, Math.PI / 2);
  G.box('carved', 0.3, 0.4, 2.3, x2, Y0 + 2.45, 0); G.box('light', 0.4, 0.1, 2.5, x2, Y0 + 2.85, 0);
  G.box('gold', 0.03, 0.035, 1.5, x2 + 0.155, Y0 + 2.5, 0);
  G.box('light', 0.45, 0.05, 1.5, x2, Y0, 0);                 // उंबरठा
  G.cyl('gold', 0.09, 0.09, 0.1, BELL.x, BELL.y - 0.06, BELL.z, 10);
}

// उपमंदिरातील छोटे गर्भगृह
function alcove(G, s) {
  const back = s.x - s.face * 0.55, mid = s.x, fy = s.fy;
  G.box('alcove', 0.06, 2.27, 1.6, back + s.face * 0.03, fy, s.z);
  for (const k of [-1, 1]) {
    G.box('alcove', 1.14, 2.27, 0.05, mid + s.face * 0.02, fy, s.z + k * 0.78);
    diya(G, s.x + s.face * 0.3, fy + 0.02, s.z + k * 0.62);
  }
  G.box('alcove', 1.14, 0.05, 1.6, mid + s.face * 0.02, fy + 2.22, s.z);
  G.box('paving', 1.14, 0.02, 1.56, mid + s.face * 0.02, fy, s.z);
  for (let i = 0; i < 11; i++) {   // दारावरचे झेंडूचे तोरण
    const t = i / 10 - 0.5;
    G.add('gold', new THREE.SphereGeometry(0.045, 6, 4), s.x + s.face * 0.74, fy + 1.98 - (1 - 4 * t * t) * 0.12, s.z + t * 1.22);
  }
}

function makeFx() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,90,.9)'); gr.addColorStop(0.25, 'rgba(255,140,40,.35)'); gr.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const fg = new THREE.ConeGeometry(0.028, 0.1, 7); fg.translate(0, 0.025, 0);
  flameMesh = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false }), flames.length);
  flameMesh.frustumCulled = false; group.add(flameMesh);
  const pg = new THREE.BufferGeometry().setFromPoints(flames.map((f) => f.p.clone().setY(f.p.y + 0.03)));
  glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.frustumCulled = false; group.add(glow);
  // दिव्यांचा प्रकाश (सावल्या नाहीत: phone साठी हलके)
  for (const [x, y, z, i, d] of [[-10.4, Y0 + 2.1, 1.1, 12, 5.5], [-8.1, Y0 + 2.45, -0.8, 11, 5.8]]) {
    const l = new THREE.PointLight('#ff9840', i, d, 1.7); l.position.set(x, y, z); group.add(l); lamps.push({ l, base: i, seed: x });
  }
  // अभिषेक: कलशातून थेंब, लिंगावर तरंग, प्रणालातून धार
  const water = new THREE.MeshStandardMaterial({ color: '#cfe8ff', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.8, emissive: '#35506a' });
  const dg = new THREE.SphereGeometry(0.014, 7, 6); dg.scale(1, 1.8, 1);
  const spoutZ = LINGA.z - 1.14;                  // मॉडेलचा +x = उत्तर (-z)
  for (const [x, z, y1, y2, n, per] of [[LINGA.x, LINGA.z, Y0 + 1.735, Y0 + 1.005, 3, 1.15], [LINGA.x, spoutZ, Y0 + 0.4, Y0 + 0.06, 3, 0.62]]) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(dg, water); group.add(m);
      drops.push({ m, x, z, y1, y2, t: (i / n) * per, per, splash: i === 0 && y1 > Y0 + 1 });
    }
    const r = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 24), new THREE.MeshBasicMaterial({ color: '#bfe0ff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.position.set(x, y2 + 0.004, z); group.add(r); ripples.push({ r, t: 1, x, z });
  }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.01, 0], [0.13, 0.01], [0.19, 0.09], [0.16, 0.095], [0.12, 0.04], [0.01, 0.035]].map(([a, b]) => new THREE.Vector2(a, b)), 18), gmats.gold);
  bowl.position.set(LINGA.x, Y0 + 0.02, spoutZ); group.add(bowl);
}

function place(models) {
  const [shiva, ganesh, vishnu, surya, parvati, nandi] = models;
  const put = (parts, amb, x, y, z, ry = 0, s = 1, shadow = false, glow = 0) => {
    const o = instance(parts, amb, shadow, glow); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); group.add(o); return o;
  };
  const E = Math.PI / 2;                           // मॉडेल +z -> पूर्व (+x)
  for (const k of ['linga_set', 'jaladhari']) put(shiva[k], 0.5, LINGA.x, Y0 + 0.02, LINGA.z, E);
  for (const [x, z] of SAMAI) put(shiva.samai, 0.45, x, Y0 + 0.02, z, E, 1.1);
  bell = put(shiva.ghanta, 0.7, BELL.x, BELL.y, BELL.z, E, 1.0);
  bell.rotation.order = 'ZYX';
  const M = { ganesh: [ganesh.ganesh, 1.14], vishnu: [vishnu.vishnu, 1.0], surya: [surya.surya, 0.98], parvati: [parvati.parvati, 1.03] };
  for (const s of shrines) put(M[s.id][0], 1.0, s.x - s.face * 0.12, s.fy + 0.01, s.z, s.face * E, M[s.id][1], false, s.id === 'ganesh' ? 0.22 : 0.48);
  if (nandiAt) put(nandi.nandi, 0.95, ...nandiAt, -E, 1.16, true);    // पश्चिमेला, शिवलिंगाकडे तोंड
}
const SAMAI = [[-10.75, 1.62], [-10.75, -1.62], [-7.05, 1.95], [-7.05, -1.95]];

const ZONES = [   // आत असताना कॅमेरा या पोकळ जागांतच राहतो: x1,x2,z,ymax
  [-11.12, -6.66, 2.22, 3.86], [-6.8, -6.0, 0.62, 2.35], [-6.1, -2.95, 0.98, 2.9], [-3.1, -2.4, 0.66, 2.45], [-2.5, 6.6, 4.6, 4.1],
];
const free = (x, y, z) => y > Y0 + 0.35 && ZONES.some((q) => x >= q[0] && x <= q[1] && Math.abs(z) <= q[2] && y <= Y0 + q[3]);

export const sanctum = {
  hollow,
  init(list) { carveInit(list); },
  mats: makeMats,
  // world.js मधून: आतील अस्तर, colliders, मॉडेल
  build(G, scene, collide) {
    // मंदिराच्या भिंती (पूर्वी संपूर्ण भरीव ठोकळा होता)
    const wall = (x1, x2, z1, z2) => collide((x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, Y0, 30);
    wall(-13.3, ROOM.x1, -4.3, 4.3);
    for (const k of [-1, 1]) {
      wall(ROOM.x1, -4.7, ...[k * ROOM.z, k * 4.3].sort((a, b) => a - b));
      wall(ROOM.x2, -2.82, ...[k * HALL.z, k * 2.52].sort((a, b) => a - b));
      collide(-2.8, k * 1.0, 0.3, 0.42, Y0, Y0 + 3.2);
    }
    interior(G);
    for (const s of shrines) alcove(G, s);
    for (const [x, z, w, d, y1, y2] of solids) collide(x, z, w, d, y1, y2);
    // शाळुंका आणि समया
    collide(LINGA.x, LINGA.z, 1.5, 1.5, Y0, Y0 + 1.1);
    for (const [x, z] of SAMAI) {
      collide(x, z, 0.34, 0.34, Y0, Y0 + 1.4);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; addFlame(x + Math.sin(a) * 0.205, Y0 + 1.13, z - Math.cos(a) * 0.205); }
    }
    makeFx();
    scene.add(group);
    Promise.all([shivaGlb, ganeshGlb, vishnuGlb, suryaGlb, parvatiGlb, nandiGlb].map(parse)).then(place).catch((e) => console.error('गाभारा मॉडेल:', e));
  },
  // अंतराळाच्या बाहेरील दर्शनी भिंत (बाहेरच्या दगडात)
  front(B) {
    for (const k of [-1, 1]) B.box('stone', 0.1, HALL.h, 0.5, -2.82, Y0, k * 1.03);
    B.box('stone', 0.1, HALL.h - 2.6, 1.6, -2.82, Y0 + 2.6, 0);
  },
  // उपमंदिराच्या दाराभोवतीची भिंत (पूर्वीचा भरीव पडदा काढून)
  shrineFront(B, sx, sz, face, y) {
    for (const k of [-1, 1]) B.box('stone', 0.14, 2.8, 0.45, sx + face * 0.47, y, sz + k * 0.9);
    B.box('stone', 0.14, 0.75, 1.36, sx + face * 0.47, y + 2.05, sz);
  },
  nandi(B, x, y, z) {
    B.box('carved', 3.04, 0.31, 1.8, x, y, z); B.box('light', 3.18, 0.08, 1.93, x, y + 0.31, z);
    nandiAt = [x + 0.1, y + 0.39, z];
  },

  // ---------- खेळ ----------
  // गाभारा-अंतराळ: पवित्र जागा — येथे शस्त्र नाही, सावल्या येऊ शकत नाहीत
  sacred: (p) => p.y > 1.5 && p.x > ROOM.x1 - 0.2 && p.x < -3.2 && Math.abs(p.z) < ROOM.z + 0.2,
  inTemple: (p) => p.x > -13.4 && p.x < -2.45 && Math.abs(p.z) < 4.4,
  repel(p, r = 0.4) {   // शत्रू दाराबाहेरच थांबतात (सर्वात जवळच्या बाजूने बाहेर ढकलले जातात)
    const west = -13.4 - r * 0.5, east = -2.45 + r * 0.5, side = 4.4 + r * 0.5;
    if (p.x <= west || p.x >= east || Math.abs(p.z) >= side) return;
    const e = east - p.x, w = p.x - west, s = side - Math.abs(p.z);
    if (e <= w && e <= s) p.x = east; else if (w <= s) p.x = west; else p.z = Math.sign(p.z || 1) * side;
  },
  reset() { blessed = -1; bellAng = bellVel = 0; },
  ring(push = 1.6) { if (bellCool > 0) return false; bellCool = 1.4; bellVel += push; sfx.bell(); return true; },
  // खेळाडूची हालचाल: घंटा वाजवणे, दर्शन आणि आशीर्वाद (टप्प्यातून एकदा)
  interact(P, stage, maxHp, toast) {
    if (P.pos.y < 1.5 || P.pos.y > Y0 + 1.6) return;
    if (Math.hypot(P.pos.x - BELL.x, P.pos.z - BELL.z) < 0.7) {
      const dir = P.vx > 0.3 ? 1 : -1;
      if (this.ring(1.7 * dir) && blessed !== stage) toast('🔔 <b>घंटानाद!</b> आत जाऊन शिवलिंगाचे दर्शन घ्या.', 2.6);
    }
    if (blessed !== stage && Math.hypot(P.pos.x - LINGA.x, P.pos.z - LINGA.z) < 1.9) {
      blessed = stage; P.hp = maxHp; P.energy = Math.min(100, P.energy + 50); sfx.bell(); setTimeout(() => sfx.conch(), 350);
      toast('🙏 <b>हर हर महादेव!</b><br>भोलेनाथाचा आशीर्वाद: पूर्ण आरोग्य आणि त्रिशूळ तेज', 3.6);
    }
  },
  // आत असल्यास कॅमेरा हाताळतो आणि अंतर परत देतो; नाहीतर null
  camera(camera, target, yaw, pitch, camDist, dt) {
    inside = target.y > 1.5 && target.x < -2.75 && target.x > -11.6 && Math.abs(target.z) < 2.7;
    if (!inside) return null;
    let tx = target.x, tz = target.z;
    const ty = target.y + 1.72, max = Math.min(3.0, Math.max(2.0, camDist * 0.5));
    const rx = Math.cos(yaw) * 0.42, rz = -Math.sin(yaw) * 0.42;            // खांद्यावरून: पात्रामागे शिवलिंग लपू नये
    if (free(tx + rx, ty, tz + rz)) { tx += rx; tz += rz; }
    let best = -1, bx = 0, by = 1, bz = 0;
    for (const lift of [0, 0.22, 0.45, 0.7, 0.95]) {
      const pi = Math.min(1.25, Math.max(-0.05, pitch * 0.75) + lift), dx = Math.sin(yaw) * Math.cos(pi), dy = Math.sin(pi), dz = Math.cos(yaw) * Math.cos(pi);
      let d = 0;
      while (d < max && free(tx + dx * (d + 0.1), ty + dy * (d + 0.1), tz + dz * (d + 0.1))) d += 0.1;
      if (d > best + 0.25) { best = d; bx = dx; by = dy; bz = dz; }
      if (d >= Math.min(max, 2.1)) break;
    }
    const d = Math.max(0.25, best), want = new THREE.Vector3(tx + bx * d, ty + by * d, tz + bz * d);
    if (camera.position.distanceTo(want) < 4) camera.position.lerp(want, Math.min(1, dt * 12)); else camera.position.copy(want);
    camera.lookAt(tx - Math.sin(yaw) * 1.1, ty - 0.62 - pitch * 0.25, tz - Math.cos(yaw) * 1.1);
    return d;
  },
  get inside() { return inside; },
  update(t, dt) {
    time = t; bellCool -= dt;
    // घंटा: लंबक (गुरुत्व + हवेचा विरोध)
    bellVel += (-(9.8 / 0.62) * Math.sin(bellAng) - 0.55 * bellVel) * dt; bellAng += bellVel * dt;
    if (bell) bell.rotation.z = bellAng;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    flames.forEach((f, i) => {
      const k = 1 + Math.sin(t * 13 + f.seed * 7) * 0.12 + Math.sin(t * 29 + f.seed * 3) * 0.08;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 7 + f.seed) * 0.1);
      flameMesh.setMatrixAt(i, m.compose(f.p, q, s.set(f.s * (2 - k), f.s * k, f.s * (2 - k))));
    });
    flameMesh.instanceMatrix.needsUpdate = true;
    glow.material.size = 0.42 + Math.sin(t * 11) * 0.025;
    for (const l of lamps) l.l.intensity = l.base * (1 + Math.sin(t * 9.1 + l.seed) * 0.07 + Math.sin(t * 23.7 + l.seed * 3) * 0.05 + Math.sin(t * 3.3) * 0.04);
    for (const d of drops) {   // मुक्त पतन
      d.t += dt; if (d.t >= d.per) { d.t %= d.per; d.hit = false; }
      const y = d.y1 - 4.9 * d.t * d.t;
      d.m.visible = y > d.y2; d.m.position.set(d.x, Math.max(y, d.y2), d.z);
      if (!d.m.visible && !d.hit) { d.hit = true; const r = ripples.find((o) => o.x === d.x && o.z === d.z); if (r) r.t = 0; }
    }
    for (const r of ripples) { r.t += dt * 1.8; const k = Math.min(1, r.t); r.r.scale.setScalar(0.02 + k * 0.11); r.r.material.opacity = (1 - k) * 0.75; }
  },
};
