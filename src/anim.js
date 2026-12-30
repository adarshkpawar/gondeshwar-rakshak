// हालचाल: पायांना inverse kinematics (पाय घसरत नाहीत), हातांना दिशा-आधारित pose, आणि ragdoll.
// पात्राच्या निर्देशांकात: +z पुढे, +x पात्राची डावी बाजू.
import * as THREE from 'three';
import { PARENT } from './human.js';
import { colliders } from './world.js';
import { floorY, standY, pushOut } from './physics.js';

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
    const to = ankle.clone().sub(H); const d = clamp(to.length(), 0.12, (a + b) * 0.998); to.normalize();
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
// लढाई नसताना गदा अंगापासून दूर: उभं असताना खाली टेकलेली, धावताना मागे ओढलेली
const TRAIL_IDLE = P({ u: [-0.34, -0.94, 0.02], f: [-0.22, -0.93, 0.3], w: [-0.3, -0.72, 0.62], yaw: 0, pitch: 0, drop: 0 });
const TRAIL_RUN = P({ u: [-0.5, -0.83, -0.24], f: [-0.42, -0.8, 0.42], w: [-0.42, -0.34, -0.84], yaw: 0, pitch: 0, drop: 0 });
const SPEAR_GUARD = P({ u: [-.35,-.9,-.08], f: [-.08,-.28,.9], w: [-.15,.48,1], yaw:0,pitch:0,drop:0 });
const THRUST = [
  P({ u:[-.4,-.7,-.6], f:[0,.02,1], w:[.2,.08,1], yaw:-.37, pitch:-.05, drop:.08 }),
  P({ u:[-.1,-.15,1], f:[.1,.06,1], w:[.03,.04,1], yaw:.23, pitch:.24, drop:.1 })
];
// Keep the blade moving through contact. The game resolves damage at 47%.
const SWORD_GUARD = P({u:[-.21,-1,.14], f:[-.3,-.48,.83],w:[-.66,.32,.79],yaw:0,pitch:0,drop:0});
const CUT = [
  [P({u:[-.9,.37,-.16],f:[.08,.82,.5],w:[-.64,.75,-.33],yaw:-.46,pitch:-.11,drop:.045}),
   P({u:[-.27,-.09,1],f:[.22,-.08,1],w:[-.12,-.14,1],yaw:.18,pitch:.12,drop:.095})],
  [P({u:[.08,-.72,.65],f:[.94,.02,.75],w:[1,-.42,.04],yaw:.34,pitch:.14,drop:.12}),
   P({u:[-.11,.18,1],f:[-.16,.1,1],w:[-.09,.36,1],yaw:-.03,pitch:.01,drop:.046})],
];
const FOLLOW = [
  P({u:[-.17,-.48,.81],f:[.3,-.76,.72],w:[.42,-.69,.55],yaw:.29,pitch:.32,drop:.16}),
  P({u:[-.79,.2,.75],f:[-.61,.34,.57],w:[-.92,.34,.03],yaw:-.59,pitch:.03,drop:.03})
];
function attackPose(p, combo, guard) {
  const spear = guard === SPEAR_GUARD && combo !== 2;
  const sword = guard === SWORD_GUARD && combo !== 2;
  const [wind, hit] = spear ? THRUST : sword ? CUT[combo] : ATTACK[combo];
  const carry = sword ? FOLLOW[combo] : spear ? {...hit, drop:.147, pitch:.16} : hit;
  // Spherical arcs keep the grip on the outside of the swing.
  const blend = (a,b,t) => {
    const r=mix(a,b,t);
    for(const key of ['u','f','w']) {
      const rotation=Q().setFromUnitVectors(a[key], b[key]);
      r[key].copy(a[key]).applyQuaternion(Q().slerp(rotation,t));
    }
    return r;
  };
  const start=sword ? .22 : spear ? .28 : .32;
  if(p<start)return blend(guard,wind,smooth(p/start));
  if(p<.47)return blend(wind,hit,((p-start)/(.47-start))**1.45);
  if(p<.67)return blend(hit,carry,1-((.67-p)/.2)**2);
  return blend(carry,guard,smooth((p-.67)/.33));
}

// Shoulder and wrist targets in chest space. Solve the elbow on the outside
// of the torso, so a prayer or whisper works with different arm lengths.
function reach(rig,side,target,direction,curl,amount,rest,join=false) {
  const k=side==='L'?1:-1;
  const a=rig.len['uarm_'+side], b=rig.len['farm_'+side];
  const delta=target.sub(rig.h.rest['uarm_'+side]);
  const d=clamp(delta.length(),Math.abs(a-b)+.002,a+b-.001);
  const axis=delta.normalize(), pole=V3(k*.62,-1,.08);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const projection=(a*a+d*d-b*b)/(2*d);
  const elbow=pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-projection*projection))).addScaledVector(axis,projection);
  const fore=axis.multiplyScalar(d).sub(elbow).normalize();
  const upper=elbow.normalize();
  if(rest) {
    upper.lerp(rest.u,1-amount).normalize();
    fore.lerp(rest.f,1-amount).normalize();
  }
  rig.arm(side,upper,fore,null,lerp(.26,curl,amount));
  const hand='hand_'+side;
  const axisHand=fore.lerp(direction.normalize(),amount).normalize().applyQuaternion(rig.W.chest);
  rig.aim(hand,axisHand);
  if(join) {
    // Rotate the wrists until both palm normals face the centre line.
    const normal=V3().crossVectors(rig.curl[side],rig.dir[hand]).applyQuaternion(rig.W[hand]).normalize();
    const inward=V3(-k,0,0).applyQuaternion(rig.W.chest);
    const twist=Math.atan2(axisHand.dot(normal.clone().cross(inward)), normal.dot(inward));
    rig.set(hand,Q().setFromAxisAngle(axisHand,twist*amount).multiply(rig.W[hand]));
  }
}
function gesture(rig,s,amount) {
  const h=rig.h, prayer=s.gesture==='pray', whisper=s.gesture==='whisper';
  const voice=h.root.userData.voiceLevel||0, breath=Math.sin(s.t*2.6);
  const neck=h.rest.neck, scale=neck.y/1.385;
  const beat=Math.sin(s.t*3.8+.5*Math.sin(s.t*1.6));
  const nod=.035*beat+.04*voice;
  rig.turn('chest',amount*(whisper ? .32 : prayer ? .102 : .025)+.01*breath,whisper?-.057*amount:0,0);
  rig.turn('neck',amount*(prayer ? .135 : whisper?-.135:.02)+nod, .037*Math.sin(s.t*1.54),whisper ? .054*amount : 0);
  rig.turn('head',amount*(prayer ? .1 : whisper?-.07:0)+nod*.5, .04*Math.sin(s.t*.96), .023*breath);
  for(const [side,k] of [['L',1],['R',-1]]) {
    const rest={u:V3(k*.14,-1,0),f:V3(k*.10,-1,.28)};
    if(prayer) {
      const target=V3(k*.025,neck.y-.182*scale,.216*scale);
      reach(rig,side,target,V3(-k*.052,1,.065),.015,amount,rest,true);
    } else if(whisper && k===-1) {
      const lip=V3(...h.V.mouth);
      const target=lip.add(V3(-.061,-.086,.04));
      reach(rig,side,target,V3(.21,1,.16),.25,amount,rest);
    } else if(s.gesture==='talk' && k===1) {
      const target=V3(.17+.049*beat,neck.y-.263+.04*beat+.036*voice,.316*scale);
      reach(rig,side,target,V3(-.36,.29+.27*voice,1),.16,amount,rest);
    } else {
      rig.arm(side,rest.u.normalize(),V3(k*.09,-1,.25+breath*.05).normalize(),null,.3);
    }
  }
}

// s: {dt, t, speed, air, vy, land, attack(1→0), combo, hurt(0..1), windup(0..1), claw, stance,
//     floor(x,z)=पायाखालची उंची, moveAng=वेगाची दिशा (चेहऱ्याच्या तुलनेत), bank, skid(0..1), flinch:{x,z,a}}
export function animate(rig, s) {
  const H = rig.h.rest.hips.y, ankleY = rig.h.rest.foot_L.y, sp = s.speed || 0;
  const move = smooth(sp / 0.8), run = smooth((sp - 2.2) / 3);
  const stride = lerp(1.12, 2.5, run), duty = lerp(0.6, 0.36, run), S = Math.min(stride * duty, rig.legLen * 1.05);
  if (!s.air) rig.phase = (rig.phase + (sp * s.dt) / stride) % 1;
  const ph = rig.phase * Math.PI * 2;
  const kind = rig.h.weapon?.id;
  const guard = kind === 'spear' ? SPEAR_GUARD : kind==='sword' ? SWORD_GUARD : GUARD;
  const talking=!!s.gesture;
  rig.gestureWeight=talking?Math.min(1,(rig.gestureWeight||0)+s.dt*3.65):0;
  if(rig.h.weaponHolder)rig.h.weaponHolder.visible=!talking;
  const swingTime=clamp(1-(s.attack||0),0,1);
  const commitment= s.attack>0 ? smooth(swingTime/.46)*(1-smooth((swingTime-.57)/.43)) : 0;
  const atk = s.attack > 0 ? attackPose(1 - s.attack, s.combo, guard) : null;
  const spin = atk && s.combo === 2 ? smooth((1 - s.attack - 0.25) / 0.5) * Math.PI * 2 : 0;
  const land = s.land > 0 ? Math.sin(Math.min(1, s.land) * Math.PI) * 0.17 : 0;
  const hurt = s.hurt || 0, wind = s.windup || 0, skid = s.skid || 0, bank = s.bank || 0, ang = s.moveAng || 0;
  const hit = s.flinch?.a > 0 ? Math.sin(Math.min(1, s.flinch.a) * Math.PI * 0.5) ** 2 : 0, fx = hit ? s.flinch.x * hit : 0, fz = hit ? s.flinch.z * hit : 0;
  const breathe = Math.sin(s.t * 1.9), shift = Math.sin(s.t * 0.55) * 0.02 * (1 - move);

  // पाय: आधी पावलांच्या जागा ठरवा, मग कंबर तेवढी खाली आणा की पाय पोहोचतील
  const root = Q().setFromEuler(E.set(0, spin, 0)), feet = [];
  const lift = (x, z) => Math.max(s.floor(x, z - 0.04), s.floor(x, z + 0.11));
  rig.foot ||= { L: 0, R: 0 };
  for (const [side, k, off] of [['L', 1, 0], ['R', -1, 0.5]]) {
    let x = k * (0.115 + (1 - move) * 0.02 + (s.stance || 0) * 0.8), y = ankleY, z = 0, pitch = 0, ahead = 0, q = 1;
    if (s.air) { y = ankleY + (side === 'L' ? 0.32 : 0.16) + clamp(s.vy * 0.008, -0.05, 0.08); z = side === 'L' ? 0.2 : -0.12; pitch = 0.45; }
    else if (move > 0.02) {
      const u = (rig.phase + off) % 1, toe = lerp(0.1, 0.2, run), back = run * 0.08;
      if (u < duty) { const t = u / duty; z = S * (0.5 - t) - back; pitch = t > 0.75 ? (t - 0.75) * 2.4 : t < 0.15 ? -(0.15 - t) * 1.6 : 0; y += Math.max(0, pitch) * toe; }
      else {
        q = (u - duty) / (1 - duty); const arc = Math.sin(q * Math.PI);
        z = S * (smooth(q) - 0.5) - back - arc * run * 0.12; y += arc * lerp(0.1, 0.32, run) + (1 - q) ** 2 * 0.6 * toe; pitch = lerp(0.6, -0.24, q) + arc * run * 0.4;
        ahead = (1 - q) * (1 - duty) * stride + S * 0.5;
      }
      x = lerp(k * 0.135, x, move); y = lerp(ankleY, y, move); z *= move; pitch *= move;
      const along = z; x += Math.sin(ang) * along * 0.6; z = Math.cos(ang) * along;   // मागे/बाजूला सरकताना पावले त्याच दिशेने
    } else z = (side === 'L' ? 0.1 : -0.08) * (s.still ? 0.1 : 1 + 1.24*commitment + wind);
    if(atk && move<.5 && !s.air) {
      z+=(side==='L'?(kind==='spear' ? .208 : .124):-.045)*commitment;
      x+=k*.041*commitment;
      y+=Math.abs(Math.sin(commitment*Math.PI))*(side==='L' ? .046 : .012);
    }
    if (skid && !s.air) { x = lerp(x, k * 0.19, skid); y = lerp(y, ankleY, skid); z = lerp(z, side === 'L' ? 0.4 : -0.16, skid); pitch = lerp(pitch, side === 'L' ? -0.3 : 0.15, skid); }
    const a = V3(x, y, z); if (spin) a.applyQuaternion(root);
    let want = 0;
    if (s.floor && !s.air) {
      want = lift(a.x, a.z);
      if (ahead) want = Math.max(want, lerp(want, lift(a.x + Math.sin(ang) * ahead, a.z + Math.cos(ang) * ahead), smooth(q * 1.4)));
    }
    rig.foot[side] += (want - rig.foot[side]) * Math.min(1, s.dt * (s.air ? 8 : 26));
    a.y += rig.foot[side];
    feet.push([side, a, pitch]);
  }

  const bob = lerp(-Math.cos(ph * 2) * 0.018, Math.abs(Math.sin(ph)) * 0.05 - 0.02, run) * move;
  const slam = smooth(s.strike||0);
  const drop = .153*slam + (atk?.drop || 0) + land + 0.015 + run * 0.045 + (s.stance || 0) + skid * 0.1 + hit * 0.035;
  const hipYaw = Math.sin(ph) * 0.13 * move + (atk ? atk.yaw * 0.35 : 0) + spin;
  const drive=commitment*(kind==='spear' ? .143 : .083);
  const lean = (run * 0.17 + move * 0.04) * Math.cos(ang) + (s.accel || 0) - skid * 0.28;
  rig.hips(V3(shift + Math.sin(ph) * 0.018 * move * (1 - run) + fx * 0.07, H + bob - drop, drive + fz * 0.08), lean * 0.5 + wind * -0.1 + fz * 0.12, hipYaw, Math.sin(ph) * 0.045 * move * (1 - run) + shift * 0.8 - bank - fx * 0.1);
  if (!s.air) {
    let need = 0;
    for (const [side, a] of feet) {
      const t = 'thigh_' + side, J = rig.at(t, rig.hipsPos), L = (rig.len[t] + rig.len['shin_' + side]) * 0.996;
      const d = J.y - a.y - Math.sqrt(Math.max(0.03, L * L - (a.x - J.x) ** 2 - (a.z - J.z) ** 2));
      need = Math.max(need, d > 0.02 ? d : d < -0.02 ? 0 : (d + 0.02) ** 2 / 0.08);
    }
    need = Math.min(need, 0.34); rig.h.bones.hips.position.y -= need; rig.hipsPos.y -= need;
  }
  const chYaw = -Math.sin(ph) * (0.16 + 0.1 * run) * move + (atk ? atk.yaw * 0.4 : 0) - wind * 0.25;
  const chPitch = .45*slam + lean * 0.3 + (atk ? atk.pitch * 0.5 : 0) - hurt * 0.12 + breathe * 0.012 - wind * 0.18 + (s.air ? 0.1 : 0) + fz * 0.55;
  const roll = -fx*.34 - bank*.4 + hurt*.12 - slam*.084;
  rig.turn('spine', chPitch * 0.55, chYaw, roll);
  rig.turn('chest', chPitch * 0.45 + breathe * 0.01, chYaw, roll);
  rig.turn('neck', -chPitch * 0.3 - lean * 0.2, -chYaw * 0.8, -roll * 0.6);
  rig.turn('head', -chPitch * 0.3 - lean * 0.2 - hurt * 0.15 - fz * 0.25 + (atk ? 0 : Math.sin(s.t * 0.7) * 0.02), -chYaw * 0.8 + (move ? 0 : Math.sin(s.t * 0.37) * 0.12), fx * 0.25);
  for (const [side, a, pitch] of feet) rig.leg(side, a, pitch, spin);

  if(talking){gesture(rig,s,smooth(rig.gestureWeight));return}

  // हात
  const swing = Math.sin(ph) * (0.45 + run * 0.45) * move * (1 - skid);
  if (s.claw) {   // शत्रू: पंजे पुढे, वार करताना डोक्यावर
    for (const [side, k] of [['L', 1], ['R', -1]]) {
      const a = s.strike || 0, idle = Math.sin(s.t * 2.3 + k) * 0.05;
      const u = V3(k * (0.45 + hit * 0.6), -0.85 + hit * 0.5, -k * swing * 0.8 + 0.25 + idle - fz * 0.6).lerp(V3(k * 0.45, 0.85, -0.25), wind).lerp(V3(k * 0.15, -0.3, 0.95), a);
      const f = V3(k * 0.1, -0.55, 0.8 - k * swing * 0.3).lerp(V3(-k * 0.1, 0.8, 0.45), wind).lerp(V3(-k * 0.15, -0.55, 0.8), a);
      rig.arm(side, u.normalize(), f.normalize(), null, 0.3 + wind * 0.3);
    }
    return;
  }
  const bend = 0.15 + run * 0.9, out = skid + hit;
  if (s.armed) {
    const g = atk || mix(guard, P({ u: [-0.25, -0.9, -0.2 + swing], f: [-0.1, -0.45, 0.9], w: [-0.25, 0.1, 0.95], yaw: 0, pitch: 0, drop: 0 }), run * move);
    const held = s.trail && !atk ? mix(TRAIL_IDLE, TRAIL_RUN, clamp(run * move * 1.4 + move * 0.35, 0, 1)) : g;
    const u = held.u.clone(), f = held.f.clone(); if (!atk) { u.z += swing * (s.trail ? 0.2 : 0.55) - fz * 0.4; u.x -= out * 0.35; f.z += swing * (s.trail ? 0.08 : 0.2); f.y += breathe * 0.02; }
    rig.arm('R', u.normalize(), f.normalize(), held.w, 1);
  } else rig.arm('R', V3(-0.16 - out * 0.6, -1 + out * 0.4, swing - fz * 0.5).normalize(), V3(-0.08 - out * 0.3, -1 + bend * 0.7, swing + bend).normalize(), null);
  const lu = V3(0.17 + (s.air ? 0.45 : 0) + out * 0.65, -1 + out * 0.4, -swing - fz * 0.5).normalize(), lf = V3(0.08 + out * 0.3, -1 + bend * 0.75, -swing + bend + 0.08).normalize();
  if (atk) { const w = Math.sin(clamp(1 - s.attack, 0, 1) * Math.PI); lu.lerp(V3(0.7, -0.55, s.combo === 0 ? 0.55 : -0.2), w).normalize(); lf.lerp(V3(0.2, -0.2, 0.9), w).normalize(); }
  rig.arm('L', lu, lf, null, 0.45);
}
export function tuck(rig,progress=.5) {   // गुंडाळी
  const H = rig.h.rest.hips.y;
  const fold = smooth(progress/.22)*(1-smooth((progress-.76)/.24));
  const twist = Math.sin(progress*Math.PI*2);
  if (rig.h.weaponHolder) rig.h.weaponHolder.visible=false;
  rig.hips(V3(-.044*fold,H*(.91-.19*fold),.03*twist),.21+.29*fold,.14*twist,.09*fold);
  rig.turn('spine',.14+.36*fold,-.4*twist,.115*fold);
  rig.turn('chest',.12+.33*fold,0,0);
  rig.turn('neck',.3*fold,0,.14*fold);
  rig.turn('head',.26*fold,0,0);
  for (const [s,k] of [['L',1],['R',-1]]) {
    rig.leg(s,V3(k*.12,.07+H*.3*fold,.22*fold+k*.19*twist),.39*fold);
    rig.arm(s,V3(k*.34,-.8+.35*fold,.86).normalize(),V3(-k*.56,.14-.44*fold,.87).normalize(),null,.68);
  }
}
export function sit(rig, t) { animate(rig, { dt: 0, t, speed: 0, stance: 0.02 }); }

// ---------- ragdoll (Verlet): सांध्यांच्या मर्यादा, भिंती/पायऱ्यांशी टक्कर, शेवटी शांत पडणे ----------
const PTS = ['hips', 'neck', 'head', 'uarm_L', 'farm_L', 'hand_L', 'uarm_R', 'farm_R', 'hand_R', 'thigh_L', 'shin_L', 'foot_L', 'thigh_R', 'shin_R', 'foot_R'];
const LINKS = [['hips', 'neck'], ['neck', 'head'], ['uarm_L', 'uarm_R'], ['neck', 'uarm_L'], ['neck', 'uarm_R'], ['hips', 'uarm_L'], ['hips', 'uarm_R'], ['head', 'uarm_L', 0.3], ['head', 'uarm_R', 0.3],
  ['thigh_L', 'thigh_R'], ['hips', 'thigh_L'], ['hips', 'thigh_R'], ['neck', 'thigh_L', 0.6], ['neck', 'thigh_R', 0.6],
  ...['L', 'R'].flatMap((s) => [[`uarm_${s}`, `farm_${s}`], [`farm_${s}`, `hand_${s}`], [`thigh_${s}`, `shin_${s}`], [`shin_${s}`, `foot_${s}`]])];
const tv = V3(), tu = V3(), tl = V3(), tf = V3();

export class Ragdoll {
  constructor(rig, impulse) {
    const h = rig.h; this.rig = rig; this.scale = h.root.scale.clone(); this.p = {};
    const k = this.scale.x;
    h.root.updateMatrixWorld(true);
    for (const n of PTS) {
      const x = h.bones[n].getWorldPosition(V3());
      const v = impulse.clone().multiplyScalar(n === 'head' || n === 'neck' ? 1.35 : n.startsWith('foot') ? 0.3 : 1);
      v.x += (Math.random() - 0.5) * 1.2; v.y += Math.random() * 1.2; v.z += (Math.random() - 0.5) * 1.2;
      this.p[n] = { x, prev: x.clone().addScaledVector(v, -1 / 60), r: (n === 'head' ? 0.13 : n === 'hips' || n === 'neck' ? 0.14 : 0.07) * k };
    }
    const d = (a, b) => this.p[a].x.distanceTo(this.p[b].x), P = this.p;
    this.links = LINKS.map(([a, b, soft]) => ({ a: P[a], b: P[b], d: d(a, b), k: soft || 1 }));
    // मर्यादा: [a, b, किमान अंतर, कमाल अंतर] — अवयव अनैसर्गिक दुमडू नयेत
    const torso = d('hips', 'neck') + d('neck', 'head'), leg = d('thigh_L', 'shin_L') + d('shin_L', 'foot_L'), arm = d('uarm_L', 'farm_L') + d('farm_L', 'hand_L');
    this.limits = [['hips', 'head', torso * 0.86], ['shin_L', 'shin_R', 0.17 * k, leg * 0.8], ['foot_L', 'foot_R', 0.16 * k, leg * 0.95], ['head', 'shin_L', torso * 0.75], ['head', 'shin_R', torso * 0.75]];
    for (const s of ['L', 'R']) this.limits.push([`uarm_${s}`, `hand_${s}`, arm * 0.45], [`thigh_${s}`, `foot_${s}`, leg * 0.45], ['neck', `shin_${s}`, torso * 0.8], ['head', `hand_${s}`, 0.14 * k]);
    this.limits = this.limits.map(([a, b, min, max]) => ({ a: P[a], b: P[b], min, max: max || 1e3 }));
    h.root.quaternion.identity(); h.rig.position.set(0, 0, 0); h.rig.rotation.set(0, 0, 0);
    this.acc = 0; this.age = 0; this.still = 0; this.asleep = false; this.drive();
  }
  kick(imp) {
    this.asleep = false; this.still = 0;
    for (const k in this.p) this.p[k].prev.addScaledVector(imp, -(k === 'neck' || k === 'head' ? 1.3 : 0.8) / 60);
  }
  solve(a, b, want, k) {   // दोन बिंदूंमधील अंतर want कडे
    const d = tv.copy(b.x).sub(a.x), len = d.length() || 1e-4;
    d.multiplyScalar(((len - want) / len) * 0.5 * k); a.x.add(d); b.x.sub(d);
  }
  // सांधा mid रेषेच्या योग्य बाजूलाच वाकावा (गुडघा पुढे, कोपर मागे)
  hinge(a, mid, b, dir, sign, min) {
    const bend = (tv.copy(a.x).add(b.x).multiplyScalar(-0.5).add(mid.x)).dot(dir) * sign;
    if (bend >= min) return;
    const c = (min - bend) * sign * 0.35;
    mid.x.addScaledVector(dir, c); a.x.addScaledVector(dir, -c * 0.5); b.x.addScaledVector(dir, -c * 0.5);
    mid.prev.addScaledVector(dir, c * 0.8); a.prev.addScaledVector(dir, -c * 0.4); b.prev.addScaledVector(dir, -c * 0.4);
  }
  joints() {
    const P = this.p, k = this.scale.x;
    const up = tu.copy(P.neck.x).sub(P.hips.x).normalize(), left = tl.copy(P.thigh_L.x).sub(P.thigh_R.x);
    left.addScaledVector(up, -left.dot(up)).normalize();
    const fwd = tf.crossVectors(left, up);
    for (const s of ['L', 'R']) {
      this.hinge(P['thigh_' + s], P['shin_' + s], P['foot_' + s], fwd, 1, 0.025 * k);
      this.hinge(P['uarm_' + s], P['farm_' + s], P['hand_' + s], fwd, -1, -0.04 * k);
      for (const n of ['farm_' + s, 'hand_' + s]) {   // हात धडात शिरू नयेत
        const q = P[n], len = P.hips.x.distanceTo(P.neck.x), t = clamp(tv.copy(q.x).sub(P.hips.x).dot(up), 0, len);
        tv.copy(q.x).sub(P.hips.x).addScaledVector(up, -t); const d = tv.length(), min = 0.15 * k;
        if (d < min && d > 1e-4) q.x.addScaledVector(tv, (min - d) / d * 0.5);
      }
    }
  }
  collide(q, near) {
    const v = q.x, r = q.r;
    for (const c of near) {
      if (v.x <= c.x1 - r || v.x >= c.x2 + r || v.z <= c.z1 - r || v.z >= c.z2 + r || v.y >= c.y2 + r || v.y <= c.y1 - r) continue;
      const top = c.y2 + r - v.y, l = v.x - c.x1 + r, rt = c.x2 + r - v.x, n = v.z - c.z1 + r, f = c.z2 + r - v.z, m = Math.min(l, rt, n, f);
      if (q.prev.y >= c.y2 || top < m) { v.y += top; q.prev.x += (v.x - q.prev.x) * 0.15; q.prev.z += (v.z - q.prev.z) * 0.15; }
      else if (m === l) { v.x -= l; q.prev.x = v.x; } else if (m === rt) { v.x += rt; q.prev.x = v.x; } else if (m === n) { v.z -= n; q.prev.z = v.z; } else { v.z += f; q.prev.z = v.z; }
    }
    const g = floorY(v.x, v.z) + r;
    if (v.y < g) {
      if (g - v.y > r + 0.35) { v.x = q.prev.x; v.z = q.prev.z; return; }   // भिंत/जगतीची कड
      v.y = g; q.prev.x += (v.x - q.prev.x) * 0.14; q.prev.z += (v.z - q.prev.z) * 0.14;   // घर्षण
    }
  }
  update(dt) {
    if (this.asleep) return;
    this.acc = Math.min(0.1, this.acc + dt);
    const h = this.p.hips.x, near = colliders.filter((c) => c.x1 < h.x + 2.5 && c.x2 > h.x - 2.5 && c.z1 < h.z + 2.5 && c.z2 > h.z - 2.5);
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60; this.age += 1 / 60;
      let fast = 0;
      for (const k in this.p) {
        const q = this.p[k], v = tv.copy(q.x).sub(q.prev).multiplyScalar(0.985);
        if (v.lengthSq() > 0.09) v.setLength(0.3);
        fast = Math.max(fast, v.lengthSq()); q.prev.copy(q.x); q.x.add(v); q.x.y -= 18 / 3600;
      }
      for (let i = 0; i < 5; i++) {
        for (const l of this.links) this.solve(l.a, l.b, l.d, l.k);
        for (const l of this.limits) { const d = l.a.x.distanceTo(l.b.x); if (d < l.min) this.solve(l.a, l.b, l.min, 0.3); else if (d > l.max) this.solve(l.a, l.b, l.max, 0.3); }
        if (i % 2 === 0) this.joints();
        for (const k in this.p) this.collide(this.p[k], near);
      }
      this.still = fast < 0.000025 ? this.still + 1 : 0;
      if (this.still > 35 || this.age > 7) { this.asleep = true; break; }
    }
    this.drive();
  }
  drive() {
    const { rig, p } = this, s = this.scale;
    const o = rig.h.root.position.set(p.hips.x.x, floorY(p.hips.x.x, p.hips.x.z), p.hips.x.z);   // root शरीराखालीच राहते
    const L = (n) => p[n].x.clone().sub(o).divide(s);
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

// ---------- जोरदार फटका: खाली पडणे (ragdoll) आणि पुन्हा उठणे ----------
const capture = (rig) => ({ hips: rig.h.bones.hips.position.clone(), q: ORDER.map((n) => rig.h.bones[n].quaternion.clone()) });
function blend(rig, a, b, w) {
  ORDER.forEach((n, i) => rig.h.bones[n].quaternion.slerpQuaternions(a.q[i], b.q[i], w));
  rig.h.bones.hips.position.lerpVectors(a.hips, b.hips, w);
}
function kneel(rig) {
  const H = rig.h.rest.hips.y, y = rig.h.rest.foot_L.y;
  rig.hips(V3(0, H * 0.56, -0.05), 0.45, 0, 0); rig.turn('spine', 0.25, 0, 0); rig.turn('chest', 0.2, 0, 0); rig.turn('neck', -0.2, 0, 0); rig.turn('head', -0.3, 0, 0);
  rig.leg('L', V3(0.18, y, 0.3), 0); rig.leg('R', V3(-0.15, y + 0.07, -0.36), 1.1);
  rig.arm('L', V3(0.25, -0.9, 0.4).normalize(), V3(0, -0.8, 0.6).normalize(), null); rig.arm('R', V3(-0.3, -0.95, 0.15).normalize(), V3(-0.05, -0.7, 0.7).normalize(), null);
}
const RISE = 0.8;
export class Knockdown {
  constructor(rig, impulse, lie = 0.8) { this.rig = rig; this.rag = new Ragdoll(rig, impulse); this.lie = lie; this.t = this.lain = 0; this.rise = -1; }
  get down() { return this.rise < 0; }          // अजून जमिनीवर (ragdoll) आहे
  get center() { return this.rag.p.hips.x; }
  get done() { return this.rise >= RISE; }
  // जमिनीवर असताना true; उठायची वेळ झाली की root ला शरीराखाली ठेवते (pos = पायांची जागा)
  update(dt, pos) {
    this.t += dt;
    if (!this.down) { this.rise += dt; return false; }
    this.rag.update(dt);
    const P = this.rag.p, h = P.hips.x;
    pos.x = h.x; pos.z = h.z; pos.y = floorY(h.x, h.z);
    if (h.y - pos.y < 0.45) this.lain += dt;            // जमिनीवर टेकल्यापासून मोजा
    if (this.lain < this.lie && this.t < this.lie + 2) return true;
    const root = this.rig.h.root, s = this.rag.scale, b = this.rig.h.bones.hips;
    const yaw = Math.atan2(h.x - P.head.x.x, h.z - P.head.x.z), inv = Q().setFromEuler(E.set(0, -yaw, 0));
    pushOut(pos, 0.35); pos.y = standY(pos.x, pos.z, pos.y);
    root.position.copy(pos); root.rotation.set(0, yaw, 0);
    b.position.copy(h).sub(pos).applyQuaternion(inv).divide(s); b.quaternion.premultiply(inv);
    this.from = capture(this.rig); this.rise = 0; this.yaw = yaw;
    return false;
  }
  // animate() नंतर बोलवा: पडलेल्या स्थितीतून गुडघ्यावर, मग उभे
  apply() {
    if (this.down || this.done) return;
    const stand = capture(this.rig); kneel(this.rig); const mid = capture(this.rig), k = this.rise / RISE;
    if (k < 0.55) blend(this.rig, this.from, mid, smooth(k / 0.55)); else blend(this.rig, mid, stand, smooth((k - 0.55) / 0.45));
  }
}
