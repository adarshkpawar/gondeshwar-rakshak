// The village and rock-cut path belong to the fictional story. Units are metres.
// Preserve a continuous, walkable sightline from the southern gate to the cave.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bucket, canvas, texture } from './util.js';
import { rough, ashlar, paving } from './textures.js';

export const CAVE = { x: 1.5, z: 76 };
export const MOUTH = { x: 1.5, z: 66 };
export const SQUARE = { x: 1.5, z: 54 };
const PI = Math.PI;
const col = c => new T.Color(c);
const point = (x,y,z) => new T.Vector3(x,y,z);
const surface = extra => new T.MeshStandardMaterial({vertexColors:true, roughness:.9,...extra});

// Curved terracotta pans alternating with cap tiles, staggered overlap and a
// normal map derived from the same profile. Map one sheet per 2 m of roof.
function tiles() {
  const n=256, c=canvas(n), normal=canvas(n);
  const g=c.getContext('2d'), h=normal.getContext('2d');
  const p=g.createImageData(n,n), q=h.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4, a=PI*x/8, row=y%32;
    const v=155+26*Math.cos(a)+18*Math.sin(13*(x>>4)+25*(y>>5))+Math.random()*15;
    const shadow=row<2?.45:row===31?1.14:1;
    p.data.set([v*shadow,v*.51*shadow,v*.33*shadow,255],i);
    q.data.set([128+74*Math.sin(a),row<2?209:row===31?72:119,229,255],i);
  }
  g.putImageData(p,0,0);h.putImageData(q,0,0);
  return {map:texture(c),normalMap:texture(normal,true,false)};
}

export function buildVillage(scene,collide){
  const village=new T.Group();
  village.name='सिन्नर • बाजारपेठ आणि गुहा';
  scene.add(village);
  // Keep the plan stable across different foliage / detail settings.
  let seed=941;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const range=(a,b)=>a+(b-a)*rand();
  const choose=arr=>arr[Math.floor(rand()*arr.length)];
  const stone=surface(ashlar('#bdb3aa',5)), lime=surface(rough('#e7dfd7'));
  const floor=surface(paving('#aba293')), roof=surface(tiles());
  const rock=surface({...rough('#aaa39f'),flatShading:true});
  const trim=surface({roughness:.72}), bronze=surface({roughness:.38,metalness:.59});
  const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const darkWood='#38251d', wood='#724529', brass='#c38b45', mortar='#776d63';
  const B=bucket(), lamps=[];
  const box=(m,c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{
    const geo=new T.BoxGeometry(w,h,d), uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++){
      const face=Math.floor(j/8);
      uv.setXY(j,uv.getX(j)*(face===0?d:w)/3,uv.getY(j)*(face===1?d:h)/3);
    }
    B.add(m,geo,x,y+h*.5,z,ry,rx,rz,col(c));
  };
  const post=(m,c,x,y,z,rt,rb,h,n=10)=>B.cyl(m,rt,rb,h,x,y,z,n,0,col(c));
  function pole(a,b,r,c=wood,m=trim){
    const vec=b.clone().sub(a);
    const g=new T.CylinderGeometry(r,r,vec.length(),7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(point(0,1,0),vec.normalize()));
    B.add(m,g,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,0,0,0,col(c));
  }
  function ring(m,c,x,y,z,r,t,ry=0,rx=0){
    B.add(m,new T.TorusGeometry(r,t,6,28),x,y,z,ry,rx,0,col(c));
  }
  function lamp(x,y,z){
    post(bronze,brass,x,y-.16,z,.12,.085,.04);
    post(light,'#ffcc68',x,y-.12,z,.095,.095,.22,8);
    post(bronze,brass,x,y+.1,z,.038,.155,.12);
    for(const s of [-1,1])for(const k of [-1,1])
      post(trim,darkWood,x+s*.065,y-.12,z+k*.065,.01,.01,.23,5);
    lamps.push(point(x,y,z));
  }

  // Timber facades, limewash, basalt plinths, enclosed upper galleries.
  function house(x,z,angle,w,d,upper){
    const north=Math.round(Math.sin(angle)), east=Math.round(Math.cos(angle));
    const loc=(u,v)=>[x+u*east+v*north,z-u*north+v*east];
    const part=(m,c,u,y,v,a,b,e)=>{
      const [px,pz]=loc(u,v);
      box(m,c,px,y,pz,a,b,e,angle);
    };
    const v=d/2, h=upper?5.55:range(2.85,3.5);
    const tint=choose(['#e2b784','#f2e1c2','#9abbb5','#c7bba6','#bb8060','#e2d4a1']);
    const paint=choose(['#306160','#694631','#5e281d','#365369','#51634d']);
    collide(x,z,north?d:w,north?w:d,0,h+.4);
    part(stone,mortar,0,0,0,w+.17,.51,d+.18);
    part(lime,tint,0,.5,0,w,h-.5,d);
    for(const i of [-1,1]){
      part(trim,darkWood,i*(w/2-.03),.47,v,.15,h-.47,.14);
      part(trim,paint,0,.5,i*v,w,.16,.09);
    }
    // A deeply recessed door with twin shutter leaves, drop rings and studs.
    part(trim,darkWood,0,.39,v+.05,1.69,2.2,.15);
    part(trim,wood,0,2.54,v+.09,1.9,.12,.24);
    for(let i=0;i<8;i++)part(trim,paint,(i-3.5)*.175,.45,v+.14,.164,1.97,.045);
    for(const k of [-1,1]){
      for(const b of [.63,1.72,2.23])part(trim,darkWood,k*.36,b,v+.18,.67,.068,.03);
      const [px,pz]=loc(k*.14,v+.23);
      ring(bronze,brass,px,1.35,pz,.06,.013,angle);
    }
    for(let i=0;i<2;i++)part(stone,mortar,0,.19*i,v+.4-i*.16,1.95,.19,.88-i*.25);
    const [sx,sz]=loc(0,v+.34);
    collide(sx,sz,north ? .8 : 1.96,north ? 1.96 : .8,0,.38);
    const shutter=(u,y)=>{
      part(trim,darkWood,u,y,v+.04,1.13,1.16,.15);
      part(trim,'#171817',u,y+.105,v+.124,.91,.92,.025);
      for(let j=-2;j<=2;j++)part(trim,wood,u+j*.17,y+.08,v+.145,.039,.97,.04);
      for(const b of [0,1.16])part(trim,paint,u,y+b,v+.12,1.28,.094,.25);
    };
    for(const s of [-1,1])shutter(s*w*.307,1.2);
    if(upper){
      part(trim,darkWood,0,2.86,v+.4,w,.22,1.05);
      for(const b of [3.18,4.01])part(trim,wood,0,b,v+.88,w,.078,.11);
      for(let j=0;j<=24;j++)part(trim,paint,w*(j/24-.5),3,v+.88,.058,1.06,.065);
      for(const s of [-1,1]){
        shutter(s*w*.29,3.48);
        for(const i of [.47,.16]){
          part(trim,darkWood,s*w*i,.04,v+.87,.13,h-.04,.13);
          const [px,pz]=loc(s*w*i,v+.87);
          collide(px,pz,.15,.15,0,h);
          post(stone,mortar,px,0,pz,.15,.18,.35,8);
          for(const y of [.4,2.63,4.98])post(trim,wood,px,y,pz,.113,.134,.09,8);
        }
      }
      part(trim,paint,0,3.14,v+.08,1.39,2.02,.12);
    }
    const rise=range(.92,1.47), reach=v+(upper?1.38:.77);
    const slant=Math.atan2(rise,reach), span=Math.hypot(reach,rise);
    for(const k of [-1,1]){
      const [px,pz]=loc(0,k*reach*.5);
      const g=new T.BoxGeometry(w+.91,.155,span);
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(w+.91)/2,uv.getY(i)*span/2);
      g.rotateX(k*slant);
      B.add(roof,g,px,h+rise*.5,pz,angle,0,0,col('#e8d4c6'));
      part(trim,darkWood,0,h-.12,k*(reach-.1),w+.87,.15,.11);
    }
    // A triangular prism closes the gables under both pitched roofs.
    const gable=new T.CylinderGeometry(1,1,w,3);
    gable.rotateZ(PI/2).rotateX(-PI/2).scale(1,rise/1.5,v/.866);
    B.add(lime,gable,x,h+rise/3,z,angle,0,0,col(tint));
    const [ax,az]=loc(-w*.5-.51,0),[bx,bz]=loc(w*.5+.51,0);
    pole(point(ax,h+rise,az),point(bx,h+rise,bz),.14,'#984836');
    const [lx,lz]=loc(.97,v+.29);
    lamp(lx,2.09,lz);
    part(bronze,brass,.97,2.27,v+.14,.034,.046,.39);
    // Lime and vermilion doorstep decorations along the main bazaar.
    if(Math.abs(x-1.5)<12){
      const [cx,cz]=loc(0,v+1.6);
      const ink='#fff0ca';
      for(const r of [.22,.49])ring(trim,ink,cx,.038,cz,r,.012,0,PI/2);
      post(trim,'#b9441c',cx,.034,cz,.16,.16,.009,20);
      for(let j=0;j<8;j++){
        const a=PI*j/4;
        ring(trim,ink,cx+.3*Math.cos(a),.038,cz+.3*Math.sin(a),.128,.012,0,PI/2);
        post(trim,ink,cx+.58*Math.cos(a),.034,cz+.58*Math.sin(a),.028,.028,.009);
      }
    }
  }

  box(floor,'#d8b996',1.5,-.06,53.5,7,.094,23.8);
  for(const s of [-1,1]){
    box(floor,'#c7a684',1.5+5.5*s,-.06,52,4,.094,22);
    box(stone,'#887a65',1.5+3.5*s,-.03,53.5,.26,.066,23.8);
  }
  box(floor,'#bcae99',1.5,-.04,54,62,.076,6.3);
  for(const s of [-1,1]){
    for(const [z,w,up] of [[44,7.1,true],[51,5.8,false],[59,7.4,true]])
      house(1.5+s*10.9,z,-s*PI/2,w,6.3,up);
    for(const x of [20.2,29.5]){
      house(1.5+s*x,45,0,range(6.8,8),6.1,rand()<.5);
      house(1.5+s*x,63,PI,range(6.5,8.2),6.9,rand()<.6);
    }
    for(const z of [47,56,65])house(1.5+s*36.8,z,-s*PI/2,6.7,5,rand()<.5);
    for(let j=0;j<3;j++)house(1.5+s*(14+j*7.35),72.5,PI,6.3,5.8,false);
  }

  function trident(x,y,z,m=light){
    const line=(a,b,c,d)=>pole(point(x+a,y+b,z),point(x+c,y+d,z),.029,'#ffba51',m);
    line(0,-.62,0,.55);
    for(const k of [-1,1]){
      line(0,-.07,k*.28,.1);line(k*.28,.1,k*.28,.35);
      for(const i of [-1,1]){
        line(0,.55,i*.071,.39);
        line(k*.28,.35,k*.28+i*.055,.24);
      }
    }
  }
  function well(x,z){
    for(let i=0;i<4;i++)
      post(stone,mortar,x,i*.25,z,i===3?1.42:1.27,i===0?1.51:1.25,.25,20);
    post(trim,'#15191f',x,.997,z,1.14,1.14,.02,22);
    for(const s of [-1,1])box(trim,wood,x+s*1.26,.6,z,.15,2.8,.17);
    box(trim,darkWood,x,3.28,z,3.23,.19,.24);
    ring(trim,wood,x,3.06,z,.23,.05);
    post(trim,'#c6a472',x,1,z,.016,.016,2.23);
    trident(x,1.93,z-.26);
    collide(x,z,2.82,2.82,0,1.02);
    for(const s of [-1,1])collide(x+s*1.26,z,.18,.19,0,3.4);
  }
  well(-15,54);

  // Empty stalls, shaded baskets of produce and a handcart.
  function stall(x,z,tint){
    for(const i of [-1,1])for(const k of [-1,1]){
      post(trim,wood,x+i*.74,0,z+k*1.49,.048,.07,2.68);
      box(trim,darkWood,x+i*.56,0,z+k*1.26,.088,.9,.088);
    }
    box(trim,wood,x,.84,z,1.38,.097,2.91);
    for(let n=0;n<9;n++){
      const c=n%2?tint:'#cba777', v=z+(n-4)*.38;
      box(lime,c,x,2.54,v,2.08,.06,.382,0,0,.12);
      for(const k of [-1,1])box(lime,c,x+k*1.02,2.27+k*.12,v,.037,.31,.382);
    }
    for(let i=0;i<3;i++){
      const v=z+.92*(i-1), fruit=['#e49733','#a93c32','#7b8e3c'][i];
      post(trim,'#9e6933',x,.93,v,.412,.32,.15,16);
      for(let j=0;j<3;j++)ring(trim,'#deb175',x,.953+j*.058,v,.345+.03*j,.013,0,PI/2);
      for(let j=0;j<20;j++){
        const a=2.4*j,r=.075*Math.sqrt(j);
        B.add(trim,new T.IcosahedronGeometry(.079,0),x+r*Math.sin(a),1.2-r*.33,v+r*Math.cos(a),a,.4,0,col(fruit).multiplyScalar(range(.74,1.13)));
      }
    }
    lamp(x,2.08,z+1.48);
    collide(x,z,1.5,3.04,0,2.61);
  }
  for(const k of [-1,1]){
    stall(1.5+k*5.1,47.6,'#8e3229');
    stall(1.5+k*5.1,57.7,'#295e64');
  }
  function cart(x,z){
    for(const k of [-1,1]){
      const px=x+k*.79;
      ring(trim,wood,px,.67,z,.6,.074,PI/2);
      ring(bronze,'#62524c',px,.67,z,.667,.022,PI/2);
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        pole(point(px,.67,z),point(px,.67+.6*Math.sin(a),z+.6*Math.cos(a)),.027);
      }
      for(let j=0;j<3;j++)box(trim,wood,x+.618*k,.9+j*.156,z,.056,.13,2.05);
      box(trim,darkWood,x+.5*k,.394,z-1,.09,.11,3.7,0,-.133);
    }
    pole(point(x-.97,.67,z),point(x+.97,.67,z),.12,darkWood);
    box(trim,wood,x,.76,z,1.35,.13,2.14);
    for(const s of [-1,1])for(const k of [-1,1]){
      const sack=new T.SphereGeometry(1,10,7);
      sack.scale(.283,.368,.317);
      B.add(lime,sack,x+.29*k,1.16,z+s*.37,0,0,k*.21,col('#b69a75'));
      post(trim,'#665033',x+.25*k,1.47,z+s*.37,.052,.064,.05);
    }
    collide(x,z-.26,1.82,3.02,0,1.58);
  }
  cart(18,54);
  cart(-4.6,41.1);

  // Catenary garlands at the market thresholds and crossroads.
  for(const z of [44,52,60]){
    const pos=i=>point(1.5+.5*i,3.63+.0033*i*i,z);
    for(const s of [-1,1]){
      post(trim,wood,1.5+s*7,0,z,.06,.093,4.38);
      collide(1.5+s*7,z,.16,.16,0,4.38);
    }
    for(let i=-14;i<14;i++){
      const a=pos(i), b=pos(i+1);
      pole(a,b,.014,darkWood);
      const tri=new T.ConeGeometry(.205,.35,3);tri.rotateX(PI);
      B.add(trim,tri,a.x+.25,(a.y+b.y)/2-.14,z,i*.16,.13,0,col(choose(['#da7638','#e9a829','#a63726','#376050'])));
    }
    const a=pos(0);
    pole(a,point(a.x,3.33,z),.019,darkWood);
    lamp(a.x,3.16,z);
  }

  // Batch the interior separately so it culls when looking back at the village.
  B.finish(village,mergeGeometries);
  // Layered basalt around an open central tunnel. Solid backing avoids
  // pinholes in the roof. Keep the arch and entrance behind the six-metre lane.
  const centre=MOUTH.x;
  function basalt(x,y,z,w,h,d){
    const g=new T.DodecahedronGeometry(1,1), p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),s=p.getZ(i);
      const k=1+.117*Math.sin(7.1*u+4.43*s+v*2);
      p.setXYZ(i,w*u*k,h*v*k,d*s*k);
    }
    g.computeVertexNormals();
    B.add(rock,g,x,y,z,range(-.25,.25),range(-.12,.12),range(-.14,.14),col(choose(['#70675d','#6d6d69','#544f4e','#82796f','#57585a'])));
  }
  for(const k of [-1,1]){
    const cx=centre+5.55*k;
    box(rock,'#473f3a',cx,-.03,73,5.05,5.5,13.4);
    collide(cx,73,5.9,13.85,0,11);
    for(let j=0;j<=5;j++){
      const z=67+2.35*j;
      for(let i=0;i<4;i++){
        const gy=.1+i*1.45;
        basalt(centre+k*(4.43-.06*i),gy,z,range(1.42,1.82),range(.94,1.58),range(1.58,2.53));
        basalt(centre+k*(7.17-.2*i),gy,z,range(1.8,2.63),range(1.02,1.64),range(1.62,2.25));
      }
    }
    for(let j=0;j<44;j++){
      const x=centre+k*range(2.22,2.75), z=range(65.8,78.3), size=range(.06,.34);
      basalt(x,.04,z,size,.7*size,size*1.29);
    }
  }
  box(rock,'#544a43',centre,4.83,73,7,2.35,13.42);
  box(rock,'#3e3531',centre,.01,80.62,7,6.43,3.31);
  collide(centre,80.62,7,3.62,0,10);
  collide(centre,73,6,14,4.31,10);
  for(let i=0;i<6;i++){
    basalt(centre,5.8,67.6+i*2.14,4.26,1.72,2.41);
    for(let j=-2;j<=2;j++)basalt(centre+j*3.7,6.1-Math.abs(j)*.81,68+i*2.35,2.9,range(1.66,3.46),range(2,3.11));
  }
  for(let i=0;i<23;i++){
    const h=range(.4,1.28);
    post(rock,'#7c7266',centre+range(-2.68,2.68),4.88-h,range(66,78.8),.28,.021,h);
  }
  box(floor,'#776756',centre,-.08,72.27,5.86,.118,13.84);
  for(const z of [65.68,70.5,76.8]){
    for(const k of [-1,1]){
      const px=centre+2.48*k;
      post(stone,mortar,px,.01,z,.32,.4,3.47,8);
      for(const y of [.05,.38,2.98,3.3])post(stone,'#968776',px,y,z,.45,.47,.17,8);
      const a=point(px,1.07,z),b=point(px-k*.28,1.82,z);
      pole(a,b,.058,darkWood);
      lamp(b.x,1.84,z);
      collide(px,z,.73,.78,0,4.71);
    }
    box(rock,'#4e443b',centre,4.21,z,5.64,.73,.75);
    box(stone,mortar,centre,3.44,z,5.63,.54,.77);
    box(stone,'#978b78',centre,3.98,z,5.83,.23,.92);
    for(let j=-6;j<=6;j++)box(bronze,brass,centre+j*.39,3.617,z-.42,.177,.177,.057,0,0,PI/4);
  }
  post(stone,'#85776a',centre,.037,76,1.59,1.63,.003,32);
  ring(bronze,brass,centre,.048,76,1.46,.026,0,PI/2);
  for(const r of [.85,1.24,1.61])ring(bronze,brass,centre,1.92,78.88,r,.074);
  for(let j=0;j<16;j++){
    const a=PI*j/8;
    box(bronze,'#b7834a',centre+1.39*Math.sin(a),1.82+1.39*Math.cos(a),78.85,.16,.21,.1,0,0,-a+PI/4);
  }
  trident(centre,1.92,78.76);
  B.finish(village,mergeGeometries);

  // Share one local source among lanterns. Warm spill follows the nearest pool
  // of light without adding a new shader permutation for every house.
  const spill=new T.PointLight('#ff9d48',0,9,1.62);
  const entrance=new T.PointLight('#ff8c37',13,12,1.74);
  entrance.position.set(centre,2.6,68.85);
  village.add(spill,entrance);
  const halo=canvas(64), ctx=halo.getContext('2d');
  const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#ffce80');gradient.addColorStop(.19,'#ff932f66');gradient.addColorStop(1,'#ff822400');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const glow=new T.SpriteMaterial({map:texture(halo,false),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const sprites=lamps.map(at=>{
    const s=new T.Sprite(glow);
    s.scale.setScalar(1.16);s.position.copy(at);village.add(s);
    return s;
  });
  let active=null, previousTime=0, transition=0;
  return {
    update(t,playerPos){
      if(!playerPos)return;
      const dt=Math.max(0,t-previousTime);
      previousTime=t;
      let nearest=Infinity,which=0;
      for(let i=0;i<lamps.length;i++){
        const d=lamps[i].distanceToSquared(playerPos);
        sprites[i].visible=d<34*34;
        if(d<nearest){nearest=d;which=i;}
      }
      if(!active||active.distanceToSquared(playerPos)>nearest+1.7){
        active=lamps[which];
        spill.position.copy(active);
        spill.position.y-=.21;
        transition=0;
      }
      transition=Math.min(1,transition+dt*4);
      spill.intensity=transition*Math.max(0,1-nearest/105)*(13+.57*Math.sin(t*5)+.35*Math.sin(t*19));
      entrance.intensity=14+.56*Math.sin(t*7.6);
      glow.opacity=.78+.07*Math.sin(t*5.1);
    }
  };
}
