// The temple and roads share one scene. Compute distances in the hub's
// coordinate system even while the player is on a rotated travel segment.
const renderBudget=(()=>{
  const center=new J(),eye=new J(),lamps=[],slots=[];
  let initialized=false;
  function prepareLights(){
    // Three generates different GPU programs for different light counts.
    // Keep an invariant set across zone boundaries, including the vault.
    at.traverse(o=>{
      if(!o.isPointLight||o===mw)return;
      lamps.push({source:o,pos:new J(),rank:0});
      o.layers.disable(0);
    });
    for(let i=0;i<6;i++){
      const slot=new Pt(0xffffff,0,1);
      at.add(slot);slots.push(slot)
    }
    initialized=true;
  }
  function routeLights(){
    if(!initialized)prepareLights();
    for(const lamp of lamps){
      const light=lamp.source;
      lamp.rank=Infinity;
      if(light.intensity<=0)continue;
      let parent=light;
      while(parent&&parent.visible&&parent!==at)parent=parent.parent;
      if(parent!==at)continue;
      light.getWorldPosition(lamp.pos);
      const d=Math.min(lamp.pos.distanceToSquared(Qe.position),lamp.pos.distanceToSquared($.pos));
      lamp.rank=d/Math.max(1,light.distance*light.distance);
    }
    lamps.sort((a,b)=>a.rank-b.rank);
    for(let i=0;i<slots.length;i++){
      const lamp=lamps[i],slot=slots[i];
      if(!lamp||!Number.isFinite(lamp.rank)){slot.intensity=0;continue}
      const light=lamp.source;
      slot.position.copy(lamp.pos);slot.color.copy(light.color);
      slot.intensity=light.intensity;slot.distance=light.distance;slot.decay=light.decay;
    }
  }
  return ()=>{
    routeLights();
    const hub=ft.hub;
    if(!hub.group.visible)return;
    hub.group.worldToLocal(eye.copy(Qe.position));
    const low=Cs.quality==="low",high=Cs.quality==="high";
    const pillars=hub.world.group.userData.columns;
    if(pillars){
      const threshold=(low?11:high?24:16)+(pillars.fine.visible?2:0);
      const near=(eye.x-ci)**2+eye.z**2+(eye.y-ot-1.45)**2<threshold*threshold;
      pillars.fine.visible=near;
      pillars.proxy.visible=!near;
      const close=high||(!low&&eye.distanceToSquared(pillars.center)<36);
      for(const item of pillars.carvings)item.mesh.geometry=close?item.source:item.reduced;
    }
    for(const statue of cs.children){
      if(!statue.userData.sacredDetail)continue;
      const max=(low?28:high?65:45)+(statue.visible?3:0);
      statue.visible=eye.distanceToSquared(statue.position)<max*max;
    }
    for(const mesh of undergrowth){
      const sphere=mesh.boundingSphere;
      const cutoff=(low?50:high?125:78)+sphere.radius+(mesh.visible?6:0);
      mesh.visible=Qe.position.distanceToSquared(mesh.parent.localToWorld(center.copy(sphere.center)))<cutoff*cutoff;
    }
  }
})();

// The originals are four multipart sculptures. Preserve their exact transforms,
// share identical stone carvings and cast shadows from the load-bearing shafts.
function columnVariants(parent,material,parts){
  const fine=new vA(),proxy=new vA(),pieces=new Map(),carvings=[];
  for(const part of parts){
    let batch=pieces.get(part.geometry);
    if(!batch)pieces.set(part.geometry,batch=[]);
    batch.push(part)
  }
  for(const [shape,batch] of pieces){
    const mesh=new Xe(shape,material,batch.length);
    batch.forEach((part,index)=>{part.updateMatrix();mesh.setMatrixAt(index,part.matrix)});
    mesh.receiveShadow=true;
    mesh.castShadow=batch[0].castShadow;
    const indices=columnIndices[shape.name];
    if(indices){
      const reduced=new qA();
      for(const name in shape.attributes)reduced.setAttribute(name,shape.attributes[name]);
      reduced.setIndex(new ne(new Uint16Array(be(indices).buffer),1));
      carvings.push({mesh,source:shape,reduced});
    }
    fine.add(mesh)
  }
  const simple=He.Builder({stone:material});
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=ci+sx*1.44,z=sz*1.39;
    simple.box('stone',.76,.26,.76,x,ot,z);
    simple.box('stone',.61,.72,.61,x,ot+.26,z);
    simple.lathe('stone',[[.39,.96],[.39,1.09],[.29,1.14],[.25,1.38],
      [.29,1.6],[.29,2.18],[.38,2.23],[.38,2.35],[.32,2.44],[.44,2.65]],x,ot,z,12);
    simple.box('stone',.93,.27,.93,x,ot+2.63,z);
  }
  simple.finish(proxy);
  parent.add(fine,proxy);parent.userData.columns={fine,proxy,carvings,center:new J(ci,ot+1.45,0)};
}

// Optional local frame pacing readout. Use real animation timestamps before
// simulation clamping and discard the first sample after a pause or tab switch.
const frameMeter=(()=>{
  const flag=DA("showFrames"),display=DA("frameMeter");
  let last=0,count=0,total=0,peak=0;
  function reset(){
    last=count=total=peak=0;
    display.hidden=true
  }
  flag.checked=!!ze.showFrames;
  flag.onchange=()=>{ze.showFrames=flag.checked;Oo.set("gr2_prefs",ze);reset()};
  document.addEventListener("visibilitychange",reset);
  return now=>{
    if(!ze.showFrames)return;
    if(!["play","talk","finisher"].includes(P.mode))return reset();
    const delta=now-last,first=!last;last=now;
    if(first||delta<=0)return;
    count++;total+=delta;peak=Math.max(peak,delta);
    if(total>=1000){
      display.textContent=Math.round(1000*count/total)+" FPS · "+Math.round(peak)+" ms max · "+cn.domElement.width+"×"+cn.domElement.height;
      display.hidden=false;
      total=peak=count=0
    }
  }
})();
