// क्षितिज: सह्याद्रीचे सपाट माथ्याचे डोंगर, दूरची झाडांची रांग, सिन्नर गाव आणि डोंगरावरील पवनचक्क्या.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd, between, value, fbm, ss, canvas, cutout, texture, bucket } from './util.js';
import { lakeDepth } from './lake.js';

// दक्षिणेकडून येणारा रस्ता
export const roadX = (z) => 1.5 + Math.sin(Math.max(0, z - 60) * 0.035) * 9 * Math.min(1, Math.max(0, z - 60) / 30);

// ---------- डोंगर ----------
// mesa: [कोन, अर्धी रुंदी (rad), उंची] — बेसाल्टच्या थरांचे सपाट माथे, मधूनच सुळका
function range(world, { r0, r1, seg, rings, mesas, base, near, far, haze }) {
  const hp = [], hc = [], hi = [];
  const grass = new THREE.Color(near), rock = new THREE.Color('#6f625a'), dark = new THREE.Color('#4a5a41'), top = new THREE.Color(far), tint = new THREE.Color(haze), c = new THREE.Color();
  const heightAt = (a, t) => {
    const x = Math.cos(a), z = Math.sin(a);
    let h = base * (0.55 + fbm(x * 5 + 3, z * 5) * 0.9);
    for (const [ma, mw, mh] of mesas) {
      const da = Math.atan2(Math.sin(a - ma), Math.cos(a - ma)), wob = (fbm(a * 26 + mh, t * 6) - 0.5) * 0.5;
      const k = 1 - ss(Math.abs(da) / mw + wob, 0.55, 1.25);
      h = Math.max(h, mh * k * (0.94 + value(a * 40, mh) * 0.1));
    }
    const prof = ss(t + (fbm(a * 33, t * 3) - 0.5) * 0.22, 0.05, 0.5) * (1 - ss(t, 0.72, 1));
    let y = h * prof;
    // पायऱ्यांसारखे कडे: उतार → उभा कडा → उतार
    const step = 7.5, q = y / step, f = q - Math.floor(q);
    y = (Math.floor(q) + ss(f, 0.45, 0.78) * 0.82 + f * 0.18) * step;
    return y + (fbm(x * 70 + t * 9, z * 70) - 0.5) * 2.2 * prof;
  };
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = ((i % seg) / seg) * 6.28318, t = j / rings, r = r0 + t * (r1 - r0);
    const h = heightAt(a, t), slope = Math.abs(h - heightAt(a, Math.max(0, t - 0.03))) / ((r1 - r0) * 0.03);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    hp.push(x, h - 1.2, z);
    c.copy(grass).lerp(top, ss(h, 14, 34)).lerp(dark, ss(fbm(x * 0.045, z * 0.045), 0.52, 0.72)).lerp(rock, ss(slope, 0.55, 1.15) * ss(h, 7, 14));
    c.multiplyScalar(0.86 + fbm(x * 0.12, z * 0.12) * 0.28).lerp(tint, ss(r, 190, 390) * 0.3);
    hc.push(c.r, c.g, c.b);
    if (i < seg && j < rings) { const q = j * (seg + 1) + i; hi.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); g.setIndex(hi); g.computeVertexNormals();
  world.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
}

// ---------- दूरची झाडे (दोन काटकोनी पट्ट्या) ----------
function treeSilhouette() {
  const c = canvas(256, 192), g = c.getContext('2d');
  g.fillStyle = '#4a3a2c'; g.fillRect(122, 130, 10, 62);
  for (let i = 0; i < 900; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()), x = 128 + Math.cos(a) * d * 108, y = 84 + Math.sin(a) * d * 66;
    const lit = 20 + (1 - y / 150) * 24 + between(-6, 6);
    g.fillStyle = `hsl(${between(84, 112)},${between(30, 46)}%,${lit}%)`; g.beginPath(); g.arc(x, y, between(5, 13), 0, 7); g.fill();
  }
  return cutout(c);
}
function farTrees(world, small) {
  const g = mergeGeometries([0, 1, 2].map((i) => { const p = new THREE.PlaneGeometry(8, 6); p.translate(0, 2.9, 0); p.rotateY((i * Math.PI) / 3); const n = p.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); return p; }));
  const mat = new THREE.MeshLambertMaterial({ map: treeSilhouette(), alphaTest: 0.4, side: THREE.DoubleSide });
  const n = small ? 650 : 1300, m = new THREE.InstancedMesh(g, mat, n), d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0, k = 0; k < n && i < n * 5; i++) {
    // आधी शेतांच्या बांधावरच्या रांगा, मग विखुरलेली झुपकी
    const a = rnd() * 6.283, r = 112 + Math.pow(rnd(), 0.8) * 112, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const hedge = Math.abs(((x + 700) % 46) - 23) < 2.2 || Math.abs(((z + 700) % 38) - 19) < 2.2;
    if (!hedge && fbm(x * 0.03 + 7, z * 0.03) < 0.56) continue;
    if (lakeDepth(x, z) > -2 || (Math.abs(x - roadX(z)) < 7 && z > 30)) continue;
    const s = between(0.5, 1.25); d.position.set(x, -0.1, z); d.rotation.set(0, rnd() * 6.283, 0); d.scale.set(s, s * between(0.75, 1.15), s); d.updateMatrix();
    m.setMatrixAt(k, d.matrix); m.setColorAt(k, col.setRGB(between(0.85, 1.15), between(0.9, 1.1), between(0.85, 1.05))); m.count = ++k;
  }
  m.frustumCulled = false; world.add(m);
}

// ---------- सिन्नर गाव ----------
function facade(kind) {
  const c = canvas(128), g = c.getContext('2d');
  g.fillStyle = '#efeadf'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,70,50,${rnd() * 0.1})`; g.fillRect(rnd() * 128, rnd() * 128, between(1, 6), between(2, 22)); }
  for (const y of [14, 76]) {
    for (const x of kind ? [10, 50, 90] : [20, 76]) {
      const w = kind ? 24 : 30;
      g.fillStyle = '#7d6c58'; g.fillRect(x - 2, y - 2, w + 4, 34); g.fillStyle = rnd() < 0.5 ? '#2f3f4e' : '#3b332c'; g.fillRect(x, y, w, 30);
      g.fillStyle = '#9a8a72'; g.fillRect(x + w / 2 - 1, y, 2, 30); g.fillStyle = '#6b5a48'; g.fillRect(x - 4, y - 7, w + 8, 4);
    }
    g.fillStyle = '#b3a48e'; g.fillRect(0, y + 42, 128, 5);
  }
  g.fillStyle = '#4e3020'; g.fillRect(kind ? 50 : 52, 90, 24, 38);
  return texture(c);
}
function town(world, small, trees) {
  const max = small ? 260 : 460;
  const walls = [0, 1].map((k) => new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ map: facade(k) }), max));
  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), max * 2);
  const gable = new THREE.CylinderGeometry(1, 1, 1, 3, 1); gable.rotateZ(Math.PI / 2); gable.rotateX(-Math.PI / 2); gable.scale(1, 0.667, 0.577); gable.translate(0, 0.333, 0);   // दोन उताराचे छप्पर
  const roofs = new THREE.InstancedMesh(gable, new THREE.MeshLambertMaterial(), max);
  const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.68, 1.1, 10), new THREE.MeshLambertMaterial(), max);
  const d = new THREE.Object3D(), col = new THREE.Color(), count = new Map();
  const put = (mesh, x, y, z, sx, sy, sz, ry, color) => { const i = count.get(mesh) || 0; if (i >= mesh.instanceMatrix.count) return; d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.set(sx, sy, sz); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, col.set(color)); count.set(mesh, i + 1); };
  const paints = ['#ffffff', '#f4c3a8', '#c3d9ea', '#f7e3ae', '#d5ebc9', '#e9cfe0', '#f1ede2', '#e8b77e'];
  const placed = [];
  const house = (x, z, ry) => {
    const w = between(3.8, 7.5), h = 2.8 * (rnd() < 0.42 ? 2 : rnd() < 0.1 ? 3 : 1), dp = between(3.6, 6.2);
    const paint = paints[(rnd() * paints.length) | 0];
    put(walls[h > 3 ? 1 : 0], x, h / 2, z, w, h, dp, ry, paint);
    if (h < 3 && rnd() < 0.55) put(roofs, x, h, z, w * 1.06, between(1.2, 1.9), dp * 1.12, ry, rnd() < 0.72 ? '#a4503a' : '#8f9aa3');   // कौलारू / पत्र्याचे
    else {
      put(slab, x, h + 0.11, z, w * 1.05, 0.22, dp * 1.05, ry, '#b4a999');
      put(slab, x + Math.cos(ry) * w * 0.24, h + 0.7, z - Math.sin(ry) * w * 0.24, w * 0.36, 1.2, dp * 0.55, ry, paint);
      if (rnd() < 0.6) put(tanks, x - Math.cos(ry) * w * 0.26, h + 0.75, z + Math.sin(ry) * w * 0.26, 1, 1, 1, 0, rnd() < 0.7 ? '#262626' : '#d8d4c8');
    }
    placed.push([x, z]);
  };
  const free = (x, z, gap) => lakeDepth(x, z) < -9 && !trees.some(([px, pz]) => Math.hypot(px - x, pz - z) < 5.5) && !placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < gap);
  // दक्षिणेकडील प्रवेश रस्त्याच्या दोन्ही बाजूंची घरे
  for (let z = 56; z < 196; z += 6.6) for (const k of [-1, 1]) { const x = roadX(z) + k * between(8, 10.5); if (free(x, z, 5)) house(x, z + between(-0.6, 0.6), 1.5708 + between(-0.08, 0.08)); }
  // सगळीकडे गल्ल्यांत वसलेले गाव (वायव्येला मोकळे माळरान)
  for (let i = 0; i < max * 5 && placed.length < max; i++) {
    const a = between(-3.1416, 3.1416), r = 66 + Math.pow(rnd(), 0.9) * 128, x = Math.round((Math.cos(a) * r) / 10) * 10 + between(-2, 2), z = Math.round((Math.sin(a) * r) / 8.5) * 8.5 + between(-1.4, 1.4);
    if (Math.hypot(x, z) < 66 || (a > -2.75 && a < -1.9) || (Math.abs(x - roadX(z)) < 12 && z > 30)) continue;
    if (value(x * 0.035 + 3, z * 0.035) < (r < 100 ? 0.45 : 0.3) || !free(x, z, 6.4)) continue;
    house(x, z, (Math.round(rnd() * 3) * 1.5708) + between(-0.1, 0.1));
  }
  for (const m of [...walls, slab, roofs, tanks]) { m.count = count.get(m) || 0; m.computeBoundingSphere(); world.add(m); }
  // ठळक खुणा: मंदिरांचे कळस, पाण्याची टाकी, मोबाईल मनोरा
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true }), B = bucket(), C = (h) => new THREE.Color(h);
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  for (const [a, r, s, c] of [[-0.55, 134, 1, '#f3ede0'], [1.95, 120, 0.8, '#e2874a'], [2.75, 140, 0.7, '#f3ede0']]) {
    const [x, z] = at(a, r);
    B.box(paint, 6 * s, 4 * s, 6 * s, x, 0, z, a, C('#e8dcc4'));
    for (let i = 0; i < 5; i++) B.cyl(paint, (2.5 - i * 0.45) * s, (2.9 - i * 0.45) * s, 1.3 * s, x, (4 + i * 1.3) * s, z, 8, a, C(c));
    B.add(paint, new THREE.ConeGeometry(0.6 * s, 1.6 * s, 8), x, 11.3 * s, z, 0, 0, 0, C('#d9a33c'));
    B.cyl(paint, 0.06, 0.06, 2.4 * s, x, 12 * s, z, 4, 0, C('#5a4a3a'));
    B.box(paint, 1.3 * s, 0.7 * s, 0.05, x + 0.65 * s, 13.6 * s, z, 0, C('#ff6a10'));
  }
  { const [x, z] = at(-1.2, 140);
    for (const [ox, oz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) B.cyl(paint, 0.25, 0.3, 11, x + ox, 0, z + oz, 6, 0, C('#b9b3a8'));
    B.cyl(paint, 4, 3.2, 3.6, x, 11, z, 14, 0, C('#d9d3c6')); B.cyl(paint, 1.2, 4.1, 1, x, 14.6, z, 14, 0, C('#c9c2b4')); }
  { const [x, z] = at(0.95, 185);
    for (let i = 0; i < 10; i++) { const y = i * 2.8, s = 1.7 - i * 0.14, red = C(i % 2 ? '#e8e4dc' : '#c6432f');
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.cyl(paint, 0.09, 0.09, 2.85, x + ox * (s - 0.07), y, z + oz * (s - 0.07), 4, 0, red);
      B.box(paint, s * 2, 0.1, 0.1, x, y + 2.7, z - s, 0, red); B.box(paint, s * 2, 0.1, 0.1, x, y + 2.7, z + s, 0, red); B.box(paint, 0.1, 0.1, s * 2, x - s, y + 2.7, z, 0, red); B.box(paint, 0.1, 0.1, s * 2, x + s, y + 2.7, z, 0, red); } }
  B.finish(world, mergeGeometries, { cast: false, receive: false });
}

// ---------- पवनचक्क्या (सिन्नरच्या डोंगरांची ओळख) ----------
function windmills(world, time) {
  const white = new THREE.MeshLambertMaterial({ color: '#dde2e6' });
  const blade = new THREE.ConeGeometry(0.55, 9, 4); blade.scale(1, 1, 0.25); blade.translate(0, 4.5, 0);
  const rotor = mergeGeometries([0, 1, 2].map((i) => blade.clone().rotateZ((i * Math.PI * 2) / 3)));
  const rotors = [];
  for (const [a, r, y] of [[2.62, 280, 24], [2.72, 290, 27], [2.84, 284, 25], [-2.35, 300, 22], [-2.23, 306, 24]]) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 22 + y, 6), white); mast.position.set(x, (22 + y) / 2 - 2, z); world.add(mast);
    const rot = new THREE.Mesh(rotor, white); rot.position.set(x, 20 + y, z); rot.lookAt(0, 20 + y, 0); world.add(rot);
    rotors.push([rot, a * 3, rot.quaternion.clone()]);
  }
  const spin = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1);
  return (t) => { for (const [m, o, q] of rotors) m.quaternion.copy(q).multiply(spin.setFromAxisAngle(axis, t * 0.7 + o)); };
}

function road(world) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= 60; i++) {
    const z = 41.5 + Math.pow(i / 60, 1.4) * 170, x = roadX(z), w = 2.7;
    pos.push(x - w, 0.015, z, x + w, 0.015, z); uv.push(0, z / 5.4, 1, z / 5.4);
    if (i < 60) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = '#a58f74'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6f6a66'; g.fillRect(24, 0, 208, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '40,36,34' : '200,190,175'},${rnd() * 0.3})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(165,143,116,${between(0.3, 0.8)})`; const x = rnd() < 0.5 ? between(18, 46) : between(208, 240); g.beginPath(); g.arc(x, rnd() * 256, between(2, 9), 0, 7); g.fill(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture(c), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; world.add(m);
}

export function buildLandscape(world, time, small, trees) {
  // जवळची डोंगररांग आणि मागची फिकट निळी रांग
  range(world, { r0: 215, r1: 325, seg: 240, rings: 18, base: 9, near: '#5f8246', far: '#7d8450', haze: '#8ea8c4',
    mesas: [[-2.6, 0.34, 34], [-1.9, 0.16, 26], [-1.25, 0.22, 30], [2.05, 0.12, 37], [2.75, 0.4, 23], [1.35, 0.3, 24], [-0.55, 0.18, 15]] });
  range(world, { r0: 335, r1: 420, seg: 200, rings: 10, base: 20, near: '#58725a', far: '#6b7a68', haze: '#8fabcb',
    mesas: [[-3.0, 0.2, 52], [-1.55, 0.3, 46], [-0.8, 0.12, 38], [0.25, 0.3, 40], [1.75, 0.24, 55], [2.4, 0.1, 40]] });
  road(world);
  farTrees(world, small);
  town(world, small, trees);
  return windmills(world, time);
}
