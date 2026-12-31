// Use the same rig, hit events and stamina pool for all weapons.
const arsenal=(()=>{
  const M=kn(), gold=Gc('#ffc764',{metalness:.68,roughness:.25,emissive:'#673c09'});
  const bow=new vA(),shape=[[-.88,.04],[-.74,.13],[-.6,.07],[-.28,-.13],[0,-.12],[.28,-.13],[.6,.07],[.74,.13],[.88,.04]];
  const limbs=shape.map(([y,z])=>qt(0,y,z));
  pe(new Et(new Re(limbs),48,.027,9),M.wood,0,0,0,bow);
  for(const a of [-1,1]){
    pe(Mt(.036,.039,.094),gold,0,a*.19,-.125,bow);
    pe(new zA(.038,12,8),gold,0,a*.87,.04,bow);
  }
  const cord=pe(Mt(.004,.004,1.74,6),M.white,0,0,.04,bow);
  $.h.attach('hand_L',bow,$.h.rest.hand_L.toArray());
  const ward=pe(new zA(1.26,28,16),new Ie({color:'#4bd7ff',transparent:true,opacity:.1,depthWrite:false,side:Ae}),0,0,0,at);
  ward.castShadow=false;
  let ready=0,wind=0,cd=0,pulse=0,target=null,flying=[],held=false;
  function available(){return ur()&&!P.isChiku?.()&&!templeQuiet()&&!P.calm&&!$.busy&&!$.swimming&&!Oe.mount}
  function equip(id){
    if(!available()||$.attack>0||!P.save.bow)return;
    if(id==='spear'&&!P.save.spear || id==='sword'&&!P.save.ward)return;
    $.arm(id); he.swing();P.toast(name(),1.5)
  }
  function name(){return ({gada:St('कामोदांश','Kamodansh'),spear:St('भाला','Spear'),sword:St('तलवार','Blade')})[$.weapon]||''}
  function cycle(){
    let pool=['gada'];if(P.save.ward)pool.push('sword');if(P.save.spear)pool.push('spear');
    equip(pool[(pool.indexOf($.weapon)+1)%pool.length])
  }
  function clear(from,to){
    const dx=to.x-from.x,dz=to.z-from.z;
    return !Rt.some(c=>{
      if(c.y2<Math.min(from.y,to.y)+.7||c.y1>Math.max(from.y,to.y)+1.4)return false;
      const a=(c.x1-from.x)/(dx||1e-7),b=(c.x2-from.x)/(dx||1e-7),d=(c.z1-from.z)/(dz||1e-7),e=(c.z2-from.z)/(dz||1e-7);
      return Math.max(.03,Math.min(a,b),Math.min(d,e))<Math.min(.97,Math.max(a,b),Math.max(d,e))
    })
  }
  function charge(){
    if(!available()||!P.save.bow||wind||cd>0||$.attack>0)return;
    held=true;wind=.01
  }
  function fire(){
    held=false;
    if(!wind||!available()){wind=0;return}
    const from=$.pos.clone().add(qt(0,1.46,0)),dir=Qe.getWorldDirection(qt());
    const rank=p=>dir.dot(p.clone().sub(from).normalize());
    const enemy=yn.alive().filter(e=>e.pos.distanceTo(from)<32&&clear($.pos,e.pos)).sort((a,b)=>rank(b.pos)-rank(a.pos))[0];
    let dest=enemy?.pos.clone().add(qt(0,1.24,0)),mark;
    if(target&&from.distanceTo(target.end)<32&&rank(target.end)>(P.assist?-.5:.52)){mark=target;dest=target.end.clone()}
    else if(!dest||rank(dest)<.69)dest=from.clone().addScaledVector(dir,32);
    const arrow=new vA();at.add(arrow);
    arrow.position.copy(from);arrow.lookAt(dest);
    pe(Mt(.018,.016,.8,8),M.wood,0,0,0,arrow).rotation.x=Math.PI/2;
    pe(new ge(.055,.17,6),M.flame,0,0,.46,arrow).rotation.x=Math.PI/2;
    $.face=Math.atan2(dest.x-from.x,dest.z-from.z);
    flying.push({from,dest,arrow,enemy,mark,charge:Math.min(wind,1),t:0});wind=0;cd=.76;he.shoot()
  }
  function protect(){
    if(P.save.ward&&available()&&ready<=0){$.ward=3.4;ready=13;he.bell();P.impact($.pos,'#fbebca',28)}
  }
  addEventListener('keydown',e=>{
    if(e.repeat||!ur())return;
    if(e.code==='KeyX')charge();
    if(e.code==='KeyT')protect();
    if(e.code==='KeyZ')cycle();
    if(/^Digit[123]$/.test(e.code))equip(['gada','sword','spear'][Number(e.key)-1])
  });
  addEventListener('keyup',e=>{if(e.code==='KeyX')fire()});
  DA('bow').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);charge()};
  DA('bow').onpointercancel=()=>{wind=0;held=false};DA('bow').onpointerup=fire;DA('ward').onclick=protect;DA('blade').onclick=cycle;
  addEventListener('blur',()=>{wind=0;held=false});
  function tick(dt){
    $.ward=Math.max(0,($.ward||0)-dt);ready-=dt;cd-=dt;
    ward.visible=$.ward>0;ward.position.copy($.pos);ward.position.y+=1.04;
    bow.visible=wind>0||cd>.43;
    if(bow.visible){
      if(held)wind+=dt;if(wind>1.45)fire();
      const k=Math.min(1,wind);
      $.h.weaponHolder.visible=false;$.face=zt+Math.PI;
      $.h.rigger.arm('L',li(.12,.02,1),li(-.17,.06,1),null,1);
      $.h.rigger.arm('R',li(-.89,.18,.5-k),li(.75,.15,.63-k*.28),null,1);
      bow.quaternion.copy($.h.bones.hand_L.getWorldQuaternion(bow.quaternion)).invert().multiply($.root.quaternion);
      cord.scale.x=1+k;
    }
    for(const shot of flying){
      const {from,dest,arrow,enemy,mark,charge}=shot;
      shot.t+=dt*36/Math.max(1,from.distanceTo(dest));
      arrow.position.lerpVectors(from,dest,Math.min(1,shot.t));arrow.position.y+=Math.sin(Math.PI*shot.t)*.22;
      if(shot.t>=1){
        if(mark&&target===mark){target.hit=true;he.bell();P.impact(dest,'#ffd668',16,0)}
        else if(enemy&&enemy.pos.distanceTo(dest)<2.7)enemy.damage(13+charge*23,22,$.face,false);
        arrow.removeFromParent()
      }
    }
    flying=flying.filter(s=>s.t<1);
    if(P.bossFoe?.lord&&P.bossFoe.phase===2&&ur()){
      if((pulse-=dt)<=0){pulse=8;P.quake(40,passageWorld.base,-310);$.receive(10,qt(40,passageWorld.base,-310),{unblockable:true})}
      if(pulse<2)P.hint(St('T · कवच वापरा','T · Raise your ward'),.45)
    }
  }
  async function aim(x,y,z,label){
    const obj=P.temp(at);obj.position.set(x,y,z);obj.lookAt($.pos.x,y,$.pos.z);
    for(let i=0;i<3;i++)pe(new ae(.27+i*.17,.046,8,48),i===1?M.brass:M.flame,0,0,0,obj);
    tm(obj,'#ff8c42',.13);
    const mark=target={end:obj.position.clone(),hit:false};
    an.visible=true;an.position.set(x,y+10,z);
    P.goal(label);P.view(Math.atan2($.pos.x-x,$.pos.z-z),.025);
    P.hint(St('लक्ष्याकडे पाहा · X धरून सोडा','Face the rings · Hold and release X'),9);
    await P.until(()=>mark.hit);target=null;an.visible=false;obj.visible=false
  }
  function reset(){
    held=false;wind=cd=ready=$.ward=0;target=null;pulse=8;ward.visible=bow.visible=false;
    for(const {arrow} of flying)arrow.removeFromParent();flying=[]
  }
  return {cancelCharge(){held=false;wind=0},tick,aim,reset,clear,name,get charging(){return wind},get cooldown(){return ready},get target(){return target}}
})();
