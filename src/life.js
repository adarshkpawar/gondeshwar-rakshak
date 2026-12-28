// परिसरातील जिवंतपणा: फिरणारे पर्यटक, गावठी कुत्री आणि कबुतरे. लढाईच्या जागेपासून दूर.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeHuman } from './human.js';
import { Rig, animate } from './anim.js';
import { rnd, between, canvas, texture, bucket } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const turnTo = (cur, want, k) => cur + Math.atan2(Math.sin(want - cur), Math.cos(want - cur)) * Math.min(1, k);

let blobMat;   // पायाखालची मऊ सावली (पर्यटकांसाठी shadow map पेक्षा हलकी)
export function blob(r) {
  if (!blobMat) {
    const c = canvas(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    blobMat = new THREE.MeshBasicMaterial({ map: texture(c, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), blobMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; return m;
}

// ---------- पर्यटक ----------
function visitor(o) {
  const h = makeHuman(o.body);
  h.root.scale.setScalar(o.size || 1.04); h.rigger = new Rig(h);
  h.root.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  const hips = h.rest.hips.y, B = (bone, geo, mat, at) => h.attach(bone, new THREE.Mesh(geo, mat), at);
  const flare = (top, bottom, height, color, ripple) => {   // कुर्ता / साडीचा घेर
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(bottom + (top - bottom) * Math.pow(t, 0.75), t * height)); }
    const g = new THREE.LatheGeometry(pts, 28), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = 1 + Math.sin(Math.atan2(z, x) * 13) * ripple * (1 - p.getY(i) / height); p.setX(i, x * k); p.setZ(i, z * k * 0.82); }
    g.computeVertexNormals(); return [g, std(color, { side: THREE.DoubleSide, roughness: 0.92 })];
  };
  const drape = (color) => {   // पदर / ओढणी
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.13, hips + 0.06, 0.11], [0.02, hips + 0.22, 0.165], [-0.11, hips + 0.4, 0.12], [-0.15, hips + 0.47, -0.04], [-0.09, hips + 0.2, -0.15], [-0.05, hips - 0.15, -0.19]].map((p) => V(...p))), 24, 0.034, 6);
    B('chest', g, std(color), [0, 0, 0]);
  };
  if (o.saree) {
    const [g, m] = flare(0.17, 0.25, hips - 0.04, o.saree[0], 0.05); B('hips', g, m, [0, 0.07, 0]);
    B('hips', new THREE.TorusGeometry(0.245, 0.016, 5, 28), std(o.saree[1], { metalness: 0.35 }), [0, 0.09, 0]).rotation.x = Math.PI / 2;
    drape(o.saree[0]);
  }
  if (o.kurta) { const [g, m] = flare(0.165, 0.27, hips - h.rest.shin_L.y + 0.06, o.kurta, 0.025); B('hips', g, m, [0, h.rest.shin_L.y - 0.02, 0]); drape(o.scarf); }
  if (o.woman) B('head', new THREE.SphereGeometry(0.058, 12, 8), std('#140e0c', { roughness: 0.5 }), [0, h.V.eye_L[1] - 0.045, -0.085]);
  if (o.topi) { const g = new THREE.CylinderGeometry(0.062, 0.095, 0.07, 10); g.scale(1, 1, 1.18); B('head', g, std('#f4f2ea'), [0, h.V.end.head[1] - 0.012, h.V.eye_L[2] - 0.085]); }
  if (o.bag) B('chest', new THREE.BoxGeometry(0.26, 0.32, 0.13), std(o.bag), [0, h.rest.chest.y + 0.06, -0.19]);
  if (o.phone) B('chest', new THREE.BoxGeometry(0.16, 0.085, 0.012), std('#15171c', { roughness: 0.3 }), [0, h.rest.neck.y + 0.03, 0.44]);
  const root = new THREE.Group(); root.add(h.root, blob(0.42));
  return { ...o, h, root, at: 0, pos: V(o.route[0][0], 0, o.route[0][1]), face: o.face ?? 0, home: o.face ?? 0, pause: between(0, 2), phase: rnd() * 10, moved: 0 };
}

// दक्षिणेच्या प्रवेशद्वारातून येणारे जोडपे, आवारात फिरणारे आजोबा, फोटो काढणारा, पश्चिमेला फेरफटका
const PEOPLE = [
  { body: { variant: 'man', skin: '#b9805a', shirt: '#dfe6ee', pants: '#34394a', shoes: '#3a2a1e', hair: '#150f0c', hairStyle: 'quiff' }, route: [[0.9, 22], [0.9, 40], [1.2, 66]], speed: 0.9 },
  { body: { variant: 'woman', skin: '#bd8460', shirt: '#a8174e', sleeve: 0.5, pants: '#e0a312', shoes: '#4a2c1c', hair: '#140e0c', hairStyle: 'short' }, woman: true, saree: ['#e8a813', '#b2184a'], route: [[2, 22.4], [2, 40.4], [2.3, 66.4]], speed: 0.9, size: 1.02 },
  { body: { variant: 'man', skin: '#c28a63', shirt: '#eef0f4', sleeve: 0.55, pants: '#2f4a70', shoes: '#d8d4cc', hair: '#120d0c', hairStyle: 'short' }, phone: true, route: [[46, 0.7]], face: -1.5708, speed: 0 },
  { body: { variant: 'elder', skin: '#a56b45', shirt: '#f1efe8', sleeve: 1.4, pants: '#ece8dd', shoes: '#3b2718', hair: '#c9c6be', hairStyle: 'short', mustache: '#d8d5cd' }, topi: true, route: [[28, 21], [13, 23], [11, 31], [25, 31]], loop: true, speed: 0.65 },
  { body: { variant: 'woman', skin: '#b47a55', shirt: '#0f7a86', sleeve: 1.3, pants: '#efe7da', shoes: '#4a2c1c', hair: '#160f0c', hairStyle: 'short' }, woman: true, kurta: '#0f7a86', scarf: '#f08a3c', bag: '#5a3a28', route: [[-35.5, -24], [-35.5, 24]], speed: 0.95 },
];

// ---------- कुत्रे ----------
function dog(coat, chest) {
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true }), C = (h) => new THREE.Color(h), mat = C(coat), pale = C(chest), dark = C('#1d1612');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const group = (x, y, z, parent, fill) => {   // एका सांध्याचे सर्व भाग एकाच mesh मध्ये
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const B = bucket();
    fill({
      ball: (c, rx, ry, rz, px, py, pz) => { const s = new THREE.SphereGeometry(1, 10, 7); s.scale(rx, ry, rz); B.add(paint, s, px, py, pz, 0, 0, 0, c); },
      bone: (c, r0, r1, len, rx = 0) => { const s = new THREE.CylinderGeometry(r0, r1, len, 7); s.translate(0, -len / 2, 0); B.add(paint, s, 0, 0, 0, 0, rx, 0, c); },
      add: (c, geo, px, py, pz, rz = 0) => B.add(paint, geo, px, py, pz, 0, 0, rz, c),
    });
    B.finish(g, mergeGeometries, { cast: false }); return g;
  };
  group(0, 0, 0, body, ({ ball }) => { ball(mat, 0.13, 0.15, 0.3, 0, 0.45, -0.02); ball(mat, 0.135, 0.17, 0.17, 0, 0.47, 0.18); ball(pale, 0.1, 0.13, 0.13, 0, 0.42, 0.23); ball(mat, 0.11, 0.13, 0.15, 0, 0.47, -0.22); });
  const head = group(0, 0.55, 0.3, body, ({ ball, bone, add }) => {
    bone(mat, 0.085, 0.07, 0.17, -2.45);
    ball(mat, 0.09, 0.09, 0.1, 0, 0.13, 0.13); ball(pale, 0.048, 0.043, 0.085, 0, 0.1, 0.22); ball(dark, 0.022, 0.018, 0.02, 0, 0.11, 0.3);
    for (const k of [-1, 1]) { ball(dark, 0.011, 0.011, 0.008, k * 0.04, 0.155, 0.212); const ear = new THREE.ConeGeometry(0.035, 0.1, 6); ear.scale(1, 1, 0.5); add(mat, ear, k * 0.06, 0.23, 0.1, -k * 0.3); }
  });
  const legs = [[-0.08, 0.2], [0.08, 0.2], [-0.085, -0.22], [0.085, -0.22]].map(([x, z]) => {
    const hip = group(x, 0.43, z, body, ({ bone }) => bone(mat, 0.048, 0.028, 0.22));
    const knee = group(0, -0.22, 0, hip, ({ bone, ball }) => { bone(mat, 0.028, 0.02, 0.2); ball(pale, 0.03, 0.022, 0.045, 0, -0.2, 0.015); });
    return [hip, knee];
  });
  const tail = group(0, 0.53, -0.33, body, ({ add }) => add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.1, -0.1), V(0, 0.24, -0.11), V(0, 0.29, -0.03)]), 10, 0.022, 5), 0, 0, 0));
  root.add(blob(0.38));
  return { root, body, head, legs, tail };
}

// ---------- कबुतरे ----------
function pigeons(world, spots) {
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), C = (h) => new THREE.Color(h), B = bucket(), g = new THREE.Group();
  const ball = (rx, ry, rz, x, y, z, color) => { const s = new THREE.SphereGeometry(1, 8, 6); s.scale(rx, ry, rz); B.add(paint, s, x, y, z, 0, 0, 0, C(color)); };
  ball(0.065, 0.062, 0.12, 0, 0.11, 0, '#7d8694'); ball(0.042, 0.045, 0.042, 0, 0.19, 0.09, '#5b6270'); ball(0.037, 0.035, 0.03, 0, 0.155, 0.075, '#4f7d6a'); ball(0.01, 0.01, 0.028, 0, 0.183, 0.135, '#d8a15a');
  ball(0.04, 0.012, 0.075, 0, 0.115, -0.13, '#3f4550');
  for (const k of [-1, 1]) B.cyl(paint, 0.006, 0.006, 0.055, k * 0.028, 0, 0.01, 4, 0, C('#c2584f'));
  B.finish(g, mergeGeometries, { cast: false, receive: false });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.07, 0.22, 0, -0.01, 0, 0, -0.08, 0.22, 0, -0.01, 0.2, 0, -0.09, 0, 0, -0.08], 3)); wing.computeVertexNormals();
  const birds = spots.flatMap(([x, z, n]) => [...Array(n)].map(() => ({ home: V(x + between(-1.8, 1.8), 0.04, z + between(-1.4, 1.4)), pos: V(), vel: V(), face: rnd() * 6.283, mode: 0, t: rnd() * 9, wait: between(0.3, 3), step: 0, air: 0 })));
  birds.forEach((b) => b.pos.copy(b.home));
  const bodies = new THREE.InstancedMesh(g.children[0].geometry, paint, birds.length), wings = new THREE.InstancedMesh(wing, new THREE.MeshLambertMaterial({ color: '#8a93a2', side: THREE.DoubleSide }), birds.length * 2);
  for (const m of [bodies, wings]) { m.frustumCulled = false; world.add(m); }
  const d = new THREE.Object3D(), w = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  return (dt, focus) => {
    birds.forEach((b, i) => {
      b.t += dt;
      const dx = b.pos.x - focus.x, dz = b.pos.z - focus.z, dist = Math.hypot(dx, dz);
      if (b.mode === 0) {
        if (dist < 4.5) { b.mode = 1; b.air = 0; const l = dist || 1; b.vel.set((dx / l) * between(3, 6) + between(-1.5, 1.5), between(2.5, 4.5), (dz / l) * between(3, 6) + between(-1.5, 1.5)); }
        else if ((b.wait -= dt) < 0) { b.wait = between(0.5, 3.5); b.face += between(-1.6, 1.6); b.step = 0.5; }
        if (b.step > 0) { b.step -= dt; b.pos.x += Math.sin(b.face) * dt * 0.35; b.pos.z += Math.cos(b.face) * dt * 0.35; if (b.pos.distanceTo(b.home) > 2.4) b.face = Math.atan2(b.home.x - b.pos.x, b.home.z - b.pos.z); }
      } else {
        b.air += dt;
        const back = b.air > 7 && (b.home.x - focus.x) ** 2 + (b.home.z - focus.z) ** 2 > 60;
        const tx = back ? b.home.x : b.home.x + Math.cos(b.t * 0.8 + i) * 7, tz = back ? b.home.z : b.home.z + Math.sin(b.t * 0.8 + i) * 7;
        const ty = back ? b.home.y + Math.min(4, Math.hypot(tx - b.pos.x, tz - b.pos.z) * 0.6) : 5 + (i % 4) * 0.5;
        const k = Math.min(1, dt * (b.air < 1 ? 0.3 : back ? 2 : 1.1));
        b.vel.x += ((tx - b.pos.x) * 1.1 - b.vel.x) * k; b.vel.z += ((tz - b.pos.z) * 1.1 - b.vel.z) * k; b.vel.y += ((ty - b.pos.y) * 1.6 - b.vel.y) * k;
        b.vel.clampLength(0, 7.5); b.pos.addScaledVector(b.vel, dt); b.face = Math.atan2(b.vel.x, b.vel.z);
        if (b.pos.y < b.home.y) b.pos.y = b.home.y;
        if (back && b.pos.distanceTo(b.home) < 0.25) { b.mode = 0; b.pos.copy(b.home); b.vel.set(0, 0, 0); }
      }
      const peck = b.mode === 0 && !(b.step > 0) && Math.sin(b.t * 6 + i) > 0.55 ? 0.55 : 0;
      d.position.copy(b.pos); d.rotation.set(peck, b.face, 0, 'YXZ'); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix);
      const a = b.mode ? Math.sin(b.t * 24 + i) * 0.95 : -1.3;   // जमिनीवर पंख मिटलेले
      for (const k of [-1, 1]) {
        w.makeTranslation(k * 0.045, 0.14, 0).multiply(tmp.makeRotationZ(k * a)).multiply(tmp.makeScale(k * (b.mode ? 1 : 0.4), 1, 1));
        wings.setMatrixAt(i * 2 + (k > 0 ? 1 : 0), w.premultiply(d.matrix));
      }
    });
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
}

export function buildLife(world, small) {
  const people = (small ? [PEOPLE[1], PEOPLE[2]] : PEOPLE).map(visitor);
  people.forEach((p) => world.add(p.root));
  const dogs = [
    { d: dog('#b7854f', '#e2cba2'), route: [[43, 9], [53, 11], [50, 23], [38, 12]], pos: V(43, 0, 9), at: 0, face: 0, pause: 1, phase: 0, speed: 1.3, loop: true },
    { d: dog('#d8c7a4', '#efe6d0'), lie: true, pos: V(-5.6, 0, 31.5), face: 1.2 },
  ];
  dogs.forEach((g) => world.add(g.d.root));
  const flock = pigeons(world, [[51, 0.6, small ? 7 : 12], [1.5, 29, small ? 4 : 8], [-27, 8, small ? 0 : 6]]);
  const focus = V(1e4, 0, 0), dir = V(), tmp = V();

  const stroll = (p, dt, reach) => {   // waypoint पासून waypoint; टोकाला थोडे थांबणे
    if (p.route.length < 2 || p.pause > 0) { p.pause -= dt; return 0; }
    let next = p.at + (p.back ? -1 : 1); if (p.loop) next = (next + p.route.length) % p.route.length;
    const [tx, tz] = p.route[next], dx = tx - p.pos.x, dz = tz - p.pos.z, l = Math.hypot(dx, dz);
    if (l < reach) { p.at = next; if (!p.loop && (next === 0 || next === p.route.length - 1)) { p.back = next !== 0; p.pause = between(2, 6); } return 0; }
    p.face = turnTo(p.face, Math.atan2(dx, dz), dt * 4);
    p.pos.x += (dx / l) * p.speed * dt; p.pos.z += (dz / l) * p.speed * dt;
    return p.speed;
  };

  return {
    update(t, dt, camera) {
      // खेळाडू साधारण कॅमेऱ्यासमोर ६ मीटरवर असतो
      if (camera) { camera.getWorldDirection(dir); focus.copy(camera.position); const l = Math.hypot(dir.x, dir.z) || 1; focus.x += (dir.x / l) * 6; focus.z += (dir.z / l) * 6; }
      // कॅमेऱ्यामागे किंवा फार दूर असलेले पात्र रेखाटत/हलवत नाही
      const seen = (pos) => { if (!camera) return true; tmp.set(pos.x, 1, pos.z).sub(camera.position); const l = tmp.length(); return l < 60 && (l < 7 || tmp.dot(dir) > l * 0.3); };
      for (const p of people) {
        const near = Math.hypot(p.pos.x - focus.x, p.pos.z - focus.z) < 2.2;
        let speed = 0;
        if (near) p.face = turnTo(p.face, Math.atan2(focus.x - p.pos.x, focus.z - p.pos.z), dt * 3);
        else { speed = stroll(p, dt, 0.35); if (!p.speed) p.face = turnTo(p.face, p.home, dt * 3); }
        p.moved += (speed - p.moved) * Math.min(1, dt * 6);
        p.root.position.copy(p.pos); p.root.rotation.y = p.face;
        p.root.visible = seen(p.pos);
        if (!p.root.visible) continue;
        const rig = p.h.rigger;
        animate(rig, { dt, t: t + p.phase, speed: p.moved / p.h.root.scale.y, still: true });
        if (p.phone && !near) for (const [s, k] of [['L', 1], ['R', -1]]) rig.arm(s, V(k * 0.22, -0.72, 0.62).normalize(), V(-k * 0.55, 0.62, 0.6).normalize(), null, 0.5);
      }
      for (const g of dogs) {
        const { d } = g, run = g.lie ? 0 : stroll(g, dt, 0.4);
        if (!g.lie) { const l = Math.hypot(g.pos.x - focus.x, g.pos.z - focus.z); if (l < 2) { g.pos.x += ((g.pos.x - focus.x) / (l || 1)) * dt * 2.5; g.pos.z += ((g.pos.z - focus.z) / (l || 1)) * dt * 2.5; } }
        d.root.position.copy(g.pos); d.root.rotation.y = g.face; d.root.visible = seen(g.pos);
        if (!d.root.visible) continue;
        if (g.lie) {
          d.body.position.y = -0.3 + Math.sin(t * 2.2) * 0.004;
          d.legs.forEach(([hip, knee], i) => { hip.rotation.x = i < 2 ? -1.45 : -1.3; hip.rotation.z = i % 2 ? 0.12 : -0.12; knee.rotation.x = i < 2 ? -0.1 : 2.5; });
          d.head.rotation.set(Math.sin(t * 0.4) * 0.12, Math.sin(t * 0.23) * 0.6, 0); d.tail.rotation.set(-1.9, Math.sin(t * 1.3) * 0.25, 0);
        } else {
          g.phase += dt * run * 7;
          d.legs.forEach(([hip, knee], i) => { const ph = g.phase + (i === 0 || i === 3 ? 0 : Math.PI), m = run ? 1 : 0; hip.rotation.x = Math.sin(ph) * 0.5 * m; knee.rotation.x = Math.max(0, Math.cos(ph)) * (i < 2 ? 0.8 : -0.6) * m; });
          d.body.position.y = run ? Math.abs(Math.sin(g.phase)) * 0.02 : 0;
          d.head.rotation.set(run ? 0.05 : Math.max(0, Math.sin(t * 0.7)) * 0.75, run ? 0 : Math.sin(t * 0.5) * 0.4, 0); d.tail.rotation.set(0, 0, Math.sin(t * 9) * 0.4);
        }
      }
      flock(dt, focus);
    },
  };
}
