// विराट देवदर्शन: आकाशात उभी शिव, विष्णू आणि हनुमान रूपं.
// तीनही रूपं खेळातल्याच मानवी mesh वर बनवली आहेत; मुकुट, आभूषणे आणि आयुधे code मध्ये घडवली आहेत.
// मूळ, आदरपूर्वक कलात्मक मांडणी — कोणत्याही चित्रपट/खेळातील रूपाची नक्कल नाही.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeHuman } from '../human.js';
import { Rig } from '../anim.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
let seed = 41;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- दिव्य material ----------
// दिवसा-रात्री सारखंच दिसावं म्हणून प्रकाश shader मध्येच: मुख्य दिवा, भरण, कडेचं तेज आणि तारे.
const VERT = `
#include <common>
#include <color_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vN, vW, vO;
void main(){
  #include <color_vertex>
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz; vO = position;
  vN = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `
#include <common>
#include <color_pars_fragment>
uniform vec3 uColor, uAura;
uniform float uMetal, uGlow, uStars, uPattern, uTime, uReveal, uBase, uFade, uScale;
varying vec3 vN, vW, vO;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 base = uColor;
  #ifdef USE_COLOR
    base *= vColor;
  #endif
  if(uPattern > 1.5){        // पीतांबर: जरीचे आडवे पट्टे आणि बुट्टे
    float band = smoothstep(.86, .93, sin(vO.y * 62.));
    float buti = step(.83, sin(vO.x * 190.) * sin(vO.y * 170.));
    base = mix(base, vec3(1.0, .72, .25), max(band, buti * .7));
  } else if(uPattern > .5){  // व्याघ्रचर्म
    float s = sin(vO.y * 70. + sin(vO.x * 55. + vO.z * 40.) * 3.2);
    base = mix(base, vec3(.035, .014, .004), smoothstep(.45, .75, s));
  }
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  vec3 v = normalize(cameraPosition - vW);
  vec3 kd = normalize(vec3(.55, .62, .56));
  float key = max(dot(n, kd), 0.);
  float fill = max(dot(n, normalize(vec3(-.75, .05, .35))), 0.);
  float rim = pow(1. - clamp(dot(n, v), 0., 1.), 2.4);
  vec3 col;
  if(uMetal > .5){
    vec3 r = reflect(-v, n);
    float env = smoothstep(-.6, .9, r.y) * .75 + .25 * smoothstep(.55, 1., sin(r.x * 5. + r.y * 3.));
    col = base * (.22 + 1.05 * env + .35 * key);
    col += vec3(1., .92, .7) * pow(max(dot(r, kd), 0.), 26.) * 1.5 + uAura * rim * .55;
  } else {
    col = base * (.22 + .8 * key) + base * uAura * fill * .85 + uAura * rim * .78;
    col += base * base * pow(max(1. - key, 0.), 2.) * .12;
  }
  vec3 cell = floor(vO * 150.);
  float star = step(.9935, h3(cell)) * (.45 + .55 * sin(uTime * 2.4 + h3(cell + 7.) * 40.));
  col += vec3(.85, .92, 1.) * max(star, 0.) * uStars;
  col += base * uGlow;
  float a = uReveal * smoothstep(uBase, uBase + max(uFade, .01), vW.y);
  if(a < .004) discard;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function celestial(shared, { color = '#ffffff', vertex = false, metal = 0, glow = 0, stars = 0, pattern = 0 } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, fog: false,
    vertexColors: vertex,
    uniforms: {
      uColor: { value: new THREE.Color(color) }, uMetal: { value: metal }, uGlow: { value: glow },
      uStars: { value: stars }, uPattern: { value: pattern }, ...shared,
    },
  });
  return m;
}

// ---------- मूळ देह ----------
function body(shared, spec) {
  const h = makeHuman(spec.human);
  h.rigger = new Rig(h);
  // प्रत्येक mesh ला दिव्य material
  h.rig.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const old = o.material, vertex = !!old.vertexColors;
    const isSkin = !!o.morphTargetInfluences;
    o.material = celestial(shared, {
      color: vertex ? '#ffffff' : '#' + old.color.getHexString(), vertex,
      stars: isSkin ? spec.stars : spec.stars * .25,
      pattern: !isSkin && o.userData.cloth !== false ? spec.pattern : 0,
    });
    o.material.userData.skin = isSkin;
    if (isSkin) h.skinMesh = o;
    o.castShadow = o.receiveShadow = false;
    o.renderOrder = 3;
  });
  // शरीराच्या पृष्ठभागावर दागिने बसवण्यासाठी पुढची खोली
  const P = h.V.P, idx = h.skinMesh.geometry.attributes.skinIndex, names = h.skinMesh.skeleton.bones.map((b) => b.name);
  h.front = (x, y, part = /^(hips|spine|chest|clav|neck|thigh)/) => {
    let z = -1;
    for (let i = 0; i < idx.count; i++) {
      if (!part.test(names[idx.getX(i)])) continue;
      const dy = P[i * 3 + 1] - y; if (dy > .022 || dy < -.022) continue;
      const dx = P[i * 3] - x; if (dx > .022 || dx < -.022) continue;
      z = Math.max(z, P[i * 3 + 2]);
    }
    return z < -.9 ? .05 : z;
  };
  return h;
}

function softLips(h, tint) {
  const col = h.skinMesh.geometry.attributes.color, p = h.skinMesh.geometry.attributes.position, m = h.V.mouth;
  const lip = new THREE.Color(tint), base = new THREE.Color(col.getX(0), col.getY(0), col.getZ(0)), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) >= .028 || Math.abs(p.getY(i) - m[1]) >= .012 || p.getZ(i) < m[2] - .024 || p.getY(i) < h.rest.neck.y) continue;
    c.copy(base).lerp(lip, .55); col.setXYZ(i, c.r, c.g, c.b);
  }
}

// दुसरी भुजांची जोडी: त्याच शरीराची प्रत, ज्यात फक्त हात ठेवले आहेत
function extraArms(shared, spec) {
  const h = body(shared, spec);
  const names = h.skinMesh.skeleton.bones.map((b) => b.name);
  h.rig.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (o !== h.skinMesh) { o.visible = false; return; }
    const g = o.geometry, si = g.attributes.skinIndex, src = g.index.array, keep = [];
    const arm = (i) => /^(uarm|farm|hand|fing|fingb)_/.test(names[si.getX(i)]);
    for (let t = 0; t < src.length; t += 3) if (arm(src[t]) && arm(src[t + 1]) && arm(src[t + 2])) keep.push(src[t], src[t + 1], src[t + 2]);
    g.setIndex(keep);
  });
  return h;
}

// ---------- छोट्या भूमिती ----------
function kit(h, shared) {
  const mats = {
    gold: celestial(shared, { color: '#ffbe3d', metal: 1, glow: .08 }),
    ruby: celestial(shared, { color: '#d3152c', metal: 1, glow: .55 }),
    emerald: celestial(shared, { color: '#0fae6a', metal: 1, glow: .5 }),
    pearl: celestial(shared, { color: '#fff6e0', metal: 1, glow: .2 }),
    bead: celestial(shared, { color: '#5a2410' }),
    ash: celestial(shared, { color: '#eef4ff', glow: .55 }),
    red: celestial(shared, { color: '#b5120c' }),
    flame: celestial(shared, { color: '#ffb02e', glow: 1.4 }),
    moon: celestial(shared, { color: '#dff1ff', glow: 1.7 }),
    hair: celestial(shared, { color: '#2a170c' }),
    snake: celestial(shared, { color: '#3d4a2a', stars: .2 }),
    silver: celestial(shared, { color: '#c9d6e8', metal: 1, glow: .1 }),
  };
  const add = (parent, geo, mat) => {
    const m = new THREE.Mesh(geo, typeof mat === 'string' ? mats[mat] : mat);
    m.renderOrder = 3; parent.add(m); return m;
  };
  // हाडाला जोडलेला गट: जागा विश्रांती-स्थितीच्या निर्देशांकात
  const on = (bone, at) => { const g = new THREE.Group(); h.attach(bone, g, at); return g; };
  const sphere = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
  const tube = (pts, r, seg = 60, sides = 7, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, sides, closed);
  const beads = (parent, curve, n, r, mat, every) => {
    const main = [], gems = [];
    for (let i = 0; i < n; i++) {
      const p = curve.getPointAt(i / n);
      const g = sphere(every && i % every === 0 ? r * 1.6 : r, 8, 6).translate(p.x, p.y, p.z);
      (every && i % every === 0 ? gems : main).push(g);
    }
    add(parent, mergeGeometries(main), mat);
    if (gems.length) add(parent, mergeGeometries(gems), 'gold');
  };
  // हातावरची कडी (बाजूबंद/कंकण): हाडाच्या अक्षाभोवती
  const band = (side, seg, at, radius, mat = 'gold', width = .008) => {
    const from = h.rest[seg + '_' + side], to = h.rest[(seg === 'uarm' ? 'farm_' : seg === 'farm' ? 'hand_' : 'foot_') + side];
    const d = to.clone().sub(from), g = on(seg + '_' + side, from.clone().addScaledVector(d, at).toArray());
    g.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize());
    add(g, new THREE.TorusGeometry(radius, width, 8, 28), mat);
    add(g, new THREE.TorusGeometry(radius, width * .5, 6, 28), 'ruby').position.z = width * 1.5;
    return g;
  };
  // हात ठेवलेल्या जागेवर वस्तू: pose लावल्यानंतर rig निर्देशांकात
  const palm = (side, out = .09) => {
    h.rig.updateMatrixWorld(true);
    const a = h.bones['hand_' + side].getWorldPosition(V()), b = h.bones['fing_' + side].getWorldPosition(V());
    const inv = h.rig.matrixWorld.clone().invert();
    a.applyMatrix4(inv); b.applyMatrix4(inv);
    return a.addScaledVector(b.sub(a).normalize(), out);
  };
  return { mats, add, on, sphere, tube, beads, band, palm };
}

// मनगट वळवून तळवा हव्या दिशेला (rig निर्देशांक)
function orientPalm(rig, side, finger, palmDir) {
  const hand = 'hand_' + side;
  rig.aim(hand, finger);
  const axis = rig.dir[hand].clone().applyQuaternion(rig.W[hand]).normalize();
  const normal = V().crossVectors(rig.curl[side], rig.dir[hand]).applyQuaternion(rig.W[hand]).normalize();
  const want = palmDir.clone().addScaledVector(axis, -palmDir.dot(axis)).normalize();
  const twist = Math.atan2(axis.dot(normal.clone().cross(want)), normal.dot(want));
  rig.set(hand, new THREE.Quaternion().setFromAxisAngle(axis, twist).multiply(rig.W[hand]));
  rig.h.bones['fing_' + side].quaternion.setFromAxisAngle(rig.curl[side], .08);
  rig.h.bones['fingb_' + side].quaternion.setFromAxisAngle(rig.curl[side], .1);
}
const N = (x, y, z) => V(x, y, z).normalize();
const armPose = (rig, s, upper, fore, curl = .3) => rig.arm(s, N(...upper), N(...fore), null, curl);

// ---------- सामायिक अलंकार ----------
function eyes(h, k, color = '#ffffff') {
  const e = h.V.eye_L;
  for (const s of [-1, 1]) {
    const g = k.on('head', [s * e[0], e[1], e[2] + .0118]);
    k.add(g, k.sphere(.0042, 10, 8), 'moon').scale.set(1.5, .55, .4);
  }
}
function jewellery(h, k, { mala = true, belt = true, kundal = true } = {}) {
  const e = h.V.eye_L, chest = k.on('chest', h.rest.chest.toArray()), c = h.rest.chest;
  const line = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, y, lift = .009]) => V(x, y, h.front(x, y) + lift).sub(c)));
  // कंठा आणि हार
  const collar = line([[-.085, 1.355], [-.05, 1.325], [0, 1.305], [.05, 1.325], [.085, 1.355]]);
  k.add(chest, new THREE.TubeGeometry(collar, 40, .0085, 8), 'gold');
  k.beads(chest, collar, 16, .0075, 'ruby');
  if (mala) {
    const long = line([[-.1, 1.34], [-.085, 1.25], [-.05, 1.16], [0, 1.11], [.05, 1.16], [.085, 1.25], [.1, 1.34]]);
    k.beads(chest, long, 46, .008, 'pearl', 9);
  }
  k.add(chest, k.sphere(.019), 'ruby').position.copy(V(0, 1.235, h.front(0, 1.235) + .014).sub(c));
  k.add(chest, new THREE.TorusGeometry(.024, .006, 8, 20), 'gold').position.copy(V(0, 1.235, h.front(0, 1.235) + .012).sub(c));
  if (kundal) for (const s of [-1, 1]) {
    const g = k.on('head', [s * .082, e[1] - .046, .03]);
    g.rotation.y = s * .25;
    k.add(g, new THREE.TorusGeometry(.021, .006, 8, 24), 'gold').rotation.y = Math.PI / 2;
    k.add(g, k.sphere(.009), 'ruby').position.y = -.026;
  }
  for (const s of ['L', 'R']) {
    k.band(s, 'uarm', .42, .05);
    k.band(s, 'farm', .9, .03);
    k.band(s, 'farm', .76, .034);
  }
  if (belt) {
    const hips = k.on('hips', h.rest.hips.toArray()), y = h.rest.hips.y + .085;
    const ring = k.add(hips, new THREE.TorusGeometry(.133, .016, 10, 48), 'gold');
    ring.rotation.x = Math.PI / 2; ring.position.y = y - h.rest.hips.y; ring.scale.set(1.06, .82, 1);
    k.add(hips, k.sphere(.024), 'emerald').position.set(0, y - h.rest.hips.y, .118);
    for (let i = -3; i <= 3; i++) {
      const drop = k.add(hips, new THREE.ConeGeometry(.012, .055 + .02 * (3 - Math.abs(i)), 6), 'gold');
      drop.position.set(i * .03, y - h.rest.hips.y - .045 - .009 * (3 - Math.abs(i)), .122 - .004 * i * i); drop.rotation.x = Math.PI;
    }
  }
}
// थरांचा किरीट
function crown(h, k, height = 1) {
  const top = h.V.end.head[1], g = k.on('head', [0, top - .046, .012]);
  const profile = [[.104, 0], [.108, .022], [.093, .034], [.095, .062], [.074, .072], [.078, .105], [.056, .114], [.059, .148], [.036, .158], [.038, .182], [.014, .196], [.02, .222], [.001, .246]];
  k.add(g, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y * height)), 36), 'gold');
  for (const [r, y, n, m] of [[.108, .022, 14, 'ruby'], [.093, .068, 12, 'emerald'], [.075, .11, 10, 'ruby'], [.056, .153, 8, 'emerald']])
    for (let i = 0; i < n; i++) { const a = i / n * TAU; k.add(g, k.sphere(.0085), m).position.set(Math.sin(a) * r, y * height, Math.cos(a) * r); }
  for (let i = -3; i <= 3; i++) {   // पुढचा पर्णाकार टोप
    const a = i * .27, leaf = k.add(g, new THREE.ConeGeometry(.019, .075 - Math.abs(i) * .008, 4), 'gold');
    leaf.position.set(Math.sin(a) * .108, .05, Math.cos(a) * .108); leaf.rotation.y = a; leaf.scale.z = .3;
  }
  k.add(g, k.sphere(.018), 'ruby').position.set(0, .046 * height, .111);
}

// ---------- आयुधे ----------
function trident(k, parent, length = 2.45) {
  const g = new THREE.Group(); parent.add(g);
  k.add(g, new THREE.CylinderGeometry(.017, .022, length, 14), 'gold').position.y = length / 2;
  for (const y of [.25, .28, length - .18, length - .06]) k.add(g, new THREE.TorusGeometry(.026, .008, 8, 20), 'gold').position.y = y, g.children.at(-1).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.y = length; g.add(head);
  const blade = (x, y, sx, sy) => { const m = k.add(head, new THREE.ConeGeometry(.038, sy, 8), 'silver'); m.position.set(x, y, 0); m.scale.set(sx, 1, .26); return m; };
  blade(0, .2, 1, .4);
  for (const s of [-1, 1]) {
    k.add(head, k.tube([V(0, -.02), V(s * .09, .015), V(s * .145, .09), V(s * .13, .19)], .016, 30, 8), 'gold');
    blade(s * .13, .27, .72, .19).rotation.z = s * .05;
    blade(s * .165, .14, .5, .1).rotation.z = -s * 1.1;
  }
  k.add(head, k.sphere(.034), 'ruby').position.y = .015;
  // डमरू
  const d = new THREE.Group(); d.position.set(0, length - .22, .045); d.rotation.z = .35; g.add(d);
  for (const s of [-1, 1]) {
    const c = k.add(d, new THREE.CylinderGeometry(.062, .02, .085, 20, 1, true), 'bead'); c.position.y = s * .042; c.rotation.x = s > 0 ? 0 : Math.PI;
    const skin = k.add(d, new THREE.CircleGeometry(.062, 24), 'pearl'); skin.position.y = s * .085; skin.rotation.x = -s * Math.PI / 2;
    k.add(d, k.tube([V(0, .02 * s, .02), V(.055, .03 * s, .03), V(.09, -.08 + .03 * s, .02)], .0035, 16, 5), 'red');
    k.add(d, k.sphere(.012), 'gold').position.set(.09, -.08 + .03 * s, .02);
  }
  return g;
}
function mace(k, parent, length = 1.15) {
  const g = new THREE.Group(); parent.add(g);
  k.add(g, new THREE.CylinderGeometry(.022, .026, length * .72, 14), 'gold').position.y = length * .36;
  for (const y of [0, .09, length * .7]) { const t = k.add(g, new THREE.TorusGeometry(.036, .012, 8, 20), 'gold'); t.position.y = y; t.rotation.x = Math.PI / 2; }
  k.add(g, k.sphere(.03), 'ruby').position.y = -.035;
  const head = new THREE.Group(); head.position.y = length * .86; g.add(head);
  const profile = []; for (let i = 0; i <= 24; i++) { const t = i / 24, r = Math.sin(t * Math.PI) ** .7 * .16 * (1 - .2 * t) + .03; profile.push(new THREE.Vector2(r, (t - .5) * .36)); }
  const flute = new THREE.LatheGeometry(profile, 48), p = flute.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), f = 1 + .09 * Math.abs(Math.sin(Math.atan2(x, z) * 6)); p.setX(i, x * f); p.setZ(i, z * f); }
  flute.computeVertexNormals(); k.add(head, flute, 'gold');
  for (const [y, r] of [[-.09, .15], [0, .176], [.1, .128]]) { const t = k.add(head, new THREE.TorusGeometry(r, .009, 8, 40), 'gold'); t.position.y = y; t.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add(head, k.sphere(.016), 'ruby').position.set(Math.sin(a) * .183, 0, Math.cos(a) * .183); }
  k.add(head, new THREE.ConeGeometry(.045, .14, 12), 'gold').position.y = .24;
  return g;
}
function chakra(k, parent) {
  const g = new THREE.Group(); parent.add(g);
  const spin = new THREE.Group(); g.add(spin);
  k.add(spin, new THREE.TorusGeometry(.17, .017, 10, 64), 'gold');
  k.add(spin, new THREE.TorusGeometry(.125, .007, 8, 64), 'flame');
  k.add(spin, new THREE.TorusGeometry(.045, .016, 8, 32), 'gold');
  k.add(spin, k.sphere(.028), 'ruby');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = k.add(spin, new THREE.ConeGeometry(.016, .13, 4), 'gold'); s.position.set(-Math.sin(a) * .1, Math.cos(a) * .1, 0); s.rotation.z = a; }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, t = k.add(spin, new THREE.ConeGeometry(.02, .075, 4), 'flame'); t.position.set(-Math.sin(a) * .214, Math.cos(a) * .214, 0); t.rotation.z = a - .5; t.scale.z = .35; }
  return { g, spin };
}
function conch(k, parent) {
  const g = new THREE.Group(); parent.add(g);
  const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new THREE.Vector2(Math.max(.002, Math.sin(t ** .72 * Math.PI) * .082 * (1 - t * .35)), (t - .5) * .25)); }
  const geo = new THREE.LatheGeometry(pts, 40), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), f = 1 + .1 * Math.max(0, Math.sin(a * 2 + y * 75)) ** 2; p.setX(i, x * f); p.setZ(i, z * f); }
  geo.computeVertexNormals(); k.add(g, geo, 'pearl');
  k.add(g, k.tube([V(0, .12, 0), V(.012, .15, 0), V(0, .165, .01)], .006, 12, 6), 'gold');
  k.add(g, new THREE.TorusGeometry(.03, .007, 8, 24), 'gold').position.y = -.11; g.children.at(-1).rotation.x = Math.PI / 2;
  return g;
}
function lotus(k, parent) {
  const g = new THREE.Group(); parent.add(g);
  const pink = k.mats.lotus ||= celestialFrom(k, '#ff7ba6', .35), pale = k.mats.lotusPale ||= celestialFrom(k, '#ffc3d6', .4);
  for (const [n, tilt, r, m] of [[12, 1.1, .055, pink], [9, .7, .042, pale], [6, .34, .028, pale]])
    for (let i = 0; i < n; i++) {
      const petal = new THREE.Group(); petal.rotation.y = i / n * TAU + tilt; g.add(petal);
      const leaf = k.add(petal, new THREE.SphereGeometry(.03, 10, 8), m); leaf.scale.set(.75, 1.9, .22);
      leaf.position.set(0, Math.cos(tilt) * r, Math.sin(tilt) * r); leaf.rotation.x = tilt;
    }
  k.add(g, k.sphere(.022), 'flame');
  return g;
}
const celestialFrom = (k, color, glow) => { const m = k.mats.gold.clone(); m.uniforms = { ...k.mats.gold.uniforms, uColor: { value: new THREE.Color(color) }, uMetal: { value: 0 }, uGlow: { value: glow } }; return m; };

// ---------- श्री शिव: पद्मासनातील ध्यान ----------
function shiva(shared) {
  const h = body(shared, { human: { variant: 'man', skin: '#a9c6ea', pants: '#b9721f', pantsBottom: .42, dhoti: true, hair: '#24130a', hairStyle: 'short' }, stars: .55, pattern: 1 });
  const k = kit(h, shared), rig = h.rigger, seat = .12;
  rig.hips(V(0, seat + .08, -.02), 0, 0, 0);
  rig.turn('spine', -.02, 0, 0); rig.turn('chest', -.02, 0, 0); rig.turn('neck', .03, 0, 0); rig.turn('head', .07, 0, 0);
  // पद्मासन: मांड्या बाहेर, नडग्या समोरून एकमेकांवर
  rig.aim('thigh_L', N(.8, -.17, .57)); rig.aim('shin_L', N(-.96, .03, .27)); rig.turn('foot_L', .2, -.5, -.9);
  rig.aim('thigh_R', N(-.8, -.1, .59)); rig.aim('shin_R', N(.94, .09, .32)); rig.turn('foot_R', .2, .5, .9);
  // उजवा हात अभय मुद्रा, डावा मांडीवर
  armPose(rig, 'R', [-.22, -.96, .13], [.1, .18, .98], .05);
  orientPalm(rig, 'R', N(0, 1, .08), V(0, 0, 1));
  armPose(rig, 'L', [.24, -.95, .2], [-.3, -.5, .82], .1);
  orientPalm(rig, 'L', N(-.75, -.05, .66), V(0, 1, 0));
  h.skinMesh.morphTargetInfluences[1] = 1;   // मिटलेले डोळे
  softLips(h, '#b06a8e');
  const e = h.V.eye_L, c = h.rest.chest;
  // त्रिनेत्र आणि त्रिपुंड
  const headZ = (x, y) => h.front(x, y, /^head$/) + .0035;
  const brow = k.on('head', [0, 0, 0]);
  for (const dy of [.030, .041, .052]) {
    const pts = [-.043, -.022, 0, .022, .043].map((x) => V(x, e[1] + dy - x * x * 2.2, headZ(x, e[1] + dy - x * x * 2.2)));
    k.add(brow, k.tube(pts, .0023, 24, 6), 'ash');
  }
  const third = k.add(brow, k.sphere(.0075), 'flame'); third.position.set(0, e[1] + .041, headZ(0, e[1] + .041) + .003); third.scale.set(.55, 1.55, .5);
  brow.position.set(-h.rest.head.x, -h.rest.head.y, -h.rest.head.z);
  // जटा
  const top = h.V.end.head[1], jata = k.on('head', [0, top - .02, .01]);
  const bun = k.add(jata, k.sphere(.066, 24, 18), 'hair'); bun.position.y = .035; bun.scale.set(1.08, .95, 1.05);
  const knot = k.add(jata, k.sphere(.042, 20, 14), 'hair'); knot.position.y = .105;
  const coils = [];
  for (let j = 0; j < 9; j++) {
    const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = j / 9 * TAU + t * 4.6, r = .072 * (1 - t * .55); pts.push(V(Math.sin(a) * r, t * .13, Math.cos(a) * r)); }
    coils.push(k.tube(pts, .0105, 30, 6));
  }
  for (let j = 0; j < 16; j++) {   // खांद्यावर रुळणाऱ्या जटा
    const s = j < 8 ? -1 : 1, i = j % 8, z = .025 - i * .016;
    coils.push(k.tube([V(s * .05, .02, z), V(s * (.1 + .004 * i), -.07, z - .012), V(s * (.096 + .012 * i), -.19, z - .02 - .006 * i), V(s * (.14 + .012 * i), -.27 - .014 * (i % 3), z + .02 - .012 * i)], .0095, 30, 6));
  }
  k.add(jata, mergeGeometries(coils), 'hair');
  k.beads(jata, new THREE.CatmullRomCurve3([...Array(16)].map((_, i) => V(Math.sin(i / 16 * TAU) * .078, .022, Math.cos(i / 16 * TAU) * .078)), true), 30, .0085, 'bead');
  // चंद्रकोर
  const moon = new THREE.Shape();
  moon.absarc(0, 0, .058, Math.PI * .92, Math.PI * 2.08, false);
  moon.absarc(0, .026, .052, Math.PI * 2.0, Math.PI, true);
  const crescent = k.add(jata, new THREE.ExtrudeGeometry(moon, { depth: .008, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, curveSegments: 40 }), 'moon');
  crescent.position.set(-.066, .085, .055); crescent.rotation.set(0, -.28, -.55);
  // रुद्राक्ष
  const chest = k.on('chest', c.toArray());
  for (const [drop, n, r] of [[1.27, 40, .0105], [1.13, 62, .0092]]) {
    const ys = [1.385, (1.385 + drop) / 2, drop, (1.385 + drop) / 2, 1.385], xs = [-.075, -.072, 0, .072, .075];
    k.beads(chest, new THREE.CatmullRomCurve3(xs.map((x, i) => V(x, ys[i], h.front(x, ys[i]) + .011).sub(c))), n, r, 'bead');
  }
  for (const s of ['L', 'R']) {
    for (const [seg, at, r] of [['uarm', .45, .05], ['farm', .88, .031]]) {
      const b = k.band(s, seg, at, r, 'bead', .009);
      for (let i = 0; i < 14; i++) k.add(b, k.sphere(.011, 8, 6), 'bead').position.set(Math.cos(i / 14 * TAU) * r, Math.sin(i / 14 * TAU) * r, 0);
    }
  }
  for (const s of [-1, 1]) { const g = k.on('head', [s * .082, e[1] - .046, .03]); k.add(g, new THREE.TorusGeometry(.02, .005, 8, 24), 'gold').rotation.y = Math.PI / 2; }
  // वासुकी: गळ्याभोवती वेटोळे आणि डाव्या खांद्यावर उभारलेला फणा
  const neck = k.on('neck', h.rest.neck.toArray());
  const coil = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.2 - 2.6; coil.push(V(Math.sin(a) * (.074 + .006 * t), .005 + .042 * t, Math.cos(a) * (.07 + .005 * t) + .004)); }
  coil.push(V(.105, .045, .035), V(.165, .075, .05), V(.182, .165, .055), V(.165, .225, .07));
  k.add(neck, k.tube(coil, .0165, 220, 10), 'snake');
  k.add(neck, k.tube([V(-.06, .01, -.04), V(-.09, -.06, .03), V(-.12, -.13, .085), V(-.11, -.19, .12)], .009, 40, 8), 'snake');
  const hood = new THREE.Group(); hood.position.set(.165, .222, .07); hood.rotation.set(.08, -.22, .1); neck.add(hood);
  const flare = new THREE.Shape();   // फण्याचा पसरलेला आकार
  flare.moveTo(-.014, 0); flare.bezierCurveTo(-.03, .02, -.066, .055, -.056, .098); flare.bezierCurveTo(-.048, .13, -.018, .142, 0, .142);
  flare.bezierCurveTo(.018, .142, .048, .13, .056, .098); flare.bezierCurveTo(.066, .055, .03, .02, .014, 0);
  k.add(hood, new THREE.ExtrudeGeometry(flare, { depth: .006, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 3, curveSegments: 30 }), 'snake');
  const scaleMat = celestialFrom(k, '#b9a25a', .25);
  for (let i = 0; i < 6; i++) k.add(hood, k.tube([V(-.028 + i * .002, .026 + i * .014, .016), V(0, .018 + i * .014, .019), V(.028 - i * .002, .026 + i * .014, .016)], .0022, 14, 5), scaleMat);
  const snakeHead = k.add(hood, k.sphere(.02, 16, 12), 'snake'); snakeHead.position.set(0, .12, .03); snakeHead.scale.set(1, .8, 1.5);
  for (const s of [-1, 1]) k.add(hood, k.sphere(.0042), 'flame').position.set(s * .012, .128, .05);
  k.add(hood, k.tube([V(0, .112, .058), V(0, .102, .078), V(.006, .098, .09)], .0016, 10, 5), 'red');
  // कैलास आसन आणि व्याघ्रचर्म
  const rock = new THREE.IcosahedronGeometry(1, 4), p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + .22 * Math.sin(x * 5.3 + z * 3.1) * Math.sin(y * 4.7 + x * 2.3) + .12 * Math.sin(x * 13 + y * 11 + z * 17);
    p.setXYZ(i, x * n * .95, Math.min(y * n * .7, .02 + .02 * Math.sin(x * 9) * Math.sin(z * 9)) , z * n * .72);
  }
  rock.computeVertexNormals();
  const stone = celestialFrom(k, '#7f93b8', 0);
  k.add(h.rig, rock, stone).position.set(0, seat - .1, .02);
  // मागे कैलासाची हिमशिखरे
  const snow = celestialFrom(k, '#c9d8f5', .1);
  for (const [x, y, z, r, tall] of [[-.98, -.34, -.42, .3, .62], [.95, -.36, -.38, .34, .7], [-.55, -.42, -.55, .36, .72], [.52, -.44, -.6, .3, .55], [1.3, -.42, -.2, .22, .44], [-1.28, -.4, -.18, .2, .4]]) {
    const cone = mergeVertices(new THREE.ConeGeometry(r, tall, 26, 9).deleteAttribute('normal').deleteAttribute('uv')), cp = cone.attributes.position;
    for (let i = 0; i < cp.count; i++) { const px = cp.getX(i), py = cp.getY(i), pz = cp.getZ(i), f = 1 + .24 * Math.sin(px * 31 + py * 17) * Math.sin(pz * 29 - py * 13) + .12 * Math.sin((px + pz) * 61); cp.setXYZ(i, px * f, py, pz * f); }
    cone.computeVertexNormals();
    k.add(h.rig, cone, snow).position.set(x, y + tall / 2, z);
  }
  const hide = new THREE.CircleGeometry(.62, 48), q = hide.attributes.position;
  for (let i = 1; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), a = Math.atan2(y, x), f = 1 + .16 * Math.max(0, Math.cos(a * 4 - .8)) ** 3; q.setXY(i, x * f, y * f * .68); }
  const tiger = celestialFrom(k, '#d98a2b', .06); tiger.uniforms.uPattern = { value: 1 };
  const rug = k.add(h.rig, hide, tiger); rug.rotation.x = -Math.PI / 2; rug.position.set(0, seat - .03, .1);
  const t = trident(k, h.rig, 1.72); t.position.set(-.68, -.12, -.02); t.rotation.z = .035;
  return { h, k, height: 1.55, halo: V(0, seat + .78, -.34), haloR: .78, parts: [] };
}

// ---------- श्री विष्णू: चतुर्भुज ----------
function vishnu(shared) {
  const spec = { human: { variant: 'man', skin: '#3f6fd6', pants: '#e9a814', pantsBottom: .11, dhoti: true, hair: '#120a12', hairStyle: 'short' }, stars: 1, pattern: 2 };
  const h = body(shared, spec), k = kit(h, shared), rig = h.rigger;
  const hipY = h.rest.hips.y;
  rig.hips(V(.012, hipY - .006, 0), 0, 0, .025);
  rig.turn('spine', 0, 0, -.02); rig.turn('chest', -.035, 0, -.008); rig.turn('neck', .02, 0, 0); rig.turn('head', .06, 0, 0);
  rig.leg('L', V(.125, h.rest.foot_L.y, .01), 0, .16);
  rig.leg('R', V(-.14, h.rest.foot_R.y, .075), 0, -.3);
  // पुढचा उजवा: पद्म / पुढचा डावा: गदा
  armPose(rig, 'R', [-.3, -.93, .2], [.14, .08, .99], .15);
  orientPalm(rig, 'R', N(-.05, .15, 1), V(0, 1, 0));
  armPose(rig, 'L', [.42, -.9, .06], [.14, -.62, .77], 1);
  // मागच्या भुजा
  const b = extraArms(shared, spec), brig = b.rigger;
  brig.hips(V(.012, hipY - .006, 0), 0, 0, .025);
  brig.turn('spine', 0, 0, -.02); brig.turn('chest', -.035, 0, -.008);
  armPose(brig, 'R', [-.93, -.28, -.22], [-.05, 1, .1], .55);
  armPose(brig, 'L', [.93, -.28, -.22], [.05, 1, .1], .55);
  b.rig.position.set(0, .012, -.035);
  h.rig.add(b.rig);
  const bk = kit(b, shared);
  for (const s of ['L', 'R']) { bk.band(s, 'uarm', .42, .05); bk.band(s, 'farm', .9, .03); bk.band(s, 'farm', .76, .034); }

  softLips(h, '#c4477a');
  jewellery(h, k, { mala: true });
  crown(h, k, 1.06);
  eyes(h, k);
  const e = h.V.eye_L, c = h.rest.chest;
  const brow = k.on('head', [0, 0, 0]);
  const headZ = (x, y) => h.front(x, y, /^head$/) + .0035;
  for (const s of [-1, 1]) k.add(brow, k.tube([V(s * .002, e[1] + .026, headZ(0, e[1] + .026)), V(s * .011, e[1] + .04, headZ(.011, e[1] + .04)), V(s * .012, e[1] + .062, headZ(.012, e[1] + .06))], .0026, 20, 6), 'ash');
  k.add(brow, k.tube([V(0, e[1] + .03, headZ(0, e[1] + .03) + .001), V(0, e[1] + .056, headZ(0, e[1] + .055) + .001)], .0024, 10, 6), 'red');
  brow.position.set(-h.rest.head.x, -h.rest.head.y, -h.rest.head.z);
  // वैजयंती माळ
  const hips = k.on('chest', c.toArray());
  const path = [[.12, 1.34], [.15, 1.17], [.15, .98], [.13, .78], [.075, .6], [0, .54], [-.075, .6], [-.13, .78], [-.15, .98], [-.15, 1.17], [-.12, 1.34]];
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => V(x, y, Math.max(h.front(x, y), y < .9 ? .095 : 0) + .028).sub(c)));
  for (const [color, offset] of [['#ff8a1e', 0], ['#ffe9f0', 1], ['#e0245e', 2], ['#3fae55', 3]]) {
    const geos = [];
    for (let i = offset; i < 120; i += 4) { const p = curve.getPointAt(i / 120); geos.push(new THREE.DodecahedronGeometry(.016 + .003 * (i % 3), 0).translate(p.x + .006 * Math.sin(i * 4.1), p.y, p.z + .006 * Math.cos(i * 2.3))); }
    k.add(hips, mergeGeometries(geos), celestialFrom(k, color, .18));
  }
  // उत्तरीय: खांद्यांवरून वाहणारं वस्त्र
  const silk = celestialFrom(k, '#ff8c14', .12); silk.uniforms.uPattern = { value: 2 };
  const ribbons = [];
  for (const s of [-1, 1]) {
    const c2 = new THREE.CatmullRomCurve3([V(s * .1, 1.37, -.05), V(s * .22, 1.23, -.14), V(s * .2, .97, -.04), V(s * .31, .78, .0), V(s * .52, .72, -.08), V(s * .63, .5, -.1)]);
    const geo = new THREE.PlaneGeometry(1, 1, 60, 6), pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const t = uv.getX(i), across = uv.getY(i) - .5, p = c2.getPointAt(t), tan = c2.getTangentAt(t);
      const side = V().crossVectors(tan, V(0, 0, 1)).normalize();
      p.addScaledVector(side, across * (.075 - .025 * t)); p.z += .016 * Math.sin(t * 19 + across * 5);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    ribbons.push({ geo, base: pos.array.slice(), uv });
    k.add(h.rig, geo, silk);
  }
  // आयुधे
  const lot = lotus(k, h.rig); lot.position.copy(k.palm('R', .085)).add(V(0, .05, .01));
  const gadaAt = k.palm('L', .055), gada = mace(k, h.rig, gadaAt.y * 1.12);
  gada.position.set(gadaAt.x + .012, gadaAt.y + .07, gadaAt.z); gada.rotation.z = Math.PI;
  const bpalm = (side) => bk.palm(side, .075).add(b.rig.position);
  const wheel = chakra(k, h.rig); wheel.g.position.copy(bpalm('R')).add(V(-.01, .19, .02));
  const sh = conch(k, h.rig); sh.position.copy(bpalm('L')).add(V(.005, .1, .025)); sh.rotation.z = -.25;
  return {
    h, k, height: 1.9, halo: V(0, 1.55, -.3), haloR: .86, parts: [b],
    animate(t) {
      wheel.spin.rotation.z = -t * 2.6;
      for (const r of ribbons) {
        const p = r.geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const u = r.uv.getX(i); p.setX(i, r.base[i * 3] + u * u * .045 * Math.sin(t * 1.3 - u * 6)); p.setZ(i, r.base[i * 3 + 2] + u * .05 * Math.sin(t * 1.9 - u * 9)); }
        p.needsUpdate = true;
      }
    },
  };
}

// ---------- श्री हनुमान: पर्वत उचललेले आकाशगामी रूप ----------
function monkeyFace(h) {
  // चेहऱ्याचे वानर रूप: तोंडाचा भाग पुढे, भुवई ठळक, नाक बसके
  const g = h.skinMesh.geometry.clone(), p = g.attributes.position, col = g.attributes.color.clone(), m = h.V.mouth, e = h.V.eye_L;
  g.setAttribute('color', col);
  g.morphAttributes = h.skinMesh.geometry.morphAttributes;
  const ss = THREE.MathUtils.smoothstep, muzzle = new THREE.Color('#ffd9b4'), lip = new THREE.Color('#9c3c33');
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < h.rest.neck.y + .02 || z < .05) continue;
    const dm = Math.hypot(x / 1.25, y - (m[1] + .014), (z - m[2]) * .7);
    const w = 1 - ss(dm, .012, .072);
    if (w > 0) {
      z += .038 * w; x *= 1 + .06 * w;
      const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).lerp(muzzle, Math.min(1, w * 1.7));
      if (Math.abs(y - m[1]) < .0045 && Math.abs(x) < .026) c.lerp(lip, .8);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    const br = (1 - ss(Math.abs(y - (e[1] + .025)), .004, .022)) * (1 - ss(Math.abs(x), .045, .068));
    z += .012 * br;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  h.skinMesh.geometry = g;
}
function hanuman(shared) {
  const spec = { human: { variant: 'strong', skin: '#e2602a', pants: '#b0101c', pantsBottom: .56, dhoti: true }, stars: .5, pattern: 2 };
  const h = body(shared, spec), k = kit(h, shared), rig = h.rigger;
  const hipY = h.rest.hips.y;
  rig.hips(V(0, hipY, 0), .09, -.12, 0);
  rig.turn('spine', .02, .03, 0); rig.turn('chest', -.08, .05, 0); rig.turn('neck', -.04, .04, 0); rig.turn('head', -.02, .06, 0);
  // उड्डाण: डावा गुडघा पुढे, उजवा पाय मागे
  rig.aim('thigh_L', N(.2, -.36, .91)); rig.aim('shin_L', N(.02, -.99, -.1)); rig.turn('foot_L', .35, .1, 0);
  rig.aim('thigh_R', N(-.16, -.86, -.49)); rig.aim('shin_R', N(-.06, -.4, -.91)); rig.turn('foot_R', 1.3, -.1, 0);
  armPose(rig, 'R', [-.82, .5, .12], [-.12, 1, .08], .1);
  orientPalm(rig, 'R', N(.45, .1, .88), V(0, 1, 0));
  armPose(rig, 'L', [.42, -.86, .2], [-.05, .42, .9], 1);
  monkeyFace(h);
  softLips(h, '#b0483c');
  jewellery(h, k, { mala: false, belt: true });
  crown(h, k, .82);
  eyes(h, k);
  const e = h.V.eye_L, m = h.V.mouth, c = h.rest.chest;
  // आयाळ, दाढी आणि कान
  const fur = celestialFrom(k, '#c8741f', .05);
  const tufts = [];
  for (let i = 0; i < 150; i++) {
    const a = (i / 150) * TAU * 3, ring = .074 + .018 * rnd();
    const x = Math.sin(a) * ring, y = Math.cos(a) * ring * 1.08;
    if (y > .055 && Math.abs(x) < .075) continue;
    const t = new THREE.ConeGeometry(.012, .055 + rnd() * .025, 5).translate(0, .03, 0);
    t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(x, y * .8, -.035 - .03 * rnd()).normalize()));
    tufts.push(t.translate(x * .82, e[1] - .035 + y * .82, .052 - .02 * rnd()));
  }
  for (let i = 0; i < 40; i++) {   // हनुवटीखाली
    const x = -.042 + .084 * rnd(), t = new THREE.ConeGeometry(.008, .045 + .03 * (1 - Math.abs(x) / .05), 5).translate(0, .022, 0);
    t.rotateX(Math.PI - .35);
    tufts.push(t.translate(x, m[1] - .033 + rnd() * .012, .128 - x * x * 14 - rnd() * .02));
  }
  const mane = k.on('head', [0, 0, 0]); k.add(mane, mergeGeometries(tufts), fur); mane.position.set(-h.rest.head.x, -h.rest.head.y, -h.rest.head.z);
  const skinTone = celestialFrom(k, '#d9693a', .05);
  for (const s of [-1, 1]) {
    const ear = k.on('head', [s * .097, e[1] + .003, .022]); ear.rotation.y = s * .5;
    k.add(ear, new THREE.TorusGeometry(.026, .011, 10, 24), skinTone).rotation.y = Math.PI / 2;
  }
  for (const s of [-1, 1]) {   // नाकपुड्या
    const n = k.add(k.on('head', [s * .009, m[1] + .024, h.front(s * .009, m[1] + .024, /^head$/) + .037]), k.sphere(.0042, 8, 6), 'bead'); n.scale.set(1.3, .75, .5);
  }
  const brow = k.on('head', [0, 0, 0]);
  const headZ = (x, y) => h.front(x, y, /^head$/) + .016;
  for (const s of [-1, 1]) k.add(brow, k.tube([V(s * .004, e[1] + .03, headZ(0, e[1] + .03)), V(s * .012, e[1] + .047, headZ(.012, e[1] + .047)), V(s * .012, e[1] + .06, headZ(.012, e[1] + .06) - .004)], .0032, 20, 6), 'ruby');
  brow.position.copy(mane.position);
  // जानवे
  const chest = k.on('chest', c.toArray());
  const thread = [[.13, 1.37], [.085, 1.3], [.025, 1.21], [-.05, 1.12], [-.115, 1.0], [-.14, .93]].map(([x, y]) => V(x, y, h.front(x, y) + .009).sub(c));
  k.add(chest, k.tube(thread, .006, 60, 7), 'ash');
  // कटिवस्त्राचा पुढचा सोगा
  const flapMat = celestialFrom(k, '#d4141f', .08); flapMat.uniforms.uPattern = { value: 2 };
  const flap = new THREE.PlaneGeometry(.13, .34, 6, 14), fp = flap.attributes.position;
  for (let i = 0; i < fp.count; i++) { const y = fp.getY(i); fp.setZ(i, .02 * Math.sin(fp.getX(i) * 80) * (.5 - y / .34) + (.17 - y) * .35); }
  flap.computeVertexNormals();
  k.add(k.on('hips', [0, hipY - .12, .125]), flap, flapMat);
  // शेपूट: मागून वर, डोक्यावर वळलेलं
  const tailPts = [V(0, hipY - .02, -.1), V(.05, hipY - .2, -.36), V(.3, hipY - .06, -.56), V(.56, hipY + .36, -.52), V(.55, hipY + .86, -.44), V(.3, hipY + 1.18, -.4), V(.06, hipY + 1.2, -.36), V(.0, hipY + 1.04, -.33)];
  const tailCurve = new THREE.CatmullRomCurve3(tailPts);
  const tail = new THREE.TubeGeometry(tailCurve, 90, .034, 10), tp = tail.attributes.position;
  for (let i = 0; i <= 90; i++) {
    const center = tailCurve.getPointAt(i / 90), r = 1.25 - .62 * (i / 90);
    for (let j = 0; j <= 10; j++) { const n = i * 11 + j, p = V().fromBufferAttribute(tp, n).sub(center).multiplyScalar(r).add(center); tp.setXYZ(n, p.x, p.y, p.z); }
  }
  tail.computeVertexNormals(); k.add(h.rig, tail, fur);
  const tip = tailPts.at(-1), tuft = [];
  for (let i = 0; i < 46; i++) { const d = V(rnd() - .5, -rnd(), rnd() - .5).normalize(); tuft.push(new THREE.ConeGeometry(.016, .11, 5).translate(0, .05, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(tip.x, tip.y, tip.z)); }
  k.add(h.rig, mergeGeometries(tuft), fur);
  for (let i = .12; i < .9; i += .26) { const p = tailCurve.getPointAt(i), tan = tailCurve.getTangentAt(i), ring = k.add(h.rig, new THREE.TorusGeometry(.04 * (1.25 - .62 * i), .008, 8, 24), 'gold'); ring.position.copy(p); ring.quaternion.setFromUnitVectors(V(0, 0, 1), tan); }
  // गदा
  const hold = k.palm('L', .05), gada = mace(k, h.rig, 1.02);
  gada.position.copy(hold).add(V(.0, -.14, .03)); gada.quaternion.setFromUnitVectors(V(0, 1, 0), N(.45, .72, -.52));
  // द्रोणागिरी
  const mount = new THREE.Group(); h.rig.add(mount);
  const at = k.palm('R', .07); mount.position.copy(at).add(V(.03, .23, .02));
  const rockGeo = mergeVertices(new THREE.IcosahedronGeometry(.36, 12).deleteAttribute('normal').deleteAttribute('uv')), rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
    const n = 1 + .2 * Math.sin(x * 19 + z * 11) * Math.sin(y * 23 + x * 7) + .09 * Math.sin(x * 41 + y * 37 + z * 29) + .08 * Math.abs(Math.sin(x * 33) * Math.sin(z * 27 + y * 9));
    const up = y > 0 ? y * 1.15 * (1 - Math.min(1, Math.hypot(x, z) / .4) * .4) : y * .55;
    rp.setXYZ(i, x * n * 1.05, up * n, z * n * .85);
  }
  rockGeo.computeVertexNormals();
  k.add(mount, rockGeo, celestialFrom(k, '#3a2c2a', 0));
  const leaves = [], herbs = [];
  for (let i = 0; i < 150; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * .31, y = .36 * (1 - (r / .36) ** 2) * (1 - (r / .4) * .4) + .03;
    const x = Math.sin(a) * r * 1.05, z = Math.cos(a) * r * .85;
    if (i % 6 === 0) herbs.push(k.sphere(.009, 6, 5).translate(x, y + .045, z));
    else leaves.push(new THREE.ConeGeometry(.02 + .012 * rnd(), .07 + .06 * rnd(), 6).translate(x, y + .03, z));
  }
  for (let i = 0; i < 90; i++) {   // कडेवर आणि समोर लोंबणारी हिरवळ, खालून पाहिल्यावरही दिसावी
    const a = rnd() * TAU, r = .25 + rnd() * .09;
    leaves.push(new THREE.ConeGeometry(.024 + .014 * rnd(), .08 + .07 * rnd(), 6).rotateX(Math.cos(a) * 1.1).rotateZ(-Math.sin(a) * 1.1).translate(Math.sin(a) * r * 1.08, .03 + rnd() * .09, Math.cos(a) * r * .9));
  }
  mount.rotation.x = .38;
  k.add(mount, mergeGeometries(leaves), celestialFrom(k, '#3f9d4a', .35));
  k.add(mount, mergeGeometries(herbs), celestialFrom(k, '#9dffb0', 1.6));
  return { h, k, height: 2.15, halo: V(0, 1.5, -.62), haloR: .98, parts: [], animate(t) { mount.rotation.y = Math.sin(t * .12) * .15; } };
}

// ---------- प्रभावळ ----------
function halo(shared, color, inner) {
  return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: shared.uTime, uReveal: shared.uReveal, uColor: { value: new THREE.Color(color) }, uInner: { value: new THREE.Color(inner) } },
    vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime,uReveal;uniform vec3 uColor,uInner;varying vec2 v;
    void main(){
      float r=length(v), a=atan(v.y,v.x);
      if(r>1.)discard;
      float ring=exp(-pow((r-.56)/.012,2.))+.7*exp(-pow((r-.64)/.006,2.))+.45*exp(-pow((r-.5)/.005,2.));
      float petal=smoothstep(.045,0.,abs(r-.6-.022*abs(sin(a*24.+uTime*.25))))*.8;
      float rays=pow(abs(sin(a*18.-uTime*.11)),9.)*smoothstep(.62,.68,r)*pow(1.-r,1.2)*2.2
               +pow(abs(sin(a*7.+uTime*.07)),24.)*smoothstep(.55,.7,r)*(1.-r)*1.6;
      float glow=exp(-r*r*3.6)*.5;
      vec3 col=uColor*(ring*1.25+petal+rays)+uInner*glow;
      col*=uReveal*(1.-smoothstep(.9,1.,r));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * 78, x = 128 + Math.cos(a) * d * 1.15, y = 128 + Math.sin(a) * d * .52, r = 18 + rnd() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let puff;

export const DEITIES = {
  shiva: { make: shiva, name: ['श्री महादेव', 'Lord Shiva'], aura: '#6fb4ff', halo: '#9fd0ff', inner: '#27406e', cloud: '#a9bfe8', fade: .26 },
  vishnu: { make: vishnu, name: ['श्री विष्णू', 'Lord Vishnu'], aura: '#ffc766', halo: '#ffcb5a', inner: '#57330a', cloud: '#ffd9a0', fade: .42 },
  hanuman: { make: hanuman, name: ['श्री हनुमान', 'Lord Hanuman'], aura: '#ff9a3c', halo: '#ffab3a', inner: '#661d06', cloud: '#ffc9a0', fade: .3 },
};

// size = जगातली उंची (मीटर). गटाचा उगम पायाशी, चेहरा +z कडे.
export function makeDeity(id, size = 90) {
  const d = DEITIES[id];
  const shared = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uBase: { value: 0 }, uFade: { value: 1 },
    uScale: { value: 1 }, uAura: { value: new THREE.Color(d.aura) },
  };
  const made = d.make(shared), { h } = made;
  const group = new THREE.Group(), figure = new THREE.Group(); group.add(figure);
  const scale = size / made.height;
  figure.add(h.root); figure.scale.setScalar(scale);
  const ring = halo(shared, d.halo, d.inner);
  ring.position.copy(made.halo); ring.scale.setScalar(made.haloR); ring.renderOrder = 2; figure.add(ring);
  // मेघ
  puff ||= puffTexture();
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: d.cloud, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    const x = (rnd() - .5) * size * 1.35, y = size * (-.02 + .2 * rnd() * rnd()), z = (rnd() - .35) * size * .5;
    m.position.set(x, y, z); const w = size * (.34 + .34 * rnd()); m.scale.set(w, w * .62, 1); m.renderOrder = 4;
    group.add(m); clouds.push({ m, x, o: (.28 + .45 * rnd()), s: rnd() * 6 });
  }
  // सभोवती तरंगणारे दिव्य कण
  const n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = size * (.18 + .55 * rnd()); pos.set([Math.sin(a) * r, rnd() * size * 1.15, Math.cos(a) * r * .45], i * 3); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: puff, color: d.halo, size: size * .018, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  dust.renderOrder = 4; group.add(dust);
  group.visible = false;
  let reveal = 0, target = 0, speed = .5, time = 0;
  return {
    id, group, name: d.name, size,
    get value() { return reveal; },
    show(v = 1, sec = 3) { target = v; speed = 1 / Math.max(.01, sec); if (v > 0) group.visible = true; if (sec <= 0) reveal = v; },
    update(dt, camera) {
      if (!group.visible) return;
      time += dt; shared.uTime.value = time;
      reveal += Math.sign(target - reveal) * Math.min(Math.abs(target - reveal), speed * dt);
      if (reveal <= 0 && target <= 0) { group.visible = false; return; }
      const k = reveal * reveal * (3 - 2 * reveal);
      shared.uReveal.value = Math.min(1, k * 1.15);
      figure.position.y = (k - 1) * size * .22 + Math.sin(time * .42) * size * .006;
      figure.getWorldPosition(tmp);
      shared.uBase.value = tmp.y; shared.uFade.value = size * d.fade * group.scale.y;
      // श्वास
      const breath = Math.sin(time * 1.1);
      h.bones.chest.scale.set(1 + .006 * breath, 1, 1 + .01 * breath);
      made.animate?.(time);
      if (camera) ring.quaternion.copy(camera.quaternion).premultiply(figure.getWorldQuaternion(q).invert());
      for (const c of clouds) { c.m.material.opacity = c.o * k; c.m.position.x = c.x + Math.sin(time * .07 + c.s) * size * .045; }
      dust.material.opacity = .8 * k; dust.rotation.y = time * .025;
    },
  };
}
const tmp = V(), q = new THREE.Quaternion();

// ---------- ब्रह्मांड: दर्शनाच्या वेळी आकाश ताऱ्यांनी भरतं ----------
export function makeCosmos() {
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(425, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms,
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position=p;}',
    fragmentShader: `uniform float uTime,uAmount;varying vec3 v;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float s=0.,a=.55;for(int i=0;i<5;i++){s+=a*n(p);p*=2.13;a*=.5;}return s;}
    void main(){
      vec3 d=normalize(v); float up=smoothstep(-.02,.22,d.y);
      vec3 col=mix(vec3(.016,.02,.055),vec3(.002,.004,.02),smoothstep(0.,.8,d.y));
      float c=fbm(d*3.1+vec3(uTime*.008,0.,0.)), c2=fbm(d*6.3+c*2.1-vec3(0.,uTime*.006,0.));
      col+=vec3(.19,.055,.3)*pow(smoothstep(.42,.86,c2),1.6);
      col+=vec3(.015,.13,.24)*pow(smoothstep(.5,.9,c),1.5);
      float band=exp(-pow((d.y-.45-.18*sin(atan(d.z,d.x)*1.3))*3.2,2.));
      col+=vec3(.3,.17,.12)*band*pow(smoothstep(.45,.85,c2),2.);
      for(int k=0;k<2;k++){
        float sc=k==0?190.:80.; vec3 g=d*sc, cell=floor(g);
        float r=h(cell); if(r>(k==0?.965:.985)){
          float dist=length(fract(g)-.5);
          col+=mix(vec3(.7,.8,1.),vec3(1.,.85,.6),h(cell+3.))*smoothstep(.42,.05,dist)*(.6+.6*sin(uTime*1.7+r*90.))*(k==0?.9:1.9);
        }
      }
      col+=vec3(.55,.24,.06)*exp(-abs(d.y)*13.)*.45;
      gl_FragColor=vec4(col,uAmount*mix(.45,.97,up));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false;
  let target = 0, amount = 0, speed = .5;
  return {
    mesh,
    get value() { return amount; },
    show(v, sec = 3) { target = v; speed = 1 / Math.max(.01, sec); if (sec <= 0) amount = v; if (v > 0) mesh.visible = true; },
    update(dt) {
      uniforms.uTime.value += dt;
      amount += Math.sign(target - amount) * Math.min(Math.abs(target - amount), speed * dt);
      uniforms.uAmount.value = amount; mesh.visible = amount > .001;
    },
  };
}
