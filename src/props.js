// वस्तू (props): Blender मध्ये बनवलेले compact .glb (tools/blender/prop_*.py) — माठ, शस्त्रे, फेटा, थाळी,
// खेळातील वस्तू आणि मंदिर परिसराची सजावट. रंग vertex colours मध्ये; textures नाहीत.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAT, SHRINES, colliders } from './world.js';
import potsGlb from '../assets/models/prop_pots.glb';
import weaponsGlb from '../assets/models/prop_weapons.glb';
import wearGlb from '../assets/models/prop_wear.glb';
import pickupsGlb from '../assets/models/prop_pickups.glb';
import decorGlb from '../assets/models/prop_decor.glb';

const std = (o) => {
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,...o});
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vTool;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vTool=position;
    `);
    s.fragmentShader='varying vec3 vTool;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      // Irregular turning marks on clay vessels and hand-finished brass.
      vec2 lathe=vec2(vTool.x+vTool.z, vTool.y);
      float wear=sin(lathe.x*164.2+sin(lathe.y*128.))*sin(109.*lathe.y)+.42*sin(33.*lathe.x-67.*lathe.y);
      float scratch=sin(915.*lathe.y+5.*sin(lathe.x*12.));
      scratch*=1.-smoothstep(.001,.005,fwidth(lathe.y));
      roughnessFactor=clamp(roughnessFactor+.065*wear+.047*scratch,.14,1.);
      diffuseColor.rgb*=1.+.09*wear+.038*scratch;
    `);
  };
  return mat;
};
const MAT = {   // नावे tools/blender/prop_lib.py मधील MATS प्रमाणे
  clay: std({ roughness: 0.82 }),
  brass: std({ metalness: 0.82, roughness: 0.34 }),
  gold: std({ metalness: 0.88, roughness: 0.26, emissive: '#2c1c00' }),
  steel: std({ metalness: 0.95, roughness: 0.22, side: THREE.DoubleSide }),
  iron: std({ metalness: 0.6, roughness: 0.5 }),
  cloth: std({ roughness: 0.95, side: THREE.DoubleSide }),
  matte: std({ roughness: 0.8, side: THREE.DoubleSide }),
  stone: std({ roughness: 0.97 }),
  flame: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};

// quantized attributes -> float; normals परत काढणे (45° पेक्षा लहान कोन गुळगुळीत, बाकी धारदार)
function unpack(mesh) {
  const src = mesh.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count;
  const key = [];
  for (let i = 0; i < n; i++) { const p = src.attributes.position; key.push(`${p.getX(i)},${p.getY(i)},${p.getZ(i)}`); }
  for (const name of ['position', 'color']) {
    const a = src.attributes[name], out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i); }
    g.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  g.setIndex(src.index);
  g.applyMatrix4(mesh.matrixWorld);
  g.computeVertexNormals();
  const nr = g.attributes.normal, own = nr.array.slice(), groups = new Map();
  for (let i = 0; i < n; i++) (groups.get(key[i]) || groups.set(key[i], []).get(key[i])).push(i);
  const v = new THREE.Vector3(), w = new THREE.Vector3(), sum = new THREE.Vector3();
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    for (const i of ids) {
      v.fromArray(own, i * 3); sum.set(0, 0, 0);
      for (const j of ids) if (v.dot(w.fromArray(own, j * 3)) > 0.7) sum.add(w);
      sum.normalize(); nr.setXYZ(i, sum.x, sum.y, sum.z);
    }
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

const parts = {};   // नाव -> [{ geo, mat }]
let loaded = false;
const loader = new GLTFLoader();
const ready = Promise.all([potsGlb, weaponsGlb, wearGlb, pickupsGlb, decorGlb].map((bytes) => new Promise((done, fail) => {
  loader.parse(bytes.buffer, '', (gltf) => {
    gltf.scene.updateMatrixWorld(true);
    for (const node of gltf.scene.children) {
      const list = (parts[node.name] = []);
      node.traverse((o) => { if (o.isMesh) list.push({ geo: unpack(o), mat: o.material.name }); });
    }
    done();
  }, fail);
}))).then(() => { loaded = true; });
export const whenReady = (fn) => (loaded ? fn() : ready.then(fn));

// एक वस्तू: Group लगेच मिळतो, mesh load झाल्यावर भरतात
export function prop(name, materials = MAT) {
  const g = new THREE.Group(); g.name = name;
  whenReady(() => { for (const p of parts[name]) { const m = new THREE.Mesh(p.geo, materials[p.mat]); m.castShadow = m.receiveShadow = p.mat !== 'flame'; g.add(m); } });
  return g;
}

// माठ आणि त्याचे तुकडे (physics.js साठी)
export function potAssets() {
  const blank = () => {
    const g = new THREE.CylinderGeometry(0.3, 0.2, 0.6, 8).translate(0, 0.3, 0);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.3), 3));
    return g;
  };
  const potGeo = blank(), shard = [0, 1, 2, 3, 4].map(blank);
  whenReady(() => {
    const fill = (g, name) => { g.dispose(); g.copy(parts[name][0].geo); if (name === 'pot') g.translate(0, -0.27, 0); else g.center(); };   // physics माठ मध्याभोवती कलंडवते
    fill(potGeo, 'pot'); shard.forEach((g, i) => fill(g, 'shard' + i));
  });
  return { potGeo, shard, clay: MAT.clay };
}

// उचलायच्या वस्तू थोड्या उजळ, लांबून दिसाव्यात म्हणून
const glow = (m, emissive) => { const c = m.clone(); c.emissive.set(emissive); return c; };
const LOOT = { ...MAT, matte: glow(MAT.matte, '#2a2112'), clay: glow(MAT.clay, '#2a1206'), brass: glow(MAT.brass, '#3a2804'), gold: glow(MAT.gold, '#5c3d00') };
export function pickup(kind, stage = 0) {
  const g = new THREE.Group();
  const o = prop(kind === 'kalash' ? 'kalash' + Math.min(stage, 3) : kind === 'diya' ? 'diya' : 'modak', LOOT);
  o.scale.setScalar(kind === 'kalash' ? 1.2 : 1.1);
  if (kind === 'kalash') o.position.y = 0.3;
  g.add(o);
  return g;
}

// विजयानंतर शिखरावर बसणारा पूर्ण कलश: चार तुकडे एकावर एक
export function dressKalash(group) {
  whenReady(() => {
    group.clear();
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const box = parts['kalash' + i].reduce((b, p) => b.union(p.geo.boundingBox), new THREE.Box3());
      const piece = prop('kalash' + i); piece.position.y = y - box.min.y; group.add(piece);
      y += box.max.y - box.min.y - 0.01;
    }
  });
}

// ----- मंदिर परिसराची सजावट -----
// एकाच वस्तूच्या अनेक प्रती एकत्र mesh मध्ये (कमी draw calls). at = [x, y, z, ry, scale]
function place(parent, name, at) {
  whenReady(() => {
    const d = new THREE.Object3D();
    for (const part of parts[name]) {
      const geos = at.map(([x, y, z, ry = 0, s = 1]) => {
        d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix();
        return part.geo.clone().applyMatrix4(d.matrix);
      });
      const m = new THREE.Mesh(mergeGeometries(geos), MAT[part.mat]);
      m.castShadow = part.mat !== 'flame'; m.receiveShadow = part.mat !== 'flame'; parent.add(m);
    }
  });
}
const block = (x, z, size, y1, y2) => colliders.push({ x1: x - size / 2, x2: x + size / 2, z1: z - size / 2, z2: z + size / 2, y1, y2 });

export function dressWorld(world, scene) {
  const y0 = PLAT.h, floor=y0+1.52, E = Math.PI / 2;
  // तोरण: गर्भगृह व चारही उपमंदिरांच्या दारांवर
  place(scene, 'toran', [
    [-2.59, floor+2.37, 0, E, 1.32],
    ...SHRINES.map((s) => { const face = s.x < 0 ? 1 : -1; return [s.x + face * 0.79, y0 + 2.97, s.z, face * E, 0.9]; }),
  ]);
  // मुखमंडपांच्या तुळयांवर (छताबरोबर लपतात)
  place(world.roof, 'toran', [-1, 1].flatMap((k) => [
    [8.13, floor+2.96, k*.74, E, 1.24],
    [.5+k*.74, floor+2.96, 7.66, 0, 1.24],
    [.5+k*.74, floor+2.96, -7.66, Math.PI, 1.24],
  ]));
  // पितळी घंटा: नंदी मंडप व पूर्व मुखमंडप
  for (const [x, y, z, phase] of [[16.36, y0+3.75, 0, 0], [7.98, floor+2.96, 0, 2]]) {
    const bell = prop('ghanta'); bell.position.set(x, y, z); world.roof.add(bell);
    whenReady(() => { const m = bell.children[0]; m.onBeforeRender = () => { bell.rotation.x = Math.sin(performance.now() / 620 + phase) * 0.045; }; });
  }
  // दीपमाळ: पूर्वेच्या पायऱ्यांसमोर दोन्ही बाजूंना
  place(scene, 'deepmal', [[26.6, 0, 6.8], [26.6, 0, -6.8]]);
  block(26.6, 6.8, 1.55, 0, 5); block(26.6, -6.8, 1.55, 0, 5);
  // तुळशी वृंदावन
  place(scene, 'tulsi', [[16.6, y0, 5.9, E]]);
  block(16.6, 5.9, 0.85, y0, y0 + 1.4);
  // पाण्याच्या कळशा-हंडे आणि फुलांच्या टोपल्या
  place(scene, 'pani', [[18.3, y0, 7.0, -0.5], [6.6, y0, 6.0, 0.9], [6.6, y0, -6.0, 2.4]]);
  place(scene, 'topli', [[17.7, y0, 4.0, 0.3], [25.5, 0, 5.8, 2.1], [25.5, 0, -5.8, 4.0], [-2.1, floor, 1.75, 1.2, 0.85]]);
}
