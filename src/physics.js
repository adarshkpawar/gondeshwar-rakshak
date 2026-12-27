// छोटे physics: पात्रांची टक्कर (वर्तुळ/capsule वि. भिंती), पायऱ्या, गुरुत्व, लाथाडले जाणारे माठ, दगडी तुकडे, झुलणाऱ्या घंटा, धूळ.
import * as THREE from 'three';
import { PLAT, STAIRS, groundHeight, colliders } from './world.js';

// ---------- जमीन आणि टक्कर ----------
export const STEP = 0.45;   // एवढ्या उंचीपर्यंतचा अडथळा पाऊल टाकून चढता येतो
const clamp = THREE.MathUtils.clamp;
const EDGE = 0.45;          // जगतीचे थर बाहेर आलेले आहेत; खालून चालताना त्यात शिरू नये

function onStairs(x, z) {
  for (const s of STAIRS) if (x >= s.x1 && x <= s.x2 && z >= s.z1 && z <= s.z2) return s;
  return null;
}
// दिसणारी पायरी (पाऊल ठेवण्यासाठी): groundHeight हा सरळ उतार आहे, ही त्याची पायऱ्यांची आवृत्ती
export function floorY(x, z) {
  const g = groundHeight(x, z), s = g > 0 && g < PLAT.h && onStairs(x, z);
  if (!s) return g;
  const n = s.steps || 10;
  return (Math.ceil((g / PLAT.h) * n - 1e-4) * PLAT.h) / n;
}
// शरीराचा तळ: पायऱ्यांवर गुळगुळीत उतार, आणि लहान अडथळ्यावर (STEP पर्यंत) चढणे
export function standY(x, z, y) {
  let g = groundHeight(x, z);
  if (g > 0 && g < PLAT.h && onStairs(x, z)) g = Math.min(PLAT.h, g + 0.09);
  for (const c of colliders) if (c.y2 > g && c.y2 <= y + STEP && x > c.x1 && x < c.x2 && z > c.z1 && z < c.z2) g = c.y2;
  return g;
}
// वर्तुळाला अडथळ्यांबाहेर ढकलणे — कोपरे व खांबांवर सरकत जाते
export function pushOut(pos, r, height = 1.7) {
  let hit = false;
  for (let it = 0; it < 3; it++) {
    let again = false;
    for (const c of colliders) {
      if (pos.y + STEP >= c.y2 || pos.y + height <= c.y1) continue;
      if (pos.x <= c.x1 - r || pos.x >= c.x2 + r || pos.z <= c.z1 - r || pos.z >= c.z2 + r) continue;
      const dx = pos.x - clamp(pos.x, c.x1, c.x2), dz = pos.z - clamp(pos.z, c.z1, c.z2), d2 = dx * dx + dz * dz;
      if (d2 >= r * r - 1e-9) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; }
      else {   // केंद्र आत: सर्वात जवळच्या बाजूने बाहेर
        const l = pos.x - c.x1 + r, rt = c.x2 - pos.x + r, n = pos.z - c.z1 + r, f = c.z2 - pos.z + r, m = Math.min(l, rt, n, f);
        if (m === l) pos.x -= l; else if (m === rt) pos.x += rt; else if (m === n) pos.z -= n; else pos.z += f;
      }
      hit = again = true;
    }
    if (!again) break;
  }
  return hit;
}
// जवळची उंच कड (जगतीची बाजू) कोणत्या दिशेला: तिच्यापासून दूर जाणारा सदिश, नसेल तर null
export function ledge(x, z, y, climb) {
  if (onStairs(x, z)) return null;
  let nx = 0, nz = 0;
  if (groundHeight(x + EDGE, z) - y >= climb) nx -= 1;
  if (groundHeight(x - EDGE, z) - y >= climb) nx += 1;
  if (groundHeight(x, z + EDGE) - y >= climb) nz -= 1;
  if (groundHeight(x, z - EDGE) - y >= climb) nz += 1;
  return nx || nz ? { x: nx, z: nz } : null;
}
export function move(pos, dx, dz, r, climb = 0.65) {
  const ox = pos.x, oz = pos.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(0.08, r * 0.5)));
  for (let i = 0; i < n; i++) {
    const px = pos.x, pz = pos.z, was = ledge(px, pz, pos.y, climb);
    const ok = () => groundHeight(pos.x, pos.z) - pos.y < climb && (was || !ledge(pos.x, pos.z, pos.y, climb));
    pos.x += dx / n; pos.z += dz / n;
    pushOut(pos, r);
    if (!ok()) {   // कडेलगत सरकणे: एकेक अक्ष वेगळा
      const tz = pos.z; pos.z = pz;
      if (!ok()) { pos.x = px; pos.z = tz; if (!ok()) pos.z = pz; }
    }
  }
  const far = Math.hypot(pos.x, pos.z); if (far > 55) { pos.x *= 55 / far; pos.z *= 55 / far; }
  return Math.hypot(pos.x - ox, pos.z - oz) > 1e-4;
}
// पात्राच्या निर्देशांकातील बिंदूखालील पायरी (पायांच्या IK साठी, rig मापात)
export function footSampler(root) {
  return (lx, lz) => {
    const s = root.scale, a = root.rotation.y, c = Math.cos(a), n = Math.sin(a), p = root.position;
    const x = p.x + lx * s.x * c + lz * s.z * n, z = p.z - lx * s.x * n + lz * s.z * c;
    const d = floorY(x, z) - p.y;
    return Math.abs(d) > 0.55 ? 0 : d / s.y;   // जगतीच्या कडेवर पाय खाली लोंबकळू नये
  };
}

// ---------- वस्तू ----------
export class Physics {
  constructor(scene) {
    this.scene = scene; this.bits = []; this.pots = []; this.dust = []; this.bells = [];
    this.clay = new THREE.MeshStandardMaterial({ color: '#a4502a', roughness: 0.85, side: THREE.DoubleSide });
    this.stone = new THREE.MeshStandardMaterial({ color: '#57483e', roughness: 1, flatShading: true });
    const prof = [[0.001, 0], [0.17, 0.02], [0.3, 0.14], [0.33, 0.27], [0.27, 0.42], [0.14, 0.5], [0.13, 0.56], [0.19, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
    this.potGeo = new THREE.LatheGeometry(prof, 20).translate(0, -0.27, 0);   // मध्याभोवती कलंडावे
    this.shard = [...Array(5)].map((_, i) => new THREE.SphereGeometry(0.3, 4, 3, i, 1.1, 0.9, 1.0).translate(0, 0, 0).center());
    this.rock = new THREE.DodecahedronGeometry(0.13, 0);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(210,195,170,.75)'); gr.addColorStop(1, 'rgba(210,195,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.dustTex = new THREE.CanvasTexture(c);
    // मुखमंडपांच्या प्रवेशातील पितळी घंटा: [x, z, तुळईची उंची]
    for (const [x, z] of [[9.3, 0], [2, 7.3], [2, -7.3]]) this.addBell(x, z, PLAT.h + 3.6);
  }
  addBell(x, z, top, bottom = PLAT.h + 2.12) {
    const brass = this.brass ||= new THREE.MeshStandardMaterial({ color: '#c7922e', metalness: 0.9, roughness: 0.34, side: THREE.DoubleSide });
    const g = new THREE.Group(), L = top - bottom; g.position.set(x, top, z);
    const part = (geo, y) => { const m = new THREE.Mesh(geo, brass); m.position.y = y; m.castShadow = true; g.add(m); };
    part(new THREE.CylinderGeometry(0.014, 0.014, L - 0.34, 5), -(L - 0.34) / 2);   // साखळी
    part(new THREE.LatheGeometry([[0.001, 0.34], [0.07, 0.33], [0.11, 0.27], [0.125, 0.16], [0.15, 0.06], [0.2, 0.01], [0.19, 0], [0.155, 0.02]].map(([r, h]) => new THREE.Vector2(r, h)), 18), -L);
    part(new THREE.SphereGeometry(0.045, 8, 6), -L + 0.01);                          // लोलक
    this.scene.add(g); this.bells.push({ g, x, z, L, top, ax: 0, az: 0, vx: 0, vz: 0, quiet: 0 });
  }
  hitBell(b, vx, vz) {
    b.vx += vx / b.L; b.vz += vz / b.L;
    if (b.quiet <= 0 && Math.hypot(vx, vz) > 0.7) { b.quiet = 0.55; return true; }
    return false;
  }
  resetPots() {
    for (const p of this.pots) this.scene.remove(p.mesh);
    this.pots = [];
    for (const [x, z] of [[17.6, 8], [17.6, 9], [-17.3, 4], [-17.3, -4], [-16.8, -5], [8, 13], [8.9, 13], [-8, 13], [-8, -13], [9, -13], [17.6, -7], [6.5, 6.4], [-5, -7], [24, 6], [24, -6]]) {
      const m = new THREE.Mesh(this.potGeo, this.clay); m.position.set(x, groundHeight(x, z) + 0.27, z); m.castShadow = true; this.scene.add(m);
      this.pots.push({ mesh: m, x, z, y: groundHeight(x, z), vx: 0, vy: 0, vz: 0, tilt: 0, tv: 0, ax: 1, az: 0, awake: false });
    }
  }
  shatter(p, dx, dz) {
    this.scene.remove(p.mesh);
    for (let i = 0; i < 14; i++) this.add(this.shard[i % 5], this.clay, p.x, p.y + 0.15 + Math.random() * 0.35, p.z, dx * 4 + (Math.random() - 0.5) * 4, 1 + Math.random() * 4, dz * 4 + (Math.random() - 0.5) * 4, 0.05, 0.55 + Math.random() * 0.4);
    this.puff(p.x, p.y + 0.2, p.z, 4, 0.9);
  }
  // त्रिज्येतील माठ फोडा; फुटलेल्यांच्या जागा परत द्या
  smash(x, y, z, radius, dx = 0, dz = 0) {
    const broken = [];
    this.pots = this.pots.filter((p) => {
      if (Math.hypot(p.x - x, p.z - z) > radius || Math.abs(p.y - y) > 2) return true;
      broken.push(p); this.shatter(p, dx, dz);
      return false;
    });
    return broken;
  }
  // शस्त्राचा वार: घंटा वाजवणे, तुकडे उडवणे. घंटा वाजली तर true
  strike(x, y, z, radius, dx, dz, power = 3) {
    let rang = false;
    for (const b of this.bells) if (Math.hypot(b.x - x, b.z - z) < radius + 0.2 && Math.abs(b.top - b.L - y - 1.3) < 1.8) rang = this.hitBell(b, dx * power * 0.85 || (b.x - x) * 0.6, dz * power * 0.85 || (b.z - z) * 0.6) || rang;
    this.kick(x, y, z, radius, dx * power, dz * power);
    return rang;
  }
  // पाय लागलेले तुकडे उडतात
  kick(x, y, z, radius, vx, vz) {
    for (const b of this.bits) {
      const p = b.m.position;
      if (Math.abs(p.y - y) > 0.5 || (p.x - x) ** 2 + (p.z - z) ** 2 > radius * radius) continue;
      b.v.x += vx * (0.4 + Math.random() * 0.5) + (p.x - x); b.v.z += vz * (0.4 + Math.random() * 0.5) + (p.z - z); b.v.y += 1 + Math.random() * 1.5;
      b.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); b.sleep = false;
    }
  }
  add(geo, mat, x, y, z, vx, vy, vz, r = 0.08, scale = 1) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(scale); m.castShadow = true; this.scene.add(m);
    this.bits.push({ m, v: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6), r, life: 6 + Math.random() * 3, scale, sleep: false });
    if (this.bits.length > 160) this.scene.remove(this.bits.shift().m);
  }
  rubble(x, y, z, n = 14, power = 6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = Math.random() * power; this.add(this.rock, this.stone, x + Math.cos(a), y + 0.2, z + Math.sin(a), Math.cos(a) * s, 2 + Math.random() * power, Math.sin(a) * s, 0.09, 0.5 + Math.random()); }
  }
  puff(x, y, z, n = 3, size = 0.8) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dustTex, transparent: true, depthWrite: false }));
      s.position.set(x + (Math.random() - 0.5) * size, y + 0.1, z + (Math.random() - 0.5) * size); this.scene.add(s);
      this.dust.push({ s, life: 0.7, size: size * (0.6 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 1.5, vz: (Math.random() - 0.5) * 1.5 });
    }
  }
  updatePots(dt, actors, out) {
    for (const p of this.pots) {
      for (const a of actors) {   // पात्राचा धक्का / लाथ
        const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz) || 0.01, min = a.r + 0.3;
        if (d >= min || Math.abs(a.pos.y - p.y) > 0.7) continue;
        const nx = dx / d, nz = dz / d, sp = Math.hypot(a.vx, a.vz), into = a.vx * nx + a.vz * nz;
        p.x += nx * (min - d); p.z += nz * (min - d); p.awake = true; p.ax = nx; p.az = nz;
        if (into > 4 && p.vy === 0) { p.vx = a.vx * 0.85 + nx * 1.5; p.vz = a.vz * 0.85 + nz * 1.5; p.vy = 2.6; p.tv = 9 + sp; }   // धावत लाथ
        else if (into > 0.2) { const k = into * 1.15 + 0.3; p.vx = nx * k; p.vz = nz * k; p.tv += into * 0.35; }
      }
      if (!p.awake) continue;
      const px = p.x, pz = p.z; p.x += p.vx * dt; p.z += p.vz * dt;
      const probe = { x: p.x, y: p.y, z: p.z }, speed = Math.hypot(p.vx, p.vz);
      if (pushOut(probe, 0.28, 0.6) || groundHeight(probe.x, probe.z) - p.y > 0.4) {   // भिंतीवर आदळणे
        if (speed > 3.6) { p.dead = true; this.shatter(p, -p.vx / 10, -p.vz / 10); out.push({ type: 'pot', x: px, z: pz }); continue; }
        if (groundHeight(probe.x, probe.z) - p.y > 0.4) { p.x = px; p.z = pz; } else { p.x = probe.x; p.z = probe.z; }
        p.vx *= -0.4; p.vz *= -0.4;
      }
      for (const o of this.pots) if (o !== p) {   // माठ एकमेकांना
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 0.62 && Math.abs(o.y - p.y) < 0.5) { const k = (0.62 - d) / d; o.x += dx * k; o.z += dz * k; o.vx += p.vx * 0.6; o.vz += p.vz * 0.6; o.ax = dx / d; o.az = dz / d; o.tv += speed * 0.3; o.awake = true; p.vx *= 0.5; p.vz *= 0.5; }
      }
      const g = floorY(p.x, p.z);
      if (p.y > g + 0.01 || p.vy > 0) {
        p.vy -= 20 * dt; p.y += p.vy * dt;
        if (p.y <= g) {
          if (p.vy < -5.5) { p.y = g; p.dead = true; this.shatter(p, p.vx / 8, p.vz / 8); out.push({ type: 'pot', x: p.x, z: p.z }); continue; }
          p.y = g; p.vy = p.vy < -2 ? -p.vy * 0.25 : 0; p.vx *= 0.7; p.vz *= 0.7;
        }
      } else { p.y = g; p.vy = 0; const f = Math.exp(-dt * 4.5); p.vx *= f; p.vz *= f; }
      // डोलणे (tumbling spring): थोडा धक्का = डुलतो, जोरात = कोलांटी
      p.tv += (-p.tilt * 45 - p.tv * 4) * dt; p.tilt += p.tv * dt;
      if (p.vy !== 0) p.tilt = clamp(p.tilt, -2.4, 2.4); else p.tilt = clamp(p.tilt, -0.6, 0.6);
      if (speed < 0.05 && p.vy === 0 && Math.abs(p.tilt) < 0.01 && Math.abs(p.tv) < 0.05) { p.awake = false; p.vx = p.vz = p.tilt = p.tv = 0; }
      p.mesh.position.set(p.x, p.y + 0.27 + Math.abs(Math.sin(p.tilt)) * 0.04, p.z);
      p.mesh.quaternion.setFromAxisAngle(AXIS.set(p.az, 0, -p.ax).normalize(), p.tilt);
    }
    this.pots = this.pots.filter((p) => !p.dead);
  }
  updateBells(dt, actors, out) {
    for (const b of this.bells) {
      b.quiet -= dt;
      for (const a of actors) {   // उडी मारून डोक्याने / हाताने
        const dx = b.x + Math.sin(b.ax) * b.L - a.pos.x, dz = b.z + Math.sin(b.az) * b.L - a.pos.z, d = Math.hypot(dx, dz);
        const low = b.top - b.L;
        if (b.quiet > 0 || d > a.r + 0.2 || a.pos.y + a.h < low || a.pos.y > low) continue;
        const k = 1.2 + Math.hypot(a.vx, a.vz) * 0.5;
        if (this.hitBell(b, (d > 0.01 ? dx / d : 1) * k, (d > 0.01 ? dz / d : 0) * k)) out.push({ type: 'bell' });
      }
      const w = 9.8 / b.L;
      b.vx += (-Math.sin(b.ax) * w - b.vx * 0.5) * dt; b.vz += (-Math.sin(b.az) * w - b.vz * 0.5) * dt;
      b.ax = clamp(b.ax + b.vx * dt, -1.1, 1.1); b.az = clamp(b.az + b.vz * dt, -1.1, 1.1);
      b.g.rotation.set(-b.az, 0, b.ax);
    }
  }
  // actors: [{pos, r, h, vx, vz}] — ज्यांचा धक्का वस्तूंना लागतो. परत: घटना (घंटा, माठ फुटणे)
  update(dt, actors = []) {
    const out = [];
    for (const a of actors) if (Math.hypot(a.vx, a.vz) > 1.2) this.kick(a.pos.x, a.pos.y, a.pos.z, a.r + 0.12, a.vx * 0.5, a.vz * 0.5);
    this.updatePots(dt, actors, out);
    this.updateBells(dt, actors, out);
    for (const b of this.bits) {
      b.life -= dt;
      if (b.life < 1) b.m.scale.setScalar(Math.max(0.01, b.scale * b.life));
      if (b.sleep) continue;
      b.v.y -= 20 * dt;
      const p = b.m.position, nx = p.x + b.v.x * dt, nz = p.z + b.v.z * dt;
      if (colliders.some((c) => nx > c.x1 && nx < c.x2 && nz > c.z1 && nz < c.z2 && p.y < c.y2 && p.y > c.y1) || floorY(nx, nz) - p.y > 0.3) { b.v.x *= -0.35; b.v.z *= -0.35; } else { p.x = nx; p.z = nz; }
      p.y += b.v.y * dt;
      const g = floorY(p.x, p.z) + b.r;
      if (p.y < g) {
        p.y = g; b.v.y = Math.abs(b.v.y) > 1.5 ? -b.v.y * 0.35 : 0; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.55);
        if (b.v.lengthSq() < 0.05) b.sleep = true;
      }
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0 || (this.scene.remove(b.m), false));
    for (const d of this.dust) {
      d.life -= dt; d.s.position.x += d.vx * dt; d.s.position.z += d.vz * dt; d.s.position.y += dt * 0.35;
      d.s.scale.setScalar(d.size * (1.6 - d.life)); d.s.material.opacity = Math.max(0, d.life);
    }
    this.dust = this.dust.filter((d) => d.life > 0 || (this.scene.remove(d.s), d.s.material.dispose(), false));
    return out;
  }
}
const AXIS = new THREE.Vector3();
