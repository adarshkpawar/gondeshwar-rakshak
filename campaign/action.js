// Lessons use existing attacks so keyboard, mouse and touch all have the same timing.
const techniques=(()=>{
  const sweep={...eE.heavy,dur:.92,arc:3.95,poise:64,dmg:51,step:3.6,sweep:true};
  const lunge={...eE.light[1],dur:.56,step:8.8,dmg:32,poise:31,arc:1.32};
  function label(level){
    return level===1
      ? St('वर्तुळाकार वार · हलका मग जड','Sweeping strike · Strike then Heavy','चक्र वार · हल्का फिर भारी वार')
      : St('प्रतिवार · चकवा मग हलका वार','Lunging counter · Dodge then Strike','पलटवार · चकमा फिर हल्का वार')
  }
  function teach(level){
    P.journal(label(level),level===1
      ? St('पहिला वार संपताना जड वार केल्यास भोवतालचे शत्रू मागे हटतात.','As a light strike ends, use Heavy to break the guard of several foes.','हल्का वार पूरा होते ही भारी वार करें। कई शत्रुओं का बचाव टूटेगा।')
      : St('चकवा संपताच हलका वार केल्यास पुढे झेप घेऊन प्रतिवार करता येतो.','Strike just as you come out of a roll to close the distance.','चकमा देते ही हल्का वार करें। आगे झपटकर शत्रु पर वार होगा।'))
    P.toast(label(level),4)
  }
  function start(hero,button){
    // Evaluate only when a strike actually begins, including a queued combo.
    if(button==='heavy' && hero.chainT>0 && hero.lastStrike==='light' && (!Po||Po.m>=3)){
      hero.swing=sweep;P.toast(label(1),1.1)
    }else if(button==='light' && hero.rollCool>0 && (!Po||Po.m>=5||P.save.skill)){
      hero.swing=lunge;P.toast(label(2),1.1)
    }
    hero.lastStrike=button
  }
  function mantle(hero){
    // Query solid tops as well as the height field. Require a clear pull-up
    // path and room for both feet. No climbing village gates or story walls.
    if(!ur()||P.region!==ft.hub||P.under||P.calm||templeQuiet()||P.isChiku?.()||P.fighting||
       hero.busy||hero.swimming||hero.carry||hero.air||hero.roll>0||hero.attack>0||
       hero.guard||hero.crouch||Oe.mount||arsenal.charging||hero.stamina<12)return false;
    const p=hero.pos,input=Qx();
    const angle=Math.hypot(input.x,input.z)>.32?Math.atan2(input.x,input.z):hero.face;
    const dx=Math.sin(angle),dz=Math.cos(angle);
    for(let d=.24;d<=1.07;d+=.115){
      const x=p.x+dx*d,z=p.z+dz*d,y=la(x,z,p.y+1.75);
      if(y<p.y+.56)continue;
      if(y>p.y+2.2)return false;
      const to=qt(x+.39*dx,y,z+.39*dz);
      for(const side of [-1,1]){
        const support=la(to.x+side*.2*dz,to.z-side*.2*dx,y);
        if(Math.abs(support-y)>.15)return false
      }
      if(Sf(to.clone(),.36,1.8))return false;
      if(Rt.some(c=>c.y2>y+.05&&c.y1<y+1.8&&
        c.x2>Math.min(p.x,to.x)-.24&&c.x1<Math.max(p.x,to.x)+.24&&
        c.z2>Math.min(p.z,to.z)-.24&&c.z1<Math.max(p.z,to.z)+.24))return false;
      hero.stamina-=12;hero.buffer=0;
      hero.climbTo(to,.46+.21*(y-p.y),()=>{P.stat('mantle');Fc('stone',.65)});
      hero.face=angle;
      return true
    }
    return false
  }
  return {start,mantle,teach}
})();
