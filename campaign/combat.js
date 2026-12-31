// Use the same rig, hit events and stamina pool for all weapons.
const arsenal=(()=>{
  const M=kn(), gold=Gc('#ffc764',{metalness:.68,roughness:.25,emissive:'#673c09'});
  // Recurve limbs flex around the handle. The two strands run from each
  // tip to the draw hand, which is also the nock of the arrow on the string.
  const bow=new vA(), limbs=[], up=qt(0,1,0);
  at.add(bow);bow.visible=false;
  pe(Mt(.024,.024,.27),M.dark,0,0,0,bow);
  for(const sign of [-1,1]){
    const limb=new vA();
    limb.position.y=sign*.125;bow.add(limb);
    const tip=qt(0,.705*sign,-.143);
    const path=new Re([qt(),qt(0,.15*sign,.018),qt(0,.38*sign,-.041),
      qt(0,.605*sign,-.173),tip]);
    const strip=new Et(path,24,.025,8);
    strip.scale(.66,1,1);
    pe(strip,M.wood,0,0,0,limb);
    pe(Mt(.031,.031,.057),gold,0,0,0,limb);
    pe(new zA(.026,8,6),gold,...tip.toArray(),limb);
    pe(Mt(.028,.028,.041),M.cloth,0,.075*sign,.012,limb);
    const string=pe(Mt(.0035,.0035,1,5),M.white,0,0,0,bow);
    string.castShadow=false;
    limbs.push({sign,limb,tip,string})
  }
  const shaft=new vA();
  pe(Mt(.011,.012,.82,8),M.wood,0,0,.41,shaft).rotation.x=Math.PI/2;
  pe(Mt(.016,.016,.05,8),gold,0,0,.8,shaft).rotation.x=Math.PI/2;
  pe(new ge(.042,.134,4),M.iron,0,0,.889,shaft).rotation.x=Math.PI/2;
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const feather=pe(new zA(1,8,5),i?M.white:M.saffron,.018*Math.cos(a),.018*Math.sin(a),.108,shaft);
    feather.scale.set(.022,.004,.077);feather.rotation.z=a
  }
  bow.add(shaft);
  const palm=(h,side)=>h.bones['hand_'+side].getWorldPosition(qt())
    .lerp(h.bones['fing_'+side].getWorldPosition(qt()),.7);
  function draw(k){
    const h=$.h,r=h.rigger;
    h.weaponHolder.visible=false;
    $.face=zt+Math.PI; $.root.rotation.y=$.face;
    r.turn('spine',0,-.16,0);r.turn('chest',Jo*.32,-.25,.045);
    r.turn('neck',0,.21,0);r.turn('head',Jo*.12,.2,0);
    r.arm('L',li(.19,-.05,1),li(.06,.13,1),up,1);
    r.arm('R',li(.26-.99*k,-.32+.51*k,.74-1.08*k),li(.76,.47-.45*k,.29),up,.82);
    const anchor=palm(h,'R');
    bow.position.copy(palm(h,'L'));
    bow.rotation.set(Jo*.42,$.face,-.12,'YXZ');
    const nock=bow.worldToLocal(anchor);
    nock.z=Math.min(-.16,nock.z);
    for(const {limb,sign,tip,string} of limbs){
      limb.rotation.x=-sign*k*.156;
      const end=tip.clone().applyQuaternion(limb.quaternion).add(limb.position);
      string.position.lerpVectors(nock,end,.5);
      string.scale.y=end.distanceTo(nock);
      string.quaternion.setFromUnitVectors(up,end.sub(nock).normalize())
    }
    shaft.visible=held;shaft.position.copy(nock);
    shaft.lookAt(bow.localToWorld(qt(-.026,.045,0)))
  }
  const ward=pe(new zA(1.26,28,16),new Ie({color:'#4bd7ff',transparent:true,opacity:.1,depthWrite:false,side:Ae}),0,0,0,at);
  ward.castShadow=false;
  let ready=0,wind=0,cd=0,pulse=8,target=null,flying=[],held=false;
  const training=()=>Po && Po.m<3;
  const unlocked=key=>!Po||!!P.save[key];
  function available(){
    return ur()&&!P.isChiku?.()&&!templeQuiet()&&!P.calm&&!$.busy&&!$.swimming&&!Oe.mount&&
      !$.carry&&P.region!==ft.akhada&&P.region!==ft.home&&(!training()||P.region===ft.hub)
  }
  function equip(id){
    if(!available()||$.attack>0||wind||$.roll>0)return;
    if(id==='spear'&&!unlocked('spear'))return;
    if(id==='gada'&&training())id='wood';
    $.arm(id); he.swing();P.toast(name(),1.5)
  }
  function name(){return ({wood:St('सरावाची गदा','Practice mace','अभ्यास की गदा'),gada:St('कामोदांश','Kamodansh','कामोदांश'),spear:St('भाला','Spear','भाला'),sword:St('तलवार','Blade','तलवार')})[$.weapon]||''}
  function cycle(){
    const pool=[training()?'wood':'gada','sword'];
    if(unlocked('spear'))pool.push('spear');
    equip(pool[(pool.indexOf($.weapon)+1)%pool.length])
  }
  function hud(){
    const kit=DA('kit'),hide=!available();
    const aim=DA('bowAim');
    if(aim.hidden!==(!wind||hide))aim.hidden=!wind||hide;
    if(kit.hidden!==hide)kit.hidden=hide;
    if(hide)return;
    kit.classList.toggle('duel',!!P.bossFoe);
    const set=(id,label,visible=true)=>{
      const el=DA(id);
      if(el.hidden!==!visible)el.hidden=!visible;
      if(visible&&el.textContent!==label)el.textContent=label
    };
    set('equipped',name());
    set('blade',St('Z शस्त्र','Z Switch','Z बदलें'));
    set('ward',ready>0?'T · '+Math.ceil(ready):St('T कवच','T Ward','T कवच'),unlocked('ward'));
    set('bow',wind?'X · '+Math.floor(Math.min(1,wind)*100)+'%':St('X बाण','X Bow','X धनुष'),unlocked('bow'))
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
    if(!available()||!unlocked("bow")||wind||cd>0||$.attack>0||$.guard||$.roll>0)return;
    held=true;wind=.01
  }
  function fire(){
    held=false;
    if(!wind||!available()){wind=0;return}
    draw(Math.min(1,wind));
    const from=shaft.getWorldPosition(qt()),dir=Qe.getWorldDirection(qt());
    const rank=p=>dir.dot(p.clone().sub(from).normalize());
    const score=e=>rank(e.pos.clone().add(qt(0,1.24,0)));
    const enemy=yn.alive().filter(e=>e.pos.distanceTo(from)<32&&clear($.pos,e.pos))
      .sort((a,b)=>score(b)-score(a))[0];
    let dest=enemy?.pos.clone().add(qt(0,1.24,0)),mark;
    if(target&&from.distanceTo(target.end)<32&&rank(target.end)>(P.assist?-.5:.52)){mark=target;dest=target.end.clone()}
    else if(!dest||rank(dest)<.69)dest=from.clone().addScaledVector(dir,32);
    const arrow=shaft.clone();arrow.visible=true;at.add(arrow);
    arrow.position.copy(from);arrow.lookAt(dest);
    $.face=Math.atan2(dest.x-from.x,dest.z-from.z);
    const charge=Math.min(wind,1),duration=from.distanceTo(dest)/(27+charge*16);
    flying.push({from,dest,arrow,enemy,mark,charge,duration:Math.max(.06,duration),t:0});
    wind=0;cd=.76;he.shoot()
  }
  function protect(){
    if(unlocked("ward")&&available()&&ready<=0){$.ward=3.4;ready=13;he.bell();P.impact($.pos,'#fbebca',28)}
  }
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!ur()||document.querySelector("dialog[open]"))return;
    if(e.code==='KeyX')charge();
    if(e.code==='KeyT')protect();
    if(e.code==='KeyZ')cycle();
    if(/^Digit[123]$/.test(e.code))equip(['gada','sword','spear'][Number(e.code.slice(-1))-1])
  });
  addEventListener('keyup',e=>{if(e.code==='KeyX')fire()});
  DA('bow').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);charge()};
  DA('bow').onpointercancel=()=>{wind=0;held=false};DA('bow').onpointerup=fire;DA('ward').onclick=protect;DA('blade').onclick=cycle;
  addEventListener('blur',()=>{wind=0;held=false});
  // The curse travels along the floor. It can be vaulted, dodged or warded.
  // A single radius crossing per wave prevents repeated damage at low FPS.
  const wave=pe(new ia(.94,1,96).rotateX(-Math.PI/2),new Ie({
    color:'#fa631f',transparent:true,opacity:.82,depthWrite:false,side:Ae
  }),0,0,0,at);
  wave.castShadow=wave.visible=false;
  let crossed=false;
  function quake(dt){
    const foe=P.bossFoe;
    if(!foe?.lord||foe.phase!==2||foe.state==='dead'||!ur()){
      pulse=8;wave.visible=false;return
    }
    const prior=pulse;
    pulse-=dt;
    wave.visible=pulse<=2;
    if(!wave.visible)return;
    if(prior>2){
      crossed=false;
      P.hint(St('लाट येतेय · उडी मारा किंवा कवच वापरा','Shockwave · Jump or raise your ward','लहर आ रही है · कूदें या कवच उठाएँ'),2.7)
    }
    if(pulse>0){
      wave.position.copy(foe.pos);wave.position.y+=.07;
      wave.material.opacity=.5+.3*Math.cos(pulse*12);
      wave.scale.setScalar(.9+pulse*1.24)
    }else{
      if(prior>0)P.quake(wave.position.x,foe.pos.y,wave.position.z);
      const radius=.9-pulse*11;
      wave.scale.setScalar(radius);wave.material.opacity=.94*Jn(2+pulse,0,1);
      if(!crossed&&Math.hypot($.pos.x-wave.position.x,$.pos.z-wave.position.z)<=radius+.27){
        crossed=true;
        if($.pos.y-wave.position.y<.45)$.receive(10,wave.position,{unblockable:true});
        else P.stat('evade')
      }
      if(pulse<=-2)pulse=6
    }
  }
  function tick(dt){
    $.ward=Math.max(0,($.ward||0)-dt);ready-=dt;cd-=dt;
    ward.visible=$.ward>0;ward.position.copy($.pos);ward.position.y+=1.04;
    if(held&&(!available()||$.roll>0||$.guard)){held=false;wind=0}
    if(held)wind=Math.min(1,wind+dt);
    bow.visible=wind>0||cd>.51&&available()&&!$.attack;
    if(bow.visible)draw(wind||.12*Math.sin(58*cd));
    for(const shot of flying){
      const {from,dest,arrow,enemy,mark,charge,duration}=shot;
      const u=shot.t=Math.min(1,shot.t+dt/duration);
      const arc=4.905*duration*duration;
      arrow.position.lerpVectors(from,dest,u);arrow.position.y+=arc*u*(1-u);
      const tangent=dest.clone().sub(from);tangent.y+=arc*(1-2*u);
      arrow.lookAt(tangent.add(arrow.position));
      if(shot.t>=1){
        if(mark&&target===mark){target.hit=true;he.bell();P.impact(dest,'#ffd668',16,0)}
        else if(enemy&&enemy.pos.distanceTo(dest)<2.7)enemy.damage(13+charge*23,22,$.face,false);
        arrow.removeFromParent()
      }
    }
    if(flying.length)flying=flying.filter(s=>s.t<1);
    quake(dt)
  }
  async function aim(x,y,z,label){
    const obj=P.temp(at);obj.position.set(x,y,z);obj.lookAt($.pos.x,y,$.pos.z);
    for(let i=0;i<3;i++)pe(new ae(.27+i*.17,.046,8,48),i===1?M.brass:M.flame,0,0,0,obj);
    tm(obj,'#ff8c42',.13);
    const mark=target={end:obj.position.clone(),hit:false};
    an.visible=true;an.position.set(x,y+10,z);
    P.goal(label);P.view(Math.atan2($.pos.x-x,$.pos.z-z),.025);
    P.hint(St('लक्ष्याकडे पाहा · X धरून सोडा','Face the rings · Hold and release X','घेरों की ओर देखें · X दबाकर छोड़ें'),9);
    await P.until(()=>mark.hit);target=null;an.visible=false;obj.visible=false
  }
  function reset(){
    held=false;wind=cd=ready=$.ward=0;target=null;pulse=8;ward.visible=bow.visible=wave.visible=false;
    for(const {arrow} of flying)arrow.removeFromParent();flying=[]
  }
  return {hud,cancelCharge(){held=false;wind=0},tick,aim,reset,clear,name,get charging(){return wind},get cooldown(){return ready},get target(){return target}}
})();
