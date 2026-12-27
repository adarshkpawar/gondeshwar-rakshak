// छोटे physics: गुरुत्व, आपटून उसळणे, घर्षण; फुटणारे माठ, दगडी तुकडे, धूळ.
import * as THREE from 'three';
import { groundHeight, colliders } from './world.js';

export class Physics {
  constructor(scene) {
    this.scene = scene; this.bits = []; this.pots = []; this.dust = [];
    this.clay = new THREE.MeshStandardMaterial({ color: '#a4502a', roughness: 0.85, side: THREE.DoubleSide });
    this.stone = new THREE.MeshStandardMaterial({ color: '#57483e', roughness: 1, flatShading: true });
    const prof = [[0.001, 0], [0.17, 0.02], [0.3, 0.14], [0.33, 0.27], [0.27, 0.42], [0.14, 0.5], [0.13, 0.56], [0.19, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
    this.potGeo = new THREE.LatheGeometry(prof, 20);
    this.shard = [...Array(5)].map((_, i) => new THREE.SphereGeometry(0.3, 4, 3, i, 1.1, 0.9, 1.0).translate(0, 0, 0).center());
    this.rock = new THREE.DodecahedronGeometry(0.13, 0);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(210,195,170,.75)'); gr.addColorStop(1, 'rgba(210,195,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.dustTex = new THREE.CanvasTexture(c);
  }
  resetPots() {
    for (const p of this.pots) this.scene.remove(p.mesh);
    this.pots = [];
    for (const [x, z] of [[17.6, 8], [17.6, 9], [-17.3, 4], [-17.3, -4], [-16.8, -5], [8, 13], [8.9, 13], [-8, 13], [-8, -13], [9, -13], [17.6, -7], [6.5, 6.4], [-5, -7], [24, 6], [24, -6]]) {
      const m = new THREE.Mesh(this.potGeo, this.clay); m.position.set(x, groundHeight(x, z), z); m.castShadow = true; this.scene.add(m);
      this.pots.push({ mesh: m, x, z });
    }
  }
  // त्रिज्येतील माठ फोडा; फुटलेल्यांच्या जागा परत द्या
  smash(x, y, z, radius, dx = 0, dz = 0) {
    const broken = [];
    this.pots = this.pots.filter((p) => {
      if (Math.hypot(p.x - x, p.z - z) > radius || Math.abs(p.mesh.position.y - y) > 2) return true;
      this.scene.remove(p.mesh); broken.push(p);
      for (let i = 0; i < 14; i++) this.add(this.shard[i % 5], this.clay, p.x, p.mesh.position.y + 0.15 + Math.random() * 0.35, p.z, dx * 4 + (Math.random() - 0.5) * 4, 1 + Math.random() * 4, dz * 4 + (Math.random() - 0.5) * 4, 0.05, 0.55 + Math.random() * 0.4);
      this.puff(p.x, p.mesh.position.y + 0.2, p.z, 4, 0.9);
      return false;
    });
    return broken;
  }
  add(geo, mat, x, y, z, vx, vy, vz, r = 0.08, scale = 1) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(scale); m.castShadow = true; this.scene.add(m);
    this.bits.push({ m, v: new THREE.Vector3(vx, vy, vz), w: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6), r, life: 6 + Math.random() * 3, scale });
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
  update(dt) {
    for (const b of this.bits) {
      b.life -= dt;
      if (b.life < 1) b.m.scale.setScalar(Math.max(0.01, b.scale * b.life));
      b.v.y -= 20 * dt;
      const p = b.m.position, nx = p.x + b.v.x * dt, nz = p.z + b.v.z * dt;
      if (colliders.some((c) => nx > c.x1 && nx < c.x2 && nz > c.z1 && nz < c.z2 && p.y < c.y2 && p.y > c.y1)) { b.v.x *= -0.35; b.v.z *= -0.35; } else { p.x = nx; p.z = nz; }
      p.y += b.v.y * dt;
      const g = groundHeight(p.x, p.z) + b.r;
      if (p.y < g) { p.y = g; b.v.y = Math.abs(b.v.y) > 1.5 ? -b.v.y * 0.35 : 0; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.55); }
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0 || (this.scene.remove(b.m), false));
    for (const d of this.dust) {
      d.life -= dt; d.s.position.x += d.vx * dt; d.s.position.z += d.vz * dt; d.s.position.y += dt * 0.35;
      d.s.scale.setScalar(d.size * (1.6 - d.life)); d.s.material.opacity = Math.max(0, d.life);
    }
    this.dust = this.dust.filter((d) => d.life > 0 || (this.scene.remove(d.s), d.s.material.dispose(), false));
  }
}
