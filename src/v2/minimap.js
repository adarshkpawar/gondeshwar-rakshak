// गोल लघुनकाशा (कॅमेऱ्याबरोबर फिरणारा) आणि पूर्ण नकाशा (उत्तर वर).
import { shore } from '../lake.js';
import { PLACES, ROADS, HILLS, GATES, CAMPS, EDGE } from './openworld.js';

const ICON = { temple: '🛕', village: '🏘', home: '🏠', gate: '⛩', stable: '🐎', akhada: '💪', water: '💧', shrine: '🛕', farm: '🌾', forest: '🌲', hill: '⛰', tower: '🗼', ruin: '🏚', wada: '🏰' };
const EXTENT = { hub: [-440, -440, 880, 880], home: [-5, -4.5, 10, 9], hill: [-74, -20, 208, 40], forest: [-16, -16, 128, 32], akhada: [-16, -16, 32, 32] };

export function createMinimap(mini, big) {
  const bases = new Map();
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // प्रदेशाचा स्थिर पाया एकदाच रंगवायचा
  function base(region, trees) {
    let b = bases.get(region.id);
    if (b) return b;
    const [x0, z0, w, h] = EXTENT[region.id], hub = region.id === 'hub', S = hub ? 2 : 6;
    const c = canvas(w * S, h * S), g = c.getContext('2d');
    g.scale(S, S); g.translate(-x0, -z0);
    g.fillStyle = region.indoor ? '#6d5138' : region.id === 'akhada' ? '#7a5c3e' : '#4f5d33'; g.fillRect(x0, z0, w, h);
    if (hub) {
      g.fillStyle = '#7d7a3a'; g.fillRect(-100, 112, 222, 148);
      for (const hill of HILLS) {
        const grad = g.createRadialGradient(hill.x, hill.z, 0, hill.x, hill.z, hill.r); grad.addColorStop(0, '#b09a72'); grad.addColorStop(.35, '#8d7f57'); grad.addColorStop(1, 'rgba(90,90,55,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(hill.x, hill.z, hill.r, 0, 7); g.fill();
        g.strokeStyle = '#0003'; g.lineWidth = .8;
        for (let k = .35; k < 1; k += .16) { g.beginPath(); g.arc(hill.x, hill.z, hill.r * k, 0, 7); g.stroke(); }
      }
      g.fillStyle = '#3d7f92'; g.beginPath(); shore.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.fill();
      g.strokeStyle = '#d9bd86'; g.lineWidth = 4.6; g.lineJoin = g.lineCap = 'round';
      for (const road of ROADS) { g.beginPath(); road.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
      g.fillStyle = '#33431f'; for (const [x, z] of trees) { g.beginPath(); g.arc(x, z, 2.2, 0, 7); g.fill(); }
      g.strokeStyle = '#8a3fd0'; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.arc(0, 0, EDGE, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#a45ae0'; for (const gate of GATES) { g.beginPath(); g.arc(gate.x, gate.z, 7, 0, 7); g.fill(); }
      g.fillStyle = '#c9a36a'; g.fillRect(-19, -14.5, 38, 29);   // जगती
    } else {
      // उंचीनुसार छटा
      for (let x = x0; x < x0 + w; x += 1) for (let z = z0; z < z0 + h; z += 1) {
        const y = region.height(x + .5, z + .5);
        if (Math.abs(y) < .15) continue;
        g.fillStyle = y > 0 ? `rgba(230,205,160,${Math.min(.75, y / 10)})` : `rgba(10,6,4,${Math.min(.8, -y / 5)})`;
        g.fillRect(x, z, 1.05, 1.05);
      }
    }
    g.fillStyle = region.id === 'home' ? '#e8dcc0' : '#221a12';
    for (const k of region.colliders) {
      const bw = k.x2 - k.x1, bd = k.z2 - k.z1;
      if (k.y2 - k.y1 < .4 || bw > 60 || bd > 60) continue;
      g.fillRect(k.x1, k.z1, bw, bd);
    }
    b = { c, x0, z0, w, h }; bases.set(region.id, b);
    return b;
  }

  function dot(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#000b'; g.stroke(); }
  function arrow(g, x, y, a, size) {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -size); g.lineTo(size * .72, size * .8); g.lineTo(0, size * .4); g.lineTo(-size * .72, size * .8); g.closePath();
    g.fillStyle = '#fff3d0'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3a1d00'; g.stroke(); g.restore();
  }
  function diamond(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#ffd34a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); }

  // s: {region, x, z, face, yaw, goal, foes, horse, pet, lamps, camps, found, seen, trees, range, lang}
  function draw(s) {
    const dpr = Math.min(2, devicePixelRatio || 1), size = mini.clientWidth || 168;
    if (mini.width !== Math.round(size * dpr)) mini.width = mini.height = Math.round(size * dpr);
    const g = mini.getContext('2d'), c = size / 2, R = c - 9, k = R / s.range;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
    g.save(); g.beginPath(); g.arc(c, c, R, 0, 7); g.clip(); g.fillStyle = '#1b2014'; g.fillRect(0, 0, size, size);
    const b = base(s.region, s.trees), cos = Math.cos(s.yaw), sin = Math.sin(s.yaw);
    g.translate(c, c); g.rotate(s.yaw); g.scale(k, k); g.drawImage(b.c, b.x0 - s.x, b.z0 - s.z, b.w, b.h);
    g.restore();
    const at = (x, z) => { const dx = x - s.x, dz = z - s.z; return [c + (dx * cos - dz * sin) * k, c + (dx * sin + dz * cos) * k]; };
    const inside = ([x, y], pad = 4) => Math.hypot(x - c, y - c) < R - pad;
    g.font = '11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (s.region.id === 'hub') {
      for (const p of PLACES) { const q = at(p.x, p.z); if (inside(q, 8) && (s.found.includes(p.id) || s.seen.includes(p.id))) g.fillText(ICON[p.kind], q[0], q[1]); }
      for (const l of s.lamps) { const q = at(l.x, l.z); if (inside(q)) dot(g, q[0], q[1], 3, l.lit ? '#ffb22e' : '#8d8578'); }
      for (const camp of s.camps) { const q = at(camp.x, camp.z); if (inside(q, 6)) dot(g, q[0], q[1], 5, '#7a1f9e'); }
    }
    if (s.horse) { const q = at(s.horse.x, s.horse.z); if (inside(q)) g.fillText('🐎', q[0], q[1]); }
    if (s.pet) { const q = at(s.pet.x, s.pet.z); if (inside(q)) dot(g, q[0], q[1], 3, '#c98b4a'); }
    for (const f of s.foes) { const q = at(f.x, f.z); if (inside(q)) dot(g, q[0], q[1], 3.6, '#ff3b30'); }
    if (s.goal) {
      let q = at(s.goal.x, s.goal.z);
      if (!inside(q, 7)) { const a = Math.atan2(q[1] - c, q[0] - c); q = [c + Math.cos(a) * (R - 6), c + Math.sin(a) * (R - 6)]; }
      diamond(g, q[0], q[1], 6);
    }
    arrow(g, c, c, Math.PI - (s.face - s.yaw), 7.5);
    g.beginPath(); g.arc(c, c, R, 0, 7); g.lineWidth = 3; g.strokeStyle = '#c99a55'; g.stroke();
    // दिशा: उत्तर (-z), पूर्व, दक्षिण, पश्चिम
    const dirs = s.lang === 'mr' ? ['उ', 'पू', 'द', 'प'] : ['N', 'E', 'S', 'W'];
    g.font = 'bold 11px sans-serif';
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz], i) => {
      const x = c + (dx * cos - dz * sin) * (R + 1), y = c + (dx * sin + dz * cos) * (R + 1);
      g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fillStyle = i ? '#1a120cdd' : '#b3231b'; g.fill(); g.fillStyle = '#fff3d0'; g.fillText(dirs[i], x, y + .5);
    });
  }

  // पूर्ण नकाशा
  let view = null;
  function drawBig(s) {
    const size = Math.floor(Math.min(innerWidth * .94, innerHeight * .8)), dpr = Math.min(2, devicePixelRatio || 1);
    const b = base(s.region, s.trees), k = size / Math.max(b.w, b.h), w = Math.round(b.w * k), h = Math.round(b.h * k);
    big.width = w * dpr; big.height = h * dpr; big.style.width = w + 'px'; big.style.height = h + 'px';
    const g = big.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(b.c, 0, 0, w, h);
    const at = (x, z) => [(x - b.x0) * k, (z - b.z0) * k];
    view = { b, k };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = (text, x, y) => { g.font = '600 ' + Math.max(10, size / 58) + 'px sans-serif'; g.lineWidth = 3; g.strokeStyle = '#000c'; g.strokeText(text, x, y); g.fillStyle = '#ffe9bd'; g.fillText(text, x, y); };
    if (s.region.id === 'hub') {
      for (const camp of CAMPS) if (s.camps.some((c) => c.x === camp.x && c.z === camp.z)) { const [x, y] = at(camp.x, camp.z); dot(g, x, y, 6, '#7a1f9e'); }
      for (const p of PLACES) {
        const [x, y] = at(p.x, p.z), known = s.found.includes(p.id) || s.seen.includes(p.id);
        g.font = Math.max(13, size / 40) + 'px sans-serif'; g.fillStyle = '#fff'; g.fillText(known ? ICON[p.kind] : '❔', x, y);
        if (known) label(p.name[s.lang === 'mr' ? 0 : 1], x, y + Math.max(13, size / 40));
      }
      for (const l of s.lamps) if (l.lit) { const [x, y] = at(l.x, l.z); dot(g, x, y, 7, '#ffb22e'); }
    }
    for (const f of s.foes) { const [x, y] = at(f.x, f.z); dot(g, x, y, 4, '#ff3b30'); }
    if (s.goal) { const [x, y] = at(s.goal.x, s.goal.z); diamond(g, x, y, 8); }
    const [x, y] = at(s.x, s.z); arrow(g, x, y, Math.PI - s.face, 10);
    label(s.lang === 'mr' ? 'उ ↑' : 'N ↑', w - 26, 16);
  }
  // क्लिक केलेला बिंदू → जगातील जागा
  function pick(e) {
    if (!view) return null;
    const r = big.getBoundingClientRect();
    return { x: view.b.x0 + (e.clientX - r.left) / view.k, z: view.b.z0 + (e.clientY - r.top) / view.k };
  }
  return { draw, drawBig, pick };
}
