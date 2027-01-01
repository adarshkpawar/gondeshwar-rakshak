// World-space exclusion for the linear climb and chase. Called when laying
// trees and rocks, before the region tables below have been initialised.
function travelReserve(x,z){
  return x>-335 && x<-110 && Math.abs(z+90)<14 ||
         Math.abs(x+291)<5 && z>-81 && z<-46 ||
         x>-310 && x<-144 && Math.abs(z-195)<11;
}
function travelForestSlope(x){
  return x < -10 ? -2.56*ZA.smoothstep(-10-x,0,19) : -2.2-.36*ZA.smoothstep(x-106,0,17);
}

// Keep the slice's local coordinates for scripts, IK, actors, camera targets
// and the zoomed-in map. At a doorway we change reference frames, applying
// the same rigid transform to the set, hero, camera and companion.
const travel = (() => {
  const H=ft.hub, home=ft.home, ring=ft.akhada, hill=ft.hill, forest=ft.forest;
  const frames=new Map([
    [H,[0,0,0,1]], [home,[-10.5,.09,41.6,1]], [ring,[-112,.12,92,1]],
    [hill,[-181,.12,-90,-1]], [forest,[-277,2.6,195,1]]
  ]);
  const normalSpawn=P.go;
  let fresh=true;
  const model=kn();
  // The door is the only gap in the arena enclosure.
  for(const [x,z,w,d] of [[0,-13.6,29,.9],[-14.4,0,.9,28],[14.4,0,.9,28],[-8.6,14,12,.9],[8.6,14,12,.9]])
    ring.solid(x,z,w,d,0,2.6);
  ring.bounds=_h(-13.4,13.4,-12,15.4);
  home.bounds=_h(-4.1,4.1,-5.15,3.6);
  for(const [reg,[x,y,z]] of [[home,frames.get(home)],[ring,frames.get(ring)]]){
    for(const c of reg.colliders)H.colliders.push({x1:x+c.x1,x2:x+c.x2,z1:z+c.z1,z2:z+c.z2,y1:y+c.y1,y2:y+c.y2});
  }
  const roof=EA($A(9.65,.18,8.7),model.thatch,0,3.34,0,home.group);
  const rafters=[];
  for(const sign of [-1,1]){
    const r=EA($A(9.9,.27,4.82),model.thatch,0,4.04,sign*2.16,home.group);
    r.rotation.x=sign*.31;rafters.push(r);
    EA($A(.22,2.72,.36),model.wood,sign*1.11,1.36,-4,home.group);
    Fs(home.group,1.46*sign,0,-4.35);
  }
  EA($A(2.65,.18,.38),model.wood,0,2.76,-4,home.group);
  home.group.traverse(o=>{if(o.isHemisphereLight)o.intensity=.22});
  for(const x of [-2.6,2.6]) Fs(ring.group,x,.03,14.55);

  // A southern switchback off the ridge connects the summit with the
  // forest road. Treads and collision are evaluated from the same profile.
  const rise=8.06/44;
  const stairs=(x,z)=>x>=-293.1&&x<=-288.9&&z>=-77&&z<-50.6;
  function tread(z){return 8.12-rise*(1+Math.floor((z+77)/.6))}
  const deck=new Xe($A(4.2,.46,.61),model.floor,44);
  const piers=new Xe($A(3.85,1,.52),model.lime,44);
  const stairWorld=new vA();
  H.group.add(stairWorld);stairWorld.add(deck,piers);
  for(let i=0;i<44;i++){
    const z=-76.7+i*.6,y=tread(z);
    deck.setMatrixAt(i,new GA().makeTranslation(-291,y-.23,z));
    piers.setMatrixAt(i,new GA().makeScale(1,Math.max(.1,y),1).setPosition(-291,y/2-.29,z));
    if(i%7===0)for(const sign of [-1,1]){
      EA(Mt(.12,.15,.9),model.wood,-291+1.91*sign,y+.3,z,stairWorld);
      Fs(stairWorld,-291+1.91*sign,y+.75,z);
    }
  }
  deck.receiveShadow=piers.receiveShadow=true;
  const oldHeight=H.height;
  H.height=(x,z)=>{
    if(stairs(x,z))return tread(z);
    if(z>=-102&&z<=-78&&x>=-313&&x<=-111)return hill.height(-181-x,-90-z)+.12;
    if(z>=-78&&z<-77&&x>=-313&&x<=-273)return 8.12;
    if(x>=-307&&x< -147&&Math.abs(z-195)<8)return forest.height(x+277,z-195)+2.6;
    if(Math.abs(x+112)<14.5&&Math.abs(z-92)<14.2)return .12;
    if(Math.abs(x+10.5)<4.5&&Math.abs(z-41.6)<4)return .09;
    return oldHeight(x,z);
  };
  for(const [region,[x,y,z,d]] of [[hill,frames.get(hill)],[forest,frames.get(forest)]]){
    for(const c of region.colliders)H.colliders.push({
      x1:x+d*(d<0?c.x2:c.x1),x2:x+d*(d<0?c.x1:c.x2),
      z1:z+d*(d<0?c.z2:c.z1),z2:z+d*(d<0?c.z1:c.z2),y1:y+c.y1,y2:y+c.y2});
  }
  // Keep the edge of both forest ramps rooted in the soil.
  for(const sign of [-1,1])for(let i=0;i<14;i++){
    const x=-304+i*11;
    wi(stairWorld,x,x+11,195+sign*10-2,195+sign*10+2,-.2,Math.max(.35,forest.height(x+277,0)+2.62),.77);
  }
  function align(active){
    const [ox,oy,oz,d]=frames.get(active);
    for(const [reg,[x,y,z,f]] of frames){
      reg.group.position.set((x-ox)*d,y-oy,(z-oz)*d);
      reg.group.rotation.y=f===d?0:Math.PI;
    }
  }
  function visibility(){
    const frame=frames.get(P.region);
    if(!frame)return;
    const x=frame[0]+$.pos.x*frame[3],z=frame[2]+$.pos.z*frame[3];
    H.group.visible=true;
    home.group.visible=Math.hypot(x+10.5,z-41.6)<95;
    const inside=Math.abs(x+10.5)<4.52 && Math.abs(z-41.6)<4.2;
    roof.visible=!inside;
    for(const r of rafters)r.visible=!inside;
    ring.group.visible=Math.hypot(x+112,z-92)<145;
    hill.group.visible=Math.abs(z+90)<144&&x< -38;
    forest.group.visible=Math.abs(z-195)<137&&x< -80;
    stairWorld.visible=hill.group.visible||forest.group.visible;
  }
  P.go=(name,opts)=>{
    const active=normalSpawn(name,opts);
    if(frames.has(active)){align(active);visibility()}
    return active;
  };
  function enter(name,options={}){
    const next=ft[name], old=P.region;
    if(fresh||!frames.has(old)){
      fresh=false;
      return P.go(name,options);
    }
    if(next!==old){
      Oe.stop(); // A loose horse cannot follow across a change of local origin.
      const [x,y,z,s]=frames.get(old),[u,v,w,d]=frames.get(next);
      const change=obj=>obj.set((x+s*obj.x-u)*d,y+obj.y-v,(z+s*obj.z-w)*d);
      const delta=s===d?0:Math.PI;
      for(const p of [$.pos,$.root.position,dn,Qe.position,pm])change(p);
      $.root.rotation.y+=delta;$.face+=delta;zt+=delta;
      $.vx*=s*d;$.vz*=s*d;
      if(P.pet){
        change(P.pet.root.position);
        P.pet.root.rotation.y+=delta;
      }
      P.region=next;
      nw(next,vm);
      align(next);visibility();
      H.world.nature.sky.visible=true;
      P.rebaseChiku?.();
    }
    if(P.pet)P.pet.root.visible=options.chiku!==false;
    else if(P.save.chiku&&options.chiku!==false)P.companion($.pos.x-.6,$.pos.z-.5);
    $.root.visible=true;
    $.gesture=null;$.carry=false;
    return next;
  }
  // Short authored motion for dismounts, ceremonial poses and the recoil
  // from the curse. None of these reposition a player across a district.
  async function face(x,z,angle){
    const p=$.pos.clone(), a=$.face;
    const dist=Math.hypot(x-p.x,z-p.z);
    const heading=dist>.3?Math.atan2(x-p.x,z-p.z):angle;
    const duration=Math.max(.25,dist/3);
    let t=0;
    $.script({type:"walk"});
    await P.until(dt=>{
      const n=Math.min(1,(t+=dt)/duration);
      $.pos.set(ZA.lerp(p.x,x,n),0,ZA.lerp(p.z,z,n));
      $.pos.y=Be($.pos.x,$.pos.z);
      $.speed=dist/duration;
      $.face=a+en(heading-a)*ZA.smoothstep(n,0,.22)+en(angle-heading)*ZA.smoothstep(n,.72,1);
      return n===1;
    });
    $.reset();
  }
  const stepOff=(x,z)=>face(x,z,$.face);
  async function recoil(){
    const origin=$.pos.clone();
    let t=0;
    $.script({type:"walk"});
    await P.until(dt=>{
      const k=Math.min(1,(t+=dt)/.82), u=ZA.smootherstep(k,0,1);
      $.pos.x=origin.x+3.6*u;$.pos.z=origin.z-1.9*u;
      $.pos.y=Be($.pos.x,$.pos.z)+Math.sin(k*Math.PI)*.45;
      $.speed=4;
      return k===1;
    });
    $.reset();
  }
  async function trail(horse,points){
    const curve=new Re(points.map(([x,z])=>qt(x,0,z)),false,'centripetal');
    const o={width:1.15,speed:12,seat:1.7,horse:true};
    await saddle.mount(horse);
    Vi={vehicle:horse,curve,o,len:curve.getLength(),d:0,off:0,face:$.face,speed:0};
    $.script({type:'walk'});
    P.hint(document.body.classList.contains("touch")
      ? St("↑ वेग · ↓ थांबा · ↔ वळण","Stick ↑ gallop · ↓ stop · ↔ steer")
      : St("W वेग · S थांबा · A/D वळण","W gallop / resume · S stop · A/D steer"),7);
    await P.until(()=>Vi.d>=Vi.len);
    Vi=null;await saddle.down(horse);
  }
  function rideTick(e,dt,input){
    if(input.forward<-.3)e.braked=true;
    if(input.forward>.3)e.braked=false;
    const speed=e.braked?0:Math.min(input.forward>.3?15:9,Math.max(.64,Math.sqrt(17*(e.len-e.d))));
    e.speed+=Jn(speed-e.speed,-dt*10,dt*6);
    if(e.braked&&e.speed===0)P.hint(document.body.classList.contains("touch")
      ? St("↑ पुढे चला","Stick ↑ resume")
      : St('W · पुढे चला','W · Resume the ride'),.5);
    e.d=Math.min(e.len,e.d+dt*e.speed);
    const u=e.d/e.len;
    const position=e.curve.getPointAt(u), dir=e.curve.getTangentAt(u);
    e.off=Jn(e.off-input.side*dt*Math.min(2.45,e.speed*.31),-e.o.width,e.o.width);
    position.addScaledVector(qt(dir.z,0,-dir.x),e.off*Math.min(1,(e.len-e.d)/5));
    position.y=Be(position.x,position.z);
    e.face+=en(Math.atan2(dir.x,dir.z)-e.face)*Math.min(1,dt*7);
    $.pos.copy(position); $.face=e.face;
    e.vehicle.position.copy(position); e.vehicle.rotation.y=e.face;
    e.vehicle.userData.gait(Kt,e.speed);
    zt+=en(e.face+Math.PI-zt)*Math.min(1,dt*4);
  }
  async function approach(horse){
    P.goal(St("पश्चिमेच्या वाटेने विष्णू डोंगर गाठा","Follow the western trail to Vishnu hill"));
    H.veil.visible=false;
    await trail(horse,[[-34.6,17.6],[-42,24],[-52,26],[-71,10],[-86,-34],[-114,-57],[-115,-90],[-132,-90],[-173,-90]]);
  }
  async function descend(){
    P.calm=false;
    await P.walkTo(110,-10,St("दक्षिणेकडच्या पायऱ्या शोधा","Find the south stair on the ridge"),1.18);
    enter("hub");
    await P.walkTo(-291,-52,St("घाट उतरा","Descend the ridge"),2.1);
    const horse=Da();P.temp(H.group).add(horse);
    horse.position.set(-291,Be(-291,-49),-49);
    P.goal(St("जंगलाच्या वाटेसाठी घोड्यावर बसा","Mount up for the forest trail"));
    await P.interact(-291,-49,St("घोड्यावर बसा","Mount"),2.4,"storyMount");

    await trail(horse,[[-291,-49],[-289,8],[-280,62],[-309,151],[-311,187],[-303,195],[-286.5,196.6]]);
  }
  const homeDoor=()=>P.walkTo(-10.5,37.94,St("आजीच्या घरात जा","Step through Aaji’s front door"),.59);
  async function leaveHome(){
    await P.walkTo(0,-4.84,St("अंगणात या","Walk out to the courtyard"),.65);
    enter('hub');
  }
  async function homeward(){
    enter("hub");
    await P.walkTo(-151,195,St("जंगलातून बाहेर पडा","Reach the forest road"),3);
    await P.walkTo(-105,111,St("तालमीच्या दक्षिण वाटेकडे जा","Follow the road south of the akhada"),5);
    await P.walkTo(-45,41,St("पहिल्या वेशीकडे परता","Return towards the village gate"),5);
    await homeDoor();
  }
  async function training(){
    await leaveHome();
    await P.walkTo(-45,41,St("पश्चिमेकडून गावाला वळसा घाला","Skirt the western edge of the village"),5);
    await P.walkTo(-101,109,St("गोठ्यापलीकडे तालीम शोधा","Find the akhada beyond the stables"),4.5);
    await P.walkTo(-112,105,St("तालमीच्या दक्षिण दरवाजातून जा","Enter by the south gate of the akhada"),1.35);
  }
  async function leaveRing(){
    await P.walkTo(0,14.8,St("तालमीबाहेर या","Leave through the south door"),1.25);
    enter("hub");
    P.walkedOut=true;
  }
  return {restart(){fresh=true;P.walkedOut=false},visibility,enter,face,stepOff,recoil,approach,descend,homeDoor,leaveHome,homeward,training,leaveRing,rideTick};
})();
