import * as THREE from 'three';
import { opening } from './opening.js';
import { makeTemple } from '../tour/structure.js';
import { buildVillage } from './village.js';
import { passage } from './passage.js';
import { waterDepth, animateSwim } from './swim.js';
import { architecture, atShrine, groundHeight, colliders, camBlocks, SHRINES, STAIRS } from './world.js';
import { HEROES, ENEMY, makeHero, animateHero, makeEnemy, makeAaji, animateAaji, makeChiku, mesh } from './chars.js';
import { animate, tuck, Ragdoll, Knockdown } from './anim.js';
import { Physics, move, standY, floorY, ledge, footSampler, STEP } from './physics.js';
import { setDetail } from './detail.js';
import { nightPanorama, shafts } from './graphics.js';
import { weapons } from './weapons.js';
import { makeMap } from './map.js';
import { whenReady, pickup, dressWorld, dressKalash } from './props.js';
import { initAudio, sfx, setIntensity, toggleMute, stopVoice, footfall } from './audio.js';
import { blob } from './life.js';
import { soilAt } from './nature.js';
import { Story } from './story.js';
import { sanctum } from './sanctum.js';

const $ = (id) => document.getElementById(id);
const store = {   // storage बंद असलेल्या browser मध्येही खेळ चालावा
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const drawMap = makeMap($('minimap'));
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

const quality = $('quality');
quality.value = store.get('gr_quality') || (touch ? 'balanced' : 'high');
const night = $('night');
night.checked = store.get('gr_night') === 'true';
const renderer = new THREE.WebGLRenderer({ antialias: !touch, powerPreference: 'high-performance' });

renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#b9cde4', 0.0053);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 76 : 62; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

const hemi = new THREE.HemisphereLight('#cfe2ff', '#886b56', 1.24); scene.add(hemi);
{ // आकाशाचे प्रतिबिंब (धातू व पॉलिश दगडासाठी)
  const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){float y=v.y/10.;gl_FragColor=vec4(y>0.?mix(vec3(.75,.8,.85),vec3(.2,.4,.8),y):mix(vec3(.45,.4,.3),vec3(.12,.1,.07),-y),1.);}' })));
  scene.environment = pm.fromScene(env).texture; scene.environmentIntensity = 0.45; pm.dispose();
}
const sun = new THREE.DirectionalLight('#ffe6bd', 3.4); sun.position.set(35, 48, 28); sun.castShadow = true;
sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 150 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun.target);
scene.add(sun);
const world = makeTemple(scene,true);
const village = buildVillage(scene,architecture.collide);
const dayEnv = scene.environment, nightEnv = nightPanorama();
const beams = shafts(sun, world.light);
scene.add(beams);
let maxRatio, ratio, accumulated = 0, frames = 0;
function applyGraphics() {
  const high = quality.value === 'high', low = quality.value === 'low';
  maxRatio = Math.min(devicePixelRatio, high ? 2 : low ? .8 : 1.25);
  frames = accumulated = 0;
  renderer.setPixelRatio(ratio = maxRatio);
  const size = high ? 2048 : low ? 512 : 1024;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.setScalar(size);
  }
  beams.visible = high;
  setDetail(hero,high);
  setDetail(aaji,high);
}
function adaptResolution(dt) {
  if (dt <= 0 || dt > .4 || state !== 'play') return;
  accumulated += dt; frames++;
  if (accumulated < 2) return;
  const fps = frames/accumulated;
  const next = THREE.MathUtils.clamp(ratio + (fps < 32 ? -.15 : fps > 55 ? .05 : 0), Math.min(.65,maxRatio), maxRatio);
  if (Math.abs(next-ratio) > .01) renderer.setPixelRatio(ratio = next);
  accumulated = frames = 0;
}
quality.onchange = () => { store.set('gr_quality',quality.value); applyGraphics(); };
night.onchange = () => store.set('gr_night',String(night.checked));
dressWorld(world, scene); dressKalash(world.kalash);
const phys = new Physics(scene); phys.resetPots();
let corpses = [];

// ---------- कथा ----------
const PIECES = ['कलशाचा पाया', 'कलशाचा कुंभ', 'कलशाची मान', 'कलशाचे टोक'];
const STAGES = [
  { shrine: 'ganesh', waves: [['shadow', 'shadow', 'shadow'], ['shadow', 'shadow', 'shadow', 'shadow'], ['shadow', 'shadow', 'shadow', 'shadow', 'flyer']] },
  { shrine: 'vishnu', waves: [['shadow', 'shadow', 'shadow', 'flyer'], ['shadow', 'shadow', 'flyer', 'flyer', 'shadow'], ['flyer', 'flyer', 'flyer', 'shadow', 'shadow', 'shadow']] },
  { shrine: 'surya', waves: [['brute', 'shadow', 'shadow'], ['brute', 'flyer', 'flyer', 'shadow', 'shadow'], ['brute', 'brute', 'shadow', 'shadow', 'flyer']] },
  { shrine: 'parvati', waves: [['brute', 'shadow', 'shadow', 'flyer', 'shadow'], ['brute', 'brute', 'flyer', 'shadow', 'shadow'], ['brute', 'brute', 'flyer', 'flyer', 'shadow', 'shadow']] },
  { boss: true },
];

// ---------- state ----------
let heroDef = HEROES[0], hero, state = 'menu', stage = 0, wave = 0, objective = null, score = 0, shake = 0, hitStop = 0;
let enemies = [], shots = [], drops = [], fx = [], rag = null, deadT = 0;
const P = { pos: new THREE.Vector3(30, 0, 0), vy: 0, face: -Math.PI / 2, hp: 100, energy: 30, attack: 0, combo: 0, comboT: 0, cool: 0, roll: 0, rollCool: 0, inv: 0, hurtT: 0, air: false, vx: 0, vz: 0, speed: 0, land: 0, accel: 0, hitDone: true, rx: 0, rz: -1,
  coyote: 0, buffer: 0, airT: 0, peak: 0, jumping: false, skid: 0, stopped: true, bank: 0, moveAng: 0, stagger: 0, rollV: 9.5, kd: null, flinch: { x: 0, z: 0, a: 0 } };
let yaw = Math.PI / 2, pitch = 0.19, camDist = 5.45;
const contact = blob(.65); contact.material = contact.material.clone(); scene.add(contact);
const aaji = makeAaji(); aaji.root.position.set(18, groundHeight(18, 5), 5); aaji.root.rotation.y = 1.9; scene.add(aaji.root);
const chiku = makeChiku(); chiku.position.set(28, 0, 3); scene.add(chiku); let chikuCool = 3;

// objective marker: प्रकाश स्तंभ
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb320', transparent: true, opacity: 0.1, toneMapped: false, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
beacon.visible = false; scene.add(beacon);
function relocate(x,z,angle) {
  P.pos.set(x,groundHeight(x,z),z);
  Object.assign(P,{face:angle+Math.PI,vx:0,vz:0,vy:0,air:false,attack:0,buffer:0,speed:0,roll:0,inv:1.6});
  yaw=angle;pitch=.12;camFocus.copy(P.pos);
  chiku.position.set(x,P.pos.y,z+1);
}
const secret=passage(scene,P,toast,n=>score+=n,relocate);
const showOpening=opening(camera,initAudio);
const atlas=$('atlas');
function openMap(){
  if(state!=='play')return;
  document.exitPointerLock?.();
  state='atlas';
  drawMap(P,enemies,story,beacon,clock.elapsedTime,true,secret);
  atlas.showModal();
}
$('minimap').onclick=openMap;
atlas.onclose=()=>{state='play'};
const story = new Story({ scene, camera, renderer, world, sun, hemi, aaji, chiku, beacon, P, resize, burst, dialog, toast,
  hero: () => hero, heroDef: () => heroDef, state: () => state, setState: (s) => (state = s) });

function setHero(def) {
  heroDef = def; if (hero) scene.remove(hero.root);
  hero = makeHero(def); setDetail(hero,quality.value === 'high'); $('weapon').textContent = hero.weapon.name; scene.add(hero.root); hero.root.position.copy(P.pos); hero.root.rotation.y = P.face; rag = null; P.kd = null;
}

// ---------- UI ----------
let toastT = 0, mood = '';
function toast(html, sec = 3.5) { $('toast').innerHTML = html; $('toast').classList.add('on'); toastT = sec; }
function portrait(m) {
  if (m === mood) return; mood = m;
  const p = heroDef.portraits, custom = store.get('gr_face');
  const src = custom && heroDef.custom ? custom : p?.[m] || story.face('h');
  $('pimg').style.display = src ? '' : 'none'; if (src) $('pimg').src = src;
  $('pletter').textContent = src ? '' : heroDef.name[0];
}
function dialog(who, text, img, btn, then) {
  state = 'dialog'; document.exitPointerLock?.();
  $('dwho').textContent = who; $('dtext').innerHTML = text; $('dbtn').textContent = btn || 'पुढे ▶';
  $('dimg').style.display = img ? '' : 'none'; if (img) $('dimg').src = img;
  $('dialog').classList.remove('hide');
  $('dbtn').onclick = () => { $('dialog').classList.add('hide'); state = 'play'; initAudio(); then?.(); };
}
function hud() {
  $('hp').style.width = Math.max(0, (P.hp / heroDef.hp) * 100) + '%'; $('en').style.width = P.energy + '%';
  $('score').textContent = score; $('pname').textContent = heroDef.name;
  const have = state === 'win' ? 4 : Math.min(stage, 4);
  $('pieces').textContent = '🏺 कलश ' + '●'.repeat(have) + '○'.repeat(4 - have);
  const boss = enemies.find((e) => e.type === 'boss');
  $('boss').classList.toggle('hide', !boss); if (boss) $('bosshp').style.width = Math.max(0, (boss.hp / boss.max) * 100) + '%';
  portrait(P.hurtT > 0 ? 'hurt' : P.hp < heroDef.hp * 0.3 ? 'low' : 'ready');
  $('special').classList.toggle('ready', P.energy >= 100);
}

// ---------- stage flow ----------
function startStage() {
  const s = STAGES[stage]; wave = 0; objective = s; s.pending = 0;
  const sh = SHRINES.find((x) => x.id === s.shrine);
  beacon.visible = true; beacon.position.set(sh ? sh.x * 0.82 : 22.5, 15, sh ? sh.z * 0.82 : 0);
  $('goal').textContent = s.boss ? '⚔️ तमासुराचा सामना करा — पूर्वेकडे' : `➤ ${sh.name.replace('मंदिर', 'मंदिराकडे')} जा`;
  s.active = false; setIntensity(0); story.startStage(stage);
}
function spawn(type, x, z) {
  const h = makeEnemy(type), d = ENEMY[type];
  const pos = new THREE.Vector3(x, groundHeight(x, z) + (type === 'flyer' ? 2.6 : 0), z);
  h.root.position.copy(pos); h.root.position.y -= type === 'flyer' ? 0 : 3; scene.add(h.root);
  enemies.push({ h, root: h.root, pos, base: h.root.scale.clone(), type, ...d, hp: d.hp, max: d.hp, cool: 1 + Math.random(), wind: 0, strike: 0, stun: 0.7, kd: null, flinch: { x: 0, z: 0, a: 0 }, moveAng: 0, born: 0, t: Math.random() * 9, vel: new THREE.Vector3(), vy: 0, moved: 0, hurtT: 0 });
  burst(pos, '#9b3df0', 14); phys.puff(pos.x, groundHeight(x, z), pos.z, 6, 1.6);
}
function spawnWave() {
  const s = objective; sfx.conch(); setIntensity(s.boss ? 2 : 1); beacon.visible = false;
  if (s.boss) {
    relocate(32.4,0,Math.PI/2);
    P.energy=100;
    spawn('boss',27,0);
    $('goal').textContent='तमासुराला हरवा · लाल वर्तुळातून बाहेर पडा';
    return;
  }
  const sh = SHRINES.find((x) => x.id === s.shrine);
  const spots = [[9.4,8.1],[11.5,5.4],[7.1,12.1],[16.1,6.8],[8.5,5.8],[9.1,13.4]];
  s.waves[wave].forEach((t,i)=>{
    const [x,z]=spots[i];
    spawn(t,x*Math.sign(sh.x),z*Math.sign(sh.z));
  });
  $('goal').textContent = `⚔️ ${sh.name}: लाट ${wave + 1}/${s.waves.length}`;
}
function waveCleared() {
  const s = objective; setIntensity(0);
  if (s.boss) return victory();
  if (++wave < s.waves.length) { toast('अजून सावल्या येत आहेत!', 2); s.pending = 1.8; return; }
  const sh = SHRINES.find((x) => x.id === s.shrine);
  drop('kalash',sh.x,sh.z);
  beacon.position.set(sh.x,15,sh.z);
  $('goal').textContent = `${sh.name} · आत जाऊन ${PIECES[stage]} घ्या`; beacon.visible = true; sfx.bell();
}
function collectPiece() {
  const got = PIECES[stage]; stage++; sfx.bell();
  P.hp = heroDef.hp; beacon.visible = false;
  toast(`✨ <b>${got}</b> मिळाला! (${stage}/4)`, 2.5);
  story.talk('p' + stage, startStage);
}
function victory() {
  beacon.visible = false; $('boss').classList.add('hide'); sfx.bell();
  $('goal').textContent = 'कलश पुन्हा शिखरावर!';
  [...corpses, ...shots, ...drops].forEach((e) => scene.remove(e.root)); corpses = []; shots = []; drops = [];
  story.ending(() => {
    state = 'win'; const best = Math.max(score, +store.get('gr_best') || 0); store.set('gr_best', best);
    endScreen('🏆 विजय!', `कलश पुन्हा गोंदेश्वराच्या शिखरावर विराजमान झाला.<br>गुण: <b>${score}</b> · सर्वोत्तम: ${best}<br><br>हर हर महादेव 🙏<br><small>(काल्पनिक कथा)</small>`, null);
  });
}
function endScreen(title, text, img) {
  document.exitPointerLock?.(); setIntensity(0);
  $('etitle').textContent = title; $('etext').innerHTML = text;
  $('eimg').style.display = img ? '' : 'none'; if (img) $('eimg').src = img;
  $('retry').textContent = state === 'win' ? 'पुन्हा खेळा' : 'या टप्प्यापासून पुन्हा';
  $('end').classList.remove('hide');
}
function clearActors() {
  [...enemies, ...shots, ...drops, ...corpses].forEach((e) => scene.remove(e.root)); enemies = []; shots = []; drops = []; corpses = []; rag = null;
}
function resetPlayer() {
  Object.assign(P, { hp: heroDef.hp, energy: 30, vy: 0, attack: 0, roll: 0, inv: 1.5, hurtT: 0, air: false, kd: null, reach: 0, skid: 0, stagger: 0, buffer: 0, bank: 0 }); P.flinch.a = 0;
  P.pos.set(27, 0, 0); P.vx = P.vz = P.speed = P.land = 0; rag = null; hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0); P.face = -Math.PI / 2; yaw = Math.PI / 2; pitch = 0.19;
}
function newGame() {
  clearActors(); secret.reset(); story.reset(); sanctum.reset(); stage = 0; score = 0; world.kalash.visible = false; resetPlayer(); phys.resetPots();
  $('menu').classList.add('hide'); $('hud').classList.remove('hide'); initAudio(); mood = null; $('goal').textContent = 'गोदा आजीचे ऐका'; hud();
  story.intro(() => {
    state = 'play'; resetPlayer(); chiku.position.set(28, 0, 3); startStage(); if (!touch) renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
  });
}

// ---------- effects ----------
const fxGeo = new THREE.TetrahedronGeometry(0.13);
function burst(pos, color, n = 10, up = 1) {
  const m = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < n; i++) {
    const o = new THREE.Mesh(fxGeo, m); o.position.copy(pos); o.position.y += up; scene.add(o);
    fx.push({ o, v: new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8), life: 0.55, g: 14 });
  }
}
function ring(pos, color, size, life = 0.45) {
  const o = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  o.rotation.x = -Math.PI / 2; o.position.copy(pos); o.position.y += 0.25; scene.add(o);
  fx.push({ o, ring: size, life, max: life });
}
function drop(kind, x, z) {
  const g = pickup(kind, stage), y = groundHeight(x, z);
  g.position.set(x, y + 0.8, z); scene.add(g); drops.push({ root: g, kind, t: 0 });
}

// ---------- combat ----------
// आघाताची दिशा पात्राच्या निर्देशांकात (धड त्या दिशेने झुकते)
function flinch(f, kx, kz, face, a) { const c = Math.cos(face), n = Math.sin(face); f.x = kx * c - kz * n; f.z = kx * n + kz * c; f.a = a; }
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function hurtPlayer(dmg, from) {
  if (P.inv > 0 || P.roll > 0 || state !== 'play' || sanctum.sacred(P.pos)) return;
  if(secret.armour)dmg=Math.round(dmg*2/3);
  P.hp -= dmg; P.inv = 0.7; P.hurtT = 1.2; shake = 0.35; sfx.hurt(); burst(P.pos, '#ff3b30', 8);
  let kx = -Math.sin(P.face), kz = -Math.cos(P.face);
  if (from) { const dx = P.pos.x - from.x, dz = P.pos.z - from.z, l = Math.hypot(dx, dz) || 1; kx = dx / l; kz = dz / l; const k = 3 + dmg * 0.25; P.vx += kx * k; P.vz += kz * k; }
  flinch(P.flinch, kx, kz, P.face, Math.min(1, 0.55 + dmg / 40));
  $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 120);
  const stand = () => { if (!P.kd?.down) { hero.root.position.copy(P.pos); hero.root.rotation.set(0, P.face, 0); } };
  if (P.hp <= 0) {   // वजनाने कोसळणे, मग पडदा
    stopVoice(); state = 'dead'; deadT = 2.2; hud(); hero.root.visible = true;
    for (const m of hero.mats) m.emissive?.set('#000000');
    if (P.kd?.down) { rag = P.kd.rag; rag.kick(v3(kx * 3, 2, kz * 3)); }
    else { stand(); rag = new Ragdoll(hero.rigger, v3(kx * 4, 2.5, kz * 4)); }
    P.kd = null;
  } else if (dmg >= 22 && !P.kd) {   // फार जोरदार फटका: खाली पडणे
    stand(); P.kd = new Knockdown(hero.rigger, v3(kx * 3.8, 2.8, kz * 3.8), 0.4);
    Object.assign(P, { inv: 2.8, attack: 0, roll: 0, skid: 0, air: false, vy: 0, land: 0, buffer: 0 }); P.flinch.a = 0;
  } else if (dmg >= 16) { P.stagger = 0.32; P.attack = 0; }
}
function damageEnemy(e, dmg, kx, kz, heavy) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = 0.12; e.hurtT = 0.35; e.stun = e.type === 'boss' ? 0 : e.type === 'brute' ? 0.2 : 0.45; if (e.type !== 'boss') e.wind = 0;
  const k = 1 / Math.sqrt(e.mass) * (heavy ? 1.5 : 1), down = e.kd?.down;
  if (down) e.kd.rag.kick(v3(kx * 3 * k, 2 * k, kz * 3 * k));
  else if (e.type !== 'boss') { e.vel.set(kx * 8 * k, 0, kz * 8 * k); flinch(e.flinch, kx, kz, e.root.rotation.y, heavy || e.type !== 'brute' ? 1 : 0.6); }
  burst(e.pos, '#ffd257', 5, e.type === 'flyer' ? 0 : 1.2);
  if (e.hp <= 0) {
    e.dead = true; score += e.score; sfx.kill(); burst(e.pos, '#a24bff', e.type === 'boss' ? 60 : 12, 1.2);
    if (e.type === 'flyer') { scene.remove(e.root); phys.rubble(e.pos.x, e.pos.y, e.pos.z, 9, 3); }
    else {
      if (!down) e.h.root.position.copy(e.pos);
      const imp = v3(kx * 6 * k, heavy ? 4.5 : 2.2, kz * 6 * k);
      corpses.push({ root: e.root, rag: down ? e.kd.rag : new Ragdoll(e.h.rigger, imp), h: e.h, t: 0 });
      for (const m of e.h.mats) m.emissive?.set('#000000');
    }
    const p = e.pos, r = Math.random();
    if (r < 0.22) drop('modak', p.x, p.z); else if (r < 0.4) drop('diya', p.x, p.z);
  } else if (heavy && !e.kd && e.type !== 'flyer' && e.type !== 'boss' && (e.mass <= 1 || dmg >= 90)) {   // तिसरा वार / त्रिशूळ तेज: आडवे पडणे
    e.h.root.position.copy(e.pos); e.flinch.a = 0; e.vel.set(0, 0, 0); e.vy = 0;
    e.kd = new Knockdown(e.h.rigger, v3(kx * 3.4 * k, 2.6, kz * 3.4 * k), e.type === 'brute' ? 0.8 : 0.55);
  }
}
function potLoot(list) { for (const p of list) { sfx.hit(); const r = Math.random(); if (r < 0.35) drop(r < 0.18 ? 'modak' : 'diya', p.x, p.z); } }
const noWeapons = () => secret.active || waterDepth(P.pos)>.7 || sanctum.sacred(P.pos) && (toast('🙏 गाभाऱ्यात शस्त्र उगारू नये', 1.6), true);
function switchWeapon(index = (weapons.indexOf(hero.weapon) + 1) % weapons.length) {
  if (state !== 'play' || P.attack > 0 || P.kd || P.roll > 0 || noWeapons()) return;
  hero.equip(weapons[index].id);
  P.comboT = 0;
  $('weapon').textContent = hero.weapon.name;
  sfx.swing();
}
$('weapon').onclick = () => switchWeapon();
$('gather').onclick = () => story.gather();
function interact(){
  if(state!=='play'||P.kd)return;
  if(story.task?.type==='leaf' && story.canGather(story.nearest())) story.gather();
  else if(secret.available)secret.use();
}
$('secret').onclick=interact;
function attack() {
  if (state !== 'play' || P.cool > 0 || P.roll > 0 || P.kd || noWeapons()) return;
  P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0; P.comboT = 1.1; P.attack = 1; P.hitDone = false; P.cool = (P.combo === 2 ? 0.62 : 0.4) / hero.weapon.speed; sfx.swing();
  // जवळच्या शत्रूकडे आपोआप वळा
  let best = null, bd = 6;
  for (const e of enemies) { const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - e.radius; if (d < bd) { bd = d; best = e; } }
  if (best) P.face = Math.atan2(best.pos.x - P.pos.x, best.pos.z - P.pos.z);
  P.vx += Math.sin(P.face) * 2.2; P.vz += Math.cos(P.face) * 2.2;   // पुढे झेप
}
function doHit() {
  const fxv = Math.sin(P.face), fz = Math.cos(P.face), spin = P.combo === 2; let n = 0;
  for (const e of enemies) {
    const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 0.01;
    const dy = e.pos.y - P.pos.y; if (dy > 3.4 || dy < -2.5) continue;
    if (d > hero.weapon.reach + (spin ? .4 : 0) + e.radius) continue;
    if (!spin && d > 1.2 + e.radius && (dx * fxv + dz * fz) / d < hero.weapon.arc) continue;
    damageEnemy(e, heroDef.power * hero.weapon.damage * (spin ? 1.6 : 1) * (0.9 + Math.random() * 0.25), dx / d, dz / d, spin); n++;
  }
  potLoot(phys.smash(P.pos.x + (spin ? 0 : fxv * 1.2), P.pos.y, P.pos.z + (spin ? 0 : fz * 1.2), spin ? 2.6 : 1.5, fxv, fz));
  if (phys.strike(P.pos.x + (spin ? 0 : fxv), P.pos.y, P.pos.z + (spin ? 0 : fz), spin ? 2 : 1.1, fxv, fz)) sfx.bell();
  if (P.combo === 0 && hero.weapon.id === 'gada') phys.puff(P.pos.x + fxv * 1.6, P.pos.y, P.pos.z + fz * 1.6, 4, 0.9);
  if (spin) ring(P.pos, '#ffd257', 3.4, 0.3);
  if (n) { sfx.hit(); hitStop = 0.065 * hero.weapon.weight; shake = 0.14 * hero.weapon.weight; P.energy = Math.min(100, P.energy + 6 * n); }
}
function special() {
  if (state !== 'play' || P.energy < 100 || P.kd || noWeapons()) return;
  P.energy = 0; P.inv = 1.2; shake = 0.6; sfx.blast(); sfx.bell();
  ring(P.pos, '#ffd257', 12, 0.7); ring(P.pos, '#ff7a14', 8, 0.55); burst(P.pos, '#ffe08a', 45);
  for (const e of enemies) { const dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 12) damageEnemy(e, 100, dx / d, dz / d, true); }
  potLoot(phys.smash(P.pos.x, P.pos.y, P.pos.z, 9)); phys.strike(P.pos.x, P.pos.y, P.pos.z, 9, 0, 0); phys.rubble(P.pos.x, P.pos.y, P.pos.z, 16, 7);
  shots.forEach((s) => (s.life = 0));
  toast('🔱 <b>त्रिशूळ तेज!</b>', 1.4);
}
function jump() { if (state === 'play' && !secret.active && waterDepth(P.pos)<.7 && !P.kd && !atShrine(P.pos,true) && !sanctum.inTemple(P.pos)) P.buffer = 0.18; }   // जमिनीला टेकण्याआधी दाबले तरी उडी मिळते
function dodge() { if (state === 'play' && !secret.active && waterDepth(P.pos)<.7 && P.rollCool <= 0 && !P.kd && !sanctum.sacred(P.pos)) { P.roll = 1; P.rollV = 9.5; P.rollCool = 0.9; P.skid = 0; sfx.dodge(); } }
function shoot(from, to, speed, dmg, friendly, color, size = 0.28) {
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color })); o.position.copy(from); scene.add(o);
  shots.push({ root: o, v: to.clone().sub(from).normalize().multiplyScalar(speed), dmg, friendly, life: 3.5 });
}

// ---------- input ----------
const keys = {}, stick = { x: 0, y: 0 };
addEventListener('keydown', (e) => {
  if (e.target.matches('input,select') || $('controls').open) return;
  if(e.code==='Tab' && (state==='play'||atlas.open)){
    e.preventDefault();
    if(!e.repeat)atlas.open ? atlas.close() : openMap();
    return;
  }
  if(atlas.open)return;
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (state === 'dialog') { if (!e.repeat) $('dbtn').click(); } else jump(); }
  if (e.code === 'Enter' && state === 'dialog') { e.preventDefault(); $('dbtn').click(); }
  if ((state === 'story' || state === 'cine') && !e.repeat) { if (e.code === 'Escape') story.skip(); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); story.advance(); } }
  if (!e.repeat && e.code === 'KeyE') switchWeapon();
  if (!e.repeat && /^Digit[123]$/.test(e.code)) switchWeapon(Number(e.code.slice(-1)) - 1);
  if (!e.repeat && e.code === 'KeyF') interact();
  if (e.code === 'KeyJ') attack(); if (e.code === 'ShiftLeft' || e.code === 'KeyK') dodge(); if (e.code === 'KeyL' || e.code === 'KeyQ') special();
  if (e.code === 'KeyM' && !e.repeat) $('mute').click();
  if (e.code === 'KeyP' && (state === 'play' || state === 'pause')) { stopVoice(); state = state === 'play' ? 'pause' : 'play'; $('pause').classList.toggle('hide', state !== 'pause'); }
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let drag = null;
const cv = renderer.domElement;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') {
    if (e.button === 2) special(); else if (state === 'play') { attack(); cv.requestPointerLock?.()?.catch?.(() => {}); }
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', (e) => {
  let dx = 0, dy = 0;
  if (document.pointerLockElement === cv) { dx = e.movementX; dy = e.movementY; }
  else if (drag && e.pointerId === drag.id) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; }
  yaw -= dx * 0.0055; pitch = Math.min(1.4, Math.max(-1.47, pitch + dy * 0.004));
});
addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId) drag = null; });
addEventListener('pointercancel', () => (drag = null));
addEventListener('wheel', (e) => (camDist = Math.min(18, Math.max(5, camDist + e.deltaY * 0.008))), { passive: true });
// touch joystick + buttons
let joy = null; const base = $('joy'), knob = $('knob');
base.addEventListener('pointerdown', (e) => { joy = e.pointerId; base.setPointerCapture(joy); joyMove(e); });
const joyMove = (e) => {
  if (e.pointerId !== joy) return;
  const r = base.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
};
const joyEnd = () => { joy = null; stick.x = stick.y = 0; knob.style.transform = ''; };
base.addEventListener('pointermove', joyMove); base.addEventListener('pointerup', joyEnd); base.addEventListener('pointercancel', joyEnd);
let jumpHeld = false;   // बटण धरून ठेवले तर उंच उडी, नुसते टिचकले तर लहान
$('bJump').addEventListener('pointerdown', () => (jumpHeld = true));
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('bJump').addEventListener(t, () => (jumpHeld = false));
for (const [id, fn] of [['bAtk', attack], ['bJump', jump], ['bDodge', dodge], ['special', special]]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });

// ---------- update ----------
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function underfoot() {
  const { x, z } = P.pos;
  if ((Math.abs(x) <= 23 && Math.abs(z) <= 18.3) ||
      (x >= 22.8 && Math.abs(z) <= (x > 54.5 ? 6 : 2.2)) ||
      (Math.abs(x - 1.5) <= 2.2 && Math.abs(z) <= 80)) return 'stone';
  return soilAt(x, z) > 0.5 ? 'soil' : 'grass';
}
function stepSound(force, dust) {
  if(waterDepth(P.pos)>.03)return;
  const surface = underfoot();
  footfall(surface, force);
  if (surface === 'soil' && dust > 0) phys.puff(P.pos.x, P.pos.y, P.pos.z, dust, force * 0.65);
}
function touchDown(gh) {   // उंचीवरून पडणे: धावत असाल तर कोलांटी, नाहीतर दणका; फार उंचावरून इजा
  const fall = P.peak - gh, v = -P.vy;
  P.pos.y = gh; P.air = false; P.vy = 0; P.jumping = false;
  if (fall < 0.45 || gh<-.5) return;
  stepSound(Math.min(2, v * 0.16), Math.min(10, 2 + Math.round(fall * 2))); shake = Math.min(0.25, v * 0.012);
  if (fall > 1.9 && Math.hypot(P.vx, P.vz) > 2.5) { P.roll = 1; P.rollV = 7.5; P.face = Math.atan2(P.vx, P.vz); sfx.dodge(); return; }
  P.land = 1;
  if (fall > 1.9) { P.stagger = 0.28; P.vx *= 0.3; P.vz *= 0.3; }
  if (fall > 3.1) { P.hp = Math.max(1, P.hp - Math.round((fall - 3.1) * 10)); P.hurtT = 1; sfx.hurt(); }
}
function updatePlayer(dt) {
  P.cool -= dt; P.comboT -= dt; P.inv -= dt; P.hurtT -= dt; P.rollCool -= dt; P.land -= dt * 3.2; P.stagger -= dt; P.buffer -= dt; P.flinch.a -= dt * 2.6;
  if (P.kd) {   // पडलेला / उठत आहे: नियंत्रण नाही
    P.vx = P.vz = P.speed = P.accel = P.bank = 0;
    if (P.kd.update(dt, P.pos)) return;
    P.face = P.kd.yaw;
    if (!P.kd.done) return;
    P.kd = null; P.inv = Math.max(P.inv, 1);   // उठल्यावर क्षणभर सुरक्षा
  }
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  let iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const moving = l > 0.12;
  const mx = ix * Math.cos(yaw) + iz * Math.sin(yaw), mz = -ix * Math.sin(yaw) + iz * Math.cos(yaw);
  const before = Math.hypot(P.vx, P.vz), face0 = P.face;
  // वेगात अचानक मागे फिरलात किंवा थांबलात तर पाय घासत थांबणे
  P.skid -= dt;
  if (!P.air && P.roll <= 0 && P.attack <= 0 && P.skid <= 0 && P.speed > heroDef.speed * 0.72) {
    if (moving && (mx * P.vx + mz * P.vz) < -0.35 * before * Math.hypot(mx, mz)) P.skid = 0.3;
    else if (!moving && !P.stopped) { P.skid = 0.2; P.stopped = true; }
  }
  if (moving) P.stopped = false;
  const skidding = P.skid > 0 && !P.air;
  if (skidding && P.speed > 2 && Math.random() < dt * 28 && underfoot() === 'soil') phys.puff(P.pos.x + Math.sin(P.face) * 0.35, P.pos.y, P.pos.z + Math.cos(P.face) * 0.35, 1, 0.5);
  if (moving && P.attack <= 0 && P.roll <= 0 && !skidding) P.face += wrap(Math.atan2(mx, mz) - P.face) * Math.min(1, dt * (P.speed > 4 ? 10 : 14));
  // वेग हळूहळू वाढतो/कमी होतो (जडत्व); हवेत नियंत्रण कमी
  const top = heroDef.speed * Math.max(.32,1-waterDepth(P.pos)*.75) * (P.attack > 0 ? 0.15 : P.stagger > 0 ? 0.3 : 1), k = 1 - Math.exp(-dt * (P.air ? 2.5 : skidding ? 7.5 : moving ? 9 : 11));
  const go = moving && !skidding;
  P.vx += ((go ? mx * top : 0) - P.vx) * k; P.vz += ((go ? mz * top : 0) - P.vz) * k;
  if (P.roll > 0) { P.vx = Math.sin(P.face) * P.rollV; P.vz = Math.cos(P.face) * P.rollV; P.roll -= dt * 1.9; }
  const ox = P.pos.x, oz = P.pos.z;
  move(P.pos, P.vx * dt, P.vz * dt, 0.38);
  P.speed = Math.hypot(P.pos.x - ox, P.pos.z - oz) / Math.max(dt, 1e-4);
  P.accel += (THREE.MathUtils.clamp((Math.hypot(P.vx, P.vz) - before) / Math.max(dt, 1e-4) * 0.006, -0.16, 0.16) - P.accel) * Math.min(1, dt * 8);
  P.moveAng = P.speed > 0.5 ? wrap(Math.atan2(P.pos.x - ox, P.pos.z - oz) - P.face) : 0;
  P.bank += ((P.air || P.attack > 0 ? 0 : THREE.MathUtils.clamp(wrap(P.face - face0) / Math.max(dt, 1e-4) * P.speed * 0.004, -0.17, 0.17)) - P.bank) * Math.min(1, dt * 9);
  // उभी हालचाल: coyote time, jump buffer, धरून ठेवल्यास उंच उडी
  let gh = standY(P.pos.x, P.pos.z, P.pos.y);
  if (P.air) P.coyote -= dt; else P.coyote = 0.12;
  if (!P.air && P.pos.y > gh + STEP) { P.air = true; P.vy = 0; P.peak = P.pos.y; P.jumping = false; }   // कड ओलांडली
  if (P.buffer > 0 && (!P.air || P.coyote > 0) && P.stagger <= 0) {
    Object.assign(P, { vy: 9, air: true, jumping: true, airT: 0, peak: P.pos.y, buffer: 0, coyote: 0, skid: 0, land: 0 }); stepSound(0.85, 2);
  }
  if (P.air) {
    P.airT += dt;
    const cut = P.jumping && P.vy > 0 && P.airT > 0.08 && !keys.Space && !jumpHeld;
    P.vy -= (cut ? 55 : 24) * dt; P.pos.y += P.vy * dt; P.peak = Math.max(P.peak, P.pos.y);
    const edge = P.vy < 0 && ledge(P.pos.x, P.pos.z, P.pos.y, 0.65);
    if (edge) move(P.pos, edge.x * 1.8 * dt, edge.z * 1.8 * dt, 0.38);   // जगतीच्या थरांपासून दूर पडणे
    gh = standY(P.pos.x, P.pos.z, P.pos.y);
    if (P.vy <= 0 && P.pos.y <= gh) touchDown(gh);
  } else { P.pos.y += (gh - P.pos.y) * Math.min(1, dt * 16); P.vy = 0; }
  if (P.roll > 0) potLoot(phys.smash(P.pos.x, P.pos.y, P.pos.z, 0.9, Math.sin(P.face), Math.cos(P.face)));
  // शरीरांची टक्कर: जड शत्रू हलत नाही
  for (const e of enemies) if (e.type !== 'flyer' && !e.kd?.down && Math.abs(e.pos.y - P.pos.y) < 1.5) {
    const sx = P.pos.x - e.pos.x, sz = P.pos.z - e.pos.z, sd = Math.hypot(sx, sz), min = e.radius + 0.35;
    if (sd > 0.01 && sd < min) { const push = min - sd, share = e.mass / (e.mass + 1.2); move(P.pos, (sx / sd) * push * share, (sz / sd) * push * share, 0.35); move(e.pos, -(sx / sd) * push * (1 - share), -(sz / sd) * push * (1 - share), e.radius * 0.6); }
  }
  if (keys.KeyJ) attack();
  if (P.attack > 0) { P.attack -= dt * hero.weapon.speed * (P.combo === 2 ? 1.6 : 2.3); if (!P.hitDone && P.attack < 0.53) { P.hitDone = true; doHit(); } }
  sanctum.interact(P, stage, heroDef.hp, toast);
  // आजी: जवळ गेल्यावर आरोग्य
  if (aaji.root.visible && Math.hypot(P.pos.x - aaji.root.position.x, P.pos.z - aaji.root.position.z) < 3 && P.hp < heroDef.hp) {
    P.hp = Math.min(heroDef.hp, P.hp + 18 * dt); if (toastT <= 0) toast('<b>गोदा आजी:</b> प्रसाद घे बाळा, ताकद येईल.', 2);
  }
}
function poseHero(dt) {
  for (const m of hero.mats) m.emissive?.set(P.hurtT > 1.05 ? '#5a0a00' : '#000000');
  if (P.kd?.down) return;   // ragdoll हाडे चालवतो
  hero.root.position.copy(P.pos); hero.root.rotation.set(0, P.face, 0);
  if (P.roll > 0) {   // शरीराच्या मध्याभोवती कोलांटी
    tuck(hero.rigger,1-Math.max(0,P.roll)); const a = (1 - Math.max(0, P.roll)) * Math.PI * 2, c = 0.6;
    hero.rig.rotation.x = a; hero.rig.position.set(0, c - Math.cos(a) * c, -Math.sin(a) * c);
  } else {
    hero.rig.rotation.set(0,0,0); hero.rig.position.set(0, 0, 0);
    const lastFoot = hero.rigger.phase < 0.5;
    animateHero(hero, { dt, t: performance.now() / 1000, speed: P.speed / hero.root.scale.y, air: P.air, vy: P.vy, land: P.land, accel: P.accel, attack: P.attack, combo: P.combo, hurt: Math.max(0, P.hurtT - 0.8) * 2.5,
      floor: footSampler(hero.root), moveAng: P.moveAng, bank: P.bank, skid: P.air ? 0 : Math.min(1, Math.max(0, P.skid) * 7), flinch: P.flinch });
    if (!P.air && !P.kd && P.skid <= 0 && P.land < 0.7 && P.speed > 0.6 && lastFoot !== (hero.rigger.phase < 0.5))
      stepSound(Math.min(1.1, 0.35 + P.speed * 0.11), P.speed > 3.5 ? 1 : 0);
    if (P.reach > 0) {
      const a = Math.sin(P.reach / .45 * Math.PI);
      hero.rigger.arm('L', new THREE.Vector3(.18,-1+a,a).normalize(),new THREE.Vector3(0,-1+a,a).normalize(),null);
      P.reach -= dt;
    }
    P.kd?.apply();
    if(secret.active)secret.pose(hero,dt);
    if(hero.weaponHolder)hero.weaponHolder.visible=!secret.active&&!sanctum.sacred(P.pos);
    const wet=animateSwim(hero,P,dt);
    if(wet)sfx.water(wet);
  }
}
// वस्तूंना धक्का देणारी पात्रे
function actors() {
  const list = P.kd || state === 'dead' ? [] : [{ pos: P.pos, r: 0.38, h: 1.8, vx: P.vx, vz: P.vz }];
  for (const e of enemies) if (e.type !== 'flyer' && !e.kd) list.push({ pos: e.pos, r: e.radius * 0.8, h: e.h.height * e.base.y, vx: e.mvx || 0, vz: e.mvz || 0 });
  return list;
}
function updateProps(dt) {
  for (const ev of phys.update(dt, actors())) { if (ev.type === 'bell') sfx.bell(); else potLoot([ev]); }
}
function navTarget(e) {
  const p = e.pos, up = p.y > 1.7, pup = P.pos.y > 1.7;
  if (up && e.type !== 'flyer' && sanctum.sacred(P.pos)) return { x: -1.5, z: Math.sign(p.z || 1) * 0.7 };   // दाराशी वाट पाहतात
  if (e.type === 'flyer' || up === pup) return P.pos;
  let best = null, bd = 1e9;
  for (const s of STAIRS) {
    const from = up ? s.top : s.foot, to = up ? s.foot : s.top;
    if (p.x > s.x1 - 0.6 && p.x < s.x2 + 0.6 && p.z > s.z1 - 0.6 && p.z < s.z2 + 0.6) return { x: to[0], z: to[1] };
    const d = Math.hypot(p.x - from[0], p.z - from[1]) + Math.hypot(P.pos.x - to[0], P.pos.z - to[1]);
    if (d < bd) { bd = d; best = Math.hypot(p.x - from[0], p.z - from[1]) < 1.6 ? to : from; }
  }
  return { x: best[0], z: best[1] };
}
const warning=new THREE.Mesh(new THREE.RingGeometry(4.04,4.26,72),new THREE.MeshBasicMaterial({color:'#ff371d',transparent:true,depthWrite:false,side:THREE.DoubleSide}));
warning.rotation.x=-Math.PI/2;warning.visible=false;scene.add(warning);
function updateEnemies(dt) {
  // A lethal strike wins immediately, even if the summoned shadows are alive.
  if(enemies.some(e=>e.dead && e.type==='boss')){
    for(const e of enemies)scene.remove(e.root);
    enemies=[];warning.visible=false;setIntensity(0);
    victory();return;
  }
  for (const e of enemies) {
    if (e.dead) continue;
    if(e.type==='boss'){
      warning.visible=e.wind>0;
      warning.position.set(e.pos.x,e.pos.y+.055,e.pos.z);
      warning.material.opacity=.23+.54*(1-Math.max(0,e.wind));
    }
    const p = e.pos; e.t += dt; e.born = Math.min(1, e.born + dt * 1.6);
    e.flash -= dt; e.hurtT -= dt; e.strike -= dt * 3.5; e.flinch.a -= dt * 3;
    for (const m of e.h.mats) m.emissive?.set(e.flash > 0 ? '#aaaaaa' : e.wind > 0 ? '#4a0c00' : '#000000');
    if (e.kd) {   // पडलेला: ragdoll, मग उठणे
      e.lx = p.x; e.lz = p.z; e.mvx = e.mvz = e.moved = 0;
      if (e.kd.update(dt, p)) continue;
      if (!e.kd.done) { animate(e.h.rigger, { dt, t: e.t, speed: 0, claw: true, stance: 0.04, floor: footSampler(e.root) }); e.kd.apply(); continue; }
      e.kd = null; e.cool = Math.max(e.cool, 0.5);
    }
    const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz) || 0.01;
    const lx = e.lx ?? p.x, lz = e.lz ?? p.z; e.lx = p.x; e.lz = p.z;
    move(p, e.vel.x * dt, e.vel.z * dt, e.radius * 0.6); e.vel.multiplyScalar(Math.pow(0.004, dt));
    if (Math.hypot(e.vel.x, e.vel.z) > 3) potLoot(phys.smash(p.x, p.y, p.z, e.radius + 0.3, e.vel.x / 8, e.vel.z / 8));
    e.mvx = (p.x - lx) / Math.max(dt, 1e-4); e.mvz = (p.z - lz) / Math.max(dt, 1e-4);
    const walk = e.wind > 0 ? 0 : Math.min(5, Math.hypot(e.mvx, e.mvz));   // धक्क्याने मागे सरकतानाही पावले पडतात
    e.moved += (walk - e.moved) * Math.min(1, dt * 8);
    if (walk > 0.4) e.moveAng = Math.atan2(e.mvx, e.mvz) - e.root.rotation.y; else e.moveAng = 0;
    if (e.type === 'flyer') {
      const want = P.pos.y + 1.7 + Math.sin(e.t * 2.5) * 0.5 + (d > 6 ? 1.2 : 0), floor = groundHeight(p.x, p.z); p.y += (Math.max(want, floor + 1.4) - p.y) * dt * 1.6; p.y = Math.max(p.y, floor + 0.8);   // जगतीच्या आत अडकू नये
      e.h.wings.forEach((w, i) => (w.rotation.z = Math.sin(e.t * 13) * 0.65 * (i ? 1 : -1)));
      e.root.position.copy(p); e.root.scale.copy(e.base).multiplyScalar(e.born);
      e.h.body.rotation.x = -Math.max(0, e.flinch.a) * 0.9;
    } else {
      const gh = groundHeight(p.x, p.z);
      if (e.vy !== 0 || p.y > gh + 0.5) { e.vy -= 20 * dt; p.y += e.vy * dt; if (p.y <= gh) { p.y = gh; e.vy = 0; phys.puff(p.x, gh, p.z, 6, 1.1); } }
      else p.y += (gh - p.y) * Math.min(1, dt * 10);
      e.root.position.copy(p); e.root.position.y -= (1 - e.born) * e.h.height * e.base.y;   // जमिनीतून वर येणे
      const total = e.type === 'boss' ? 1.0 : e.type === 'brute' ? 0.8 : 0.45;
      animate(e.h.rigger, { dt, t: e.t, speed: e.moved / e.base.y, claw: true, windup: e.wind > 0 ? Math.min(1, (1 - e.wind / total) * 1.5) : 0, strike: Math.max(0, e.strike), hurt: Math.max(0, e.hurtT) * 2.5, air: e.vy !== 0, vy: e.vy, stance: 0.04,
        floor: e.born < 1 ? null : footSampler(e.root), moveAng: e.moveAng, flinch: e.flinch });
    }
    if ((e.stun -= dt) > 0) continue;
    e.cool -= dt;
    const look = Math.atan2(dx, dz), cur = e.root.rotation.y; e.root.rotation.y = cur + Math.atan2(Math.sin(look - cur), Math.cos(look - cur)) * Math.min(1, dt * (e.type === 'boss' ? 4 : 9));
    if (e.wind > 0) {
      if ((e.wind -= dt) <= 0) {
        e.strike = 1;
        if (e.type === 'flyer') { sfx.shoot(); shoot(p.clone(), P.pos.clone().setY(P.pos.y + 1.1), 11, e.dmg, false, '#ff3df0'); }
        else if (e.type === 'boss') { sfx.blast(); shake = 0.5; ring(p, '#ff2a00', 7); phys.rubble(p.x, p.y, p.z, 22, 8); phys.puff(p.x, p.y, p.z, 10, 4); potLoot(phys.smash(p.x, p.y, p.z, 7)); if (d < 4.25 && P.pos.y - p.y < 1) hurtPlayer(e.dmg, p); }
        else if (d < e.range + 0.6 && Math.abs(P.pos.y - p.y) < 1.8) hurtPlayer(e.dmg, p);
        e.cool = e.type === 'boss' ? 2.2 : 1.3 + Math.random();
      }
      continue;
    }
    if (e.type === 'boss') {
      e.volley = (e.volley ?? 4) - dt;
      if (e.volley <= 0) {
        e.volley = e.hp < e.max / 2 ? 3.2 : 5; sfx.shoot(); const from = p.clone().setY(p.y + 4.2);
        for (let a = -2; a <= 2; a++) shoot(from, new THREE.Vector3(P.pos.x + a * 2.6 * (dz / d), P.pos.y + 1, P.pos.z - a * 2.6 * (dx / d)), 12, 12, false, '#ff5a1f', 0.45);
        if(e.hp<e.max/2 && !e.summoned){
          e.summoned=true;spawn('shadow',30,4);spawn('shadow',30,-4);
        }
      }
    }
    if (d < e.range && e.cool <= 0 && (e.type === 'flyer' || Math.abs(P.pos.y - p.y) < 1.8)) { e.wind = e.type === 'boss' ? 1.0 : e.type === 'brute' ? 0.8 : 0.45; continue; }
    const keep = e.type === 'flyer' ? 1.85 : e.radius + 0.7;
    const tg = navTarget(e), tx = tg.x - p.x, tz = tg.z - p.z, tl = Math.hypot(tx, tz) || 1;
    if (tg !== P.pos || d > keep) {
      const s = e.speed * dt * (e.type === 'boss' && e.hp < e.max / 2 ? 1.35 : 1);
      const vx = (tx / tl) * s, vz = (tz / tl) * s;
      if (e.type === 'flyer') { p.x += vx; p.z += vz; }
      else {
        const r = e.type === 'boss' ? 0.9 : e.radius * 0.6, ox = p.x, oz = p.z;
        move(p, vx, vz, r);
        if (Math.hypot(p.x - ox, p.z - oz) < s * 0.45) { e.side ||= Math.random() < 0.5 ? 1 : -1; e.sideT = (e.sideT || 0) + dt; if (!move(p, -vz * e.side, vx * e.side, r) || e.sideT > 2) { e.side *= -1; e.sideT = 0; } }
      }
    }
    for (const o of enemies) if (o !== e && !o.kd?.down) { const sx = p.x - o.pos.x, sz = p.z - o.pos.z, sd = Math.hypot(sx, sz); if (sd > 0.01 && sd < e.radius + o.radius) move(p, (sx / sd) * dt * 2, (sz / sd) * dt * 2, 0.3); }
  }
  for (const e of enemies) sanctum.repel(e.pos, e.radius);   // सावल्या मंदिरात शिरू शकत नाहीत
  const had = enemies.length; enemies = enemies.filter((e) => !e.dead);
  if (had && !enemies.length && state === 'play') waveCleared();
}
function updateMisc(dt) {
  for (const s of shots) {
    s.life -= dt; s.root.position.addScaledVector(s.v, dt); s.root.rotation.x += dt * 9;
    const p = s.root.position;
    if (s.friendly) { for (const e of enemies) if (!s.hit && p.distanceTo(e.pos.clone().setY(e.pos.y + (e.type === 'flyer' ? 0 : 1))) < e.radius + 0.5) { damageEnemy(e, s.dmg, s.v.x / 25, s.v.z / 25); s.hit = true; s.life = 0; } }
    else if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 0.75 && p.y > P.pos.y - 0.2 && p.y < P.pos.y + 2.3 && P.roll <= 0) { hurtPlayer(s.dmg, p); s.life = 0; }
    if (p.y < groundHeight(p.x, p.z) || (!s.friendly && sanctum.inTemple(p))) s.life = 0;
    else if (colliders.some((c) => p.x > c.x1 && p.x < c.x2 && p.z > c.z1 && p.z < c.z2 && p.y > c.y1 && p.y < c.y2)) { s.life = 0; phys.puff(p.x, p.y, p.z, 2, 0.5); }   // खांब/भिंत आड येते
  }
  shots = shots.filter((s) => s.life > 0 || (scene.remove(s.root), false));
  for (const d of drops) {
    d.t += dt; d.root.rotation.y += dt * 2; const p = d.root.position; p.y = groundHeight(p.x, p.z) + 0.8 + Math.sin(d.t * 3) * 0.15;
    if (d.kind==='kalash' && atShrine(P.pos)?.id!==objective.shrine) continue;
    if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 1.6 && Math.abs(P.pos.y + 0.8 - p.y) < 2 && state === 'play') {
      d.got = true;
      if (d.kind === 'modak') { P.hp = Math.min(heroDef.hp, P.hp + 30); sfx.pickup(); toast('मोदक! +आरोग्य', 1.2); }
      else if (d.kind === 'diya') { P.energy = Math.min(100, P.energy + 35); sfx.pickup(); toast('दिवा! +तेज', 1.2); }
      else collectPiece();
    }
  }
  drops = drops.filter((d) => (d.got || (d.kind !== 'kalash' && d.t > 25) ? (scene.remove(d.root), false) : true));
  // चिकू साथीदार
  let cx = P.pos.x - Math.sin(P.face) * 1.6 + Math.cos(P.face) * 1.5, cz = P.pos.z - Math.cos(P.face) * 1.6 - Math.sin(P.face) * 1.5; const c = chiku.position;
  if (sanctum.inTemple({ x: cx, z: cz }) && P.pos.y > 1.5) { cx = -1.6; cz = 1.5; }   // चिकू दाराशी थांबतो
  const far = Math.hypot(cx - c.x, cz - c.z);
  c.x += (cx - c.x) * Math.min(1, dt * 3); c.z += (cz - c.z) * Math.min(1, dt * 3);
  c.y += (standY(c.x, c.z, c.y) + (far > 0.6 ? Math.abs(Math.sin(performance.now() / 110)) * 0.35 : 0) - c.y) * Math.min(1, dt * 12);
  chiku.rotation.y = P.face;
  if ((chikuCool -= dt) <= 0 && enemies.length && state === 'play') {
    const e = enemies.reduce((a, b) => (a.pos.distanceTo(c) < b.pos.distanceTo(c) ? a : b));
    if (e.pos.distanceTo(c) < 14) { shoot(c.clone().setY(c.y + 1), e.pos.clone().setY(e.pos.y + (e.type === 'flyer' ? 0 : 1)), 22, 9, true, '#c9b08a', 0.17); chikuCool = 2.4; }
  }
}
function updateCorpses(dt) {
  for (const c of corpses) {
    c.t += dt;
    if (c.t < 2.6) c.rag.update(dt);
    else c.root.position.y -= dt * 0.45;   // सावली जमिनीत विरते
  }
  corpses = corpses.filter((c) => c.t < 4.4 || (scene.remove(c.root), false));
}
function updateFx(dt) {
  for (const f of fx) {
    f.life -= dt;
    if (f.ring) { const k = 1 - f.life / f.max; f.o.scale.setScalar(0.3 + k * f.ring); f.o.material.opacity = 1 - k; }
    else { f.v.y -= f.g * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += dt * 8; }
  }
  fx = fx.filter((f) => f.life > 0 || (scene.remove(f.o), false));
}
let camLift = pitch, camD = camDist, camInside = false, dimK = 1;
const hemiBase = hemi.intensity;
const camFocus = new THREE.Vector3(27, 0, 0);
function clearDist(tx, ty, tz, dir, max) {
  for (let d = 0.6; d < max; d += 0.3) {
    const x = tx + dir.x * d, y = ty + dir.y * d, z = tz + dir.z * d;
    const hit = (c) => x > c.x1 - 0.2 && x < c.x2 + 0.2 && z > c.z1 - 0.2 && z < c.z2 + 0.2 && y > c.y1 && y < c.y2;
    if (camBlocks.some(hit) || colliders.some((c) => c.y2 - c.y1 > 1.4 && hit(c)) || y < groundHeight(x, z) + 0.3) return d - 0.3;
  }
  return max;
}
function setInside(on) { camInside = on; camera.fov = (camera.aspect < 1 ? 76 : 62) + (on ? 8 : 0); camera.updateProjectionMatrix(); }
function updateCamera(dt) {
  if (state==='atlas' || state==='pause' || state==='book')return;
  if (camInside && state !== 'play' && state !== 'dialog') setInside(false);
  dimK += ((camInside ? 0.45 : 1) - dimK) * Math.min(1, dt * 3);   // गाभाऱ्यात डोळे अंधाराला सरावतात
  hemi.intensity = hemiBase * (1 - 0.45 * story.mood) * dimK;          // कथेतील संध्याकाळ/रात्रही धरून
  if (state === 'menu') {
    if(showOpening())return;
    const portrait = camera.aspect < 1, a = 1.02 + Math.sin(performance.now() / 18000) * 0.10;
    const radius = portrait ? 42 : 34;
    camera.position.set(-7 + Math.cos(a) * radius, 5.8, Math.sin(a) * radius);
    camera.lookAt(-7, 10, 0);
    camera.setViewOffset(innerWidth, innerHeight, portrait ? 0 : -innerWidth * .20, portrait ? innerHeight * .235 : 0, innerWidth, innerHeight);
    return;
  }
  if (camera.view?.enabled) camera.clearViewOffset();
  if (state === 'story' || state === 'cine' || state === 'win' || state==='dialog'&&story.reaction) { camFocus.copy(story.camera(camera)); world.roof.visible = true; return; }
  if(secret.camera(camera)){camFocus.copy(P.pos);return}
  const {x,z,y}=P.pos;
  const interior = atShrine(P.pos,true) || (y>2.75 && x>-11 && x<8.42 && Math.abs(z)<8.1)
    || (Math.abs(z)<2.55 && Math.abs(x-14.72)<2.65)
    || (Math.abs(x-1.5)<2.55 && Math.abs(z-34)<2.8)
    || (Math.abs(x-40)<3.6 && Math.abs(z)<2.65)
    || (Math.abs(x-1.5)<3.8 && z>63 && z<79.8);
  const fy = camFocus.y; camFocus.lerp(P.pos, Math.min(1, dt * 12)); camFocus.y = fy + (P.pos.y - fy) * Math.min(1, dt * 7);   // पायऱ्यांवर कॅमेरा हलू नये
  if (camFocus.distanceTo(P.pos) > 5) camFocus.copy(P.pos);
  if(camInside!==!!interior)setInside(!!interior);
  if(interior){
    hero.root.visible=false;
    const eye=atShrine(P.pos,true)?1.48:1.58;
    camera.position.set(x,camFocus.y+eye,z);
    camera.rotation.set(-pitch, yaw, 0, 'YXZ');
    return;
  }
  const tx = camFocus.x, ty = camFocus.y + 1.65 - Math.max(0, P.land) * 0.14, tz = camFocus.z;
  const dist=camDist;
  // भिंतीत कॅमेरा शिरू नये: अडथळा आला तर कॅमेरा वर उचला
  const dir = new THREE.Vector3(), tryDir = new THREE.Vector3(); let d = 0;
  for (const lift of [0, 0.25, 0.5, 0.75, 1.0]) {
    const pi = Math.min(1.35, pitch + lift);
    tryDir.set(Math.sin(yaw) * Math.cos(pi), Math.sin(pi), Math.cos(yaw) * Math.cos(pi));
    const free = clearDist(tx, ty, tz, tryDir, dist);
    if (free > d + 0.4) { d = free; dir.copy(tryDir); }
    if (free >= Math.min(dist, 6)) break;
  }
  camLift += (dir.y - camLift) * Math.min(1, dt * 8);
  const h = Math.sqrt(Math.max(0, 1 - camLift * camLift));
  dir.set(Math.sin(yaw) * h, camLift, Math.cos(yaw) * h);
  d = Math.max(.3,d);
  camD += (d - camD) * Math.min(1, dt * (d < camD ? 22 : 5)); d = camD;   // आत पटकन, बाहेर सावकाश
  d=Math.min(d,clearDist(tx,ty,tz,dir,d));
  if(d<.96)hero.root.visible=false;
  camera.position.set(tx+dir.x*d,Math.max(.08,ty+dir.y*d),tz+dir.z*d);
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake -= dt * 1.4; }
  camera.lookAt(tx, ty - 0.2, tz);
  world.roof.visible=true;
}
function update(dt) {
  if (state === 'play') {
    if (hitStop > 0) { hitStop -= dt; return; }
    const axis=Number(keys.KeyW||keys.ArrowUp||false)-Number(keys.KeyS||keys.ArrowDown||false)-stick.y;
    secret.tick(dt,!enemies.length && !objective?.pending && !P.air && !P.kd && P.roll<=0,axis);
    if(secret.active){
      hero.root.visible=true;chiku.visible=false;
      poseHero(dt);hud();
      if(toastT>0 && (toastT-=dt)<=0)$('toast').classList.remove('on');
      return;
    }
    chiku.visible=!atShrine(P.pos,true) && waterDepth(P.pos)<.4;
    aaji.root.visible=!enemies.length&&!objective?.pending;
    updatePlayer(dt); poseHero(dt); story.play(dt, enemies);
    hero.root.visible = true;
    const s = objective;
    if (s && !enemies.length) {
      if (s.pending > 0) { if ((s.pending -= dt) <= 0) spawnWave(); }
      else if (!s.active && story.ready(stage)) {   // आधी अध्यायातील काम, मग लढाई
        const near = s.boss || Math.hypot(P.pos.x - beacon.position.x, P.pos.z - beacon.position.z) < 10 && P.pos.y > 1.5;
        if (near) { s.active = true; if (s.boss) story.bossIntro(() => { state = 'play'; spawnWave(); }); else { beacon.visible = false; s.pending = 1.4; } }
      }
    }
    updateEnemies(dt); if (state === 'play') { updateMisc(dt); updateFx(dt); hud(); }
    updateCorpses(dt); updateProps(dt);
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  } else if (state === 'dead') {
    rag?.update(dt); updateCorpses(dt); updateProps(dt); updateFx(dt);
    if (deadT > 0 && (deadT -= dt) <= 0) endScreen('पराभव…', 'हार मानू नकोस! मंदिर तुझी वाट पाहत आहे.', heroDef.portraits?.lost);
  } else if (state === 'dialog' || state === 'menu') {
    if (state==='dialog' && story.reaction) story.update(dt);
    else if (!rag && !P.kd) animateHero(hero, { dt, t: performance.now() / 1000, speed: 0, floor: footSampler(hero.root) });
    updateCorpses(dt); phys.update(dt);
  } else if (state === 'story' || state === 'cine' || state === 'win') { updateCorpses(dt); phys.update(dt); updateFx(dt); world.kalash.rotation.y += dt * 0.5; story.update(dt); }
}

// ---------- menu ----------
function buildMenu() {
  const list = $('heroes'); list.innerHTML = '';
  const all = [...HEROES];
  const custom = JSON.parse(store.get('gr_custom') || 'null');
  const mine = { id: 'custom', name: custom?.name || 'माझे पात्र', tag: 'तुमचा फोटो, नाव, रंग', skin: '#c48a64', shirt: custom?.shirt || '#6b2fb3', pants: '#22262e', hair: '#141011', hairStyle: 'quiff', weapon: 'gada', hp: 120, speed: 7.2, power: 26, custom: true };
  const f = store.get('gr_face'); if (f) { mine.face = f; mine.portraits = { ready: f, hurt: f, low: f, lost: f }; }
  all.push(mine);
  for (const h of all) {
    const b = document.createElement('button'); b.className = 'card' + (h.id === heroDef.id ? ' sel' : '');
    const img = h.portraits?.ready || (!h.custom && story.face('h', h));
    b.setAttribute('aria-pressed', String(h.id === heroDef.id));
    b.title = h.tag;
    b.innerHTML = img ? '<img alt=""><b></b>' : '<span class="letter">＋</span><b></b>';
    if (img) b.querySelector('img').src = img;
    b.querySelector('b').textContent = h.name;
    b.onclick = () => { setHero(h); buildMenu(); list.querySelector('.sel').focus({ preventScroll: true }); };
    list.appendChild(b);
  }
  $('traits').textContent = heroDef.tag;
  $('custom').classList.toggle('hide', heroDef.id !== 'custom');
  if (heroDef.id === 'custom') { $('cname').value = custom?.name || ''; $('cshirt').value = mine.shirt; }
}
function saveCustom() {
  store.set('gr_custom', JSON.stringify({ name: $('cname').value.trim().slice(0, 18), shirt: $('cshirt').value }));
  const n = $('cname').value.trim().slice(0, 18) || 'माझे पात्र';
  setHero({ ...heroDef, name: n, shirt: $('cshirt').value, face: store.get('gr_face') || undefined });
  const f = store.get('gr_face'); if (f) heroDef.portraits = { ready: f, hurt: f, low: f, lost: f };
  buildMenu();
}
$('cname').onchange = $('cshirt').onchange = saveCustom;
$('cfile').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const img = new Image();
  img.onload = () => {   // मधला चौकोन कापून लहान करा
    const c = document.createElement('canvas'); c.width = 256; c.height = 272; const g = c.getContext('2d');
    const s = Math.max(256 / img.width, 272 / img.height), w = img.width * s, h = img.height * s;
    g.drawImage(img, (256 - w) / 2, (272 - h) / 2, w, h); URL.revokeObjectURL(img.src);
    store.set('gr_face', c.toDataURL('image/png')); saveCustom();
  };
  img.src = URL.createObjectURL(file);
};
$('bHelp').onclick = () => $('controls').showModal();
$('start').onclick = newGame;
$('retry').onclick = () => {
  $('end').classList.add('hide');
  if (state === 'win') { state = 'menu'; $('hud').classList.add('hide'); $('menu').classList.remove('hide'); clearActors(); story.reset(); world.kalash.visible = false; setHero(heroDef); return; }
  clearActors(); warning.visible=false; resetPlayer(); state = 'play'; startStage();
};
$('mute').onclick = () => { $('mute').textContent = toggleMute() ? '🔇' : '🔊'; };

P.pos.set(27, .04, 0); setHero(heroDef); applyGraphics();
let loaded=false;
$('start').disabled=true;
Promise.all([world.ready,whenReady(()=>{})]).then(()=>{
  buildMenu();$('start').disabled=false;$('loading').remove();loaded=true;
}).catch(error=>{console.error(error);$('loading').textContent='मंदिर उघडता आले नाही. पान पुन्हा उघडा.'});
if(__INSPECT__) window.__gr = { P, phys, secret, groundHeight, waterDepth, camera, relocate, corpses: () => corpses, enemies: () => enemies, get state() { return state; }, get stage() { return stage; }, look: (y, p, d) => { yaw = y; pitch = p; camDist = camD = d; }, hurt: hurtPlayer, hit: damageEnemy, hero: () => hero, killAll: () => enemies.forEach((e) => damageEnemy(e, 1e5, 0, 0)), drops: () => drops, step: (s) => { for (let i = 0; i < s * 30; i++) update(1 / 30); }, info: () => renderer.info.render, story };

const fillAt=new THREE.Vector3();
const clock=new THREE.Clock(), stormFog=new THREE.Color('#293048');
renderer.setAnimationLoop(() => {
  if(!loaded)return;
  const elapsed = clock.getDelta(), dt = Math.min(elapsed, 0.05), t = clock.elapsedTime;
  adaptResolution(elapsed);
  update(dt); updateCamera(dt); world.update(t,dt); village.update(t,P.pos);

  animateAaji(aaji, t, dt); story.ambient(dt);
  const k = story.storm ? .84 : state === 'menu' ? (night.checked ? .85 : .395) : story.mood;
  const veil=world.light.uniforms.storm;
  if(story.storm && !veil.value)sfx.thunder();
  veil.value=story.storm?Math.min(1,veil.value+dt*.8):Math.max(0,veil.value-dt*.38);
  world.light.update(k, sun, hemi, scene);
  scene.environment = k > .62 ? nightEnv : dayEnv;
  if (scene.environment === nightEnv) scene.environmentIntensity = .95;
  const moonlight = world.light.uniforms.night.value;
  hemi.intensity = THREE.MathUtils.lerp(hemi.intensity,1.65*dimK,moonlight);
  if(veil.value>0){
    const a=veil.value;
    scene.fog.color.lerp(stormFog,a);scene.fog.density+=.006*a;
    sun.intensity*=1-.37*a;
    scene.environmentIntensity*=1-.48*a;
    hemi.intensity=(1.65-.12*a)*dimK;
  }
  story.lightEntry(k,t);
  // Reuse the portrait light for a warm, local fill in the shadowed passages.
  if(state==='play'||state==='menu'){
    const gate=Math.abs(P.pos.x-40)<12 && Math.abs(P.pos.z)<7;
    const light=story.key;
    const follow=state==='menu'?1:1-Math.exp(-dt*6);
    if(state==='menu'||gate){
      const side=state==='menu'?0:Math.sign(P.pos.x-40);
      const outside=state==='play' && Math.abs(P.pos.x-40)>3.25;
      light.position.lerp(fillAt.set(40+(outside?6.8:0)*side,3.1,1.22),follow);
      light.intensity+=((outside?34:8)-light.intensity)*follow;
    }else{
      fillAt.copy(P.pos);
      fillAt.y+=2.35;
      fillAt.x+=Math.sin(yaw+1.15)*1.3;
      fillAt.z+=Math.cos(yaw+1.15)*1.3;
      light.position.lerp(fillAt,follow);
      const power=waterDepth(P.pos)>.7 ? 0 : camInside ? 3.7 : 2.8;
      light.intensity+=(power-light.intensity)*follow;
    }
  }
  const focus = sun.target.position;
  // Keep the full temple inside the shadow map while approaching the stairs.
  const offset = x => Math.sign(x) * Math.max(0, Math.abs(x) - 17);
  if (state === 'menu') focus.set(camera.position.x>35?22:0, 5, 0);
  else focus.set(offset(camFocus.x), 5, offset(camFocus.z));
  sun.position.copy(focus).addScaledVector(world.light.uniforms.sunDir.value, 72);
  beacon.material.opacity = 0.08 + Math.sin(t * 4) * 0.035;
  const foot = hero.root.position;
  const floor = floorY(foot.x,foot.z);
  contact.position.set(foot.x, floor + (floor ? .012 : .05), foot.z);
  contact.visible = !secret.active && floor>-.2 && hero.root.visible && !rag && !P.kd;
  contact.material.opacity = .9 * Math.max(0,1-(foot.y-floor)*.55);
  if (state === 'play') drawMap(P, enemies, story, beacon, t);
  renderer.render(scene, camera);
});
