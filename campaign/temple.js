// Chamber dimensions are chosen for player clearance. The door, inscription
// and corridor are story elements only. The separate heritage walk is unchanged.
function templeWestWall(b,mat,width,h,x,y,half) {
  if(y>=WA+2.64) return b.box(mat,width,h,2*half,x,y,0);
  const part=half-.84;
  for(const s of [-1,1]) b.box(mat,width,h,part,x,y,s*(.84+part*.5));
  if(y+h>WA+2.64)b.box(mat,width,y+h-WA-2.64,1.68,x,WA+2.64,0);
}
function templeEntrance(b,wall) {
  const back=Oi.x1;
  for(const s of [-1,1]){
    wall(-13.3,back,...[s*.84,s*4.3].sort((a,b)=>a-b));
    b.box('dark',1.36,2.66,.1,-12.39,WA,s*.89);
    b.box('carved',.14,2.62,.13,-11.78,WA,s*.82);
    b.box('light',.14,2.62,.042,-11.67,WA,s*.785);
  }
  // Recessed jambs with alternating lozenges under a stepped stone lintel.
  // They sit outside the walkable opening and use the existing stone batch.
  for(const side of [-1,1]){
    for(let row=0;row<8;row++){
      const y=WA+.34+.27*row;
      const plaque=new ke(.045,.137,.137).rotateX(Math.PI/4);
      b.add('light',plaque,back+.032,y,side*1.12);
      b.add('dark',new zA(.036,8,6),back+.058,y,side*1.12);
    }
    for(const z of [.94,1.31]){
      b.box('carved',.16,2.62,.093,back+.012,WA,z*side);
      for(const y of [0,.16,2.31,2.46])b.box('light',.23,.105,.16,back+.02,WA+y,z*side);
    }
  }
  for(const [height,width,depth] of [[2.64,2.94,.23],[2.76,3.12,.3],[2.88,3.26,.35]])
    b.box('carved',depth,.115,width,back-.024,WA+height,0);
  b.box('dark',1.38,.14,1.76,-12.39,WA+2.64,0);
  b.box('dark',.1,2.65,1.75,-13.08,WA,0);
  b.box('paving',1.42,.026,1.7,-12.4,WA,0);
  wall(-13.42,-13.03,-.86,.86);
  zh.push({x:(back+Oi.x2)/2,z:0,w:Oi.x2-back,d:Oi.z*2,top:WA},
          {x:-12.4,z:0,w:1.42,d:1.7,top:WA});
  const pivot=new vA(), stone=He.Builder(Uf);
  pivot.position.set(back+.11,WA+1.31,0);
  stone.box('stone',.22,2.65,1.68,-.12,-1.32,0);
  for (const s of [-1,1]){
    stone.box('carved',.026,2.63,.16,.001,-1.315,s*.703);
    stone.box('light',.045,2.61,.035,0,-1.305,s*.601);
    for(const offset of [.75,1.07,1.21]){
      stone.box('light',.036,.038,1.21,0,s*offset-.019,0);
      for(const k of [-1,1])stone.add('gold',new zA(.025,10,7),.018,s*offset,k*.534);
    }
  }
  stone.finish(pivot); cs.add(pivot);
  pivot.name='Stone passage';
  wall(back-.22,back+.1,-.84,.84);
  const block=Rt[Rt.length-1];
  cs.userData.passage={pivot,block,open:false,lift:0};
  // Carved lotus course suspended underneath the ceiling ribs.
  for(let j=0;j<28;j++){
    const angle=j*Math.PI/14;
    const petal=new zA(1,12,8).scale(.103,.09,.32).rotateY(angle);
    b.add(j%2?'light':'stone',petal,Gi.x+.914*Math.sin(angle),WA+Oi.h-.12,.914*Math.cos(angle));
    b.add('gold', new zA(.044,9,6), Gi.x+1.31*Math.sin(angle),WA+Oi.h-.07,1.31*Math.cos(angle));
  }
}
function templeSlab(){return cs.userData.passage.pivot}
function templeDoor(open){cs.userData.passage.open=!!open}
function templeSlide(dt){
  const state=cs.userData.passage;
  if(!state)return;
  const target=Number(state.open);
  if(state.lift===target)return;
  state.lift+=Math.sign(target-state.lift)*Math.min(dt/1.4,Math.abs(target-state.lift));
  const y=2.72*ZA.smoothstep(state.lift,0,1);
  state.pivot.position.y=WA+1.31+y;
  state.block.y1=WA+y;
}

// Accessory geometry uses the original Nandi's own Blender coordinates. Merge
// each surface once to keep all the beads, leaves and petals to four draws.
function dressNandi(nandi){
  const gold=[],petals=[],saffron=[],green=[];
  const bead=(x,y,z,r)=>new zA(r,9,6).translate(x,y,z);
  // Elliptical mala with alternating sewn marigolds and jasmine clusters.
  for(let j=0;j<40;j++){
    const a=Math.PI*j/20;
    const x=.234*Math.sin(a), y=.97-.208*Math.cos(a), z=.74+.23*Math.cos(a);
    for(let k=0;k<7;k++){
      const b=k*2*Math.PI/7;
      (j%4===0?petals:saffron).push(bead(x+.025*Math.cos(b)*Math.cos(a),y+.021*Math.sin(b),z+.018*Math.sin(a)*Math.cos(b)+.009*Math.sin(b),.014));
    }
    if(j%5===0)green.push(new zA(1,8,6).scale(.011,.046,.019).rotateZ(Math.sin(a)*.6).translate(x*1.09,y-.016,z));
  }
  // Bell at the front of the harness, inlaid eyelets on both sides.
  const profile=[[.004,0],[.012,-.01],[.026,-.014],[.032,-.047],[.048,-.062],[.048,-.068],[.037,-.068],[.016,-.02]].map(p=>new lA(...p));
  gold.push(new bt(profile,26).translate(0,.548,.915),bead(0,.475,.915,.012));
  for(const side of [-1,1]){
    for(let k=0;k<19;k++){
      const a=k*.07, x=side*Math.sin(a)*.47, y=.46+Math.cos(a)*.405;
      gold.push(bead(x,y,-.18+.07*Math.sin(a*15),.011));
    }
    for(let j=0;j<4;j++){
      const a=1.22;
      gold.push(new ae(.02,.004,6,12).rotateY(side*a).translate(side*.45,.592,-.364+j*.114));
    }
  }
  for(const [pieces,color,metal,rough] of [
    [gold,'#d9a056',.78,.33],[petals,'#fff3c0',0,.67],
    [saffron,'#e97817',0,.68],[green,'#53702b',0,.82]
  ]){
    const mesh=new UA(ce(pieces),new NA({color,metalness:metal,roughness:rough}));
    mesh.receiveShadow=true;nandi.add(mesh);
  }
}
function templeQuiet(){
  return P.region===ft.hub&&!P.under&&Math.abs($.pos.x)<=19.2&&Math.abs($.pos.z)<=14.65;
}
function templeCamera(dt){
  if(!templeQuiet()||P.isChiku?.())return false;
  const p=$.pos,shrine=QM(p,true);
  const hall=p.y>2.85&&((p.x>=-13.1&&p.x<8.8&&Math.abs(p.z)<2.57)
    ||(Math.abs(p.x-.5)<5.3&&Math.abs(p.z)<5.25)
    ||(Math.abs(p.x-.5)<2.42&&Math.abs(p.z)<8.2));
  const nearNandi=Math.abs(p.x-14.72)<2.62&&Math.abs(p.z)<2.45;
  if(!hall&&!shrine&&!nearNandi)return false;
  const y=dn.distanceToSquared(p)>3?p.y:dn.y+(p.y-dn.y)*(1-Math.exp(-dt*13));
  dn.set(p.x,y,p.z);
  Ir=.6;
  $.h.root.visible=false;
  if(P.pet?.perched)P.pet.root.visible=false;
  Qe.position.set(p.x,y+($.crouch?1.06:shrine?1.44:1.59),p.z);
  Qe.rotation.set(-Jo,zt,0,'YXZ');
  return true;
}
{
  for(const id of ['attackInput','dodgeInput','jumpInput']){
    const original=$[id].bind($);
    $[id]=(...args)=>{if(!templeQuiet())return original(...args)};
  }
  const step=$.update.bind($);
  $.update=(dt,input)=>{
    if(!templeQuiet())return step(dt,input);
    $.roll=$.attack=$.buffer=0;$.queued=null;
    const calm=P.calm;
    P.calm=true;
    step(dt,{...input,guard:false,sprint:false});
    P.calm=calm;
  };
  const pose=$.pose.bind($);
  $.pose=(...args)=>{
    const calm=P.calm;
    if(templeQuiet())P.calm=true;
    pose(...args);
    P.calm=calm;
  };
}
