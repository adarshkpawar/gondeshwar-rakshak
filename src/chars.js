// पात्रे. स्वतःचे पात्र जोडण्यासाठी HEROES मध्ये एक entry वाढवा आणि `npm run build`.
import * as THREE from 'three';
import ready from '../assets/characters/adarsh_ready.webp';
import hurt from '../assets/characters/adarsh_hurt.webp';
import low from '../assets/characters/adarsh_low.webp';
import lost from '../assets/characters/adarsh_lost.webp';
import face from '../assets/characters/adarsh_face.webp';

export const HEROES = [
  { id: 'adarsh', name: 'आदर्श', tag: 'मुख्य नायक · गदा · संतुलित', skin: '#c98d66', shirt: '#2f2b2e', pants: '#34507c', hair: '#141011',
    style: 'quiff', weapon: 'gada', hp: 120, speed: 7.2, power: 26, face, portraits: { ready, hurt, low, lost } },
  { id: 'meera', name: 'मीरा', tag: 'वेगवान · तलवार', skin: '#c48a64', shirt: '#0f7c78', pants: '#3a2a4a', hair: '#1a1210',
    style: 'braid', weapon: 'sword', hp: 95, speed: 8.6, power: 22 },
  { id: 'balu', name: 'बाळू पैलवान', tag: 'ताकदवान · मोठी गदा', skin: '#a86f4c', shirt: '#c2491d', pants: '#e8dfcc', hair: '#221a14',
    style: 'pheta', weapon: 'gada', hp: 160, speed: 6.0, power: 36, bulk: 1.18 },
];

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
export function mesh(geo, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent?.add(o); return o;
}
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const sph = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);

// चेहरा: डोक्याच्या पुढच्या भागावर texture, कडा मऊ
function faceTexture(url, skin) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 272;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, 256, 272);
    g.globalCompositeOperation = 'destination-in';
    g.translate(128, 136); g.scale(1, 1.1);
    const gr = g.createRadialGradient(0, 0, 92, 0, 0, 126); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-160, -160, 320, 320); t.needsUpdate = true;
  };
  img.src = url; return t;
}

export function makeHero(def) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = mat(def.skin), shirt = mat(def.shirt), pants = mat(def.pants), hair = mat(def.hair, { roughness: 0.9 }), shoe = mat('#e9e6df');
  const limb = (x, y, len, r, upperMat, lowerMat, end) => {
    const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p);
    mesh(cap(r, len * 0.4), upperMat, 0, -len * 0.27, 0, p); mesh(cap(r * 0.85, len * 0.4), lowerMat, 0, -len * 0.73, 0, p);
    end(p, -len); return p;
  };
  const foot = (p, y) => mesh(new THREE.BoxGeometry(0.2, 0.13, 0.34), shoe, 0, y + 0.03, 0.06, p);
  const legL = limb(-0.15, 0.88, 0.84, 0.115, pants, pants, foot), legR = limb(0.15, 0.88, 0.84, 0.115, pants, pants, foot);
  const torso = mesh(cap(0.26, 0.34), shirt, 0, 1.2, 0, body); torso.scale.set(1.12, 1, 0.76);
  mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.14, 10), skin, 0, 1.6, 0, body);
  const hand = (p, y) => mesh(sph(0.095, 10, 8), skin, 0, y, 0, p);
  const armL = limb(-0.39, 1.42, 0.66, 0.088, shirt, skin, hand), armR = limb(0.39, 1.42, 0.66, 0.088, shirt, skin, hand);
  armL.rotation.z = -0.12; armR.rotation.z = 0.12;

  const head = new THREE.Group(); head.position.y = 1.92; body.add(head);
  mesh(sph(0.29, 28, 22), skin, 0, 0, 0, head).scale.set(0.95, 1.06, 0.95);
  for (const k of [-1, 1]) mesh(sph(0.065), skin, k * 0.275, -0.01, 0, head);
  if (def.face) {
    const g = new THREE.SphereGeometry(0.296, 32, 28, Math.PI / 2 - 0.98, 1.96, 0.74, 1.82);
    const f = mesh(g, new THREE.MeshStandardMaterial({ map: faceTexture(def.face, def.skin), transparent: true, roughness: 0.8, emissive: '#3a2a20', emissiveIntensity: 0.25 }), 0, 0, 0, head);
    f.scale.set(0.95, 1.06, 0.95); f.castShadow = false;
  } else {
    for (const k of [-1, 1]) { mesh(sph(0.033), mat('#17100c'), k * 0.1, 0.02, 0.265, head); mesh(new THREE.BoxGeometry(0.11, 0.022, 0.03), hair, k * 0.1, 0.09, 0.272, head); }
    mesh(new THREE.BoxGeometry(0.11, 0.025, 0.02), mat('#8c4a40'), 0, -0.13, 0.262, head);
    mesh(sph(0.04), skin, 0, -0.045, 0.28, head);
  }
  const capHair = mesh(new THREE.SphereGeometry(0.307, 24, 16, 0, Math.PI * 2, 0, 1.0), hair, 0, 0.025, -0.02, head); capHair.rotation.x = -0.3;
  mesh(new THREE.SphereGeometry(0.303, 24, 16, Math.PI, Math.PI, 0.6, 1.35), hair, 0, 0, -0.005, head);   // मागचे केस
  if (def.style === 'quiff') for (const [x, y, z, r] of [[-0.13, 0.27, 0.11, 0.11], [0, 0.31, 0.13, 0.135], [0.13, 0.28, 0.09, 0.115], [-0.05, 0.33, -0.02, 0.13], [0.09, 0.32, -0.05, 0.12], [0.03, 0.36, 0.08, 0.09]]) mesh(sph(r, 9, 7), hair, x, y, z, head);
  if (def.style === 'braid') { for (let i = 0; i < 6; i++) mesh(sph(0.11 - i * 0.009, 10, 8), hair, 0, 0.02 - i * 0.14, -0.3 - i * 0.012, head); mesh(sph(0.022), mat('#c4232c'), 0, 0.12, 0.29, head); }
  if (def.style === 'pheta') { const ph = mat('#e8a21c'); mesh(new THREE.TorusGeometry(0.25, 0.09, 10, 22), ph, 0, 0.2, 0, head).rotation.x = Math.PI / 2; mesh(sph(0.23), ph, 0, 0.24, 0, head).scale.y = 0.65; mesh(new THREE.BoxGeometry(0.1, 0.5, 0.05), ph, 0.08, -0.05, -0.31, head); mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), hair, 0, -0.085, 0.28, head).rotation.z = Math.PI * 0; }

  // शस्त्र उजव्या हातात
  const weapon = new THREE.Group(); weapon.position.set(0, -0.66, 0.02); weapon.rotation.x = Math.PI / 2; armR.add(weapon);
  const gold = mat('#e8ab34', { metalness: 0.65, roughness: 0.35 });
  if (def.weapon === 'gada') {
    mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.75, 8), gold, 0, 0.28, 0, weapon);
    mesh(sph(0.21), gold, 0, 0.82, 0, weapon); mesh(new THREE.ConeGeometry(0.07, 0.18, 8), gold, 0, 1.07, 0, weapon);
    for (const yy of [0.72, 0.92]) mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 18), mat('#8a5a12', { metalness: 0.6 }), 0, yy, 0, weapon).rotation.x = Math.PI / 2;
  } else {
    mesh(new THREE.BoxGeometry(0.08, 1.05, 0.03), mat('#dfe7ee', { metalness: 0.85, roughness: 0.2 }), 0, 0.66, 0, weapon);
    mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), gold, 0, 0.12, 0, weapon); mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), shirt, 0, 0, 0, weapon);
  }
  if (def.bulk) body.scale.set(def.bulk, 1.03, def.bulk);
  return { root, body, legL, legR, armL, armR, head, weapon };
}

export function animateHero(h, t, moving, attack, combo, air, roll) {
  const s = Math.sin(t * 11), a = moving && !air ? 0.75 : 0;
  h.legL.rotation.x = air ? -0.6 : s * a; h.legR.rotation.x = air ? 0.35 : -s * a;
  h.armL.rotation.x = -s * a * 0.8; h.armR.rotation.x = s * a * 0.5 - 0.35;
  h.armR.rotation.z = 0.12; h.body.rotation.y = 0;
  h.body.position.y = moving ? Math.abs(s) * 0.07 : Math.sin(t * 2.2) * 0.012;
  if (attack > 0) {   // attack: 1 → 0
    const p = 1 - attack;
    if (combo === 2) { h.body.rotation.y = p * Math.PI * 2; h.armR.rotation.x = -1.5; h.armR.rotation.z = 1.1; }
    else if (combo === 1) { h.armR.rotation.x = -1.45; h.armR.rotation.z = 1.4 - p * 2.3; h.body.rotation.y = 0.7 - p * 1.3; }
    else { h.armR.rotation.x = -3.0 + Math.min(1, p * 1.8) * 2.4; h.body.rotation.y = -0.4 + p * 0.6; }
  }
  h.body.rotation.x = roll > 0 ? (1 - roll) * Math.PI * 2 : moving ? 0.08 : 0;
}

// गोदा आजी — मार्गदर्शक व वैद्य
export function makeAaji() {
  const g = new THREE.Group(), saree = mat('#1f7a3a'), skin = mat('#b77d5a'), white = mat('#d8d5cc');
  mesh(new THREE.CylinderGeometry(0.26, 0.45, 1.05, 12), saree, 0, 0.55, 0, g);
  mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 14), mat('#d99a1e'), 0, 0.08, 0, g);
  mesh(cap(0.25, 0.25), saree, 0, 1.22, 0, g).scale.z = 0.8;
  mesh(sph(0.23), skin, 0, 1.72, 0, g); mesh(sph(0.245), white, 0, 1.77, -0.05, g); mesh(sph(0.12), white, 0, 1.78, -0.3, g);
  mesh(new THREE.SphereGeometry(0.29, 16, 12, Math.PI, Math.PI, 0, 1.7), saree, 0, 1.76, -0.02, g);
  for (const k of [-1, 1]) { mesh(sph(0.025), mat('#1a100c'), k * 0.08, 1.74, 0.215, g); mesh(cap(0.07, 0.45), skin, k * 0.33, 1.15, 0.08, g).rotation.x = -0.5; }
  mesh(sph(0.025), mat('#c4232c'), 0, 1.83, 0.215, g);
  mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.08, 14), mat('#e8ab34', { metalness: 0.6 }), 0, 1.02, 0.42, g);
  const lamp = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), new THREE.MeshBasicMaterial({ color: '#ffb21c' }), 0, 1.15, 0.42, g); g.userData.lamp = lamp;
  return g;
}

// चिकू माकड — साथीदार, दगड फेकतो
export function makeChiku() {
  const g = new THREE.Group(), fur = mat('#8a6238'), face_ = mat('#e0b48a');
  mesh(cap(0.19, 0.18), fur, 0, 0.42, 0, g); mesh(sph(0.21), fur, 0, 0.86, 0.03, g); mesh(sph(0.15), face_, 0, 0.84, 0.13, g);
  for (const k of [-1, 1]) { mesh(sph(0.08), face_, k * 0.21, 0.92, 0, g); mesh(sph(0.028), mat('#120c08'), k * 0.06, 0.89, 0.27, g); mesh(cap(0.06, 0.22), fur, k * 0.22, 0.45, 0.05, g); mesh(cap(0.07, 0.14), fur, k * 0.12, 0.12, 0, g); }
  mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 18, 4.2), fur, 0, 0.5, -0.3, g).rotation.y = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 14), mat('#d62d20'), 0, 0.68, 0.02, g).rotation.x = Math.PI / 2;
  return g;
}

// ----- शत्रू (सावली सेना) -----
export const ENEMY = {
  shadow: { hp: 52, speed: 3.9, dmg: 8, range: 1.6, radius: 0.55, score: 100, scale: 1 },
  brute: { hp: 150, speed: 2.5, dmg: 18, range: 2.4, radius: 0.95, score: 300, scale: 1.7 },
  flyer: { hp: 40, speed: 3.4, dmg: 9, range: 11, radius: 0.6, score: 200, scale: 1 },
  boss: { hp: 1100, speed: 3.0, dmg: 24, range: 4.2, radius: 1.8, score: 3000, scale: 3.3 },
};
export function makeEnemy(type) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const color = { shadow: '#33204a', brute: '#4a4a55', flyer: '#4a1f3a', boss: '#1d1030' }[type];
  const skin = mat(color, { flatShading: true, emissive: '#000000' });
  const eye = new THREE.MeshBasicMaterial({ color: type === 'boss' ? '#ff2a00' : type === 'brute' ? '#ffb000' : '#ff3df0' });
  const arms = [];
  if (type === 'flyer') {
    mesh(new THREE.IcosahedronGeometry(0.45, 0), skin, 0, 0, 0, body);
    for (const k of [-1, 1]) { const w = new THREE.Group(); w.position.x = k * 0.35; const m = mesh(new THREE.ConeGeometry(0.35, 1.3, 3), skin, k * 0.65, 0, 0, w); m.rotation.z = -k * Math.PI / 2; m.scale.z = 0.18; body.add(w); arms.push(w); }
    for (const k of [-1, 1]) mesh(sph(0.09, 8, 6), eye, k * 0.16, 0.08, 0.4, body);
  } else {
    mesh(new THREE.DodecahedronGeometry(0.5, 0), skin, 0, 0.95, 0, body).scale.set(1, 1.15, 0.8);
    mesh(new THREE.DodecahedronGeometry(0.32, 0), skin, 0, 1.68, 0.06, body);
    for (const k of [-1, 1]) {
      mesh(sph(0.07, 8, 6), eye, k * 0.12, 1.72, 0.34, body);
      mesh(new THREE.ConeGeometry(0.08, type === 'boss' ? 0.55 : 0.32, 6), mat('#cbbba0'), k * 0.22, 2.0, 0, body).rotation.z = -k * 0.45;
      const a = new THREE.Group(); a.position.set(k * 0.58, 1.25, 0); body.add(a); arms.push(a);
      mesh(cap(0.13, 0.5), skin, 0, -0.33, 0, a); mesh(new THREE.DodecahedronGeometry(type === 'shadow' ? 0.17 : 0.27, 0), skin, 0, -0.72, 0, a);
      mesh(new THREE.ConeGeometry(0.2, 0.62, 5), skin, k * 0.22, 0.3, 0, body).rotation.x = Math.PI;
    }
    if (type === 'boss') {
      for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI - Math.PI / 2; mesh(new THREE.ConeGeometry(0.07, 0.5, 5), mat('#7a1fb0', { emissive: '#3a0860' }), Math.sin(a) * 0.55, 1.68 + Math.cos(a) * 0.55, -0.12, body).rotation.z = -a; }
      mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 16), mat('#b3261e'), 0, 1.38, 0, body).rotation.x = Math.PI / 2;
    }
  }
  g.scale.setScalar(ENEMY[type].scale);
  return { root: g, body, arms, skin };
}
