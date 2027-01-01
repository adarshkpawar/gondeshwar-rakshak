// Distances are in metres. The pelvis follows the saddle while knee poles
// point away from the horse's barrel and the ankle IK follows the irons.
const saddle=(()=>{
  let move=null;
  const mix=ZA.lerp,up=qt(0,1,0),tau=2*Math.PI,signs=[-1,1];
  function fit(horse,body,neck,tail,legs){
    const leather=ms('#351912',.66), gold=kn().brass, red=ms('#87211b',.93), ochre=ms('#e29a3b',.74);
    const reins=[];
    const tube=(parent,mat,r,...p)=>EA(new Et(new Re(p.map(a=>qt(...a))),p.length*4,r,7),mat,0,0,0,parent);
    const strap=(parent,mat,w,h,d,x,y,z)=>EA($A(w,h,d),mat,x,y,z,parent);
    // Crimson blanket with woven trim, studded breastplate, buckled
    // bridle and metal irons. Batch each material on the same moving part.
    const pad=new vA(),bit=new vA();
    body.add(pad);neck.add(bit);
    for(const k of signs){
      strap(pad,red,.025,.36,.74,k*.292,1.29,-.055);
      for(const y of [1.133,1.185])strap(pad,ochre,.032,.013,.74,k*.292,y,-.055);
      for(let j=0;j<7;j++){
        const z=-.37+j*.105;
        strap(pad,gold,.034,.034,.034,k*.292,1.157,z).rotation.x=Math.PI/4;
        EA(new ge(.016,.068,7),ochre,k*.292,1.084,z,pad).rotation.x=Math.PI;
      }
      for(const offset of [-.05,.05]){
        tube(pad,leather,.018,[k*.15,1.566,.034],[k*.321,1.38,.076+offset],
          [k*.383,1.26,.107+offset],[k*.414,1.145,.09+offset*.9]);
      }
      const iron=EA(new ae(.086,.012,8,26),gold,k*.414,1.067,.104,pad);
      iron.scale.y=1.17;
      strap(pad,leather,.144,.021,.075,k*.414,.972,.104);
      tube(pad,leather,.031,[k*.26,1.465,.197],[k*.302,1.32,.43],[k*.237,1.217,.568],[0,1.14,.695]);
      for(let j=0;j<4;j++)
        EA(new zA(.021,9,7),gold,k*(.057+j*.051),1.142+j*.02,.706-.028*j,pad);
      tube(bit,leather,.016,[k*.06,.385,.622],[k*.086,.51,.536],[k*.125,.64,.39],[k*.079,.8,.283],[0,.821,.259]);
      tube(bit,leather,.017,[k*.084,.495,.55],[k*.065,.528,.584],[0,.535,.617]);
      tube(bit,ochre,.012,[k*.108,.685,.409],[k*.067,.713,.453],[0,.717,.457]);
      EA(new ae(.036,.009,7,18),gold,k*.073,.395,.61,bit).rotation.y=Math.PI/2;
      const pieces=[];
      for(let j=0;j<5;j++)pieces.push(EA(Mt(.008,.009,1,6),leather,0,0,0,horse));
      reins.push({k,pieces});
    }
    EA(new zA(.055,14,10),gold,0,1.13,.714,pad).scale.z=.44;
    for(const group of [pad,bit]){
      const byMat=new Map();
      for(const p of group.children){
        p.updateMatrix();
        if(!byMat.has(p.material))byMat.set(p.material,[]);
        byMat.get(p.material).push(p.geometry.applyMatrix4(p.matrix));
      }
      group.clear();
      for(const [m,set] of byMat)EA(ce(set),m,0,0,0,group);
    }
    const state=horse.userData;
    state.rein=(weight=0)=>{
      body.updateMatrix();neck.updateMatrix();
      for(const {k,pieces} of reins){
        const a=qt(k*.077,.39,.61).applyMatrix4(neck.matrix).applyMatrix4(body.matrix);
        const b=qt(k*.145,1.622,.235).applyMatrix4(body.matrix);
        if(weight>0){
          const hand=$.h.bones['fing_'+(k===1?'L':'R')];
          b.lerp(horse.worldToLocal(hand.getWorldPosition(qt())),weight);
        }
        let prev=a;
        for(let i=0;i<pieces.length;i++){
          const t=(i+1)/pieces.length, next=a.clone().lerp(b,t);
          next.y-=Math.sin(t*Math.PI)*(.115-.069*weight);
          next.x+=k*.053*Math.sin(t*Math.PI);
          const seg=pieces[i];
          seg.position.lerpVectors(prev,next,.5);
          seg.scale.y=next.distanceTo(prev)+.003;
          seg.quaternion.setFromUnitVectors(up,next.clone().sub(prev).normalize());
          prev=next;
        }
      }
    };
    let last,cycles=0,yaw=horse.rotation.y;
    state.seat=qt();state.bank=state.run=state.wave=0;
    // Integrate stride distance. Stance travels backward at ground speed,
    // followed by a shorter lifted recovery and a diagonal pair of beats.
    state.gait=(time,speed)=>{
      const dt=Jn(time-(last??time),0,.095);last=time;
      const drive=Math.min(1,speed/3), gallop=ZA.smoothstep(speed,5,13);
      const length=1.8+speed*.32;
      cycles+=speed*dt/length;
      const phase=cycles*tau;
      state.run=drive*(.55+.45*gallop);
      state.wave=mix(Math.sin(phase*2),Math.sin(phase),gallop)*drive;
      state.bank=mix(state.bank,Jn(en(horse.rotation.y-yaw)*7,-.12,.12)*drive,Math.min(1,dt*7));
      yaw=horse.rotation.y;
      body.position.y=.007*Math.sin(time*1.72)+state.wave*(.036+.024*gallop);
      neck.rotation.x=-.023+Math.sin(time*.91)*.047+state.wave*.1;
      neck.rotation.y=Math.sin(time*.62)*.06*(1-drive)-state.bank*.68;
      tail.rotation.x=Math.sin(time*2.1)*.1+drive*.35;
      tail.rotation.z=.18*Math.sin(time*3.5)+.09*state.wave;
      state.seat.set(.008*Math.sin(phase)*drive,1.704+body.position.y,-.048+.016*state.wave);
      for(const leg of legs){
        const front=leg.front,left=leg.hip.position.x>0;
        const offset=(front?left?0:.5:left?.5:0)+gallop*(front?left?0:-.36:left?.07:.42);
        const f=(cycles+offset)%1,stance=Math.min(.57,1.06/length);
        const contact=f<stance;
        const t=contact?f/stance:(f-stance)/(1-stance);
        const z=(contact?.5-t:pa(t)-.5)*stance*length*drive;
        const y=contact?0:Math.sin(Math.PI*t)*(.18+.11*gallop)*drive;
        const hip=leg.hip,knee=leg.knee;
        const reach=1.116+body.position.y-y;
        const a=.52,b=.6;
        const d=Math.min(a+b-.001,Math.hypot(reach,z));
        const swing=Math.atan2(z,reach);
        const bend=(front?1:-1)*Math.acos(Jn((a*a+d*d-b*b)/(2*a*d),-1,1));
        hip.position.y=1.119+body.position.y;
        hip.rotation.x=-swing-bend;
        knee.rotation.x=(front?1:-1)*Math.acos(Jn((d*d-a*a-b*b)/(2*a*b),-1,1));
        hip.scale.y=Jn(Math.hypot(reach,z)/d,1,1.105);
        if(contact&&!leg.planted&&speed>1.4&&horse.visible&&horse.position.distanceToSquared($.pos)<180)
          Fc(front?'stone':'grass',.27+.44*state.run);
        leg.planted=contact;
      }
      if(!(Oe?.mount&&horse===Oe.horse)&&horse!==Vi?.vehicle)state.rein();
    };
    state.gait(Kt,0);
    return horse;
  }
  function sit(horse,t=1,side=1){
    const {h,root}= $, r=h.rigger,k=horse.userData;
    const scale=root.scale.y, rest=h.rest.hips.y;
    const lift=pa((t-.15)/.64),over=pa((t-.46)/.51),swing=Math.sin(Math.PI*over);
    const high=.174*swing;
    const hipY=mix($.pos.y+rest*scale,horse.position.y+k.seat.y,lift)+high;
    const x=k.seat.x*lift,z=k.seat.z*lift;
    root.position.copy($.pos);
    root.position.x+=x*Math.cos($.face)+z*Math.sin($.face);
    root.position.z+=-x*Math.sin($.face)+z*Math.cos($.face);
    root.position.y=hipY-rest*scale;
    root.rotation.set(0,$.face,0);
    h.rig.rotation.set(0,0,0);h.rig.position.set(0,0,0);
    h.weaponHolder.visible=false;
    const lean=.054+.15*k.run+.047*k.wave;
    const pull=pa(t/.37),sway=Math.sin(t*Math.PI);
    r.hips(qt(0,rest,0),.015*lift,-side*sway*.22,0);
    r.turn('spine',lean*lift+.31*sway,0,-k.bank+.24*sway*side);
    r.turn('chest',.044*lift,-side*.18*sway,0);
    r.turn('neck',-.5*lean,0,0);r.turn('head',-.4*lean,.07*Math.sin(Kt*.9),0);
    for(const s of signs){
      const key=s===1?'L':'R',stirrup=s===side;
      const foot=qt(s*.136,h.rest.foot_L.y,0);
      const landing=qt(s*.414,1.052+k.seat.y-1.704,.039).applyQuaternion(horse.quaternion).add(horse.position);
      const step=root.worldToLocal(landing);
      const reach=stirrup?pa(t/.34):over;
      if(!stirrup){
        foot.z-=swing*.7;foot.y+=swing*.68;
        step.z-=swing*.58;step.y+=swing*.72;
      }
      const target=foot.lerp(step,reach);
      // Solve with an outward knee pole to leave room for the rib cage.
      const name='thigh_'+key, shin='shin_'+key;
      const axis=target.clone().sub(r.at(name,r.hipsPos));
      const a=r.len[name], b=r.len[shin],d=Jn(axis.length(),.105,(a+b)*.999);
      axis.normalize();
      const pole=qt(s*1.4*reach,0,1);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      const m=(d*d+a*a-b*b)/(2*d);
      const upper=axis.clone().multiplyScalar(m).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-m*m)));
      r.aim(name,upper);r.aim(shin,axis.multiplyScalar(d).sub(upper));
      r.set('foot_'+key,new we().setFromAxisAngle(up,s*.16*reach));
      const hand=qt(s*.145-side*.29*sway,rest+.138+.023*k.wave,.42+.05*k.run);
      Lf(r,key,hand,qt(s*-.01,.04,1),.8,pull,{u:li(s*.14,-1,0),f:li(0,-1,.17)});
    }
    k.rein(pull);
  }
  function landing(horse,side){
    const p=qt(side*.84,0,-.06).applyQuaternion(horse.quaternion).add(horse.position);
    p.y=la(p.x,p.z,p.y);
    return p;
  }
  async function shift(horse,side,uphill){
    const foot=landing(horse,side);
    let u=0;
    move={horse,side,t:uphill?0:1};
    $.script({type:'walk'});$.speed=0;$.face=horse.rotation.y;
    await P.until(dt=>{
      u=Math.min(1,u+dt/(uphill?1.33:1.04));
      const t=move.t=uphill?u:1-u;
      $.pos.lerpVectors(foot,horse.position,pa((t-.07)/.87));
      return u>=1;
    });
    move=null;
    if(!uphill){$.reset();$.land=.6;he.pickup();horse.userData.rein()}
  }
  async function mount(horse){
    const side=horse.worldToLocal($.pos.clone()).x>0?1:-1;
    const p=landing(horse,side);
    await travel.face(p.x,p.z,horse.rotation.y);
    await shift(horse,side,true);
  }
  function down(horse){
    horse.userData.gait(Kt,0);
    let side=1;
    for(const s of signs){
      const pos=landing(horse,s),probe=pos.clone();
      Sf(probe,.38);
      if(pos.distanceToSquared(probe)<.01&&Math.abs(pos.y-horse.position.y)<.42){side=s;break}
    }
    return shift(horse,side,false);
  }
  async function leave(state){
    const rider=state.mount;
    if(!rider||rider.stopping||move)return;
    rider.stopping=true;
    await P.until(()=>state.mount!==rider||rider.speed<.75);
    if(state.mount!==rider)return;
    state.mount=null;
    await down(state.horse);
  }
  return {fit,sit,mount,down,leave,changing:()=>!!move,transfer:()=>sit(move.horse,move.t,move.side),cancel:()=>{move=null}};
})();

// A horse uses the active area's local collision coordinates. The temple
// boundary only applies in Sinnar, never around the origin of the akhada.
function horseGround(pos){
  return !(P.region===ft.hub && (Oe.precinct(pos)||pos.x>57&&Be(pos.x,pos.z)<-.63));
}
function horseClear(point){
  if(!horseGround(point))return false;
  const check=point.clone();
  Sf(check,.72,2.2);
  P.region.bounds?.(check);
  return check.distanceToSquared(point)<.0001;
}
// Test the approach from the stopping point outward. Prefer a visible road,
// then try other headings or a shorter approach if a wall blocks it.
function horseApproach(origin){
  const point=origin.clone();
  let best=null,length=0;
  for(const turn of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]){
    const a=P.camYaw()+Math.PI+turn*Math.PI/6;
    let y=origin.y;
    for(let step=0;step<=17;step++){
      const d=1.6+step*.4;
      point.set(origin.x+Math.sin(a)*d,y,origin.z+Math.cos(a)*d);
      point.y=Be(point.x,point.z);
      if(Math.abs(point.y-y)>.43||!horseClear(point))break;
      y=point.y;
      if(d>length){best=point.clone();length=d}
      if(d>=8)return best;
    }
  }
  return best;
}
function whistle(state,spawn){
  if(state.mount)return saddle.leave(state);
  if(P.fighting||P.spar||xt||vs||P.isChiku?.()||$.carry)
    return P.toast(St("हे काम पूर्ण झाल्यावर घोडा बोलवा","Finish this activity before calling your horse","यह काम पूरा करके घोड़ा बुलाएँ"));
  if(Vi||$.busy||saddle.changing())
    return P.toast(St("आधी सध्याची कृती पूर्ण करा","Finish your current action first","पहले यह काम पूरा करें"));
  const guide=P.spots.find(spot=>spot.tag==="storyMount");
  if(guide){
    if(xm()===guide)return km();
    const metres=Math.ceil(Math.hypot(guide.x-$.pos.x,guide.z-$.pos.z));
    return P.toast(St("खूण असलेल्या घोड्याजवळ जा","Approach the marked horse","निशान वाले घोड़े के पास जाएँ")+" · "+metres+" m");
  }
  if(!state.ridingArea()||P.under||$.inWater>.3)
    return P.toast(St("घोडा बोलवण्यासाठी मोकळ्या रस्त्यावर या","Call your horse from an open road","खुली सड़क पर आकर घोड़ा बुलाएँ"));
  if(!horseGround($.pos))
    return P.toast(St("मंदिराच्या आवाराबाहेर येऊन घोडा बोलवा","Step outside the temple grounds to call your horse","मंदिर परिसर से बाहर आकर घोड़ा बुलाएँ"));
  const pos=$.pos,horse=state.horse;
  const distance=horse?.visible?Math.hypot(horse.position.x-pos.x,horse.position.z-pos.z):Infinity;
  if(distance<2.5)return state.ride();
  if(distance>10||state.blocked){
    const start=horseApproach(pos);
    if(!start)return P.toast(St("थोडं मोकळ्या जागेत या","Move to an open stretch of road","थोड़ी खुली जगह पर आएँ"));
    spawn(start.x,start.z).rotation.y=Math.atan2(pos.x-start.x,pos.z-start.z);
  }
  state.blocked=false;state.stuckTime=0;state.coming=true;
  he.conch?.();
  P.toast(St("घोडा येतोय · E ने बसा","Horse approaching · E to mount","घोड़ा आ रहा है · E से सवार हों"));
}
function approachRider(state,horse,dt,time){
  const p=horse.position,dx=$.pos.x-p.x,dz=$.pos.z-p.z,d=Math.hypot(dx,dz);
  if(d<=1.7||d>60||P.fighting||!horseGround($.pos)){
    state.coming=false;horse.userData.gait(time,0);return;
  }
  const x=p.x,z=p.z,speed=Math.min(8,1+d),stride=Math.min(speed*dt,d-1.65);
  er(p,dx/d*stride,dz/d*stride,.7,.45,2.2);
  if(!horseGround(p)||Math.abs(Be(p.x,p.z)-Be(x,z))>.5){p.x=x;p.z=z}
  p.y=la(p.x,p.z,p.y+.3);
  horse.rotation.y=Math.atan2(dx,dz);
  const moved=Math.hypot(p.x-x,p.z-z);
  horse.userData.gait(time,dt>0?moved/dt:0);
  const progress=d-Math.hypot($.pos.x-p.x,$.pos.z-p.z);
  state.stuckTime=progress<stride*.15?state.stuckTime+dt:0;
  if(state.stuckTime>.65){
    state.coming=false;state.blocked=true;
    if(d>=2.5)P.toast(St("वाट अडली · पुन्हा घोडा बोलवा","Path blocked · Call again from clear ground","रास्ता बंद है · खुली जगह से फिर बुलाएँ"));
  }
}
