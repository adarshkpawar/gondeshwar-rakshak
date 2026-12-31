// Chiku uses the prototype's world-space terrain and obstacle queries. The root
// is a support point, never the torso. Only the shoulders/arcs use full 3D.
;(()=>{
  const V=qt, tau=2*Math.PI, up=V(0,1,0), {sin,cos,abs,max,min,hypot,atan2}=Math;
  const ease=(a,b,k)=>a+(b-a)*Jn(k,0,1);
  const forward=a=>V(sin(a),0,cos(a));
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const shade=jt('#583828'), coat=jt('#81583d'), cream=jt('#d1a57a'), skin=jt('#c28463');
  const dark=jt('#211518',{roughness:.23}), brass=jt('#f0ae47',{metalness:.52,roughness:.32});
  const scarf=jt('#b43321'), amber=jt('#a75e28',{roughness:.2}), glint=new Ie({color:'#fffacf'});
  const ball=jn(1,20,14), tube=new jA(.74,1,1,12), box=new ke(1,1,1);
  function oval(parent,m,x,y,z,w,h,d){
    const mesh=pe(ball,m,x,y,z,parent);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  function branch(parent,m,r,geo=tube){
    const mesh=pe(geo,m,0,0,0,parent);
    const axis=V();
    return (a,b)=>{
      axis.subVectors(b,a);
      mesh.position.lerpVectors(a,b,.5);
      mesh.scale.set(r,max(.001,axis.length()),r);
      mesh.quaternion.setFromUnitVectors(up,axis.normalize());
    };
  }
  function mane(parent,x,y,z,w,h,d){
    // Short tapered guard hairs stay attached to each moving body segment.
    const count=420, tuft=new Xe(new ge(.004,.028,4),coat,count), frame=new Je(), tint=new gA();
    const normal=V();
    for(let i=0;i<count;i++){
      const a=i*2.399963, t=2*(i+.5)/count-1, s=Math.sqrt(1-t*t);
      normal.set(sin(a)*s,t,cos(a)*s);
      frame.position.set(x+w*normal.x,y+h*t,z+d*normal.z);
      normal.z-=.82;normal.y-=.44;
      frame.quaternion.setFromUnitVectors(up,normal.normalize());
      frame.scale.set(1,.65+.6*abs(sin(i*317)),1);
      frame.updateMatrix();tuft.setMatrixAt(i,frame.matrix);
      tuft.setColorAt(i,tint.setScalar(.55+.66*abs(sin(7*i))));
    }
    parent.add(tuft);
  }
  // Two-link IK with a species-specific knee/elbow pole, so planted hands
  // remain low as the torso rotates from quadruped to seated.
  function limb(root,k,arm){
    const end=new vA();root.add(end);
    const a=branch(root,coat,arm?.042:.056),b=branch(root,shade,.032);
    const elbow=oval(root,coat,0,0,0,.035,.035,.035);
    oval(end,skin,0,0,.023,.032,.017,.041);
    for(let i=-1;i<=1;i++)oval(end,skin,.016*i,-.004,.064,.008,.009,.029).rotation.y=i*.12;
    const mid=V(),pole=V();
    return (from,to)=>{
      end.position.copy(to);
      mid.lerpVectors(from,to,.5);
      const reach=from.distanceTo(to);
      const bend=Math.sqrt(max(.001,(arm?.049:.039)-reach*reach*.25));
      pole.set(.46*k,.06,arm?-1:1).normalize();
      mid.addScaledVector(pole,bend);elbow.position.copy(mid);
      a(from,mid);b(mid,to);
    };
  }
  Hh=()=>{
    const root=new vA(),back=new vA(),head=new vA();
    root.add(back,head);
    oval(back,coat,0,0,0,.122,.256,.119);mane(back,0,0,0,.121,.255,.117);
    oval(back,cream,0,.019,.059,.093,.182,.08);
    oval(back,shade,0,-.12,0,.118,.132,.121);
    oval(head,coat,0,.013,-.025,.122,.115,.119);mane(head,0,.013,-.027,.12,.114,.115);
    oval(head,skin,0,0,.047,.092,.083,.083);
    oval(head,cream,0,-.041,.103,.064,.046,.059);
    oval(head,skin,0,-.03,.146,.032,.021,.023);
    const eyes=[];
    for(const k of [-1,1]){
      oval(head,shade,k*.116,.02,-.008,.027,.046,.039);
      oval(head,skin,k*.122,.017,.007,.019,.034,.029);
      oval(head,cream,k*.08,-.021,.053,.031,.058,.043);
      oval(head,shade,k*.042,.048,.104,.046,.014,.016).rotation.z=-k*.16;
      oval(head,dark,k*.012,-.031,.167,.006,.004,.003);
      const eye=new vA();head.add(eye);eye.position.set(k*.04,.019,.116);eyes.push(eye);
      oval(eye,dark,0,0,0,.021,.018,.014);
      oval(eye,amber,0,0,.01,.014,.015,.01);
      oval(eye,dark,0,0,.017,.01,.011,.006);
      oval(eye,glint,-.004,.006,.023,.0038,.0038,.002);
    }
    oval(head,dark,0,-.062,.154,.026,.0025,.003);
    const collar=pe(new ae(.09,.014,7,28),scarf,0,.184,0,back);collar.rotation.x=1.57;
    oval(back,brass,0,.162,.101,.013,.019,.007);
    const parcel=new vA();back.add(parcel);parcel.position.set(0,-.02,-.129);
    pe(new jA(.035,.035,.245,16),cream,0,0,0,parcel).rotation.z=1.57;
    pe(new jA(.038,.038,.04,16),scarf,0,0,0,parcel).rotation.z=1.57;
    const legs=[];
    for(const k of [-1,1])for(const arm of [false,true])legs.push({k,arm,bend:limb(root,k,arm)});
    const tail=Array.from({length:16},(_,i)=>branch(root,i<11?coat:shade,.022-i*.00079,new jA(.98,1,1.22,8)));
    let phase=0, sit=0, land=0;
    function pose(dt,t,speed,state={}){
      const {flying,perched,climb,crouch,grab=0,item=false}=state;
      const walk=min(speed/1.35,1), zoom=Jn((speed-3)/5,0,1);
      phase+=dt*min(speed*6.1,26);
      sit=ease(sit,perched?1:flying||climb?0:1-walk,dt*11);
      land=max(0,land-dt*6);
      if(flying)land=1;
      const bob=.008*sin(t*4)+walk*.024*sin(phase*2)-(!flying?.054*land:0);
      const y=.333+bob-.08*sit-(crouch?.115:0)+(climb?.13:0);
      back.position.set(0,y,0);
      back.rotation.set(1.36-1.25*sit-(climb?1.2:0),.1*walk*sin(phase),.045*sin(phase)*walk);
      const neck=V(0,.255,.034).applyQuaternion(back.quaternion).add(back.position);
      head.position.copy(neck).add(V(0,.066,.055));
      const scratch=sit*(t%14>12.3?1:0);
      head.rotation.set(.035*cos(phase*2)-.08+sit*.13*sin(t*2)+.31*grab,.43*sin(t*1.2)*sit,.11*sin(t)*sit);
      for(const eye of eyes)eye.scale.y=max(.055,min(1,abs((t+.17)%3.6-.52)*12));
      parcel.visible=item;
      for(const {k,arm,bend} of legs){
        const joint=V(k*.093,arm?.124:-.121,0).applyQuaternion(back.quaternion).add(back.position);
        const sign=arm?1:-1, angle=phase+(arm?0:Math.PI*.86)+(k>0?0:Math.PI);
        const lift=max(0,sin(angle)),reach=cos(angle);
        const foot=V(.099*k,.018+walk*(.103+.036*zoom)*lift,.172*sign+walk*(.139+.075*zoom)*reach);
        foot.lerp(V(k*.106,arm?.021:.022,arm?.176:.011),sit);
        if(climb)foot.set(.107*k,y+sign*.225+reach*.118,.187-lift*.06);
        if(flying)foot.set(.098*k,.174+sign*.068,.297*sign);
        if(arm&&k===1&&scratch)foot.lerp(head.position.clone().add(V(.12,.018+.04*sin(24*t),.002)),scratch);
        if(arm&&k===-1&&grab)foot.lerp(V(-.04,.305,.344),grab);
        bend(joint,foot);
      }
      let tip=V(0,-.15,-.09).applyQuaternion(back.quaternion).add(back.position);
      for(let i=0;i<tail.length;i++){
        const a=i/16, curl=-.5+2.8*a-.15*walk+.12*sin(t*1.3+a*6);
        const next=tip.clone().add(V(.013*sin(t*3-4*a),.046*sin(curl),-.046*cos(curl)));
        if(perched)next.y-=.046;
        tail[i](tip,next);tip=next;
      }
    }
    root.userData.pose=pose;
    pose(.15,0,0);
    return root;
  };

  let control=null, route=null, trail=[], flight=null, action=false, nextDistract=0;
  let wantSeat=false, vY=0, stuck=0, tilt=0, previousPos;
  const ground=(x,z)=>V(x,Be(x,z),z);
  const footPoint=(d,s)=>$.pos.clone().addScaledVector(forward($.face),d).addScaledVector(forward($.face+1.57),s);
  function seat(){
    const p=$.h.bones.uarm_L.getWorldPosition(V());
    return p.addScaledVector(forward($.face+1.57),.058).addScaledVector(up,.081).addScaledVector(forward($.face),-.061);
  }
  function release(){
    if(control){
      zt=control.yaw;Jo=control.pitch;
      if(control.free)P.goal(control.goal);
      dn.copy($.pos);
    }
    if(route)route.group.removeFromParent();
    control=route=null;action=false;
  }
  P.rebaseChiku=()=>{
    trail=[];flight=null;vY=stuck=tilt=0;previousPos=null;
    if(P.pet?.perched)P.pet.root.position.copy(seat());
    else if(P.pet)P.pet.root.position.y=Be(P.pet.root.position.x,P.pet.root.position.z);
  };
  const oldDrop=P.dropPet;
  P.dropPet=()=>{release();wantSeat=false;nextDistract=0;P.rebaseChiku();oldDrop()};
  const oldClean=hr;
  hr=()=>{release();oldClean()};
  P.isChiku=()=>!!control;
  const okToSwitch=()=>ur()&&!$.air&&!$.busy&&!$.attack&&$.roll<=0&&!Oe.mount&&!xt&&!Vi&&!vs&&!P.fighting&&!yn.alive().length&&!inWater();
  function inWater(){
    return P.region===ft.hub && $.pos.x>57 && $.pos.y<-.42;
  }
  function take(free){
    control={free,yaw:zt,pitch:Jo,goal:DA('goal').textContent};
    P.lock=null;$.vx=$.vz=$.speed=$.buffer=0;
    $.guard=$.crouch=false;
    wantSeat=false;P.pet.mode='follow';
    if(free){
      P.goal(St("चिकू · V परत · Space उडी · C लपा","Chiku · V return · Space leap · C hide"));
      Jo=.24;
    }
    action=false;
  }
  const oldInput=Qx, oldUse=km,oldCam=Dm,oldHud=px;
  Qx=()=>control?{forward:0,side:0,x:0,z:0}:oldInput();
  km=()=>{
    if(!control||!ur())return oldUse();
    action=true;
  };
  function jump(){
    if(!control?.free||flight||vY)return;
    vY=5.85;
  }
  function switchFree(){
    if(route||!ur()||!P.pet?.root.visible)return;
    if(control){release();P.pet.mode='follow';return}
    if(!P.save.scouted&&!(P.save.m>5||P.save.done||!Po)){
      P.toast(St("वही आणल्यावर चिकूला चालवा.","Recover the ledger to unlock scouting."));return;
    }
    if(!okToSwitch())return P.toast(St("सुरक्षित जागी थांबा.","Find safe footing first."));
    take(true);
  }
  function shoulder(){
    if(!P.pet?.root.visible||control||!ur())return;
    wantSeat=!wantSeat; P.pet.mode='follow';
    P.toast(wantSeat?St("चिकू · खांद्यावर","Chiku · Shoulder"):St("चिकू · सोबत चल","Chiku · Follow"),1.4);
  }
  const oldOrder=Nm;
  Nm=()=>{
    if(control){if(control.free)switchFree();return}
    if(!P.pet?.root.visible)return;
    if(P.pet.mode==='distract'){shoulder();return}
    if(wantSeat){shoulder();return}
    oldOrder();
  };
  addEventListener('keydown',e=>{
    if(!ur()||!P.pet?.root.visible)return;
    if(e.code==='KeyV'||e.code==='KeyG'){
      if(!e.repeat)(e.code==='KeyG'?shoulder:switchFree)();
    }else if(control&&['KeyJ','KeyK','KeyF','KeyH','KeyR','Space','ShiftLeft','ShiftRight'].includes(e.code)){
      if(e.code==='Space'&&!e.repeat){if(route)action=true;else jump()}
    }else return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  addEventListener('pointerdown',e=>{
    if(!ur()||!control)return;
    const a=e.target.closest?.('[data-a]')?.dataset.a;
    if(['light','heavy','horse','dodge','jump','guard'].includes(a)){
      if(a==='jump'){if(route)action=true;else jump()}
      e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  const attack=$.attackInput;
  $.attackInput=function(kind){if(!control)return attack.call(this,kind)};
  const toggle=document.createElement('button');
  toggle.textContent='V';toggle.style.color='#fbd489';toggle.hidden=true;
  toggle.onclick=switchFree;DA('top').prepend(toggle);
  let prompt='';
  px=t=>{
    oldHud(t);
    toggle.hidden=!P.pet?.root.visible||!!route||!ur();
    toggle.textContent=control?.free?'↩':'V';
    toggle.title=St('चिकूला चालवा','Control Chiku');
    if(control&&ur()){
      DA('prompt').textContent=prompt;DA('prompt').classList.toggle('on',!!prompt);
    }
  };

  // Store only travelled path points. They form a safe fallback around corners
  // when the immediate direction to the hero intersects a wall.
  function track(){
    if(!trail.length||dist(trail[trail.length-1],$.pos)>.38)trail.push($.pos.clone());
    if(trail.length>240)trail.shift();
  }
  function steer(pet,target,dt,rate){
    const p=pet.root.position, old=p.clone(), len=dist(p,target);
    if(len<.17)return 0;
    const a=atan2(target.x-p.x,target.z-p.z);
    const move=min(rate*dt,len), x=sin(a)*move,z=cos(a)*move;
    er(p,x,z,.155,.52,.57);
    if(dist(old,p)<move*.45){
      const side=sin(pet.t*1.8)>0?1:-1;
      er(p,-side*z,side*x,.155,.52,.57);
      stuck+=dt;
    }else stuck=max(0,stuck-2*dt);
    pet.root.rotation.y+=en(a-pet.root.rotation.y)*min(1,dt*18);
    return dist(old,p)/max(.00001,dt);
  }
  function leap(pet,to,duration,height,onLand){
    flight={from:pet.root.position.clone(),to,duration,height,onLand,time:0};
    vY=0;
  }
  function advance(pet,dt){
    const f=flight, to=typeof f.to==='function'?f.to():f.to;
    f.time+=dt;
    const u=min(1,f.time/f.duration);
    pet.root.position.lerpVectors(f.from,to,u).y+=4*u*(1-u)*f.height;
    pet.root.rotation.y=atan2(to.x-f.from.x,to.z-f.from.z);
    if(u===1){flight=null;f.onLand?.()}
  }
  function floor(pet,dt){
    const p=pet.root.position;
    const y=la(p.x,p.z,p.y);
    if(p.y>y+.18||vY){vY-=dt*18;p.y+=vY*dt}
    if(p.y<=y||!vY){p.y=y;vY=0}
  }
  function follow(pet,dt){
    const p=pet.root.position, mounted=Vi||Oe.mount;
    const ride=!control&&(mounted||wantSeat||inWater()||$.busy);
    if(pet.perched){
      p.copy(seat());pet.root.rotation.y=$.face-.21;
      if(!ride){
        const dest=footPoint(-.47,.79);dest.y=Be(dest.x,dest.z);
        leap(pet,dest,.48,.24,()=>trail=[]);pet.perched=false;
      }
      return 0;
    }
    if(ride&&dist(p,$.pos)<(mounted?3.2:1.62)){
      leap(pet,seat,.44,.64,()=>{pet.perched=true});
      return 0;
    }
    if(control?.free){
      const input=oldInput(),rate=input.crouch?1.45:input.sprint?7:4.2;
      const len=hypot(input.x,input.z);
      if(dist(p,$.pos)>26||p.y<$.pos.y-4){
        P.toast(St("आदर्शकडे परत जा","Return to Adarsh"));
        release();return 0;
      }
      if(len<.1)return 0;
      const target=p.clone().add(V(input.x,0,input.z).normalize());
      if(P.region===ft.hub&&target.x>57&&Be(target.x,target.z)<-.36)return 0;
      return steer(pet,target,dt,rate*min(1,len));
    }
    track();
    let target=ride?$.pos:footPoint(-1.03,.88);
    if(!ride&&pet.mode==='wait'){
      pet.root.rotation.y+=en(atan2($.pos.x-p.x,$.pos.z-p.z)-pet.root.rotation.y)*min(1,dt*4);
      return 0;
    }
    if(!ride&&pet.mode==='investigate'){
      let goal=P.spots[0]||(an.visible?an.position:null);
      if(goal&&dist(goal,$.pos)<15)target=V(goal.x+.54,0,goal.z);
    }
    if(!ride&&pet.mode==='distract'){
      const foe=yn.alive().find(f=>!f.spar&&f!==P.bossFoe&&dist(f.pos,$.pos)<12);
      if(foe){
        target=foe.pos.clone().addScaledVector(forward(pet.t*2),2.6);
        if(nextDistract<=Kt&&dist(p,foe.pos)<3.5){
          nextDistract=Kt+8;
          foe.cool=max(foe.cool,1.15);foe.face=atan2(p.x-foe.pos.x,p.z-foe.pos.z);
          pet.wave=.54;he.swing();
        }
      }
    }
    const d=dist(p,$.pos);
    if((d>3||stuck>.09)&&trail.length>1){
      while(trail.length>1&&dist(trail[0],p)<1.08)trail.shift();
      if(dist(trail[0],p)<d+.65)target=trail[0];
    }else if(d<2.75)trail.length=0;
    if(stuck>.36){
      const landing=trail.find(a=>dist(p,a)>1.15&&dist(p,a)<3.4&&a.y>p.y-.7&&a.y<p.y+1.84);
      if(landing){
        const end=landing.clone();end.y=Be(end.x,end.z);
        leap(pet,end,.41,.74);
      }
      stuck=0;
    }
    return steer(pet,target,dt,min(16,2.2+dist(p,target)*2.9));
  }

  // Short directed routes use a local forward axis, so a bridge can also
  // span an underground stream independent of the surface terrain.
  const wood=jt('#785037'),leaf=jt('#426337'),silk=jt('#ca5726'),marker=new Ie({color:'#ffcf64'});
  function routeFor(id,x,z){
    const group=P.temp(at), original=$.pos.clone(), end=ground(x,z);
    const below=id.startsWith('M15')||id==='M16', living=['M09','M10'].includes(id);
    const angle=below?Math.PI:dist(end,original)>.5?atan2(end.x-original.x,end.z-original.z):$.face;
    const axis=forward(angle), right=forward(angle+1.57);
    const width=below?4.2:Jn(dist(end,original)-1,3.5,6), foot=end.clone().addScaledVector(axis,-width);
    foot.y=Be(foot.x,foot.z);
    const height=max(foot.y,end.y,original.y)+(below?1.48:living?2.62:2.1);
    const start=foot.clone().addScaledVector(axis,-.24);
    start.y=Be(start.x,start.z);
    const turn=id==='M09'?.92:id==='M16'?-.72:0;
    const atStep=(f,y=height)=>foot.clone().lerp(end,f).addScaledVector(right,turn*sin(f*Math.PI)).setY(y);
    const woodBeam=(from,to,r,mat=wood,round=false)=>{
      const piece=pe(round?tube:box,mat,0,0,0,group),d=to.clone().sub(from);
      piece.position.lerpVectors(from,to,.5);
      piece.scale.set(r,d.length()+.035,r);
      piece.quaternion.setFromUnitVectors(up,d.normalize());return piece;
    };
    const useJump=['M05','M09','M15C','M16','S01'].includes(id);
    for(const f of [0,.43,.63,1]){
      const anchor=atStep(f,height-.12), onFloor=anchor.clone().setY(Be(anchor.x,anchor.z)-.1);
      woodBeam(onFloor,anchor,living?.15:.17,wood,living);
      if(living){
        for(const k of [-1,1]){
          const limb=anchor.clone().addScaledVector(right,k*1.3).addScaledVector(up,.44);
          woodBeam(anchor.clone().addScaledVector(up,-.93),limb,.091,wood,true);
          for(let i=0;i<4;i++)oval(group,leaf,limb.x+.19*cos(i*7),limb.y+.07*i,limb.z+.31*sin(i*7),.43,.074,.145).rotation.z=k*.23;
        }
      }
    }
    const beam=(a,b)=>woodBeam(atStep(a,height-.121),atStep(b,height-.121),.24);
    beam(-.07,.425);if(!useJump)beam(.425,.615);beam(.615,1.09);
    for(let y=start.y+.21;y<height-.12;y+=.27){
      const left=atStep(-.025,y).addScaledVector(right,-.21);
      woodBeam(left,left.clone().addScaledVector(right,.42),.042,living?leaf:brass,true);
    }
    const tray=pe(box,wood,0,0,0,group);tray.position.copy(atStep(1,height-.089));tray.rotation.y=angle;tray.scale.set(1,.167,.88);
    const lock=pe(new ae(.128,.026,10,28),brass,0,0,0,group);lock.rotation.y=angle;lock.position.copy(atStep(1,height+.28));
    const rope=pe(new jA(.032,.032,.55,12),scarf,0,0,0,group);rope.position.copy(lock.position);
    const taskItem=new vA();group.add(taskItem);taskItem.position.copy(atStep(1.035,height+.126));taskItem.rotation.y=angle;
    if(['M05','M16','S02'].includes(id)){
      for(let i=0;i<3;i++)pe(box,i===1?cream:scarf,0,i*.047,0,taskItem).scale.set(.26,.044,.21);
    }else if(id==='S01')pe(box,silk,0,0,0,taskItem).scale.set(.34,.34,.046);
    else oval(taskItem,brass,0,0,0,.11,.109,.048);
    const halo=pe(new ae(.166,.011,6,24),marker,0,0,0,group);halo.rotation.x=1.57;
    let stage=0, heightNow=start.y, f=0, timer=0, answer=false, waiting=0, pose={}, speed=0;
    const instructions=()=>{
      if(stage===0)return St("W / ↑ · खांब चढा","W / ↑ · Climb the support");
      if(stage===1)return St("W / ↑ · तुळईवरून जा","W / ↑ · Cross the beam");
      if(stage===2)return useJump?St("E · उडी मारा","E · Leap the gap"):St("E · कडी ओढा","E · Pull the latch");
      if(stage===3)return St("W / ↑ · खुणेकडे जा","W / ↑ · Reach the marker");
      if(stage===4)return id==='M09'?St("E · वाट शोधा","E · Mark the trail"):['M05','M16','S01','S02','M15C'].includes(id)?St("E · वस्तू उचला","E · Retrieve the item"):St("E · दोर ओढा","E · Pull the rope");
      if(stage===6)return St("S / ↓ · आदर्शकडे परत जा","S / ↓ · Return to Adarsh");
      return '';
    };
    function tick(pet,dt){
      let p=pet.root.position, cmd=oldInput();
      const fwd=cmd.forward, tap=action;
      action=false;prompt=instructions();
      speed=0; pose={item:stage>=6};
      halo.position.copy(stage<2?atStep(.405):stage===2?atStep(.65):stage<6?atStep(1):start);
      halo.position.y+=.06+.05*sin(Kt*4);
      if(flight){advance(pet,dt);pose.flying=true;return}
      if(stage===0){
        const step=Jn(fwd,-1,1)*dt*1.66;
        heightNow=Jn(heightNow+step,start.y,height);
        p.copy(start).setY(heightNow);
        p.addScaledVector(axis,.24*pa((heightNow-height+.36)/.36));
        pet.root.rotation.y=angle;
        speed=abs(step)/dt;pose.climb=true;
        if(heightNow>=height)stage=1;
      }else if([1,3,6].includes(stage)){
        const bound=stage===1?.391:stage===3?.94:.06;
        const previous=f, dir=stage===6?-1:1;
        f=Jn(f+fwd*dt*2.4/width,stage===3?.622:0,stage===6?.94:bound);
        if(stage===6&&fwd<0&&f<=.623&&previous>.623&&useJump){
          f=.397;
          leap(pet,atStep(f),.45,.61);return;
        }
        p.copy(atStep(f));
        speed=abs(previous-f)*width/dt;
        pet.root.rotation.y=angle+(dir<0?Math.PI:0)+atan2(turn*Math.PI*cos(f*Math.PI),width);
        if((dir>0&&f>=bound)||(dir<0&&f<=bound)){
          stage++;waiting=0;
          if(stage===7)leap(pet,start,.63,.28);
        }
      }else if(stage===2||stage===4){
        waiting+=dt;
        if(tap||(P.assist&&waiting>4.5)){
          if(stage===2){
            if(useJump){leap(pet,atStep(.623),.48,.61);he.swing()}
            else {leap(pet,atStep(.623),.38,.085);he.bell()}
            f=.623;stage=3;
          }else {stage=5;timer=0;he.pickup()}
        }
      }else if(stage===5){
        timer+=dt;pose.grab=sin(Jn(timer/.68,0,1)*Math.PI);
        lock.position.y=height+.28-.147*pose.grab;
        rope.position.copy(lock.position);
        if(timer>.36)taskItem.visible=false;
        if(timer>.68){stage=6;timer=0}
      }else if(stage===7){
        const destination=footPoint(.62,.46);destination.y=Be(destination.x,destination.z);
        speed=steer(pet,destination,dt,5.65);floor(pet,dt);timer+=dt;
        if(dist(p,destination)<.31){stage=8;timer=0}
        else if(timer>.78&&speed<.17){
          const distance=dist(p,destination);
          leap(pet,destination,min(1.5,.38+.08*distance),.67+distance*.14);timer=0;
        }
      }else{
        pet.root.rotation.y=atan2($.pos.x-p.x,$.pos.z-p.z);
        timer+=dt;pose.grab=sin(min(1,timer/.64)*Math.PI);
        if(timer>.65)answer=true;
      }
    }
    return {group,angle,start,tick,get answer(){return answer},get pose(){return pose},get speed(){return speed}};
  }

  P.scout=async(id,x,z,goal)=>{
    if(Oe.mount)Oe.dismount();
    P.save.chiku=true;
    const pet=P.pet||P.companion($.pos.x-.79,$.pos.z+.55);
    pet.root.visible=true;pet.mode='follow';
    if(control)release();
    const generation=P.gen;
    P.goal(goal);
    if(!okToSwitch())P.hint(St('सुरक्षित जमिनीवर उभे राहा','Stand on safe ground'),3);
    await P.until(okToSwitch);
    if(P.gen!==generation)return;
    take(false);
    const active=route=routeFor(id,x,z);
    pet.perched=false;vY=0;
    zt=active.angle+Math.PI+.54;Jo=.26;
    const d=dist(pet.root.position,route.start);
    leap(pet,route.start,.31+.065*d,.4+min(.62,.12*d));
    await P.until(()=>active.answer);
    if(P.gen!==generation)return;
    $.reach=.45;pet.mode='follow';pet.perched=false;P.save.scouted=true;
    release();P.goal('');trail=[];he.pickup();
  };
  Dm=dt=>{
    if(!control||!P.pet)return oldCam(dt);
    $.root.visible=true;
    const p=P.pet.root.position, aim=p.clone().addScaledVector(up,.415);
    const offset=forward(zt).multiplyScalar(cos(Jo));offset.y=sin(Jo);
    const zoom=route?3.8:3.28;
    const range=Bx(aim.x,aim.y,aim.z,offset,zoom);
    Qe.position.lerp(aim.clone().addScaledVector(offset,range),min(1,dt*11));
    Qe.lookAt(aim);
  };

  Ex=dt=>{
    const pet=P.pet;
    if(!pet||!pet.root.visible||!dt)return;
    pet.t+=dt;prompt='';
    if(control?.free&&yn.alive().length)release();
    let speed=0,pose={};
    if(route){
      route.tick(pet,dt);pose=route.pose;speed=route.speed;
    }else{
      if(flight)advance(pet,dt);
      else speed=follow(pet,dt);
      if(!pet.perched&&!flight)floor(pet,dt);
      if(control?.free){
        pose.crouch=oldInput().crouch;
        if(action){pet.wave=.6;action=false}
      }
      if(pet.wave>0){
        pet.wave=max(0,pet.wave-dt);
        pose.grab=sin(pet.wave/.6*Math.PI);
      }
      pose.flying=!!flight||!!vY;pose.perched=pet.perched;
    }
    pet.root.userData.pose(dt,pet.t,speed,pose);
  };
})();
