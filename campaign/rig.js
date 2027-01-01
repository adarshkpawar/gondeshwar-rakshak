// Follow the scalp instead of instancing individual ringlets. Build once,
// taper the strands and merge by tone into just two head-bound meshes.
function sweptLocks(body, masks, color, head, pivot){
  const inside=masks.hair(), tones=[[],[]], eye=body.eye_L[1];
  let seed=103;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const count=body.P.length/3;
  for(let index=0;index<count;index++){
    if(!inside(index))continue;
    const root=new J().fromArray(body.P,index*3);
    if(root.y<eye+.006||random()>.57)continue;
    const normal=new J().fromArray(body.Nr,index*3).normalize();
    const front=ZA.smoothstep(root.z,-.015,.09);
    const brush=new J(.45*front+normal.x*.13,-.55+front*.76,-1);
    brush.addScaledVector(normal,-brush.dot(normal)).normalize();
    const len=.028+random()*.021, lift=.008+.007*front+random()*.005;
    const path=new Re([
      root.clone().addScaledVector(normal,.004),
      root.clone().addScaledVector(normal,lift).addScaledVector(brush,len*.45),
      root.clone().addScaledVector(normal,lift*.8).addScaledVector(brush,len*.79),
      root.clone().addScaledVector(normal,.0002).addScaledVector(brush,len)
    ].map(p=>p.sub(pivot)));
    const lock=new Et(path,6,.004+random()*.002,5), points=lock.attributes.position;
    for(let j=0;j<=6;j++){
      const center=path.getPointAt(j/6);
      for(let s=0;s<=5;s++){
        const p=6*j+s, v=new J().fromBufferAttribute(points,p).lerp(center,.94*(j/6)**3);
        points.setXYZ(p,v.x,v.y,v.z);
      }
    }
    tones[random()<.23?1:0].push(lock);
  }
  tones.forEach((parts,n)=>{
    if(!parts.length)return;
    const material=new NA({color:n?'#291811':color,roughness:n?.49:.66});
    const locks=new UA(ce(parts),material);
    locks.name='Swept hair';
    head.add(locks);
  });
}

function readyToSalute(hero){
  return ur()&&!P.isChiku?.()&&!hero.busy&&!hero.air&&!hero.carry&&!hero.guard&&!hero.crouch&&
    hero.speed<.35&&hero.roll<=0&&hero.attack<=0&&hero.hurt<=0&&!hero.swimming&&
    !Oe.mount&&!Vi&&!xt&&!vs&&!arsenal.charging;
}
function devotionalPose(hero,dt){
  if(hero.salute&&!readyToSalute(hero))hero.salute=0;
  const k=Jn(dt*6,0,1);
  hero.squat=Jn(hero.squat+(hero.crouch?k:-k),0,1);
  hero.kneel=Jn(hero.kneel+(hero.G.meditate?dt*1.25:-dt*1.75),0,1);
  return hero.salute||hero.kneel>.17;
}
function kneelingPose(hero,r){
  // A knee-supported seat on the heels. As the shins fold under the
  // torso, solve the hip height from the leg lengths and the floor.
  const t=_i(hero.kneel), thigh=.16+1.02*t, shin=.16+1.47*t;
  const h=r.h, height=h.rest.foot_L.y+.047*t+
    r.len.thigh_L*Math.cos(thigh)+r.len.shin_L*Math.cos(shin)+
    h.rest.hips.y-h.rest.thigh_L.y;
  r.hips(De(0,height,-.15*t),0,0,0);
  for(const [side,s] of [['L',1],['R',-1]]){
    r.aim('thigh_'+side,De(.045*s,-Math.cos(thigh),Math.sin(thigh)));
    r.aim('shin_'+side,De(-.036*s,-Math.cos(shin),-Math.sin(shin)));
    r.set('foot_'+side,vo().setFromAxisAngle(De(1,0,0),2.82*t));
  }
}

(()=>{
  const button=DA('namaste');
  function toggle(){
    if($.salute)$.salute=0;
    else if(readyToSalute($))$.salute=1;
    else if(ur())P.hint(ze.lang==='hi'?'हाथ जोड़ने के लिए स्थिर खड़े रहें':St('नमस्कारासाठी स्थिर उभे राहा','Stand still to fold your hands'),1.8);
  }
  button.onclick=toggle;
  addEventListener('keydown',event=>{
    if(event.code==='KeyU'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&ur()&&!document.querySelector('dialog[open]'))toggle();
  });
  const hud=campaign.hud;
  let language=null, pressed=false;
  campaign.hud=function(dt){
    hud(dt);
    if(language!==ze.lang){
      language=ze.lang;
      button.dataset.caption=language==='hi'?'प्रणाम':St('नमस्कार','Pray');
      button.setAttribute('aria-label',language==='hi'?'प्रणाम':St('नमस्कार','Namaste'));
    }
    if(pressed!==!!$.salute){
      pressed=!!$.salute;
      button.classList.toggle('on',pressed);
      button.setAttribute('aria-pressed',String(pressed));
    }
  };
})();

function marutiStance(body){
  const r=body.rigger,h=body.rest.hips.y;
  r.hips(KA(0,h-.044,0),0,-.045,0);
  r.turn('spine',-.025,.025,0); r.turn('chest',-.03,.025,0);
  r.turn('neck',.05,0,0); r.turn('head',.01,.01,0);
  for(const [side,s] of [['L',1],['R',-1]]){
    r.leg(side,KA(s*.154,body.rest.foot_L.y,.085*s),0,.155*s);
  }
  // Right hand up by the shoulder, left hand resting on the hip.
  Qs(r,'R',[-.27,-.78,.53],[.09,.92,.38],.96);
  Qs(r,'L',[.63,-.79,-.02],[-.72,-.44,.44],.36);
}
function marutiGada(body,kit){
  const palm=kit.palm('R',.047),rest=body.rest.uarm_R;
  const shoulder=KA(rest.x+.022,rest.y+.102,rest.z);
  const axis=shoulder.sub(palm).normalize();
  const gada=$d(kit,body.rig,.84);
  gada.name='Maruti gada';
  gada.position.copy(palm).addScaledVector(axis,-.14);
  gada.quaternion.setFromUnitVectors(KA(0,1,0),axis);
  body.rigger.aim('hand_R',axis,body.rigger.grip.R);
}

// Bake the actual Hanuman rig into one opaque bronze and sindoor figure.
// No extra skeletons, particles or divine material passes at the akhada.
function castMaruti(region){
  const god=Pa.hanuman||=_d('hanuman',100), model=god.body.root;
  // SkinnedMesh refreshes its inverse bind matrix in updateMatrixWorld.
  // Updating the transform alone bakes the sky apparition's scale into skin
  // but leaves the crown, eyes and mace at the original model scale.
  god.group.updateMatrixWorld(true);
  const inverse=model.matrixWorld.clone().invert(),point=KA();
  const positions=[],colors=[],indices=[];
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geom=mesh.geometry,offset=positions.length/3, matrix=inverse.clone().multiply(mesh.matrixWorld);
    const uniforms=mesh.material.uniforms, base=uniforms?.uColor?.value||mesh.material.color;
    const color=new gA(), vermilion=new gA('#d55522');
    if(mesh.isSkinnedMesh)mesh.skeleton.update();
    for(let i=0;i<geom.attributes.position.count;i++){
      mesh.getVertexPosition(i,point).applyMatrix4(matrix);
      positions.push(point.x,point.y,point.z);
      color.copy(base);
      if(geom.attributes.color&&mesh.material.vertexColors)color.multiply(new gA().fromBufferAttribute(geom.attributes.color,i));
      if(mesh.isSkinnedMesh&&color.r>.12)color.lerp(vermilion,.26);
      colors.push(color.r,color.g,color.b);
      if(!geom.index)indices.push(offset+i);
    }
    if(geom.index)for(const index of geom.index.array)indices.push(offset+index);
  });
  const geo=new qA();
  geo.setAttribute('position',new SA(positions,3));
  geo.setAttribute('color',new SA(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  const size=Math.min(.92/(max.y-min.y),1.14/(max.x-min.x),1.04/(max.z-min.z));
  geo.translate(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);
  geo.scale(size,size,size);
  const sculpture=pe(geo,new NA({vertexColors:true,roughness:.61,metalness:.19,side:Ae}),0,.505,-12.38,region.group);
  sculpture.name='Maruti shrine';
  sculpture.castShadow=true;sculpture.receiveShadow=true;
  region.maruti=sculpture;
  const brass=kn().brass;
  // A shallow aureole behind the crown and a small footplate on the plinth.
  const frame=He.Builder({brass,stone:kn().floor});
  frame.cyl('stone',.34,.37,.038,-.054,.5,-12.38,32);
  frame.cyl('brass',.312,.33,.016,-.054,.538,-12.38,32);
  sculpture.position.y=.554;
  for(const radius of [.192,.225])
    frame.add('brass',new ae(radius,.009,6,40),-.072,1.186,-12.56);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    frame.add('brass',new zA(.013,6,4),-.072+.209*Math.cos(a),1.186+.209*Math.sin(a),-12.56);
  }
  frame.finish(region.group);
  for(const side of [-1,1]){
    pe(Mt(.062,.091,1.16,10),brass,side*.76,1.08,-12.72,region.group);
    pe(new bt([[.13,0],[.14,.08],[.1,.14],[.19,.21],[.19,.26]].map(v=>new lA(...v)),16),
      brass,side*.76,1.55,-12.72,region.group);
  }
  pe($A(2.08,.12,1.26),kn().floor,0,1.86,-12.45,region.group);
}

function tamasurArmour(body,gold){
  const steel=Gc('#322537',{roughness:.43,metalness:.7});
  const ember=new Ie({color:'#ff6418',toneMapped:false});
  const chest=body.rest.chest,centre=new vA();
  body.attach('chest',centre,chest.toArray());
  for(const s of [-1,1]){
    const shoulder=new vA();
    body.attach('chest',shoulder,[s*.215,body.rest.uarm_L.y+.031,0]);
    shoulder.rotation.z=s*-.32;
    const plates=[];
    for(let i=0;i<3;i++){
      const plate=new zA(.128-i*.008,16,7,0,Mi,0,1.49);
      plate.scale(1,.59,1.06).translate(0,-.026*i,0);plates.push(plate);
    }
    pe(ce(plates),steel,0,0,0,shoulder);
    pe(new ae(.126,.007,6,24),gold,0,.006,0,shoulder).rotation.x=Math.PI/2;
    const strip=[KA(s*.157,.059,.103),KA(s*.092,-.047,.158),KA(0,-.13,.172)];
    pe(new Et(new Re(strip),12,.012,6),gold,0,0,0,centre);
    pe(new Et(new Re(strip),12,.004,5),ember,0,.012,.01,centre);
  }
  pe(new ae(.05,.013,8,12),gold,0,-.139,.17,centre);
  pe(new pi(.043,1),ember,0,-.139,.174,centre);
}
