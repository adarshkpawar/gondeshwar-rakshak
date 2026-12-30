// वनस्पती: कडुनिंब, पिंपळ, वड, झुडपे, गवत आणि तण — पानांची चित्रे कोडमध्ये, झाडे instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd, between, canvas, cutout, texture } from './util.js';
import { lakeDepth } from './lake.js';
import { BEL_TREES, BEL_BRANCHES } from './grounds.js';
import { roadX } from './landscape.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;

// ---------- पानांचे गुच्छ ----------
function leaf(g, x, y, ang, len, wid, fill, shape) {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0);
  if (shape === 'heart') {   // पिंपळ: हृदयाकार + लांब टोक
    g.bezierCurveTo(-len * 0.08, -wid * 1.25, len * 0.62, -wid * 0.9, len * 0.74, -wid * 0.12); g.lineTo(len * 1.18, 0); g.lineTo(len * 0.74, wid * 0.12);
    g.bezierCurveTo(len * 0.62, wid * 0.9, -len * 0.08, wid * 1.25, 0, 0);
  } else { g.quadraticCurveTo(len * 0.45, -wid, len, shape === 'neem' ? wid * 0.2 : 0); g.quadraticCurveTo(len * 0.45, wid, 0, 0); }
  g.fill();
  g.strokeStyle = 'rgba(215,235,150,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(len * 0.8, 0); g.stroke();
  g.restore();
}
const inDisc = (r) => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; return [128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a]; };

function neemLeaves() {   // संयुक्त पाने: देठाच्या दोन्ही बाजूंना अरुंद पर्णिका
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const [x0, y0] = inDisc(78), dir = Math.atan2(y0 - 128, x0 - 128) + between(-1, 1), L = between(36, 58), light = between(19, 40);
    g.strokeStyle = hsl(70, 35, 24); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(dir) * L, y0 + Math.sin(dir) * L); g.stroke();
    for (let j = 0; j < 6; j++) {
      const t = j / 6, x = x0 + Math.cos(dir) * L * t, y = y0 + Math.sin(dir) * L * t;
      for (const s of [-1, 1]) leaf(g, x, y, dir + s * between(0.65, 1.05), between(14, 21), between(3.4, 4.8), hsl(between(82, 104), between(38, 58), light + between(-5, 7)), 'neem');
    }
    leaf(g, x0 + Math.cos(dir) * L, y0 + Math.sin(dir) * L, dir, 16, 4.4, hsl(90, 48, light + 6), 'neem');
  }
  return cutout(c);
}
function peepalLeaves() {
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 135; i++) {
    const [x, y] = inDisc(96);
    leaf(g, x, y, Math.PI / 2 + between(-1.1, 1.1), between(17, 25), between(9, 13), hsl(between(70, 96), between(40, 62), between(21, 44)), 'heart');
  }
  return cutout(c);
}
function banyanLeaves() {   // जाड, गडद, चमकदार लंबगोल पाने
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 190; i++) {
    const [x, y, a] = inDisc(94);
    leaf(g, x, y, a + between(-1.4, 1.4), between(20, 29), between(8, 11), hsl(between(96, 122), between(34, 52), between(15, 33)));
  }
  return cutout(c);
}
function shrubLeaves() {
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 520; i++) {
    const [x, y, a] = inDisc(108);
    leaf(g, x, y, a + between(-1.3, 1.3), between(10, 17), between(3.6, 5.6), hsl(between(78, 108), between(34, 56), between(17, 40)));
  }
  return cutout(c);
}
function flowerShrub() {   // तगर/जास्वंद: पानांत फुले
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 440; i++) {
    const [x, y, a] = inDisc(106);
    leaf(g, x, y, a + between(-1.3, 1.3), between(11, 18), between(4, 6), hsl(between(90, 118), between(36, 56), between(16, 34)));
  }
  for (let i = 0; i < 17; i++) {
    const [x, y] = inDisc(86), red = i % 3 === 0;
    for (let p = 0; p < 5; p++) leaf(g, x, y, (p / 5) * 6.283 + i, 7.5, 4.2, red ? '#d8323a' : '#f4f0e2');
    g.fillStyle = '#f2b82a'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
  }
  return cutout(c);
}
function weedLeaves() {   // रानतण: खालून वर पसरलेली रुंद पाने
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = between(70, 186), top = between(50, 196), ex = x + between(-46, 46);
    g.strokeStyle = hsl(76, 36, 28); g.lineWidth = 2.4; g.beginPath(); g.moveTo(128 + (x - 128) * 0.4, 256); g.quadraticCurveTo(x, (256 + top) / 2, ex, top); g.stroke();
    for (let j = 0; j < 4; j++) {
      const t = j / 4, px = ex + (128 + (x - 128) * 0.4 - ex) * t * 0.7, py = top + (256 - top) * t * 0.7;
      leaf(g, px, py, -1.57 + (j % 2 ? 1 : -1) * between(0.4, 1.4), between(18, 28), between(7, 10), hsl(between(74, 98), between(36, 54), between(24, 45)));
    }
  }
  return cutout(c);
}
function juniperSpray() {   // दाट, वर वळलेल्या बारीक फांद्या
  const c = canvas(256), g = c.getContext('2d');
  g.lineCap = 'round';
  for (let i = 0; i < 1000; i++) {
    const [x, y] = inDisc(100), len = between(12, 28), lean = between(-0.7, 0.7) + (x - 128) * 0.006;
    g.strokeStyle = hsl(between(86, 128), between(22, 40), between(19, 42) + (y < 100 ? 6 : 0)); g.lineWidth = between(3, 5.5);
    g.beginPath(); g.moveTo(x, y + len / 2); g.lineTo(x + Math.sin(lean) * len, y + len / 2 - Math.cos(lean) * len); g.stroke();
  }
  return cutout(c);
}
function grassBlades() {
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 80; i++) {
    const x = between(28, 228), top = between(30, 196) + Math.abs(x - 128) * 0.45, lean = between(-52, 52) + (x - 128) * 0.45, w = between(1.8, 3.6);
    g.fillStyle = i % 9 === 0 ? hsl(between(44, 56), between(36, 50), between(48, 62)) : hsl(between(70, 98), between(40, 60), between(26, 50));
    g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * 0.5 + lean * 0.25, (256 + top) / 2, x + lean, top); g.quadraticCurveTo(x + w * 0.5 + lean * 0.25, (256 + top) / 2, x + w, 256); g.fill();
  }
  return cutout(c);
}
function barkTexture() {
  const c = canvas(128, 256), g = c.getContext('2d');
  g.fillStyle = '#7d6a58'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 128, y = rnd() * 256, l = between(12, 56);
    g.strokeStyle = rnd() < 0.6 ? `rgba(34,24,18,${between(0.25, 0.7)})` : `rgba(190,172,146,${between(0.15, 0.5)})`;
    g.lineWidth = between(1, 3.4); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + between(-5, 5), y + l * 0.3, x + between(-5, 5), y + l * 0.7, x + between(-3, 3), y + l); g.stroke();
  }
  return texture(c);
}

// दोन्ही बाजूंनी दिसणारे पान; normal आणि सावलीचा रंग आपण ठरवतो (मागची बाजू काळी पडत नाही)
function card(w, h, pos, rot, normalAt, shadeAt) {
  const g = new THREE.PlaneGeometry(w, h);
  g.applyMatrix4(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(rot), V(1, 1, 1)));
  const idx = [...g.index.array];
  for (let i = 0, n = idx.length; i < n; i += 3) idx.push(idx[i], idx[i + 2], idx[i + 1]);
  g.setIndex(idx);
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i), nn = normalAt(v.clone()); n.setXYZ(i, nn.x, nn.y, nn.z);
    const s = shadeAt ? shadeAt(v) : 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function limb(out, a, b, r0, r1, seg = 6) {
  const d = b.clone().sub(a), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(r0 * 7)), uv.getY(i) * len * 0.45);
  g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); out.push(g);
}

// o: fork (खोडाची उंची), r (खोड), n (फांद्या), rx/ry (मुकुट), cy, cards, size, roots
function tree(o) {
  const wood = [], tips = [];
  const fork = V(between(-0.25, 0.25), o.fork, between(-0.25, 0.25)), centre = V(0, o.cy, 0);
  const mid = V(fork.x * 0.3 + between(-0.12, 0.12), o.fork * 0.5, fork.z * 0.3 + between(-0.12, 0.12));
  limb(wood, V(0, -0.1, 0), mid, o.r * 1.18, o.r * 0.86, 8); limb(wood, mid, fork, o.r * 0.86, o.r * 0.72, 8);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + rnd(); limb(wood, V(0, o.r * 1.6, 0), V(Math.cos(a) * o.r * 2.3, -0.05, Math.sin(a) * o.r * 2.3), o.r * 0.42, o.r * 0.1, 4); }   // पसरलेली मुळे
  for (let i = 0; i < o.n; i++) {
    const a = (i / o.n) * 6.283 + between(-0.4, 0.4), rr = between(0.45, 0.82);
    const end = V(Math.cos(a) * o.rx * rr, o.cy + between(-0.35, 0.5) * o.ry, Math.sin(a) * o.rx * rr);
    const elbow = fork.clone().lerp(end, 0.5).add(V(between(-0.3, 0.3), between(0.15, 0.6), between(-0.3, 0.3)));
    limb(wood, fork, elbow, o.r * 0.46, o.r * 0.28); limb(wood, elbow, end, o.r * 0.28, o.r * 0.08, 5);
    const side = elbow.clone().add(V(Math.cos(a + 1.2) * o.rx * 0.34, between(0.2, 0.9), Math.sin(a + 1.2) * o.rx * 0.34));
    limb(wood, elbow, side, o.r * 0.2, o.r * 0.05, 4);
    tips.push(end, side);
  }
  for (let i = 0; i < o.n; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * 0.62; tips.push(V(Math.cos(a) * o.rx * rr, o.cy + between(0.3, 0.92) * o.ry, Math.sin(a) * o.rx * rr)); }
  tips.push(V(0, o.cy + o.ry, 0));
  if (o.roots) for (let i = 0; i < o.roots; i++) {   // पारंब्या
    const a = rnd() * 6.283, r = between(o.r * 1.4, o.rx * 0.7), top = V(Math.cos(a) * r, o.cy - between(0, 0.8), Math.sin(a) * r), thick = i < 4;
    limb(wood, top, V(top.x + between(-0.2, 0.2), thick ? -0.1 : between(0.8, 2.6), top.z + between(-0.2, 0.2)), thick ? 0.09 : 0.025, thick ? 0.15 : 0.012, thick ? 6 : 3);
  }
  const foliage = [], per = Math.ceil(o.cards / tips.length);
  const shade = (v) => THREE.MathUtils.clamp(0.66 + ((v.y - o.cy) / o.ry) * 0.26 + Math.hypot(v.x, v.z) / o.rx * 0.2, 0.42, 1.08);
  for (const c of tips) for (let i = 0; i < per; i++) {
    const p = V(between(-1, 1), between(-0.6, 0.7), between(-1, 1)).multiplyScalar(o.size * 0.62).add(c);
    const size = o.size * between(0.75, 1.2);
    foliage.push(card(size, size, p, new THREE.Euler(between(-1.1, 1.1), rnd() * 6.283, rnd() * 6.283),
      (v) => v.sub(centre).divide(V(o.rx, o.ry, o.rx)).normalize().multiplyScalar(0.7).add(p.clone().sub(c).normalize().multiplyScalar(0.45)).add(V(0, 0.45, 0)).normalize(), shade));
  }
  return { wood: mergeGeometries(wood), foliage: mergeGeometries(foliage) };
}

// वाऱ्याची झुळूक: instance च्या जागेवरून वेगवेगळा टप्पा
export function windy(mat, time, amount, fromHeight) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*0.55+instanceMatrix[3].z*0.4;float sw=(sin(time*1.7+ph+position.x*1.3)+0.4*sin(time*3.9+ph*2.0+position.z*2.1))*${amount.toFixed(3)}*smoothstep(0.0,${fromHeight.toFixed(2)},position.y);transformed.x+=sw;transformed.z+=sw*0.6;`);
  };
  mat.customProgramCacheKey = () => `wind${amount}_${fromHeight}`;
  return mat;
}

// याद्या कोनानुसार विभागतो म्हणजे कॅमेऱ्यामागची झाडे/गवत रेखाटली जात नाहीत
function sectors(list, n) {
  const out = Array.from({ length: n }, () => []);
  for (const it of list) out[Math.min(n - 1, Math.floor(((Math.atan2(it[1], it[0]) + Math.PI) / 6.2832) * n))].push(it);
  return out.filter((l) => l.length);
}
const d = new THREE.Object3D(), tint = new THREE.Color();
function instances(world, geo, mat, list, { cast = false, receive = true, parts = 1 } = {}) {
  for (const l of sectors(list, parts)) {
    const m = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach(([x, z, s, ry, r = 1, g = 1, b = 1, sy = s, elevation = 0], i) => {
      d.position.set(x, elevation, z); d.rotation.set(0, ry, 0); d.scale.set(s, sy, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, tint.setRGB(r, g, b));
    });
    m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); world.add(m);
  }
}

// बेलाची त्रिदली पाने. शोधायच्या पानांसाठी खाली दोन स्वतंत्र फांद्या.
function plantBel(world, collide, time, bark, small) {
  const c = canvas(256), ctx = c.getContext('2d');
  for (let i = 0; i < 55; i++) {
    const [x, y, a] = inDisc(83);
    for (const k of [-1,0,1]) leaf(ctx, x, y, a + k*.99, k ? 27 : 38, 14, hsl(89, 44, between(19,49)));
  }
  const canopy = windy(new THREE.MeshStandardMaterial({
    map: cutout(c), vertexColors: true, alphaTest: .38, roughness: .84, side: THREE.DoubleSide
  }), time, .06, 4);
  const geo = tree({ fork: 1.8, r: .22, n: 7, rx: 2.6, ry: 1.8, cy: 3.9, cards: small ? 80 : 150, size: 1.1 });
  const trees = BEL_TREES.map(([x,z]) => [x,z,1,between(0,6)]);
  instances(world, geo.wood, bark, trees, {cast:true});
  instances(world, geo.foliage, canopy, trees, {cast:true});
  const twigs = [], fruit = [];
  for (const [x,z] of BEL_TREES) collide(x,z,.48,.48,0,3);
  for (const b of BEL_BRANCHES) {
    const tip = V(b.x,b.y+.3,b.z), mid = V((b.x+b.treeX)/2,1.85,b.z-.1);
    limb(twigs, V(b.treeX,1.24,b.treeZ),mid,.09,.055,9);
    limb(twigs,mid,tip,.055,.018,8);
    limb(twigs,mid,mid.clone().add(V(.2,.76,-.18)),.045,.009);
    fruit.push([mid.x,mid.z,1,0,1,1,1,1,mid.y-.09]);
  }
  const branches = new THREE.Mesh(mergeGeometries(twigs), bark);
  branches.castShadow = branches.receiveShadow = true;
  world.add(branches);
  instances(world, new THREE.SphereGeometry(.105,16,12), new THREE.MeshStandardMaterial({ color:'#b9a046', roughness:.68 }), fruit, {cast:true});
}

export const planted = [];   // [x, z, खोडाची रुंदी] — दूरच्या झाडांनाही टक्कर देण्यासाठी
export function plantTrees(world, collide, time, small, withBel = true) {
  const bark = new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 1 });
  const banyanBark = new THREE.MeshStandardMaterial({ map: bark.map, color: '#cbbfae', roughness: 1 });
  const fol = (tex) => windy(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.36 }), time, 0.07, 5);
  const species = {
    neem: { geo: tree({ fork: 2.5, r: 0.27, n: 6, rx: 3.0, ry: 2.3, cy: 4.9, cards: small ? 110 : 170, size: 1.35 }), mat: fol(neemLeaves()), bark, trunk: 0.3 },
    peepal: { geo: tree({ fork: 3.0, r: 0.4, n: 7, rx: 3.6, ry: 3.0, cy: 6.0, cards: small ? 130 : 210, size: 1.45 }), mat: fol(peepalLeaves()), bark: banyanBark, trunk: 0.45 },
    banyan: { geo: tree({ fork: 2.6, r: 0.68, n: 9, rx: 6.0, ry: 2.5, cy: 5.4, cards: small ? 190 : 320, size: 1.65, roots: 18 }), mat: fol(banyanLeaves()), bark: banyanBark, trunk: 0.8 },
    young: { geo: tree({ fork: 1.3, r: 0.1, n: 4, rx: 1.25, ry: 1.2, cy: 2.5, cards: small ? 40 : 60, size: 0.85 }), mat: fol(neemLeaves()), bark, trunk: 0.14 },
  };
  const lists = { neem: [], peepal: [], banyan: [], young: [] }, placed = [];
  const put = (kind, x, z, s) => {
    const k = between(0.86, 1.12);
    lists[kind].push([x, z, s, rnd() * 6.283, k * between(0.94, 1.08), k, k * between(0.9, 1.05)]);
    placed.push([x, z]); planted.push([x, z, species[kind].trunk * s * 2, kind, s]);
    if (Math.hypot(x, z) < 60) { const w = species[kind].trunk * s * 2; collide(x, z, w, w, 0, 4); }
  };
  // ठरलेली मोठी झाडे (कोपरे आणि तलावाचा काठ)
  put('banyan', -48, 26, 1.05); put('banyan', 52, -33, 1.0); put('banyan', 52, 40, 0.9); put('peepal', 33, -26, 0.85); put('peepal', -34, -27, 0.95); put('neem', 33, 25, 0.95); put('neem', -33, 27, 0.9); put('neem', 54, 14, 0.9); put('peepal', 55, -17, 0.9);
  for (const [x, z] of [[29, 11], [44, -11], [50, 10], [-27, -13], [-28, 4], [16, -28], [-12, 28]]) put('young', x, z, between(0.8, 1.15));
  const want = small ? 74 : 112;
  for (let i = 0; placed.length < want && i < 2000; i++) {
    const a = rnd() * 6.283, r = 45 + Math.pow(rnd(), 0.8) * 68, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (withBel && z>39 && z<86 && Math.abs(x)<38) continue;
    if (lakeDepth(x, z) > -3) continue;                              // तलाव
    if (x > 20 && x < 60 && Math.abs(z) < 11) continue;              // प्रवेशमार्ग मोकळा
    if (Math.abs(x - roadX(z)) < 7 && z > -52) continue;             // दक्षिण रस्ता, उत्तर वाट
    if ((Math.abs(x + 52) < 9 && Math.abs(z + 30) < 9) || (Math.abs(x - 47) < 9 && Math.abs(z + 44) < 9)) continue;   // पडक्या वास्तू
    if (placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.6)) continue;
    const q = rnd();
    put(q < 0.55 ? 'neem' : q < 0.76 ? 'peepal' : q < 0.82 ? 'banyan' : 'young', x, z, between(0.75, 1.25));
  }
  const before = world.children.length;
  for (const [k, sp] of Object.entries(species)) {
    instances(world, sp.geo.wood, sp.bark, lists[k], { cast: true, parts: 2 });
    instances(world, sp.geo.foliage, sp.mat, lists[k], { cast: true, receive: false, parts: 2 });
  }
  planted.meshes = world.children.slice(before);
  if (!withBel) return placed;
  plantBel(world, collide, time, bark, small);
  return placed.concat(BEL_TREES);
}

// झुडपे (वाटेलगत रांगा, फुलझाडे, भिंतीलगत), तण आणि गवत
export function plantGround(world, time, small, { blocked, soilAt, noise }) {
  const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.36, ...o });
  const up = (v) => v.setY(Math.abs(v.y) + 0.55).normalize();
  const bushGeo = (n, rad, h, size) => mergeGeometries([...Array(n)].map(() => {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * rad, y = between(size * 0.28, h);
    return card(size, size, V(Math.cos(a) * r, y, Math.sin(a) * r), new THREE.Euler(between(-0.9, 0.9), rnd() * 6.283, rnd() * 6.283), up, (v) => THREE.MathUtils.clamp(0.55 + (v.y / h) * 0.5, 0.45, 1.05));
  }));
  const shrubMat = windy(lam(shrubLeaves()), time, 0.025, 0.6), flowerMat = windy(lam(flowerShrub()), time, 0.025, 0.6);
  const clipped = bushGeo(22, 0.3, 0.6, 0.45), wild = bushGeo(20, 0.62, 1.15, 0.66);
  const rows = [], flowers = [], wilds = [], cones = [];
  const item = (x, z, s) => { const k = between(0.85, 1.12); return [x, z, s, rnd() * 6.283, k, k, k * between(0.9, 1.05)]; };
  const cone = (x, z, s) => { if (blocked(x, z) && !(Math.abs(x) > 23.6 || Math.abs(z) > 18.6)) return; const it = item(x + between(-0.12, 0.12), z + between(-0.12, 0.12), s); it.push(s * between(0.85, 1.2)); cones.push(it); };
  // फरसबंद वाटांच्या दोन्ही बाजूंना शंकूच्या आकाराच्या ज्युनिपरच्या दोन रांगा
  for (const [off, step, size, keep] of [[3.25, 1.75, 1, 1], [4.9, 2.9, 0.72, 0.8]]) {
    for (let x = 25; x < 55; x += step) for (const k of [-1, 1]) if (Math.abs(x - 40) > 1.7 && rnd() < keep) cone(x, k * off, size * between(0.82, 1.15));
    for (let z = 21; z < 32; z += step) for (const k of [-1, 1]) for (const side of [-1, 1]) if (rnd() < keep) cone(1.5 + k * off, side * z, size * between(0.82, 1.15));
  }
  // जगतीलगत लहान रांग
  for (let x = -22; x <= 22; x += 2.9) if (Math.abs(x - 1.5) > 6) for (const k of [-1, 1]) cone(x, k * 19.7, between(0.6, 0.85));
  for (let z = -16; z <= 16; z += 2.9) if (Math.abs(z) > 4.8) for (const k of [-1, 1]) cone(k * 24.6, z, between(0.6, 0.85));
  // कुंपण आणि भिंतीलगत रानझुडपे
  for (let i = 0; i < (small ? 110 : 190); i++) {
    const a = rnd() * 6.283, edge = rnd() < 0.55;
    let x, z;
    if (edge) { const t = between(-40, 40), s = rnd() < 0.5 ? -1 : 1, off = between(1.1, 4.5); if (rnd() < 0.5) { x = t; z = s * (34 + off); } else { x = s * (40 + off); z = t * 0.85; } }
    else { const r = between(30, 88); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    if (blocked(x, z) || (x > 20 && x < 62 && Math.abs(z) < 7) || Math.abs(x - roadX(z)) < 5 || (Math.abs(x) < 39 && Math.abs(z) < 33)) continue;
    (rnd() < 0.08 ? flowers : wilds).push(item(x, z, between(0.6, 1.3)));
  }
  // ज्युनिपर: आतला गडद शंकू + बाहेरून लहान फांद्यांची पाने
  const jh = 1.35, core = new THREE.ConeGeometry(0.3, jh * 0.86, 9, 1, true); core.translate(0, jh * 0.46, 0);
  const sprays = [...Array(34)].map((_, i) => {
    const t = Math.pow(i / 34, 1.1), a = i * 2.4, r = 0.34 * (1 - t) + 0.03, size = 0.4 * (1 - t * 0.55) + between(-0.03, 0.05);
    return card(size, size * 1.35, V(Math.cos(a) * r, 0.14 + t * (jh - 0.2), Math.sin(a) * r), new THREE.Euler(between(-0.25, 0.25), -a + 1.5708 + between(-0.6, 0.6), between(-0.25, 0.25), 'YXZ'),
      (v) => v.set(v.x * 2.2, 0.55, v.z * 2.2).normalize(), (v) => THREE.MathUtils.clamp(0.55 + (v.y / jh) * 0.55, 0.5, 1.08));
  });
  const fill = core.toNonIndexed(), uv = fill.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.34 + uv.getX(i) * 0.3, 0.34 + uv.getY(i) * 0.3);
  fill.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 3).fill(0.5), 3));
  const juniper = mergeGeometries([fill, ...sprays.map((g) => g.toNonIndexed())]);
  instances(world, juniper, windy(lam(juniperSpray()), time, 0.02, 1.2), cones, { cast: true, parts: 2 });
  instances(world, clipped, flowerMat, flowers, { cast: true });
  instances(world, wild, shrubMat, wilds, { cast: true, parts: 2 });

  const cross = (w, h, n) => mergeGeometries([...Array(n)].map((_, i) => card(w, h, V(0, h / 2 - 0.02, 0), new THREE.Euler(0, (i * Math.PI) / n, 0), (v) => v.set(0, 1, 0), (v) => 0.72 + THREE.MathUtils.clamp(v.y / h, 0, 1) * 0.4)));
  const grassMat = windy(lam(grassBlades()), time, 0.07, 0.4), weedMat = windy(lam(weedLeaves()), time, 0.035, 0.45);
  const tufts = [], weeds = [];
  const total = small ? 2000 : 6000;
  for (let i = 0; tufts.length < total && i < total * 5; i++) {
    const a = rnd() * 6.283, r = 17 + Math.pow(rnd(), 0.75) * 62, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    const bare = soilAt(x, z), inside = Math.abs(x) < 39 && Math.abs(z) < 33, clump = noise(x * 0.16, z * 0.16);
    if (bare > 0.55 && rnd() < 0.93) continue;
    if (clump < 0.5 && rnd() < (inside ? 0.75 : 0.5)) continue;   // गवत पुंजक्यांत
    const mown = inside || (x > 40 && Math.abs(z) < 12);
    const s = (mown ? between(0.4, 0.72) : between(0.7, 1.35)) * (0.75 + clump * 0.55), dry = THREE.MathUtils.clamp(bare * 1.3 + 0.15 + (noise(x * 0.05 + 9, z * 0.05) - 0.5) * 1.6, 0, 1);
    tufts.push([x, z, s, rnd() * 6.283, 0.95 + dry * 0.45 + between(-0.08, 0.08), 1.05 + dry * 0.08 + between(-0.08, 0.08), 0.9 - dry * 0.1, s * between(0.8, 1.2)]);
  }
  // रानतण: भिंतीच्या पायाशी, कोरड्या पट्ट्यांच्या कडेला आणि बाहेरच्या माळावर
  const nWeeds = small ? 420 : 950;
  for (let i = 0; weeds.length < nWeeds && i < nWeeds * 6; i++) {
    let x, z; const q = rnd();
    if (q < 0.4) { const t = between(-40, 40), s = rnd() < 0.5 ? -1 : 1, off = between(0.6, 2.1) * (rnd() < 0.5 ? -1 : 1); if (rnd() < 0.5) { x = t; z = s * 34 + off; } else { x = s * 40 + off; z = t * 0.85; } }
    else { const a = rnd() * 6.283, r = between(19, 80); x = Math.cos(a) * r; z = Math.sin(a) * r; const b = soilAt(x, z); if (b < 0.15 || b > 0.75) continue; }
    if (blocked(x, z) || (Math.abs(x) < 25 && Math.abs(z) < 20)) continue;
    weeds.push(item(x, z, between(0.6, 1.35)));
  }
  // उघड्या मातीवर विखुरलेले दगड-गोटे
  const pebbles = [];
  for (let i = 0; pebbles.length < (small ? 250 : 800) && i < 6000; i++) {
    const a = rnd() * 6.283, r = 17 + Math.pow(rnd(), 0.9) * 46, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z) || soilAt(x, z) < 0.6) continue;
    const s = between(0.35, 1) * (rnd() < 0.06 ? 2.4 : 1), k = between(0.7, 1.25);
    pebbles.push([x, z, s, rnd() * 6.283, k * 1.05, k, k * 0.94, s * between(0.45, 0.8)]);
  }
  const peb = new THREE.IcosahedronGeometry(0.085, 0); peb.translate(0, 0.035, 0);
  peb.setAttribute('color', new THREE.BufferAttribute(new Float32Array(peb.attributes.position.count * 3).fill(1), 3));
  instances(world, peb, new THREE.MeshLambertMaterial({ color: '#8d7a64', vertexColors: true }), pebbles, { parts: 2 });
  instances(world, cross(0.66, 0.44, 3), grassMat, tufts, { parts: 6 });
  instances(world, cross(0.55, 0.5, 2), weedMat, weeds, { parts: 3 });
}
