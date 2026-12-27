// सर्व textures कोडमध्ये तयार होतात: दगड, कोरीव पट्टे, देवकोष्ठ, फरसबंदी, पाने, गवत.
// आधी उंची (height) रंगवायची, त्यावरून रंग आणि normal map काढायचे — त्यामुळे कोरीव काम उठून दिसते.
import * as THREE from 'three';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const gray = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
export function texture(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// height canvas -> { map, normalMap }
function relief(hc, color, { strength = 2.2, mottle = 0.2, lichen = 0.0015 } = {}) {
  const w = hc.width, h = hc.height, H = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const col = canvas(w, h), nrm = canvas(w, h), cg = col.getContext('2d'), ng = nrm.getContext('2d');
  const C = cg.createImageData(w, h), N = ng.createImageData(w, h), base = new THREE.Color(color).convertLinearToSRGB();
  const at = (x, y) => H[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  const grid = 16, noise = [...Array(grid * grid)].map(() => Math.random());
  const smooth = (x, y) => {
    const fx = (x / w) * grid, fy = (y / h) * grid, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
    const n = (i, j) => noise[((j % grid) * grid) + (i % grid)];
    return (n(x0, y0) * (1 - tx) + n(x0 + 1, y0) * tx) * (1 - ty) + (n(x0, y0 + 1) * (1 - tx) + n(x0 + 1, y0 + 1) * tx) * ty;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = at(x, y);
    let k = (0.45 + v * 0.95) * (1 - mottle / 2 + smooth(x, y) * mottle) * (0.93 + Math.random() * 0.14);
    let r = base.r * k, g = base.g * k, b = base.b * k;
    if (Math.random() < lichen) { r += 0.14; g += 0.17; b += 0.08; }
    C.data[i] = r * 255; C.data[i + 1] = g * 255; C.data[i + 2] = b * 255; C.data[i + 3] = 255;
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1);
    N.data[i] = (dx / l * 0.5 + 0.5) * 255; N.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; N.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; N.data[i + 3] = 255;
  }
  cg.putImageData(C, 0, 0); ng.putImageData(N, 0, 0);
  return { map: texture(col), normalMap: texture(nrm, false) };
}

function pits(g, w, h, n) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.6 ? '0,0,0' : '255,255,255'},${Math.random() * 0.22})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 2.2, 0, 7); g.fill(); }
}

export function ashlar(color, rows, opt) {
  const c = canvas(512), g = c.getContext('2d'), rh = 512 / rows;
  g.fillStyle = gray(30); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < rows; r++) {
    let x = -Math.random() * 90; const first = x;
    while (x < 512 + first) {
      const bw = 80 + Math.random() * 110, v = 115 + Math.random() * 55;
      for (const off of [0, 512]) {
        g.fillStyle = gray(v - 30); g.fillRect(x + off + 3, r * rh + 3, bw - 5, rh - 5);
        g.fillStyle = gray(v); g.fillRect(x + off + 7, r * rh + 7, bw - 13, rh - 13);
      }
      x += bw;
    }
  }
  pits(g, 512, 512, 4200);
  return relief(c, color, opt);
}

export function rough(color) {   // ओबडधोबड दगड (तटबंदी)
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = gray(135); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 8 + Math.random() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${Math.random() < 0.5 ? '40,40,40' : '215,215,215'},.45)`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  pits(g, 256, 256, 2600);
  return relief(c, color, { strength: 2.6, mottle: 0.45, lichen: 0.006 });
}
export function paving(color) {
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = gray(45); g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let x = (r % 2) * 70, i = 0; i < 4; i++) {
    const bw = i === 3 ? 512 + (r % 2) * 70 - x : 100 + Math.random() * 56, v = 130 + Math.random() * 40;
    for (const off of [0, -512]) {
      g.fillStyle = gray(v); g.beginPath();
      const j = () => Math.random() * 7;
      g.moveTo(x + off + 3 + j(), r * 128 + 3 + j()); g.lineTo(x + off + bw - 3 - j(), r * 128 + 3 + j()); g.lineTo(x + off + bw - 3 - j(), r * 128 + 125 - j()); g.lineTo(x + off + 3 + j(), r * 128 + 125 - j()); g.fill();
    }
    x += bw;
  }
  pits(g, 512, 512, 3500);
  return relief(c, color, { strength: 1.4, mottle: 0.35 });
}

const ball = (g, x, y, rx, ry, lo = 120, hi = 235) => {
  g.save(); g.translate(x, y); g.scale(rx, ry);
  const gr = g.createRadialGradient(-0.2, -0.25, 0, 0, 0, 1); gr.addColorStop(0, gray(hi)); gr.addColorStop(1, gray(lo));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
};
function figure(g, x, y, s, seated) {   // कोरीव मूर्ती (त्रिभंग मुद्रा): (x,y) = पायाजवळ, s = उंची
  const k = Math.random() < 0.5 ? -1 : 1;
  const P = (u, v) => [x + u * s * k, y - v * s];
  const shape = (pts, lo = 135, hi = 225) => {   // गोलसर घडण: गडद कडा -> उजळ गाभा
    const path = () => { g.beginPath(); const n = pts.length; let [ax, ay] = P(...pts[n - 1]), [bx, by] = P(...pts[0]); g.moveTo((ax + bx) / 2, (ay + by) / 2);
      for (let i = 0; i < n; i++) { const [cx, cy] = P(...pts[i]), [dx, dy] = P(...pts[(i + 1) % n]); g.quadraticCurveTo(cx, cy, (cx + dx) / 2, (cy + dy) / 2); } g.closePath(); };
    for (let i = 0; i < 4; i++) { path(); g.fillStyle = gray(lo + ((hi - lo) * i) / 3); g.save(); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, [px, py] = P(cx, cy), f = 1 - i * 0.2;
      g.translate(px, py); g.scale(f, 1 - i * 0.07); g.translate(-px, -py); path(); g.fill(); g.restore(); }
  };
  const line = (pts, w, v = 185) => { g.strokeStyle = gray(v); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w * s; g.beginPath(); g.moveTo(...P(...pts[0])); for (const p of pts.slice(1)) g.lineTo(...P(...p)); g.stroke(); };
  const hip = seated ? 0.2 : 0.46;
  if (seated) { shape([[-0.27, 0.02], [-0.2, 0.13], [0, 0.17], [0.2, 0.13], [0.27, 0.02], [0, 0.05]]); }
  else {
    shape([[-0.02, hip], [0.1, hip - 0.02], [0.08, 0.24], [0.11, 0.02], [0.04, 0.01], [0.02, 0.24]]);
    shape([[-0.1, hip - 0.02], [0, hip], [-0.04, 0.25], [-0.07, 0.02], [-0.14, 0.01], [-0.11, 0.26]]);
    line([[-0.01, hip - 0.03], [0.0, 0.24], [-0.02, 0.08]], 0.022, 165);                    // सोगा
  }
  shape([[-0.1, hip - 0.04], [-0.085, hip + 0.06], [0.085, hip + 0.04], [0.115, hip - 0.05], [0, hip - 0.08]]);
  shape([[-0.06, hip + 0.05], [-0.13, hip + 0.27], [-0.05, hip + 0.31], [0.07, hip + 0.3], [0.13, hip + 0.25], [0.06, hip + 0.05]]);
  shape([[-0.055, hip + 0.38], [-0.04, hip + 0.45], [0.02, hip + 0.46], [0.045, hip + 0.39], [0.01, hip + 0.33], [-0.035, hip + 0.33]], 150, 245);
  shape([[-0.06, hip + 0.44], [-0.035, hip + 0.52], [-0.008, hip + 0.57], [0.02, hip + 0.52], [0.05, hip + 0.45]]);   // मुकुट
  line([[-0.12, hip + 0.26], [-0.2, hip + 0.12], [-0.11, hip + 0.02]], 0.043, 175); line([[0.12, hip + 0.24], [0.22, hip + 0.16], [0.17, hip + 0.33]], 0.04, 175);
  line([[-0.09, hip + 0.28], [0.0, hip + 0.2], [0.09, hip + 0.28]], 0.014, 245); line([[-0.1, hip - 0.01], [0.11, hip - 0.02]], 0.022, 240);
  line([[0.17, hip + 0.33], [0.19, hip + 0.45]], 0.018, 215);                                // आयुध
}
export function frieze(color) {   // आडवा कोरीव पट्टा 4:1
  const c = canvas(1024, 256), g = c.getContext('2d');
  g.fillStyle = gray(70); g.fillRect(0, 0, 1024, 256);
  g.fillStyle = gray(170); g.fillRect(0, 0, 1024, 20); g.fillRect(0, 232, 1024, 24);
  for (let x = 0; x < 1024; x += 32) { g.fillStyle = gray(190); g.fillRect(x + 6, 24, 20, 22); ball(g, x + 16, 216, 13, 20, 90, 200); }
  for (let x = 0; x < 1024; x += 128) {
    g.fillStyle = gray(165); g.fillRect(x, 50, 18, 150); g.fillStyle = gray(200); g.fillRect(x - 4, 56, 26, 12); g.fillRect(x - 4, 184, 26, 12);
    g.strokeStyle = gray(155); g.lineWidth = 12; g.beginPath(); g.arc(x + 73, 116, 47, Math.PI, 0); g.stroke();
    figure(g, x + 73, 196, 132, (x / 128) % 2 === 1);
  }
  pits(g, 1024, 256, 2500);
  return relief(c, color, { strength: 3.2, mottle: 0.25 });
}
export function panel(color) {   // देवकोष्ठ
  const c = canvas(256, 384), g = c.getContext('2d');
  g.fillStyle = gray(160); g.fillRect(0, 0, 256, 384);
  g.fillStyle = gray(55); g.beginPath(); g.moveTo(34, 350); g.lineTo(34, 120); g.quadraticCurveTo(40, 40, 128, 26); g.quadraticCurveTo(216, 40, 222, 120); g.lineTo(222, 350); g.fill();
  g.strokeStyle = gray(200); g.lineWidth = 9; g.beginPath(); g.arc(128, 104, 48, 0, 7); g.stroke();
  figure(g, 128, 338, 262, false);
  for (const x of [58, 198]) figure(g, x, 338, 96, false);
  g.fillStyle = gray(190); g.fillRect(20, 344, 216, 16);
  for (let x = 30; x < 230; x += 24) ball(g, x, 372, 11, 12);
  pits(g, 256, 384, 900);
  return relief(c, color, { strength: 3, mottle: 0.2 });
}
export function arches(color) {   // गवाक्ष जाळी — शिखराच्या लतेवर
  const c = canvas(256), g = c.getContext('2d');
  g.fillStyle = gray(120); g.fillRect(0, 0, 256, 256);
  const arch = (x, y, r) => {
    g.strokeStyle = gray(205); g.lineWidth = r * 0.26; g.beginPath(); g.arc(x, y, r, Math.PI * 0.8, Math.PI * 0.2); g.stroke();
    ball(g, x, y + r * 0.05, r * 0.55, r * 0.55, 30, 75); ball(g, x, y - r * 1.02, r * 0.18, r * 0.24);
  };
  for (const [y, xs] of [[64, [64, 192]], [192, [0, 128, 256]]]) for (const x of xs) arch(x, y, 50);
  g.fillStyle = gray(180); g.fillRect(0, 122, 256, 10); g.fillRect(0, 250, 256, 6);
  pits(g, 256, 256, 700);
  return relief(c, color, { strength: 3 });
}

export function leaves(hue) {   // पानांचा गुच्छ (alpha)
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 330; i++) {
    const a = Math.random() * 7, d = Math.sqrt(Math.random()) * 108, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
    g.fillStyle = `hsl(${hue + Math.random() * 26 - 12},${40 + Math.random() * 30}%,${17 + Math.random() * 24}%)`;
    g.save(); g.translate(x, y); g.rotate(Math.random() * 7); g.beginPath(); g.ellipse(0, 0, 13, 5.5, 0, 0, 7); g.fill(); g.restore();
  }
  return texture(c, true, false);
}
export function blades() {   // गवताची पाती (alpha)
  const c = canvas(256), g = c.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const x = 36 + Math.random() * 184, top = 20 + Math.random() * 150, lean = (Math.random() - 0.5) * 90, w = 4 + Math.random() * 4;
    g.fillStyle = `hsl(${74 + Math.random() * 26},${42 + Math.random() * 20}%,${26 + Math.random() * 22}%)`;
    g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * 0.5 + lean * 0.3, (256 + top) / 2, x + lean, top); g.quadraticCurveTo(x + w * 0.5 + lean * 0.3, (256 + top) / 2, x + w, 256); g.fill();
  }
  return texture(c, true, false);
}
export function lawn() {
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = '#6a8c36'; g.fillRect(0, 0, 512, 512);
  g.lineWidth = 1.6;
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    g.strokeStyle = `hsl(${66 + Math.random() * 34},${34 + Math.random() * 28}%,${22 + Math.random() * 28}%)`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 6 - 3, y - 3 - Math.random() * 7); g.stroke();
  }
  return texture(c);
}
export function facade() {   // गावातील घराची भिंत
  const c = canvas(128), g = c.getContext('2d');
  g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 128, 128);
  for (const y of [18, 74]) for (const x of [14, 54, 94]) { g.fillStyle = '#8a7b68'; g.fillRect(x - 2, y - 3, 24, 34); g.fillStyle = '#3d4a55'; g.fillRect(x, y, 20, 28); }
  g.fillStyle = '#b9ad9c'; g.fillRect(0, 60, 128, 5); g.fillStyle = '#5b3a24'; g.fillRect(54, 92, 22, 36);
  return texture(c);
}
