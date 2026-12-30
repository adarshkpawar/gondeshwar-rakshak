// नायक (हालचाल, चढाई, लढाई) आणि शत्रू (पूर्वसूचना, वार, तोल जाणे).
import * as THREE from 'three';
import { HEROES, ENEMY, makeHero, makeEnemy, mesh } from '../chars.js';
import { makeHuman } from '../human.js';
import { Rig, animate, tuck, Ragdoll } from '../anim.js';
import { equip } from '../weapons.js';
import { move, footSampler, standY } from '../physics.js';
import { groundHeight } from '../world.js';
import { sfx, footfall } from '../audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const N = (x, y, z) => V(x, y, z).normalize();
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });

// हल्के ३ वार आणि जड वार: [एकूण वेळ, लागण्याची खिडकी (प्रगती), ताकद, तोल]
const SWINGS = {
  light: [
    { dur: .62, from: .34, to: .56, dmg: 18, poise: 16, combo: 0, arc: 1.25, step: 2.6 },
    { dur: .6, from: .34, to: .56, dmg: 20, poise: 18, combo: 1, arc: 1.35, step: 2.8 },
    { dur: .86, from: .36, to: .62, dmg: 30, poise: 30, combo: 2, arc: 3.2, step: 3.4 },
  ],
  heavy: { dur: 1.22, from: .44, to: .66, dmg: 46, poise: 55, combo: 2, arc: 1.8, step: 4.2 },
};

export class Hero {
  constructor(G) {
    this.G = G;
    const def = { ...HEROES[0], weapon: null, shirt: '#d9c7a0', sleeve: .75, pants: '#7b3220', pantsBottom: .2, dhoti: true, shoes: '#4a2c1c' };
    const h = this.h = makeHero(def);
    // कमरेचा शेला आणि खांद्यावरचं उपरणं
    const sash = std('#e8821a'), c = h.rest.chest;
    const belt = mesh(new THREE.TorusGeometry(.135, .028, 8, 40), sash); belt.rotation.x = Math.PI / 2; belt.scale.set(1.06, .82, 1);
    h.attach('hips', belt, [0, h.rest.hips.y + .09, 0]);
    const knot = mesh(new THREE.BoxGeometry(.09, .3, .02), sash); h.attach('hips', knot, [.07, h.rest.hips.y - .08, .125]); knot.rotation.z = .08;
    const strap = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.13, 1.37, .03], [.07, 1.28, .135], [-.03, 1.17, .135], [-.12, 1.02, .11], [-.13, .95, .06]].map(([x, y, z]) => V(x, y, z))), 30, .022, 6), sash);
    h.attach('chest', strap, [0, 0, 0]);
    equip(h, h.rigger, 'gada');
    this.root = h.root; G.scene.add(h.root);
    this.pos = V(); this.face = 0; this.maxHp = 100; this.hp = 100; this.maxStamina = 100; this.stamina = 100;
    this.armed = false; this.weapon = 'none'; this.reset();
    this.head = V(); this.prevHead = V(); this.hitSet = new Set();
  }
  arm(kind) {   // 'none' | 'wood' | 'gada'
    this.weapon = kind; this.armed = kind !== 'none';
    const holder = this.h.weaponHolder; holder.visible = this.armed;
    if (!this.woodMat) this.woodMat = std('#7a4a24', { roughness: .7 });
    holder.traverse((o) => { if (!o.isMesh) return; o.userData.metal ||= o.material; o.material = kind === 'wood' ? this.woodMat : o.userData.metal; });
  }
  reset() {
    Object.assign(this, { vx: 0, vz: 0, vy: 0, speed: 0, air: false, attack: 0, swing: null, chain: 0, chainT: 0, queued: null, roll: 0, rollCool: 0, inv: 0, hurt: 0, guard: false, guardT: 9, crouch: false, mode: 'free', land: 0, task: null, flinch: { x: 0, z: 0, a: 0 }, buffer: 0, coyote: 0, stagger: 0 });
    if (this.h) { this.h.rig.rotation.set(0, 0, 0); this.h.rig.position.set(0, 0, 0); this.h.weaponHolder && (this.h.weaponHolder.visible = this.armed); }
  }
  place(x, z, face = 0) {
    this.reset(); this.pos.set(x, groundHeight(x, z), z); this.face = face; this.root.position.copy(this.pos); this.root.rotation.set(0, face, 0);
  }
  get busy() { return this.mode !== 'free'; }

  attackInput(kind) {
    if (!this.armed || this.busy || this.roll > 0 || this.guard) return;
    if (this.attack > 0) { if (this.attack < .55) this.queued = kind; return; }
    if (kind === 'heavy') { if (this.stamina < 20) return; this.stamina -= 24; this.swing = SWINGS.heavy; this.chain = 0; }
    else { this.swing = SWINGS.light[this.chainT > 0 ? this.chain % 3 : 0]; this.chain = (this.chainT > 0 ? this.chain : 0) + 1; this.stamina = Math.max(0, this.stamina - 6); }
    this.attack = 1; this.hitSet.clear(); this.queued = null; this.first = true;
    // जवळच्या शत्रूकडे वळणे
    const foe = this.G.combat.target(this.pos, this.moveDir ?? this.face, 4.5);
    if (foe) this.face = Math.atan2(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z);
    else if (this.moveDir != null) this.face = this.moveDir;
    sfx.swing();
  }
  jumpInput() { if (!this.busy && this.roll <= 0) this.buffer = .16; }
  dodgeInput() {
    if (this.busy || this.rollCool > 0 || this.air || this.stamina < 18) return;
    this.stamina -= 22; this.roll = 1; this.rollCool = .72; this.inv = .38; this.attack = 0; this.queued = null;
    if (this.moveDir != null) this.face = this.moveDir;
    sfx.dodge(); this.G.stat('dodge');
  }

  // शत्रूचा वार आपल्यावर: 'parry' | 'block' | 'hit' | 'miss'
  receive(dmg, from, { unblockable = false, spar = false } = {}) {
    if (this.inv > 0 || this.mode === 'down' || this.mode === 'script') return 'miss';
    const dir = Math.atan2(from.x - this.pos.x, from.z - this.pos.z), front = Math.abs(wrap(dir - this.face)) < 1.5;
    if (this.guard && front && !unblockable) {
      if (this.guardT < (this.G.assist ? .34 : .2)) { this.stamina = Math.min(this.maxStamina, this.stamina + 18); sfx.hit(); this.G.stat('parry'); this.G.impact(this.pos, '#ffe08a', 14, 1.15); return 'parry'; }
      this.stamina -= dmg * 1.5; sfx.hit(); this.G.stat('block'); this.G.shake(.12); this.G.impact(this.pos, '#d8c8a8', 6, 1.1);
      if (this.stamina > 0) return 'block';
      this.stamina = 0; dmg *= .5;
    }
    const taken = dmg * (this.G.assist ? .5 : 1);
    this.hp = Math.max(spar ? 1 : 0, this.hp - taken); this.hurt = 1; this.inv = .55; sfx.hurt(); this.G.shake(.3); this.G.flash();
    const k = Math.hypot(this.pos.x - from.x, this.pos.z - from.z) || 1;
    this.vx = (this.pos.x - from.x) / k * 5; this.vz = (this.pos.z - from.z) / k * 5;
    const c = Math.cos(this.face), s = Math.sin(this.face);
    this.flinch = { x: this.vx / 5 * c - this.vz / 5 * s, z: this.vx / 5 * s + this.vz / 5 * c, a: 1 };
    if (dmg >= 20) this.attack = 0;
    if (this.hp <= 0) this.G.onDeath();
    return 'hit';
  }

  // ---------- विशेष हालचाली ----------
  script(task) { this.mode = 'script'; this.task = task; this.attack = this.roll = 0; this.vx = this.vz = this.vy = 0; this.air = false; }
  climbTo(to, dur = .7, done) {
    const from = this.pos.clone();
    this.script({ type: 'climb', from, to: to.clone(), dur, t: 0, done });
    this.face = Math.atan2(to.x - from.x, to.z - from.z) || this.face;
  }
  hang(cfg) { this.script({ type: 'hang', ...cfg, z: cfg.from }); this.pos.set(cfg.x, cfg.top - 1.86, cfg.from); this.face = Math.PI / 2; }
  swingRope(cfg) { this.script({ type: 'swing', ...cfg, a: -.72, w: 0, t: 0, out: false }); this.face = Math.PI / 2; this.G.say('press', 'jump'); }

  runTask(dt, input) {
    const k = this.task;
    if (k.type === 'climb') {
      k.t = Math.min(1, k.t + dt / k.dur);
      const up = smooth(k.t / .66), over = smooth((k.t - .52) / .48);
      this.pos.set(lerp(k.from.x, k.to.x, over), lerp(k.from.y, k.to.y, up), lerp(k.from.z, k.to.z, over));
      if (k.t >= 1) { this.mode = 'free'; this.task = null; k.done?.(); }
    } else if (k.type === 'hang') {
      const dz = clamp(input.side, -1, 1);
      k.z = clamp(k.z + dz * 1.5 * dt, Math.min(k.from, k.to), Math.max(k.from, k.to));
      this.pos.z = k.z; this.moving = Math.abs(dz) > .1;
      this.phase = (this.phase || 0) + (this.moving ? dt * 7 : 0);
      if (Math.abs(k.z - k.to) < .7 && (this.buffer > 0 || input.forward > .6)) { this.buffer = 0; this.climbTo(V(k.x + 1.25, k.top, k.z), .85, k.done); this.G.stat('shimmy'); }
    } else if (k.type === 'swing') {
      // लंबक: अ = उभ्या रेषेपासूनचा कोन
      const len = 8.4, [ax, ay] = k.anchor;
      k.w += -Math.sin(k.a) * (18 / len) * dt; k.a += k.w * dt; k.t += dt;
      const hx = ax + Math.sin(k.a) * len, hy = ay - Math.cos(k.a) * len;
      this.pos.set(hx, hy - 2.05, 0);
      this.G.rope(k.a);
      if (this.buffer > 0) {
        this.buffer = 0;
        if (k.a > .36 && k.w > -.25) { this.G.rope(-.12); this.climbTo(V(k.land, groundHeight(k.land, 0), 0), .55, k.done); this.G.stat('rope'); }
        else this.G.say('later');
      }
    }
  }

  update(dt, input) {
    this.moveDir = null;
    this.inv = Math.max(0, this.inv - dt); this.rollCool -= dt; this.hurt = Math.max(0, this.hurt - dt * 2.4); this.flinch.a = Math.max(0, this.flinch.a - dt * 3);
    this.chainT -= dt; this.buffer -= dt; this.land = Math.max(0, this.land - dt * 3.5); this.guardT += dt;
    if (this.mode === 'script') { this.runTask(dt, input); return; }
    if (this.mode === 'down') return;
    const guard = input.guard && this.armed && !this.air && this.roll <= 0 && this.attack <= 0;
    if (guard && !this.guard) this.guardT = 0;
    this.guard = guard;
    this.crouch = input.crouch && !this.air && this.attack <= 0;
    this.stamina = clamp(this.stamina + dt * (this.guard ? 8 : this.attack > 0 ? 6 : 26) * (this.G.skill === 'stamina' ? 1.35 : 1), 0, this.maxStamina);

    const amount = Math.min(1, Math.hypot(input.x, input.z));
    let top = this.crouch ? 2.2 : this.guard ? 2 : this.G.fighting ? 5.2 : input.walk ? 2.4 : 5.6;
    this.sprinting = input.sprint && amount > .5 && !this.crouch && !this.guard && !this.air && this.stamina > 1;
    if (this.sprinting) { top = 9.2; if (this.G.fighting) this.stamina = Math.max(0, this.stamina - dt * 40); }
    if (this.G.calm) top = Math.min(top, 3.2);
    let tx = 0, tz = 0;
    if (amount > .12) { this.moveDir = Math.atan2(input.x, input.z); tx = Math.sin(this.moveDir) * amount * top; tz = Math.cos(this.moveDir) * amount * top; }
    if (this.attack > 0) {
      const s = this.swing, p = 1 - this.attack;
      tx = tz = 0;
      if (p > s.from - .2 && p < s.to) {   // वारासोबत पुढे पाऊल
        const foe = this.G.combat.target(this.pos, this.face, 2);
        if (!foe || Math.hypot(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z) > foe.r + .9) { tx = Math.sin(this.face) * s.step; tz = Math.cos(this.face) * s.step; }
      }
      this.attack -= dt / s.dur;
      if (this.attack <= 0) { this.attack = 0; this.chainT = .38; const q = this.queued; if (q) { this.queued = null; this.attackInput(q); } }
      else if (this.queued && p > .72) { const q = this.queued; this.attack = 0; this.chainT = .4; this.queued = null; this.attackInput(q); }
    }
    if (this.roll > 0) {
      this.roll -= dt / .52; const sp = 8.6 * (.45 + .55 * Math.max(0, this.roll));
      tx = Math.sin(this.face) * sp; tz = Math.cos(this.face) * sp; this.vx = tx; this.vz = tz;
    }
    // घसरगुंडी
    const g = groundHeight(this.pos.x, this.pos.z), ahead = groundHeight(this.pos.x + .5, this.pos.z);
    this.sliding = this.G.slide && !this.air && g - ahead > .18;
    if (this.sliding) { tx = 7.5; tz *= .5; this.moveDir = Math.PI / 2; }
    const accel = this.air ? 5 : 14;
    this.vx = lerp(this.vx, tx, Math.min(1, dt * accel)); this.vz = lerp(this.vz, tz, Math.min(1, dt * accel));
    this.speed = Math.hypot(this.vx, this.vz);
    if (this.attack <= 0 && this.roll <= 0 && !this.guard && this.moveDir != null) this.face += wrap(this.moveDir - this.face) * Math.min(1, dt * 12);
    if (this.guard || (this.G.lock && this.attack <= 0 && this.roll <= 0)) {
      const foe = this.G.lock ?? this.G.combat.target(this.pos, this.face, 7);
      if (foe) this.face += wrap(Math.atan2(foe.pos.x - this.pos.x, foe.pos.z - this.pos.z) - this.face) * Math.min(1, dt * 14);
    }
    move(this.pos, this.vx * dt, this.vz * dt, .36, .65, this.crouch ? 1 : 1.7);

    // उडी, पडणे, कडा पकडून चढणे
    const floor = standY(this.pos.x, this.pos.z, this.pos.y);
    this.coyote = this.air ? this.coyote - dt : .12;
    if (this.buffer > 0 && this.coyote > 0 && !this.crouch) { this.vy = 6.6; this.air = true; this.buffer = 0; this.coyote = 0; this.attack = 0; sfx.jump(); }
    if (this.air) {
      this.vy -= 18 * dt; this.pos.y += this.vy * dt;
      if (this.moveDir != null && this.vy < 3.5) {
        const fx = this.pos.x + Math.sin(this.face) * .75, fz = this.pos.z + Math.cos(this.face) * .75, lip = groundHeight(fx, fz);
        if (lip - this.pos.y > .35 && lip - this.pos.y < 1.7) { this.air = false; this.climbTo(V(fx + Math.sin(this.face) * .2, lip, fz + Math.cos(this.face) * .2), .5); this.G.stat('mantle'); return; }
      }
      if (this.pos.y <= floor && this.vy <= 0) { this.pos.y = floor; this.air = false; this.land = 1; footfall('stone', Math.min(1.2, -this.vy / 8)); this.vy = 0; this.G.stat('jump'); }
    } else if (this.pos.y - floor > .55) { this.air = true; this.vy = 0; }
    else this.pos.y += (floor - this.pos.y) * Math.min(1, dt * 18);

    // वारांची लागण
    if (this.attack > 0) {
      const p = 1 - this.attack, s = this.swing;
      this.h.weaponHolder.updateWorldMatrix(true, false);
      this.head.set(0, .72, 0).applyMatrix4(this.h.weaponHolder.matrixWorld);
      if (p >= s.from && p <= s.to) this.G.combat.sweep(this, this.first ? this.head : this.prevHead, this.head, s);
      this.prevHead.copy(this.head); this.first = false;
    }
  }

  pose(dt, t) {
    const h = this.h, rig = h.rigger;
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.face, 0);
    if (this.mode === 'down') return;
    h.rig.rotation.set(0, 0, 0); h.rig.position.set(0, 0, 0);
    const k = this.task;
    if (this.mode === 'script' && k?.type !== 'walk') {
      const rest = h.rest, H = rest.hips.y;
      if (k.type === 'climb') {
        const push = smooth((k.t - .45) / .3), end = smooth((k.t - .75) / .25);
        animate(rig, { dt, t, speed: 0 });
        rig.hips(V(0, H - .12 * push * (1 - end), 0), .5 * push * (1 - end), 0, 0);
        for (const [s, m] of [['L', 1], ['R', -1]]) {
          rig.arm(s, N(m * .22, 1 - 1.75 * push, .35 + .3 * push).lerp(N(m * .2, -1, 0), end).normalize(), N(m * .05, 1 - 1.2 * push, .5).lerp(N(m * .1, -1, .15), end).normalize(), null, .8);
          const lead = s === 'L' ? push : smooth((k.t - .66) / .3);
          rig.leg(s, V(m * .12, rest.foot_L.y + (.55 * Math.sin(lead * Math.PI) + .12 * (1 - k.t)) , .06 + .25 * Math.sin(lead * Math.PI)), .3 * Math.sin(lead * Math.PI));
        }
      } else {
        const swaying = k.type === 'swing' ? clamp(k.w * .35, -.5, .5) : 0, walk = k.type === 'hang' && this.moving ? Math.sin(this.phase) : 0;
        animate(rig, { dt: 0, t, speed: 0 });
        rig.hips(V(0, H - .03, 0), -swaying * .3, 0, walk * .06);
        rig.turn('spine', .02, 0, 0); rig.turn('neck', -.18, 0, 0); rig.turn('head', -.2, k.type === 'hang' ? -walk * .2 : 0, 0);
        for (const [s, m] of [['L', 1], ['R', -1]]) {
          const reach = walk * m * .22;
          rig.arm(s, N(m * .16 + reach, 1, .24), N(-m * .06 + reach * .4, 1, .1), null, .95);
          rig.leg(s, V(m * .11 + reach * .25, rest.foot_L.y + .06 + .05 * Math.max(0, walk * m), swaying * .5 + .06 + m * swaying * .1), .5);
        }
      }
      h.weaponHolder.visible = false;
      return;
    }
    h.weaponHolder.visible = this.armed && !this.G.calm;
    if (this.roll > 0) {
      tuck(rig, 1 - this.roll);
      const a = (1 - this.roll) * Math.PI * 2, c = .6;
      h.rig.rotation.x = a; h.rig.position.set(0, c - Math.cos(a) * c, -Math.sin(a) * c);
      return;
    }
    const last = rig.phase < .5;
    animate(rig, { dt, t, speed: this.speed / this.root.scale.y, air: this.air, vy: this.vy, land: this.land, attack: this.attack, combo: this.swing?.combo ?? 0, hurt: this.hurt, armed: this.armed && !this.G.calm,
      floor: footSampler(this.root), flinch: this.flinch, stance: this.crouch ? .34 : this.guard ? .07 : this.G.fighting ? .035 : 0, windup: 0, gesture: this.gesture });
    h.weaponHolder.visible = this.armed && !this.G.calm && !this.gesture;   // animate() स्वतः दाखवतो, म्हणून नंतर
    if (this.crouch) { rig.turn('spine', .5, 0, 0); rig.turn('chest', .3, 0, 0); rig.turn('neck', -.35, 0, 0); rig.turn('head', -.3, 0, 0); }
    if (this.guard) {   // गदा आडवी धरून बचाव
      rig.arm('R', N(-.3, -.55, .78), N(.62, .35, .7), N(.95, .22, .1), 1);
      rig.arm('L', N(.3, -.6, .74), N(-.5, .42, .76), null, .9);
    }
    if (this.sliding) rig.turn('spine', -.45, 0, 0);
    if (this.carry) for (const [s, m] of [['L', 1], ['R', -1]]) rig.arm(s, N(m * .35, .15, .45), N(-m * .45, .75, -.1), null, .8);
    if (!this.air && this.speed > .6 && last !== (rig.phase < .5)) footfall(this.pos.y > .5 ? 'stone' : 'grass', Math.min(1, .3 + this.speed * .1));
  }
}

// ---------- शत्रू ----------
const MOVES = {
  revenant: [{ name: 'claw', wind: .62, act: .16, rec: .65, range: 1.75, arc: 1.2, dmg: 9 }],
  brute: [
    { name: 'sweep', wind: .9, act: .22, rec: 1, range: 3.5, arc: 2.3, dmg: 17 },
    { name: 'slam', wind: 1.1, act: .2, rec: 1.45, range: 3.2, arc: 1.1, dmg: 26, unblockable: true },
  ],
  ustaad: [
    { name: 'jab', wind: .72, act: .18, rec: .8, range: 2.3, arc: 1, dmg: 6 },
    { name: 'round', wind: .95, act: .2, rec: 1, range: 2.6, arc: 2.2, dmg: 8 },
  ],
};
const HP = { revenant: 60, brute: 340, ustaad: 150 };
const POISE = { revenant: 48, brute: 130, ustaad: 70 };

function ustaadHuman() {
  const h = makeHuman({ variant: 'strong', skin: '#94603f', pants: '#e2d3b4', pantsBottom: .42, dhoti: true, hair: '#8b8680', hairStyle: 'short', mustache: '#d8d4cc' });
  h.root.scale.setScalar(1.12); h.rigger = new Rig(h);
  const staff = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.025, .025, 1.7, 10), std('#8a5a2c'), 0, .45, 0, staff);
  mesh(new THREE.CapsuleGeometry(.07, .2, 6, 10), std('#c9b28a'), 0, 1.3, 0, staff);
  staff.quaternion.setFromUnitVectors(V(0, 1, 0), h.rigger.grip.R);
  h.attach('hand_R', staff, h.rest.hand_R.clone().addScaledVector(h.rigger.dir.hand_R, .085).toArray());
  return h;
}

export class Foe {
  constructor(G, kind, x, z) {
    this.G = G; this.kind = kind; this.moves = MOVES[kind];
    const h = this.h = kind === 'ustaad' ? ustaadHuman() : makeEnemy(kind === 'brute' ? 'brute' : 'shadow');
    if (kind === 'brute') {   // वनराक्षस: शेवाळलेला, फांद्यांचा मुकुट
      h.root.scale.multiplyScalar(1.22);
      for (const m of h.mats || []) m.color?.multiply(new THREE.Color('#9fbf8a'));
      const bark = std('#4a3421'), moss = std('#3c5a26');
      for (const s of [-1, 1]) {
        const pts = [V(s * .05, 0, 0), V(s * .14, .12, -.02), V(s * .26, .2, .02), V(s * .3, .34, .05)];
        const antler = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .016, 6), bark);
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pts[1], V(s * .15, .27, .02)]), 8, .01, 5), bark, 0, 0, 0, antler);
        h.attach('head', antler, [0, h.V.end.head[1] - .04, .02]); antler.position.set(0, 0, 0); antler.position.copy(V(0, .05, .0));
        const tuft = mesh(new THREE.IcosahedronGeometry(.075, 1), moss); h.attach('chest', tuft, [s * .17, h.rest.uarm_L.y + .05, -.02]); tuft.scale.set(1.2, .7, 1);
      }
    }
    this.root = h.root; this.base = h.root.scale.clone(); G.scene.add(h.root);
    if (kind !== 'ustaad') {   // अंधारातही आकार आणि डोळे दिसावेत
      h.root.traverse((o) => { if (o.isMesh && o.material.emissive && !o.material.userData.lit) { o.material = o.material.clone(); o.material.userData.lit = true; o.material.emissive.set('#3a1650'); o.material.emissiveIntensity = .5; } });
      const glow = new THREE.MeshBasicMaterial({ color: kind === 'brute' ? '#b6ff5a' : '#ff5a3a', toneMapped: false }), e = h.V.eye_L;
      for (const s of [-1, 1]) h.attach('head', mesh(new THREE.SphereGeometry(.016, 8, 6), glow), [s * e[0], e[1], e[2] + .016]);
    }
    this.pos = V(x, groundHeight(x, z), z); this.face = -Math.PI / 2; this.r = kind === 'brute' ? .85 : .45;
    this.hp = this.maxHp = HP[kind]; this.poise = 0; this.maxPoise = POISE[kind];
    this.state = 'rise'; this.t = .9; this.cool = 1 + Math.random(); this.hurt = 0; this.flinch = { x: 0, z: 0, a: 0 }; this.t0 = Math.random() * 9; this.side = Math.random() < .5 ? -1 : 1;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    G.scene.add(this.ring);
    this.root.position.copy(this.pos);
  }
  get open() { return this.state === 'stagger'; }
  get spar() { return this.kind === 'ustaad'; }
  remove() { this.G.scene.remove(this.root, this.ring); }

  damage(dmg, poise, dir, heavy) {
    if (this.state === 'dead' || this.state === 'rise') return false;
    if (this.G.skill === 'force' && heavy) { dmg *= 1.25; poise *= 1.25; }
    this.hp = Math.max(this.spar ? 1 : 0, this.hp - dmg * (this.open ? 1.3 : 1)); this.hurt = 1;
    const c = Math.cos(this.face), s = Math.sin(this.face), x = Math.sin(dir), z = Math.cos(dir);
    this.flinch = { x: x * c - z * s, z: x * s + z * c, a: 1 };
    if (this.hp <= 0) { this.die(dir, heavy ? 7 : 4.5); return true; }
    if (!this.open) this.poise += poise;
    if (this.poise >= this.maxPoise) this.stun(this.kind === 'brute' ? 3.4 : 2.4);
    else if (this.kind !== 'brute' && this.state !== 'strike' && !this.open) { this.state = 'recover'; this.t = heavy ? .7 : .3; this.ring.material.opacity = 0; }
    if (this.kind !== 'brute') move(this.pos, x * (heavy ? .9 : .28), z * (heavy ? .9 : .28), this.r);
    return true;
  }
  stun(sec) { this.state = 'stagger'; this.t = sec; this.poise = this.maxPoise; this.ring.material.opacity = 0; this.G.stat('stagger'); }
  die(dir, power = 5) {
    this.state = 'dead'; this.t = 0; this.hp = 0; this.ring.material.opacity = 0; sfx.kill();
    this.rag = new Ragdoll(this.h.rigger, V(Math.sin(dir) * power, 2.6, Math.cos(dir) * power));
  }
  parried() { this.poise += this.maxPoise * .45; this.state = 'recover'; this.t = 1.1; this.ring.material.opacity = 0; if (this.poise >= this.maxPoise) this.stun(2.6); }

  update(dt) {
    const G = this.G, hero = G.hero;
    this.t0 += dt; this.hurt = Math.max(0, this.hurt - dt * 3); this.flinch.a = Math.max(0, this.flinch.a - dt * 3.2);
    if (this.state === 'dead') {
      this.rag.update(dt); this.t += dt;
      return;
    }
    const dx = hero.pos.x - this.pos.x, dz = hero.pos.z - this.pos.z, d = Math.hypot(dx, dz) || .01, to = Math.atan2(dx, dz);
    let mx = 0, mz = 0, speed = this.kind === 'brute' ? 2.4 : this.kind === 'ustaad' ? 2.2 : 3.3;
    this.t -= dt; this.cool -= dt;
    this.poise = Math.max(0, this.poise - dt * (this.open ? 0 : 6));
    if (this.state === 'rise') { if (this.t <= 0) this.state = 'approach'; }
    else if (this.state === 'approach') {
      this.face += wrap(to - this.face) * Math.min(1, dt * 6);
      const can = this.cool <= 0 && G.combat.attackers() < (this.kind === 'brute' ? 1 : 2);
      const reach = this.move_?.range ?? this.moves[0].range;
      if (can && !this.move_) this.move_ = this.moves[this.kind === 'brute' ? (Math.random() < .42 ? 1 : 0) : Math.random() < .3 && this.moves[1] ? 1 : 0];
      if (can && d < reach * .82) { this.state = 'wind'; this.t = this.move_.wind * (G.assist ? 1.3 : 1); this.total = this.t; }
      else if (!can && d < 4) {   // पाळी येईपर्यंत भोवती फिरणे
        mx = -Math.cos(to) * this.side * speed * .45; mz = Math.sin(to) * this.side * speed * .45;
        if (d < 2.8) { mx -= dx / d * 1.6; mz -= dz / d * 1.6; }
      } else { mx = dx / d * speed; mz = dz / d * speed; }
    } else if (this.state === 'wind') {
      if (this.t > this.total * .3) this.face += wrap(to - this.face) * Math.min(1, dt * 4);
      if (this.t <= 0) { this.state = 'strike'; this.t = this.move_.act; this.landed = false; sfx.swing(); }
    } else if (this.state === 'strike') {
      const m = this.move_;
      mx = Math.sin(this.face) * 2.6; mz = Math.cos(this.face) * 2.6; if (d < this.r + .8) mx = mz = 0;
      if (!this.landed && this.t < m.act * .6) {
        this.landed = true;
        if (m.name === 'slam') { const x = this.pos.x + Math.sin(this.face) * 2.2, z = this.pos.z + Math.cos(this.face) * 2.2; G.quake(x, this.pos.y, z); if (Math.hypot(hero.pos.x - x, hero.pos.z - z) < 1.9 && hero.pos.y - this.pos.y < .7) hero.receive(m.dmg, this.pos, { unblockable: true }); else G.stat('evade'); }
        else if (d < m.range && Math.abs(wrap(to - this.face)) < m.arc / 2 && Math.abs(hero.pos.y - this.pos.y) < 1.6) {
          const res = hero.receive(m.dmg, this.pos, { spar: this.spar });
          if (res === 'parry') this.parried(); else if (res === 'miss') G.stat('evade');
        } else G.stat('evade');
      }
      if (this.t <= 0) { this.state = 'recover'; this.t = m.rec; }
    } else if (this.state === 'recover') {
      if (this.t <= 0) { this.state = 'approach'; this.move_ = null; this.cool = (this.kind === 'brute' ? .7 : 1.1) + Math.random() * 1.2; }
    } else if (this.state === 'stagger') {
      if (this.t <= 0) { this.state = 'approach'; this.poise = 0; this.move_ = null; this.cool = .8; }
    }
    // एकमेकांपासून अंतर
    for (const o of G.combat.foes) {
      if (o === this || o.state === 'dead') continue;
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz) || .01, min = this.r + o.r + .3;
      if (od < min) { mx += ox / od * (min - od) * 5; mz += oz / od * (min - od) * 5; }
    }
    if (d < this.r + .4) { mx -= dx / d * 2; mz -= dz / d * 2; }
    const before = this.pos.clone();
    if (mx || mz) move(this.pos, mx * dt, mz * dt, this.r);
    this.pos.y += (groundHeight(this.pos.x, this.pos.z) - this.pos.y) * Math.min(1, dt * 14);
    const moved = Math.hypot(this.pos.x - before.x, this.pos.z - before.z) / Math.max(dt, 1e-4);
    // दृश्य
    const warn = this.state === 'wind' ? 1 - this.t / this.total : this.state === 'strike' ? 1 : 0;
    const m = this.move_;
    if (warn && m) {
      const slam = m.name === 'slam';
      this.ring.material.color.set(slam ? '#ff3420' : '#ffd35a'); this.ring.material.opacity = .25 + .6 * warn;
      const off = slam ? 2.2 : 0;
      this.ring.position.set(this.pos.x + Math.sin(this.face) * off, this.pos.y + .06, this.pos.z + Math.cos(this.face) * off);
      this.ring.scale.setScalar(slam ? 1.9 : this.r + .35 + (1 - warn) * .9);
    } else if (this.state === 'stagger') {
      this.ring.material.color.set('#ffffff'); this.ring.material.opacity = .5 + .3 * Math.sin(this.t0 * 9);
      this.ring.position.set(this.pos.x, this.pos.y + .06, this.pos.z); this.ring.scale.setScalar(this.r + .4);
    } else this.ring.material.opacity = 0;
    this.root.position.copy(this.pos); this.root.rotation.set(0, this.face, 0);
    this.root.scale.copy(this.base).multiplyScalar(this.state === 'rise' ? .25 + .75 * smooth(1 - this.t / .9) : 1);
    const wind = this.state === 'wind' ? Math.min(1, warn * 1.5) : 0, strike = this.state === 'strike' ? 1 - this.t / m.act : 0;
    animate(this.h.rigger, { dt, t: this.t0, speed: moved / this.base.y, claw: this.kind !== 'ustaad', armed: this.kind === 'ustaad', windup: wind, strike: Math.max(0, strike), hurt: this.hurt, stance: .04, floor: footSampler(this.root), flinch: this.flinch,
      attack: this.kind === 'ustaad' && strike ? 1 - (.3 + .4 * strike) : 0, combo: m?.name === 'round' ? 1 : 0 });
    const rig = this.h.rigger;
    if (this.kind === 'ustaad' && wind) rig.arm('R', N(-.6, .5, -.3), N(.1, .8, .5), N(-.4, .7, -.5), 1);
    if (this.state === 'stagger') { rig.turn('spine', .35 + .06 * Math.sin(this.t0 * 5), 0, .1 * Math.sin(this.t0 * 3)); rig.turn('head', .4, 0, .15 * Math.sin(this.t0 * 4)); }
  }
}

export class Combat {
  constructor(G) { this.G = G; this.foes = []; }
  spawn(kind, x, z) { const f = new Foe(this.G, kind, x, z); this.foes.push(f); this.G.impact(f.pos, '#5a2a8a', 16, 1); return f; }
  alive() { return this.foes.filter((f) => f.state !== 'dead'); }
  attackers() { return this.foes.filter((f) => f.state === 'wind' || f.state === 'strike').length; }
  target(from, face, range) {
    let best, score = 1e9;
    for (const f of this.alive()) {
      const d = Math.hypot(f.pos.x - from.x, f.pos.z - from.z);
      if (d > range + f.r) continue;
      const s = d + Math.abs(wrap(Math.atan2(f.pos.x - from.x, f.pos.z - from.z) - face)) * 1.6;
      if (s < score) { score = s; best = f; }
    }
    return best;
  }
  // शस्त्राच्या टोकाचा मार्ग + वाराचा कमानी भाग; एका वारात प्रत्येकाला एकदाच
  sweep(hero, a, b, swing) {
    const seg = new THREE.Line3(a, b), p = V(), centre = V();
    for (const f of this.alive()) {
      if (hero.hitSet.has(f)) continue;
      const dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz), dir = Math.atan2(dx, dz);
      centre.set(f.pos.x, clamp(b.y, f.pos.y + .2, f.pos.y + 1.6 * f.base.y), f.pos.z);
      const touched = seg.closestPointToPoint(centre, true, p).distanceTo(centre) < f.r + .22;
      const inArc = d < 2.15 + f.r && Math.abs(wrap(dir - hero.face)) < swing.arc / 2 && Math.abs(f.pos.y - hero.pos.y) < 1.5;
      if (!touched && !inArc) continue;
      hero.hitSet.add(f);
      const heavy = swing === SWINGS.heavy || swing.combo === 2;
      if (!f.damage(swing.dmg * (hero.weapon === 'wood' ? .8 : 1), swing.poise, hero.face, heavy)) continue;
      sfx.hit(); this.G.stat(swing === SWINGS.heavy ? 'heavy' : swing.combo === 2 ? 'combo' : 'light');
      this.G.hitstop(heavy ? .12 : .065); this.G.shake(heavy ? .28 : .13);
      this.G.impact(V(f.pos.x - Math.sin(dir) * f.r * .6, centre.y, f.pos.z - Math.cos(dir) * f.r * .6), f.kind === 'ustaad' ? '#e8d6a8' : '#c07cff', heavy ? 20 : 10, 0);
    }
  }
  update(dt) {
    for (const f of this.foes) f.update(dt);
    this.foes = this.foes.filter((f) => !(f.state === 'dead' && f.t > 4 && (f.remove(), true)));
  }
  clear() { for (const f of this.foes) f.remove(); this.foes = []; }
}
