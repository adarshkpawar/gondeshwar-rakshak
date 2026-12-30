// खुल्या जगातील व्यवहार: घोडा, ठिकाणं शोधणं, विश्रांती-दीप, ताम्रपट, सावल्यांचे तळ, गावकरी, दर्शन.
import * as THREE from 'three';
import { makeHuman } from '../human.js';
import { Rig, animate } from '../anim.js';
import { groundHeight } from '../world.js';
import { move, standY } from '../physics.js';
import { sfx, cue, footfall, setIntensity } from '../audio.js';
import { makeHorse } from './regions.js';
import { wrap } from './actors.js';
import { PLACES, PLATES, CAMPS, GATES, TOWER, worldHeight } from './openworld.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

export function seatRider(hero, vehicle, face, seat, horse, t) {
  const h = hero.h, rig = h.rigger, hip = h.rest.hips.y * hero.root.scale.y;
  hero.root.position.set(hero.pos.x, vehicle.position.y + seat - hip, hero.pos.z); hero.root.rotation.set(0, face, 0);
  animate(rig, { dt: 0, t, speed: 0, armed: false });
  h.weaponHolder.visible = false;
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    if (horse) { rig.aim('thigh_' + s, V(k * .62, -.55, .56).normalize()); rig.aim('shin_' + s, V(-k * .08, -1, -.18).normalize()); }
    else { rig.aim('thigh_' + s, V(k * .2, -.1, 1).normalize()); rig.aim('shin_' + s, V(0, -1, .1).normalize()); }
    rig.arm(s, V(k * .18, -.75, .64).normalize(), V(-k * .16, -.12, 1).normalize(), null, .8);
  }
}

const TALK = [
  ['वेशीबाहेर जायला निघालो, आणि पुन्हा त्याच वेशीत आलो. तीनदा!', 'I set out past the gate and walked back in through it. Three times!'],
  ['दुपारीही दिवे लावावे लागतात आता. सूर्य असून नसल्यासारखा.', 'We light lamps at noon now. The sun is there and not there.'],
  ['तुझे आजोबा रोज मंदिराची पायरी झाडायचे. कोणी सांगितलं नव्हतं.', 'Your Aajoba swept the temple step every day. Nobody asked him to.'],
  ['रानाकडे जाऊ नकोस रे बाळा. तिथे सावल्या बोलतात.', 'Stay away from the wood, child. The shadows talk there.'],
  ['बारवेचं पाणी अजून गोड आहे. तेवढंच काय ते बरं.', 'The stepwell water is still sweet. That much is good.'],
  ['पूर्व बुरुजावरून सगळं सिन्नर दिसतं. हात-पाय मजबूत असतील तर चढ.', 'You can see all of Sinnar from the eastern tower, if your arms are strong.'],
  ['ज्या तळावर काळा धूर दिसतो, तिथे त्याचे सैनिक असतात.', 'Where you see black smoke, his soldiers wait.'],
  ['विश्रांतीचे दीप पुन्हा लावलेस, तर वाटा आठवणीत राहतील.', 'Relight the resting lamps and the roads will stay with you.'],
];
const LOOKS = [
  { variant: 'man', skin: '#b07650', shirt: '#e5dcc6', sleeve: .6, pants: '#d8cdb2', pantsBottom: .2, dhoti: true, hair: '#1a1210', hairStyle: 'short', mustache: '#1a1210' },
  { variant: 'woman', skin: '#b98260', shirt: '#8e2748', sleeve: .45, pants: '#2e6d52', pantsBottom: .09, pallu: '#2e6d52', hair: '#120c0a', hairStyle: 'short' },
  { variant: 'elder', skin: '#9d6b49', shirt: '#c7772c', sleeve: .7, pants: '#e2d8c0', pantsBottom: .25, dhoti: true, hair: '#cfccc4', hairStyle: 'short' },
  { variant: 'woman', skin: '#a8714f', shirt: '#1f5a6e', sleeve: .45, pants: '#a8452a', pantsBottom: .09, pallu: '#a8452a', hair: '#120c0a', hairStyle: 'short' },
];
// गावकऱ्यांच्या येरझाऱ्यांच्या वाटा
const WALKS = [
  [[-18, 52], [14, 53]], [[8, 58], [-6, 58]], [[-52, 34], [-63, 58]], [[-66, 68], [-92, 90]], [[5, 120], [9, 148]], [[-150, 34], [-110, 29]], [[-30, 70], [-2, 92]], [[190, 56], [204, 40]],
];

// देवदर्शन: पात्रापासून दूर आकाशात
const DARSHAN = {
  shiva: { at: [-238, 34, -4], face: Math.PI / 2, size: 250, cam: [44, 5, 14], look: [-238, 128, -4] },
  vishnu: { at: [-585, 40, -90], face: Math.PI / 2, size: 270, cam: [-283, 34, -78], look: [-585, 165, -90] },
  hanuman: { at: [-112, 34, -175], face: 0, size: 235, cam: [-104, 5, 104], look: [-112, 140, -175] },
};

export function createRoam(G, world) {
  const { hero, combat } = G;
  const data = Object.assign({ found: [], seen: [], lamps: [], camps: [], plates: [], last: 'temple' }, G.worldSave);
  const save = () => G.saveWorld(data);
  const R = { data, active: false, mount: null, horse: null, camp: null, gate: null };

  for (const id of data.lamps) world.lamps[id]?.light(true);
  data.plates.forEach((i) => world.plates[i] && (world.plates[i].visible = false));
  R.bonus = () => ({ hp: 10 * (Math.ceil(data.camps.length / 2) + Math.floor(data.plates.length / 4)), stamina: 10 * Math.floor(data.camps.length / 2) });

  // तळांवर काळा धूर, लांबूनही दिसणारा
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.6, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const smoke = CAMPS.map((c) => {
    const m = new THREE.Group(); m.position.set(c.x, worldHeight(c.x, c.z), c.z);
    for (let i = 0; i < 14; i++) m.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: '#1d1226', transparent: true, depthWrite: false })));
    m.visible = !data.camps.includes(c.id); G.hubGroup.add(m); return m;
  });
  function updateSmoke(clock) {
    smoke.forEach((m, n) => {
      if (!m.visible) return;
      m.children.forEach((s, i) => {
        const u = (clock * .055 + i / 14 + n * .13) % 1;
        s.position.set(Math.sin(i * 2.4 + clock * .3) * (.5 + u * 2.5) + u * u * 9, 1.5 + u * 30, Math.cos(i * 1.7 + clock * .25) * (.5 + u * 2.5));
        s.scale.setScalar(2 + u * 8); s.material.opacity = .6 * Math.min(1, u * 8) * (1 - u); s.material.rotation = i + clock * .1 * (i % 2 ? 1 : -1);
      });
    });
  }

  // गावकरी
  const people = WALKS.map(([a, b], i) => {
    const h = makeHuman(LOOKS[i % LOOKS.length]); h.root.scale.setScalar(1.06);
    G.hubGroup.add(h.root);
    return { h, rig: new Rig(h), a: V(a[0], 0, a[1]), b: V(b[0], 0, b[1]), k: (i * .37) % 1, dir: 1, t: i, stop: 0, line: TALK[i % TALK.length] };
  });
  function updatePeople(dt) {
    for (const p of people) {
      const len = p.a.distanceTo(p.b), pos = p.h.root.position;
      const x = lerp(p.a.x, p.b.x, p.k), z = lerp(p.a.z, p.b.z, p.k), dist = Math.hypot(x - hero.pos.x, z - hero.pos.z);
      p.h.root.visible = dist < 85;
      if (!p.h.root.visible) continue;
      let speed = 0;
      if (dist < 2.2) p.h.root.rotation.y += wrap(Math.atan2(hero.pos.x - x, hero.pos.z - z) - p.h.root.rotation.y) * Math.min(1, dt * 6);
      else if ((p.stop -= dt) <= 0) {
        speed = 1.15; p.k += p.dir * speed * dt / len;
        if (p.k > 1 || p.k < 0) { p.k = Math.min(1, Math.max(0, p.k)); p.dir *= -1; p.stop = 2 + Math.random() * 4; }
        p.h.root.rotation.y = Math.atan2((p.b.x - p.a.x) * p.dir, (p.b.z - p.a.z) * p.dir);
      }
      pos.set(x, worldHeight(x, z), z); p.t += dt;
      if (dist < 45) animate(p.rig, { dt, t: p.t, speed: speed / 1.06, still: !speed });
    }
  }

  // ---------- घोडा ----------
  function horseAt(x, z) {
    if (!R.horse) { R.horse = makeHorse(); G.scene.add(R.horse); R.horse.userData.speed = 0; }
    R.horse.position.set(x, groundHeight(x, z), z); R.horse.visible = true; return R.horse;
  }
  const precinct = (p, pad = 0) => Math.abs(p.x) < 29 + pad && Math.abs(p.z) < 25 + pad;
  R.precinct = precinct;
  R.callHorse = () => {
    if (!R.active || R.mount || G.fighting) return;
    if (precinct(hero.pos, 3)) return G.toast(G.t('मंदिराच्या आवारात घोडा येत नाही', 'No horses inside the temple precinct'));
    const near = R.horse?.visible && Math.hypot(R.horse.position.x - hero.pos.x, R.horse.position.z - hero.pos.z) < 8;
    if (!near) {
      const back = G.camYaw(), x = hero.pos.x + Math.sin(back) * 11, z = hero.pos.z + Math.cos(back) * 11;
      const h = horseAt(x, z); h.rotation.y = back + Math.PI;
    }
    R.coming = true; sfx.conch?.(); G.toast(G.t('🐎 शीळ घातली — घोडा येतोय', '🐎 You whistle — your horse is coming'));
  };
  R.ride = () => {
    const h = R.horse; R.coming = false;
    R.mount = { face: h.rotation.y, speed: 0, step: 0 };
    hero.place(h.position.x, h.position.z, h.rotation.y); hero.script({ type: 'walk' });
    G.toast(G.t('W/A/S/D — चालवा · Shift — दौड · E — उतरा', 'WASD ride · Shift gallop · E dismount'), 4);
  };
  R.dismount = () => {
    if (!R.mount) return;
    const f = R.mount.face, h = R.horse; R.mount = null;
    const x = h.position.x + Math.cos(f) * 1.1, z = h.position.z - Math.sin(f) * 1.1;
    hero.reset(); hero.arm(hero.weapon); hero.place(x, z, f); h.userData.speed = 0;
  };
  function updateHorse(dt, input, clock) {
    const h = R.horse; if (!h?.visible) return;
    const m = R.mount;
    if (m) {
      const amount = Math.min(1, Math.hypot(input.x, input.z));
      if (amount > .15) m.face += wrap(Math.atan2(input.x, input.z) - m.face) * Math.min(1, dt * (m.speed > 9 ? 2.2 : 3.6));
      const target = amount > .15 ? (input.sprint ? 14 : 7) * amount : 0;
      m.speed = lerp(m.speed, target, Math.min(1, dt * (target > m.speed ? 1.6 : 3.2)));
      const p = h.position, ox = p.x, oz = p.z;
      move(p, Math.sin(m.face) * m.speed * dt, Math.cos(m.face) * m.speed * dt, .7, .45, 2.2);
      if (precinct(p)) { p.x = ox; p.z = oz; m.speed = 0; G.toast(G.t('पवित्र आवार — इथे पायी जा', 'Sacred ground — go on foot'), 1.6); }
      else if (Math.hypot(p.x - ox, p.z - oz) < m.speed * dt * .3) m.speed *= .7;
      p.y += (standY(p.x, p.z, p.y + .3) - p.y) * Math.min(1, dt * 14);
      h.rotation.y = m.face; h.userData.gait(clock, m.speed);
      hero.pos.copy(p); hero.face = m.face;
      if ((m.step += m.speed * dt) > 1.5) { m.step = 0; footfall('stone', Math.min(1.2, m.speed / 8)); }
    } else if (R.coming) {
      const dx = hero.pos.x - h.position.x, dz = hero.pos.z - h.position.z, d = Math.hypot(dx, dz);
      if (d > 2.4) {
        const sp = Math.min(9, 2 + d);
        move(h.position, dx / d * sp * dt, dz / d * sp * dt, .7, .45, 2.2); h.rotation.y = Math.atan2(dx, dz);
        h.position.y = standY(h.position.x, h.position.z, h.position.y + .3); h.userData.gait(clock, sp);
      } else { R.coming = false; h.userData.gait(clock, 0); }
      if (d > 60) R.coming = false;
    } else h.userData.gait(clock, 0);
  }

  // ---------- तळ ----------
  function updateCamps() {
    const c = R.camp;
    if (c) {
      const d = Math.hypot(hero.pos.x - c.x, hero.pos.z - c.z);
      if (c.foes.every((f) => f.state === 'dead')) {
        data.camps.push(c.id); smoke[c.i].visible = false; R.camp = null; G.fighting = false; setIntensity(0); save(); G.applyBonus(true);
        cue('chapter'); G.toast(G.t(`तळ मोकळा! ${data.camps.length}/${CAMPS.length} — सामर्थ्य वाढलं`, `Camp cleared! ${data.camps.length}/${CAMPS.length} — you grow stronger`), 4);
      } else if (d > 55) { R.camp = null; G.fighting = false; setIntensity(0); combat.clear(); }
      return;
    }
    if (R.mount) return;
    CAMPS.some((camp, i) => {
      if (data.camps.includes(camp.id) || Math.hypot(hero.pos.x - camp.x, hero.pos.z - camp.z) > 19) return false;
      R.camp = { ...camp, i, foes: camp.foes.map(([kind, dx, dz]) => combat.spawn(kind, camp.x + dx, camp.z + dz)) };
      G.fighting = true; setIntensity(1); G.toast(G.t('⚔ सावल्यांचा तळ!', '⚔ A shadow camp!'));
      return true;
    });
  }

  async function darshan(id) {
    const d = DARSHAN[id], from = V(...d.cam), look = V(...d.look);
    const god = G.deity(id, { x: d.at[0], y: d.at[1], z: d.at[2], face: d.face, size: d.size });
    god.show(1, 2.5); G.cosmos(.9, 2.5); cue('light');
    await G.cine([
      { d: 5, cam: [from, from.clone().add(V(0, 1.5, 0))], look: [hero.pos.clone().add(V(0, 4, 0)), look] },
      { d: 5, cam: [from.clone().add(V(0, 1.5, 0)), from.clone().add(V(-4, 4, -3))], look: [look, look.clone().add(V(0, 22, 0))] },
    ]);
    G.hideGods();
  }

  function rest(p) {
    hero.hp = hero.maxHp; hero.stamina = hero.maxStamina; data.last = p.id;
    if (!data.lamps.includes(p.id)) { data.lamps.push(p.id); world.lamps[p.id].light(true); sfx.bell?.(); G.toast(G.t('🪔 विश्रांती-दीप लागला — नकाशातून इथे येता येईल', '🪔 Resting lamp lit — you can travel here from the map'), 4); }
    else { sfx.pickup(); G.toast(G.t('विश्रांती घेतली', 'You rest')); }
    save();
  }

  // जवळची कृती (E)
  R.near = () => {
    if (R.mount) return { label: G.t('घोड्यावरून उतरा', 'Dismount'), run: R.dismount };
    if (!R.active || hero.busy || R.camp) return null;
    const p = hero.pos, dist = (x, z) => Math.hypot(p.x - x, p.z - z);
    if (R.horse?.visible && dist(R.horse.position.x, R.horse.position.z) < 2.4) return { label: G.t('घोड्यावर बसा', 'Mount the horse'), run: R.ride };
    for (const place of PLACES) {
      const l = world.lamps[place.id];
      if (!l || dist(l.x, l.z) > 2.6) continue;
      const lit = data.lamps.includes(place.id);
      if (lit && place.darshan) return { label: G.t('दर्शन घ्या', 'Receive darshan'), run: () => { rest(place); darshan(place.darshan); } };
      return { label: lit ? G.t('विश्रांती घ्या', 'Rest') : G.t('दिवा लावा', 'Light the lamp'), run: () => rest(place) };
    }
    const i = PLATES.findIndex(([x, z], k) => !data.plates.includes(k) && dist(x, z) < 2);
    if (i >= 0) return { label: G.t('ताम्रपट वाचा', 'Read the copper plate'), run: () => {
      data.plates.push(i); world.plates[i].visible = false; save(); G.applyBonus(false); sfx.pickup();
      const [, , mr, en] = PLATES[i];
      G.journal(G.t(`ताम्रपट ${i + 1}`, `Copper plate ${i + 1}`), G.t(mr, en));
      G.toast(G.t(mr, en), 6);
    } };
    const person = people.find((q) => q.h.root.visible && dist(q.h.root.position.x, q.h.root.position.z) < 2);
    if (person) return { label: G.t('बोला', 'Talk'), run: () => {
      const q = person.h.root.position, to = hero.pos.clone().sub(q).setY(0).normalize();
      G.talk([['v', G.t(...person.line)]], { cam: q.clone().addScaledVector(to, 2.1).add(V(to.z * .9, 1.75, -to.x * .9)), look: q.clone().add(V(0, 1.35, 0)) });
    } };
    if (dist(TOWER.base[0], TOWER.base[1]) < 2.6 && p.y < 4) return { label: G.t('बुरुज चढा', 'Climb the tower'), run: () => {
      hero.climbTo(V(TOWER.x, TOWER.top, TOWER.z + 1.6), 3.2, () => {
        data.seen = PLACES.map((q) => q.id); save(); cue('light');
        G.toast(G.t('🗼 उंचावरून सगळा परिसर दिसला — नकाशावर नावं आली (M)', '🗼 You see the whole land — names added to your map (M)'), 5);
      });
    } };
    return null;
  };

  R.update = (dt, input, clock) => {
    updatePeople(dt);
    updateHorse(dt, input, clock);
    for (const place of PLACES) {
      if (data.found.includes(place.id) || Math.hypot(hero.pos.x - place.x, hero.pos.z - place.z) > place.r) continue;
      data.found.push(place.id); save();
      if (R.active) { cue('diya'); G.toast(G.t('📍 नवीन ठिकाण: ', '📍 Discovered: ') + G.t(...place.name), 3.5); }
    }
    if (!R.active) return;
    updateCamps();
    updateSmoke(clock);
    const gate = GATES.find((g) => Math.hypot(hero.pos.x - g.x, hero.pos.z - g.z) < 16);
    if (gate && R.gate !== gate.id) G.toast(G.t(`वेस ${gate.id} — शापित. मुकुट परत येईपर्यंत बंद.`, `Gate ${gate.id} — cursed. Sealed until the crowns return.`), 4);
    R.gate = gate?.id;
    // मंदिराच्या आवारात शस्त्र म्यान, चाल शांत
    G.calm = !R.mount && precinct(hero.pos);
  };

  // प्रसंग बदलताना
  R.stop = () => { R.dismount(); R.active = false; R.camp = null; R.coming = false; if (R.horse) R.horse.visible = false; people.forEach((p) => (p.stop = 0)); };
  return R;
}
