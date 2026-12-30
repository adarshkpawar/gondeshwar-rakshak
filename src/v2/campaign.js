// मोहीम P00 – M04. प्रत्येक प्रसंग म्हणजे टप्प्यांची यादी; प्रत्येक टप्पा एक checkpoint.
import * as THREE from 'three';
import { makeAaji, animateAaji, makeChiku, makeEnemy, mesh } from '../chars.js';
import { makeHuman } from '../human.js';
import { Rig, animate } from '../anim.js';
import { prop, pickup } from '../props.js';
import { groundHeight } from '../world.js';
import { cue, sfx } from '../audio.js';
import { HILL, FOREST, AKHADA, makeHorse, makeCart, diya, clamp } from './regions.js';
import { wrap } from './actors.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const N = (x, y, z) => V(x, y, z).normalize();
const lerp = THREE.MathUtils.lerp;

// ---------- पात्रे ----------
export function npc(G, parent, look, x, z, face = 0, pose) {
  const h = makeHuman(look); h.root.scale.setScalar(look.size || 1.08); const rig = new Rig(h);
  h.root.position.set(x, groundHeight(x, z), z); h.root.rotation.y = face; parent.add(h.root);
  const a = { h, rig, root: h.root, pose, speed: 0, t: Math.random() * 9 };
  G.actors.push((dt) => { a.t += dt; animate(rig, { dt, t: a.t, speed: a.speed, still: !a.speed }); a.pose?.(a); });
  return a;
}
const kneel = (a) => {
  const r = a.rig, H = a.h.rest.hips.y, y = a.h.rest.foot_L.y;
  r.hips(V(0, H * .56, -.05), .45, 0, 0); r.turn('spine', .25, 0, 0); r.turn('chest', .2, 0, 0); r.turn('head', -.15, 0, 0);
  r.leg('L', V(.18, y, .3), 0); r.leg('R', V(-.15, y + .07, -.36), 1.1);
  r.arm('L', N(.25, -.9, .4), N(0, -.8, .6), null); r.arm('R', N(-.3, -.95, .15), N(-.05, -.7, .7), null);
};
const lookUp = (a) => { a.rig.turn('neck', -.3, 0, 0); a.rig.turn('head', -.45, 0, 0); };
const VILLAGERS = [
  { variant: 'man', skin: '#b07650', shirt: '#e5dcc6', sleeve: .6, pants: '#d8cdb2', pantsBottom: .2, dhoti: true, hair: '#1a1210', hairStyle: 'short', mustache: '#1a1210' },
  { variant: 'woman', skin: '#b98260', shirt: '#8e2748', sleeve: .45, pants: '#2e6d52', pantsBottom: .09, pallu: '#2e6d52', hair: '#120c0a', hairStyle: 'short' },
  { variant: 'elder', skin: '#9d6b49', shirt: '#c7772c', sleeve: .7, pants: '#e2d8c0', pantsBottom: .25, dhoti: true, hair: '#cfccc4', hairStyle: 'short' },
  { variant: 'man', skin: '#96603f', shirt: '#2f5873', sleeve: .5, pants: '#c9b98f', pantsBottom: .28, dhoti: true, hair: '#15100d', hairStyle: 'short' },
];
const AAJOBA = { variant: 'elder', skin: '#a06c4a', shirt: '#e8dfc8', sleeve: .8, pants: '#b8492a', pantsBottom: .2, dhoti: true, hair: '#dcd8d0', hairStyle: 'short', mustache: '#e8e4dc', size: 1.1 };

function ghostly(actor, color = '#9fd4ff', opacity = .55) {
  actor.root.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = opacity; o.material.emissive?.set(color); o.material.emissiveIntensity = .55; o.material.depthWrite = false; o.castShadow = false; });
}
function orb(parent, color, r = .22) {
  const g = new THREE.Group(); parent.add(g);
  mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color, toneMapped: false }), 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(r * 2.4, 16, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, g);
  return g;
}
function crownMesh() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#e0a83c', metalness: .9, roughness: .25, emissive: '#5a3a08' });
  mesh(new THREE.LatheGeometry([[.16, 0], [.18, .06], [.13, .1], [.13, .18], [.08, .22], [.08, .3], [.01, .36]].map(([a, b]) => new THREE.Vector2(a, b)), 20), gold, 0, 0, 0, g);
  return g;
}

// ---------- प्रसंग ----------
const P00 = [
  async (G) => {
    const { t } = G;
    const hub = G.go('hub', { x: 24, z: 6, face: -Math.PI / 2, day: .78, hidden: true });
    const stage = G.temp(hub.group), lamps = [];
    for (let i = 0; i < 26; i++) { const x = 30 - i * .62; for (const z of [-2.6, 2.6]) lamps.push(diya(stage, x, groundHeight(x, z) + .02, z)); }
    const light = new THREE.PointLight('#ffb457', 26, 26, 1.6); light.position.set(20, 3, 0); stage.add(light);
    const folk = [[18, 3.4, -2], [19.4, -3.2, -1.2], [16.5, -3.8, -.8], [17, 4.4, -2.2]].map(([x, z, f], i) => npc(G, stage, VILLAGERS[i], x, z, f + .4));
    const cart = makeCart(); cart.position.set(36, groundHeight(36, 6), 6); cart.rotation.y = -Math.PI / 2; stage.add(cart);
    const aajoba = npc(G, stage, AAJOBA, 22, 1.2, Math.PI / 2);
    const stick = mesh(new THREE.CylinderGeometry(.025, .025, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#7a4c26' })); aajoba.h.attach('hand_R', stick, aajoba.h.rest.hand_R.toArray()); stick.rotation.z = 1.3;
    const demon = makeEnemy('boss'); demon.rigger = demon.rigger || new Rig(demon); demon.root.scale.setScalar(1.5); demon.root.position.set(30, 0, -1); demon.root.rotation.y = -Math.PI / 2; demon.root.visible = false; stage.add(demon.root);
    let dt_ = 0; G.actors.push((dt) => { if (demon.root.visible) animate(demon.rigger, { dt, t: (dt_ += dt), speed: 0, claw: true, stance: .04 }); });
    const kalash = pickup('modak', 0); kalash.visible = false;
    const gold = G.kalash(stage); gold.position.set(-9, 17.4, 0); gold.scale.setScalar(1.15);
    const crowns = [0, 1, 2, 3].map((i) => { const c = crownMesh(); const o = orb(c, '#ffcf6a', .1); o.position.y = .5; stage.add(c); c.visible = false; return c; });
    const god = G.deity('shiva', { x: -235, y: 34, z: -6, face: Math.PI / 2, size: 215 });
    god.show(1, .01); G.cosmos(.82, 0);
    cue('light'); sfx.bell();
    await G.cine([
      { d: 6, cam: [V(33, 1.1, 3.4), V(27, 1.5, 3.0)], look: [V(14, 3, 0), V(2, 13, 0)], line: 'open', tick: (k) => cart.userData.roll(0, k * 6), on: () => { cart.position.x = 36; } },
      { d: 6, cam: [V(27, 2.2, -5), V(25, 1.8, -2)], look: [V(-10, 16, 0), V(-60, 42, -2)], on: () => { folk.forEach((f) => (f.pose = lookUp)); sfx.bell(); } },
      { d: 4.5, cam: [V(30, 3, 2), V(30, 4, 2)], look: [V(-20, 30, -2), V(-10, 24, 0)], line: 'bells', on: () => { cue('dark'); god.show(0, 3); G.cosmos(0, 3.5); G.storm(1, 3); } },
      { d: 6.5, cam: [V(22.5, 1.2, -4), V(25, 1.6, -2.6)], look: [V(30, 3, -1), V(30, 3.4, -1)], line: 'waited', on: () => { demon.root.visible = true; G.smoke(30, 0, -1, 40); sfx.thunder(); } },
      { d: 4, cam: [V(10, 12, 16), V(6, 16, 14)], look: [V(-9, 17.4, 0), V(20, 7, -1)], tick: (k) => gold.position.lerpVectors(V(-9, 17.4, 0), V(29, 3.4, -1), k * k), on: () => sfx.blast() },
      { d: 4.5, cam: [V(38, 24, 30), V(42, 30, 34)], look: [V(-8, 8, 0), V(-8, 6, 0)], tick: (k) => crowns.forEach((c, i) => { const a = i * Math.PI / 2 + .6; c.visible = true; c.position.set(-9 + Math.cos(a) * k * 70, 12 + Math.sin(k * Math.PI) * 14, Math.sin(a) * k * 70); c.rotation.y += .2; }), on: () => { sfx.blast(); gold.visible = false; crowns.forEach((c) => c.scale.setScalar(4)); } },
      { d: 5.5, cam: [V(19, 1.7, 3.4), V(20, 1.6, 2.8)], look: [V(24, 1.6, 0), V(24, 1.5, 0)], line: 'anger', on: () => { crowns.forEach((c) => (c.visible = false)); aajoba.pose = null; demon.root.position.set(27, 0, 0); G.cosmos(0, 0); } },
      { d: 4, cam: [V(23, 1.3, -2.4), V(23.4, 1.5, -2)], look: [V(27, 2.8, 0), V(27, 3, 0)], line: 'family' },
      { d: 4.5, cam: [V(25.5, 1.6, 2.6), V(25, 1.6, 2.2)], look: [V(22, 1.6, 1), V(22, 1.6, 1)], line: 'guardian' },
      { d: 1.6, cam: [V(25, 2.4, 6), V(24, 2.2, 5)], look: [V(24.6, 1.4, .4), V(24.6, 1.4, .4)], tick: (k) => { aajoba.root.position.x = lerp(22, 25, k); aajoba.speed = 4; }, on: () => { sfx.swing(); } },
      { d: 3, cam: [V(23, 1.2, 4), V(23, 1.0, 3.6)], look: [V(23, 1, .6), V(22.6, .8, 1)], tick: (k) => { aajoba.root.position.x = lerp(25, 22.6, Math.min(1, k * 4)); }, on: () => { aajoba.speed = 0; aajoba.pose = kneel; sfx.blast(); G.smoke(24, .5, .6, 20); G.shake(.35); } },
      { d: 6, cam: [V(21, 1.1, 3.2), V(21.4, 1.0, 2.8)], look: [V(22.6, .9, 1), V(22.6, .9, 1)], line: 'message', on: () => { demon.root.visible = false; G.smoke(27, 1, 0, 40); folk[0].root.position.set(21.4, 0, 1.9); folk[0].pose = kneel; folk[0].root.rotation.y = 2.4; } },
      { d: 5.5, cam: [V(34, 4, 10), V(48, 10, 24)], look: [V(0, 8, 0), V(-6, 10, 0)], line: 'nodawn', on: () => cue('dark') },
    ]);
    god.show(0, .01); G.cosmos(0, 0);
    await G.title(t('गोंदेश्वर रक्षक', 'GONDESHWAR RAKSHAK'), t('सिन्नरचा शाप', 'The Curse of Sinnar'));
    await G.title(t('तीन दिवसांनंतर', 'Three days later'), t('वेस क्रमांक १', 'Gate 01'));
  },
];

const M01 = [
  async (G) => {   // बैलगाडीतून परत, वेशीचा अनुभव, कुंभाराला मदत
    const { t, hero } = G;
    const hub = G.go('hub', { x: -58, z: 32, face: 2.06, day: .42, storm: .55 });
    hero.arm('none');
    const stage = G.temp(hub.group);
    const cart = makeCart(); stage.add(cart);
    G.goal(t('बैलगाडी वेशीपर्यंत हाका  (A / D वळण)', 'Drive the cart to the gate  (A / D to steer)'));
    await G.ride(cart, { from: [-62, 34], to: [-45.6, 25.8], speed: 3.4, width: 3.2, seat: 1.12, ahead: .7 });
    hero.place(-44.6, 27, 2.06); G.view(2.06 + Math.PI);
    cart.position.set(-47, 0, 28.5);
    await G.walkTo(-37, 21.5, t('वेशीतून आत जा', 'Walk in through the gate'));
    G.goal(t('वेशीतून परत बाहेर पडून पाहा', 'Try walking back out through the gate'));
    await G.until(() => hero.pos.x < -43.6 && Math.abs(hero.pos.z - 24) < 8);
    cue('dark'); G.flash('#2a1140'); hero.place(-36, 20.6, 2.06); G.view(2.06 + Math.PI);
    await G.talk([['n', t('बाहेर टाकलेलं पाऊल पुन्हा आतच पडलं. जमिनीवरच्या पावलांच्या खुणा स्वतःभोवती फिरत आहेत. कोणीही गावाबाहेर जाऊ शकत नाही.', 'The step outward lands inside again. The tracks loop back on themselves. No one can leave.')]]);
    const potter = npc(G, stage, VILLAGERS[2], -23.6, 31.4, -.6);
    await G.walkTo(-23, 30.5, t('घाबरलेल्या कुंभाराजवळ जा', 'Go to the frightened potter'));
    await G.talk([['p', t('सगळी टपरी कोसळली, दादा... तेवढ्या टोपल्या बाजूला ठेवायला हात द्या.', 'My stall has collapsed... help me move these baskets aside.')]]);
    let moved = 0;
    G.goal(t('टोपल्या बाजूला ठेवा (E)  ०/३', 'Move the baskets (E)  0/3'));
    await Promise.all(hub.baskets.map(async (b) => {
      await G.interact(b.position.x, b.position.z, t('टोपली उचला', 'Move basket'));
      b.position.set(-25.6 - moved * .8, groundHeight(-25.6, 33), 33.2); sfx.pickup(); G.goal(t(`टोपल्या बाजूला ठेवा (E)  ${++moved}/३`, `Move the baskets (E)  ${moved}/3`));
    }));
    await G.talk([['p', t('देव भलं करो. तुम्ही देशमुखांचे नातू ना? आजी वाट बघत असतील.', 'Bless you. You are the grandson, are you not? Your Aaji will be waiting.')]]);
    await G.walkTo(-12.5, 37.2, t('आजीच्या घरी जा', "Go to Aaji's house"), 1.4);
  },
  async (G) => {   // घर: सत्य, पुरावे, रिकामी जागा
    const { t, hero } = G;
    const home = G.go('home', { x: 0, z: -2.8, face: 0, day: .72 });
    hero.arm('none');
    const stage = G.temp(home.group), aaji = makeAaji(); aaji.root.position.set(1.6, 0, 1.4); aaji.root.rotation.y = -2.5; stage.add(aaji.root);
    let at = 0; G.actors.push((dt) => animateAaji(aaji, (at += dt), dt));
    await G.walkTo(.8, .4, t('आजीजवळ जा', 'Go to Aaji'), 1.2);
    await G.talk(['home1', 'home2', 'home3', 'home4', 'home5', 'home6', 'home7', 'home8'], { cam: V(-2.2, 1.7, -.4), look: V(1.2, 1.3, 1) });
    let found = 0;
    const items = [[-3.8, .4, t('सरावाची गदा', 'Practice mace'), t('आजोबांची लाकडी सरावाची गदा. मूठ वर्षानुवर्षांच्या पकडीने गुळगुळीत झाली आहे.', "Aajoba's wooden practice mace, its grip worn smooth by years.")],
      [3.7, .6, t('घडी केलेलं वस्त्र', 'Folded cloth'), t('त्यांचं तालमीचं वस्त्र. घडीत चंदनाचा वास अजून आहे.', 'His akhada cloth. The fold still smells of sandalwood.')],
      [2.8, -2.4, t('कोरीव मोहर', 'Carved seal token'), t('भुयाराच्या गुप्त मार्गाची मोहर. आजोबांनी शेवटच्या क्षणी मार्ग बंद केला.', 'The seal of the emergency passage. He closed it with his last strength.')]];
    G.goal(t('घरातील तीन आठवणी पाहा  ०/३', 'Examine three mementos  0/3'));
    await Promise.all(items.map(async ([x, z, name, note]) => {
      await G.interact(x, z, name, 1.5);
      G.journal(name, note); await G.talk([['a', note]]); G.goal(t(`घरातील तीन आठवणी पाहा  ${++found}/३`, `Examine three mementos  ${found}/3`));
    }));
    G.goal(t('आजोबांच्या रिकाम्या जागेकडे पाहा', "Aajoba's empty seat"));
    await G.interact(0, 1.9, t('आजोबांची जागा', "Aajoba's seat"), 1.6);
    await G.cine([{ d: 5, cam: [V(-1.6, 1.3, .2), V(-.8, 1.0, 1.1)], look: [V(0, .45, 2.8), V(0, .4, 2.8)], text: ['a', t('(पाट अजून तिथेच आहे... लोड त्यांच्या पाठीच्या आकारातच दबलेला. मी उशिरा आलो.)', '(The low seat is still here... the bolster still holds his shape. I came too late.)')] }]);
  },
  async (G) => {   // मंदिर पाहणी आणि आजोबांचं दर्शन
    const { t, hero } = G;
    const hub = G.go('hub', { x: -12.5, z: 36, face: Math.PI, day: .46, storm: .5 });
    hero.arm('none');
    const spots = [[24, 0, t('पूर्व प्रवेश', 'East entrance'), t('घंटा आहेत, पण नाद येत नाही.', 'The bells hang, but give no sound.')],
      [12, 14, t('शिखराकडे पाहा', 'Look at the spire'), t('सुवर्ण कलश नाही. तो अखंड उचलून वाड्यात नेला गेला.', 'The golden kalash is gone — taken whole to the wada.')],
      [-22, 6, t('कोपऱ्यातली देवळे', 'Corner shrines'), t('चारही देवळांवरचे मुकुट नाहीत: गणेश, सूर्य, पार्वती, विष्णू. एकूण पाच वस्तू हरवल्या.', 'All four shrine crowns are missing: Ganesh, Surya, Parvati, Vishnu. Five objects in all.')]];
    let seen = 0;
    G.goal(t('मंदिराची पाहणी करा  ०/३', 'Inspect the temple  0/3'));
    await Promise.all(spots.map(async ([x, z, name, note]) => {
      await G.interact(x, z, name, 2.4);
      G.journal(name, note); await G.talk([['a', note]]); G.goal(t(`मंदिराची पाहणी करा  ${++seen}/३`, `Inspect the temple  ${seen}/3`));
    }));
    await G.walkTo(-18, 34, t('घरामागच्या अंगणात जा', 'Go to the family courtyard'), 1.8);
    const stage = G.temp(hub.group), aajoba = npc(G, stage, AAJOBA, -20.6, 34, Math.PI / 2); ghostly(aajoba);
    const glow = new THREE.PointLight('#a9d4ff', 14, 12, 1.7); glow.position.set(-20, 2.4, 34); stage.add(glow);
    hero.face = -Math.PI / 2; cue('light'); G.cosmos(.55, 2);
    await G.talk(['vis1', 'vis2', 'vis3'], { cam: V(-16.4, 1.9, 36.4), look: V(-20, 1.6, 34) });
    G.cosmos(0, 2); G.journal(t('विष्णू डोंगर', 'The Vishnu hill'), t('आजोबांचा मार्ग: दूरचा विष्णू डोंगर. (धाग्या डोंगर वेगळा आहे.)', "Aajoba's path: the distant Vishnu hill. (Dhagya Dongar is a different place.)"));
  },
];

const M02 = [
  async (G) => {   // वेसरक्षकाची गाडी, घोडा
    const { t, hero } = G;
    const hub = G.go('hub', { x: -30, z: 27, face: -1.9, day: .14 });
    hero.arm('none');
    const stage = G.temp(hub.group);
    const keeper = npc(G, stage, VILLAGERS[3], -36.6, 19.6, .9);
    const cart = makeCart(); cart.position.set(-38.4, groundHeight(-38.4, 21.6), 21.6); cart.rotation.set(0, .5, .16); stage.add(cart);
    const horse = makeHorse(); horse.position.set(-34.6, groundHeight(-34.6, 17.6), 17.6); horse.rotation.y = -1; stage.add(horse);
    let ht = 0; G.actors.push((dt) => horse.userData.gait((ht += dt), 0));
    await G.walkTo(-35.6, 20.8, t('वेसरक्षकाकडे जा', 'Go to the gatekeeper'));
    await G.talk(['gk1', 'gk2']);
    G.goal(t('अडकलेली गाडी ढकला (E वारंवार दाबा)', 'Free the cart (press E repeatedly)'));
    for (let i = 0; i < 4; i++) { await G.interact(-37.4, 21.2, t('गाडी ढकला', 'Push the cart'), 2.6); cart.rotation.z *= .55; cart.position.x += .18; sfx.hit(); G.smoke(cart.position.x, .2, cart.position.z, 8); G.shake(.12); }
    cart.rotation.z = 0;
    await G.interact(-34.6, 17.6, t('घोड्यावर बसा', 'Mount the horse'), 2.2);
  },
  async (G) => {   // डोंगरापर्यंत घोडेस्वारी, पहिली चढाई
    const { t, hero } = G;
    const hill = G.go('hill', { x: -66, z: 0, face: Math.PI / 2, day: .18 });
    hero.arm('none'); G.rope(-.7);
    const horse = makeHorse(); G.temp(hill.group).add(horse);
    G.goal(t('डोंगराच्या पायथ्याशी जा  (A / D वळण, W वेग)', 'Ride to the foot of the hill  (A / D steer, W gallop)'));
    await G.ride(horse, { from: [-66, 0], to: [-8, 0], speed: 7, width: 1.8, seat: 1.7, horse: true });
    horse.position.set(-6.5, 0, 3); horse.rotation.y = .7; hero.place(-6, 0, Math.PI / 2);
    await G.talk([['a', t('पायवाट इथेच संपते. आता हातांनीच वर जायचं.', 'The trail ends here. From now on I climb.')]]);
    G.goal(t('खुणेच्या दगडांवरून वर चढा', 'Climb the marked stones'));
    await G.interact(HILL.climb.x, HILL.climb.z, t('कडा चढा', 'Climb'), 1.5);
    await new Promise((done) => hero.climbTo(V(9, 4, HILL.climb.z), 2.1, done));
    G.stat('climb');
  },
  async (G) => {   // कड्याला लटकून सरकणे
    const { t, hero } = G, s = HILL.shimmy;
    G.go('hill', { x: 10, z: -3, face: Math.PI / 2, day: .2 }); hero.arm('none'); G.rope(-.7);
    G.goal(t('पुढचा कडा पकडा', 'Grab the next ledge'));
    await G.interact(s.x, s.from, t('कडा पकडा', 'Grab the ledge'), 1.6);
    G.goal(t('A / D ने कड्यावर सरका, शेवटी Space ने वर चढा', 'Shimmy with A / D, then press Space to climb'));
    G.view(-Math.PI / 2);
    await new Promise((done) => hero.hang({ x: s.x, from: s.from, to: s.to, top: s.top, done }));
  },
  async (G) => {   // दरी, दोरी, ओढा, पडलेलं झाड
    const { t, hero } = G, R = HILL.rope;
    G.go('hill', { x: 24, z: 3, face: Math.PI / 2, day: .22 }); hero.arm('none'); G.rope(-.7); G.view(-Math.PI / 2);
    await G.walkTo(39, 0, t('धावत येऊन दरीवरून उडी मारा (Space)', 'Run and leap the gap (Space)'), 2.5);
    G.goal(t('दोरी पकडा', 'Take the rope'));
    G.rope(-.72);
    await G.interact(R.x, 0, t('दोरीने झोका घ्या', 'Swing on the rope'), 1.8);
    G.goal(t('पुढच्या झोक्याच्या टोकाला Space दाबा', 'Press Space at the far end of the swing'));
    await new Promise((done) => hero.swingRope({ anchor: R.anchor, land: R.land, done }));
    await G.walkTo(82, 0, t('दगडांवर पाऊल ठेवत ओढा पार करा', 'Cross the stream on the stones'), 2.4);
    G.goal(t('झाडाने वाट अडवली आहे — लाल दोऱ्यांच्या खुणा पाहा', 'A tree blocks the way — follow the red threads'));
    await G.until(() => hero.pos.x > 84 && hero.pos.z > 4);
    G.hint(t('कमानीखालून वाकून जा: C (किंवा Ctrl) दाबून ठेवा', 'Duck under the arch: hold C (or Ctrl)'));
    await G.walkTo(94, 1, t('कमानीखालून वाकून पलीकडे जा', 'Crawl through the arch'), 3.2);
  },
  async (G) => {   // तीन परीक्षा
    const { t, hero } = G, hill = G.go('hill', { x: 94, z: 0, face: Math.PI / 2, day: .28 });
    hero.arm('none'); G.calm = true; G.rope(-.7);
    await G.talk([['n', t('हे पवित्र स्थान आहे. शस्त्र बाजूला. इथे तीन साध्या गोष्टी: मदत, सेवा आणि संयम. कसलीही घाई नाही.', 'A sacred place: weapons away. Three quiet trials — help, service and patience. There is no hurry.')]]);
    const stage = G.temp(hill.group);
    const pilgrim = npc(G, stage, VILLAGERS[0], HILL.pilgrim.x, HILL.pilgrim.z + .1, 2.6, kneel);
    const keeper = npc(G, stage, VILLAGERS[2], HILL.keeper.x, HILL.keeper.z, -2.4);
    const lamp = diya(stage, HILL.keeper.x - .7, 8.02, HILL.keeper.z - .5); lamp.visible = false;
    hill.log.position.set(HILL.pilgrim.x, 8.5, HILL.pilgrim.z);
    let done = 0;
    const tick = () => G.goal(t(`तीन परीक्षा  ${done}/३ — यात्रेकरू, दिवा, आरसे`, `Three trials  ${done}/3 — pilgrim, lamp, mirrors`));
    tick();
    const rescue = async () => {
      for (let i = 0; i < 3; i++) { await G.interact(HILL.pilgrim.x, HILL.pilgrim.z + 1, t('ओंडका उचला', 'Lift the log'), 1.8); hill.log.position.y += .38; sfx.jump(); G.shake(.08); }
      hill.log.position.set(HILL.pilgrim.x, 8.3, HILL.pilgrim.z - 2); pilgrim.pose = null; done++; tick();
      await G.talk([['p', t('तुम्ही नसता तर रात्र इथेच गेली असती. देव तुमचं रक्षण करो.', 'Without you I would have spent the night here. May you be protected.')]]);
    };
    const water = async () => {
      await G.interact(HILL.pond.x, HILL.pond.z - 1.6, t('कुंडातून पाणी भरा', 'Draw water'), 1.7);
      const pot = mesh(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshStandardMaterial({ color: '#c28442', roughness: .5, metalness: .5 })); hero.h.attach('chest', pot, [0, 1.12, .36]); hero.carry = true; G.hint(t('हळू चालत दीपरक्षकाकडे न्या', 'Carry it gently to the lamp keeper'));
      try { await G.interact(HILL.keeper.x - .9, HILL.keeper.z - .7, t('पाणी द्या', 'Offer the water'), 1.8); } finally { hero.carry = false; pot.removeFromParent(); }
      lamp.visible = true; done++; tick(); cue('diya');
      await G.talk([['p', t('पाणी तहानलेल्याला, आणि तेल दिव्याला. आता दीप लागला.', 'Water for the thirsty, and the lamp is lit.')]]);
    };
    const light = async () => {
      const want = [0, Math.PI / 2, -Math.PI / 2], turns = [2, 3, 1], path = [V(96, 10.6, -5), V(104, 9.3, -5), V(110, 9.3, -5), V(110, 9.3, -1), V(HILL.shrine.x, 9.4, 0)];
      const show = () => {
        let lit = 0;
        for (let i = 0; i < 3; i++) { hill.mirrors[i].rotation.y = want[i] + turns[i] * Math.PI / 2; if (turns[i] % 4 === 0 && lit === i) lit++; }
        hill.beams.forEach((b, i) => { b.visible = i <= lit; if (!b.visible) return; const a = path[i], c = path[i + 1]; b.position.copy(a).add(c).multiplyScalar(.5); b.lookAt(c); b.scale.z = a.distanceTo(c); });
        return lit === 3;
      };
      show();
      await new Promise((resolve) => {
        const again = (i) => G.interact(HILL.mirrors[i][0], HILL.mirrors[i][1] + .9, t('आरसा फिरवा', 'Turn mirror'), 1.3, 'mirror').then(() => { turns[i] = (turns[i] + 1) % 4; sfx.pickup(); if (show()) { G.clearSpots('mirror'); resolve(); } else again(i); });
        [0, 1, 2].forEach(again);
      });
      done++; tick(); cue('light');
    };
    await Promise.all([rescue(), water(), light()]);
  },
  async (G) => {   // ध्यान आणि विष्णू दर्शन
    const { t, hero } = G, hill = G.go('hill', { x: 111, z: 0, face: Math.PI / 2, day: .42 });
    hero.arm('none'); G.calm = true;
    G.goal(t('मंदिरासमोर शांत बसा', 'Sit quietly before the shrine'));
    await G.interact(115.4, 0, t('ध्यान करा', 'Meditate'), 2);
    const god = G.deity('vishnu', { x: 342, y: 34, z: 0, face: -Math.PI / 2, size: 245 });
    hero.place(115.4, 0, Math.PI / 2); G.meditate = true;
    cue('light');
    await G.cine([
      { d: 5, cam: [V(108, 9.6, 3.4), V(110, 9.3, 2.2)], look: [V(116, 9.4, 0), V(119, 11, 0)] , on: () => G.cosmos(.9, 4) },
      { d: 7, cam: [V(112, 9, 1.6), V(108, 8.7, 2.4)], look: [V(119, 14, 0), V(342, 128, -6)], on: () => { god.show(1, 6); sfx.conch(); } },
      { d: 5, cam: [V(106, 9.4, 4), V(104, 9.4, 3)], look: [V(342, 140, -4), V(342, 196, 0)], line: 'why' },
      { d: 6, cam: [V(118.6, 9.4, 1.9), V(118, 9.4, 1.5)], look: [V(115.4, 9.2, 0), V(115.4, 9.2, 0)], line: 'stop' },
      { d: 6, cam: [V(108, 8.8, -3), V(110, 8.8, -2)], look: [V(342, 176, 6), V(342, 210, 0)], line: 'two' },
    ]);
    const gift = G.temp(hill.group), gada = prop('gada'); gada.scale.setScalar(1.35); gift.add(gada);
    const halo = orb(gift, '#ffd978', .06);
    await G.cine([
      { d: 8, cam: [V(112, 9.6, 2.6), V(112.6, 9.3, 2.2)], look: [V(118, 14, 0), V(116.4, 9.4, 0)], line: 'gada1', tick: (k) => { gada.position.set(116.6, lerp(17, 9.1, k), 0); gada.rotation.y += .03; halo.position.copy(gada.position).y += .8; }, on: () => cue('chapter') },
      { d: 8, cam: [V(109, 9, -3), V(108, 9, -3.4)], look: [V(342, 130, 0), V(342, 180, 0)], line: 'gada2' },
      { d: 4, cam: [V(118.4, 9.6, -1.8), V(118, 9.5, -1.5)], look: [V(115.4, 9.3, 0), V(115.4, 9.3, 0)], line: 'bless', on: () => { gada.visible = halo.visible = false; hero.arm('gada'); sfx.pickup(); G.impact(V(115.4, 9.2, 0), '#ffd978', 30, 0); } },
      { d: 4, cam: [V(106, 9.4, 3), V(104, 10, 3)], look: [V(342, 150, 0), V(342, 180, 0)], on: () => { god.show(0, 4); G.cosmos(0, 4); } },
    ]);
    G.meditate = false; hero.arm('gada');
    G.journal(t('कामोदांश गदा', 'Kamodansh Gada'), t('सामान्य गदेप्रमाणे काम करते. दिव्य सामर्थ्य अद्याप सुप्त.', 'Works as an ordinary mace. Its divine power still sleeps.'));
    await G.title(t('कामोदांश गदा मिळाली', 'Kamodansh Gada received'), t('डावं क्लिक / J — हलका वार   •   उजवं क्लिक / K — जड वार   •   Q — बचाव', 'LMB / J light   •   RMB / K heavy   •   Q guard'));
  },
];

const M03 = [
  async (G) => {   // पाठलाग: पळा, वाका, उडी, चढा, घसरा
    const { t, hero } = G, F = FOREST;
    const forest = G.go('forest', { x: -8, z: 0, face: Math.PI / 2, day: .3 });
    hero.arm('gada'); forest.limb.visible = false;
    const horse = makeHorse(); const stage = G.temp(forest.group); stage.add(horse); horse.position.set(-9.5, 0, 1.6); horse.rotation.y = Math.PI / 2;
    let ht = 0, flee = false; G.actors.push((dt) => { ht += dt; horse.userData.gait(ht, flee ? 8 : 0); if (flee) { horse.position.x -= dt * 7; if (horse.position.x < -30) horse.visible = false; } });
    hero.place(-6, 0, Math.PI / 2);
    const ghosts = [0, 1, 2].map((i) => { const e = makeEnemy('shadow'); e.root.position.set(-13 - i * 2.4, 0, (i - 1) * 2.6); e.root.visible = false; stage.add(e.root); return e; });
    let chase = false, gt = 0;
    G.actors.push((dt) => {
      gt += dt;
      ghosts.forEach((e, i) => {
        if (!e.root.visible) return;
        const p = e.root.position, goal = Math.min(hero.pos.x - 6 - i * 1.6, 32), v = chase && p.x < goal ? Math.min(4.2, (goal - p.x)) : 0;
        p.x += v * dt; p.y = groundHeight(p.x, p.z); e.root.rotation.y = Math.PI / 2;
        animate(e.rigger, { dt, t: gt + i, speed: v, claw: true, stance: .05 });
      });
    });
    await G.cine([
      { d: 3.5, cam: [V(-2, 2, 4), V(-3, 1.8, 3.4)], look: [V(-9, 1.4, 1), V(-9, 1.6, 1)], text: ['n', t('अचानक घोडा बिथरला आणि मागे फिरून सुरक्षित वाटेकडे पळाला.', 'The horse startles and bolts back to the safe trail.')], on: () => { flee = true; sfx.hurt(); } },
      { d: 4.5, cam: [V(-1, 1.7, -1.6), V(-2.4, 1.7, -1.2)], look: [V(-10, 1.2, 0), V(-12, 1.3, 0)], line: 'who', on: () => { ghosts.forEach((e) => (e.root.visible = true)); cue('dark'); G.smoke(-13, .5, 0, 30); } },
    ]);
    chase = true; G.view(-Math.PI / 2);
    await G.walkTo(F.branch + 2.6, 0, t('पळा! पडलेल्या फांदीखालून वाकून जा (C / Ctrl)', 'Run! Duck under the fallen branch (C / Ctrl)'), 2.6);
    await G.walkTo(F.roots[1] + 2.4, 0, t('मुळांवरून उड्या मारा (Space)', 'Leap the roots (Space)'), 3);
    await G.walkTo(37.5, 0, t('खडकावर चढा (Space)', 'Scramble up the rock (Space)'), 3);
    G.slide = true;
    await G.walkTo(48.5, 0, t('उतारावरून घसरत खाली', 'Slide down the bank'), 3);
    G.slide = false;
  },
  async (G) => {   // पहिला वार
    const { t, hero } = G;
    G.go('forest', { x: 49, z: 0, face: Math.PI / 2, day: .32 }); hero.arm('gada'); G.view(-Math.PI / 2);
    await G.talk([['n', t('पुढची वाट अडली आहे. एक छाया उभी राहते.', 'The way out is blocked. A shadow rises.')]]);
    G.goal(t('हलका वार: डावं क्लिक / J — तीन वारांची साखळी', 'Light attack: LMB / J — chain three'));
    await G.fight([['revenant', 57, 0]]);
  },
  async (G) => {
    const { t, hero } = G;
    G.go('forest', { x: 62, z: 0, face: Math.PI / 2, day: .36 }); hero.arm('gada'); G.view(-Math.PI / 2);
    G.goal(t('पिवळं वर्तुळ = वार येतोय. Shift — चुकवा, मग K / उजवं क्लिक — जड वार', 'Yellow ring = attack coming. Shift to dodge, then K / RMB heavy'));
    await G.fight([['revenant', 72, -2.5], ['revenant', 73, 2.5]]);
    await G.talk(['getup']);
  },
  async (G) => {   // वनराक्षस
    const { t, hero } = G, F = FOREST;
    const forest = G.go('forest', { x: 79, z: 0, face: Math.PI / 2, day: .4 }); hero.arm('gada'); G.view(-Math.PI / 2);
    forest.limb.visible = false;
    let boss;
    await G.cine([{ d: 4.5, cam: [V(82, 0, 4), V(83, -.6, 3)], look: [V(92, 0, 0), V(92, .4, 0)], text: ['n', t('वनराक्षस — शापाने बिघडलेला जंगलाचा रक्षक.', 'Vanrakshasa — a forest guardian twisted by the curse.')], on: () => { boss = G.combat.spawn('brute', 92, 0); sfx.thunder(); G.shake(.5); } }]);
    G.boss(boss, t('वनराक्षस', 'Vanrakshasa'));
    G.goal(t('लाल वर्तुळ रोखता येत नाही — चुकवा. तोल गेल्यावर E', 'Red ring cannot be blocked — evade. Press E when it staggers'));
    await G.until(() => boss.hp <= boss.maxHp * .35);
    boss.state = 'recover'; boss.t = 1e9; boss.ring.material.opacity = 0; G.lock = null;
    const bx = boss.pos.x, bz = boss.pos.z, hy = groundHeight(bx, bz);
    hero.place(bx - 3.4, bz, Math.PI / 2); hero.script({ type: 'walk' }); hero.mode = 'down';
    const stage = G.temp(forest.group), monkey = makeChiku(); monkey.scale.setScalar(1.15); stage.add(monkey);
    forest.limb.position.set(bx - .3, hy + 6.5, bz); forest.limb.rotation.set(0, 0, 0); forest.limb.visible = true;
    hero.root.rotation.set(-1.35, Math.PI / 2, 0); hero.root.position.y += .25;
    await G.cine([
      { d: 2.6, cam: [V(bx - 6.5, hy + .7, bz + 2.6), V(bx - 6, hy + .6, bz + 2.2)], look: [V(bx, hy + 1.8, bz), V(bx - 1.5, hy + 1.4, bz)], on: () => { sfx.blast(); G.shake(.6); G.smoke(bx - 3, hy + .2, bz, 24); } },
      { d: 2.2, cam: [V(bx - 3, hy + 5.6, bz + 5), V(bx - 2, hy + 4.6, bz + 5)], look: [V(bx, hy + 6, bz), V(bx, hy + 3, bz)], on: () => monkey.position.set(bx + 1.4, hy + 6.8, bz - 1), tick: (k) => { monkey.position.x = lerp(bx + 1.4, bx - .3, Math.min(1, k * 2)); if (k > .5) { forest.limb.position.y = lerp(hy + 6.5, hy + 2.1, (k - .5) * 2); forest.limb.rotation.z = (k - .5) * .8; } } },
      { d: 2, cam: [V(bx - 3.5, hy + 1.8, bz + 4.4), V(bx - 4, hy + 1.6, bz + 4)], look: [V(bx, hy + 1.6, bz), V(bx - 1, hy + 1.2, bz)], on: () => { sfx.hit(); G.shake(.5); G.smoke(bx, hy + 1.8, bz, 30); boss.stun(1e9); } },
      { d: 4.2, cam: [V(bx - 7.5, hy + 1.1, bz + 2), V(bx - 8, hy + 1.3, bz + 1.6)], look: [V(bx - 4, hy + .7, bz), V(bx - 4.6, hy + .9, bz)], line: 'where', on: () => monkey.position.set(bx - 4.2, hy, bz + 1.1), tick: (k) => { monkey.position.x = lerp(bx - 2.6, bx - 5.4, Math.min(1, k * 1.6)); monkey.position.y = hy + Math.abs(Math.sin(k * 18)) * .18 * (k < .65 ? 1 : 0); monkey.rotation.y = -Math.PI / 2; hero.root.position.x = lerp(bx - 3.4, bx - 5.6, Math.min(1, k * 1.6)); hero.pos.x = hero.root.position.x; } },
    ]);
    hero.reset(); hero.arm('gada'); hero.root.position.copy(hero.pos); hero.face = Math.PI / 2; G.view(-Math.PI / 2);
    monkey.position.set(bx - 7, hy, bz + 2); monkey.rotation.y = 1.2;
    G.goal(t('तो तोल गमावून उभा आहे — शेवटचा वार तुमचा (E)', 'It is staggered — deliver the finishing blow (E)'));
    await G.until(() => boss.state === 'dead');
    await G.wait(2.4);
  },
  async (G) => {   // मैत्री आणि निसटणे
    const { t, hero } = G;
    G.go('forest', { x: 84, z: 0, face: Math.PI / 2, day: .4 }); hero.arm('gada'); G.view(-Math.PI / 2);
    const pet = G.companion(87, 1.4); pet.mode = 'wait';
    await G.talk(['saved', 'chirp', 'fruit'], { cam: V(83, -.6, 3.4), look: V(86.6, -1.6, 1) });
    G.save.chiku = true; pet.mode = 'follow';
    G.journal(t('चिकू', 'Chiku'), t('जंगलात जीव वाचवणारं माकड. F — सोबत / थांब / शोध / लक्ष वेध', 'The monkey who saved me. F — follow / wait / investigate / distract'));
    await G.walkTo(FOREST.exit, 0, t('छाया जमण्याआधी जंगलाबाहेर पडा  (F — चिकूला आदेश)', 'Leave before the shadows gather  (F — command Chiku)'), 3);
  },
];

const M04 = [
  async (G) => {
    const { t, hero } = G;
    const home = G.go('home', { x: -1, z: -1.2, face: .6, day: .1 });
    hero.arm('none');
    const stage = G.temp(home.group), aaji = makeAaji(); aaji.root.position.set(.8, 0, .9); aaji.root.rotation.y = -2.4; stage.add(aaji.root);
    let at = 0; G.actors.push((dt) => animateAaji(aaji, (at += dt), dt));
    await G.title(t('घरी परत', 'Home again'), t('आजी जखमेवर हळदीचा लेप लावते. रात्र सरते.', 'Aaji dresses the wound with turmeric. The night passes.'));
    await G.talk(['ak1', 'ak2'], { cam: V(-3, 1.7, .2), look: V(0, 1.3, 0) });
  },
  async (G) => {   // तालीम आणि मारुती दर्शन
    const { t, hero } = G;
    const ak = G.go('akhada', { x: 0, z: 10, face: Math.PI, day: .12, chiku: false });
    hero.arm('none');
    const stage = G.temp(ak.group), u = G.ustaad(stage);
    await G.walkTo(AKHADA.ustaad.x - 1.6, AKHADA.ustaad.z + 1, t('वस्तादांकडे जा', 'Go to the Ustaad'));
    await G.talk(['ak3']);
    await G.talk([['u', t('तालमीत आलास की आधी मारुतीरायाला वंदन. बळ त्याचं, पण नम्रताही त्याचीच.', 'In the akhada, first bow to Maruti — his is the strength, and his the humility.')]]);
    await G.walkTo(AKHADA.shrine.x, AKHADA.shrine.z + 2.4, t('देवळीसमोर उभे राहा', 'Stand before the shrine'), 1.3);
    await G.interact(AKHADA.shrine.x, AKHADA.shrine.z + 2.4, t('वंदन करा', 'Bow'), 2);
    G.calm = true; hero.place(0, AKHADA.shrine.z + 2.6, Math.PI); hero.gesture = 'pray';
    const god = G.deity('hanuman', { x: 0, y: 28, z: -232, face: 0, size: 230 });
    await G.cine([
      { d: 4, cam: [V(2.6, 1.8, -6), V(1.8, 1.6, -6.6)], look: [V(0, 1.4, -10), V(0, 2, -12)], on: () => { cue('light'); G.cosmos(.85, 3); } },
      { d: 8, cam: [V(1.4, 1.2, -4), V(2.4, .9, 1)], look: [V(0, 4, -20), V(0, 138, -232)], on: () => { god.show(1, 5); sfx.conch(); } },
      { d: 6, cam: [V(-9, 1.4, 8), V(-6, 1.6, 9)], look: [V(0, 128, -232), V(0, 178, -232)], text: ['n', t('पर्वत उचलणारं बळ, आणि तरीही सेवकाची नम्रता. आदर्शच्या मनातला सूड क्षणभर शांत होतो.', 'Strength that lifts mountains, yet the humility of one who serves. For a moment Adarsh’s anger grows still.')] },
      { d: 4, cam: [V(3, 1.8, -5), V(3.4, 1.8, -4)], look: [V(0, 8, -40), V(0, 1.4, -10)], on: () => { god.show(0, 3.5); G.cosmos(0, 3.5); } },
    ]);
    hero.gesture = null;
  },
  async (G) => {   // सराव
    const { t, hero } = G;
    const ak = G.go('akhada', { x: 0, z: 9, face: Math.PI, day: .14, chiku: false });
    const stage = G.temp(ak.group), u = G.ustaad(stage);
    hero.arm('none');
    // १. पायाची बैठक
    await G.talk([['u', t('पहिलं: पायाची बैठक. खुणांवर क्रमाने जा.', 'First, footwork. Step on the marks in order.')]]);
    for (const [i, m] of ak.marks.entries()) { m.visible = true; await G.walkTo(m.position.x, m.position.z, t(`पायाची बैठक  ${i + 1}/४`, `Footwork  ${i + 1}/4`), .7); m.visible = false; sfx.pickup(); }
    // २. गोणी घेऊन तोल
    await G.talk([['u', t('दुसरं: दम. वाळूची गोणी घेऊन फळीवरून पलीकडे जा. तोल ढळला तर उलट बाजूला (A / D) झुक.', 'Second, endurance. Carry the sandbag along the plank; counter the sway with A / D.')]]);
    await G.interact(AKHADA.bags.x, AKHADA.bags.z, t('गोणी उचला', 'Lift the sandbag'), 1.8);
    await G.balance({ from: AKHADA.bags.x + .6, to: AKHADA.drop.x, z: AKHADA.bags.z, sack: ak.sacks[0] });
    // ३. मुद्गलाचा ताल
    await G.talk([['u', t('तिसरं: मुद्गल. ताल ऐक, आणि वर्तुळ आत येईल त्या क्षणी E दाब.', 'Third, the mudgar. Press E as the ring closes.')]]);
    await G.walkTo(AKHADA.mudgar.x, AKHADA.mudgar.z + 1.6, t('मुद्गलांजवळ जा', 'Go to the mudgars'), 1.4);
    await G.rhythm(6);
    // ४. चुकवणे
    hero.arm('wood');
    await G.talk(['ak4']);
    u.visible = false;
    let spar = G.combat.spawn('ustaad', AKHADA.ring.x, AKHADA.ring.z - 2);
    G.spar = 'evade'; G.count('dodge', 0); G.count('evade', 0);
    await G.drill(t('वस्तादांची काठी चुकवा (Shift)', "Evade the Ustaad's staff (Shift)"), 'evade', 3);
    // ५. बचाव आणि अचूक बचाव
    await G.talk([['u', t('आता अडव (Q). वार अंगावर येण्याच्या अगदी क्षणी अडवलास तर समोरच्याचा तोल जातो.', 'Now guard (Q). Guard at the last instant and you break the attacker’s balance.')]]);
    G.spar = 'guard'; G.count('block', 0); G.count('parry', 0);
    await G.drill(t('वार अडवा (Q)', 'Block the blows (Q)'), 'block', 2, 'parry');
    await G.drill(t('अगदी शेवटच्या क्षणी अडवा — अचूक बचाव', 'Perfect guard — press Q at the last instant'), 'parry', 1);
    G.combat.clear(); u.visible = true; G.spar = null;
  },
  async (G) => {   // अंतिम सराव लढत, कौशल्य
    const { t, hero } = G;
    const ak = G.go('akhada', { x: 0, z: 4, face: Math.PI, day: .2, chiku: false });
    hero.arm('wood');
    const stage = G.temp(ak.group), u = G.ustaad(stage);
    await G.talk([['u', t('आता खरी लढत. हलके वार, जड वार, बचाव — सगळं वापर.', 'Now the real bout. Use everything: light, heavy, guard.')]]);
    u.visible = false;
    const foe = G.combat.spawn('ustaad', 0, -1.5);
    G.boss(foe, t('वस्ताद — सराव लढत', 'Ustaad — sparring')); G.spar = 'bout';
    G.goal(t('वस्तादांचा जोर निम्म्याहून कमी करा', 'Wear the Ustaad down below half'));
    await G.until(() => foe.hp <= foe.maxHp * .45);
    G.combat.clear(); G.boss(null); G.spar = null; u.visible = true; hero.hp = hero.maxHp;
    await G.talk(['ak5', 'ak6', 'ak7'], { cam: V(AKHADA.ustaad.x - 4, 1.8, AKHADA.ustaad.z + 3.4), look: V(AKHADA.ustaad.x - .6, 1.4, AKHADA.ustaad.z) });
    G.skill = G.save.skill = await G.choose(t('एक कौशल्य निवडा', 'Choose one discipline'), [
      ['stamina', t('दमछाक कमी — ताकद लवकर भरते', 'Breath — stamina returns faster')],
      ['force', t('जड वाराचा जोर — तोल लवकर ढळतो', 'Weight — heavy blows hit harder')],
      ['guard', t('आरोग्य वाढ — अधिक सहनशक्ती', 'Endurance — more health')],
    ]);
    if (G.skill === 'guard') { hero.maxHp = 130; hero.hp = 130; }
    G.journal(t('आजोबांचा नकाशा', "Aajoba's map"), t('पहिल्या विभागाचा आणि जुन्या दप्तराचा माग. पुढची मोहीम: हरवलेली वही.', 'A lead to the first sector and the old archive. Next: the stolen ledger.'));
  },
];

export const MISSIONS = [
  { id: 'P00', title: ['सिन्नरवरची काळरात्र', 'The night Sinnar fell'], stages: P00 },
  { id: 'M01', title: ['घरवापसी', 'Homecoming'], stages: M01 },
  { id: 'M02', title: ['विष्णू डोंगर', 'The distant hill'], stages: M02 },
  { id: 'M03', title: ['जंगलातली झुंज', 'Forest ambush'], stages: M03 },
  { id: 'M04', title: ['तालमीत घडणारा योद्धा', 'The akhada'], stages: M04 },
];
// निवडलेल्या प्रसंगापासून सुरू करताना हवी असलेली स्थिती
export const STATE_AT = { M03: {}, M04: { chiku: true } };
