// हालचाल: पायांना inverse kinematics (पाय घसरत नाहीत), हातांना दिशा-आधारित pose, आणि ragdoll.
// पात्राच्या निर्देशांकात: +z पुढे, +x पात्राची डावी बाजू.
import * as THREE from 'three';
import { PARENT } from './human.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const E = new THREE.Euler(), tq = Q(), tq2 = Q();
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const ORDER = Object.keys(PARENT);
const CHILD = { spine: 'chest', chest: 'neck', neck: 'head' };
for (const s of ['L', 'R']) Object.assign(CHILD, { [`clav_${s}`]: `uarm_${s}`, [`uarm_${s}`]: `farm_${s}`, [`farm_${s}`]: `hand_${s}`, [`hand_${s}`]: `fing_${s}`, [`fing_${s}`]: `fingb_${s}`, [`thigh_${s}`]: `shin_${s}`, [`shin_${s}`]: `foot_${s}` });

export class Rig {
  constructor(h) {
    this.h = h; this.W = {}; this.dir = {}; this.len = {};
    for (const n of ORDER) this.W[n] = Q();
    for (const [n, c] of Object.entries(CHILD)) { const d = h.rest[c].clone().sub(h.rest[n]); this.len[n] = d.length(); this.dir[n] = d.normalize(); }
    // मुठीचा अक्ष (शस्त्राची दांडी) आणि बोटे वळण्याचा अक्ष
    this.grip = {}; this.curl = {};
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const palm = V3(-k * 0.75, -0.65, 0).normalize(), axis = V3().crossVectors(this.dir['fing_' + s], palm).normalize();
      this.curl[s] = axis; this.grip[s] = axis.clone().multiplyScalar(axis.z < 0 ? -1 : 1);
    }
    this.phase = 0; this.hipsPos = h.rest.hips.clone();
    this.legLen = this.len.thigh_L + this.len.shin_L;
  }
  set(n, worldQ) { const p = PARENT[n]; this.W[n].copy(worldQ); const b = this.h.bones[n]; if (p) b.quaternion.copy(this.W[p]).invert().multiply(worldQ); else b.quaternion.copy(worldQ); }
  turn(n, x, y, z) { const p = PARENT[n]; tq.setFromEuler(E.set(x, y, z, 'YXZ')); this.set(n, p ? tq2.copy(this.W[p]).multiply(tq) : tq); }
  aim(n, d, restDir = this.dir[n]) {
    const pw = this.W[PARENT[n]], cur = restDir.clone().applyQuaternion(pw);
    this.set(n, Q().setFromUnitVectors(cur, d.clone().normalize()).multiply(pw));
  }
  at(n, from) {   // हाड n च्या सांध्याची जागा (rig निर्देशांक), पालकाच्या जागेवरून
    return this.h.rest[n].clone().sub(this.h.rest[PARENT[n]]).applyQuaternion(this.W[PARENT[n]]).add(from);
  }
  hips(pos, pitch, yaw, roll) { this.h.bones.hips.position.copy(pos); this.hipsPos.copy(pos); this.turn('hips', pitch, yaw, roll); }
  leg(s, ankle, footPitch, footYaw = 0) {
    const t = 'thigh_' + s, sh = 'shin_' + s, H = this.at(t, this.hipsPos), a = this.len[t], b = this.len[sh];
    const to = ankle.clone().sub(H); const d = clamp(to.length(), 0.12, a + b - 0.002); to.normalize();
    const alpha = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const fwd = V3(0, 0, 1).applyQuaternion(this.W.hips);
    const axis = V3().crossVectors(to, fwd).normalize();
    const knee = to.clone().applyAxisAngle(axis, alpha);
    this.aim(t, knee);
    const K = H.addScaledVector(knee, a);
    this.aim(sh, ankle.clone().sub(K));
    this.set('foot_' + s, tq.setFromEuler(E.set(footPitch, footYaw, 0, 'YXZ')));
  }
  arm(s, upper, fore, weapon, curl = 0.35) {
    const c = this.W.chest;
    this.turn('clav_' + s, 0, 0, 0);
    this.aim('uarm_' + s, upper.clone().applyQuaternion(c));
    this.aim('farm_' + s, fore.clone().applyQuaternion(c));
    if (weapon) this.aim('hand_' + s, weapon.clone().applyQuaternion(c), this.grip[s]);
    else this.turn('hand_' + s, 0, 0, 0);
    this.h.bones['fing_' + s].quaternion.setFromAxisAngle(this.curl[s], curl * 1.25);
    this.h.bones['fingb_' + s].quaternion.setFromAxisAngle(this.curl[s], curl * 1.5);
  }
}

// ---------- pose ----------
const P = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? V3(...v).normalize() : v]));
const ATTACK = [
  [P({ u: [-0.45, 0.8, -0.3], f: [-0.05, 0.55, -0.85], w: [0, -0.25, -1], yaw: -0.3, pitch: -0.2, drop: 0.03 }), P({ u: [-0.15, -0.1, 1], f: [0.05, -0.5, 0.85], w: [0, -0.6, 0.8], yaw: 0.25, pitch: 0.45, drop: 0.16 })],
  [P({ u: [-0.9, 0.05, -0.5], f: [-0.85, 0.15, 0.25], w: [-0.7, 0.25, -0.65], yaw: -0.75, pitch: 0, drop: 0.07 }), P({ u: [0.05, -0.05, 1], f: [0.75, 0, 0.65], w: [1, 0, 0.1], yaw: 0.7, pitch: 0.18, drop: 0.12 })],
  [P({ u: [-1, 0.1, -0.2], f: [-1, 0.15, 0.1], w: [-1, 0.2, -0.2], yaw: -0.6, pitch: 0.05, drop: 0.1 }), P({ u: [-1, 0, 0.15], f: [-0.95, 0, 0.35], w: [-1, -0.05, 0.1], yaw: 0.4, pitch: 0.15, drop: 0.14 })],
];
const GUARD = P({ u: [-0.3, -0.95, 0.02], f: [-0.14, -0.82, 0.55], w: [-0.3, -0.45, 0.84], yaw: 0, pitch: 0, drop: 0 });
const mix = (a, b, t) => ({ u: a.u.clone().lerp(b.u, t), f: a.f.clone().lerp(b.f, t), w: a.w.clone().lerp(b.w, t), yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t), drop: lerp(a.drop, b.drop, t) });
function attackPose(p, combo) {   // तयारी → प्रहार → ताण → परत
  const [wind, hit] = ATTACK[combo];
  if (p < 0.34) return mix(GUARD, wind, smooth(p / 0.34));
  if (p < 0.52) return mix(wind, hit, ((p - 0.34) / 0.18) ** 1.6);
  if (p < 0.72) return hit;
  return mix(hit, GUARD, smooth((p - 0.72) / 0.28));
}

// s: {dt, t, speed, air, vy, land, attack(1→0), combo, hurt(0..1), windup(0..1), claw, stance}
export function animate(rig, s) {
  const H = rig.h.rest.hips.y, ankleY = rig.h.rest.foot_L.y, sp = s.speed || 0;
  const move = smooth(sp / 0.8), run = smooth((sp - 2.2) / 3);
  const stride = lerp(1.25, 2.5, run), duty = lerp(0.62, 0.36, run);
  if (!s.air) rig.phase = (rig.phase + (sp * s.dt) / stride) % 1;
  const ph = rig.phase * Math.PI * 2;
  const atk = s.attack > 0 ? attackPose(1 - s.attack, s.combo) : null;
  const spin = atk && s.combo === 2 ? smooth((1 - s.attack - 0.25) / 0.5) * Math.PI * 2 : 0;
  const land = s.land > 0 ? Math.sin(Math.min(1, s.land) * Math.PI) * 0.17 : 0;
  const hurt = s.hurt || 0, wind = s.windup || 0;
  const breathe = Math.sin(s.t * 1.9), shift = Math.sin(s.t * 0.55) * 0.02 * (1 - move);

  const bob = lerp(-Math.cos(ph * 2) * 0.022, Math.abs(Math.sin(ph)) * 0.055 - 0.02, run) * move;
  const drop = (atk?.drop || 0) + land + 0.015 + run * 0.045 + (s.stance || 0);
  const hipYaw = Math.sin(ph) * 0.13 * move + (atk ? atk.yaw * 0.35 : 0) + spin;
  const lean = run * 0.17 + move * 0.04 + (s.accel || 0);
  rig.hips(V3(shift + Math.sin(ph) * 0.018 * move * (1 - run), H + bob - drop, atk ? atk.pitch * 0.14 : 0), lean * 0.5 + wind * -0.1, hipYaw, Math.sin(ph) * 0.045 * move * (1 - run) + shift * 0.8);
  const chYaw = -Math.sin(ph) * (0.16 + 0.1 * run) * move + (atk ? atk.yaw * 0.4 : 0) - wind * 0.25;
  const chPitch = lean * 0.3 + (atk ? atk.pitch * 0.5 : 0) - hurt * 0.3 + breathe * 0.012 - wind * 0.18 + (s.air ? 0.1 : 0);
  rig.turn('spine', chPitch * 0.55, chYaw, 0);
  rig.turn('chest', chPitch * 0.45 + breathe * 0.01, chYaw, 0);
  rig.turn('neck', -chPitch * 0.3 - lean * 0.2, -chYaw * 0.8, 0);
  rig.turn('head', -chPitch * 0.3 - lean * 0.2 - hurt * 0.25 + (atk ? 0 : Math.sin(s.t * 0.7) * 0.02), -chYaw * 0.8 + (move ? 0 : Math.sin(s.t * 0.37) * 0.12), 0);

  // पाय
  const root = Q().setFromEuler(E.set(0, spin, 0));
  for (const [side, k, off] of [['L', 1, 0], ['R', -1, 0.5]]) {
    let x = k * (0.115 + (1 - move) * 0.02 + (s.stance || 0) * 0.8), y = ankleY, z = 0, pitch = 0;
    if (s.air) { y = ankleY + (side === 'L' ? 0.32 : 0.16) + clamp(s.vy * 0.008, -0.05, 0.08); z = side === 'L' ? 0.2 : -0.12; pitch = 0.45; }
    else if (move > 0.02) {
      const u = (rig.phase + off) % 1, S = Math.min(stride * duty, rig.legLen * 1.05);
      if (u < duty) { const q = u / duty; z = S * (0.5 - q); pitch = q > 0.75 ? (q - 0.75) * 2.4 : q < 0.15 ? -(0.15 - q) * 1.6 : 0; y += Math.max(0, pitch) * 0.1; }
      else { const q = (u - duty) / (1 - duty); z = S * (smooth(q) - 0.5); y += Math.sin(q * Math.PI) * lerp(0.1, 0.34, run); pitch = lerp(0.6, -0.25, q) * (0.5 + run); z -= Math.sin(q * Math.PI) * run * 0.12; }
      x = lerp(k * 0.135, x, move); y = lerp(ankleY, y, move); z *= move; pitch *= move;
    } else z = (side === 'L' ? 0.1 : -0.08) * (s.still ? 0.1 : 1 + (atk ? 1.6 : 0) + wind);
    if (atk && move < 0.5 && !s.air) z += (side === 'L' ? 0.16 : -0.14) * Math.max(0, 1 - Math.abs(1 - s.attack - 0.55) * 2.2);
    const a = V3(x, y, z); if (spin) a.applyQuaternion(root);
    rig.leg(side, a, pitch, spin);
  }

  // हात
  const swing = Math.sin(ph) * (0.45 + run * 0.45) * move;
  if (s.claw) {   // शत्रू: पंजे पुढे, वार करताना डोक्यावर
    for (const [side, k] of [['L', 1], ['R', -1]]) {
      const a = s.strike || 0, idle = Math.sin(s.t * 2.3 + k) * 0.05;
      const u = V3(k * 0.45, -0.85, -k * swing * 0.8 + 0.25 + idle).lerp(V3(k * 0.45, 0.85, -0.25), wind).lerp(V3(k * 0.15, -0.3, 0.95), a);
      const f = V3(k * 0.1, -0.55, 0.8 - k * swing * 0.3).lerp(V3(-k * 0.1, 0.8, 0.45), wind).lerp(V3(-k * 0.15, -0.55, 0.8), a);
      rig.arm(side, u.normalize(), f.normalize(), null, 0.3 + wind * 0.3);
    }
    return;
  }
  const bend = 0.15 + run * 0.9;
  if (s.armed) {
    const g = atk || mix(GUARD, P({ u: [-0.25, -0.9, -0.2 + swing], f: [-0.1, -0.45, 0.9], w: [-0.25, 0.1, 0.95], yaw: 0, pitch: 0, drop: 0 }), run * move);
    const u = g.u.clone(), f = g.f.clone(); if (!atk) { u.z += swing * 0.55; f.z += swing * 0.2; f.y += breathe * 0.02; }
    rig.arm('R', u.normalize(), f.normalize(), g.w, 1);
  } else rig.arm('R', V3(-0.16, -1, swing).normalize(), V3(-0.08, -1 + bend * 0.7, swing + bend).normalize(), null);
  const lu = V3(0.17 + (s.air ? 0.45 : 0), -1, -swing).normalize(), lf = V3(0.08, -1 + bend * 0.75, -swing + bend + 0.08).normalize();
  if (atk) { const w = Math.sin(clamp(1 - s.attack, 0, 1) * Math.PI); lu.lerp(V3(0.7, -0.55, s.combo === 0 ? 0.55 : -0.2), w).normalize(); lf.lerp(V3(0.2, -0.2, 0.9), w).normalize(); }
  rig.arm('L', lu, lf, null, 0.45);
}
export function tuck(rig) {   // गुंडाळी
  const H = rig.h.rest.hips.y;
  rig.hips(V3(0, H * 0.72, 0), 0.5, 0, 0); rig.turn('spine', 0.5, 0, 0); rig.turn('chest', 0.45, 0, 0); rig.turn('neck', 0.3, 0, 0); rig.turn('head', 0.25, 0, 0);
  for (const [s, k] of [['L', 1], ['R', -1]]) { rig.leg(s, V3(k * 0.12, H * 0.38, 0.22), 0.3); rig.arm(s, V3(k * 0.3, -0.5, 0.8).normalize(), V3(-k * 0.2, -0.3, 0.9).normalize(), null, 0.8); }
}
export function sit(rig, t) { animate(rig, { dt: 0, t, speed: 0, stance: 0.02 }); }

// ---------- ragdoll (Verlet) ----------
const PTS = ['hips', 'neck', 'head', 'uarm_L', 'farm_L', 'hand_L', 'uarm_R', 'farm_R', 'hand_R', 'thigh_L', 'shin_L', 'foot_L', 'thigh_R', 'shin_R', 'foot_R'];
const LINKS = [['hips', 'neck'], ['neck', 'head'], ['hips', 'head', 0.4], ['uarm_L', 'uarm_R'], ['neck', 'uarm_L'], ['neck', 'uarm_R'], ['hips', 'uarm_L'], ['hips', 'uarm_R'], ['head', 'uarm_L', 0.5], ['head', 'uarm_R', 0.5],
  ['thigh_L', 'thigh_R'], ['hips', 'thigh_L'], ['hips', 'thigh_R'], ['neck', 'thigh_L', 0.6], ['neck', 'thigh_R', 0.6],
  ...['L', 'R'].flatMap((s) => [[`uarm_${s}`, `farm_${s}`], [`farm_${s}`, `hand_${s}`], [`thigh_${s}`, `shin_${s}`], [`shin_${s}`, `foot_${s}`]])];

export class Ragdoll {
  constructor(rig, impulse, ground) {
    const h = rig.h; this.rig = rig; this.ground = ground; this.scale = h.root.scale.x; this.p = {};
    h.root.updateMatrixWorld(true);
    for (const n of PTS) {
      const x = h.bones[n].getWorldPosition(V3());
      const v = impulse.clone().multiplyScalar(n === 'head' || n === 'neck' ? 1.35 : n.startsWith('foot') ? 0.3 : 1);
      v.x += (Math.random() - 0.5) * 1.2; v.y += Math.random() * 1.2; v.z += (Math.random() - 0.5) * 1.2;
      this.p[n] = { x, prev: x.clone().addScaledVector(v, -1 / 60), r: (n === 'head' ? 0.13 : n === 'hips' || n === 'neck' ? 0.14 : 0.07) * this.scale };
    }
    this.links = LINKS.map(([a, b, soft]) => ({ a: this.p[a], b: this.p[b], d: this.p[a].x.distanceTo(this.p[b].x), k: soft ? 0.15 : 1 }));
    h.root.position.set(0, 0, 0); h.root.quaternion.identity(); h.rig.position.set(0, 0, 0); h.rig.rotation.set(0, 0, 0);
    this.acc = 0; this.drive();
  }
  update(dt) {
    this.acc = Math.min(0.1, this.acc + dt);
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      for (const k in this.p) {
        const q = this.p[k], v = q.x.clone().sub(q.prev).multiplyScalar(0.99);
        q.prev.copy(q.x); q.x.add(v); q.x.y -= 18 / 3600;
      }
      for (let i = 0; i < 5; i++) {
        for (const l of this.links) { const d = l.b.x.clone().sub(l.a.x), len = d.length() || 1e-4; d.multiplyScalar(((len - l.d) / len) * 0.5 * l.k); l.a.x.add(d); l.b.x.sub(d); }
        for (const k in this.p) {
          const q = this.p[k], g = this.ground(q.x.x, q.x.z) + q.r;
          if (q.x.y < g) {
            if (g - q.x.y > 0.9) { q.x.x = q.prev.x; q.x.z = q.prev.z; continue; }   // भिंत/जगतीची कड
            q.x.y = g; q.prev.x = lerp(q.prev.x, q.x.x, 0.12); q.prev.z = lerp(q.prev.z, q.x.z, 0.12);   // घर्षण
          }
        }
      }
    }
    this.drive();
  }
  drive() {
    const { rig, p } = this, s = this.scale;
    const L = (n) => p[n].x.clone().divideScalar(s);
    const basis = (right, up) => { const y = up.normalize(), x = right.addScaledVector(y, -right.dot(y)).normalize(), z = V3().crossVectors(x, y); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    const hipsQ = basis(L('thigh_L').sub(L('thigh_R')), L('neck').sub(L('hips')));
    const chestQ = basis(L('uarm_L').sub(L('uarm_R')), L('neck').sub(L('hips')));
    rig.h.bones.hips.position.copy(L('hips')); rig.set('hips', hipsQ);
    rig.set('spine', hipsQ.clone().slerp(chestQ, 0.5)); rig.set('chest', chestQ);
    rig.aim('neck', L('head').sub(L('neck'))); rig.turn('head', 0.15, 0, 0);
    for (const sd of ['L', 'R']) {
      rig.turn('clav_' + sd, 0, 0, 0);
      rig.aim('uarm_' + sd, L('farm_' + sd).sub(L('uarm_' + sd))); rig.aim('farm_' + sd, L('hand_' + sd).sub(L('farm_' + sd))); rig.turn('hand_' + sd, 0, 0, 0);
      rig.aim('thigh_' + sd, L('shin_' + sd).sub(L('thigh_' + sd))); rig.aim('shin_' + sd, L('foot_' + sd).sub(L('shin_' + sd))); rig.turn('foot_' + sd, 0.5, 0, 0);
    }
  }
}
