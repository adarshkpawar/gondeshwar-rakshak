// मंदिराभोवतीच्या मानवनिर्मित गोष्टी: फरसबंदी वाटा, पडकी तटबंदी, पडक्या वास्तू, बाके,
// पुरातत्त्व फलक, प्रवेशद्वार, floodlight खांब आणि भगवे ध्वज.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rough } from './textures.js';
import { rnd, between, fbm, canvas, texture, bucket } from './util.js';
import { ghatTreads, shore } from './lake.js';

const C = (h) => new THREE.Color(h);

function pavers() {   // गुळगुळीत काँक्रीट/दगडी ठोकळे
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = '#544d46'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let x = -(r % 2) * 48; x < 512; x += 96) {
    const v = between(-9, 9);
    g.fillStyle = `rgb(${(136 + v) | 0},${(122 + v) | 0},${(109 + v) | 0})`;
    for (const off of [0, 576]) g.fillRect(x + off + 1.5, r * 64 + 1.5, 93, 61);
  }
  for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '40,32,26' : '240,232,220'},${rnd() * 0.28})`; g.fillRect(rnd() * 512, rnd() * 512, between(1, 3), between(1, 3)); }
  for (let i = 0; i < 40; i++) { const x = rnd() * 512, y = rnd() * 512, r = between(20, 90), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(80,66,50,${between(0.08, 0.22)})`); gr.addColorStop(1, 'rgba(80,66,50,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return texture(c);
}

// कोपरे थोडे हललेला ओबडधोबड दगड
function stone(w, h, d, jit) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, off = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.sign(p.getX(i))}${Math.sign(p.getY(i))}${Math.sign(p.getZ(i))}`;
    if (!off.has(key)) off.set(key, [between(-jit, jit), between(-jit, jit), between(-jit, jit)]);
    const [x, y, z] = off.get(key); p.setXYZ(i, p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
  }
  const f = g.toNonIndexed(); f.computeVertexNormals();
  const n = f.attributes.normal, q = f.attributes.position, uv = f.attributes.uv, u0 = rnd() * 3, v0 = rnd() * 3;
  for (let i = 0; i < q.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay > ax && ay > az) uv.setXY(i, q.getX(i) / 1.6 + u0, q.getZ(i) / 1.6 + v0);
    else uv.setXY(i, (ax > az ? q.getZ(i) : q.getX(i)) / 1.6 + u0, q.getY(i) / 1.6 + v0);
  }
  return f;
}
// दगडाचा रंग: थोडा वेगवेगळा; वरच्या पृष्ठभागावर शेवाळ
function weather(g, moss) {
  const k = between(0.72, 1.28), warm = between(-0.07, 0.09), n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const green = n.getY(i) > 0.5 ? moss : fbm(p.getX(i) * 1.7, p.getY(i) * 1.7 + p.getZ(i) * 1.7) > 0.66 ? moss * 0.55 : 0;
    const base = p.getY(i) < 0.12 ? 0.8 : 1;
    col[i * 3] = k * (1 + warm) * (1 - green * 0.28) * base; col[i * 3 + 1] = k * (1 + green * 0.3) * base; col[i * 3 + 2] = k * (1 - warm) * (1 - green * 0.55) * base;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// period = ऐतिहासिक मोहीम: बाके, फलक, कचरापेट्या, floodlight खांब नाहीत
export function buildSurroundings(world, collide, time, small, game = true, period = false) {
  const rock = rough('#6b5c50');
  const mats = {
    wall: new THREE.MeshStandardMaterial({ ...rock, vertexColors: true, roughness: 0.96 }),
    pave: new THREE.MeshStandardMaterial({ map: pavers(), roughness: 0.94, vertexColors: true }),
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#e9f0f6' }),
  };
  const B = bucket(), flat = bucket();   // flat = सावली न टाकणाऱ्या (वाटा)
  const rubble = (w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, moss = 0.5) => { const g = stone(w, h, d, Math.min(w, h, d) * 0.13); B.add(mats.wall, weather(g, moss), x, y + h / 2, z, ry, rx, rz); };

  // ---------- वाटा ----------
  const slabUV = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.4, p.getZ(i) / 4.4); return g; };
  const walk = (x1, x2, z1, z2) => { const g = new THREE.BoxGeometry(x2 - x1, 0.06, z2 - z1); g.translate((x1 + x2) / 2, 0.012, (z1 + z2) / 2); flat.add(mats.pave, slabUV(g)); };
  walk(22.8, 54.5, -2.2, 2.2);                      // पूर्वेचा मार्ग — तलावाच्या घाटापर्यंत
  walk(54.5, 58.2, -6, 6);
  walk(-0.7, 3.7, 18.3, 42); walk(-0.7, 3.7, -42, -18.3);
  const curb = (x, z, len, alongX) => {
    for (let u = 0; u < len - 0.2;) {
      const l = Math.min(between(0.8, 1.5), len - u), h = between(0.13, 0.18);
      rubble(alongX ? l - 0.03 : 0.26, h, alongX ? 0.26 : l - 0.03, x + (alongX ? u + l / 2 : 0), 0, z + (alongX ? 0 : u + l / 2), between(-0.02, 0.02), 0, 0, 0.2);
      u += l;
    }
  };
  for (const s of [-1, 1]) {
    curb(23.6, s * 2.36, 30.9, true);
    curb(-0.86, s > 0 ? 18.7 : -36, 17.3, false); curb(3.86, s > 0 ? 18.7 : -36, 17.3, false);
  }

  // ---------- पडझड झालेली तटबंदी ----------
  for (let a = -40; a <= 40; a += 4) {
    for (const [x, z, rot] of [[a, -34, 0], [a, 34, 0], [-40, a * 0.85, 1], [40, a * 0.85, 1]]) {
      if (Math.abs(x) < 5 && !rot) continue; if (rot && Math.abs(z) < 5) continue;
      const h = 0.7 + Math.abs(Math.sin(a * 7.3 + x + z)) * 1.3, len = rot ? 3.45 : 3.9;
      let yy = 0;
      for (let row = 0; yy < h - 0.1; row++) {
        const rh = between(0.24, 0.36), last = yy + rh >= h - 0.1;
        for (let u = -len / 2; u < len / 2 - 0.12;) {
          const bw = Math.min(between(0.34, 0.95), len / 2 - u), t = between(0.74, 0.98) - row * 0.025;
          if (!last || rnd() < 0.72) {
            const lean = last ? between(-0.09, 0.09) : between(-0.015, 0.015), shift = between(-0.05, 0.05);
            rubble(rot ? t : bw - 0.025, rh - 0.012, rot ? bw - 0.025 : t, x + (rot ? shift : u + bw / 2), yy, z + (rot ? u + bw / 2 : shift), between(-0.05, 0.05) * (last ? 3 : 1), rot ? lean : 0, rot ? 0 : lean, last ? 0.75 : 0.25);
          }
          u += bw;
        }
        yy += rh;
      }
      collide(x, z, rot ? 1.1 : 3.9, rot ? 3.45 : 1.1, 0, h);
      // ढासळून पडलेले दगड
      for (let i = 0; i < (rnd() < 0.55 ? 3 : 1); i++) {
        const along = between(-len / 2, len / 2), off = (rnd() < 0.5 ? -1 : 1) * between(0.7, 1.5), s = between(0.18, 0.42);
        rubble(s * between(1, 1.8), s * 0.8, s * between(0.8, 1.3), x + (rot ? off : along), -0.05, z + (rot ? along : off), rnd() * 6, between(-0.25, 0.25), between(-0.25, 0.25), 0.6);
      }
    }
  }
  // वाटेच्या तोंडाशी चौकोनी दगडी स्तंभ
  const post = (x, z, h) => {
    let y = 0;
    for (const [w, ph] of [[1.15, 0.35], [0.95, h * 0.5], [0.86, h * 0.5], [1.12, 0.18], [0.76, 0.26], [0.44, 0.2]]) { rubble(w, ph, w, x, y, z, 0, 0, 0, 0.3); y += ph; }
    collide(x, z, 1, 1, 0, y);
  };
  if(game)for (const k of [-1, 1]) post(40, k * 4.6, 2.2);

  // ---------- तलावाचा घाट आणि दगडी बांध ----------
  ghatTreads.forEach((top,i)=>{
    for(let row=0;row<10;row++){
      rubble(.62,.35,1.155,58.5+i*.6,top-.35,-5.22+row*1.16,0,0,0,.22+.12*i);
    }
  });
  for (const z of [-6.3, 6.3]) post(57.6, z, 0.9);
  for (let i = 0; i < shore.length; i++) {   // काठावरचे दगड
    const [ax, az] = shore[i], [bx, bz] = shore[(i + 1) % shore.length], l = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    const near = Math.min(ax, bx) < 70;
    for (let u = 0.6; u < l; u += near ? between(0.8, 1.4) : between(1.6, 3)) {
      const x = ax + ((bx - ax) * u) / l + between(-0.2, 0.2), z = az + ((bz - az) * u) / l;
      if (Math.abs(z) < 6.6 && x < 62) continue;
      const s = between(0.6, 1.25);
      rubble(s, s * between(0.35, 0.6), s * 0.75, x, -0.34, z, ry + between(-0.3, 0.3), between(-0.15, 0.15), between(-0.15, 0.15), 0.7);
    }
  }

  // ---------- दक्षिणेचे प्रवेशद्वार ----------
  if (game) {
    const iron = C('#2e332f');
    for (const x of [-2.5, 5.5]) post(x, 37.2, 3.4);
    B.box(mats.metal, 8.2, 0.14, 0.14, 1.5, 4.25, 37.2, 0, iron); B.box(mats.metal, 8.2, 0.14, 0.14, 1.5, 5.15, 37.2, 0, iron);
    for (const x of [-2.5, 5.5]) B.box(mats.metal, 0.12, 1.4, 0.12, x, 3.9, 37.2, 0, iron);
    for (const [x0, ry] of [[-1.95, 1.15], [4.95, Math.PI - 1.15]]) {   // उघडलेली फाटके (आतल्या बाजूला)
      const c = Math.cos(ry), s = Math.sin(ry);
      for (let u = 0.1; u < 2.4; u += 0.24) B.box(mats.metal, 0.05, 2.1, 0.05, x0 + c * u, 0.1, 37.2 - s * u, ry, iron);
      for (const y of [0.3, 1.9]) B.box(mats.metal, 2.4, 0.07, 0.06, x0 + c * 1.2, y, 37.2 - s * 1.2, ry, iron);
    }
    for (const [x1, x2] of [[-20, -3.1], [6.1, 23]]) {
      for (let x = x1; x < x2; x += 0.3) B.box(mats.metal, 0.045, 1.25, 0.045, x, 0, 37.2, 0, iron);
      for (const y of [0.28, 1.08]) B.box(mats.metal, x2 - x1, 0.07, 0.07, (x1 + x2) / 2, y, 37.2, 0, iron);
      collide((x1 + x2) / 2, 37.2, x2 - x1, 0.2, 0, 1.25);
    }
  }

  // ---------- पडक्या जुन्या वास्तू (तटबंदीबाहेर) ----------
  for (const [cx, cz, ry, w, d] of [[-52, -30, 0.25, 10, 7], [47, -44, -0.5, 8, 5.5]]) {
    const c = Math.cos(ry), s = Math.sin(ry), put = (lx, lz, y, bw, bh, bd, lean = 0) => rubble(bw, bh, bd, cx + lx * c + lz * s, y, cz - lx * s + lz * c, ry + between(-0.03, 0.03), 0, lean, 0.55);
    for (let y = 0; y < 0.75; y += 0.25) for (let u = -w / 2; u < w / 2 - 0.2; u += 1.05) for (const k of [-1, 1]) put(u + 0.5, (k * d) / 2, y, 1, 0.24, 0.8);
    for (let y = 0; y < 0.75; y += 0.25) for (let v = -d / 2 + 0.9; v < d / 2 - 0.5; v += 1.05) for (const k of [-1, 1]) put((k * w) / 2, v, y, 0.8, 0.24, 1);
    for (let y = 0.75; y < 3.4; y += 0.32) for (let u = -w / 2; u < w / 2 - 0.3; u += 0.86) {
      const top = 1.4 + fbm(u * 0.55 + cx, 3) * 2.8, door = Math.abs(u + 0.4) < 0.95 && y < 2.7;
      if (y < top && !door) put(u + 0.42, -d / 2, y, 0.83, 0.3, 0.62);
    }
    for (const u of [-w * 0.32, -w * 0.05, w * 0.28]) { const h = between(1.7, 2.7); put(u, d / 2 - 0.5, 0.75, 0.6, 0.2, 0.6); put(u, d / 2 - 0.5, 0.95, 0.36, h, 0.36); put(u, d / 2 - 0.5, 0.95 + h, 0.7, 0.24, 0.55); }
    put(w * 0.11, d / 2 - 0.5, 3.6, w * 0.36, 0.3, 0.42, 0.04);
    for (let i = 0; i < 26; i++) { const sz = between(0.2, 0.6); put(between(-w * 0.75, w * 0.75), between(-d * 0.9, d * 0.9), -0.05, sz * 1.5, sz * 0.7, sz); }
  }

  // ---------- बाके ----------
  const concrete = C('#b9b1a2'), seat = C('#a8977f');
  const bench = (x, z, ry) => {
    if (period) return;
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    for (const lx of [-0.72, 0.72]) { const [px, pz] = at(lx, 0); B.box(mats.paint, 0.14, 0.42, 0.46, px, 0, pz, ry, concrete); const [bx, bz] = at(lx, -0.24); B.box(mats.paint, 0.12, 0.5, 0.09, bx, 0.42, bz, ry, concrete, -0.12); }
    for (const lz of [-0.14, 0.03, 0.2]) { const [px, pz] = at(0, lz); B.box(mats.paint, 1.75, 0.06, 0.15, px, 0.42, pz, ry, seat); }
    for (const y of [0.64, 0.8]) { const [px, pz] = at(0, -0.27 - (y - 0.64) * 0.12); B.box(mats.paint, 1.75, 0.12, 0.05, px, y, pz, ry, seat, -0.12); }
    const flip = Math.abs(s) > 0.7; collide(x, z, flip ? 0.6 : 1.8, flip ? 1.8 : 0.6, 0, 0.5);
  };
  bench(31, 6.6, Math.PI); bench(36.5, -6.6, 0); bench(47, 6.6, Math.PI); bench(8.4, 24, -Math.PI / 2); bench(53, -8.5, Math.PI / 2);

  // ---------- फलक ----------
  if (game) {
    const board = (lines, bg, fg, w, h) => {
      const c = canvas(1024, Math.round((1024 * h) / w)), g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(20, 20, c.width - 40, c.height - 40);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const total = lines.reduce((a, [, s]) => a + s * 1.5, 0); let y = (c.height - total) / 2;
      for (const [text, size] of lines) { g.font = `bold ${size}px "Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif`; g.fillText(text, 512, y + size * 0.75, 940); y += size * 1.5; }
      return texture(c, false);
    };
    const sign = (tex, x, z, ry, w, h, base) => {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
      const c = Math.cos(ry), s = Math.sin(ry); face.position.set(x + s * 0.045, base + h / 2, z + c * 0.045); face.rotation.y = ry; face.receiveShadow = true; world.add(face);
      B.box(mats.paint, w + 0.1, h + 0.1, 0.06, x, base - 0.05, z, ry, C('#d9d6cd'));
      for (const k of [-1, 1]) B.cyl(mats.metal, 0.05, 0.05, base + 0.1, x + c * k * w * 0.4, 0, z - s * k * w * 0.4, 8, 0, C('#8b9096'));
      const flip = Math.abs(s) > 0.7; collide(x, z, flip ? 0.25 : w, flip ? w : 0.25, 0, base + h);
    };
    sign(board([['भारतीय पुरातत्त्व सर्वेक्षण', 70], ['संरक्षित स्मारक', 104], ['गोंदेश्वर मंदिर समूह, सिन्नर', 62], ['हे स्मारक राष्ट्रीय महत्त्वाचे म्हणून घोषित आहे.', 40], ['यास हानी पोहोचविणे हा दंडनीय अपराध आहे.', 40], ['कृपया परिसर स्वच्छ ठेवा.', 40]], '#0d3f86', '#ffffff', 2.6, 1.7), -6.4, 27, 0, 2.6, 1.7, 0.95);
    sign(board([['श्री गोंदेश्वर मंदिर', 96], ['काळ: ११वे–१२वे शतक (यादवकालीन)', 50], ['शैली: भूमिज  •  रचना: शैव पंचायतन', 50], ['मुख्य शिवमंदिर व चार उपमंदिरे:', 46], ['गणेश • विष्णू • सूर्य • पार्वती', 46], ['दगड: काळा बेसाल्ट', 46]], '#efe6d2', '#4a2a12', 2.2, 1.5), 9.4, 27, 0, 2.2, 1.5, 0.75);
    // प्रवेशद्वारावरील पाटी (बाहेरून आणि आतून)
    const gate = board([['गोंदेश्वर मंदिर प्रवेशद्वार', 92]], '#e56a12', '#fff7d6', 7.2, 0.82);
    for (const k of [-1, 1]) { const face = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.82), new THREE.MeshStandardMaterial({ map: gate, roughness: 0.6 })); face.position.set(1.5, 4.74, 37.2 + k * 0.09); face.rotation.y = k < 0 ? Math.PI : 0; world.add(face); }
  }

  // कचरापेट्या
  for (const [x, z] of period ? [] : [[33, 6.8], [39, -6.8], [53, 7.5], [-3.8, 33]]) { B.cyl(mats.paint, 0.26, 0.21, 0.75, x, 0, z, 10, 0, C('#2f7d4a')); B.cyl(mats.paint, 0.29, 0.29, 0.07, x, 0.75, z, 10, 0, C('#245c38')); collide(x, z, 0.5, 0.5, 0, 0.8); }

  // वाटेच्या कडेला काढून ठेवलेल्या चपला
  const shoe = ['#3a2a20', '#1d1d22', '#7a3b22', '#d8d2c4', '#2c4a78', '#b83a55', '#6a5a48'];
  for (const [cx, cz, n] of [[25.6, 4.1, 9], [25.2, -4.2, 6], [-2.3, 19.4, 8], [5.4, 19.5, 5]]) for (let i = 0; i < n; i++) {
    const x = cx + between(-1.1, 1.1), z = cz + between(-0.45, 0.45), ry = rnd() * 6.283, col = C(shoe[(rnd() * shoe.length) | 0]), big = between(0.85, 1.05);
    for (const k of [-0.075, 0.075]) {
      const px = x + Math.cos(ry) * k, pz = z - Math.sin(ry) * k;
      const sole = new THREE.CylinderGeometry(0.058, 0.058, 0.028, 8); sole.scale(big, 1, 2.1 * big); B.add(mats.paint, sole, px, 0.02, pz, ry + between(-0.2, 0.2), 0, 0, col);
      B.box(mats.paint, 0.1 * big, 0.02, 0.03, px, 0.045, pz, ry, col.clone().multiplyScalar(0.6));
    }
  }

  // ---------- floodlight खांब (व्हिडिओमध्ये दिसणारे) ----------
  const galv = C('#9aa3aa'), housing = C('#4a5057');
  for (const [x, z] of period ? [] : [[30, 17], [30, -17], [-30, 17], [-30, -17]]) {
    B.cyl(mats.paint, 0.34, 0.42, 0.4, x, 0, z, 8, 0, concrete);
    B.cyl(mats.metal, 0.08, 0.16, 7.2, x, 0.4, z, 8, 0, galv);
    const ry = Math.atan2(-x, -z), c = Math.cos(ry), s = Math.sin(ry);
    for (const y of [6.85, 7.45]) B.box(mats.metal, 1.5, 0.07, 0.07, x, y, z, ry, galv);
    B.box(mats.paint, 0.3, 0.45, 0.18, x + s * 0.16, 1.4, z + c * 0.16, ry, housing);
    for (const lx of [-0.52, 0.52]) for (const y of [6.9, 7.5]) {
      const px = x + lx * c, pz = z - lx * s;
      B.box(mats.paint, 0.46, 0.34, 0.2, px + s * 0.08, y - 0.06, pz + c * 0.08, ry, housing);
      const lens = new THREE.PlaneGeometry(0.38, 0.27); B.add(mats.lamp, lens, px + s * 0.19, y + 0.11, pz + c * 0.19, ry);
    }
    collide(x, z, 0.4, 0.4, 0, 7);
  }

  B.finish(world, mergeGeometries); flat.finish(world, mergeGeometries, { cast: false });

  // प्रांगणातील ध्वजस्तंभ
  const flags = [];
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 9, 7), new THREE.MeshStandardMaterial({ color: '#cfd3d6', metalness: 0.6, roughness: 0.35 }));
  mast.position.set(25.5, 4.5, 8.5); mast.castShadow = true; world.add(mast); collide(25.5, 8.5, 0.3, 0.3, 0, 9);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.4, 8), mats.wall.clone()); step.material.vertexColors = false; step.position.set(25.5, 0.2, 8.5); step.receiveShadow = true; world.add(step);
  const flag = makeFlag(1.5, 0.95); flag.mesh.position.set(25.55, 8.4, 8.5); world.add(flag.mesh); flags.push(flag);

  return { update: (t) => flags.forEach((f) => f.update(t)) };
}

// भगवा ध्वज: दोन टोकांचा, वाऱ्याने फडफडणारा
export function makeFlag(w = 2.2, h = 1.25) {
  const g = new THREE.PlaneGeometry(w, h, 16, 6); g.translate(w / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h;             // y: -0.5..0.5
    const notch = (1 - Math.min(1, Math.abs(y) * 2)) * 0.42; // मध्ये खाच → दोन टोके
    const nx = x * (1 - notch * x);
    p.setXY(i, nx * w, y * h * (1 - x * 0.45) + x * h * 0.04);
  }
  const base = p.array.slice(), col = new Float32Array(p.count * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  const orange = C('#ff6d00');
  return {
    mesh,
    update(t) {
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3], k = x / w, wave = Math.sin(x * 3.6 - t * 7) + 0.4 * Math.sin(x * 7 - t * 11 + base[i * 3 + 1] * 4);
        p.setZ(i, wave * 0.11 * x); p.setY(i, base[i * 3 + 1] - k * k * 0.14 * h + Math.sin(t * 3 + x * 2) * 0.03 * k);
        const s = 0.9 + Math.cos(x * 3.6 - t * 7) * 0.2 * Math.min(1, k * 3);
        col[i * 3] = orange.r * s; col[i * 3 + 1] = orange.g * s; col[i * 3 + 2] = orange.b * s;
      }
      p.needsUpdate = true; g.attributes.color.needsUpdate = true;
    },
  };
}
