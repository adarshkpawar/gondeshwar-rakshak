// खऱ्या मानवी प्रमाणाचे पात्र: MakeHuman mesh + 23 हाडांचा सांगाडा + mesh वरच शिवलेले कपडे.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from '../assets/human/human.json';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const u16 = (s) => new Uint16Array(bytes(s).buffer);
const BODY = u16(data.body), EYES = u16(data.eyes), JI = bytes(data.ji), JW = bytes(data.jw), N = data.n, B = data.bones;
const WEIGHT = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) WEIGHT[i] = JW[i] / 255;
export const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['L', 'R']) Object.assign(PARENT, {
  [`clav_${s}`]: 'chest', [`uarm_${s}`]: `clav_${s}`, [`farm_${s}`]: `uarm_${s}`, [`hand_${s}`]: `farm_${s}`,
  [`fing_${s}`]: `hand_${s}`, [`fingb_${s}`]: `fing_${s}`, [`thigh_${s}`]: 'hips', [`shin_${s}`]: `thigh_${s}`, [`foot_${s}`]: `shin_${s}`,
});
const dom = []; for (let i = 0; i < N; i++) dom.push(B[JI[i * 4]]);
const neighbours = Array.from({ length: N }, () => new Set());
for (let t = 0; t < BODY.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) neighbours[BODY[t + a]].add(BODY[t + b]);

const cache = {};
function variant(name) {
  if (cache[name]) return cache[name];
  const v = data.variants[name], raw = new Int16Array(bytes(v.pos).buffer), pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = raw[i] / 10000;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array([...BODY, ...EYES]), 1)); g.computeVertexNormals();
  return (cache[name] = { ...v, P: pos, Nr: g.attributes.normal.array });
}

function geometry(pos, index, extra = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(JI), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(WEIGHT, 4));
  for (const [k, [arr, size]] of Object.entries(extra)) g.setAttribute(k, new THREE.BufferAttribute(arr, size));
  g.setIndex(index); g.computeVertexNormals(); return g;
}

// कपड्यांचे विभाग — सर्व मोजमाप विश्रांती-स्थितीतील (मीटर)
function regions(V, hem) {
  const p = V.pivot, eyeY = V.eye_L[1], neckY = p.neck[1], P = V.P;
  const waist = p.hips[1] + (p.chest[1] - p.hips[1]) * 0.45;
  const along = (i, a, b) => {   // a→b हाडावर किती अंतर (0..1)
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
  };
  const arm = (i, lim) => { const b = dom[i]; if (!/^(uarm|farm)_/.test(b)) return false; const s = b.slice(-1); return b[0] === 'u' ? along(i, p['uarm_' + s], p['farm_' + s]) < lim : lim > 1 && along(i, p['farm_' + s], p['hand_' + s]) < lim - 1; };
  const torso = (i) => /^(hips|spine|chest|clav|neck)/.test(dom[i]);
  const headish = (i) => dom[i] === 'head';
  const hairline = (z) => { const t = THREE.MathUtils.smoothstep(z, V.eye_L[2] - 0.11, V.eye_L[2] - 0.035); return eyeY - 0.048 + t * 0.108; };
  const SHIRT_HEM = hem ?? waist - 0.07, PANTS_TOP = waist - 0.035;
  const toY = (pos, i, y, tol) => { if (Math.abs(V.P[i * 3 + 1] - y) < tol) { pos[i * 3 + 1] = y; return true; } return false; };
  const toSleeve = (pos, i, lim) => {
    const b = dom[i], u = /^uarm_/.test(b), f = /^farm_/.test(b); if (!(u && lim <= 1) && !(f && lim > 1)) return;
    const s = b.slice(-1), a = p[(u ? 'uarm_' : 'farm_') + s], c = p[(u ? 'farm_' : 'hand_') + s], t = along(i, a, c), want = u ? lim : lim - 1;
    if (Math.abs(t - want) < 0.14) for (let k = 0; k < 3; k++) pos[i * 3 + k] += (c[k] - a[k]) * (want - t);
  };
  // साडीचा पदर: समोर उजव्या कमरेपासून डाव्या खांद्यापर्यंत तिरपा, मागे खांद्यावरून खाली
  const palluY = (x) => waist + (0.12 - x) * 1.45, PW = 0.085;
  const front = (i) => P[i * 3 + 2] > p.chest[2];
  return {
    pallu: () => (i) => {
      const x = P[i * 3], y = P[i * 3 + 1], shoulder = x > -0.175 && x < -0.045;
      if (!torso(i) || y < waist - 0.02 || y > neckY + 0.02) return false;
      return front(i) ? (Math.abs(y - palluY(x)) < PW && x > -0.19) || (shoulder && y > palluY(x)) : shoulder;
    },
    palluEdge: () => (pos, i) => {
      const x = P[i * 3], d = P[i * 3 + 1] - palluY(x);
      if (front(i) && Math.abs(Math.abs(d) - PW) < 0.028) pos[i * 3 + 1] = palluY(x) + Math.sign(d) * PW;
      else if (!front(i)) for (const e of [-0.175, -0.045]) if (Math.abs(x - e) < 0.02) pos[i * 3] = e;
    },
    shirtEdge: (sleeve = 0.62) => (pos, i) => { const nx = Math.abs(P[i * 3]), neck = neckY + 0.012 - (P[i * 3 + 2] > 0 ? Math.max(0, 0.07 - nx) * 0.55 : 0); if (!toY(pos, i, SHIRT_HEM, 0.04) && !(nx < 0.1 && toY(pos, i, neck, 0.025))) toSleeve(pos, i, sleeve); },
    pantsEdge: (bottom = 0.085) => (pos, i) => { if (!toY(pos, i, PANTS_TOP, 0.022)) toY(pos, i, bottom, 0.03); },
    shirt: (sleeve = 0.62) => (i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const neck = neckY + 0.012 - (z > 0 ? Math.max(0, 0.07 - Math.abs(x)) * 0.55 : 0); return (torso(i) && y < neck && y > SHIRT_HEM) || arm(i, sleeve); },
    pants: (bottom = 0.085) => (i) => { const y = P[i * 3 + 1]; return /^(hips|spine|thigh|shin|foot)/.test(dom[i]) && y < PANTS_TOP && y > bottom; },
    shoes: () => (i) => /^(foot|shin)/.test(dom[i]) && P[i * 3 + 1] < 0.105,
    hair: () => (i) => { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; if (!(headish(i) || dom[i] === 'neck')) return false; if (x > 0.062 && y < eyeY + 0.012 && z > -0.012 && z < 0.045) return false; return y > hairline(z) + Math.min(0.012, x * x * 4); },
    hairEdge: () => (pos, i) => { const x = Math.abs(P[i * 3]), z = P[i * 3 + 2]; const line = hairline(z) + Math.min(0.012, x * x * 4); if (Math.abs(P[i * 3 + 1] - line) < 0.014) pos[i * 3 + 1] += line - P[i * 3 + 1]; },
    // टाळूवरच्या रंगाचं मऊ मिश्रण (०..१): बाजूंचे आखूड केस पायऱ्यांशिवाय
    scalp: () => (i) => { if (!(headish(i) || dom[i] === 'neck')) return 0; const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x > 0.062 && y < eyeY + 0.012 && z > -0.012 && z < 0.045) return 0; const line = hairline(z) + Math.min(0.012, x * x * 4); return THREE.MathUtils.smoothstep(y, line - 0.034, line + 0.022); },
    crown: () => { const all = (i) => (headish(i) || dom[i] === 'neck') && P[i * 3 + 1] > eyeY + 0.052 && P[i * 3 + 1] > hairline(P[i * 3 + 2]) + 0.004; return all; },
    beard: () => (i) => { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; return headish(i) && y < V.mouth[1] + 0.022 && y > V.mouth[1] + 0.006 && x < 0.04 && z > V.mouth[2] - 0.035; },
  };
}

function piece(V, test, { thick = 0.01, smooth = 6, shape, edge } = {}) {
  const inside = new Uint8Array(N); for (let i = 0; i < N; i++) inside[i] = test(i) ? 1 : 0;
  const index = [];
  for (let t = 0; t < BODY.length; t += 3) if (inside[BODY[t]] && inside[BODY[t + 1]] && inside[BODY[t + 2]]) index.push(BODY[t], BODY[t + 1], BODY[t + 2]);
  const interior = []; for (let i = 0; i < N; i++) if (inside[i]) { let all = true; for (const n of neighbours[i]) if (!inside[n]) { all = false; break; } if (all) interior.push(i); }
  let pos = V.P.slice();
  for (let it = 0; it < smooth; it++) {
    const next = pos.slice();
    for (const i of interior) { let x = 0, y = 0, z = 0; for (const n of neighbours[i]) { x += pos[n * 3]; y += pos[n * 3 + 1]; z += pos[n * 3 + 2]; } const c = neighbours[i].size; next[i * 3] = x / c; next[i * 3 + 1] = y / c; next[i * 3 + 2] = z / c; }
    pos = next;
  }
  for (let i = 0; i < N; i++) if (inside[i]) {
    const n = [V.Nr[i * 3], V.Nr[i * 3 + 1], V.Nr[i * 3 + 2]];
    let off = thick; const push = shape?.(i, V.P[i * 3], V.P[i * 3 + 1], V.P[i * 3 + 2]) || null;
    // गुळगुळीत केल्यावरही कापड शरीराच्या बाहेरच राहावे
    const d = (pos[i * 3] - V.P[i * 3]) * n[0] + (pos[i * 3 + 1] - V.P[i * 3 + 1]) * n[1] + (pos[i * 3 + 2] - V.P[i * 3 + 2]) * n[2];
    off += Math.max(0, -d - thick * 0.6);
    for (let k = 0; k < 3; k++) pos[i * 3 + k] += n[k] * off + (push ? push[k] : 0);
  }
  if (edge) { const inner = new Set(interior); for (let i = 0; i < N; i++) if (inside[i] && !inner.has(i)) edge(pos, i); }
  return { geo: geometry(pos, index), covered: interior };
}

// चेहऱ्याचे चित्र mesh वर बसवणे: दोन डोळे + तोंड यांवरून affine
function faceAttributes(V) {
  const img = [[195 / 256, 1 - 97 / 272], [95 / 256, 1 - 101 / 272], [153 / 256, 1 - 192 / 272]];
  const pts = [V.eye_L, V.eye_R, V.mouth];
  const m = new THREE.Matrix3().set(pts[0][0], pts[0][1], 1, pts[1][0], pts[1][1], 1, pts[2][0], pts[2][1], 1).invert();
  const cu = new THREE.Vector3(img[0][0], img[1][0], img[2][0]).applyMatrix3(m), cv = new THREE.Vector3(img[0][1], img[1][1], img[2][1]).applyMatrix3(m);
  const uv = new Float32Array(N * 2), w = new Float32Array(N), ss = THREE.MathUtils.smoothstep;
  for (let i = 0; i < N; i++) {
    const x = V.P[i * 3], y = V.P[i * 3 + 1], z = V.P[i * 3 + 2];
    const u = cu.x * x + cu.y * y + cu.z, v = cv.x * x + cv.y * y + cv.z; uv[i * 2] = u; uv[i * 2 + 1] = v;
    if (dom[i] !== 'head' || z < V.eye_L[2] - 0.085) continue;
    w[i] = ss(z, V.eye_L[2] - 0.085, V.eye_L[2] - 0.03) * ss(V.Nr[i * 3 + 2], 0.05, 0.7) * ss(u, 0.02, 0.22) * (1 - ss(u, 0.8, 0.98)) * ss(v, 0.02, 0.14) * (1 - ss(v, 0.84, 0.96));
  }
  for (const i of EYES) w[i] = 1;
  return { faceUv: [uv, 2], faceW: [w, 1] };
}
function faceTexture(url, skin) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 544;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = c.getContext('2d'); g.fillStyle = skin; g.fillRect(0, 0, 512, 544);
  const img = new Image(); img.onload = () => { g.drawImage(img, 0, 0, 512, 544); t.needsUpdate = true; }; img.src = url; return t;
}
function addFaceShader(mat, tex) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.faceMap = { value: tex };
    s.vertexShader = 'attribute vec2 faceUv;\nattribute float faceW;\nvarying vec2 vFaceUv;\nvarying float vFaceW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFaceUv=faceUv;vFaceW=faceW;');
    s.fragmentShader = 'uniform sampler2D faceMap;\nvarying vec2 vFaceUv;\nvarying float vFaceW;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vFaceW>0.001){diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(faceMap,vFaceUv).rgb,vFaceW);}');
  };
  mat.customProgramCacheKey = () => 'face';
}

function skinColors(V, skin, painted) {
  const c = new Float32Array(N * 3), base = new THREE.Color(skin), lip = base.clone().lerp(new THREE.Color('#8e3b3b'), 0.55), brow = new THREE.Color('#1a1210'), t = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const x = V.P[i * 3], y = V.P[i * 3 + 1], z = V.P[i * 3 + 2], n = Math.sin(x * 911 + y * 577) * Math.sin(z * 733 + y * 389);
    t.copy(base).multiplyScalar(1 + n * 0.05);
    if(dom[i]==='head' && z > V.eye_L[2]-.046) {
      const socket=Math.hypot((Math.abs(x)-V.eye_L[0])/.028,(y-V.eye_L[1])/.016);
      t.multiplyScalar(.68+.32*THREE.MathUtils.smoothstep(socket,.55,1.36));
      const cheek=Math.hypot((Math.abs(x)-.046)/.029,(y-V.eye_L[1]+.028)/.028);
      t.r*=1+.09*(1-THREE.MathUtils.smoothstep(cheek,.08,1.));
      t.b*=.88+.12*THREE.MathUtils.smoothstep(cheek,.08,1.);
    }
    if (painted && dom[i] === 'head') {
      if (Math.abs(x) < 0.026 && Math.abs(y - V.mouth[1]) < 0.01 && z > V.mouth[2] - 0.022) t.copy(lip);
      if (Math.abs(Math.abs(x) - V.eye_L[0]) < 0.022 && y > V.eye_L[1] + 0.017 && y < V.eye_L[1] + 0.024 && z > V.eye_L[2] - 0.005) t.copy(brow);
    }
    c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b;
  }
  for (const i of EYES) {
    const e = V.P[i * 3] > 0 ? V.eye_L : V.eye_R, dx = V.P[i * 3] - e[0], dy = V.P[i * 3 + 1] - e[1], dz = V.P[i * 3 + 2] - e[2];
    const axis=dz/Math.hypot(dx,dy,dz);
    t.set(axis>.96?'#100e0c':axis>.884?'#482619':'#d9d2c8'); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b;
  }
  return c;
}

// Rest-space creases follow the cloth through skinning, including the back of the shirt.
function cloth(color, wardrobe, hem=0, neckline=0) {
  const roughness=.87;
  const material = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uniformHem = { value: hem };
    sh.uniforms.uniformNeck = { value: neckline };
    sh.vertexShader = 'varying vec3 vCloth;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vCloth = position;
      float bias = position.x * position.z * 95.;
      float folds = sin(78.*position.y + bias + 2.*sin(16.*position.x + position.y*28.));
      float waist = 1.-smoothstep(.07,.32,abs(position.y-1.04));
      float knee = 1.-smoothstep(.025,.155,abs(position.y-.465));
      float calf = sin(99.*position.y+13.*position.x+8.*position.z);
      transformed += normal * (folds * .0035 * waist + knee*calf*.0028);
    `);
    sh.fragmentShader = 'uniform float uniformHem,uniformNeck; varying vec3 vCloth;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 weave = vCloth.xy + vec2(vCloth.z*.73, vCloth.x*.12);
      float thread = sin(weave.x*720.)*sin(weave.y*810.);
      diffuseColor.rgb *= .97 + .19*thread*(1.-smoothstep(.001,.006,length(fwidth(weave))));
      float folded=sin(78.*vCloth.y + vCloth.x*vCloth.z*95. + 2.*sin(16.*vCloth.x+vCloth.y*28.));
      diffuseColor.rgb *= .95+.095*folded*(1.-smoothstep(.04,.26,abs(vCloth.y-uniformHem)));
      ${wardrobe ? `
      // Woven cross-body sash and embroidered edging, evaluated before skinning.
      float u=(vCloth.y-uniformHem)/(uniformNeck-uniformHem);
      float d=abs(vCloth.x+.144-.266*u+.007*sin(6.28*u));
      float aa=clamp(.66*fwidth(d),.0008,.014);
      float torso=1.-smoothstep(.151,.184,abs(vCloth.x));
      float mask=torso*(1.-smoothstep(.036-aa,.036+aa,d));
      float border=1.-smoothstep(.002,.002+aa,abs(d-.028));
      float repeatPattern=abs(fract(25.*vCloth.y)-.5)+d*16.;
      float silk=.55+.28*sin(52.*u+vCloth.z*29.)+.17*thread;
      vec3 fabric=mix(vec3(.27,.017,.003),vec3(.74,.145,.013),silk);
      vec3 braid=vec3(.89,.51,.126);
      fabric=mix(fabric,braid,max(border,.76*(1.-smoothstep(.245,.3+aa*27.,repeatPattern))));
      diffuseColor.rgb = mix(diffuseColor.rgb,fabric,mask);
      float waist=1.-smoothstep(.025,.028,abs(vCloth.y-uniformHem+.026));
      float trim=1.-smoothstep(.002,.002+aa,abs(abs(vCloth.y-uniformHem+.026)-.019));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.072,.029,.014),braid,trim),waist);
      ` : ''}
    `);
  };
  material.customProgramCacheKey=()=>wardrobe?'guardian-sash':'woven';
  return material;
}

// Relative displacements, shared by all actors with this face shape.
function expressions(V) {
  if (V.morphs) return V.morphs;
  const jaw = new Float32Array(N * 3), blink = new Float32Array(N * 3), lips = new Float32Array(N * 3), brow = new Float32Array(N * 3);
  const ss = THREE.MathUtils.smoothstep, eye = V.eye_L, mouth = V.mouth;
  const eyeballs = new Set(EYES);
  for (let i = 0; i < N; i++) {
    if (dom[i] !== 'head') continue;
    const x = Math.abs(V.P[i*3]), y = V.P[i*3+1], z = V.P[i*3+2];
    const lower = (1 - ss(y, mouth[1] - .012, mouth[1] + .003)) *
      ss(z, mouth[2] - .086, mouth[2] - .02) * (1 - ss(x, .025, .073));
    jaw[i*3+1] = -.015 * lower;
    jaw[i*3+2] = -.004 * lower;
    const aroundMouth=(1-ss(x,.022,.041))*(1-ss(Math.abs(y-mouth[1]),.005,.019))*ss(z,mouth[2]-.028,mouth[2]-.004);
    lips[3*i]=-V.P[3*i]*.17*aroundMouth;
    lips[3*i+2]=.0048*aroundMouth;
    const dy = y - eye[1];
    brow[3*i+1]=.0051*(1-ss(Math.abs(dy-.024),.006,.023))*(1-ss(Math.abs(x-eye[0]),.013,.032))*ss(z,eye[2]-.018,eye[2]);
    if (eyeballs.has(i)) blink[i*3+2] = -.018;
    else {
      const lid = (1 - ss(Math.abs(x - eye[0]), .011, .023)) *
        (1 - ss(Math.abs(dy), .005, .019)) * ss(z, eye[2] - .01, eye[2]);
      blink[i*3+1] = -dy * lid;
    }
  }
  return V.morphs = [jaw, blink, lips, brow].map(a => new THREE.BufferAttribute(a, 3));
}

// डोक्यावरचे कुरळे केस: वरती दाट आणि उंच, बाजूंना आखूड
function curls(V, R, color, head, origin) {
  const isHair = R.hair(), eyeY = V.eye_L[1], ss = THREE.MathUtils.smoothstep, parts = [], up = new THREE.Vector3(0, 1, 0);
  let seed = 7; const rnd = (a, b) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const loop = new THREE.TorusGeometry(0.0068, 0.0028, 4, 8, 4.8);
  for (let i = 0; i < N; i++) {
    if (!isHair(i)) continue;
    const x = V.P[i * 3], y = V.P[i * 3 + 1], z = V.P[i * 3 + 2], top = ss(y, eyeY + 0.052, eyeY + 0.092);
    if (top < 0.08) continue;
    const front = ss(z, -0.01, 0.075), n = new THREE.Vector3(V.Nr[i * 3], V.Nr[i * 3 + 1], V.Nr[i * 3 + 2]);
    for (let k = 0; k < 4; k++) {
      const g = loop.clone(), s = (0.55 + 0.6 * top) * rnd(0.75, 1.3), lift = top * (0.005 + 0.013 * front) * rnd(0.2, 1.1);
      const at = new THREE.Vector3(x + rnd(-0.007, 0.007), y + rnd(-0.004, 0.006), z + rnd(-0.007, 0.007)).addScaledVector(n, 0.004 + lift * 0.5);
      at.y += lift * 0.7;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)));
      g.applyMatrix4(new THREE.Matrix4().compose(at.sub(origin), q, new THREE.Vector3(s, s, s)));
      parts.push(g);
    }
  }
  if (!parts.length) return;
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
  mesh.castShadow = mesh.receiveShadow = true; head.add(mesh);
}

export function makeHuman(o) {
  const V = variant(o.variant || 'man'), R = regions(V, o.pallu ? V.pivot.hips[1] + 0.082 : undefined);   // साडीचा ब्लाउज कमरेच्या पट्ट्यापर्यंतच
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const bones = {}, rest = {};
  for (const n of B) { bones[n] = new THREE.Bone(); bones[n].name = n; rest[n] = new THREE.Vector3(...V.pivot[n]); }
  for (const n of B) { const par = PARENT[n]; bones[n].position.copy(rest[n]); if (par) { bones[n].position.sub(rest[par]); bones[par].add(bones[n]); } }
  rig.add(bones.hips);
  rig.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(B.map((n) => bones[n]));
  const mats = [], covered = new Uint8Array(N);
  const add = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; rig.add(m); m.bind(skeleton, new THREE.Matrix4()); mats.push(mat); return m; };
  const cover = (test, opt, mat) => { const p = piece(V, test, opt); for (const i of p.covered) covered[i] = 1; return add(p.geo, mat); };

  const hemY = V.pivot.hips[1] + (V.pivot.chest[1] - V.pivot.hips[1]) * 0.45;
  if (o.shirt) cover(R.shirt(o.sleeve), { thick: 0.013, smooth: 40, edge: R.shirtEdge(o.sleeve), shape: (i, x, y, z) => { const k = (1 - THREE.MathUtils.smoothstep(y, hemY - 0.02, hemY + 0.07)) * (o.pallu ? 0 : 0.022); return [V.Nr[i * 3] * k, 0, V.Nr[i * 3 + 2] * k]; } }, cloth(o.shirt, !!o.weapon || !!o.sash, hemY, V.pivot.neck[1]));
  const straight = (i, x, y, z) => {   // सरळ कापाची विजार: गुडघ्याखाली पायाभोवती किमान घेर, सुरकुत्या
    const d = dom[i]; if (!/^(shin|thigh)_/.test(d)) return null;
    const s = d.slice(-1), a = V.pivot[(d[0] === 's' ? 'shin_' : 'thigh_') + s], b = V.pivot[(d[0] === 's' ? 'foot_' : 'shin_') + s];
    const t = THREE.MathUtils.clamp((y - a[1]) / (b[1] - a[1]), 0, 1), cx = a[0] + (b[0] - a[0]) * t, cz = a[2] + (b[2] - a[2]) * t;
    const r = Math.hypot(x - cx, z - cz) || 1, min = d[0] === 's' ? 0.064 - t * 0.008 : 0;
    const fold = o.dhoti ? Math.sin(y * 55 + Math.atan2(z - cz, x - cx) * 7) * 0.007 : Math.sin(y * 140 + Math.atan2(z - cz, x - cx) * 3) * 0.0016 * (d[0] === 's' && t > 0.7 ? 2.4 : 1);
    const k = Math.max(0, min - r - 0.009) + fold; return [((x - cx) / r) * k, 0, ((z - cz) / r) * k];
  };
  if (o.pants) cover(R.pants(o.pantsBottom), { thick: o.dhoti ? 0.028 : 0.012, smooth: o.dhoti ? 16 : 10, shape: (i, x, y, z) => {
    const a = straight(i, x, y, z) || [0, 0, 0], tuck = THREE.MathUtils.smoothstep(y, hemY - 0.13, hemY - 0.05) * (o.shirt ? (o.dhoti ? 0.024 : 0.013) : 0);
    return [a[0] - V.Nr[i * 3] * tuck, a[1], a[2] - V.Nr[i * 3 + 2] * tuck];
  }, edge: R.pantsEdge(o.pantsBottom) }, cloth(o.pants));
  if (o.pallu) cover(R.pallu(), { thick: 0.024, smooth: 40, edge: R.palluEdge() }, cloth(o.pallu));
  if (o.shoes) {
    const sole = (i, x, y, z) => (y < 0.028 ? [0, -y * 0.65, 0] : null);
    const m = cover(R.shoes(), { thick: 0.008, smooth: 9, shape: sole }, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    const col = new Float32Array(N * 3), up = new THREE.Color(o.shoes), base = up.clone().multiplyScalar(0.35);
    for (let i = 0; i < N; i++) (V.P[i * 3 + 1] < 0.022 ? base : up).toArray(col, i * 3);
    m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  if (o.hair) {
    const eyeY = V.eye_L[1], ss = THREE.MathUtils.smoothstep;
    const shape = (i, x, y, z) => {
      const noise = Math.sin(x * 420 + z * 190 + y * 130) * Math.cos(z * 380 - y * 240) * 0.0024;
      const q = o.hairStyle === 'quiff' ? ss(y, eyeY + 0.06, eyeY + 0.125) * (0.012 + 0.014 * ss(z, -0.02, 0.09)) * (1 - ss(Math.abs(x - 0.01), 0.04, 0.085) * 0.6) : 0;
      return [V.Nr[i * 3] * noise, q + noise, V.Nr[i * 3 + 2] * noise + q * 0.25];
    };
    const p = o.curls ? piece(V, R.crown(), { thick: 0.0075, smooth: 0, shape }) : piece(V, R.hair(), { thick: o.hairStyle === 'short' ? 0.0045 : 0.0075, smooth: 0, shape, edge: R.hairEdge() });
    const mat=new THREE.MeshStandardMaterial({color:o.hair,roughness:.71,side:THREE.DoubleSide});
    mat.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 vLock;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLock=position;');
      sh.fragmentShader='varying vec3 vLock;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float curve=vLock.x*329.+89.*vLock.z+23.*sin(7.*vLock.y);
        float wisp=sin(curve)*sin(2.21*curve);
        diffuseColor.rgb*=1.+.55*wisp+.28*sin(curve*.43);
      `);
    };
    add(p.geo,mat);
    if (o.curls) curls(V, R, o.hair, bones.head, rest.head);
  }
  if (o.mustache) add(piece(V, R.beard(), { thick: 0.006, smooth: 1 }).geo, new THREE.MeshStandardMaterial({ color: o.mustache, roughness: 0.9 }));

  // उघडे शरीर (कपड्याखालचे triangles काढून) + डोळे
  const index = [];
  for (let t = 0; t < BODY.length; t += 3) if (!(covered[BODY[t]] && covered[BODY[t + 1]] && covered[BODY[t + 2]])) index.push(BODY[t], BODY[t + 1], BODY[t + 2]);
  index.push(...EYES);
  const skinCol = skinColors(V, o.skin, !o.face);
  if (o.hair && o.curls) { const scalp = R.scalp(), hc = new THREE.Color(o.hair), c = new THREE.Color(); for (let i = 0; i < N; i++) { const w = scalp(i); if (w > 0) c.fromArray(skinCol, i * 3).lerp(hc, w * .92).toArray(skinCol, i * 3); } }
  else if (o.hair) { const isHair = R.hair(), hc = new THREE.Color(o.hair); for (let i = 0; i < N; i++) if (isHair(i)) hc.toArray(skinCol, i * 3); }
  const extra = { color: [skinCol, 3] };
  if (o.face) Object.assign(extra, faceAttributes(V));
  const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.roughness ?? 0.62 });
  if (o.face) addFaceShader(skinMat, faceTexture(o.face, o.skin));
  const face = geometry(V.P, index, extra);
  if (!o.eye || o.speaks) {
    face.morphTargetsRelative = true;
    face.morphAttributes.position = expressions(V);
  }
  const skin = add(face, skinMat);
  let nextBlink = 1 + Math.random() * 3, speechTime=0;
  function expression(level, dt) {
    const weights = skin.morphTargetInfluences;
    if (!weights) return;
    weights[0] += (level - weights[0]) * (1 - Math.exp(-dt * 24));
    speechTime+=dt;
    root.userData.voiceLevel=weights[0];
    weights[2]=weights[0]*(.45+.43*Math.sin(18.7*speechTime+.9*Math.sin(5.1*speechTime)));
    weights[3]+= (weights[0]*(.66+.34*Math.cos(4.3*speechTime))-weights[3])*(1-Math.exp(-dt*5.9));
    nextBlink -= dt;
    weights[1] = Math.max(0, 1 - Math.abs(nextBlink) / 0.095);
    if (nextBlink < -0.1) nextBlink = 2.5 + Math.random() * 3;
  }

  // हाडाला कडक वस्तू जोडणे (जागा विश्रांती-स्थितीच्या निर्देशांकात)
  const attach = (bone, obj, at) => { obj.position.set(at[0] - rest[bone].x, at[1] - rest[bone].y, at[2] - rest[bone].z); bones[bone].add(obj); return obj; };
  return { root, rig, bones, rest, V, attach, mats, expression, height: V.height };
}
