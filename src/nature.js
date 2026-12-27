// आकाश, डोंगर, जमीन, झाडे, गवत, घरे आणि पक्षी.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { leaves, blades, lawn, facade } from './textures.js';

const small = matchMedia('(pointer:coarse)').matches;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const value = (x, y) => {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sy) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sy;
};
const fbm = (x, y) => value(x, y) * 0.55 + value(x * 2.1, y * 2.1) * 0.28 + value(x * 4.3, y * 4.3) * 0.17;

// दोन्ही बाजूंनी दिसणारे पान/पाते, पण प्रकाश एकाच normal वरून (मागची बाजू काळी पडत नाही)
function card(w, h, matrix, normalAt) {
  const g = new THREE.PlaneGeometry(w, h); g.applyMatrix4(matrix);
  const idx = [...g.index.array];
  for (let i = 0, n = idx.length; i < n; i += 3) idx.push(idx[i], idx[i + 2], idx[i + 1]);
  g.setIndex(idx);
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const v = normalAt(new THREE.Vector3().fromBufferAttribute(p, i)); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));

function treeGeometry() {
  const wood = [];
  const limb = (a, b, r0, r1) => {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7); g.translate(0, d.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); wood.push(g);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), fork = V(rnd() * 0.4 - 0.2, 2.4, rnd() * 0.4 - 0.2), centre = V(0, 4.6, 0);
  limb(V(0, 0, 0), fork, 0.34, 0.22);
  const crowns = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + rnd(), r = 1.1 + rnd() * 1.1, end = V(Math.cos(a) * r, 3.6 + rnd() * 1.8, Math.sin(a) * r); limb(fork, end, 0.15, 0.05); crowns.push(end); }
  crowns.push(V(0, 5.6, 0), V(0, 4.4, 0));
  const foliage = [];
  for (const c of crowns) for (let i = 0; i < 9; i++) {
    const p = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.7).add(c);
    foliage.push(card(1.35, 1.35, M(p.x, p.y, p.z, rnd() * 2 - 1, rnd() * 6.28, rnd() * 6.28), (v) => v.sub(centre).multiply(V(1, 1.3, 1)).normalize().add(V(0, 0.45, 0)).normalize()));
  }
  return { wood: mergeGeometries(wood), foliage: mergeGeometries(foliage) };
}

export function buildNature(scene, world, collide, blocked) {
  const d = new THREE.Object3D(), col = new THREE.Color(), time = { value: 0 };

  // जमीन: हिरव्या-पिवळ्या-मातकट पट्ट्यांसह
  const gg = new THREE.PlaneGeometry(520, 520, 180, 180); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
  const dry = new THREE.Color('#d8c48a'), green = new THREE.Color('#ffffff'), dirt = new THREE.Color('#c09a72');
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    col.copy(green).lerp(dry, THREE.MathUtils.smoothstep(fbm(x * 0.045, z * 0.045), 0.45, 0.75)).lerp(dirt, THREE.MathUtils.smoothstep(fbm(x * 0.11 + 40, z * 0.11), 0.6, 0.8));
    col.multiplyScalar(0.82 + fbm(x * 0.3, z * 0.3) * 0.36); col.toArray(gc, i * 3);
  }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const grassMap = lawn(); grassMap.repeat.set(110, 110);
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: grassMap, vertexColors: true, roughness: 1 }));
  ground.position.y = -0.02; ground.receiveShadow = true; world.add(ground);

  // झाडे
  const bark = new THREE.MeshStandardMaterial({ color: '#59473a', roughness: 1 });
  const kinds = [88, 96, 74].map((hue) => ({ ...treeGeometry(), mat: new THREE.MeshStandardMaterial({ map: leaves(hue), alphaTest: 0.45, roughness: 0.9 }), list: [] }));
  for (let i = 0; i < (small ? 80 : 130); i++) {
    const a = rnd() * 6.28, r = 46 + rnd() * 64, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x > 28 && Math.abs(z) < 9) continue;
    kinds[i % 3].list.push([x, z, 0.75 + rnd() * 0.75, rnd() * 6.28]);
  }
  for (const k of kinds) {
    const w = new THREE.InstancedMesh(k.wood, bark, k.list.length), f = new THREE.InstancedMesh(k.foliage, k.mat, k.list.length);
    k.list.forEach(([x, z, s, ry], i) => { d.position.set(x, 0, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix(); w.setMatrixAt(i, d.matrix); f.setMatrixAt(i, d.matrix); collide(x, z, 0.6 * s, 0.6 * s, 0, 4); });
    w.castShadow = f.castShadow = true; world.add(w, f);
  }
  // पायवाटेलगत झुडपे
  const bush = mergeGeometries([...Array(14)].map(() => card(0.62, 0.62, M((rnd() - 0.5) * 0.5, 0.18 + rnd() * 0.34, (rnd() - 0.5) * 0.5, rnd() - 0.5, rnd() * 6.28, rnd() * 6.28), (v) => v.setY(v.y + 0.2).normalize())));
  const spots = [];
  for (let x = 27; x < 56; x += 2.6) spots.push([x, 3.3], [x, -3.3]);
  for (let z = 22; z < 33; z += 2.6) spots.push([-1.6, z], [4.6, z], [-1.6, -z], [4.6, -z]);
  const bushes = new THREE.InstancedMesh(bush, kinds[1].mat, spots.length);
  spots.forEach(([x, z], i) => { d.position.set(x, 0, z); d.rotation.set(0, rnd() * 6, 0); d.scale.setScalar(0.8 + rnd() * 0.5); d.updateMatrix(); bushes.setMatrixAt(i, d.matrix); });
  bushes.castShadow = true; world.add(bushes);

  // गवत (वाऱ्याने हलणारे)
  const tuftGeo = mergeGeometries([0, 1, 2].map((i) => card(0.62, 0.42, M(0, 0.2, 0, 0, (i * Math.PI) / 3), (v) => v.set(0, 1, 0))));
  const tuftMat = new THREE.MeshLambertMaterial({ map: blades(), alphaTest: 0.4, color: '#e8f0d0' });
  tuftMat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=sin(time*1.8+instanceMatrix[3].x*0.55+instanceMatrix[3].z*0.4)*0.09*max(position.y,0.0)*2.0;transformed.x+=sw;transformed.z+=sw*0.5;');
  };
  const n = small ? 3500 : 11000, tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, n);
  for (let i = 0, k = 0; k < n && i < n * 4; i++) {
    const a = rnd() * 6.28, r = 16 + Math.pow(rnd(), 0.7) * 62, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z) || fbm(x * 0.11 + 40, z * 0.11) > 0.68) continue;
    d.position.set(x, 0, z); d.rotation.set(0, rnd() * 6, 0); d.scale.setScalar(0.55 + rnd() * 0.8 + (fbm(x * 0.07, z * 0.07) - 0.5)); d.updateMatrix(); tufts.setMatrixAt(k, d.matrix);
    tufts.setColorAt(k, col.setHSL(0.17 + rnd() * 0.1, 0.35, 0.72 + rnd() * 0.25)); tufts.count = ++k;
  }
  tufts.receiveShadow = true; tufts.frustumCulled = false; world.add(tufts);

  // सह्याद्रीसारखे सपाट माथ्याचे डोंगर
  const seg = 160, rings = 14, hp = [], hc = [], hi = [];
  const low = new THREE.Color('#5d7f4a'), rock = new THREE.Color('#7a6a58'), high = new THREE.Color('#8a8a5c');
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = ((i % seg) / seg) * 6.28318, t = j / rings, r = 185 + t * 150;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    let h = Math.max(0, fbm(x * 0.014 + 9, z * 0.014 + 3) - 0.36) * 105 * Math.sin(Math.min(1, t * 1.5) * 1.57) * (1 - THREE.MathUtils.smoothstep(t, 0.75, 1));
    if (h > 25) h = 25 + (h - 25) * 0.14;   // सपाट माथा
    hp.push(x, h - 1.5, z);
    col.copy(low).lerp(rock, THREE.MathUtils.smoothstep(h, 9, 21)).lerp(high, THREE.MathUtils.smoothstep(h, 24, 28)).multiplyScalar(0.85 + fbm(x * 0.09, z * 0.09) * 0.3);
    hc.push(col.r, col.g, col.b);
    if (i < seg && j < rings) { const q = j * (seg + 1) + i; hi.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setIndex(hi); hg.computeVertexNormals();
  world.add(new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // सिन्नरची घरे: खिडक्या, कौलारू/सपाट छप्पर
  const wall = facade();
  const house = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ map: wall }), 110);
  const roofGeo = new THREE.CylinderGeometry(0.28, 0.78, 1, 4); roofGeo.rotateY(Math.PI / 4);
  const roofs = new THREE.InstancedMesh(roofGeo, new THREE.MeshLambertMaterial(), 110);
  for (let i = 0; i < 110; i++) {
    const a = -1.3 + rnd() * 2.1, r = 118 + rnd() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 4 + rnd() * 4, h = 2.8 + (rnd() < 0.4 ? 2.8 : 0), dp = 4 + rnd() * 3, ry = rnd() * 6, pitched = rnd() < 0.45;
    d.position.set(x, h / 2, z); d.rotation.set(0, ry, 0); d.scale.set(w, h, dp); d.updateMatrix(); house.setMatrixAt(i, d.matrix); house.setColorAt(i, col.set(['#ffffff', '#f2b9a0', '#bfd6e6', '#f5e2b0', '#cfe8c8'][i % 5]));
    d.position.set(x, h + (pitched ? 0.6 : 0.15), z); d.scale.set(w * 1.02, pitched ? 1.2 : 0.3, dp * 1.02); d.updateMatrix(); roofs.setMatrixAt(i, d.matrix); roofs.setColorAt(i, col.set(pitched ? '#9c4a30' : '#a39b8e'));
  }
  world.add(house, roofs);

  // आकाश: ढग shader मध्ये (वाऱ्याने सरकतात)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time, sunDir: { value: new THREE.Vector3(35, 48, 28).normalize() } },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;uniform vec3 sunDir;varying vec3 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){
 vec3 d=normalize(v);float up=max(d.y,0.);
 vec3 col=mix(vec3(.60,.73,.88),vec3(.07,.24,.62),pow(up,.55));
 col+=vec3(1.,.82,.55)*pow(max(dot(d,sunDir),0.),350.)*2.+vec3(1.,.85,.6)*pow(max(dot(d,sunDir),0.),8.)*.12;
 vec2 p=d.xz/(up+.16)*1.25+vec2(time*.006,time*.002);
 float c=fbm(p+fbm(p*.7)*.9);
 float cover=smoothstep(.47,.74,c)*smoothstep(.015,.14,d.y);
 vec3 cloud=mix(vec3(.52,.57,.68),vec3(1.02,.99,.95),smoothstep(.45,.95,fbm(p+sunDir.xz*.16)));
 col=mix(col,cloud,cover*.95);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`,
  }));
  scene.add(sky);

  // शिखराभोवती घिरट्या घालणारी पाखरे
  const birdMat = new THREE.MeshBasicMaterial({ color: '#20232a', side: THREE.DoubleSide });
  const birds = [...Array(9)].map((_, i) => {
    const b = new THREE.Group(), wings = [-1, 1].map((k) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, k * 0.55, 0, -0.06, 0, 0, -0.09], 3));
      const m = new THREE.Mesh(g, birdMat); b.add(m); return m;
    });
    world.add(b); return { b, wings, r: 9 + rnd() * 16, h: 17 + rnd() * 9, s: 0.14 + rnd() * 0.14, o: i * 1.7 };
  });

  return {
    sky,
    update(t) {
      time.value = t; sky.position.set(0, 0, 0);
      for (const q of birds) {
        const a = t * q.s + q.o; q.b.position.set(-5 + Math.cos(a) * q.r, q.h + Math.sin(a * 2.3) * 1.2, Math.sin(a) * q.r); q.b.rotation.y = -a;
        const f = Math.sin(t * 7 + q.o) * 0.6; q.wings[0].rotation.z = -f; q.wings[1].rotation.z = f;
      }
    },
  };
}
