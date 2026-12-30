// घोडा आणि खिल्लार बैल: बदलत्या जाडीच्या सलग आकारांतून (loft) घडवलेले, खेळण्यासारखे जोडलेले गोळे नाहीत.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// pts: [x, y, z, rx, ry] — मार्ग आणि प्रत्येक बिंदूवरची लंबगोल जाडी
function loft(pts, mat, parent, seg = 28, radial = 18) {
  const path = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, 'centripetal');
  const at = (u, k) => { const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), a = f - i; return pts[i][k] + (pts[i + 1][k] - pts[i][k]) * a; };
  const pos = [], idx = [], side = V(), up = V(), tan = V(), p = V();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    path.getPoint(u, p); path.getTangent(u, tan);
    side.crossVectors(Math.abs(tan.y) > .98 ? V(0, 0, 1) : V(0, 1, 0), tan).normalize(); up.crossVectors(tan, side).normalize();
    const end = Math.sin(Math.min(1, Math.min(u, 1 - u) * 9 + .12) * Math.PI / 2);   // टोकं गोलसर
    const rx = at(u, 3) * end, ry = at(u, 4) * end;
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry;
      pos.push(p.x + side.x * c + up.x * s, p.y + side.y * c + up.y * s, p.z + side.z * c + up.z * s);
    }
  }
  const row = radial + 1;
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) { const a = i * row + j; idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
  for (const [ring, flip] of [[0, true], [seg, false]]) {
    const c = pos.length / 3; path.getPoint(ring / seg, p); pos.push(p.x, p.y, p.z);
    for (let j = 0; j < radial; j++) { const a = ring * row + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// कातडीवर हलका रंगबदल, म्हणजे प्लॅस्टिकसारखं एकसारखं दिसत नाही
function hide(base, belly, rough = .82) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 3 ? belly : '#00000022'; g.globalAlpha = .08; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 3 + Math.random() * 7); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: rough });
}
const std = (color, roughness = .85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const eye = (parent, x, y, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), std('#0b0604', .15)); m.position.set(x, y, z); parent.add(m); };

export function horseBody(g) {
  const coat = hide('#6a3a1f', '#a0643a'), dark = std('#1c110b', .9), hoof = std('#241a14', .5);
  const body = new THREE.Group(); g.add(body);
  loft([[0, 1.3, -.78, .05, .06], [0, 1.33, -.66, .24, .26], [0, 1.3, -.42, .33, .34], [0, 1.2, -.06, .28, .3], [0, 1.21, .28, .29, .33], [0, 1.25, .5, .27, .34], [0, 1.28, .68, .13, .2]], coat, body, 40, 24);
  const neck = new THREE.Group(); neck.position.set(0, 1.36, .5); body.add(neck);
  loft([[0, -.06, -.08, .17, .27], [0, .24, .1, .12, .21], [0, .52, .24, .095, .15], [0, .72, .31, .085, .11]], coat, neck);
  loft([[0, .8, .25, .06, .07], [0, .76, .34, .115, .135], [0, .63, .46, .085, .105], [0, .46, .57, .058, .066], [0, .38, .61, .062, .058]], coat, neck);
  for (const s of [-1, 1]) {
    loft([[s * .07, .84, .28, .045, .025], [s * .085, .94, .27, .035, .018], [s * .09, 1.03, .29, .004, .004]], coat, neck, 8, 10);
    eye(neck, s * .098, .73, .39, .024); eye(neck, s * .045, .41, .625, .017);
  }
  // आयाळ
  for (let i = 0; i < 46; i++) {
    const k = i / 45, x = (i % 3 - 1) * .022, y = .86 - k * .8, z = .24 - k * .36;
    loft([[x, y, z, .014, .014], [x * 2 + .05, y - .09, z - .07, .012, .006], [x * 2 + .1, y - .2 - (i % 4) * .02, z - .08, .002, .002]], dark, neck, 6, 5);
  }
  const tail = new THREE.Group(); tail.position.set(0, 1.45, -.73); body.add(tail);
  for (let i = 0; i < 16; i++) {
    const x = (Math.random() - .5) * .08, z = (Math.random() - .5) * .08;
    loft([[0, 0, 0, .035, .035], [x, -.12, -.2 + z, .03, .03], [x * 2, -.52, -.25 + z, .022, .022], [x * 3, -.92 - Math.random() * .12, -.2 + z, .002, .002]], dark, tail, 14, 5);
  }
  // खोगीर
  const cloth = std('#8e1f1f', .9), brass = std('#c9962f', .35, .8);
  loft([[0, 1.5, -.34, .2, .03], [0, 1.53, -.1, .33, .045], [0, 1.54, .22, .3, .04], [0, 1.56, .34, .16, .02]], cloth, body, 16, 16);
  loft([[0, 1.57, -.26, .12, .03], [0, 1.56, -.08, .17, .045], [0, 1.57, .14, .14, .04], [0, 1.66, .24, .05, .05]], std('#4a2a14', .6), body, 16, 14);
  for (const s of [-1, 1]) {
    loft([[s * .3, 1.45, .06, .012, .012], [s * .37, 1.14, .1, .012, .012], [s * .38, .9, .14, .012, .012]], dark, body, 8, 6);
    const stirrup = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 6, 14), brass); stirrup.position.set(s * .38, .85, .14); body.add(stirrup);
    loft([[s * .065, .46, .57, .009, .009], [s * .19, .34, .12, .009, .009], [s * .16, .3, -.3, .009, .009]], dark, neck, 14, 5);   // लगाम
  }
  const legs = [];
  for (const [x, z, o, front] of [[.17, .43, 0, true], [-.17, .43, Math.PI, true], [.19, -.5, Math.PI * .75, false], [-.19, -.5, Math.PI * 1.75, false]]) {
    const hip = new THREE.Group(); hip.position.set(x, 1.12, z); g.add(hip);
    loft(front ? [[0, .16, -.02, .09, .13], [0, -.14, 0, .075, .1], [0, -.54, 0, .054, .064]] : [[0, .2, .02, .11, .2], [0, -.12, -.01, .085, .13], [0, -.34, -.1, .058, .075], [0, -.54, -.07, .054, .068]], coat, hip);
    const knee = new THREE.Group(); knee.position.set(0, -.52, front ? 0 : -.07); hip.add(knee);
    loft([[0, .04, 0, .054, .064], [0, -.2, .005, .038, .044], [0, -.42, .012, .04, .048], [0, -.49, .035, .042, .05]], coat, knee, 20, 12);
    loft([[0, -.48, .035, .052, .058], [0, -.6, .06, .068, .078]], hoof, knee, 4, 14);
    legs.push({ hip, knee, o, front });
  }
  return { body, neck, tail, legs };
}

export function oxBody(ox, horn, tip) {
  const skin = hide('#d9d2c4', '#8f877a', .9), dark = std('#2b221c', .8), hoof = std('#2a231d', .5);
  loft([[0, 1.02, -.72, .07, .08], [0, 1.02, -.58, .26, .29], [0, .95, -.22, .3, .34], [0, .95, .14, .3, .36], [0, 1.02, .4, .27, .34], [0, 1.04, .6, .14, .22]], skin, ox, 36, 22);
  loft([[0, 1.24, .08, .05, .05], [0, 1.36, .28, .14, .15], [0, 1.3, .46, .09, .1], [0, 1.2, .58, .04, .05]], skin, ox, 20, 14);   // वशिंड
  loft([[0, 1.08, .46, .16, .24], [0, 1.16, .74, .11, .16], [0, 1.22, .92, .09, .1]], skin, ox, 20, 16);
  loft([[0, 1.3, .86, .08, .08], [0, 1.26, .97, .13, .12], [0, 1.12, 1.12, .085, .085], [0, 1.0, 1.21, .068, .055], [0, .95, 1.23, .06, .045]], skin, ox, 24, 18);
  loft([[0, .96, 1.19, .07, .05], [0, .93, 1.235, .055, .038]], dark, ox, 4, 14);
  loft([[0, 1.02, .5, .02, .08], [0, .78, .68, .022, .15], [0, .88, .92, .015, .06], [0, 1.02, 1.04, .008, .01]], skin, ox, 20, 10);   // गळ्याची लोंबणी
  for (const s of [-1, 1]) {
    loft([[s * .08, 1.34, .93, .042, .042], [s * .2, 1.52, .86, .033, .033], [s * .23, 1.7, .8, .022, .022], [s * .18, 1.86, .72, .004, .004]], horn, ox, 20, 10);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), tip); cap.position.set(s * .18, 1.86, .72); ox.add(cap);
    loft([[s * .11, 1.27, .93, .02, .035], [s * .22, 1.24, .9, .014, .045], [s * .31, 1.18, .88, .002, .004]], skin, ox, 8, 10);
    eye(ox, s * .115, 1.22, 1.03, .022); eye(ox, s * .032, .965, 1.27, .013);
  }
  loft([[0, 1.14, -.7, .035, .035], [0, .85, -.82, .022, .022], [0, .5, -.8, .018, .018]], skin, ox, 14, 8);
  loft([[0, .52, -.8, .03, .03], [0, .38, -.8, .048, .048], [0, .26, -.79, .004, .004]], dark, ox, 8, 8);
  return [[-.17, -.46, false], [.17, -.46, false], [-.17, .36, true], [.17, .36, true]].map(([x, z, front]) => {
    const l = new THREE.Group(); l.position.set(x, .86, z); ox.add(l);
    loft(front ? [[0, .12, 0, .1, .13], [0, -.18, 0, .068, .082], [0, -.42, 0, .05, .056]] : [[0, .16, .02, .11, .18], [0, -.16, -.03, .078, .11], [0, -.42, -.07, .05, .058]], skin, l, 20, 14);
    loft([[0, -.4, front ? 0 : -.07, .048, .055], [0, -.62, front ? .005 : -.04, .034, .04], [0, -.78, front ? .02 : -.02, .046, .05]], skin, l, 16, 12);
    loft([[0, -.77, front ? .02 : -.02, .056, .064], [0, -.86, front ? .045 : .005, .066, .078]], hoof, l, 4, 12);
    return l;
  });
}
