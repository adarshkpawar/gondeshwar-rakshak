// The fictional passage shares world coordinates with the door and the wada.
// Only the set and collision layer change as the player crosses the threshold.
const passageWorld=(()=>{
  const r=ft.vault=yc('vault',at),g=r.group;
  vm.push(r);ex.vault=[-48,-342,126,356];
  // Explicit bounds prevent the original small courtyard clamp taking over.
  r.bounds=_h(-34,61,-329,3);
  r.indoor=true;r.fog=.025;r.ambient=1.36;
  const M=kn(),stone=M.lime.clone(),walnut=M.wood.clone();
  stone.color.set('#a89784');walnut.color.set('#79391c');
  const tiles=M.floor.clone();tiles.color.set('#716b6a');tiles.roughness=.68;
  const boxes=new Map(),rings=[];
  function block(mat,x,y,z,w,h,d,solid=false){
    let list=boxes.get(mat);if(!list)boxes.set(mat,list=[]);
    list.push([x,y,z,w,h,d]);
    if(solid)r.solid(x,z,w,d,y-h/2,y+h/2)
  }
  function steps(x,z){return Jn(Math.floor((-z-5)/.55),0,44)}
  r.height=(x,z)=>3.32-.2*steps(x,z)-(z< -136&&z> -163?1.5*Math.min(1,(-z-136)/3,(z+163)/3):0);
  const base=-5.48;
  // East-west vestibule, then a continuous flight to the water table.
  block(stone,-19.8,3.18,0,15.6,.28,5);
  block(stone,-19.8,6.8,0,15.6,.5,5);
  block(stone,-19.8,5,2.5,15.6,4,.5,true);
  block(stone,-17.3,5,-2.45,10.6,4,.5,true);
  block(stone,-27.5,5,0,.5,4.5,5,true);
  block(walnut,-11.86,4.9,0,.25,3.6,5,true);
  for(let i=0;i<55;i++){
    const z=-2.5-(i+.5)*.55,y=r.height(-25,z);
    block(M.floor,-25,y-.17,z,5,.34,.556);
    block(stone,-25,y+3.95,z,5,.5,.56);
    for(const k of [-1,1]) block(stone,-25+k*2.55,y+1.82,z,.4,4.5,.56);
    if(i%8===0)Fs(g,-22.85,y+.18,z)
  }
  for(const x of [-27.6,-22.4])r.solid(x,-17.6,.44,30.2,-6,9);
  // A marked dog-leg at the cracked columns connects to an axe-wide gallery.
  const sections=[[-25,-49,16,33],[6,-61,52,9],[40,-84,18,54],[40,-122,12,22],[40,-150,12,34],[40,-184,25,34],[40,-214,14,26],[40,-244,25,34],[40,-278,12,34],[40,-311,39,34]];
  r.rooms=sections;
  const through=(x,z)=>sections.some(([x0,z0,w,d])=>Math.abs(x-x0)<=w/2+.05&&Math.abs(z-z0)<=d/2+.05);
  for(const [x,z,w,d] of sections){
    const hall=z< -226, ceiling=hall?11:6.7;
    for(let i=-d/2;i<d/2;i++){
      const zz=z+i+.5,h=r.height(x,zz);
      const count=Math.ceil(w/1.4);
      for(let j=0;j<count;j++){
        block(tiles,x-w/2+w*(j+.5)/count,h-.24,zz,w/count+.002,.48,1.001);
      }
      for(const k of [-1,1]){
        const u=x+k*w/2;
        if(!through(u+k*.3,zz))block(stone,u,base+ceiling/2,zz,.5,ceiling+4,1.01,true);
      }
    }
    for(let j=-w/2;j<w/2;j++)for(const k of [-1,1]){
      const u=x+j+.5,v=z+k*d/2;
      if(!through(u,v+k*.4)&&!(z===-49&&k===1&&Math.abs(u+25)<2.5))
        block(stone,u,base+ceiling/2,v,1.02,ceiling,.5,true);
    }
    block(hall?walnut:stone,x,base+ceiling,z,w,.45,d);
    for(let j=0;j<d-1;j+=6){
      const v=z+d/2-j-1;
      block(hall?walnut:stone,x,base+ceiling-.56,v,w,.65,.55);
      for(const k of [-1,1]){
        const u=x+k*(w/2-1.1);
        block(hall?walnut:stone,u,base+ceiling/2,v,.54,ceiling,.54,true);
        for(const y of [.3,1,ceiling-1.2])block(y===1?M.brass:M.dark,u,base+y,v,.84,.25,.84);
        block(M.brass,u-k*.4,base+1.54,v,.55,.1,.55);
        block(M.flame,u-k*.55,base+1.78,v,.13,.36,.13);
        if(hall){
          block(M.cloth,u-k*.3,base+5.8,v,1.1,3.5,.09);
          block(M.saffron,u-k*.3,base+4.05,v,1.12,.18,.1)
        }
      }
    }
  }
  for(const [x,z,w,d] of [[-27,-40,12,1],[-23,-47,12,1],[-27,-54,12,1],[2,-62,1,6],[13,-59,1,6]]){
    block(stone,x,base+1.65,z,w,3.3,d,true);
    block(M.brass,x,base+2.9,z,w+.05,.12,d+.05);
  }
  for(let i=0;i<3;i++)block(M.flame,-31+i*.32,base+1.8,-46.37,.08,.7,.09);
  for(let j=0;j<8;j++)block(M.brass,44,base+.15,-140-j*2.6,.24,.12,.52);
  const water=EA($A(11.8,.08,26),M.water,40,base-.3,-149.5,g);
  water.castShadow=false;
  for(let k of [-1,1])for(let j=0;j<6;j++){
    const z=-297-j*5.6;
    block(walnut,40+k*16,base+4.3,z,5.8,.65,5.66);
    for(let l=0;l<11;l++)block(M.dark,40+k*13.3,base+5.2,z-l*.5,.1,1.55,.13);
    block(M.brass,40+k*13.3,base+6,z, .16,.08,5.7);
  }
  // Timber bays, scalloped brackets and a seven-course brass lotus set into
  // the audience hall floor. Static ornament is batched by finish.
  const bronze=Gc('#b57c3e',{roughness:.46,metalness:.69,emissive:'#20110a'});
  const burgundy=Gc('#571b18'),ebony=Gc('#291d20');
  const trims=new Map();
  const carve=(m,geo,x,y,z,angle=0)=>{
    if(!trims.has(m))trims.set(m,[]);
    trims.get(m).push(geo.rotateY(angle).translate(x,y,z))
  };
  for(let j=-3;j<=3;j++){
    const x=40+j*5.2;
    block(ebony,x,base+5,-327.65,4.97,9.8,.34);
    block(burgundy,x,base+5,-327.39,4.59,8.66,.21);
    for(const side of [-1,1]){
      const u=x+side*2.45;
      block(walnut,u,base+5,-327,.45,10,.8);
      for(const level of [.44,1.16,7.8,8.12,9.51])block(bronze,u,base+level,-327,.56,.11,1.02);
      for(let i=0;i<7;i++){
        block(i===1?bronze:walnut,u-side*(.16+i*.145),base+7.65+i*.25,-326.91,.53+i*.33,.27,1.25)
      }
      for(let row=0;row<4;row++)for(let col=0;col<4;col++){
        const yy=base+1.2+row*1.4;
        block(bronze,x+side*(.29+col*.53),yy,-327.24,.11,1.2,.21)
      }
    }
    for(let y=0;y<7;y++)block(walnut,x,base+.36+1.4*y,-327.1,5.23,.23,.35);
    for(let i=0;i<2;i++)carve(bronze,new ae(.65+i*.26,.045,6,24),x,base+6.7,-326.69);
  }
  for(const k of [-1,1])for(let i=0;i<6;i++){
    const x=40+12.8*k,z=-296-i*5.62;
    block(ebony,x,base+5,z,.49,10,.58);
    for(const dy of [.2,.45,1.36,3.7,5.1,7.4,8.4]){
      block(bronze,x,base+dy,z,.64,.1,.75);
      block(walnut,x,base+dy+.16,z,.74,.17,.87)
    }
    block(burgundy,x-k*.29,base+6.18,z-2.65,.13,4.72,2.98);
    for(const off of [-1.43,1.43])block(bronze,x-k*.37,base+6.18,z-2.65+off,.05,4.72,.08);
    for(let j=0;j<3;j++)block(bronze,x-k*.38,base+4.05+j*.14,z-2.65,.04,.055,2.86);
    block(M.brass,x-k*.36,base+1.72,z,.87,.12,.5);
    carve(M.flame,new ge(.075,.35,7),x-k*.65,base+1.97,z)
  }
  for(const d of [1.4,1.55,5.8,6.1,7.65,7.85,8.1])
    carve(bronze,new ae(d,.034,6,88).rotateX(Math.PI/2),40,base+.008,-310);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    carve(bronze,new ae(1,.02,5,22).scale(.49,1.94,1).rotateX(Math.PI/2),40+3.67*Math.sin(a),base+.019,-310+3.67*Math.cos(a),a);
    carve(burgundy,$A(.67,.015,.67),40+6.87*Math.sin(a),base+.014,-310+6.87*Math.cos(a),a+.785)
  }
  for(const [material,pieces] of trims)EA(ce(pieces),material,0,0,0,g);
  // Partition the galleries so looking at the lock no longer submits the
  // paving and wall geometry of every chamber behind the camera.
  const tmp=new Je(),tint=new gA();
  function instances(geo,mat,list,cast){
    const obj=new Xe(geo,mat,list.length);
    list.forEach(([x,y,z,w,h,d,yaw=0,shade=1],i)=>{
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.y=yaw;tmp.updateMatrix();
      obj.setMatrixAt(i,tmp.matrix);
      if(mat===tiles||shade!==1)obj.setColorAt(i,tint.setScalar(shade))
    });
    obj.castShadow=cast;obj.receiveShadow=true;g.add(obj);
  }
  const cube=$A(1,1,1);
  for(const [m,transforms] of boxes){
    const batches=new Map();
    for(const [i,part] of transforms.entries()){
      const key=transforms.length<150?0:Math.floor(part[2]/48);
      if(!batches.has(key))batches.set(key,[]);
      if(m===tiles)part.push(0,.72+.26*Math.pow(Math.sin(17*i),2));
      batches.get(key).push(part);
    }
    for(const list of batches.values())instances(cube,m,list,m!==tiles)
  }
  // Exposed basalt bedding where the underground river cut into the gallery.
  // Reuse the same irregular rock silhouette with varied scale and orientation.
  const basalt=stone.clone();basalt.color.set('#5d5855');basalt.roughness=.83;
  const rock=new bn(1,1),v=rock.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const f=1+.13*Math.sin(x*13+y*7+z*5);
    v.setXYZ(i,x*f,y*f,z*f)
  }
  rock.computeVertexNormals();
  const noise=i=>.5+.5*Math.sin(23.4*i+Math.sin(i*8.4)*2);
  for(const [cx,cz,w,d] of sections.slice(2,7)){
    const layers=[];
    for(const k of [-1,1])for(let row=0;row<8;row++){
      for(let i=0;i<d-2;i+=1.65){
        const n=i+row*11+k*53,z=cz+d/2-i-1;
        const edge=cx+k*w/2;
        if(through(edge+k*1.2,z))continue;
        const height=base+row*1.03-.83+noise(n)*.4;
        layers.push([edge,height,z,.66+.35*noise(n+4),.65+.44*noise(n+7),1.21+.4*noise(n+9),.35*noise(n),.61+.39*noise(n+8)]);
        if(row===7)layers.push([edge-k*(1+noise(n+5)*2),base+6.54,z,1.9,.37+noise(n+8)*.82,1.55,n,.66+.21*noise(n)])
      }
    }
    instances(rock,basalt,layers,false)
  }
  const lantern=new Pt('#ffa950',29,14,1.57);g.add(lantern);
  const altar=new vA();g.add(altar);altar.position.set(40,base,-321);
  for(let i=0;i<4;i++)EA(Mt(2.35-i*.26,2.5-i*.26,.29,16),i===3?M.brass:M.dark,0,.145+i*.29,0,altar);
  const crown=P.kalash(altar);crown.scale.setScalar(1.5);
  for(let j=0;j<3;j++){
    const ring=EA(new ae(1.85+j*.13,.043,8,60),j===1?M.flame:M.brass,0,3.3,0,altar);
    rings.push(ring);
  }
  const shaft=new Pt('#ff8222',65,24,1.6);shaft.position.set(0,4,1.2);altar.add(shaft);
  r.update=(t,dt)=>{
    const p=$.pos;
    lantern.position.set(p.x+1.35,p.y+2.8,p.z+.44);
    lantern.intensity=16+Math.sin(t*11);
    crown.visible=!P.save.carry&&!P.save.liberated;
    crown.position.y=P.save.victory?1.19:2.5+.18*Math.sin(t);
    crown.rotation.y=.26*t;
    rings.forEach((ring,j)=>{ring.rotation.set(t*.28+j,t*.47+j,0);ring.visible=!P.save.victory});
    water.position.y=base-.3+.02*Math.sin(t*2);
  };
  // The escape flight and the hall share a landing. Keep a separate layer
  // so the new stairs can cross over the cellar's original ceiling.
  const stairs=ft.stairs=yc('stairs',at);vm.push(stairs);ex.stairs=[20,-310,40,120];
  stairs.indoor=true;stairs.ambient=3.2;stairs.fog=.025;stairs.bounds=_h(37.8,42.2,-299,-210);
  const top=ft.hub.height(40,-212),count=158,rise=(top-base)/count;
  const flight=new Xe($A(5.3,.35,.53),M.floor,count);
  stairs.group.add(flight);
  stairs.height=(x,z)=>base+rise*Jn(Math.floor((z+292)*2),0,count);
  for(let i=0;i<count;i++){
    const z=-291.75+i*.5,y=stairs.height(40,z);
    flight.setMatrixAt(i,new GA().makeTranslation(40,y-.175,z))
  }
  EA($A(5.3,.4,8),M.floor,40,base-.2,-296,stairs.group);
  EA($A(5.3,.4,6),M.floor,40,top-.2,-211,stairs.group);
  for(const k of [-1,1]){
    const rail=EA($A(.45,11,97),stone,40+k*2.76,base+(top-base)*.5+1,-253,stairs.group);
    rail.rotation.x=-Math.atan2(top-base,79);
    for(let z=-291;z<-212;z+=8)Fs(stairs.group,40+k*2.22,stairs.height(40,z)+.7,z)
  }
  const skylight=new Pt('#ffdfa5',86,14,1.61);stairs.group.add(skylight);
  stairs.update=()=>skylight.position.copy($.pos).add(qt(0,2.3,1.55));
  return {
    returnFlight(){
      P.region=stairs;nw(stairs,vm);ft.hub.world.nature.sky.visible=true;
      P.view(Math.PI,.14)
    },
    enter(){
      P.under=true;P.region=r;Oe.stop();nw(r,vm);ft.hub.world.nature.sky.visible=false;
      P.calm=false;P.day=.45;P.stormNow=P.stormGoal=0;
    },
    exit(){
      P.under=false;P.region=ft.hub;nw(ft.hub,vm);ft.hub.world.nature.sky.visible=true;Oe.active=true;
    },
    base,altar,crown
  }
})();
