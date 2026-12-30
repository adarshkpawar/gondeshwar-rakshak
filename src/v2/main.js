// गोंदेश्वर रक्षक — सिन्नरचा शाप (नवी मोहीम, P00–M04).
import * as THREE from 'three';
import { daylight } from '../daylight.js';
import { Physics, standY, bounds } from '../physics.js';
import { groundHeight, colliders, camBlocks } from '../world.js';
import { animate, Ragdoll } from '../anim.js';
import { makeChiku } from '../chars.js';
import { dressKalash, whenReady } from '../props.js';
import { initAudio, sfx, cue, toggleMute, setIntensity } from '../audio.js';
import { buildRegions, activate, AKHADA, clamp } from './regions.js';
import { Hero, Combat, wrap } from './actors.js';
import { makeDeity, makeCosmos, DEITIES } from './gods.js';
import { MISSIONS, STATE_AT, npc } from './campaign.js';
import { LINES, WHO } from './text.js';
import { buildOpenWorld, PLACES, CAMPS } from './openworld.js';
import { createRoam, seatRider } from './roam.js';
import { createMinimap } from './minimap.js';
import { createPost } from './post.js';
import { createZones, jungleWeight, wadaWeight } from './zones.js';
import { createMotes } from './motes.js';
import { createGrass, updateLOD } from './foliage.js';
import { ROADS, worldHeight, EDGE } from './openworld.js';
import { lakeDepth, lakeGround } from '../lake.js';

const $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, smooth = (k) => k * k * (3 - 2 * k);
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const prefs = store.get('gr2_prefs') || { lang: 'mr', assist: false, quality: touch ? 'low' : 'high' };
const t = (mr, en) => (prefs.lang === 'mr' ? mr : en);

// ---------- renderer आणि आकाश ----------
const renderer = new THREE.WebGLRenderer({ antialias: !touch, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#b9cde4', .006);
const camera = new THREE.PerspectiveCamera(60, 1, .1, 900);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 74 : 58; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const hemi = new THREE.HemisphereLight('#cfe2ff', '#886b56', 1.15); scene.add(hemi);
{
  const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.16,.11,.08),vec3(.85,.7,.55),smoothstep(-.3,.1,d.y));c=mix(c,vec3(.35,.5,.8),smoothstep(.1,.8,d.y));gl_FragColor=vec4(c,1.);}' })));
  scene.environment = pm.fromScene(env).texture; scene.environmentIntensity = .45; pm.dispose();
}
const sun = new THREE.DirectionalLight('#ffe6bd', 3.4); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#9fb8ff', .55); scene.add(rim, rim.target);   // पात्र पार्श्वभूमीतून उठावं
const post = createPost(renderer), zones = createZones();
const fill = new THREE.PointLight('#ffe2c0', .8, 6.5, 1.3); scene.add(fill);   // पात्राचा चेहरा अंधारात हरवू नये
const sky = daylight();

const regions = buildRegions(scene), list = Object.values(regions);
const world = buildOpenWorld(regions.hub);
activate(regions.hub, list);
// हब चे आकाश हेच सर्वांचे; त्याचे प्रकाश-मूल्य आपण चालवतो
const hubLight = regions.hub.world.light, phys = new Physics(regions.hub.group); phys.resetPots();
const cosmos = makeCosmos(); scene.add(cosmos.mesh);
const deities = {};
const combatHolder = {};

// पोत दूरवरही स्पष्ट
scene.traverse((o) => { for (const mat of [].concat(o.material || [])) for (const t of [mat.map, mat.normalMap]) if (t && t.anisotropy < 8) { t.anisotropy = 8; t.needsUpdate = true; } });

// ---------- गवत ----------
const grass = createGrass(scene, {
  height: (x, z) => (x > 57 && x < 161 && z > -38 && z < 107 ? lakeGround(x, z) : worldHeight(x, z)),
  jungle: jungleWeight, dead: (x, z) => Math.max(0, Math.min(1, (130 - Math.hypot(x - 40, z + 300)) / 45)),
  density(g) {
    const rect = (x1, z1, x2, z2) => g.fillRect(x1, z1, x2 - x1, z2 - z1);
    g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(0, 0, EDGE + 25, 0, 7); g.fill();
    g.fillStyle = '#8a8a8a'; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill();
    g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5.4;
    for (const road of ROADS) { g.beginPath(); road.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
    g.fillStyle = '#000';
    rect(-31, -28, 31, 28); rect(-39, 39, 39, 86); rect(-2, -44, 5, 40); rect(0, -3.4, 60, 3.4); rect(-125, 79, -99, 105); rect(-108, -98, -84, -74); rect(25, -325, 55, -268);
    for (let z = -100; z <= 100; z += 3) for (let x = 56; x <= 162; x += 3) if (lakeDepth(x, z) > -1) rect(x - 1.8, z - 1.8, x + 1.8, z + 1.8);
    for (const k of regions.hub.colliders) if (k.x2 - k.x1 < 45 && k.z2 - k.z1 < 45 && k.y2 - k.y1 > .5) rect(k.x1 - .2, k.z1 - .2, k.x2 + .2, k.z2 + .2);
  },
});

// ---------- कण ----------
const sparks = [];
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const motes = createMotes(scene, dot);
world.onThunder = (d) => { if (d < 150) setTimeout(() => sfx.thunder(), 250 + d * 6); };
function burst(x, y, z, color, n, speed, size, gravity, life, additive = true) {
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos.set([x, y, z], i * 3); const a = Math.random() * 6.28, b = Math.random() * 2 - .6, s = speed * (.3 + Math.random()); vel.push(V(Math.cos(a) * s, b * s + 1, Math.sin(a) * s)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, color, size, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  p.frustumCulled = false; scene.add(p); sparks.push({ p, vel, gravity, life, max: life });
}
function updateSparks(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.life -= dt;
    if (s.life <= 0) { scene.remove(s.p); s.p.geometry.dispose(); sparks.splice(i, 1); continue; }
    const a = s.p.geometry.attributes.position;
    s.vel.forEach((v, j) => { v.y -= s.gravity * dt; v.multiplyScalar(1 - dt * 2.2); a.setXYZ(j, a.getX(j) + v.x * dt, a.getY(j) + v.y * dt, a.getZ(j) + v.z * dt); });
    a.needsUpdate = true; s.p.material.opacity = s.life / s.max;
  }
}

// ---------- खेळाची स्थिती (G) ----------
const G = {
  t, scene, camera, phys, mode: 'menu', gen: 0, waiters: [], spots: [], actors: [], temps: [], counts: {}, lock: null,
  calm: false, meditate: false, slide: false, assist: prefs.assist, skill: null, fighting: false, save: store.get('gr2_save') || {}, region: regions.hub,
  day: .12, stormNow: 0, stormGoal: 0, stormRate: 1, shakeAmt: 0, stop: 0, slow: 1,
};
const hero = G.hero = new Hero(G);
const combat = G.combat = new Combat(G);
let yaw = Math.PI / 2, pitch = .2, camDist = 4.6;
const focus = V();

G.shake = (v) => (G.shakeAmt = Math.max(G.shakeAmt, prefs.calm ? 0 : v));
G.hitstop = (s) => (G.stop = Math.max(G.stop, s));
G.flash = (color = '#7a0a08') => { if (prefs.calm) return; $('flash').style.background = color; $('flash').animate([{ opacity: .55 }, { opacity: 0 }], 600); };
G.impact = (pos, color, n, up = 1) => burst(pos.x, pos.y + up, pos.z, color, n, 4.2, .2, 9, .42);
G.smoke = (x, y, z, n) => { burst(x, y + 1, z, '#1a1026', n, 3.4, 1.5, -.5, 1.4, false); };
G.quake = (x, y, z) => { sfx.blast(); G.shake(.55); burst(x, y + .2, z, '#8a6c4c', 36, 6, .5, 6, .9, false); burst(x, y + .3, z, '#ff7a30', 18, 7, .25, 10, .5); if (G.region === regions.hub) phys.rubble(x, y, z, 10, 5); };
G.storm = (v, sec = 2) => { G.stormGoal = v; G.stormRate = 1 / Math.max(.05, sec); };
G.cosmos = (v, sec = 3) => cosmos.show(v, sec);
G.deity = (id, { x, y, z, face, size }) => {
  const d = deities[id] ||= makeDeity(id, 100);
  if (!d.group.parent) scene.add(d.group);
  d.group.position.set(x, y, z); d.group.rotation.y = face; d.group.scale.setScalar(size / 100);
  return d;
};
G.hideGods = () => { for (const d of Object.values(deities)) d.show(0, 0); cosmos.show(0, 0); };
G.kalash = (parent) => { const g = new THREE.Group(); parent.add(g); dressKalash(g); return g; };

G.go = (id, o = {}) => {
  const r = regions[id];
  R?.dismount();
  activate(r, list); G.region = r;
  hero.hp = hero.maxHp; hero.stamina = hero.maxStamina; hero.gesture = null; hero.carry = false;
  hero.place(o.x ?? 0, o.z ?? 0, o.face ?? 0);
  hero.root.visible = !o.hidden;
  G.day = o.day ?? r.day; G.stormNow = G.stormGoal = o.storm ?? r.storm;
  yaw = (o.face ?? 0) + Math.PI; pitch = .18; focus.copy(hero.pos);
  regions.hub.world.nature.sky.visible = !r.indoor;
  camera.position.set(hero.pos.x + Math.sin(yaw) * 2.4, hero.pos.y + 2, hero.pos.z + Math.cos(yaw) * 2.4); camera.lookAt(hero.pos.x, hero.pos.y + 1.4, hero.pos.z);
  if (G.pet) { G.pet.root.visible = o.chiku !== false; G.pet.root.position.set(hero.pos.x - 1, hero.pos.y, hero.pos.z + .8); G.pet.mode = 'follow'; }
  else if (G.save.chiku && o.chiku !== false) G.companion(hero.pos.x - 1, hero.pos.z + .8);
  return r;
};
G.temp = (parent) => { const g = new THREE.Group(); parent.add(g); G.temps.push(g); return g; };
G.view = (y, p = .2) => { yaw = y; pitch = p; };   // y = पात्रापासून कॅमेऱ्याची दिशा

// ---------- वाट पाहणे ----------
G.until = (pred) => new Promise((done) => G.waiters.push({ pred, done }));
G.wait = (sec) => { let left = sec; return G.until((dt) => (left -= dt) <= 0); };
function pump(dt) {
  const now = G.waiters; G.waiters = [];
  const keep = [], fire = [];
  for (const w of now) (w.pred(dt) ? fire : keep).push(w);
  G.waiters = keep.concat(G.waiters);
  for (const w of fire) w.done();
}

// ---------- सूचना ----------
G.goal = (text) => { $('goal').textContent = text || ''; $('goal').classList.toggle('on', !!text); };
let toastT = 0, hintT = 0;
G.toast = (text, sec = 2.6) => { $('toast').textContent = text; $('toast').classList.add('on'); toastT = sec; };
G.hint = (text, sec = 6) => { $('hint').textContent = text; $('hint').classList.add('on'); hintT = sec; };
G.say = (key) => G.toast(key === 'later' ? t('अजून थोडं — पुढच्या झोक्याला', 'Not yet — wait for the far swing') : t('पलीकडच्या टोकाला Space', 'Press Space at the far end'));
G.journal = (name, note) => {
  const j = (G.save.journal ||= []);
  if (!j.some((e) => e[0] === name)) { j.push([name, note]); persist(); G.toast(t('📖 वहीत नोंद: ', '📖 Journal: ') + name); }
};
const persist = () => store.set('gr2_save', G.save);
G.boss = (foe, name) => { G.bossFoe = foe; $('boss').classList.toggle('hide', !foe); if (foe) $('bname').textContent = name; };
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 24, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc04a', transparent: true, opacity: .17, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
beacon.visible = false; scene.add(beacon); G.beacon = beacon;
const wayBeam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 60, 16, 1, true), beacon.material); wayBeam.visible = false; scene.add(wayBeam);

G.walkTo = async (x, z, label, radius = 2) => {
  G.goal(label); beacon.position.set(x, groundHeight(x, z) + 12, z); beacon.visible = true;
  await G.until(() => Math.hypot(hero.pos.x - x, hero.pos.z - z) < radius && !hero.air && !hero.busy);
  beacon.visible = false;
};
const gem = () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshBasicMaterial({ color: '#ffd66a', toneMapped: false })); scene.add(m); return m; };
G.interact = (x, z, label, radius = 1.6, tag) => new Promise((done) => {
  const s = { x, z, label, radius, tag, done, mark: gem() }; s.mark.position.set(x, groundHeight(x, z) + 1.9, z); G.spots.push(s);
});
G.clearSpots = (tag) => { G.spots = G.spots.filter((s) => (tag && s.tag !== tag) || (scene.remove(s.mark), false)); };
const nearSpot = () => {
  let best, d0 = 1e9;
  for (const s of G.spots) { const d = Math.hypot(hero.pos.x - s.x, hero.pos.z - s.z); if (d < s.radius && d < d0 && !hero.busy) { best = s; d0 = d; } }
  return best;
};
const openFoe = () => combat.alive().find((f) => f.open && !f.spar && Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < f.r + 2.4);

// ---------- संवाद आणि चलचित्र ----------
let advance = false, skipping = false, shotCam = null;
const nameOf = (k) => WHO[k][prefs.lang === 'mr' ? 0 : 1];
const lineOf = (l) => (typeof l === 'string' ? [LINES[l][0], LINES[l][prefs.lang === 'mr' ? 1 : 2]] : l);
function subtitle(l) {
  if (!l) { $('sub').classList.add('hide'); return; }
  const [who, text] = lineOf(l);
  $('swho').textContent = nameOf(who); $('stext').textContent = text; $('sub').classList.remove('hide');
}
function frame(on) { document.body.classList.toggle('cine', on); }
G.cine = async (shots) => {
  R?.dismount(); G.mode = 'cine'; frame(true); skipping = false; $('skip').classList.remove('hide');
  for (const s of shots) {
    s.on?.();
    const line = s.line ?? s.text;
    subtitle(line);
    const dur = line ? Math.max(s.d, lineOf(line)[1].length * .055 + 1.2) : s.d;
    let tt = 0; advance = false; camera.position.copy(s.cam[0]); camera.lookAt(s.look[0]);
    await G.until((dt) => {
      tt += dt; const k = skipping || advance ? 1 : Math.min(1, tt / dur), e = smooth(k);
      camera.position.lerpVectors(s.cam[0], s.cam[1], e);
      camera.position.y += groundHeight(camera.position.x, camera.position.z) > 3 ? 0 : 0;
      camera.lookAt(V().lerpVectors(s.look[0], s.look[1], e));
      s.tick?.(k, dt);
      return k >= 1;
    });
  }
  subtitle(null); frame(false); $('skip').classList.add('hide'); skipping = false;
  G.mode = 'play'; focus.copy(hero.pos);
};
G.talk = async (lines, shot) => {
  R?.dismount(); const before = G.mode; G.mode = 'talk'; frame(true); shotCam = shot || null;
  if (shot && camera.position.distanceTo(shot.cam) > 8) camera.position.copy(shot.cam);
  for (const l of lines) {
    subtitle(l); advance = false;
    let tt = 0; const auto = lineOf(l)[1].length * .09 + 4;
    await G.until((dt) => (tt += dt) > auto || (advance && tt > .25));
  }
  subtitle(null); frame(false); shotCam = null; G.mode = before === 'cine' ? 'play' : before;
};
G.title = async (head, sub) => {
  const before = G.mode; G.mode = 'card'; $('card').classList.add('on'); $('chead').textContent = head; $('csub').textContent = sub || '';
  let tt = 0; advance = false;
  await G.until((dt) => (tt += dt) > 4.2 || (advance && tt > .6));
  $('card').classList.remove('on'); G.mode = before === 'menu' ? 'play' : before;
};
G.choose = (title, options) => new Promise((done) => {
  G.mode = 'choose'; document.exitPointerLock?.();
  $('chtitle').textContent = title; $('chlist').innerHTML = '';
  for (const [id, label] of options) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { $('choose').classList.add('hide'); G.mode = 'play'; done(id); }; $('chlist').append(b); }
  $('choose').classList.remove('hide');
});

// ---------- लढाई ----------
G.fight = async (spawns) => {
  G.fighting = true; setIntensity(1);
  const foes = spawns.map(([kind, x, z]) => combat.spawn(kind, x, z));
  await G.until(() => foes.every((f) => f.state === 'dead'));
  G.fighting = false; setIntensity(0);
};
G.stat = (name) => { G.counts[name] = (G.counts[name] || 0) + 1; };
G.count = (name, v) => { if (v !== undefined) G.counts[name] = v; return G.counts[name] || 0; };
G.drill = async (label, stat, n, also) => {
  const base = () => G.count(stat) + (also ? G.count(also) : 0), start = base();
  G.fighting = true;
  await G.until(() => { const got = Math.min(n, base() - start); G.goal(`${label}  ${got}/${n}`); return got >= n; });
  G.fighting = false; sfx.pickup();
};
G.ustaad = (parent) => {
  const u = npc(G, parent, { variant: 'strong', skin: '#94603f', pants: '#e2d3b4', pantsBottom: .42, dhoti: true, hair: '#8b8680', hairStyle: 'short', mustache: '#d8d4cc', size: 1.12 }, AKHADA.ustaad.x, AKHADA.ustaad.z, -1);
  return u.root;
};

// ---------- चिकू ----------
const ORDERS = { follow: ['सोबत चल', 'Follow'], wait: ['इथे थांब', 'Wait'], investigate: ['शोध', 'Investigate'], distract: ['लक्ष वेध', 'Distract'] };
G.companion = (x, z) => {
  if (!G.pet) { const root = makeChiku(); scene.add(root); G.pet = { root, mode: 'follow', t: 0 }; }
  G.pet.root.position.set(x, groundHeight(x, z), z); G.pet.root.visible = true;
  return G.pet;
};
G.dropPet = () => { if (G.pet) scene.remove(G.pet.root); G.pet = null; };
function orderPet() {
  const p = G.pet; if (!p?.root.visible) return;
  const names = Object.keys(ORDERS); p.mode = names[(names.indexOf(p.mode) + 1) % names.length];
  G.toast(t('🐒 चिकू: ', '🐒 Chiku: ') + ORDERS[p.mode][prefs.lang === 'mr' ? 0 : 1]);
}
function updatePet(dt) {
  const p = G.pet; if (!p?.root.visible) return;
  p.t += dt;
  const at = p.root.position;
  let goal = null;
  if (p.mode === 'follow') goal = V(hero.pos.x - Math.sin(hero.face) * 1.3 + Math.cos(hero.face) * .8, 0, hero.pos.z - Math.cos(hero.face) * 1.3 - Math.sin(hero.face) * .8);
  else if (p.mode === 'investigate') { const s = G.spots[0]; goal = s ? V(s.x + .7, 0, s.z) : beacon.visible ? beacon.position.clone() : null; }
  else if (p.mode === 'distract') {
    const f = combat.alive().find((e) => !e.spar);
    if (f) { goal = V(f.pos.x + Math.sin(p.t * 2) * 2.2, 0, f.pos.z + Math.cos(p.t * 2) * 2.2); if (Math.hypot(at.x - f.pos.x, at.z - f.pos.z) < 3.4) { f.cool = Math.max(f.cool, .9); f.face += dt * 2.4 * Math.sin(p.t); } }
  }
  if (goal) {
    const dx = goal.x - at.x, dz = goal.z - at.z, d = Math.hypot(dx, dz), far = Math.hypot(hero.pos.x - at.x, hero.pos.z - at.z);
    if (far > 14 || at.y < hero.pos.y - 3) at.set(hero.pos.x, hero.pos.y, hero.pos.z + .8);   // माकड धोक्यात पडत नाही
    else if (d > .35) {
      const step = Math.min(d, (d > 3 ? 6.4 : 3.2) * dt), nx = at.x + dx / d * step, nz = at.z + dz / d * step;
      if (groundHeight(nx, nz) > hero.pos.y - 2.5) { at.x = nx; at.z = nz; }
      p.root.rotation.y = Math.atan2(dx, dz);
      p.hop = (p.hop || 0) + dt * 11;
    } else p.root.rotation.y = Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z);
  }
  const moving = goal && Math.hypot(goal.x - at.x, goal.z - at.z) > .5;
  at.y += (groundHeight(at.x, at.z) + (moving ? Math.abs(Math.sin(p.hop || 0)) * .2 : 0) - at.y) * Math.min(1, dt * 10);
}

// ---------- स्वारी, तोल, ताल ----------
let ride = null;
G.ride = async (vehicle, o) => {
  R?.dismount();
  const a = V(o.from[0], 0, o.from[1]), b = V(o.to[0], 0, o.to[1]), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
  hero.place(a.x, a.z, Math.atan2(dir.x, dir.z)); hero.script({ type: 'walk' });
  ride = { vehicle, o, a, dir, side: V(dir.z, 0, -dir.x), len, d: 0, off: 0, face: Math.atan2(dir.x, dir.z), speed: 0 };
  await G.until(() => ride.d >= ride.len);
  ride = null; hero.reset(); hero.arm(hero.weapon);
};
function updateRide(dt, input) {
  const r = ride, o = r.o;
  r.speed = lerp(r.speed, o.speed * (input.forward > .3 ? 1.55 : input.forward < -.3 ? .35 : 1), Math.min(1, dt * 2));
  r.d = Math.min(r.len, r.d + r.speed * dt);
  r.off = clamp(r.off - input.side * dt * 2.4, -o.width, o.width);
  const p = r.a.clone().addScaledVector(r.dir, r.d).addScaledVector(r.side, r.off * Math.min(1, (r.len - r.d) / 4));
  p.y = groundHeight(p.x, p.z);
  r.vehicle.position.copy(p); r.vehicle.rotation.y = r.face - input.side * .14;
  r.vehicle.userData.gait?.(clock, r.speed); r.vehicle.userData.roll?.(clock, r.d);
  hero.pos.copy(p).addScaledVector(r.dir, o.ahead || 0);
  hero.face = r.face;
}
const seatPose = () => seatRider(hero, ride.vehicle, ride.face, ride.o.seat, ride.o.horse, clock);
let balance = null, beat = null;
G.balance = async ({ from, to, z, sack }) => {
  hero.place(from, z, Math.PI / 2); hero.script({ type: 'walk' }); G.view(-Math.PI / 2);
  balance = { x: from, z, from, to, sway: 0, v: .25, sack };
  hero.h.attach('chest', sack, [0, 1.36, -.13]); sack.position.y += 0; sack.rotation.set(0, 0, Math.PI / 2);
  $('balance').classList.remove('hide');
  G.goal(t('W — पुढे चाला;  A / D — तोल सावरा', 'W walk;  A / D balance'));
  await G.until(() => balance.x >= balance.to);
  $('balance').classList.add('hide'); sack.removeFromParent(); G.region.group.add(sack); sack.position.set(to + .8, .25, z + 1); sack.rotation.set(0, 0, Math.PI / 2);
  balance = null; hero.reset(); hero.arm(hero.weapon); hero.place(to + .4, z, Math.PI / 2); sfx.pickup();
};
function updateBalance(dt, input) {
  const b = balance, assist = G.assist ? .5 : 1;
  b.v += (Math.sin(clock * 2.3) * 1.5 + Math.sin(clock * 5.1) * .7 + b.sway * 1.4) * dt * assist + input.side * 3.6 * dt;
  b.v *= 1 - dt * 1.6; b.sway += b.v * dt;
  const walking = input.forward > .3;
  if (walking) b.x += 1.7 * dt;
  if (Math.abs(b.sway) > 1) { b.x = b.from; b.sway = 0; b.v = .2; sfx.hurt(); G.toast(t('तोल गेला — पुन्हा सुरुवातीपासून', 'You lost balance — start again')); }
  hero.pos.set(b.x, .12, b.z); hero.speed = walking ? 1.7 : 0; hero.face = Math.PI / 2;
  $('bneedle').style.left = `${50 + b.sway * 48}%`;
}
G.rhythm = async (need) => {
  beat = { p: 0, hits: 0, need, flash: 0 };
  hero.script({ type: 'walk' }); hero.face = Math.PI; hero.arm('wood');
  $('rhythm').classList.remove('hide');
  await G.until(() => beat.hits >= need);
  $('rhythm').classList.add('hide'); beat = null; hero.reset(); hero.arm('none'); cue('chapter');
};
function updateRhythm(dt) {
  beat.p = (beat.p + dt / 1.5) % 1; beat.flash -= dt;
  const scale = lerp(2.6, .6, beat.p);
  $('rring').style.transform = `scale(${scale})`;
  G.goal(t(`मुद्गल ताल  ${beat.hits}/${beat.need} — वर्तुळ आत येताच E`, `Mudgar rhythm  ${beat.hits}/${beat.need} — press E as the ring closes`));
}
function rhythmPress() {
  const scale = lerp(2.6, .6, beat.p), ok = Math.abs(scale - 1) < (G.assist ? .34 : .22) && beat.flash <= 0;
  if (ok) { beat.hits++; beat.flash = .5; sfx.swing(); G.shake(.06); } else G.toast(t('ताल चुकला', 'Off beat'), 1);
  $('rcore').className = ok ? 'good' : 'bad';
  setTimeout(() => ($('rcore').className = ''), 180);
}

// ---------- अंतिम वार ----------
async function finisher(foe) {
  const gen = G.gen;
  G.mode = 'finisher'; G.lock = null; hero.script({ type: 'walk' });
  const a = Math.atan2(foe.pos.x - hero.pos.x, foe.pos.z - hero.pos.z);
  const stand = V(foe.pos.x - Math.sin(a) * (foe.r + 1), foe.pos.y, foe.pos.z - Math.cos(a) * (foe.r + 1)), from = hero.pos.clone();
  hero.face = a; foe.state = 'stagger'; foe.t = 9;
  let tt = 0, hit = false; frame(true); sfx.swing();
  await G.until((dt) => {
    tt += dt / Math.max(.2, G.slow);
    const k = Math.min(1, tt / 1.5);
    hero.pos.lerpVectors(from, stand, Math.min(1, k * 3));
    hero.attack = Math.max(.001, 1 - k); hero.swing = { combo: 2 };
    G.slow = k > .32 && k < .6 ? .28 : 1;
    const side = a + 1.9 - k * .9;
    camera.position.set(foe.pos.x + Math.sin(side) * 4.2, foe.pos.y + 1.1 + k, foe.pos.z + Math.cos(side) * 4.2);
    camera.lookAt((foe.pos.x + hero.pos.x) / 2, foe.pos.y + 1.3, (foe.pos.z + hero.pos.z) / 2);
    if (!hit && k > .5) { hit = true; G.hitstop(.18); G.shake(.55); sfx.hit(); G.quake(foe.pos.x, foe.pos.y, foe.pos.z); foe.damage(foe.kind === 'brute' ? 9999 : 120, 0, a, true); G.stat('finisher'); }
    return k >= 1;
  });
  if (gen !== G.gen) return;
  G.slow = 1; frame(false); hero.attack = 0; hero.mode = 'free'; hero.task = null; G.mode = 'play'; focus.copy(hero.pos);
}

// ---------- खुलं जग ----------
G.hubGroup = regions.hub.group; G.worldSave = store.get('gr2_world'); G.saveWorld = (d) => store.set('gr2_world', d); G.camYaw = () => yaw;
G.applyBonus = (heal) => {
  const b = R.bonus(); hero.maxHp = (G.skill === 'guard' ? 130 : 100) + b.hp; hero.maxStamina = 100 + b.stamina;
  if (heal) { hero.hp = hero.maxHp; hero.stamina = hero.maxStamina; }
};
const R = createRoam(G, world);
let waypoint = null;
function startRoam() {
  initAudio(); cleanup(); current = null;
  $('menu').classList.add('hide'); $('darshan').classList.add('hide'); $('hud').classList.remove('hide'); resize();
  G.dropPet(); hero.root.visible = true; G.skill = G.save.skill || null; hero.arm('gada');
  const at = world.lamps[R.data.last] || world.lamps.temple;
  G.mode = 'play'; G.go('hub', { x: at.x + 1.6, z: at.z + 1.6, face: -Math.PI / 2, day: .3, storm: .08, chiku: !!G.save.chiku });
  R.active = true; G.applyBonus(true); fadeIn();
  G.hint(t('M — नकाशा · H — घोडा बोलवा · Shift धरा — धावा · दीप लावा, तळ मोकळे करा, ताम्रपट शोधा', 'M map · H call horse · hold Shift to sprint · light lamps, clear camps, find copper plates'), 9);
}
function travel(lamp) {
  R.dismount(); if (R.horse) R.horse.visible = false;
  hero.place(lamp.x + 1.6, lamp.z + 1.6, hero.face); focus.copy(hero.pos); waypoint = null; fadeIn(); sfx.conch?.();
  if (G.pet) G.pet.root.position.set(hero.pos.x, hero.pos.y, hero.pos.z + .8);
}

// ---------- नकाशा ----------
const maps = createMinimap($('mini'), $('bigmap'));
function goal() {
  if (beacon.visible) return beacon.position;
  if (G.spots.length) return G.spots[0];
  if (waypoint) return waypoint;
  return null;
}
function mapState() {
  return { region: G.region, x: hero.pos.x, z: hero.pos.z, face: hero.face, yaw, lang: prefs.lang, goal: goal(), trees: world.trees,
    foes: combat.alive().map((f) => f.pos), horse: R.horse?.visible && !R.mount && G.region === regions.hub ? R.horse.position : null,
    pet: G.pet?.root.visible ? G.pet.root.position : null, found: R.data.found, seen: R.data.seen,
    lamps: Object.entries(world.lamps).map(([id, l]) => ({ x: l.x, z: l.z, lit: R.data.lamps.includes(id) })),
    camps: R.active ? CAMPS.filter((c) => !R.data.camps.includes(c.id)) : [],
    range: G.region !== regions.hub ? 20 : R.mount ? 105 : 62 };
}
function toggleMap() {
  if (G.mode === 'map') { G.mode = 'play'; $('map').classList.add('hide'); return; }
  if (G.mode !== 'play') return;
  G.mode = 'map'; document.exitPointerLock?.(); $('map').classList.remove('hide');
  const d = R.data;
  $('mapinfo').textContent = t(`ठिकाणं ${d.found.length}/${PLACES.length} · दीप ${d.lamps.length}/${Object.keys(world.lamps).length} · तळ ${d.camps.length}/${CAMPS.length} · ताम्रपट ${d.plates.length}/12`,
    `Places ${d.found.length}/${PLACES.length} · Lamps ${d.lamps.length}/${Object.keys(world.lamps).length} · Camps ${d.camps.length}/${CAMPS.length} · Plates ${d.plates.length}/12`);
  $('maphelp').textContent = G.region !== regions.hub ? '' : R.active ? t('क्लिक करा: खूण ठेवा · लावलेल्या दीपावर क्लिक: तिथे जा', 'Click to set a marker · click a lit lamp to travel') : t('क्लिक करा: खूण ठेवा', 'Click to set a marker');
  maps.drawBig(mapState());
}
$('bigmap').onclick = (e) => {
  const p = maps.pick(e); if (!p || G.region !== regions.hub) return;
  const lamp = R.active && !R.camp && Object.entries(world.lamps).find(([id, l]) => R.data.lamps.includes(id) && Math.hypot(l.x - p.x, l.z - p.z) < 22);
  if (lamp) { toggleMap(); travel(lamp[1]); return; }
  waypoint = p; maps.drawBig(mapState());
};
$('mapclose').onclick = toggleMap;
$('mbtn').onclick = toggleMap;
$('mini').onclick = toggleMap;

// शत्रूंच्या आरोग्यपट्ट्या आणि पडद्याबाहेरच्या धोक्याचे बाण
const fx = $('fx'), proj = V();
function drawFx() {
  const g = fx.getContext('2d');
  if (fx.width !== innerWidth || fx.height !== innerHeight) { fx.width = innerWidth; fx.height = innerHeight; }
  g.clearRect(0, 0, fx.width, fx.height);
  if (G.mode !== 'play') return;
  for (const f of combat.alive()) {
    const d = Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z);
    proj.set(f.pos.x, f.pos.y + (f.kind === 'brute' ? 3 : 2.2), f.pos.z).project(camera);
    const on = proj.z < 1 && Math.abs(proj.x) < .96 && Math.abs(proj.y) < .96;
    const x = (proj.x + 1) / 2 * fx.width, y = (1 - proj.y) / 2 * fx.height;
    if (on) {
      if (f === G.bossFoe || d > 22) continue;
      g.fillStyle = '#000a'; g.fillRect(x - 27, y - 1, 54, 7); g.fillStyle = f.open ? '#ffd34a' : '#e0453a'; g.fillRect(x - 26, y, 52 * f.hp / f.maxHp, 5);
      if (f === G.lock) { g.strokeStyle = '#ffd34a'; g.lineWidth = 2; g.strokeRect(x - 29, y - 3, 58, 11); }
    } else if (d < 16) {
      const a = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) - yaw - Math.PI, sx = -Math.sin(a), sy = -Math.cos(a);
      const r = Math.min(fx.width, fx.height) * .36, px = fx.width / 2 + sx * r, py = fx.height / 2 + sy * r, ang = Math.atan2(sy, sx);
      g.save(); g.translate(px, py); g.rotate(ang); g.beginPath(); g.moveTo(16, 0); g.lineTo(-8, -11); g.lineTo(-8, 11); g.closePath();
      g.fillStyle = f.state === 'wind' || f.state === 'strike' ? '#ff2a1a' : '#ff8a5a88'; g.fill(); g.restore();
    }
  }
}

// ---------- प्रसंग चालवणे ----------
function cleanup() {
  R?.stop(); waypoint = null; $('map').classList.add('hide');
  G.gen++; G.waiters = []; G.clearSpots(); G.actors = []; for (const g of G.temps) g.removeFromParent(); G.temps = []; combat.clear(); G.boss(null); G.goal(''); beacon.visible = false;
  for (const k of ['calm', 'meditate', 'slide', 'fighting']) G[k] = false;
  G.spar = null; G.lock = null; ride = balance = beat = null; G.slow = 1; G.stop = 0; setIntensity(0);
  for (const id of ['balance', 'rhythm', 'choose', 'skip', 'sub', 'dead']) $(id).classList.add('hide');
  $('card').classList.remove('on'); $('hint').classList.remove('on'); frame(false); shotCam = null; G.hideGods();
  hero.reset(); hero.arm(hero.weapon); regions.hill.beams.forEach((b) => (b.visible = false));
  if (rag) rag = null;
}
let rag = null, current = null;
async function play(m, s = 0) {
  cleanup();
  const gen = G.gen;
  for (; m < MISSIONS.length; m++, s = 0) {
    const mission = MISSIONS[m];
    if (s === 0 && m > 0) {
      cleanup(); G.gen = gen; G.mode = 'card';
      await G.title(mission.title[prefs.lang === 'mr' ? 0 : 1], mission.id);
      if (gen !== G.gen) return;
    }
    for (; s < mission.stages.length; s++) {
      if (current && (current.m !== m || current.s !== s)) { cleanup(); G.gen = gen; }
      current = { m, s };
      Object.assign(G.save, { m, s }); persist();
      G.mode = 'play'; fadeIn();
      await mission.stages[s](G);
      if (gen !== G.gen) return;
    }
  }
  cleanup(); G.save.done = true; persist();
  const end = G.gen;
  await G.title(t('पहिला भाग पूर्ण', 'End of this slice'), t('पुढचा प्रसंग (M05) अजून बनवलेला नाही. आता सिन्नर परिसरात मोकळेपणाने फिरा.', 'The next mission (M05) is not built yet. The land of Sinnar is yours to explore.'));
  if (end !== G.gen) return;
  startRoam();
}
const fadeIn = () => $('fade').animate([{ opacity: 1 }, { opacity: 0 }], 900);

G.onDeath = () => {
  G.mode = 'dead'; G.gen++; G.waiters = []; rag = new Ragdoll(hero.h.rigger, V(-Math.sin(hero.face) * 3, 2.4, -Math.cos(hero.face) * 3)); hero.mode = 'down';
  document.exitPointerLock?.();
  setTimeout(() => $('dead').classList.remove('hide'), 900);
};
$('retry').onclick = () => { const c = current; if (!c) return startRoam(); current = null; hero.hp = hero.maxHp; play(c.m, c.s); };

// ---------- पडणे: डोंगरावरून / ओढ्यात ----------
function checkFall() {
  if (G.region !== regions.hill || hero.busy) return;
  const p = hero.pos, wet = p.x > 68 && p.x < 80 && !hero.air && p.y < 6.2;
  if (p.y > -2.5 && !wet) return;
  const points = [[-66, 0], [-10, 0], [10, -3], [24, 4], [38.5, 0], [60, 0], [66, 0], [82, 0], [94, 0]];
  let spot = points[0];
  for (const c of points) if (c[0] < p.x - (wet ? 1.5 : 2)) spot = c;
  if (wet) sfx.water('enter');
  hero.place(spot[0], spot[1], Math.PI / 2); hero.hp = Math.max(1, hero.hp - 8); G.flash('#000'); G.toast(t('पाय घसरला — पुन्हा प्रयत्न करा', 'You slipped — try again'));
}
G.rope = (a) => (regions.hill.rope.rotation.z = a);

// ---------- नियंत्रण ----------
const keys = {}, stick = { x: 0, y: 0 }, held = { guard: false, crouch: false, sprint: false };
let shiftT = 0, hurtAt = 0;
const playing = () => G.mode === 'play';
function action() {
  if (G.mode === 'talk' || G.mode === 'card' || G.mode === 'cine') { advance = true; return; }
  if (!playing()) return;
  if (beat) return rhythmPress();
  if (!R.mount) {
    const foe = openFoe(); if (foe && !hero.busy) return finisher(foe);
    const s = nearSpot();
    if (s) { G.spots.splice(G.spots.indexOf(s), 1); scene.remove(s.mark); hero.reach = .45; sfx.pickup(); s.done(); return; }
  }
  if (G.region === regions.hub) R.near()?.run();
}
function lockOn() {
  if (G.lock) { G.lock = null; return; }
  G.lock = combat.target(hero.pos, yaw + Math.PI, 16) || null;
}
addEventListener('keydown', (e) => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Escape' && G.mode === 'map') return toggleMap();
  if (e.code === 'Escape' || e.code === 'KeyP') return togglePause();
  if (e.code === 'Tab' || e.code === 'KeyM') return toggleMap();
  if (e.code === 'KeyB') return toggleJournal();
  if (e.code === 'KeyN') { toggleMute(); return; }
  if ((e.code === 'Enter' || e.code === 'Space') && ['talk', 'card', 'cine'].includes(G.mode)) { advance = true; return; }
  if (e.code === 'KeyE' || e.code === 'Enter') return action();
  if (!playing()) return;
  if (e.code === 'KeyJ') hero.attackInput('light');
  if (e.code === 'KeyK') hero.attackInput('heavy');
  if (e.code === 'Space') hero.jumpInput();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') hero.dodgeInput();
  if (e.code === 'KeyF') orderPet();
  if (e.code === 'KeyH') R.callHorse();
  if (e.code === 'KeyR') lockOn();
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('blur', () => { for (const k in keys) keys[k] = false; held.guard = false; });
const canvas = renderer.domElement;
let drag = null;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  if (['talk', 'card', 'cine'].includes(G.mode)) advance = true;
  if (e.pointerType === 'mouse') {
    if (playing() && document.pointerLockElement !== canvas) { canvas.requestPointerLock?.()?.catch?.(() => {}); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    if (playing()) { if (e.button === 0) hero.attackInput('light'); if (e.button === 2) hero.attackInput('heavy'); if (e.button === 1) lockOn(); }
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
const look = (dx, dy, k) => { if (!playing() && G.mode !== 'darshan') return; k *= prefs.sens || 1; yaw -= dx * k; pitch = clamp(pitch + dy * k * .8, -.55, 1.2); G.lockBreak = 0; };
addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) return look(e.movementX, e.movementY, .0026);
  if (drag && drag.id === e.pointerId) { look(e.clientX - drag.x, e.clientY - drag.y, .0058); drag.x = e.clientX; drag.y = e.clientY; }
});
addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId) drag = null; });
addEventListener('pointercancel', () => (drag = null));
let joy = null;
const knob = $('knob');
const joyMove = (e) => {
  const r = $('joy').getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy), k = Math.min(1, d / 48) / (d || 1);
  stick.x = dx * k; stick.y = dy * k; knob.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
};
$('joy').addEventListener('pointerdown', (e) => { initAudio(); joy = e.pointerId; $('joy').setPointerCapture(e.pointerId); joyMove(e); e.stopPropagation(); });
$('joy').addEventListener('pointermove', (e) => { if (joy === e.pointerId) joyMove(e); });
for (const ev of ['pointerup', 'pointercancel']) $('joy').addEventListener(ev, () => { joy = null; stick.x = stick.y = 0; knob.style.transform = ''; });
for (const b of document.querySelectorAll('[data-a]')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); initAudio();
    const a = b.dataset.a;
    if (a === 'use') return action();
    if (a === 'guard') { held.guard = true; return; }
    if (a === 'crouch' || a === 'sprint') { held[a] = !held[a]; b.classList.toggle('on', held[a]); return; }
    if (a === 'horse') return R.callHorse();
    if (!playing()) return;
    if (a === 'light' || a === 'heavy') hero.attackInput(a);
    if (a === 'jump') hero.jumpInput();
    if (a === 'dodge') hero.dodgeInput();
    if (a === 'pet') orderPet();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (b.dataset.a === 'guard') held.guard = false; });
}
$('skip').onclick = () => (skipping = true);

function readInput() {
  const forward = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, -1, 1);
  const side = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, -1, 1);
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  return { forward, side, x: fx * forward + rx * side, z: fz * forward + rz * side, guard: !!(keys.KeyQ || keys.KeyL || held.guard), crouch: !!(keys.KeyC || keys.ControlLeft || held.crouch), walk: !!keys.AltLeft, sprint: shiftT > .2 || held.sprint };
}

// ---------- कॅमेरा ----------
function clearDist(x, y, z, dir, max) {
  for (let d = .5; d < max; d += .25) {
    const px = x + dir.x * d, py = y + dir.y * d, pz = z + dir.z * d;
    const hit = (c) => px > c.x1 - .2 && px < c.x2 + .2 && pz > c.z1 - .2 && pz < c.z2 + .2 && py > c.y1 && py < c.y2;
    if (camBlocks.some(hit) || colliders.some((c) => c.y2 - c.y1 > 1.4 && hit(c)) || py < groundHeight(px, pz) + .25) return Math.max(.6, d - .3);
  }
  return max;
}
let camD = 4.6;
function playCamera(dt) {
  const lock = G.lock;
  if (lock && (lock.state === 'dead' || Math.hypot(lock.pos.x - hero.pos.x, lock.pos.z - hero.pos.z) > 20)) G.lock = null;
  if (G.lock) { const want = Math.atan2(hero.pos.x - G.lock.pos.x, hero.pos.z - G.lock.pos.z); yaw += wrap(want - yaw) * Math.min(1, dt * 6); pitch += (.24 - pitch) * Math.min(1, dt * 3); }
  const riding = !!ride || !!R.mount, far = riding ? 7.2 : G.fighting || combat.alive().length ? 4.7 : 4.1;
  camDist += (far - camDist) * Math.min(1, dt * 2.5);
  const fy = focus.y; focus.lerp(hero.pos, Math.min(1, dt * 13)); focus.y = fy + (hero.pos.y - fy) * Math.min(1, dt * 8);
  if (focus.distanceTo(hero.pos) > 5) focus.copy(hero.pos);
  // खांद्यावरून पाहणारा कॅमेरा
  const shoulder = riding || balance || beat ? 0 : .5, rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const tx = focus.x + rx * shoulder, ty = focus.y + (hero.crouch ? 1.15 : riding ? 2.2 : 1.62), tz = focus.z + rz * shoulder;
  const dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const free = ride ? camDist : clearDist(tx, ty, tz, dir, camDist);
  camD += (free - camD) * Math.min(1, dt * (free < camD ? 20 : 4));
  camera.position.set(tx + dir.x * camD, ty + dir.y * camD, tz + dir.z * camD);
  camera.lookAt(tx, ty - .12, tz);
  hero.h.root.visible = camD > .85;
}

// ---------- menu, दर्शन, pause, वही ----------
let darshan = 'shiva';
function openMenu() {
  cleanup(); current = null; G.mode = 'menu'; G.dropPet();
  document.exitPointerLock?.();
  G.go('hub', { x: 26, z: 3, face: -Math.PI / 2, day: .4, storm: 0, hidden: true, chiku: false });
  G.dropPet();
  $('menu').classList.remove('hide'); $('hud').classList.add('hide'); $('pause').classList.add('hide'); $('darshan').classList.add('hide');
  menuText();
  showDeity(darshan);
}
function showDeity(id) {
  darshan = id;
  for (const k in deities) if (k !== id) deities[k].show(0, 1);
  G.deity(id, { x: -238, y: 30, z: -4, face: Math.PI / 2, size: { shiva: 265, vishnu: 250, hanuman: 232 }[id] }).show(1, 3);
  cosmos.show(.9, 3);
  if (G.mode === 'darshan') { $('dname').textContent = DEITIES[id].name[prefs.lang === 'mr' ? 0 : 1]; cue('light'); }
}
function menuCamera() {
  const portrait = camera.aspect < 1, sway = Math.sin(clock * .11);
  if (G.mode === 'darshan') {
    camera.position.set(74 + sway * 4, 6, 16 * Math.cos(clock * .07) + 8);
    camera.lookAt(-238, portrait ? 128 : 112, -4);
    camera.fov = portrait ? 80 : 60;
  } else {
    camera.position.set(72, 5.5, 26 + sway * 2);
    camera.lookAt(-238, portrait ? 92 : 108, portrait ? -4 : 96);
    camera.fov = portrait ? 84 : 62;
  }
  camera.updateProjectionMatrix();
}
function menuText() {
  document.documentElement.lang = prefs.lang;
  for (const el of document.querySelectorAll('[data-mr]')) el.textContent = prefs.lang === 'mr' ? el.dataset.mr : el.dataset.en;
  $('continue').classList.toggle('hide', G.save.m == null);
  $('lang').textContent = prefs.lang === 'mr' ? 'English' : 'मराठी';
  $('assist').checked = prefs.assist; $('quality').value = prefs.quality;
  $('calm').checked = !!prefs.calm; $('bigsub').checked = !!prefs.bigsub; $('sens').value = prefs.sens || 1; document.body.classList.toggle('bigsub', !!prefs.bigsub);
  const sel = $('chapter'); sel.innerHTML = `<option value="">${t('प्रसंग निवडा…', 'Choose a mission…')}</option>` + MISSIONS.map((m, i) => `<option value="${i}">${m.id} — ${m.title[prefs.lang === 'mr' ? 0 : 1]}</option>`).join('');
}
function start(m, s) {
  initAudio(); cleanup();
  $('menu').classList.add('hide'); $('darshan').classList.add('hide'); $('hud').classList.remove('hide'); resize();
  G.dropPet(); hero.root.visible = true;
  G.skill = G.save.skill || null; G.applyBonus(true); hero.arm(m >= 3 ? 'gada' : 'none');
  current = null;
  play(m, s);
}
$('new').onclick = () => { G.save = {}; persist(); start(0, 0); };
$('continue').onclick = () => start(Math.min(G.save.m || 0, MISSIONS.length - 1), G.save.s || 0);
$('chapter').onchange = (e) => {
  if (e.target.value === '') return;
  const m = +e.target.value; G.save = { journal: G.save.journal, ...STATE_AT[MISSIONS[m].id] }; persist(); start(m, 0);
};
$('roam').onclick = startRoam;
$('godview').onclick = () => { initAudio(); G.mode = 'darshan'; $('menu').classList.add('hide'); $('darshan').classList.remove('hide'); showDeity(darshan); };
for (const b of document.querySelectorAll('[data-god]')) b.onclick = () => showDeity(b.dataset.god);
$('dback').onclick = () => openMenu();
$('lang').onclick = () => { prefs.lang = prefs.lang === 'mr' ? 'en' : 'mr'; store.set('gr2_prefs', prefs); menuText(); };
$('assist').onchange = (e) => { prefs.assist = G.assist = e.target.checked; store.set('gr2_prefs', prefs); };
for (const id of ['calm', 'bigsub', 'sens']) $(id).onchange = (e) => { prefs[id] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; store.set('gr2_prefs', prefs); menuText(); };
$('quality').onchange = (e) => { prefs.quality = e.target.value; store.set('gr2_prefs', prefs); applyQuality(); };
let ratio = 1, maxRatio = 1, acc = 0, frames = 0;
function applyQuality() {
  const q = prefs.quality;
  maxRatio = Math.min(devicePixelRatio, q === 'high' ? 1.6 : q === 'low' ? .8 : 1.1); renderer.setPixelRatio(ratio = maxRatio);
  const size = q === 'high' ? 3072 : q === 'low' ? 512 : 1536;
  post.setQuality(q); grass.build(q);
  renderer.shadowMap.enabled = true;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.setScalar(size); }
}
let paused = null;
function togglePause() {
  if (paused) { G.mode = paused; paused = null; $('pause').classList.add('hide'); return; }
  if (!['play', 'talk', 'cine', 'card', 'finisher'].includes(G.mode)) return;
  paused = G.mode; G.mode = 'pause'; document.exitPointerLock?.(); $('pause').classList.remove('hide');
}
$('resume').onclick = togglePause;
$('pbtn').onclick = togglePause;
$('quit').onclick = () => { paused = null; openMenu(); };
function toggleJournal() {
  const d = $('journal');
  if (d.open) return d.close();
  if (!['play'].includes(G.mode)) return;
  $('jlist').innerHTML = '';
  for (const [name, note] of G.save.journal || []) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = name; li.append(b, document.createTextNode(' — ' + note)); $('jlist').append(li); }
  if (!G.save.journal?.length) $('jlist').innerHTML = `<li>${t('अजून काही नोंद नाही.', 'Nothing recorded yet.')}</li>`;
  document.exitPointerLock?.(); G.mode = 'journal'; d.showModal();
}
$('journal').onclose = () => { if (G.mode === 'journal') G.mode = 'play'; };
$('jbtn').onclick = toggleJournal;

// ---------- HUD ----------
function hud(dt) {
  $('hp').style.width = `${hero.hp / hero.maxHp * 100}%`; $('st').style.width = `${hero.stamina / hero.maxStamina * 100}%`;
  if (G.bossFoe) { $('bhp').style.width = `${G.bossFoe.hp / G.bossFoe.maxHp * 100}%`; $('bpoise').style.width = `${G.bossFoe.poise / G.bossFoe.maxPoise * 100}%`; }
  let prompt = '';
  if (playing() && !beat) { const f = !R.mount && openFoe(), s = !R.mount && nearSpot(), near = !f && !s && G.region === regions.hub && R.near(); prompt = f ? t('E — अंतिम वार', 'E — Finisher') : s ? `E — ${s.label}` : near ? `E — ${near.label}` : ''; }
  $('prompt').textContent = prompt; $('prompt').classList.toggle('on', !!prompt);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if (hintT > 0 && (hintT -= dt) <= 0) $('hint').classList.remove('on');
  for (const s of G.spots) s.mark.rotation.y += dt * 2;
  const playing_ = G.mode === 'play' || G.mode === 'finisher';
  if (playing_) {
    if (waypoint && Math.hypot(hero.pos.x - waypoint.x, hero.pos.z - waypoint.z) < 6) waypoint = null;
    maps.draw(mapState());
    const to = goal(); $('dist').textContent = to ? `◆ ${Math.round(Math.hypot(to.x - hero.pos.x, to.z - hero.pos.z))} ${t('मी', 'm')}` : '';
  }
  wayBeam.visible = !!waypoint && G.region === regions.hub && !beacon.visible;
  if (wayBeam.visible) wayBeam.position.set(waypoint.x, groundHeight(waypoint.x, waypoint.z) + 30, waypoint.z);
  drawFx();
}

// ---------- loop ----------
let clock = 0;
let rays = 0, slow = 0;
const zoneAt = V();
const draw = () => post.render(scene, camera, sky.uniforms.sunDir.value, rays, clock);
function update(dt) {
  if (G.mode === 'pause' || G.mode === 'journal' || G.mode === 'choose' || G.mode === 'map') return;
  if (G.stop > 0) { G.stop -= dt; return; }
  const real = dt; dt *= G.slow;
  clock += dt;
  shiftT = keys.ShiftLeft || keys.ShiftRight ? shiftT + real : 0;
  const input = readInput(), live = G.mode === 'play';
  if (hero.hurt > .9) hurtAt = clock;
  if (live && G.region === regions.hub) R.update(dt, input, clock);
  if (live && clock - hurtAt > 6 && !combat.alive().length && hero.hp > 0) hero.hp = Math.min(hero.maxHp, hero.hp + 3 * dt);
  G.stormNow += clamp(G.stormGoal - G.stormNow, -G.stormRate * dt, G.stormRate * dt);
  if (ride && live) updateRide(dt, input);
  else if (balance && live) updateBalance(dt, input);
  else if (beat && live) updateRhythm(dt);
  if (G.mode !== 'menu' && G.mode !== 'darshan' && G.mode !== 'dead' && G.mode !== 'finisher') {
    hero.update(dt, live ? input : { x: 0, z: 0, forward: 0, side: 0 });
    if (ride) seatPose();
    else if (R.mount) seatRider(hero, R.horse, R.mount.face, 1.7, true, clock);
    else {
      hero.pose(dt, clock);
      if (beat) { const s = Math.sin(beat.p * Math.PI * 2); for (const [side, k] of [['L', 1], ['R', -1]]) hero.h.rigger.arm(side, V(k * .3, k * s, .7).normalize(), V(-k * .2, .9, .2).normalize(), null, 1); }
    }
    if (live) { checkFall(); updatePet(dt); }
  } else if (G.mode === 'finisher') hero.pose(dt, clock);
  else if (G.mode === 'dead') rag?.update(dt);
  for (const f of G.actors) f(dt);
  if (['play', 'finisher', 'dead'].includes(G.mode)) combat.update(dt);
  else for (const f of combat.foes) if (f.state === 'dead') f.update(dt); else animate(f.h.rigger, { dt, t: clock, speed: 0, claw: f.kind !== 'ustaad' });
  pump(real);
  updateSparks(dt);
  const r = G.region;
  r.update(clock, dt);
  if (r === regions.hub) {
    r.world.update(clock, dt);
    phys.updatePots(dt, G.mode === 'play' ? [{ pos: hero.pos, r: .36, vx: hero.vx, vz: hero.vz }] : [], []); phys.update(dt);
  }
  // प्रकाश
  const inPlay = G.mode !== 'menu' && G.mode !== 'darshan';
  zones.sense(r, inPlay ? hero.pos : V(26, 0, 3), real, !inPlay || hero.pos.distanceToSquared(zoneAt) > 900); zoneAt.copy(hero.pos);
  const storm = Math.max(G.stormNow, zones.z.wada * .9);
  sky.uniforms.storm.value = storm;
  sky.update(THREE.MathUtils.lerp(G.day, .6, zones.z.wada), sun, hemi, scene);
  for (const key in hubLight.uniforms) { const u = hubLight.uniforms[key].value, v = sky.uniforms[key].value; if (u?.copy) u.copy(v); else hubLight.uniforms[key].value = v; }
  const dim = 1 - .45 * storm;
  sun.intensity *= (r.indoor ? .12 : 1) * dim; hemi.intensity = (r.indoor ? .35 : 1.2 - .35 * sky.uniforms.night.value) * (1 - .2 * storm);
  scene.fog.density = r.fog * (1 - .5 * cosmos.value);
  sun.intensity *= r.sunBoost || 1; hemi.intensity *= r.ambient || 1;
  rays = zones.apply({ sun, hemi, rim, fill, scene, renderer, look: post.look, indoor: r.indoor, stormNow: storm, flash: r === regions.hub ? world.wadaFx.flash : 0 });
  sun.position.copy(hero.pos).addScaledVector(sky.uniforms.sunDir.value, 60); sun.target.position.copy(hero.pos);
  fill.position.set(THREE.MathUtils.lerp(hero.pos.x, camera.position.x, .45) + .7, hero.pos.y + 2.3, THREE.MathUtils.lerp(hero.pos.z, camera.position.z, .45));
  rim.position.set(2 * hero.pos.x - camera.position.x, hero.pos.y + 3.5, 2 * hero.pos.z - camera.position.z); rim.target.position.copy(hero.pos);
  if (r === regions.hub) world.wadaFx.update(clock, dt, Math.hypot(hero.pos.x - 40, hero.pos.z + 300));
  motes(clock, hero.pos, zones.z.jungle);
  grass.update(clock, camera, hero.root.visible ? hero.pos : V(0, -99, 0), r === regions.hub);
  updateLOD(camera, post.quality === 'high' ? 80 : post.quality === 'medium' ? 55 : 38, post.quality !== 'low');
  cosmos.update(real);
  if (G.mode === 'menu' || G.mode === 'darshan') menuCamera();
  else if (G.mode === 'play' || G.mode === 'choose') playCamera(real);
  else if (G.mode === 'talk') {
    if (shotCam) { camera.position.lerp(shotCam.cam, Math.min(1, real * 4)); camera.lookAt(shotCam.look); } else playCamera(real);
  } else if (G.mode === 'dead') { camera.position.lerp(V(hero.pos.x + 3, hero.pos.y + 3, hero.pos.z + 3), real); camera.lookAt(hero.pos); }
  for (const id in deities) deities[id].update(real, camera);
  if (G.shakeAmt > 0) { camera.position.x += (Math.random() - .5) * G.shakeAmt * .5; camera.position.y += (Math.random() - .5) * G.shakeAmt * .5; G.shakeAmt = Math.max(0, G.shakeAmt - real * 1.6); }
  hud(real);
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt);
  draw();
  if (G.mode === 'play' && dt > 0) {
    acc += dt; frames++;
    if (acc > 2) {   // आधी परिणाम कमी करायचे; चित्र धूसर होऊ द्यायचं नाही
      const fps = frames / acc, next = clamp(ratio + (fps < 26 ? -.1 : fps > 52 ? .05 : 0), Math.min(.8, maxRatio), maxRatio);
      if (Math.abs(next - ratio) > .01) renderer.setPixelRatio(ratio = next);
      slow = fps < 24 ? slow + 1 : 0;
      if (slow >= 3 && post.quality === 'high') { post.setQuality('medium'); grass.build('medium'); slow = 0; }
      acc = frames = 0;
    }
  }
  requestAnimationFrame(loop);
}

applyQuality();
openMenu();
whenReady(() => { $('loading').classList.add('hide'); });
requestAnimationFrame(loop);
if (__INSPECT__) window.__gr = {
  G, hero, combat, regions, camera, renderer, play: (m, s) => start(m, s), action, keys,
  R, world, roam: () => startRoam(), map: () => toggleMap(), travel, way: (p) => (waypoint = p),
  step: (sec, h = 1 / 30) => { for (let i = 0; i < sec / h; i++) update(h); }, render: () => draw(),
  skip: () => (skipping = true), tap: () => (advance = true), look: (y, p) => { yaw = y; pitch = p; },
  get mode() { return G.mode; }, get current() { return current; }, get ride() { return ride; }, get balance() { return balance; }, get beat() { return beat; },
};
