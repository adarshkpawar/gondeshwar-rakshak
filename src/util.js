// परिसरासाठी सामायिक साधने: ठराविक random, noise, canvas textures.
import * as THREE from 'three';

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const between = (a, b) => a + rnd() * (b - a);

const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const value = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (hash(i, j) * (1 - sx) + hash(i + 1, j) * sx) * (1 - sy) + (hash(i, j + 1) * (1 - sx) + hash(i + 1, j + 1) * sx) * sy;
};
export const fbm = (x, y) => value(x, y) * 0.55 + value(x * 2.1, y * 2.1) * 0.28 + value(x * 4.3, y * 4.3) * 0.17;
export const ss = THREE.MathUtils.smoothstep;

export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function texture(c, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// alpha असलेले चित्र: पारदर्शक भागात पानांचाच रंग भरतो, नाहीतर दूरवर काळी किनार दिसते
export function cutout(c) {
  const { width: w, height: h } = c, src = c.getContext('2d').getImageData(0, 0, w, h).data, data = new Uint8Array(w * h * 4);
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < src.length; i += 4) if (src[i + 3] > 200) { r += src[i]; g += src[i + 1]; b += src[i + 2]; n++; }
  r /= n || 1; g /= n || 1; b /= n || 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, clear = src[i + 3] < 12;
    data[o] = clear ? r : src[i]; data[o + 1] = clear ? g : src[i + 1]; data[o + 2] = clear ? b : src[i + 2]; data[o + 3] = src[i + 3];
  }
  const t = new THREE.DataTexture(data, w, h); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// भूमितींच्या टोपल्या: एका material साठी एकच mesh
export function bucket() {
  const list = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const add = (mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, color) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one));
    if (mat.vertexColors) {
      const n = g.attributes.position.count, a = new Float32Array(n * 3), c = color || { r: 1, g: 1, b: 1 };
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    if (!list.has(mat)) list.set(mat, []);
    list.get(mat).push(g); return g;
  };
  return {
    add,
    box: (mat, w, h, d, x, y, z, ry = 0, color, rx = 0, rz = 0) => add(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry, rx, rz, color),
    cyl: (mat, rt, rb, h, x, y, z, seg = 8, ry = 0, color) => add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, ry, 0, 0, color),
    finish(group, merge, { cast = true, receive = true } = {}) {
      for (const [mat, geos] of list) { const mesh = new THREE.Mesh(merge(geos), mat); mesh.castShadow = cast; mesh.receiveShadow = receive; group.add(mesh); }
      list.clear(); return group;
    },
  };
}
