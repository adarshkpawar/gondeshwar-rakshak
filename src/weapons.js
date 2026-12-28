import * as THREE from 'three';
import { prop } from './props.js';

export const weapons = [
  { id: 'gada', name: 'गदा', damage: 1.2, speed: .87, reach: 2.5, arc: .18, weight: 1.3 },
  { id: 'sword', name: 'तलवार', damage: .85, speed: 1.25, reach: 2.65, arc: .1, weight: .75 },
  { id: 'spear', name: 'भाला', damage: 1, speed: 1, reach: 3.55, arc: .76, weight: 1 },
];

function spear() {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color:'#c3ced0', metalness:.92, roughness:.23});
  const brass = new THREE.MeshStandardMaterial({color:'#e1ad52',metalness:.85,roughness:.3});
  const part = (geo, mat, y) => {
    const mesh = new THREE.Mesh(geo,mat);
    mesh.position.y = y; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  };
  part(new THREE.CylinderGeometry(.022,.027,1.53,20),new THREE.MeshStandardMaterial({color:'#68391f'}),.44);
  part(new THREE.CylinderGeometry(.03,.03,.29,20),new THREE.MeshStandardMaterial({color:'#831c12'}),0);
  for (const y of [-.32,-.15,.15,1.1,1.16,1.21]) part(new THREE.CylinderGeometry(.036,.034,.035,24),brass,y);
  const blade = new THREE.OctahedronGeometry(1);
  blade.scale(.085,.31,.029);
  part(blade,metal,1.49);
  return group;
}

export function equip(h, rig, kind) {
  const holder = new THREE.Group();
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rig.grip.R);
  const at = h.rest.hand_R.clone().addScaledVector(rig.dir.hand_R, 0.085).add(new THREE.Vector3(0.022, -0.02, 0));
  h.attach('hand_R', holder, at.toArray());
  const cache = {};
  h.equip = id => {
    holder.clear();
    cache[id] ??= id === 'spear' ? spear() : prop(id === 'gada' ? 'gada' : 'talwar');
    holder.add(cache[id]);
    h.weapon = weapons.find(w => w.id === id);
  };
  h.equip(kind);
}
