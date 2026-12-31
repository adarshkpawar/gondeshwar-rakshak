// Optional work is available while exploring. It never advances the main save.
const discoveries=(()=>{
  const M=kn(),g=ft.hub.group;
  const goals=[
    [28,4,'बेलपत्र अर्पण','A bel offering'],
    [-10,36,'हरवलेला पतंग','The missing kite'],
    [-60,71,'तबेल्यातली खूण','The stable loft']
  ];
  const markers=goals.map(([x,z])=>{
    const q=new vA();g.add(q);q.position.set(x,ft.hub.height(x,z)+1.66,z);
    pe(new ae(.14,.016,6,24),M.brass,0,0,0,q);
    pe(new ta(.07),M.flame,0,0,0,q);return q
  });
  const branch=new vA();g.add(branch);
  branch.position.set(40,ft.hub.height(40,13)+1.36,13);
  const jade=Gc('#6a9940');
  for(let i=-1;i<2;i++){
    const leaf=pe(new zA(1,12,6),jade,i*.081,.03,.135-Math.abs(i)*.042,branch);
    leaf.scale.set(.052,.012,.123);leaf.rotation.y=i*.8
  }
  pe(Mt(.01,.016,.64),M.bark,0,.02,-.28,branch).rotation.x=1.55;
  let current=-1;
  const available=()=>!Po&&P.mode==='play'&&P.region===ft.hub&&!P.fighting&&!P.isChiku?.();
  const completed=i=>!!Oe.data.discoveries?.includes(i);
  async function run(i){
    current=i;
    const [x,z,mr,en]=goals[i];
    const label=St(mr,en);
    P.hint(label,3);
    if(i===0){
      await P.walkTo(40,13,St('पूर्व दरवाजाजवळचे बेलाचे झाड शोधा','Find the bel tree by the east gate'),2.35);
      await P.interact(40,13,St('बेलपत्र घ्या','Pick a three-leaf sprig'),2.4);
      branch.visible=false;
      await P.walkTo(.5,9,St('सभामंडपाच्या पायऱ्यांवर जा','Walk to the mandapa steps'),1.8);
      await P.interact(.5,9,St('बेलपत्र अर्पण करा','Offer the leaves'),2.1);
      $.gesture='pray';await P.wait(1.3);$.gesture=null
    }else{
      const m=i===1;
      await P.scout(m?'S01':'S02',x,z-5,m?St('छतावरचा पतंग आणा','Climb to the roof and retrieve the kite'):St('माळ्यावरचा पुरावा शोधा','Search the stable loft'));
      const [a,b]=m?[-15,35]:[1.5,54];
      const actor=No(P,P.temp(at),Sc[m?2:1],a,b,0);
      if(m)actor.root.scale.multiplyScalar(.64);
      await P.walkTo(a,b,m?St('मुलाला पतंग परत द्या','Return the kite to the child'):St('नोंद बाजारात द्या','Take the token to the archivist'),2);
      await P.interact(a,b,St('परत द्या','Hand it over'),2.25);
      actor.root.visible=false
    }
    he.bell();P.impact($.pos,'#ffdf92',22);$.hp=$.maxHp;
    (Oe.data.discoveries??=[]).push(i);P.saveWorld(Oe.data);
    P.journal(label,St('कार्य पूर्ण','Completed'));P.goal('');current=-1
  }
  const near=Oe.near;
  Oe.near=()=>{
    if(available()&&current<0&&!$.busy&&!Oe.mount){
      const goal=goals.findIndex(([x,z],i)=>!completed(i)&&Math.hypot($.pos.x-x,$.pos.z-z)<2.1);
      if(goal>=0)return {label:St(...goals[goal].slice(2)),run:()=>run(goal)}
    }
    return near()
  };
  return {reset(){current=-1;branch.visible=!completed(0)},tick(){
    markers.forEach((obj,i)=>{
      obj.visible=available()&&current<0&&!completed(i);obj.rotation.y=Kt
    })
  }}
})();
