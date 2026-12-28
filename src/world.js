// गोंदेश्वर मंदिर समूह, सिन्नर — कलात्मक 3D पुनर्रचना. 1 unit = 1 मीटर, +X = पूर्व, +Z = दक्षिण.
// आधार: 125×95 फूट जगती (≈38×29 m), पंचायतन रचना (मुख्य शिवमंदिर + 4 उपमंदिरे), पूर्वेला नंदी मंडप.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ashlar, rough, paving, frieze, panel, lozenge, arches, ornament, weathered } from './textures.js';
import { buildNature } from './nature.js';
import { makeFlag } from './surroundings.js';
import { sanctum } from './sanctum.js';

export const PLAT = { x: 19, z: 14.5, h: 2.2 };
export const STAIRS = [
  { x1: 19, x2: 22.8, z1: -3, z2: 3, axis: 'x', dir: 1, foot: [23.8, 0], top: [17.5, 0] },
  { x1: -2, x2: 5, z1: 14.5, z2: 18.3, axis: 'z', dir: 1, foot: [1.5, 19.3], top: [1.5, 13] },
  { x1: -2, x2: 5, z1: -18.3, z2: -14.5, axis: 'z', dir: -1, foot: [1.5, -19.3], top: [1.5, -13] },
];
export const colliders = [];            // {x1,x2,z1,z2,y1,y2}
export const camBlocks = [];            // फक्त कॅमेऱ्यासाठी
export const SHRINES = [
  { id: 'ganesh', name: 'गणेश मंदिर', x: 14, z: 10.5 },
  { id: 'vishnu', name: 'विष्णू मंदिर', x: -14, z: 10.5 },
  { id: 'surya', name: 'सूर्य मंदिर', x: -14, z: -10.5 },
  { id: 'parvati', name: 'पार्वती मंदिर', x: 14, z: -10.5 },
];

export function groundHeight(x, z) {
  if (Math.abs(x) <= PLAT.x && Math.abs(z) <= PLAT.z) return PLAT.h;
  for (const s of STAIRS) {
    if (x < s.x1 || x > s.x2 || z < s.z1 || z > s.z2) continue;
    let t;
    if (s.axis === 'x') t = (s.x2 - x) / (s.x2 - s.x1);
    else t = s.dir > 0 ? (s.z2 - z) / (s.z2 - s.z1) : (z - s.z1) / (s.z2 - s.z1);
    return PLAT.h * Math.min(1, Math.max(0, t));
  }
  return 0;
}

function collide(x, z, w, d, y1, y2) { colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1, y2 }); }

// ---------- geometry bucket (merge by material) ----------
// 'carved'/'band' = उंचीत बरोबर बसणारा कोरीव पट्टा, 'panel' = एक पूर्ण चित्र, बाकी = जगाच्या मापाने box projection
function Builder(mats) {
  const buckets = {};
  const add = (mat, geo, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    if (!g.attributes.occ) g.setAttribute('occ', new THREE.BufferAttribute(new Float32Array(p.count), 1));
    g.computeBoundingBox(); const bb = g.boundingBox, hgt = bb.max.y - bb.min.y || 1;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), side = ax > az;
      const along = side ? (n.getX(i) > 0 ? -p.getZ(i) : p.getZ(i)) : (n.getZ(i) > 0 ? p.getX(i) : -p.getX(i));
      if ((mat === 'panel' || mat === 'flower') && ay < 0.7) {
        const lo = side ? (n.getX(i) > 0 ? -bb.max.z : bb.min.z) : (n.getZ(i) > 0 ? bb.min.x : -bb.max.x), span = side ? bb.max.z - bb.min.z : bb.max.x - bb.min.x;
        uv.setXY(i, (along - lo) / (span || 1), (p.getY(i) - bb.min.y) / hgt);
      } else if ((mat === 'carved' || mat === 'band') && ay < 0.7) uv.setXY(i, along / (hgt * 4), (p.getY(i) - bb.min.y) / hgt);
      else if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
      else uv.setXY(i, along / 3, p.getY(i) / 3);
    }
    (buckets[mat] ||= []).push(g);
  };
  return {
    add,
    box: (m, w, h, d, x, y, z, ry) => add(m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry),
    cyl: (m, rt, rb, h, x, y, z, seg = 12, ry) => add(m, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, ry),
    lathe: (m, pts, x, y, z, seg = 16, ry) => {
      let g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg);
      if (seg <= 8) { g = g.toNonIndexed(); g.computeVertexNormals(); }      // चौकोनी/अष्टकोनी घडणीला धारदार कडा
      add(m, g, x, y, z, ry);
    },
    finish(group) {
      for (const k in buckets) {
        const mesh = new THREE.Mesh(mergeGeometries(buckets[k]), mats[k]); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      }
      return group;
    },
  };
}

// ---------- architectural parts ----------
// रथ-प्रक्षेपांची (तारकाकृती) तलरचना: कर्ण → खाच → प्रतिरथ → खाच → भद्र (तीन पायऱ्यांत)
function rathaPlan(w, depth = 1) {
  const a = w / 2, k = a * depth, p1 = 0.04 * k, p2 = 0.085 * k, p3 = 0.13 * k, c = a - 0.065 * k;
  const half = [[-1, a], [-0.68, a], [-0.68, c], [-0.6, c], [-0.6, a + p1], [-0.34, a + p1], [-0.34, a + p2], [-0.19, a + p2], [-0.19, a + p3]];
  const side = [...half, ...half.slice(1).reverse().map(([u, v]) => [-u, v])];
  const pts = [];
  for (let r = 0; r < 4; r++) for (let [u, v] of side) { let x = u * a, z = v; for (let i = 0; i < r; i++) [x, z] = [z, -x]; pts.push([x, z]); }
  return pts;
}
const rectPlan = (x, z) => [[-x, z], [x, z], [x, -z], [-x, -z]];
// शिखराच्या गाभ्यासाठी साधी तलरचना (कूटांमागे झाकली जाते)
function corePlan(w) {
  const a = w / 2, e = a * 0.05, b = a * 0.3, pts = [];
  for (let r = 0; r < 4; r++) for (let [x, z] of [[-a, a], [-b, a], [-b, a + e], [b, a + e], [b, a]]) { for (let i = 0; i < r; i++) [x, z] = [z, -x]; pts.push([x, z]); }
  return pts;
}
// तलरचनेभोवती एक profile ([बाहेर, उंची, अंधार]) फिरवून थर बनवणे
// गाभाऱ्याच्या पोकळ जागा
const inVoid = (px, py, pz) => sanctum.voids().some((v) => px > v.x1 && px < v.x2 && pz > v.z1 && pz < v.z2 && py > v.y1 && py < v.y2);
const inPoly = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};
// पृष्ठाचा तुकडा (t: कडेलगत, s: profile लगत) मधून पोकळीत येणारा आयत वजा करणे
function cutQuad(q, voids) {
  const [A, B1, C, D] = q, ax = Math.abs(B1[0] - A[0]) >= Math.abs(B1[2] - A[2]) ? 0 : 2, nx = 2 - ax;
  const lo = Math.min(A[nx], B1[nx], C[nx], D[nx]), hi = Math.max(A[nx], B1[nx], C[nx], D[nx]);
  let rects = [[0, 1, 0, 1]];
  const range = (from, to, lo, hi) => {
    if (Math.abs(to - from) < 1e-6) return from > lo + 0.002 && from < hi - 0.002 ? [0, 1] : null;
    const a = (lo - from) / (to - from), b = (hi - from) / (to - from), t1 = Math.max(0, Math.min(a, b)), t2 = Math.min(1, Math.max(a, b));
    return t2 - t1 > 1e-4 ? [t1, t2] : null;
  };
  for (const v of voids) {
    const n1 = nx ? v.z1 : v.x1, n2 = nx ? v.z2 : v.x2;
    if (hi <= n1 + 0.002 || lo >= n2 - 0.002) continue;
    const a1 = ax ? v.z1 : v.x1, a2 = ax ? v.z2 : v.x2, ta = range(A[ax], B1[ax], a1, a2), tb = range(D[ax], C[ax], a1, a2), u = range(A[1], D[1], v.y1, v.y2);
    const t = ta && tb ? [Math.min(ta[0], tb[0]), Math.max(ta[1], tb[1])] : ta || tb;   // कोपऱ्यातील त्रिकोण आत राहू नयेत
    if (!t || !u) continue;
    rects = rects.flatMap(([a, b, c, d]) => {
      const t1 = Math.max(a, t[0]), t2 = Math.min(b, t[1]), s1 = Math.max(c, u[0]), s2 = Math.min(d, u[1]);
      if (t2 <= t1 || s2 <= s1) return [[a, b, c, d]];
      return [[a, t1, c, d], [t2, b, c, d], [t1, t2, c, s1], [t1, t2, s2, d]].filter(([p, q2, r, w]) => q2 - p > 1e-4 && w - r > 1e-4);
    });
  }
  return rects;
}
function sweep(B, m, plan, profile, x, y, z, cap = true) {
  const n = plan.length, mit = [], conc = [];
  const dir = (i) => { const a = plan[i], b = plan[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n; i++) {
    const d1 = dir((i + n - 1) % n), d2 = dir(i), k = 1 + d1[0] * d2[0] + d1[1] * d2[1] || 1;
    mit.push([-(d1[1] + d2[1]) / k, (d1[0] + d2[0]) / k]); conc.push(d1[0] * d2[1] - d1[1] * d2[0] > 0.01);
  }
  const pos = [], occ = [];
  const at = (i, k) => { const [o, h, s = 0] = profile[k]; return [plan[i][0] + mit[i][0] * o, h, plan[i][1] + mit[i][1] * o, Math.min(0.75, s + (conc[i] ? 0.34 : 0))]; };
  const push = (p) => { pos.push(p[0], p[1], p[2]); occ.push(p[3]); };
  // या थराला छेदणाऱ्या पोकळ्या (स्थानिक निर्देशांकात)
  const reach = Math.max(...profile.map((p) => p[0])), hs = profile.map((p) => p[1]);
  const xs = plan.map((p) => p[0]), zs = plan.map((p) => p[1]);
  const voids = sanctum.voids().map((v) => ({ x1: v.x1 - x, x2: v.x2 - x, y1: v.y1 - y, y2: v.y2 - y, z1: v.z1 - z, z2: v.z2 - z })).filter((v) =>
    v.x2 > Math.min(...xs) - reach && v.x1 < Math.max(...xs) + reach && v.z2 > Math.min(...zs) - reach && v.z1 < Math.max(...zs) + reach && v.y2 > Math.min(...hs) && v.y1 < Math.max(...hs));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < profile.length - 1; k++) {
      const q = [at(i, k), at(j, k), at(j, k + 1), at(i, k + 1)];
      for (const [t1, t2, s1, s2] of voids.length ? cutQuad(q, voids) : [[0, 1, 0, 1]]) {
        const Q = (t, u) => mix(mix(q[0], q[1], t), mix(q[3], q[2], t), u);
        const a = Q(t1, s1), b = Q(t2, s1), c = Q(t2, s2), d = Q(t1, s2);
        for (const p of [a, b, c, a, c, d]) push(p);
      }
    }
  }
  const top = profile[profile.length - 1][1], cut = cap ? voids.filter((v) => top > v.y1 + 0.002 && top < v.y2 - 0.002) : [];
  if (cut.length) {   // माथ्याचा पृष्ठभाग जाळीत विभागून पोकळी वगळा
    const uniq = (a, lo, hi) => [...new Set(a.filter((v) => v >= lo && v <= hi))].sort((p, q) => p - q);
    const gx = uniq([...xs, ...cut.flatMap((v) => [v.x1, v.x2])], Math.min(...xs), Math.max(...xs));
    const gz = uniq([...zs, ...cut.flatMap((v) => [v.z1, v.z2])], Math.min(...zs), Math.max(...zs));
    for (let i = 0; i + 1 < gx.length; i++) for (let j = 0; j + 1 < gz.length; j++) {
      const cx = (gx[i] + gx[i + 1]) / 2, cz = (gz[j] + gz[j + 1]) / 2;
      if (!inPoly(cx, cz, plan) || cut.some((v) => cx > v.x1 && cx < v.x2 && cz > v.z1 && cz < v.z2)) continue;
      for (const [u, w] of [[gx[i], gz[j]], [gx[i], gz[j + 1]], [gx[i + 1], gz[j + 1]], [gx[i], gz[j]], [gx[i + 1], gz[j + 1]], [gx[i + 1], gz[j]]]) push([u, top, w, 0]);
    }
  } else if (cap) {
    for (const t of THREE.ShapeUtils.triangulateShape(plan.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      const [a, b, c] = t.map((i) => plan[i]);
      const order = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0 ? [a, b, c] : [a, c, b];
      for (const p of order) { pos.push(p[0], top, p[1]); occ.push(0); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(occ.length * 2), 2));
  g.setAttribute('occ', new THREE.Float32BufferAttribute(occ, 1));
  g.computeVertexNormals();
  B.add(m, g, x, y, z);
}
// थरांचे आकार
const PROF = {
  flat: (h, o, s = 0) => [[0, 0, s], [o, 0, s], [o, h, s], [0, h, s]],
  kapota: (h, o) => { const a = Math.max(0, o - h * 0.6), b = Math.max(0, o - h * 0.75); return [[0, 0, 0.45], [a, 0, 0.45], [o, h * 0.3], [o, h * 0.5], [b, h], [0, h]]; },   // उतरता कपोत
  kumbha: (h, o) => { const i = Math.max(0, o - Math.min(0.09, h * 0.3)); return [[0, 0, 0.4], [i, 0, 0.4], [o, h * 0.24], [o, h * 0.68], [i, h], [0, h]]; },   // गोलसर कुंभ
};
// साधे सहाय्यक (गाभारा विभागासाठी उपलब्ध)
function planShape(w, out = 0, depth = 1) { return new THREE.Shape(rathaPlan(w + out * 2, depth).map(([x, z]) => new THREE.Vector2(x, -z))); }
function kuta(B, x, y, z, s, h) { kutaStambha(B, x, y, z, s, h, []); }
function prism(B, m, w, out, h, x, y, z, depth) { sweep(B, m, rathaPlan(w, depth), PROF.flat(h, out), x, y, z); return y + h; }
// अधिष्ठान / कपोत: [उंची, बाहेर, material] थर
function mouldings(B, x, z, w, y, layers) {
  const plan = rathaPlan(w);
  for (const [h, out, m = 'stone'] of layers) {
    const prof = m === 'light' ? PROF.kapota(h, out) : m === 'dark' ? PROF.flat(h, out, 0.25) : m === 'stone' && h >= 0.2 ? PROF.kumbha(h, out) : PROF.flat(h, out);
    sweep(B, m, plan, prof, x, y, z);
    if (w > 6 && m === 'dark' && h >= 0.2) gajathara(B, plan, x, y, z, h, out);
    y += h;
  }
  return y;
}
// गजथर: पायथ्याच्या खाचेत बाहेर डोकावणारे छोटे हत्ती
function gajathara(B, plan, x, y, z, h, out) {
  for (let i = 0; i < plan.length; i++) {
    const a = plan[i], b = plan[(i + 1) % plan.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.4) continue;
    const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, nx = -tz, nz = tx, n = Math.max(1, Math.floor(len / 0.5)), ry = Math.atan2(-nz, nx);
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n) * len, px = x + a[0] + tx * u + nx * (out + 0.1), pz = z + a[1] + tz * u + nz * (out + 0.1);
      if ([-h, 0, h].some((d) => inVoid(px + tx * d - nx * 0.1, y + h * 0.5, pz + tz * d - nz * 0.1))) continue;
      if(h>.6){
        // The exposed elephants stand on individual blocks. Worn trunks vary
        // in length, as in the south and west views of the base.
        const offset=(dist,side)=>[px+nx*dist+tx*side,pz+nz*dist+tz*side];
        const at=(m,g,dist,side,up)=>{ const [x,z]=offset(dist,side); B.add(m,g,x,y+up,z,ry) };
        at('stone',new THREE.BoxGeometry(.48,.081,.49),.03,0,.041);
        at('dark',new THREE.BoxGeometry(.31,.37,.34),-.03,0,.31);
        for(const side of [-1,1]){
          at('light',new THREE.CylinderGeometry(.085,.073,.29,8),.124,side*.14,.21);
          at('light',new THREE.CylinderGeometry(.076,.091,.058,8),.124,side*.14,.106);
          at('stone',new THREE.SphereGeometry(1,9,6).scale(.073,.114,.078),.11,side*.194,.49);
          at('dark',new THREE.SphereGeometry(.021,6,4),.303,side*.11,.491);
        }
        at('light',new THREE.SphereGeometry(1,12,8).scale(.21,.186,.185),.147,0,.487);
        at('band',new THREE.BoxGeometry(.265,.082,.278),.14,0,.645);
        const len=.29+.078*Math.sin(i*26+j*133);
        at('light',new THREE.CylinderGeometry(.076,.043,len,9),.32,0,.465-len/2);
        continue;
      }
      const head = new THREE.SphereGeometry(h * 0.52, 7, 5); head.scale(0.9, 1, 1); B.add('light', head, px, y + h * 0.56, pz, ry);
      B.add('light', new THREE.CylinderGeometry(h * 0.2, h * 0.09, h * 0.66, 6), px + nx * h * 0.5, y + h * 0.3, pz + nz * h * 0.5, ry, 0, 0.35);
      for (const side of [-1, 1]) {
        const ear = new THREE.SphereGeometry(h, 6, 4);
        ear.scale(.18, .39, .32);
        B.add('stone', ear, px+tx*side*h*.47, y+h*.57, pz+tz*side*h*.47, ry);
        const tooth = new THREE.ConeGeometry(h*.09, h*.5, 5);
        B.add('light', tooth, px+tx*side*h*.25+nx*h*.46, y+h*.32, pz+tz*side*h*.25+nz*h*.46, ry, 0, -2.2);
      }
    }
  }
}

// उत्तर भिंतीवरील मकरप्रणाल. स्थान ऐतिहासिक वर्णनावरून, आकार कलात्मक.
function makara(B, x, y, z) {
  const lobe = (mat, dx, dy, dz, w, h, d) => {
    const g = new THREE.SphereGeometry(1, 10, 7);
    g.scale(w, h, d);
    B.add(mat, g, x + dx, y + dy, z - dz);
  };
  B.box('band', 1.08, .72, .32, x, y - .28, z);
  lobe('stone', 0, .04, .22, .42, .34, .46);
  lobe('light', 0, -.13, .57, .32, .12, .57);
  B.box('dark', .28, .045, .75, x, y - .025, z - .73);
  for (const k of [-1, 1]) {
    // उघडा जबडा, दात आणि डोळ्यांभोवती वळणारी नक्षी
    lobe('light', k*.22, .04, .68, .11, .1, .47);
    lobe('stone', k*.2, .16, .47, .18, .16, .31);
    lobe('dark', k*.29, .2, .61, .102, .095, .092);
    lobe('light', k*.33, .2, .65, .063, .061, .06);
    B.add('light', new THREE.TorusGeometry(.17, .044, 5, 14), x+k*.39, y+.13, z-.26, Math.PI/2);
    for (let j=0; j<4; j++) B.cyl('light', .014, .043, .11, x+k*.25, y+.08, z-.74-j*.087, 6);
  }
  const curve = new THREE.CatmullRomCurve3([[0,.25,.3],[0,.36,.61],[0,.19,.9],[0,.31,1.07],[0,.44,.97]].map(v => new THREE.Vector3(v[0], v[1], -v[2])));
  B.add('light', new THREE.TubeGeometry(curve, 14, .09, 8, false), x, y, z);
}

// गवाक्ष (अश्वनाल कमान) — (x,z) वर, (nx,nz) दिशेला तोंड, R त्रिज्या
function gavaksha(B, x, y, z, nx, nz, R, thick = 0.2) {
  const ry = Math.atan2(-nz, nx);
  const g = new THREE.CylinderGeometry(R, R, thick, 9, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); B.add('gava', g, x, y, z, ry);
  const t = new THREE.TorusGeometry(R * 1.03, R * 0.13, 4, 9, Math.PI); t.rotateY(Math.PI / 2); t.translate(thick / 2, 0, 0); B.add('light', t, x, y, z, ry);
  B.box('dark', 0.05, R * 0.55, R * 0.55, x + nx * (thick / 2 + 0.01), y + R * 0.1, z + nz * (thick / 2 + 0.01), ry);
  B.lathe('light', [[0, 0], [R * 0.2, R * 0.08], [R * 0.07, R * 0.2], [R * 0.14, R * 0.3], [0, R * 0.48]], x, y + R * 1.06, z, 5);
}

// भिंत: तारकाकृती गाभा + आडवे थर + प्रत्येक रथावर कोरीव मूर्ती व अर्धस्तंभ
function wall(B, x, z, w, y, h, skip, survey = false) {
  const plan = rathaPlan(w), n = plan.length;
  sweep(B, 'stone', plan, [[0, 0], [0, h]], x, y, z, false);
  for (const [f, t, m, prof, o] of [[0, 0.075, 'stone', 'kumbha', 0.13], [0.075, 0.055, 'band', 'flat', 0.07], [0.13, 0.03, 'light', 'kapota', 0.14],
    [0.66, 0.035, 'light', 'kapota', 0.11], [0.695, 0.05, 'band', 'flat', 0.035], [0.745, 0.115, 'carved', 'flat', 0.07], [0.86, 0.04, 'light', 'kapota', 0.14], [0.9, 0.035, 'dark', 'flat', 0.06], [0.935, 0.065, 'stone', 'kapota', 0.26]])
    sweep(B, m, plan, PROF[prof](h * t, o), x, y + h * f, z);
  const jy = y + h * 0.16, jh = h * 0.5;
  for (let i = 0; i < n; i++) {
    const a = plan[i], b = plan[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.24 * Math.min(1, w / 5)) continue;
    const nx = -Math.round((b[1] - a[1]) / len), nz = Math.round((b[0] - a[0]) / len), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if ((skip && mx * skip > w * 0.42) || inVoid(x + mx, jy + jh * 0.5, z + mz)) continue;
    const box = (m, bw, bh, bd, off, yy, out) => B.box(m, nx ? bd : bw, bh, nx ? bw : bd, x + mx + nx * out + (nx ? 0 : off), yy, z + mz + nz * out + (nx ? off : 0));
    const main = (nx ? Math.abs(mz) : Math.abs(mx)) < 0.01 && len > w * 0.15;      // भद्रावरील देवकोष्ठ
    const pw = len * (main ? 0.72 : 0.74), ph = jh * (main ? 0.66 : 0.72);
    box(main ? (survey ? 'dark' : 'panel') : 'flower', pw, ph, 0.07, 0, jy + jh * 0.08, 0.035);
    box('light', Math.min(len * 0.98, pw + 0.16), 0.07, 0.17, 0, jy + jh * 0.01, 0.06);
    for (const s of [-1, 1]) box('light', main ? 0.1 : 0.05, ph + jh * 0.04, main ? 0.2 : 0.11, s * (pw / 2 + 0.04), jy + jh * 0.08, main ? 0.09 : 0.05);
    let yy = jy + jh * 0.08 + ph;
    for (const [f, t, d] of [[1.22, 0.06, 0.22], [0.98, 0.05, 0.16], [0.74, 0.05, 0.14], [0.5, 0.05, 0.11], [0.22, 0.07, 0.1]]) {   // कोष्ठावरील उतरते शिखर
      const th = main ? t : t * 0.8;
      box(f > 1 ? 'light' : 'stone', Math.min(len * 1.04, pw * f), jh * th, main ? d + 0.06 : d, 0, yy, d / 2 - 0.02); yy += jh * th;
    }
  }
}
function kalasha(B, x, y, z, s, m = 'light') {
  B.lathe(m, [[0, 0], [0.34, 0.02], [0.22, 0.14], [0.52, 0.32], [0.55, 0.5], [0.3, 0.68], [0.16, 0.72], [0.3, 0.8], [0.12, 0.9], [0.2, 1.02], [0.07, 1.14], [0, 1.34]].map(([r, h]) => [r * s, h * s]), x, y, z, 16);
}
function ribbed(r, ribs = 20) {   // पन्हळ्या असलेला आमलक
  const g = new THREE.SphereGeometry(r, ribs * 4, 6); g.scale(1, 0.46, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.14 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * ribs / 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
function amalaka(B, x, y, z, r, finial = true) {
  B.cyl('stone', r * 0.66, r * 0.72, r * 0.34, x, y, z, 24);
  B.add('stone', ribbed(r * 1.08), x, y + r * 0.34 + r * 0.46, z);
  B.cyl('light', r * 0.5, r * 0.62, r * 0.18, x, y + r * 1.2, z, 20);
  if (!finial) return y + r * 1.38;
  kalasha(B, x, y + r * 1.36, z, r * 0.8);
  return y + r * 2.2;
}
// कूटस्तंभ: छोटा स्तंभ + त्यावर लहान शिखर (भूमिज शिखराचा घटक). faces = कोरीव मूर्ती कोणत्या बाजूंना
function kutaStambha(B, x, y, z, s, h, faces) {
  B.box('light', s * 1.1, h * 0.06, s * 1.1, x, y, z);
  B.add('band', new THREE.CylinderGeometry(s * 0.46, s * 0.5, h * 0.33, 8, 1, true), x, y + h * 0.225, z, Math.PI / 8);
  for (const [nx, nz] of faces) B.box('panel', nx ? 0.05 : s * 0.54, h * 0.31, nx ? s * 0.54 : 0.05, x + nx * s * 0.46, y + h * 0.075, z + nz * s * 0.46);
  B.box('light', s * 0.96, h * 0.05, s * 0.96, x, y + h * 0.39, z);
  B.box('light', s * 1.12, h * 0.085, s * 1.12, x, y + h * 0.44, z);
  B.lathe('stone', [[0.7, 0], [0.52, 0.11], [0.56, 0.21], [0.2, 0.33], [0.37, 0.38], [0, 0.48]].map(([r, hh]) => [r * s, hh * h]), x, y + h * 0.525, z, 7);   // घंटाकार कूट + आमलक
}
// चौकोनी छिन्न-तुकडा: (nx,nz) बाजूला तोंड; खाली/वर अंतर d आणि अर्धी रुंदी hw
function wedge(B, m, x, z, nx, nz, y0, y1, d0, d1, hw0, hw1) {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0, front = p.getZ(i) > 0, u = p.getX(i) * 2 * (top ? hw1 : hw0), d = front ? (top ? d1 : d0) : (top ? d1 : d0) * 0.6;
    p.setXYZ(i, x + nx * d + nz * u, top ? y1 : y0, z + nz * d - nx * u);
  }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); B.add(m, flat, 0, 0, 0);
}
// लघु-कोष्ठ: लतेच्या पायथ्याचा देवकोष्ठ व त्यावर मोठी गवाक्ष कमान
function rathika(B, x, z, y, nx, nz, d, W, H) {
  const at = (m, bw, bh, bd, u, yy, out) => B.box(m, nx ? bd : bw, bh, nx ? bw : bd, x + nx * (d + out) + nz * u, yy, z + nz * (d + out) - nx * u);
  at('stone', W, H, 0.5, 0, y, -0.2); at('panel', W * 0.62, H * 0.84, 0.08, 0, y + H * 0.04, 0.07);
  for (const k of [-1, 1]) at('light', W * 0.13, H * 0.92, 0.2, k * W * 0.4, y, 0.1);
  at('light', W * 1.14, H * 0.1, 0.66, 0, y + H * 0.92, -0.12); at('dark', W * 0.94, H * 0.07, 0.56, 0, y + H * 1.02, -0.14); at('light', W * 1.04, H * 0.08, 0.6, 0, y + H * 1.09, -0.14);
  gavaksha(B, x + nx * (d - 0.08), y + H * 1.17, z + nz * (d - 0.08), nx, nz, W * 0.42, 0.42);
}
// शिखराचा सपाट माथा: स्कंध → खाचांचे कडे → तबकडी (आज दिसणारे रूप)
function summit(B, x, y, z, r) {
  sweep(B, 'light', rathaPlan(r * 2.04, 0.6), PROF.kapota(r * 0.2, r * 0.13), x, y, z); y += r * 0.2;
  B.cyl('dark', r * 0.7, r * 0.76, r * 0.34, x, y, z, 16);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.box('stone', r * 0.17, r * 0.34, r * 0.24, x + Math.cos(a) * r * 0.76, y, z + Math.sin(a) * r * 0.76, -a); }
  y += r * 0.34;
  B.cyl('stone', r * 0.96, r * 0.86, r * 0.2, x, y, z, 24); y += r * 0.2;
  B.cyl('light', r * 0.66, r * 0.74, r * 0.14, x, y, z, 24); return y + r * 0.14;
}
// भूमिज शिखर: चार सलग लता (बारीक गवाक्ष-जाळीचे निमुळते पट्टे) + चार कोपऱ्यांत कूटस्तंभांच्या उभ्या-आडव्या रांगा
function shikhara(B, x, z, y, w, h, tiers = 15, rows = 5, survey = false) {
  const rad = (t) => (w / 2) * (1 - (survey ? .57 : .53) * Math.pow(t, survey ? 1.35 : 1.48));
  const n = Math.round(rows * 1.35), Q = 0.92, total = (1 - Math.pow(Q, n)) / (1 - Q), big = w > 4;
  const FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let yy = y;
  for (let k = 0; k < n; k++) {
    const hk = (h * Math.pow(Q, k)) / total, r = rad((yy - y + hk * 0.45) / h), core = corePlan(r * 1.56);
    sweep(B, 'dark', core, [[0, 0, 0.3], [0, hk * 0.86, 0.3]], x, yy, z, false);
    sweep(B, 'stone', core, PROF.kapota(hk * 0.14, r * 0.07), x, yy + hk * 0.86, z);
    for (const [nx, nz] of FACES) for (const side of [-1, 1]) for (const [u, s] of big ? [[0.36, 0.21], [0.6, 0.22]] : [[0.5, 0.32]]) {
      const d = r * (0.99 - s * 0.55);
      kutaStambha(B, x + nx * d + nz * side * u * r, yy, z + nz * d - nx * side * u * r, s * r * (survey ? 1.08 : 1), hk * 1.02, k ? [] : [[nx, nz]]);
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) kutaStambha(B, x + a * r * 0.85, yy, z + b * r * 0.85, r * (big ? 0.24 : 0.29), hk * 1.05, k ? [] : [[a, 0], [0, b]]);
    if (survey) {
      for(const [nx,nz] of FACES)for(const side of [-1,1]){
        for(const u of [.36,.6,.85]){
          const d=r*(u>.8?.85:.87);
          const X=x+nx*d+nz*side*u*r,Z=z+nz*d-nx*side*u*r;
          B.lathe('band',[[.121,0],[.128,.043],[.094,.07],[.1,.13],[.08,.17],[.073,.31],[.1,.348],[.092,.37],[.12,.394]].map(([a,b])=>[a*r,b*hk]),X,yy,Z,12);
          for(const level of [.57,.68,.79]){
            const rad=(.16-(level-.57)*.29)*r;
            B.lathe('band',[[rad*.8,0],[rad,.03],[rad*.96,.066],[rad*.82,.09]],X,yy+hk*level,Z,12);
          }
        }
      }
    }
    yy += hk;
  }
  // लता
  const seg = 9, front = (t) => rad(t) * 1.015 + w * 0.012, hw = (t) => rad(t) * 0.215;
  for (const [nx, nz] of FACES) {
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, y0 = y + t0 * h, y1 = y + t1 * h;
      wedge(B, 'gava', x, z, nx, nz, y0, y1, front(t0), front(t1), hw(t0), hw(t1));
      for (const k of [-1, 1]) wedge(B, 'light', x + nz * k * (hw(t0) + hw(t1)) / 2, z - nx * k * (hw(t0) + hw(t1)) / 2, nx, nz, y0, y1, front(t0) + 0.06, front(t1) + 0.06, w * 0.01, w * 0.01);   // लतेच्या कडा
    }
  }
  // पायथ्याचे देवकोष्ठ; पूर्वेला शुकनास (दोन मजली दर्शनी कमान)
  for (const [nx, nz] of FACES) {
    const east = nx === 1;
    rathika(B, x, z, y, nx, nz, rad(0) * 1.02 + (east ? w * 0.035 : 0), w * (east ? 0.34 : 0.2), h * (east ? 0.13 : 0.07));
  }
  rathika(B, x, z, y + h * 0.23, 1, 0, rad(0.24) + w * 0.03, w * 0.26, h * 0.09);
  if (survey) {
    B.cyl('dark', rad(1)*.96, rad(1)*1.09,.18,x,y+h-.18,z,24);
    return y+h;
  }
  return summit(B, x, y + h, z, rad(1));
}

// कीचक-हस्त (नागमोडी आधार)
function bracket(B, x, y, z, reach, h, thick, ry) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(reach * 0.2, 0); s.quadraticCurveTo(reach * 0.25, h * 0.55, reach * 0.62, h * 0.55); s.quadraticCurveTo(reach, h * 0.62, reach, h); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -thick / 2);
  B.add('dark', g, x, y, z, ry);
}
// हेमाडपंती स्तंभ: कुंभिका → चौरस (मूर्ती) → अष्टकोन → षोडशकोन → वर्तुळ → कलश/आमलक शीर्ष → हस्त
function pillar(B, x, z, y, h, r = 0.32) {
  const R = r / 0.32, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let yy = y;
  for (const [m, k, t] of [['stone', 2.9, 0.15], ['light', 2.55, 0.08], ['dark', 2.3, 0.05], ['light', 2.6, 0.08]]) { B.box(m, r * k, t, r * k, x, yy, z); yy += t; }
  const sq = h * 0.27; B.box('stone', r * 2.08, sq, r * 2.08, x, yy, z);
  for (const [nx, nz] of DIR) B.box('panel', nx ? 0.04 : r * 1.56, sq * 0.82, nx ? r * 1.56 : 0.04, x + nx * r * 1.05, yy + sq * 0.09, z + nz * r * 1.05);
  yy += sq;
  B.box('light', r * 2.32, 0.07, r * 2.32, x, yy, z); yy += 0.07;
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.lathe('stone', [[r * 0.34, 0], [0, r * 0.7]], x + a * r * 0.78, yy, z + b * r * 0.78, 4);   // कोपऱ्यावरील त्रिकोण
  B.cyl('stone', r * 1.0, r * 1.04, h * 0.22, x, yy, z, 8, Math.PI / 8); yy += h * 0.22;
  B.lathe('light', [[r, 0], [r * 1.14, 0.03], [r * 1.14, 0.06], [r * 0.96, 0.09]], x, yy, z, 12); yy += 0.09;
  B.cyl('band', r * 1.04, r * 1.04, h * 0.08, x, yy, z, 14); yy += h * 0.08;
  B.cyl('stone', r * 0.9, r * 0.96, h * 0.1, x, yy, z, 12); yy += h * 0.1;
  B.cyl('carved', r * 0.98, r * 0.98, h * 0.07, x, yy, z, 14); yy += h * 0.07;
  B.lathe('light', [[0.9, 0], [0.86, 0.05], [1.22, 0.11], [0.94, 0.16], [1.5, 0.22], [1.58, 0.27], [1.05, 0.32]].map(([a, b]) => [a * r, b]), x, yy, z, 14); yy += 0.32;
  const left = y + h - yy;                                                        // भरणी + हस्त
  B.box('stone', r * 2.1, left, r * 2.1, x, yy, z);
  for (const [nx, nz] of DIR) bracket(B, x + nx * r * 1.03, yy, z + nz * r * 1.03, r * 1.25, left - 0.1 * R, r * 1.15, Math.atan2(-nz, nx));
  B.box('light', r * 3.3, 0.14 * R, r * 3.3, x, y + h - 0.14 * R, z);
}
// फांसना छत: तिरकी पाखी + थरांवर थर, घंटा-कूट, गवाक्ष, वर घंटा-आमलक
function slope(B, m, wb, db, wt, dt, h, x, y, z) {   // आयताकार छिन्न-पिरॅमिड
  const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setX(i, p.getX(i) * (top ? wt : wb)); p.setZ(i, p.getZ(i) * (top ? dt : db)); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); B.add(m, flat, x, y + h / 2, z);
}
function bell(B, x, y, z, s, h) {
  B.lathe('stone', [[0.95, 0], [0.62, 0.2], [0.72, 0.38], [0.14, 0.72], [0.24, 0.84], [0, 1]].map(([r, t]) => [r * s, t * h]), x, y, z, 5);
}
function tierRoof(B, x, z, y, w, d, n) {
  slope(B, 'stone', w + 1.15, d + 1.15, w * 0.97, d * 0.97, 0.3, x, y, z);        // उतरती पाखी (छाद्य)
  B.box('dark', w + 1.05, 0.05, d + 1.05, x, y - 0.045, z); B.box('light', w * 0.98, 0.08, d * 0.98, x, y + 0.3, z); y += 0.38;
  const F = (i) => 1 - 0.76 * Math.pow(i / n, 1.7), th = w > 8 ? 1.16 : 1;        // बहिर्वक्र (गोलसर) पिरॅमिड
  for (let i = 0; i < n; i++) {
    const f = F(i), ww = w * f, dd = d * f, s = 0.14 + 0.07 * f;
    B.box('band', ww * 0.86, 0.19 * th, dd * 0.86, x, y, z); y += 0.19 * th;
    slope(B, 'stone', ww + 0.22, dd + 0.22, w * F(i + 1) * 0.9, d * F(i + 1) * 0.9, 0.19 * th, x, y, z);
    B.box('light', ww + 0.25, 0.05, dd + 0.25, x, y - 0.01, z); y += 0.19 * th;
    const nx = Math.max(2, Math.round(ww / 0.8)), nz = Math.max(2, Math.round(dd / 0.8)), at = y - 0.17 * th;
    for (const k of [-1, 1]) {
      for (let j = 0; j <= nx; j++) { const c = j === 0 || j === nx; if (!c && Math.abs(j / nx - 0.5) < 0.13) continue; bell(B, x - ww * 0.46 + (ww * 0.92 * j) / nx, at, z + k * dd * 0.46, s * (c ? 1.35 : 0.85), c ? 0.55 : 0.34); }
      for (let j = 1; j < nz; j++) { if (Math.abs(j / nz - 0.5) < 0.13) continue; bell(B, x + k * ww * 0.46, at, z - dd * 0.46 + (dd * 0.92 * j) / nz, s * 0.85, 0.34); }
      if (i % 2) continue;
      const R = Math.min(ww, dd) * (i ? 0.065 : 0.085);
      gavaksha(B, x, at, z + k * (dd / 2 + 0.06), 0, k, R, 0.14); gavaksha(B, x + k * (ww / 2 + 0.06), at, z, k, 0, R, 0.14);
    }
  }
  const m = Math.min(w, d), f = F(n), br = m * 0.17;   // वरची घंटा व छोटा आमलक
  B.box('light', w * f + 0.2, 0.12, d * f + 0.2, x, y, z); y += 0.12;
  B.lathe('stone', [[1.0, 0], [1.05, 0.14], [0.95, 0.26], [0.86, 0.48], [0.64, 0.64], [0.4, 0.7]].map(([r, t]) => [r * br, t * br]), x, y, z, 16);
  return amalaka(B, x, y + br * 0.68, z, m * 0.055);
}
function doorway(B, x, z, y, w, h, face, open) {   // अनेक शाखांची कोरीव द्वारचौकट; face = ±1 (x दिशा)
  if (!open) B.box('void', 0.06, h, w, x, y, z);
  [['carved', 0.1], ['light', 0.07], ['band', 0.16], ['dark', 0.1]].reduce((off, [m, t], i) => {
    const fx = x + face * (0.03 + (3 - i) * 0.035);
    for (const k of [-1, 1]) B.box(m === 'carved' || m === 'band' ? 'panel' : m, 0.14 - i * 0.012, h + off + t, t, fx, y, z + k * (w / 2 + off + t / 2));
    B.box(m, 0.14 - i * 0.012, t, w + 2 * (off + t), fx, y + h + off, z);
    return off + t;
  }, 0);
  for (const k of [-1, 1]) B.box('panel', 0.2, h * 0.34, 0.26, x + face * 0.14, y, z + k * (w / 2 + 0.12));   // द्वारपाल
  B.box('carved', 0.24, 0.4, w + 1.1, x + face * 0.06, y + h + 0.45, z); B.box('gold', 0.05, 0.05, w + 0.3, x + face * 0.17, y + h + 0.02, z);
  B.box('panel', 0.08, 0.36, 0.34, x + face * 0.2, y + h + 0.45, z);                  // ललाटबिंब
  B.box('light', 0.36, 0.09, w + 1.3, x + face * 0.1, y + h + 0.85, z);
  B.box('stone', 0.3, 0.07, w + 0.1, x + face * 0.12, y, z);                          // उंबरठा
  B.cyl('light', 0.55, 0.62, 0.07, x + face * 0.55, y, z, 24);                       // चंद्रशिळा
}

function smallShrine(B, sx, sz, face, y0 = PLAT.h) {   // face: +1 = +x कडे तोंड
  const cx = sx - face * 0.9;
  const y = mouldings(B, cx, sz, 2.7, y0, [[0.22, 0.42], [0.1, 0.28, 'light'], [0.3, 0.2, 'band'], [0.14, 0.34, 'dark'], [0.12, 0.14, 'light']]);
  wall(B, cx, sz, 2.7, y, 2.8, face);
  const top = mouldings(B, cx, sz, 2.7, y + 2.8, [[0.16, 0.42, 'light'], [0.14, 0.25, 'dark'], [0.14, 0.38, 'stone']]);
  shikhara(B, cx, sz, top, 3.0, 5.3, 10, 3);
  for (const k of [-1, 1]) pillar(B, sx + face * 0.9, sz + k * 1.15, y, 2.8, 0.2);
  B.box('band', 1.9, 0.3, 2.9, sx + face * 0.1, y0, sz); B.box('light', 2.0, y - y0 - 0.3, 3.0, sx + face * 0.1, y0 + 0.3, sz);
  doorway(B, sx + face * 0.55, sz, y, 1.3, 2.05, face, true);
  sanctum.shrineFront(B, sx, sz, face, y);
  B.box('carved', 1.7, 0.34, 3.3, sx + face * 0.6, y + 2.8, sz);
  tierRoof(B, sx + face * 0.6, sz, y + 3.14, 2.1, 3.1, 4);
  collide(sx - face * 0.9, sz, 3.4, 3.4, y0, y0 + 9);
  camBlocks.push({ x1: sx - 2.9, x2: sx + 2.9, z1: sz - 2.2, z2: sz + 2.2, y1: y0, y2: y0 + 10.5 });
  for (const k of [-1, 1]) collide(sx + face * 0.9, sz + k * 1.15, 0.6, 0.6, y0, y0 + 4);
}

function masonry() {
  const std = (tex, o = {}) => weathered(new THREE.MeshStandardMaterial({ roughness: 0.93, ...tex, ...o }));
  const mats = {   // काळा बेसाल्ट: गडद, थोडा तांबूस-राखाडी
    stone: std(ashlar('#575250', 7)), dark: std(ashlar('#47433f', 9)), light: std(ashlar('#625c58', 5, { lichen: 0.003 })), rubble: std(rough('#4b4744')),
    flower: std(lozenge('#665c50')),
    carved: std(frieze('#5f5854')), band: std(ornament('#5c5551')), panel: std(panel('#605955')), gava: std(arches('#58524f')),
    paving: std(paving('#635f5c'), { roughness: 1 }),
    nandi: new THREE.MeshStandardMaterial({ ...ashlar('#3d3633', 2, { strength: 0.5, lichen: 0 }), roughness: 0.38, metalness: 0.15 }),
    saffron: new THREE.MeshStandardMaterial({ color: '#ff7a14', roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f0b93a', roughness: 0.28, metalness: 0.95 }),
    void: new THREE.MeshBasicMaterial({ color: '#0b0705' }),
  };
  mats.path = weathered(new THREE.MeshStandardMaterial({ map: mats.paving.map, normalMap: mats.paving.normalMap, color: new THREE.Color(1.75, 1.55, 1.38), roughness: 1 }), 0.35);
  return mats;
}

// Shared stonework for the separate architectural walkthrough.
export const architecture = { Builder, masonry, collide, pillar, doorway, wall, mouldings,
  makara, shikhara, tierRoof, smallShrine, gavaksha, bell, gajathara, rectPlan };

export function buildWorld(scene) {
  const mats = masonry();
  const world = new THREE.Group(); scene.add(world);
  const B = Builder(mats);

  // जगती: कोरीव थरांचा चौथरा — खुर, कपोत, खाच, कुंभ, कपोत, जंघा, दंतपट्टी, कपोत, माथ्याची शिळा
  B.box('dark', PLAT.x * 2, PLAT.h - 0.12, PLAT.z * 2, 0, 0, 0);
  const rim = rectPlan(PLAT.x, PLAT.z);
  for (const [y, h, out, m, prof] of [[0, 0.22, 0.55, 'stone', 'flat'], [0.22, 0.1, 0.26, 'dark', 'flat'], [0.32, 0.24, 0.52, 'light', 'kumbha'], [0.56, 0.14, 0.14, 'dark', 'flat'], [0.7, 0.22, 0.45, 'stone', 'flat'],
    [0.92, 0.1, 0.18, 'band', 'flat'], [1.02, 0.2, 0.43, 'light', 'kapota'], [1.22, 0.42, 0.12, 'stone', 'flat'], [1.64, 0.12, 0.2, 'dark', 'flat'], [1.76, 0.24, 0.48, 'light', 'kapota'], [2.0, 0.2, 0.36, 'stone', 'flat']])
    sweep(B, m, rim, PROF[prof](h, out), 0, y, 0, false);
  for (const [len, other, alongX] of [[PLAT.x, PLAT.z, true], [PLAT.z, PLAT.x, false]]) {
    const put = (m, bw, bh, bd, v, y, out) => { for (const s of [-1, 1]) B.box(m, alongX ? bw : bd, bh, alongX ? bd : bw, alongX ? v : s * (other + out), y, alongX ? s * (other + out) : v); };
    for (let v = -len + 0.6; v < len - 0.3; v += 1.2) { put('stone', 0.26, 0.42, 0.1, v, 1.22, 0.15); put('light', 0.36, 0.07, 0.14, v, 1.57, 0.17); }   // अर्धस्तंभ
    for (let v = -len + 0.3; v < len - 0.1; v += 0.42) put('stone', 0.2, 0.11, 0.2, v, 1.64, 0.25);                                                        // दंतपट्टी
  }
  B.box('paving', PLAT.x * 2, 0.12, PLAT.z * 2, 0, PLAT.h - 0.12, 0);
  let jit = 11; const jr = () => (jit = (jit * 16807) % 2147483647) / 2147483647;
  for (const s of STAIRS) {
    const N = 10, ax = s.axis === 'x', len = ax ? s.x2 - s.x1 : s.z2 - s.z1, wide = ax ? s.z2 - s.z1 : s.x2 - s.x1;
    const mid = ax ? (s.z1 + s.z2) / 2 : (s.x1 + s.x2) / 2, start = ax ? s.x1 : s.dir > 0 ? s.z1 : s.z2, dir = ax ? 1 : s.dir;
    const put = (m, w, h, d, along, across, y) => (ax ? B.box(m, d, h, w, along, y, across) : B.box(m, w, h, d, across, y, along));
    for (let i = 0; i < N; i++) {
      const h = PLAT.h * (N - i) / N, d = len / N, c = start + dir * d * (i + 0.5);
      put('dark', wide - i * 0.02, h - 0.09, d, c, mid, 0);
      for (let u = -wide / 2; u < wide / 2 - 0.05;) {   // झिजलेल्या मोठ्या पायरी-शिळा
        let bw = 0.9 + jr() * 1.1; if (wide / 2 - u - bw < 0.6) bw = wide / 2 - u;
        put(jr() < 0.5 ? 'stone' : 'light', bw - 0.025, 0.1, d + 0.03 + jr() * 0.04, c + dir * (jr() - 0.3) * 0.03, mid + u + bw / 2, h - 0.1 - jr() * 0.018);
        u += bw;
      }
      // कठडे
      for (const k of [-1, 1]) { put('stone', 0.34, h + 0.3, d, c, mid + k * (wide / 2 + 0.17), 0); put('light', 0.46, 0.09, d + 0.02, c, mid + k * (wide / 2 + 0.17), h + 0.3); put('dark', 0.38, 0.06, d, c, mid + k * (wide / 2 + 0.17), h + 0.1); }
    }
    for (const k of [-1, 1]) {   // पायथ्याचे हत्तीसोंड-दगड
      const c = start + dir * (len - 0.16), a = mid + k * (wide / 2 + 0.17), end = PLAT.h / N;
      put('stone', 0.46, end + 0.42, 0.34, c, a, 0);
      const g = new THREE.CylinderGeometry(0.19, 0.19, 0.46, 12); g.rotateZ(Math.PI / 2); B.add('light', g, ax ? c : a, end + 0.42, ax ? a : c, ax ? Math.PI / 2 : 0);
    }
    for (let j = 0; j < 3; j++) for (const k of [-1, 1]) {
      const c = start + dir * (len * (j + 0.5) / 3), a = mid + k * (wide / 2 + 0.17), t = len / 3;
      collide(ax ? c : a, ax ? a : c, ax ? t : 0.34, ax ? 0.34 : t, 0, PLAT.h * (1 - j / 3) + 0.35);
    }
    // पायथ्याची अर्धवर्तुळाकार शिळा (चंद्रशिळा)
    const foot = start + dir * len, a0 = ax ? 0 : s.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    for (const [r, h, m] of [[wide * 0.34, 0.05, 'light'], [wide * 0.22, 0.1, 'stone']]) B.add(m, new THREE.CylinderGeometry(r, r + 0.03, h, 32, 1, false, a0, Math.PI), ax ? foot : mid, h / 2, ax ? mid : foot);
  }

  // ----- मुख्य मंदिर: गर्भगृह → अंतराळ → सभामंडप -----
  const y0 = PLAT.h;
  sanctum.init(SHRINES);
  const G = Builder(sanctum.mats(mats));                 // आतील अस्तर (कमी उजेडाचे दगड)
  const y = mouldings(B, -9, 0, 7, y0, [[0.34, 0.6], [0.14, 0.42, 'light'], [0.35, 0.34, 'dark'], [0.23, 0.34, 'carved'], [0.14, 0.52, 'light'], [0.2, 0.18]]);
  wall(B, -9, 0, 7, y, 4.5, 1);
  makara(B, -9, y0 + 1.14, -4.19);
  const eave = mouldings(B, -9, 0, 7, y + 4.5, [[0.2, 0.55, 'light'], [0.26, 0.3, 'carved'], [0.14, 0.62, 'light'], [0.2, 0.25, 'dark']]);
  const top = shikhara(B, -9, 0, eave, 7.8, 11.2, 18, 6);
  camBlocks.push({ x1: -13.3, x2: -4.7, z1: -4.3, z2: 4.3, y1: y0, y2: 30 }, { x1: -5.2, x2: -2.8, z1: -2.5, z2: 2.5, y1: y0, y2: 9 });
  for (const k of [-1, 1]) B.box('stone', 2.4, 5.4, 1.2, -4, y0, k * 1.9);        // अंतराळ: दोन भिंती आणि वरचा भाग
  B.box('stone', 2.4, 2.2, 2.6, -4, y0 + 3.2, 0); sanctum.front(B);
  for (const [h0, h, o, m] of [[0, 0.3, 0.3, 'light'], [0.6, 0.36, 0.1, 'carved'], [4.2, 0.4, 0.12, 'carved'], [5.0, 0.2, 0.35, 'light']]) for (const k of [-1, 1]) B.box(m, 2.4, h, o, -4, y0 + h0, k * (2.5 + o / 2));
  for (const k of [-1, 1]) B.box('panel', 1.0, 2.2, 0.12, -4, y0 + 1.4, k * 2.56);
  tierRoof(B, -4, 0, y0 + 5.4, 2.0, 4.6, 3);
  doorway(B, -2.75, 0, y0, 1.6, 2.6, 1, true);
  B.cyl('light', 0.55, 0.6, 0.03, -1.2, y0, 0, 32); B.cyl('dark', 0.26, 0.34, 0.07, -1.2, y0, 0, 8);      // कूर्म-शिळा
  B.cyl('dark', 0.08, 0.1, 0.06, -1.6, y0, 0, 8); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.box('dark', 0.16, 0.05, 0.09, -1.2 + a * 0.26, y0, b * 0.26, a * b * 0.7);
  sanctum.build(G, world, collide); G.finish(world);

  // सभामंडप (आत चालता येते) — पूर्व, दक्षिण, उत्तर मुखमंडप
  const R = Builder(mats);   // छत वेगळे: खेळाडू आत असताना लपते
  const M = { x1: -3, x2: 7, z1: -5, z2: 5 };
  for (const x of [-2.4, 0.8, 4, 6.4]) for (const z of [-4.4, -1.9, 1.9, 4.4]) {
    if (x === -2.4 && Math.abs(z) < 3) continue;
    pillar(B, x, z, y0, 4.4); collide(x, z, 0.75, 0.75, y0, y0 + 4.4);
  }
  for (const [wx, wz, w, d] of [[-1.3, 5, 3.2, 0.5], [5.4, 5, 3.0, 0.5], [-1.3, -5, 3.2, 0.5], [5.4, -5, 3.0, 0.5], [7, 3.4, 0.5, 2.8], [7, -3.4, 0.5, 2.8]]) {
    B.box('stone', w + 0.1, 0.16, d + 0.1, wx, y0, wz); B.box('light', w + 0.22, 0.09, d + 0.22, wx, y0 + 0.16, wz);
    B.box('band', w, 0.16, d, wx, y0 + 0.25, wz); B.box('dark', w - 0.04, 0.21, d - 0.04, wx, y0 + 0.41, wz);
    B.box('carved', w + 0.08, 0.48, d + 0.08, wx, y0 + 0.62, wz); B.box('light', w + 0.3, 0.14, d + 0.3, wx, y0 + 1.1, wz); collide(wx, wz, w, d, y0, y0 + 1.3);
    // कक्षासन: बाहेर कललेली पाठ, वर वामन-स्तंभ
    const alongX = w > d, out = alongX ? Math.sign(wz) : Math.sign(wx - 2), len = alongX ? w : d;
    const along = (m, bl, bh, bt, u, y, o) => B.box(m, alongX ? bl : bt, bh, alongX ? bt : bl, wx + (alongX ? u : out * o), y, wz + (alongX ? out * o : u));
    for (let u = -len / 2 + 0.2; u < len / 2 - 0.1; u += 0.55) along('stone', 0.13, 0.5, 0.1, u, y0 + 0.62, 0.3);
    B.add('carved', new THREE.BoxGeometry(alongX ? w : 0.12, 0.55, alongX ? 0.12 : d), wx + (alongX ? 0 : out * 0.34), y0 + 1.46, wz + (alongX ? out * 0.34 : 0), 0, alongX ? out * 0.33 : 0, alongX ? 0 : -out * 0.33);
    along('light', len + 0.06, 0.07, 0.17, 0, y0 + 1.7, 0.43);
    for (const u of [-len * 0.3, len * 0.3]) {
      along('stone', 0.3, 0.14, 0.3, u, y0 + 1.24, -0.02); along('panel', 0.24, 0.6, 0.24, u, y0 + 1.38, -0.02); along('light', 0.3, 0.08, 0.3, u, y0 + 1.98, -0.02);
      B.cyl('stone', 0.105, 0.115, 1.7, wx + (alongX ? u : -out * 0.02), y0 + 2.06, wz + (alongX ? -out * 0.02 : u), 8, Math.PI / 8);
      B.lathe('light', [[0.11, 0], [0.19, 0.08], [0.13, 0.12], [0.2, 0.2], [0.14, 0.26]], wx + (alongX ? u : -out * 0.02), y0 + 3.76, wz + (alongX ? -out * 0.02 : u), 10);
      along('light', 0.75, 0.16, 0.3, u, y0 + 4.02, -0.02); along('dark', 0.34, 0.22, 0.34, u, y0 + 4.18, -0.02);
    }
  }
  const cx = (M.x1 + M.x2) / 2;
  // तुळया व वितान (छताचा आतला भाग): फिरवलेल्या चौरसांनी अष्टकोन, वर लहान होत जाणारी वर्तुळे, मध्ये पद्मशिळा
  for (const k of [-1, 1]) {
    R.box('carved', 10.6, 0.4, 0.46, cx, y0 + 4.4, k * 4.4); R.box('carved', 0.46, 0.4, 8.4, cx + k * 5.07, y0 + 4.4, 0);
    R.box('stone', 10.6, 0.3, 2.3, cx, y0 + 4.82, k * 4.15); R.box('stone', 2.3, 0.3, 6.0, cx + k * 4.15, y0 + 4.82, 0);
    R.box('band', 6.4, 0.34, 0.3, cx, y0 + 4.42, k * 3.05); R.box('band', 0.3, 0.34, 5.8, cx + k * 3.05, y0 + 4.42, 0);
    for (const j of [-1, 1]) R.box('dark', 2.0, 0.2, 2.0, cx + k * 2.7, y0 + 4.62, j * 2.7, Math.PI / 4);
  }
  R.box('light', 11.1, 0.1, 11.1, cx, y0 + 5.05, 0);
  for (let i = 0; i < 5; i++) {
    const r = 2.75 - i * 0.48, yy = y0 + 4.62 + i * 0.09;
    R.add(i % 2 ? 'stone' : 'light', new THREE.TorusGeometry(r, 0.12, 5, i ? 32 : 8), cx, yy, 0, i ? 0 : Math.PI / 8, Math.PI / 2);
    const nc = Math.round(r * 7);
    for (let j = 0; j < nc; j++) { const a = (j / nc) * Math.PI * 2 + i * 0.3; R.lathe('light', [[0, -0.16], [0.07, -0.05], [0.09, 0.02], [0, 0.06]], cx + Math.cos(a) * (r - 0.1), yy - 0.04, Math.sin(a) * (r - 0.1), 6); }
  }
  R.lathe('light', [[0, -0.66], [0.12, -0.58], [0.07, -0.5], [0.24, -0.4], [0.18, -0.3], [0.45, -0.18], [0.36, -0.08], [0.6, 0], [0, 0.02]], cx, y0 + 5.04, 0, 16);
  tierRoof(R, cx, 0, y0 + 5.15, 10.4, 10.4, 10);
  // मुखमंडप
  for (const [px, pz, w, d, ax] of [[8.4, 0, 2.6, 4.6, 'x'], [2, 6.4, 4.6, 2.6, 'z'], [2, -6.4, 4.6, 2.6, 'z']]) {
    for (const k of [-1, 1]) {
      const qx = ax === 'x' ? px + 0.9 : px + k * 1.85, qz = ax === 'x' ? k * 1.85 : pz + Math.sign(pz) * 0.9;
      pillar(B, qx, qz, y0, 3.6, 0.27); collide(qx, qz, 0.65, 0.65, y0, y0 + 3.6);
    }
    R.box('carved', w + 0.4, 0.45, d + 0.4, px, y0 + 3.6, pz); tierRoof(R, px, pz, y0 + 4.05, w, d, 4);
    for (let i = 0; i < 3; i++) R.add('light', new THREE.TorusGeometry(0.95 - i * 0.28, 0.08, 5, i % 2 ? 24 : 8), px, y0 + 3.56 - i * 0.04, pz, 0, Math.PI / 2);
    R.lathe('light', [[0, -0.3], [0.09, -0.22], [0.05, -0.16], [0.22, -0.06], [0.16, 0]], px, y0 + 3.54, pz, 12);
    const ox = ax === 'x' ? 1 : 0, oz = ax === 'x' ? 0 : Math.sign(pz);      // दर्शनी त्रिकोणी कोष्ठ
    rathika(R, px, pz, y0 + 4.36, ox, oz, (ox ? w : d) / 2 + 0.3, 1.25, 0.55);
  }

  // ----- नंदी मंडप -----
  const ny = mouldings(B, 14, 0, 3.9, y0, [[0.14, 0.3], [0.1, 0.18, 'band'], [0.08, 0.26, 'light']]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { pillar(B, 14 + a * 1.9, b * 1.9, ny, 3.3, 0.27); collide(14 + a * 1.9, b * 1.9, 0.7, 0.7, y0, y0 + 5); }
  R.box('carved', 4.9, 0.42, 4.9, 14, ny + 3.3, 0);
  for (let i = 0; i < 3; i++) R.add('light', new THREE.TorusGeometry(1.5 - i * 0.42, 0.1, 5, i % 2 ? 24 : 8), 14, ny + 3.26 - i * 0.05, 0, 0, Math.PI / 2);
  R.lathe('light', [[0, -0.36], [0.11, -0.27], [0.06, -0.2], [0.3, -0.08], [0.22, 0]], 14, ny + 3.3, 0, 12);
  tierRoof(R, 14, 0, ny + 3.72, 4.6, 4.6, 5);
  sanctum.nandi(B, 14.15, ny, 0); collide(14.2, 0, 3, 1.8, y0, y0 + 2.6);

  // ----- चार उपमंदिरे -----
  for (const s of SHRINES) smallShrine(B, s.x, s.z, s.x < 0 ? 1 : -1);

  // ध्वज-स्तंभ
  B.cyl('dark', 0.05, 0.05, 3.6, -9, top - 0.2, 0, 8);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.add('nandi', new THREE.CylinderGeometry(0.025, 0.025, 1.35, 5), -9 + a * 0.22, top + 0.6, b * 0.22, 0, -b * 0.33, a * 0.33);   // लोखंडी चौकट
  B.box('nandi', 0.04, 0.04, 0.44, -9, top + 3.45, 0); for (const k of [-0.2, 0, 0.2]) B.box('nandi', 0.04, k ? 0.3 : 0.45, 0.04, -9, top + 3.45, k);   // त्रिशूळ
  // जगतीभोवतीची फरसबंदी (बाकी वाटा, तटबंदी surroundings.js मध्ये)
  B.box('paving', 46, 0.04, 36, 0, 0, 0);
  B.finish(world);
  const roof = R.finish(new THREE.Group()); world.add(roof);

  // भगवा ध्वज
  const flag = makeFlag(2.2, 1.25);
  flag.mesh.position.set(-9, top + 2.55, 0); world.add(flag.mesh);

  // सुवर्ण कलश — खेळ जिंकल्यावरच दिसतो
  const kalash = new THREE.Group();
  const part = (g, yy) => { const m = new THREE.Mesh(g, mats.gold); m.position.y = yy; kalash.add(m); };
  part(new THREE.SphereGeometry(0.65, 20, 14), 0.6); part(new THREE.CylinderGeometry(0.25, 0.45, 0.35, 16), 1.3);
  part(new THREE.SphereGeometry(0.3, 16, 10), 1.65); part(new THREE.ConeGeometry(0.16, 0.7, 12), 2.2);
  kalash.position.set(-9, top - 0.1, 0); kalash.visible = false; world.add(kalash);

  // ----- निसर्ग -----
  const nature = buildNature(scene, world, collide, (x, z) => (Math.abs(x) < 23.6 && Math.abs(z) < 18.6) || (Math.abs(z) < 3 && x > 0) || (x > -1.2 && x < 4.2 && Math.abs(z) < 34) || Math.abs(Math.abs(z) - 34) < 0.8 || Math.abs(Math.abs(x) - 40) < 0.8);
  return {
    roof, kalash, sky: nature.sky, light: nature.light, mandapa: M, topY: top,
    update(t) {
      nature.update(t); flag.update(t);
    },
  };
}
