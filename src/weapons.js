import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
  const trim=[];
  for(let j=0;j<4;j++) {
    const path=[];
    for(let i=0;i<=112;i++){
      const a=i/112*Math.PI*12+j*Math.PI/2;
      path.push(new THREE.Vector3(.031*Math.cos(a),.27*(i/112-.5),.031*Math.sin(a)));
    }
    trim.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),112,.0028,5));
  }
  for(let j=0;j<10;j++) {
    const a=j*Math.PI/5;
    trim.push(new THREE.SphereGeometry(.007,8,5).scale(1,7,1).translate(.021*Math.cos(a),1.065,.021*Math.sin(a)));
  }
  part(mergeGeometries(trim),brass,0);
  // Leaf blade with a central ridge and bevelled opposing edges.
  const blade=new THREE.BufferGeometry(), verts=[],indices=[];
  const rows=[[.0,.017],[.085,.049],[.185,.073],[.295,.068],[.41,.051],[.52,.029],[.62,.0008]];
  for(const [i,[y,r]] of rows.entries()){
    for(const [x,z] of [[1,0],[.74,.115],[0,.39],[-.74,.115],[-1,0],[-.74,-.115],[0,-.39],[.74,-.115]])
      verts.push(x*r,y,z*r);
    if(i>0)for(let j=0;j<8;j++) {
      const a=(i-1)*8+j,b=(i-1)*8+(j+1)%8;
      indices.push(a,a+8,b,b,a+8,b+8);
    }
  }
  blade.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  blade.setIndex(indices);
  const flat=blade.toNonIndexed();flat.computeVertexNormals();

  part(flat,metal,1.19);
  return group;
}

export function equip(h, rig, kind) {
  const holder = new THREE.Group();
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rig.grip.R);
  const at = h.rest.hand_R.clone().addScaledVector(rig.dir.hand_R, 0.085).add(new THREE.Vector3(0.022, -0.02, 0));
  h.attach('hand_R', holder, at.toArray());
  h.weaponHolder=holder;
  const cache = {};
  h.equip = id => {
    holder.clear();
    cache[id] ??= id === 'spear' ? spear() : prop(id === 'gada' ? 'gada' : 'talwar');
    holder.add(cache[id]);
    h.weapon = weapons.find(w => w.id === id);
  };
  h.equip(kind);
}
