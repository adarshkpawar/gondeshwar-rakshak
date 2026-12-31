// The summit and all footholds share their heights with the navigation surface.
function summitStep(x,z) {
  return x>=89 && Math.abs(z-6.9)<2.6 ? 7+(1+Math.floor((x-89)*2))/6 : 7;
}
function steppingStones() {
  return [[68.7,0],[70,0],[71.54,.75],[73.1,1.5],[74.55,.5],[76,-.5],[77.4,.05],[78.8,.6],[79.65,.18]];
}
function streamHeight(x,z) {
  return steppingStones().some(([u,v])=>(x-u)**2+(z-v)**2<1.05**2)?7:5.5;
}
const pilgrimage=(()=>{
  const H=ft.hill, M=kn(), g=H.group;
  const half=Math.PI/2;
  for(let i=0;i<6;i++){
    const x=89.25+i/2, y=summitStep(x,7);
    EA($A(.504,y-7,5.2),M.floor,x,(y+7)/2,6.9,g);
    for(const sign of [-1,1]){
      EA($A(.5,y-6.74,.35),M.lime,x,(y+7.26)/2,6.9+sign*2.64,g);
      if(!(i%2))Fs(g,x,y+.26,6.9+sign*2.64);
    }
  }

  // Lash the rope to a spar braced into the opposite faces of the rock.
  for (const sign of [-1,1]){
    for(const x of [47.2,58.8]){
      const dx=53-x;
      const brace=EA(Mt(.17,.24,Math.hypot(dx,8.7),10),M.bark,(53+x)/2,11.35,sign*9.3,g);
      brace.rotation.z=-Math.atan2(dx,8.7);
    }
    for(let i=0;i<4;i++){
      EA(new ae(.47,.035,6,18),M.thatch,53,15.75,sign*(9.2+i*.085),g);
      EA(new ae(.46,.04,6,20),M.thatch,53,15.75,sign*.093*i,g);
    }
  }
  // Reflectors with engraved concentric rims and faceted stone pedestals.
  for(const obj of H.mirrors){
    EA(new ae(.385,.028,8,36),M.brass,0,0,0,obj);
    EA(new ae(.352,.012,6,36),M.dark,0,0,.028,obj);
    EA(Mt(.18,.19,.09,12),M.brass,0,-.398,0,obj);
    EA(Mt(.3,.39,.21,10),M.floor,0,-1.195,0,obj);
    EA(Mt(.23,.3,.12,10),M.brass,0,-1.045,0,obj);
  }
  // Assemble repeated lamps, carved borders and offerings into instanced batches.
  const matrix=new Je(), layers=new Map();
  function batch(shape,mat,x,y,z,sx,sy,sz,ry=0,rz=0){
    let list=layers.get(shape);
    if(!list)layers.set(shape,list={mat,transforms:[]});
    matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);
    matrix.rotation.set(0,ry,rz);matrix.updateMatrix();
    list.transforms.push(matrix.matrix.clone());
  }
  const brass=Mt(1,.75,1,12),bead=new zA(1,9,6),petal=new zA(1,9,6),core=new zA(1,9,6),
    gold=Gc('#ea8c1b',{emissive:'#3d1d03'}), red=Gc('#ba361a'),
    dark=$A(1,1,1),pale=$A(1,1,1), flame=new ge(1,1,7);
  for(const s of [-1,1]){
    const x=117.55,z=s*1.86;
    for(let j=0;j<4;j++)batch(dark,M.lime,x,8.09+j*.18,z,1.07-j*.153,.18,1.07-j*.153);
    batch(dark,M.lime,x,9.6,z,.38,2,.38);
    for(let i=0;i<4;i++){
      const y=8.84+i*.53,r=.57-i*.065;
      batch(brass,M.brass,x,y,z,r,.13,r);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,b=x+Math.cos(a)*r,c=z+Math.sin(a)*r;
        batch(brass,M.brass,b,y+.08,c,.078,.055,.078);
        batch(flame,M.flame,b,y+.17,c,.032,.14,.032);
      }
    }
    for(let i=0;i<=56;i++){
      const k=i/56;
      batch(i%6<2?core:petal,i%6<2?red:gold,119.75,11.51-.42*Math.sin(Math.PI*k),s*1.29*k,.041,.047,.041);
    }
    for(let i=0;i<6;i++){
      batch(brass,M.brass,119.42,8.88,s*(.33+i*.14),.068,.04,.068);
      batch(flame,M.flame,119.42,8.98,s*(.33+i*.14),.03,.123,.03);
    }
  }
  // A lotus inlaid into the meditation floor and a decorated threshold.
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    batch(bead,M.brass,115.4+.66*Math.cos(a),8.027,.66*Math.sin(a),.36,.012,.07,-a);
    batch(pale,M.white,115.4+1.17*Math.cos(a),8.026,1.17*Math.sin(a),.089,.011,.088,-a+.785);
  }
  for(let i=0;i<5;i++){
    const x=117.95+i*.355,h=.176*(i+1);
    batch(dark,M.lime,x,8+h*.5,0,.356,h,1.55);
    batch(pale,M.white,x-.171,8+h-.035,0,.015,.016,1.49);
  }
  for (const [shape,{mat,transforms}] of layers) {
    const mesh=new Xe(shape,mat,transforms.length);
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.receiveShadow=true;g.add(mesh);
  }
  const old=H.height;
  H.height=(x,z)=>Math.abs(z)<.78&&x>117.77&&x<122.1
    ?8+.176*Math.min(5,1+Math.floor((x-117.77)/.355)):old(x,z);

  async function ascend(hero){
    await travel.face(7.46,-3,half);
    P.view(-half,.055);
    P.goal(St("W किंवा जॉयस्टिक पुढे धरून चढा","Hold forward to climb · Release to rest"));
    await new Promise(done=>{
      hero.climbTo(qt(9,4,-3),3.86,done);
      hero.task.handholds=true;
    })
  }
  function climbing(hero,o,input,dt){
    if(o.t<.6&&input.forward<.25)return false;
    const phase=Math.floor(o.t*10);
    o.t=Math.min(1,o.t+dt/o.dur);
    if(Math.floor(o.t*10)!==phase)Fc("stone",.43);
    return true;
  }
  function reach(model,rig,o,dt,t){
    const k=o.t*10*Math.PI;
    ei(rig,{dt,t,speed:0});
    rig.hips(qt(.045*Math.sin(k),model.rest.hips.y-.045,0),.12,0,.035*Math.sin(k));
    rig.turn("neck",-.22,0,0);
    for(const [side,d] of [['L',1],['R',-1]]){
      const w=Math.cos(k)*d;
      rig.arm(side,li(d*.26,.32+.68*w,.38),li(-d*.1,.9,.31),null,.96);
      rig.leg(side,qt(d*.18,model.rest.foot_L.y+.24-.18*w,.24),.5);
    }
  }
  async function grip(hero,hold){
    await travel.face(hold.x,hold.from,half);
    await new Promise(done=>hero.climbTo(qt(hold.x,hold.top-1.86,hold.from),.46,done));
    await new Promise(done=>hero.hang({...hold,done}));
  }
  function swing(hero,o){
    const window=o.a>.39&&o.w>-.34;
    if(window&&!o.lit){
      o.lit=true;P.hint(St("आता उडी मारा!","Jump now!"),.92);
    }
    if(!window)o.lit=false;
    if(window&&(hero.buffer>0||P.assist&&o.t>5.6)){
      hero.buffer=0;
      hero.climbTo(qt(o.land,7,0),.68,o.done);
      hero.task.release=true;
      P.stat("rope");he.jump();
      const angle=o.a,v=o.w;
      let t=0;
      P.actors.push(dt=>{
        t+=dt;
        if(P.region===H && t<7)P.rope((Math.cos(t*1.45)*angle+Math.sin(t*1.45)*v/1.45)*Math.exp(-t*.67));
      })
    }
  }
  function land(hero,o,dt){
    o.t=Math.min(1,o.t+dt/o.dur);
    hero.pos.lerpVectors(o.from,o.to,o.t);
    hero.pos.y+=3.86*o.t*(1-o.t);
    if(o.t===1){
      Fc("stone",.8);
      hero.mode="free";hero.task=null;hero.land=1;
      o.done();
    }
  }
  function edge(hero,last){
    const p=hero.pos;
    // Do not step back off one-way ledges after the latch has been consumed.
    for(const x of [8,22,36.8,58,80,92]){
      if(last>=x&&p.x<x && (x!==92||Math.abs(p.z-6.9)>2.6))p.x=x+.02;
    }
    if(last<=47.62&&p.x>47.62)p.x=47.62;
    if(last<34&&p.x>=34&&!hero.air)p.x=33.98;
  }
  function rescue(hero){
    const p=hero.pos;
    if(p.x>67.8&&p.x<80&&p.y<6.33){
      he.water("enter");
      const [x,z]=steppingStones().reduce((a,b)=>Math.hypot(p.x-a[0],p.z-a[1])<Math.hypot(p.x-b[0],p.z-b[1])?a:b);
      hero.climbTo(qt(x,7,z),.6);
    } else if(p.x>=34&&p.x<36.8&&p.y<6.32){
      hero.climbTo(qt(p.x>35.4?37.3:33.4,7,p.z),.64);
      Fc("stone",.6);
    }
  }
  function vessel(){
    const jar=new vA();
    EA(new zA(.175,22,18),M.brass,0,0,0,jar);
    EA(Mt(.103,.087,.084,24),M.brass,0,.166,0,jar);
    EA(new ae(.103,.011,8,24),M.brass,0,.205,0,jar).rotation.x=half;
    EA(Mt(.096,.096,.01,24),M.water,0,.19,0,jar);
    return jar;
  }
  async function motion(ms,move){
    let time=0;
    await P.until(dt=>{const k=Math.min(1,(time+=dt)/ms);move(pa(k));return k===1})
  }
  async function lift(log,i){
    $.carry=true;he.jump();
    const y=log.position.y;
    await motion(.48,u=>{log.position.y=y+u*.33});
    if(i===2)await motion(.74,u=>{
      log.position.z=-6-2*u;
      log.position.y=9.49-1.19*u*u;
      log.rotation.x=-u*2.1;
    });
    $.carry=false;
  }
  async function rotate(obj){
    const a=obj.rotation.y;
    await motion(.34,u=>obj.rotation.y=a+u*half);
  }
  function restoreTraining(r){
    for(const m of r.marks)m.visible=false;
    const bag=r.sacks[0];r.group.add(bag);
    bag.rotation.set(0,0,half);bag.position.set(Ve.bags.x,.25,Ve.bags.z+1);
  }
  return {restoreTraining,ascend,climbing,reach,grip,swing,land,edge,rescue,vessel,lift,rotate};
})();
