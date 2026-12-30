// धाग्या डोंगरावरचा शापित वाडा — खेळासाठी रचलेली काल्पनिक गढी.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { texture, relief } from '../textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 31337;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function masonry() {   // भेगा पडलेले अनियमित काळे चिरे
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = 'rgb(35,35,35)'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = -rnd(0, 60); x < 512;) {
    const w = rnd(60, 150), v = rnd(95, 175) | 0;
    for (const off of [0, 512]) {
      g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath();
      g.moveTo(x + off + rnd(3, 9), y + rnd(3, 9)); g.lineTo(x + off + w - rnd(3, 9), y + rnd(2, 10)); g.lineTo(x + off + w - rnd(3, 9), y + 64 - rnd(3, 9)); g.lineTo(x + off + rnd(3, 9), y + 64 - rnd(2, 10)); g.fill();
    }
    x += w;
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < .6 ? '0,0,0' : '255,255,255'},${rnd(.05, .3)})`; g.beginPath(); g.arc(rnd(0, 512), rnd(0, 512), rnd(.5, 4), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.75)';
  for (let i = 0; i < 26; i++) { let x = rnd(0, 512), y = rnd(0, 512); g.lineWidth = rnd(1, 3.5); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rnd(-22, 22); y += rnd(4, 30); g.lineTo(x, y); } g.stroke(); }
  return c;
}
function bannerTexture() {
  const c = canvas(128, 384), g = c.getContext('2d');
  g.fillStyle = '#4a0d10'; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0);
  for (let x = 128; x >= 0; x -= 16) g.lineTo(x, rnd(230, 380));
  g.fill();
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${rnd(.08, .4)})`; g.fillRect(rnd(0, 128), rnd(0, 384), rnd(2, 14), rnd(4, 40)); }
  g.strokeStyle = '#120405'; g.lineWidth = 9; g.beginPath(); g.arc(64, 100, 30, .5, 5.8); g.stroke(); g.beginPath(); g.moveTo(34, 60); g.lineTo(64, 132); g.lineTo(94, 60); g.stroke();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rnd(10, 118), rnd(130, 330), rnd(2, 10), rnd(5, 26), rnd(-.6, .6), 0, 7); g.fill(); }
  return texture(c, true, false);
}
const soft = (() => { let t; return () => { if (t) return t; const c = canvas(128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return (t = new THREE.CanvasTexture(c)); }; })();

export function buildWada(r, { x: CX, z: CZ, y: TOP, strike }) {
  const root = new THREE.Group(); root.position.set(CX, TOP - .3, CZ); r.group.add(root);
  const rock = relief(masonry(), '#4a4148', { strength: 4, mottle: .55, lichen: 0 });
  rock.map.anisotropy = 8;
  const stone = new THREE.MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, roughness: .9 });
  const darker = new THREE.MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, color: '#8d8494', roughness: .95 });
  const bone = new THREE.MeshStandardMaterial({ color: '#b7a98c', roughness: .8 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2a2527', metalness: .8, roughness: .45 });
  const glow = (color, k = 2.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), fog: false });
  const red = glow('#ff2a10'), violet = glow('#9a3cff', 2);
  const bins = new Map(), add = (geo, mat, m) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); (bins.get(mat) || bins.set(mat, []).get(mat)).push(g); };
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => add(geo, mat, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz)));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d, Math.ceil(w / 3), Math.ceil(h / 3), 1);
  const cone = (rad, h, n = 6) => new THREE.ConeGeometry(rad, h, n);

  // तटबंदी: तुटलेली, वर-खाली
  const R = 25, N = 22;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + Math.PI / 2;   // i=0 दक्षिणेला (प्रवेशद्वार)
    if (i === 0) continue;
    const x = Math.cos(a) * R, z = Math.sin(a) * R, ry = -a + Math.PI / 2, gatey = i === 1 || i === N - 1;
    const h = gatey ? 14 : rnd(7, 12.5), w = 2 * Math.PI * R / N + .5;
    put(box(w, h, 3), stone, x, h / 2, z, 0, ry);
    put(box(w + .5, .7, 3.7), darker, x, h - .9, z, 0, ry);
    for (let k = -2; k <= 2; k++) if (rnd() < .72) { const o = k * w / 5, hh = rnd(.7, 2); put(box(w / 8, hh, 1.1), darker, x + Math.cos(ry) * o, h + hh / 2 - .1, z - Math.sin(ry) * o, rnd(-.08, .08), ry, rnd(-.14, .14)); if (rnd() < .5) put(cone(.22, rnd(1.2, 2.8), 4), iron, x + Math.cos(ry) * o, h + hh + .6, z - Math.sin(ry) * o, rnd(-.2, .2), 0, rnd(-.25, .25)); }
    // आधार
    const bx = Math.cos(a + Math.PI / N) * (R + .9), bz = Math.sin(a + Math.PI / N) * (R + .9);
    put(new THREE.CylinderGeometry(.6, 1.6, h * .9, 5), darker, bx, h * .45, bz, 0, rnd(0, 6));
    if (rnd() < .5) put(box(.45, 1.7, .2), rnd() < .6 ? red : violet, Math.cos(a) * (R + 1.6), h * .55, Math.sin(a) * (R + 1.6), 0, ry);
  }
  // बुरुज
  const tower = (x, z, rad, h, lean, roof = true) => {
    const rx = rnd(-lean, lean), rz = rnd(-lean, lean), top = V(x - Math.sin(rz) * h * .9, h, z + Math.sin(rx) * h * .9);
    put(new THREE.CylinderGeometry(rad * .78, rad * 1.22, h, 11, 3), stone, (x + top.x) / 2, h / 2, (z + top.z) / 2, rx, 0, rz);
    put(new THREE.CylinderGeometry(rad * 1.12, rad * .8, 1.7, 11), darker, top.x, h + .5, top.z, rx, 0, rz);
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28; put(cone(.28, rnd(1.6, 3.4), 4), iron, top.x + Math.cos(a) * rad * 1.1, h + 2, top.z + Math.sin(a) * rad * 1.1, Math.sin(a) * .45, 0, -Math.cos(a) * .45); }
    if (roof) put(cone(rad * .92, rad * rnd(2.6, 3.6), 7), darker, top.x, h + 1.3 + rad * 1.6, top.z, rnd(-.1, .1), 0, rnd(-.14, .14));
    else for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, hh = rnd(1, 4); put(box(1, hh, .6), stone, top.x + Math.cos(a) * rad * .8, h + 1 + hh / 2, top.z + Math.sin(a) * rad * .8, rnd(-.2, .2), -a, rnd(-.2, .2)); }
    for (let k = 0; k < 4; k++) { const a = rnd(.2, 2.9), y = rnd(h * .35, h * .85), rr = THREE.MathUtils.lerp(rad * 1.22, rad * .78, y / h) + .05, t = y / h; put(box(.35, 1.5, .25), rnd() < .65 ? red : violet, THREE.MathUtils.lerp(x, top.x, t) + Math.cos(a) * rr, y, THREE.MathUtils.lerp(z, top.z, t) + Math.sin(a) * rr, 0, -a + Math.PI / 2); }
    return top;
  };
  const tips = [];
  for (const [a, h, roof] of [[2.55, 19, true], [3.5, 16, false], [4.4, 23, true], [5.35, 18, true], [6.3, 21, false], [.55, 17, true]]) tips.push(tower(Math.cos(a) * R, Math.sin(a) * R, rnd(2.8, 3.6), h, .06, roof));
  // प्रवेशद्वार: उघडं तोंड
  for (const s of [-1, 1]) tips.push(tower(s * 8.4, R - .5, 3.7, s < 0 ? 20 : 22.5, .035, true));
  const arch = new THREE.Shape();
  arch.moveTo(-6, 0); arch.lineTo(-6, 15.5); arch.lineTo(-2.4, 14.4); arch.lineTo(0, 17.5); arch.lineTo(2.4, 14.4); arch.lineTo(6, 15.5); arch.lineTo(6, 0); arch.lineTo(3.3, 0);
  arch.lineTo(3.3, 4.6); arch.quadraticCurveTo(3.1, 8, 0, 9.6); arch.quadraticCurveTo(-3.1, 8, -3.3, 4.6); arch.lineTo(-3.3, 0); arch.closePath();
  put(new THREE.ExtrudeGeometry(arch, { depth: 3.6, bevelEnabled: true, bevelSize: .2, bevelThickness: .2, bevelSegments: 1 }), stone, 0, 0, R - 2.2);
  for (let k = 0; k <= 12; k++) {   // दात
    const t = k / 12, x = THREE.MathUtils.lerp(-3.15, 3.15, t), y = 9.45 - Math.pow(Math.abs(x) / 3.2, 2.1) * 4.3, len = k % 2 ? rnd(.6, 1.1) : rnd(1.4, 2.5);
    put(cone(.26, len, 5), bone, x, y - len / 2 + .25, R + .9, Math.PI + rnd(-.1, .1), 0, rnd(-.1, .1));
    if (Math.abs(x) > 1.5) { const l2 = rnd(.6, 1.7); put(cone(.28, l2, 5), bone, x, l2 / 2, R + 1.1, rnd(-.15, .15), 0, rnd(-.15, .15)); }
  }
  // तोंडावरचा चेहरा: भुवया, पेटलेले डोळे, शिंगं
  for (const s of [-1, 1]) {
    put(box(3.6, .9, 1.4), darker, s * 2.5, 13.6, R + 1.5, .15, 0, s * .36);
    put(new THREE.SphereGeometry(.85, 12, 8), red, s * 2.25, 12.4, R + 1.25, 0, 0, s * .36, 1.25, .36, .5);
    put(box(1.4, .6, 1), darker, s * 2.5, 11.35, R + 1.5, -.1, 0, s * .22);
    const horn = new THREE.CatmullRomCurve3([V(s * 3.6, 14.6, R), V(s * 7, 17.5, R + 1.2), V(s * 7.6, 21.5, R + 2), V(s * 5.8, 25, R + 3)]);
    for (let k = 0; k < 9; k++) { const p = horn.getPoint(k / 9), q = horn.getPoint((k + 1) / 9), d = q.clone().sub(p), mm = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1)); add(new THREE.CylinderGeometry(.75 * (1 - (k + 1) / 9.3), .75 * (1 - k / 9.3), d.length() * 1.08, 7), bone, mm); }
  }
  put(cone(1, 2.6, 4), darker, 0, 11.6, R + 1.7, Math.PI, Math.PI / 4);
  // आतला किल्ला
  let w = 17, y = 0;
  for (let k = 0; k < 4; k++) {
    const h = [11, 8, 7, 6][k];
    put(box(w, h, w * .72), k % 2 ? darker : stone, 0, y + h / 2, -5, 0, rnd(-.07, .07));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(cone(.55, rnd(3, 5.5), 4), iron, sx * w / 2, y + h + 1.6, -5 + sz * w * .36, sz * .35, 0, -sx * .35);
    for (let i = -1; i <= 1; i++) if (rnd() < .8) put(box(.6, 2.4, .2), rnd() < .5 ? red : violet, i * w * .27, y + h * .55, -5 + w * .36 + .12);
    y += h; w *= .72;
  }
  for (const s of [-1, 1]) {   // शिखरावरची महाकाय शिंगं
    const horn = new THREE.CatmullRomCurve3([V(s * 2, y - 1, -5), V(s * 7, y + 3, -5), V(s * 7.4, y + 9, -4), V(s * 3.6, y + 13, -3)]);
    for (let k = 0; k < 10; k++) { const p = horn.getPoint(k / 10), q = horn.getPoint((k + 1) / 10), d = q.clone().sub(p), mm = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1)); add(new THREE.CylinderGeometry(1.5 * (1 - (k + 1) / 10.4), 1.5 * (1 - k / 10.4), d.length() * 1.08, 6), darker, mm); }
  }
  put(new THREE.OctahedronGeometry(2.1), violet, 0, y + 7, -5, 0, 0, 0, 1, 1.8, 1);
  // वाटेवरचे काटेरी खुंट
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = R + rnd(2, 16), x = s * rnd(4.6, 9), h = rnd(1.4, 3.6); put(cone(rnd(.12, .26), h, 5), rnd() < .25 ? bone : iron, x, h * .34 + (z - R) * -.02, z, rnd(-.45, .45), 0, s * rnd(-.1, .55)); }
  for (let i = 0; i < 90; i++) { const a = rnd(0, 6.28), d = rnd(27, 33); put(new THREE.DodecahedronGeometry(rnd(.3, 1.3), 0), darker, Math.cos(a) * d, rnd(0, .3), Math.sin(a) * d, rnd(0, 3), rnd(0, 3), 0); }

  // साहित्यानुसार एकत्र; भिंतींवर पोत ताणला जाऊ नये
  for (const [mat, list] of bins) {
    const geo = mergeGeometries(list), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5); else uv.setXY(i, (ax > az ? p.getZ(i) : p.getX(i)) / 5, p.getY(i) / 5);
    }
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial; root.add(mesh);
  }

  // आतल्या आगीचं तोंड
  const maw = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
      void main(){ float f = n(v*vec2(5.,4.) - vec2(0., t*1.4)) * .6 + n(v*vec2(11.,9.) - vec2(0., t*2.7)) * .4;
        float heat = pow(1. - v.y, 1.7) * (.45 + f);
        gl_FragColor = vec4(mix(vec3(.015,0.,.02), vec3(3.2,.35,.04), heat), .97); }` });
  const mouth = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 10), maw); mouth.position.set(0, 4.9, R - 1.4); root.add(mouth);

  // साखळ्या
  {
    const spans = [];
    for (let i = 0; i < tips.length; i++) spans.push([tips[i], i % 2 ? V(0, 24, -5) : tips[(i + 1) % tips.length], rnd(2, 6)]);
    const link = new THREE.TorusGeometry(.34, .085, 5, 8), list = [];
    for (const [a, b, sag] of spans) {
      const len = a.distanceTo(b), n = Math.floor(len / .5);
      for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; list.push([p, Math.atan2(b.x - a.x, b.z - a.z), i % 2]); }
    }
    const inst = new THREE.InstancedMesh(link, iron, list.length), q = new THREE.Quaternion(), e = new THREE.Euler(), mm = new THREE.Matrix4();
    list.forEach(([p, yaw, k], i) => inst.setMatrixAt(i, mm.compose(p, q.setFromEuler(e.set(0, yaw + Math.PI / 2, k ? Math.PI / 2 : 0, 'YXZ')), V(1, 1, 1))));
    root.add(inst);
  }
  // फाटके ध्वज
  const banners = [], cloth = new THREE.MeshStandardMaterial({ map: bannerTexture(), alphaTest: .35, side: THREE.DoubleSide, roughness: 1 });
  for (const [bx, by, bz, ry, s] of [[-8.4, 17, R + 4.2, 0, 1.3], [8.4, 19, R + 4.2, 0, 1.4], [0, 27, -5 + 5.4, 0, 1.2], [-R - 3, 12, 0, -Math.PI / 2, 1], [R + 3, 13, 0, Math.PI / 2, 1]]) {
    const geo = new THREE.PlaneGeometry(2.6 * s, 7.8 * s, 6, 14).translate(0, -3.9 * s, 0), mesh = new THREE.Mesh(geo, cloth);
    mesh.position.set(bx, by, bz); mesh.rotation.y = ry; mesh.castShadow = true; root.add(mesh);
    banners.push({ geo, base: geo.attributes.position.array.slice(), phase: rnd(0, 6) });
  }
  // मशाली आणि त्यांचा उजेड
  const flames = [], lights = [];
  for (const [fx, fz] of [[-4.6, R + 3.4], [4.6, R + 3.4], [-6.5, R + 10], [6.5, R + 10]]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.75, .35, .55, 10), iron); bowl.position.set(fx, 1.9, fz); root.add(bowl);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .22, 1.9, 8), iron); post.position.set(fx, .9, fz); root.add(post);
    for (let k = 0; k < 7; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: new THREE.Color(k < 3 ? '#ffb23c' : '#ff3a12').multiplyScalar(k < 3 ? 2.4 : 1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); root.add(s); flames.push({ s, x: fx, z: fz, p: rnd(), sp: rnd(.8, 1.5) }); }
    r.solid(CX + fx, CZ + fz, .8, .8, TOP - 1, TOP + 2);
    if (fz < R + 5) { const l = new THREE.PointLight('#ff4a1c', 60, 26, 1.7); l.position.set(fx, 3, fz); root.add(l); lights.push(l); }
  }
  // ठिणग्या
  const E = 260, ember = new Float32Array(E * 3), seeds = [...Array(E)].map(() => [rnd(-20, 20), rnd(0, 30), rnd(-20, 32), rnd(.6, 2.2)]);
  const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute('position', new THREE.BufferAttribute(ember, 3));
  const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ map: soft(), color: new THREE.Color('#ff6a1c').multiplyScalar(2), size: .34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  embers.frustumCulled = false; root.add(embers);
  // कावळे
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .28, -1, 0, -.1, 0, 0, -.2, 0, 0, .28, 0, 0, -.2, 1, 0, -.1], 3)); wing.computeVertexNormals();
  const CROWS = 46, crows = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#07050a', side: THREE.DoubleSide }), CROWS);
  const flock = [...Array(CROWS)].map(() => [rnd(0, 6.28), rnd(12, 44), rnd(17, 48), rnd(.16, .4) * (rnd() < .5 ? -1 : 1), rnd(0, 6)]);
  crows.frustumCulled = false; root.add(crows);
  // घुमणारे काळे ढग
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: i % 5 ? '#0d0714' : '#3a1252', transparent: true, opacity: rnd(.55, .85), depthWrite: false }));
    s.scale.set(rnd(28, 62), rnd(11, 24), 1); root.add(s); clouds.push([s, rnd(0, 6.28), rnd(2, 52), rnd(44, 66), rnd(.02, .09)]);
  }
  // किल्ल्यामागची लालसर-जांभळी आभा: काळी आकृती उठून दिसते
  for (const [y, sx, sy, color, op] of [[24, 120, 80, '#6a1f9c', .75], [12, 70, 40, '#b2241a', .55], [44, 80, 46, '#7b35c8', .5]]) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    s.position.set(0, y, -34); s.scale.set(sx, sy, 1); root.add(s);
  }
  // वीज
  const bolt = new THREE.Mesh(new THREE.BufferGeometry(), glow('#cbb8ff', 7)); bolt.visible = false; bolt.frustumCulled = false; root.add(bolt);
  let next = 2, flash = 0;
  function lightning() {
    const to = tips[Math.floor(Math.random() * tips.length)].clone().add(V(0, 5, 0)), from = V(to.x + (Math.random() - .5) * 30, 58, to.z + (Math.random() - .5) * 30), pts = [from];
    for (let i = 1; i < 9; i++) pts.push(from.clone().lerp(to, i / 9).add(V((Math.random() - .5) * 6, (Math.random() - .5) * 3, (Math.random() - .5) * 6)));
    pts.push(to);
    bolt.geometry.dispose(); bolt.geometry = mergeGeometries(pts.slice(1).map((p, i) => { const d = p.clone().sub(pts[i]), g = new THREE.CylinderGeometry(.14, .14, d.length(), 4); g.applyMatrix4(new THREE.Matrix4().compose(pts[i].clone().add(p).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g; }));
    flash = 1;
  }

  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let shown = 0;
  return {
    get flash() { return flash; },
    update(t, dt, dist) {
      flash = Math.max(0, flash - dt * 3.2);
      bolt.visible = flash > .35 && (flash > .75 || flash < .55);
      if (dist < 190 && (next -= dt) <= 0) { next = 2.5 + Math.random() * 6; lightning(); strike?.(dist); }
      if (dist > 320) return;
      maw.uniforms.t.value = t;
      for (const b of banners) {
        const p = b.geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const by = b.base[i * 3 + 1], k = -by / 9; p.setZ(i, Math.sin(t * 3.1 + by * .8 + b.phase + b.base[i * 3]) * k * .9 + k * .5); }
        p.needsUpdate = true;
      }
      for (const f of flames) { const u = (t * f.sp + f.p) % 1; f.s.position.set(f.x + Math.sin(t * 5 + f.p * 20) * .18 * u, 2.2 + u * 2.1, f.z + Math.cos(t * 4 + f.p * 20) * .18 * u); f.s.scale.setScalar(1.3 * (1 - u) + .15); }
      lights.forEach((l, i) => (l.intensity = 55 + Math.sin(t * 17 + i * 2) * 14 + Math.sin(t * 29) * 8));
      seeds.forEach(([x, y, z, v], i) => ember.set([x + Math.sin(t * .7 + i) * 1.6, (y + t * v) % 30, z + Math.cos(t * .5 + i * 2) * 1.6], i * 3));
      emberGeo.attributes.position.needsUpdate = true;
      flock.forEach(([a, rad, y, v, ph], i) => {
        const ang = a + t * v, flap = Math.sin(t * 7 + ph);
        q.setFromEuler(e.set(flap * .12, -ang + (v > 0 ? 0 : Math.PI), v > 0 ? -.3 : .3, 'YXZ'));
        mm.compose(V(Math.cos(ang) * rad, y + Math.sin(t * .8 + ph) * 2, Math.sin(ang) * rad), q, V(.9, 1, .9)); crows.setMatrixAt(i, mm);
        wingFlap(i, flap);
      });
      crows.instanceMatrix.needsUpdate = true;
      for (const [s, a, rad, y, v] of clouds) s.position.set(Math.cos(a + t * v) * rad, y, Math.sin(a + t * v) * rad);
      shown++;
    },
  };
  // पंखांची फडफड: रुंदी कमी-जास्त
  function wingFlap(i, flap) { crows.getMatrixAt(i, mm); mm.scale(V(.62 + .38 * Math.abs(flap), 1, 1)); crows.setMatrixAt(i, mm); }
}
