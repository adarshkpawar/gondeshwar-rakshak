// The individual strands share a material and move as two rigid groups.
// Merge their untextured sweeps without touching eyes, tack or the head.
function batchHorseHair(group,material){
  const hair=group.children.filter(p=>p.isMesh&&p.material===material&&!p.geometry.attributes.uv);
  if(hair.length<2)return;
  const merged=ce(hair.map(p=>{p.updateMatrix();return p.geometry.applyMatrix4(p.matrix)}));
  for(const part of hair){group.remove(part);part.geometry.dispose()}
  const batch=EA(merged,material,0,0,0,group);
  batch.castShadow=batch.receiveShadow=true
}
function dressCart(cart,M){
  const vermilion=ms('#932c1b',.88),brass=M.brass;
  const trim=new vA();cart.add(trim);
  cart.userData.bells=[];
  for(const s of [-1,1]){
    const wheel=cart.userData[s>0?'wheelL':'wheelR'];
    EA(new ae(.625,.018,6,32),M.iron,0,0,0,wheel).rotation.y=Math.PI/2;
    EA(new ae(.14,.026,6,16),vermilion,.06*s,0,0,wheel).rotation.y=Math.PI/2;
    for(const y of [1.03,1.24])
      EA($A(.026,.035,2.27),vermilion,.79*s,y,-.2,trim);
    for(let j=0;j<7;j++){
      EA($A(.042,.09,.09),brass,.794*s,1.14,-1.17+.326*j,trim).rotation.x=Math.PI/4;
    }
    const bell=new vA();cart.add(bell);cart.userData.bells.push(bell);
    bell.position.set(.54*s,1.24,3.07);
    EA(Mt(.015,.015,.23,7),vermilion,0,-.115,0,bell);
    EA(Mt(.025,.074,.09,12),brass,0,-.255,0,bell);
    EA(new zA(.023,8,5),M.iron,0,-.309,0,bell);
    for(const x of [.33,.73]){
      EA(new ae(.08,.015,6,12),vermilion,s*x,1.3,2.72,trim).rotation.y=Math.PI/2;
    }
  }
  for(const material of [vermilion,brass]){
    const pieces=trim.children.filter(p=>p.material===material);
    const geo=ce(pieces.map(p=>{p.updateMatrix();return p.geometry.applyMatrix4(p.matrix)}));
    trim.remove(...pieces);EA(geo,material,0,0,0,trim)
  }
}
async function shiftCart(cart,stroke){
  const x=cart.position.x,z=cart.position.z,tilt=cart.rotation.z;
  let time=0;$.reach=.48;
  await P.until(dt=>{
    const u=ZA.smootherstep(time+=dt,0,.51);
    cart.position.x=x+.18*u;cart.position.z=z+.59*u;
    cart.position.y=Be(cart.position.x,cart.position.z);
    cart.rotation.z=tilt*(1-.45*u);
    cart.userData.roll(Kt,(stroke+u)*.617);
    return u>=1
  })
}
async function moveBasket(basket,x){
  const start=basket.position.clone(),end=qt(x,Be(x,33),33.2);
  let time=0;$.reach=.54;
  await P.until(dt=>{
    const u=ZA.smootherstep(time+=dt,0,.68);
    basket.position.lerpVectors(start,end,u);
    basket.position.y+=.69*Math.sin(Math.PI*u);
    return u>=1
  })
}
