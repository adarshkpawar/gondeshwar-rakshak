// Market symbols are physical objects at three different counters. The cellar
// mechanisms remain in the scene until the chapter clears its temporary props.
const terrain=(()=>{
  const M=kn(), base=passageWorld.base;
  async function merchantSeals(walk,use){
    const group=P.temp(at);
    const counters=[
      [-1,66,'उंदीर','Mouse','धान्याच्या पोत्यांजवळ उंदीर शोधा','Find the mouse by the grain sacks'],
      [4,70,'मोदक','Modak','मिठाईच्या दुकानात मोदक शोधा','Look for the modak at the sweet stall'],
      [-1,78,'कमळ','Lotus','शेवटच्या दुकानात कमळ शोधा','Find the lotus at the last counter']
    ];
    const seals=counters.map(([x,z],i)=>{
      const stand=new vA();group.add(stand);stand.position.set(x,.68,z);
      pe(Mt(.36,.39,.07,24),M.brass,0,.03,0,stand);
      const sign=new vA();stand.add(sign);sign.position.y=.08;
      if(i===0){
        const mouse=pe(new zA(.18,12,8),M.iron,0,.16,0,sign);mouse.scale.z=1.48;
        pe(new ge(.117,.23,9),M.iron,.18,.16,0,sign).rotation.z=-1.55;
        for(const k of [-1,1]){
          pe(Mt(.081,.081,.05),M.iron,.106,.295,.107*k,sign).rotation.x=1.57;
          pe(new ta(.02),M.flame,.17,.20,.08*k,sign)
        }
      }else if(i===1){
        for(let k=0;k<9;k++){
          const a=k*Math.PI*2/9;
          const pleat=pe(new zA(.125,9,7),M.white,.086*Math.sin(a),.18,.086*Math.cos(a),sign);
          pleat.scale.y=1.44
        }
        pe(new ge(.17,.28,12),M.white,0,.333,0,sign)
      }else{
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5;
          const petal=pe(new zA(1,8,6),M.cloth,.18*Math.sin(a),.16,.18*Math.cos(a),sign);
          petal.scale.set(.077,.19,.063);petal.rotation.order='YXZ';petal.rotation.set(.63,a,0)
        }
        pe(new ta(.13),M.saffron,0,.15,0,sign)
      }
      return pe(new ae(.325,.018,6,24),M.dark,0,.081,0,stand)
    });
    for(const [i,[x,z,mr,en,hint,task]] of counters.entries()){
      await walk(x,z,hint,task,1.95);
      await use(x,z,mr,en,2.25);
      seals[i].material=M.flame;he.bell();
    }
  }
  function barrier(z,width){
    const wall={x1:40-width/2,x2:40+width/2,y1:base-2,y2:base+5,z1:z-.32,z2:z+.32};
    // The current map's collision registry is reset on restart/region change.
    Rt.push(wall);
    return ()=>{const i=Rt.indexOf(wall);if(i>=0)Rt.splice(i,1)}
  }
  function slab(){
    const g=P.temp(at),stone=pe($A(17.5,4,.8),M.lime,40,base+2,-102,g);
    const winch=pe(new ae(.72,.072,9,32),M.iron,41.15,base+1.1,-94.75,g);
    pe($A(.23,2.1,.36),M.wood,41.15,base+1.05,-95,g);
    for(let i=0;i<5;i++)pe($A(.077,1.38,.1),M.wood,0,0,0,winch).rotation.z=i*Math.PI/5;
    for(let k=-1;k<=1;k++){
      pe($A(.18,3.92,.15),M.iron,k*6,0,.43,stone);
      for(let j=-1;j<=1;j++)pe(new ae(.29,.055,7,18),M.brass,k*6,j*1.31,.55,stone)
    }
    return {stone,winch,unlock:barrier(-102,18)}
  }
  async function floodLock(use){
    // Unlock the submerged portcullis with the key recovered on the high ledge.
    const unlock=barrier(-160.2,12);
    const gate=P.temp(at);gate.position.set(40,base+1,-160.2);
    for(let i=-9;i<=9;i++)pe($A(.085,4.3,.11),M.iron,i*.61,0,0,gate);
    for(const y of [-.7,1.4])pe($A(11.7,.16,.15),M.wood,0,y,0,gate);
    const keyhole=pe(new ae(.31,.069,8,24),M.brass,0,-.7,.15,gate);
    pe($A(.1,.58,.1),M.brass,0,-.2,0,keyhole);
    await P.walkTo(40,-159.5,St('जाळीपर्यंत पोहा','Swim to the grille'),2.1);
    await use(40,-159.5,'किल्लीने जाळी उघडा','Use the flood key on the grille',2.6);
    he.bell();let t=0;
    await P.until(dt=>{
      const f=ZA.smoothstep(t+=dt,0,1.63);
      keyhole.rotation.z=f*1.57;gate.position.y=base+1+3.3*f;
      return t>=1.63
    });
    unlock()
  }
  return {merchantSeals,slab,floodLock}
})();
