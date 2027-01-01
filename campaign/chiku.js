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
    if(route){route.group.removeFromParent();flight=null;vY=0}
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
    const icon=control?.free?'↩':'V';if(toggle.textContent!==icon)toggle.textContent=icon;
    const title=St('चिकूला चालवा','Control Chiku');if(toggle.title!==title)toggle.title=title;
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

  // Positions are world-space contact points, laid directly on the market
  // awnings, balconies, roof planes, sluice rim and underground mechanisms.
  const marker=new Ie({color:'#ffcf64'});
  function routeFor(id,x,z){
    const group=P.temp(at), fixtures=P.temp(at), M=kn();
    const base=passageWorld.base, nodes=[];
    const point=(x,y,z)=>V(x,y,z);
    const go=(p,mode='walk',cue=null)=>nodes.push({p,mode,cue});
    const task=(cue,fn,window=null)=>nodes.push({mode:'task',cue,fn,window,p:nodes.at(-1).p});
    const aim=(from,to)=>atan2(to.x-from.x,to.z-from.z);
    const draw=(from,to,r,mat=M.wood,round=true)=>{
      const piece=pe(round?tube:box,mat,0,0,0,fixtures),d=to.clone().sub(from);
      piece.position.lerpVectors(from,to,.5);piece.scale.set(r,d.length()+.022,r);
      piece.quaternion.setFromUnitVectors(up,d.normalize());return piece;
    };
    const shelf=(p,w,d,m=M.wood)=>pe($A(w,.17,d),m,p.x,p.y-.085,p.z,fixtures);
    const latch=(p,mat=M.brass)=>pe(new ae(.115,.024,8,24),mat,p.x,p.y+.31,p.z-.25,fixtures);
    const leapCue=St('E · उडी मारा','E · Leap the gap');
    const upCue=St('W / ↑ · वर चढा','W / ↑ · Climb up');
    const walkCue=St('W / ↑ · पुढे चला','W / ↑ · Move ahead');
    const returnCue=St('S / ↓ · आदर्शकडे परत जा','S / ↓ · Return to Adarsh');
    let update=()=>{},finish=()=>{},cargo=false;
    function ledger(p){
      const book=new vA();fixtures.add(book);book.position.copy(p);book.position.y+=.068;
      for(let i=-1;i<=1;i++)pe(box,i===0?cream:scarf,0,.047*i,0,book).scale.set(.28,.044,.2);
      pe(box,brass,0,.071,0,book).scale.set(.057,.01,.2);
      task(St("E · नोंद घ्या","E · Take the record"),()=>{book.visible=false;cargo=true})
    }
    if(id==='M05'){
      // East fruit stall, pitched canvas then an open balcony through the rail.
      go(ground(6.22,49.58));
      go(point(6.22,1.37,48.72),'jump',St('E · फळांच्या टोपलीवर उडी मारा','E · Jump onto the fruit basket'));
      go(point(6.56,2.57,48.68),'jump',St('E · छपरावर जा','E · Spring onto the awning'));
      go(point(7.34,2.66,46.19));
      go(point(8.39,3.08,45.73),'jump',St('E · गच्चीत उडी मारा','E · Leap onto the balcony'));
      go(point(8.68,3.08,45.16));ledger(point(8.96,3.08,44.99));
    }else if(id==='M09'||id==='M10'){
      const lost=id==='M09',h=Be(x,z),sign=lost?-1:1;
      const trunk=point(x,h+2.58,z+.12),branch=point(x+sign*2.52,h+3.01,z+1.54);
      const fork=point(x+sign*1.33,h+2.66,z+.9);
      draw(trunk,fork,.22,M.bark);draw(fork,branch,.134,M.bark);
      for(const k of [-1,1]){
        const twig=branch.clone().add(V(k*.44,.63,k*.68));
        draw(branch,twig,.065,M.bark);
        for(let i=0;i<5;i++)oval(fixtures,M.leaf,twig.x+.24*sin(i*3),twig.y+.07*cos(i),twig.z+.3*cos(i*3),.32,.08,.22)
      }
      go(ground(x,z+.57));go(point(x,h+2.69,z+.57),'climb');
      go(fork.clone().addScaledVector(up,.17));
      go(branch.clone().addScaledVector(up,.12));
      if(lost){
        // The tree provides a real sightline to the child's trail. The marks
        // remain on the forest floor as Adarsh walks to the child.
        const tracks=new vA();fixtures.add(tracks);
        for(let i=0;i<16;i++){
          const tx=-190-i*.69,tz=48+i*.31+.18*(i%2);
          const foot=oval(tracks,marker,tx,Be(tx,tz)+.035,tz,.16,.017,.082);
          foot.rotation.y=.42
        }
        tracks.visible=false;
        task(St('E · पावलांचा माग दाखवा','E · Reveal the footprints'),()=>{
          tracks.visible=true;he.bell();
          P.hint(St('सोनेरी पावलांमागे जा','Follow the golden footprints'),7);
        });
        // Pan along the same line of footprints from the high branch.
        finish=()=>{zt=aim(branch,ground(-201,53))+Math.PI;Jo=.38}
      }else{
        const bell=new vA();fixtures.add(bell);bell.position.copy(branch);bell.position.z+=.35;
        pe(Mt(.115,.32,.48),M.brass,0,-1.46,0,bell);
        pe(new ae(.309,.027,7,18),M.brass,0,-1.69,0,bell).rotation.x=1.57;
        pe(tube,M.thatch,0,-.45,0,bell).scale.set(.033,1.67,.033);
        const pull=latch(nodes.at(-1).p);pull.position.z=bell.position.z;
        let rang=false;
        update=dt=>{
          bell.rotation.x=(rang?.71:.25)*sin(Kt*3.2);
          pull.position.y=h+3.36+bell.rotation.x;
        };
        task(St('E · कडी खाली आल्यावर घंटा वाजवा','E · Ring when the loop dips'),
          ()=>{rang=true;he.bell()},()=>bell.rotation.x<-.04);
      }
    }else if(id==='M11'){
      const y=Be(199,43), rim=point(199,y+1.8,46.55);
      go(ground(196.5,47.56));go(point(196.5,y+1.8,46.57),'jump',St('E · बांधावर उडी मारा','E · Leap onto the sluice wall'));
      go(point(198.62,y+1.8,46.56));
      const pin=pe($A(.15,.49,.18),M.iron,199,y+1.79,46.9,fixtures);
      const ring=latch(rim);ring.position.z=46.92;
      for(let n=1;n<=2;n++)task(n===1?St('E · अडकलेली कडी सैल करा','E · Loosen the jammed pin'):St('E · खिळा बाहेर काढा','E · Pull the pin clear'),()=>{
        ring.position.y+=.22;pin.position.y+=.22;
        if(n===2){pin.rotation.z=1.1;ring.visible=pin.visible=false;he.water('enter')}
      })
    }else if(id==='M15B'){
      // The winch axle terminates high on a supporting pier.
      const stop=point(42.31,base+2.23,-97.3);
      pe($A(.97,5.6,1.1),M.lime,42.42,base+2.8,-98,fixtures);
      shelf(stop,1.6,.91);
      draw(point(41.15,base+1.1,-95),point(42.65,base+3.25,-97.51),.045,M.thatch);
      draw(point(42.65,base+3.25,-97.51),point(42.65,base+3.91,-102),.045,M.thatch);
      go(ground(42.32,-96.72));go(point(42.31,stop.y,-96.72),'climb');go(stop);
      const pin=latch(stop);
      task(St('E · कडी दोरात अडकवा','E · Hook the latch onto the rope'),()=>{
        pin.rotation.z=1.56;pin.position.x+=.29;he.bell()
      })
    }else if(id==='M15C'){
      go(ground(41.86,-134.8));
      for(let i=0;i<3;i++){
        const p=point(42.44+sin(i*2),base+.45+.4*i,-136-i*1.83);
        const h=p.y-Be(p.x,p.z)+.1;
        pe(Mt(.52,.88,h,7),M.lime,p.x,p.y-h*.5,p.z,fixtures);
        go(p,'jump',St('E · नदीतल्या खडकावर उडी मारा','E · Leap to the next river rock'))
      }
      const key=latch(nodes.at(-1).p);
      pe(box,M.brass,0,-.19,0,key).scale.set(.049,.26,.049);
      pe(box,M.brass,.05,-.29,0,key).scale.set(.1,.065,.049);
      task(St('E · नदीची किल्ली घ्या','E · Take the flood key'),()=>{key.visible=false;cargo=true})
    }else if(id==='M15E'){
      // Counterweighted shutters uncover the target used by the subsequent shot.
      const doors=[-1,1].map(k=>pe($A(5.7,5,.35),M.wood,40+2.85*k,base+2.5,-221,fixtures));
      go(ground(38,-212.6));
      for(const k of [-1,1]){
        const p=point(40+k*2.23,base+.54,-214);
        shelf(p,1.05,.99,M.iron);
        pe(Mt(.44,.6,.46,9),M.lime,p.x,base+.22,p.z,fixtures);
        go(p,'jump',k===-1?St('E · डावी कळ दाबा','E · Land on the left switch'):St('E · उजवी कळ दाबा','E · Land on the right switch'));
        const ring=pe(new ae(.39,.031,6,24),M.brass,p.x,p.y+.031,p.z,fixtures);
        ring.rotation.x=1.57;
        task(St('E · दाराची कडी सोडा','E · Release the door bolt'),()=>{
          ring.material=M.flame;doors[k===-1?0:1].userData.open=true;he.bell()
        });
        if(k===-1)go(ground(40,-214),'jump',leapCue)
      }
      update=dt=>doors.forEach(d=>{if(d.userData.open)d.position.y=min(base+5.86,d.position.y+dt*2.7)})
    }else if(id==='M16'){
      const h=base+3.2;
      // Stacked chests step up to the archive on the west gallery.
      go(ground(34,-243.5));
      for(let i=0;i<3;i++){
        const x=33-i*1.2,y=.81*(i+1);
        pe($A(1.16,y,1.27),M.wood,x,base+y/2,-244,fixtures);
        for(const k of [-1,1])pe($A(.12,.045,1.29),M.brass,x+.37*k,base+y,-244,fixtures);
        go(point(x,base+y,-244),'jump',St('E · पेटीवर उडी मारा','E · Climb the chests'))
      }
      const balcony=point(29.3,h,-247);shelf(balcony,2.92,7);
      for(const z of [-244,-247,-250])pe($A(.21,3.2,.23),M.wood,30.5,base+1.6,z,fixtures);
      go(point(29.5,h,-244),'jump',leapCue);go(point(29.5,h,-249.15));
      ledger(point(29.5,h,-249.44));
    }else if(id==='S01'){
      go(ground(-10,36.8));
      go(point(-10,3.45,37.25),'climb');go(point(-10,4.38,40.63));
      const kite=pe($A(.54,.54,.035),M.saffron,-10,4.66,40.96,fixtures);
      kite.rotation.z=.79;
      task(St('E · पतंग सोडवा','E · Untangle the kite'),()=>{kite.visible=false;cargo=true});
    }else{
      const y=Be(-68,76);
      go(ground(-62.81,72.64));go(point(-62.81,y+3.61,72.64),'climb');
      go(point(-65.4,y+3.47,73.89));ledger(point(-65.61,y+3.47,74.04))
    }
    const halo=pe(new ae(.176,.014,6,24),marker,0,0,0,group);halo.rotation.x=1.57;
    const start=nodes[0].p;
    const angle=dist(start,nodes[1].p)<.05?Math.PI:aim(start,nodes[1].p);
    let approaching=true,detour=0;
    let index=1,waiting=0,grab=0,back=false,done=false,handOff=0,pose={},speed=0;
    function next(){
      index++;
      if(!back&&index===nodes.length){
        finish();back=true;
        // Reverse the actual path rather than jumping from a high perch.
        for(let i=index-1;i>0;i--){
          const current=nodes[i];
          if(current.mode!=='task')nodes.push({p:nodes[i-1].p,mode:current.mode})
        }
      }
      waiting=0;
    }
    function tick(pet,dt){
      const p=pet.root.position,cmd=oldInput(),tap=action;
      action=false;speed=0;pose={item:cargo};
      const node=nodes[index];
      update(dt);
      if(flight){advance(pet,dt);pose.flying=true;return}
      if(approaching){
        // Start at Chiku's current feet and run in, including when he was on
        // Adarsh's shoulder. A short hop can clear a sack or low obstruction.
        halo.position.copy(start);prompt='';
        const gap=dist(p,start);
        if(gap>.19){
          const before=gap;
          speed=steer(pet,start,dt,min(14,4.55+.65*gap));
          floor(pet,dt);
          detour=before-dist(p,start)<.017?detour+dt:0;
          if(detour>.53){
            const toward=p.clone().lerp(start,min(1,2.65/gap));
            toward.y=Be(toward.x,toward.z);
            leap(pet,toward,.43,.86);detour=0;
          }
          return;
        }
        p.copy(start);approaching=false;
      }
      if(!node){
        prompt='';halo.visible=false;
        const dest=footPoint(.64,.36);dest.y=Be(dest.x,dest.z);
        if(dist(p,dest)>.35&&!handOff){
          speed=steer(pet,dest,dt,5.85);floor(pet,dt);waiting+=dt;
          if(waiting>1.2&&speed<.27){
            leap(pet,dest,.36+dist(p,dest)*.1,.75);waiting=0
          }
        }else{
          pet.root.rotation.y=aim(p,$.pos);
          handOff+=dt;pose.grab=sin(min(1,handOff/.61)*Math.PI);done=handOff>.61
        }
        return;
      }
      const target=node.p,mode=node.mode;
      halo.position.copy(target);halo.position.y+=.066+.04*sin(Kt*4);
      const ready=!node.window||node.window()||P.assist;
      halo.material=ready?marker:M.cloth;
      prompt=back?returnCue:node.cue||(mode==='climb'?upCue:walkCue);
      if(mode==='task'){
        waiting+=dt;
        if(!grab&&((tap&&ready)||(P.assist&&waiting>3.8)))grab=.001;
        if(grab){
          grab+=dt;pose.grab=sin(min(1,grab/.52)*Math.PI);
          if(grab>=.52){node.fn();he.pickup();grab=0;next()}
        }
        return
      }
      if(dist(p,target)>.02)pet.root.rotation.y=aim(p,target);
      if(mode==='jump'){
        waiting+=dt;
        if((back?cmd.forward<-.1:tap)||(P.assist&&waiting>3.8)){
          const d=p.distanceTo(target);
          leap(pet,target,.28+d*.115,.46+d*.11);he.swing();next()
        }
        return
      }
      const climb=mode==='climb';
      pose.climb=climb;
      if(climb)pet.root.rotation.y=id==='S01'||id==='S02'?0:Math.PI;
      speed=max(0,back?-cmd.forward:cmd.forward)*(climb?1.76:2.69);
      const distance=p.distanceTo(target);
      p.lerp(target,min(1,speed*dt/max(.0001,distance)));
      if(distance<=speed*dt+.001){p.copy(target);next()}
    }
    return {group,angle,start,tick,get answer(){return done},get pose(){return pose},get speed(){return speed}};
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
    flight=null;vY=0;
    if(pet.perched)leap(pet,ground($.pos.x+.68,$.pos.z+.42),.46,.24);
    pet.perched=false;
    zt=active.angle+Math.PI+.54;Jo=.26;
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
