// Bone-local equipment. Batch by surface on each joint so the embossed work
// adds triangles without adding a draw call for every bead or rivet.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(...a)=>new T.Vector3(...a);
const brass=new T.MeshStandardMaterial({color:'#d99842',roughness:.32,metalness:.75,emissive:'#190a01'});
const iron=new T.MeshStandardMaterial({color:'#42434c',roughness:.38,metalness:.66});
const leather=new T.MeshStandardMaterial({color:'#5a291b',roughness:.74});
const cloth=new T.MeshStandardMaterial({color:'#ad320f',roughness:.9});
const bead=new T.MeshStandardMaterial({color:'#462416',roughness:.81});
const jewel=new T.MeshStandardMaterial({color:'#9d2812',emissive:'#520700',roughness:.22,metalness:.28});
const tau=Math.PI*2;

function ornament(h,bone,origin,axis) {
  const pieces=new Map();
  function put(m,g,x=0,y=0,z=0) {
    if(!pieces.has(m))pieces.set(m,[]);
    pieces.get(m).push(g.translate(x,y,z));
  }
  function ring(m,r,width,y=0,depth=1) {
    put(m,new T.TorusGeometry(r,width,7,32).rotateX(Math.PI/2).scale(1,1,depth),0,y);
  }
  function gem(m,r,x,y,z,sx=1,sy=1,sz=1) {
    put(m,new T.SphereGeometry(r,10,6).scale(sx,sy,sz),x,y,z);
  }
  function finish(){
    const root=new T.Group();
    for(const [m,geos] of pieces) {
      const mesh=new T.Mesh(mergeGeometries(geos),m);
      mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
    }
    h.attach(bone,root,origin.toArray());
    if(axis)root.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());
  }
  return {put,ring,gem,finish};
}

export function dressGuardian(h,heavy=false,necklace=true){
  const female=h.V.height<1.56;
  const neck=h.rest.neck.clone();
  const pendant=ornament(h,'neck',neck);
  const cord=[];
  for(let j=0;j<35;j++){
    const a=tau*j/35, r=female ? .084 : heavy ? .11 : .096;
    cord.push(V(Math.sin(a)*r,-.044-.038*Math.cos(a),Math.cos(a)*r*1.21));
    pendant.gem(j%7===0?brass:bead,.009,Math.sin(a)*r,-.044-.038*Math.cos(a),Math.cos(a)*r*1.21,.98,1.1,.96);
  }
  pendant.put(bead,new T.TubeGeometry(new T.CatmullRomCurve3(cord,true),56,.003,5,true));
  pendant.finish();
  if(!necklace)h.bones.neck.remove(h.bones.neck.children.at(-1));
  for(const side of ['L','R']){
    const bone='farm_'+side;
    const d=h.rest[bone].clone().sub(h.rest['hand_'+side]);
    const cuff=ornament(h,bone,h.rest['hand_'+side].clone().addScaledVector(d,.34),d);
    const r=female ? .025 : heavy ? .032 : .027;
    cuff.put(leather,new T.CylinderGeometry(r*1.32,r,.106,22));
    cuff.ring(brass,r,.004,-.053);
    cuff.ring(brass,r*1.30,.004,.053);
    for(let i=-2;i<=2;i++)cuff.ring(i===0?brass:cloth,r*(1.155+.059*i),.006,.019*i);
    for(let j=0;j<12;j++) {
      const a=tau*j/12;
      cuff.gem(brass,.006,1.235*r*Math.sin(a),.019,1.235*r*Math.cos(a));
    }
    cuff.finish();
  }
}
export function dressDemon(h,boss) {
  const neck=h.rest.neck.clone();
  if(boss){
    const belt=ornament(h,'hips',h.rest.hips.clone().add(V(0,.086,0)));
    belt.put(leather,new T.CylinderGeometry(.148,.175,.093,32).scale(1,1,.74));
    belt.ring(brass,.148,.008,.045,.74);
    belt.ring(brass,.175,.008,-.045,.74);
    belt.gem(brass,.052,0,0,.126,1,1,.45);
    belt.gem(jewel,.037,0,0,.141,.85,1,.44);
    belt.finish();
  }
  const collar=ornament(h,'chest',neck.add(V(0,-.075,.0)));
  for(let i=0;i<3;i++){
    collar.ring(i===0?brass:iron,.12+i*.011,.017,-.026*i,.94);
    for(let j=0;j<18;j++){
      const angle=tau*j/18,r=.132+i*.011;
      collar.gem(brass,.006,Math.sin(angle)*r,-i*.026,Math.cos(angle)*r*.94);
    }
  }
  collar.gem(brass,.048,0,-.095,.146,1,1.3,.5);
  collar.gem(jewel,.033,0,-.095,.167,.9,1.3,.5);
  collar.finish();
  for(const side of ['L','R']){
    const bone='uarm_'+side;
    const dir=h.rest[bone].clone().sub(h.rest['farm_'+side]);
    const shell=ornament(h,bone,h.rest[bone].clone().addScaledVector(dir,-.056),dir);
    for(let i=0;i<3;i++) {
      const y=-i*.044,r=.118-i*.008;
      shell.put(iron,new T.SphereGeometry(1,20,8,0,tau,0,Math.PI/2).scale(r,.107,r),0,y);
      shell.ring(brass,r,.0055,y);
      for(let j=0;j<16;j++)shell.gem(brass,.004,Math.cos(j*tau/16)*r,y+.013,Math.sin(j*tau/16)*r);
    }
    if(boss) for(let i=-2;i<=2;i++){
      const geo=new T.ConeGeometry(.018,.117-.016*Math.abs(i),9);
      shell.put(brass,geo.rotateX(.36*i),0,.144-.02*Math.abs(i),i*.048);
    }
    shell.finish();
  }
}
