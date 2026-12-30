// Model coordinates are metres. +X east, +Z south. The two levels are
// intentionally distinct. XLVII gives the plan and XLIX the section.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { architecture as A, colliders, SHRINES as shrines, PLAT, bindTerrain } from '../src/world.js';
import { buildNature } from '../src/nature.js';
import { makeFlag } from '../src/surroundings.js';
import { eastGate } from '../src/east-gate.js';
import { sanctum } from '../src/sanctum.js';
import pillarFile from './pillar.glb';
import stoneFile from './materials/rock_face_03_diff_1k.jpg';
import grainFile from './materials/rock_face_03_nor_gl_1k.jpg';

// Scale from the south elevation, excluding the pole and the detached crown.
export const base = PLAT.h, towerRise = 15.1, stature = 1.70;
const floor = base+1.52, cx = .5, PI = Math.PI;
const {collide} = A;
export {shrines};
const landings = [], steps = [];
function block(B,x,z,w,d,y,h,m='stone') {
  B.box(m,w,h,d,x,y,z);
  collide(x,z,w,d,y,y+h);
}
function pad(B,x,z,w,d,y,top) {
  landings.push({x,z,w,d,top});
  let h = top-y;
  for (const [fraction,offset,m] of [[.15,.24,'dark'],[.09,.33,'light'],[.3,.09,'stone'],[.09,.21,'band'],[.23,.04,'stone'],[.07,.17,'dark'],[.07,.21,'paving']]) {
    B.box(m,w+offset,h*fraction,d+offset,x,y,z);
    y+=h*fraction;
  }
}
// a is the start of the descent, axis is the outward normal.
function stair(B,x,z,dx,dz,width,len,top,bottom,n) {
  const s={x,z,dx,dz,width,len,top,bottom,n};
  steps.push(s);
  for(let i=0;i<n;i++) {
    let t=(i+.5)*len/n;
    let h=top-(top-bottom)*i/n;
    const d=len/n, xx=x+dx*t, zz=z+dz*t;
    B.box('dark',dx?d:width,h-bottom-.055,dx?width:d,xx,bottom,zz);
    const joints=width>3?4:2;
    for(let j=0;j<joints;j++){
      const off=width*((j+.5)/joints-.5),w=width/joints-.009;
      B.box(j%2?'stone':'light',dx?d+.03:w,.068,dx?w:d+.03,xx+off*dz,h-.068,zz+off*dx);
    }
    for(const k of [-1,1]){
      const off=k*(width*.5+.14);
      block(B,xx+off*dz,zz+off*dx,dx?d:.28,dx?.28:d,bottom,h-bottom+.18);
      B.box('light',dx?d+.01:.32,.065,dx?.32:d+.01,xx+off*dz,h+.18,zz+off*dx);
    }
  }
}
export function level(x,z) {
  for(const s of steps) {
    const u=(x-s.x)*s.dx+(z-s.z)*s.dz;
    if(u>=0 && u<s.len && Math.abs((x-s.x)*s.dz+(z-s.z)*s.dx)<s.width*.5)
      return s.top-(s.top-s.bottom)*Math.floor(u/s.len*s.n)/s.n;
  }
  let y=.04;
  for(const r of landings)if(Math.abs(x-r.x)<=r.w/2 && Math.abs(z-r.z)<=r.d/2)y=Math.max(y,r.top);
  return y;
}
export function free(x,z,y,r=.235) {
  if(Math.hypot(x,z)>44 || Math.abs(level(x,z)-y)>.27)return false;
  return !colliders.some(c=>y+1.66>c.y1 && y+.22<c.y2 &&
    x>c.x1-r && x<c.x2+r && z>c.z1-r && z<c.z2+r);
}

async function columns(group,mat) {
  const model=await new GLTFLoader().parseAsync(pillarFile.buffer,'');
  const pieces={};
  model.scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry, p=g.attributes.position;
    const uv=new Float32Array(p.count*2);
    for (let i=0;i<p.count;i++) {
      uv[i*2]=(p.getX(i)+p.getZ(i))*.36;
      uv[i*2+1]=p.getY(i)*.36;
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    pieces[o.name]=g;
  });
  function place(g,x,z,rot=0){
    const o=new T.Mesh(g,mat);
    o.rotation.y=rot;
    o.position.set(x,floor,z);
    o.castShadow=o.receiveShadow=true;
    group.add(o);
  }
  // Large, shallow recesses occur above the lower wall panels.
  // Leave the west panel empty as recorded on page 37.
  for(const side of [-1,1]){
    const o=new T.Mesh(pieces[side<0?'Figure1':'Figure2'],mat);
    o.scale.set(2.45,2.28,1.72);
    o.rotation.y=side<0?PI:0;
    o.position.set(-9,floor-.20,side*3.78);
    o.castShadow=o.receiveShadow=true;group.add(o);
  }
  let j=0;
  for(const i of [-1,1])for(const k of [-1,1]){
    const x=cx+i*1.44,z=k*1.39;
    collide(x,z,.68,.68,floor,floor+2.9);
    let shaft=pieces.Shaft;
    if(i<0 && k<0){
      shaft=shaft.clone();
      const p=shaft.attributes.position;
      for(let q=0;q<p.count;q++){
        const y=p.getY(q);
        if(y>1.29 && y<1.5)p.setXYZ(q,p.getX(q)*.83,y,p.getZ(q)*.83);
      }
      shaft.computeVertexNormals();
    }
    place(shaft,x,z);
    for(let n=0;n<4;n++){
      place(pieces.Foliage,x,z,n*PI/2);
      place(pieces['Figure'+(j++%3)],x,z,n*PI/2);
    }
  }
}

function vault(B,x,z,y,r,height,rings) {
  // Corbelled octagon, overlapping scalloped courses and lotus pendant.
  for(let i=0;i<rings;i++){
    const t=i/rings, next=(i+1)/rings;
    const a=r*(1-.91*t*t), b=r*(1-.91*next*next), h=height/rings;
    const yy=y+t*height, seg=i?48:8;
    B.lathe(i%2?'dark':'stone',[[a+.17,0],[a,0],[a-.046,h*.16],[a,h*.26],[b,h*.78],[b-.035,h*.86],[b,h],[a+.17,h],[a+.17,0]],x,yy,z,seg,PI/8);
    B.lathe('band',[[a,.02],[a-.05,.01],[a-.076,.042],[a-.045,.074],[a,.08]],x,yy,z,48);
    const count=Math.ceil(a*23);
    for(let f=0;f<count;f++){
      const angle=2*PI*(f+.5*(i%2))/count;
      const g = new T.SphereGeometry(1,10,6);
      g.scale(PI*a/count*.79,.38*h,.046);
      B.add('light',g,x+Math.sin(angle)*(a+b)*.495,yy+h*.46,z+Math.cos(angle)*(a+b)*.495,angle,.18);
    }
  }
  B.cyl('stone',r*.3,r*.3,.1,x,y+height-.04,z,24);
  B.lathe('light',[[0,-.34],[.055,-.29],[.081,-.21],[.042,-.2],[.122,-.15],[.19,-.06],[.18,0]],x,y+height,z,20);
}
function roof(B){
  const low=floor+2.896;
  for(const k of [-1,1]){
    for(const dir of [0,1]){
      const slab=(m,len,dep,h,s,y)=>B.box(m,dir?dep:len,h,dir?len:dep,cx+(dir?s*k:0),y,dir?0:s*k);
      slab('carved',3.5,.39,.27,1.42,low);
      for(let i=0;i<4;i++)slab(i%2?'dark':'band',6.84-1.05*i,.64,.185,3.17-i*.49,low-.31+i*.148);
      slab('stone',10.6,4.14,.58,3.33,low+.32);
      for(let i=0;i<10;i++){
        const w=5.45-4.2*(i/10)**1.41, inner=1.3-.103*i;
        const y=low+.86+i*.394;
        // A sloping coping on each course, leaving the vault open underneath.
        const next=5.45-4.2*((i+1)/10)**1.41;
        const lip=new T.BoxGeometry(1,1,1), p=lip.attributes.position;
        for(let n=0;n<p.count;n++){
          const top=p.getY(n)>0, r=top?next:w+.09;
          const u=p.getX(n)*2*r,v=k*(p.getZ(n)*k>0?r:inner);
          p.setXYZ(n,dir?v:u,top?.397:0,dir?-u:v);
        }
        const flat=lip.toNonIndexed();flat.computeVertexNormals();
        B.add(i%3?'stone':'band',flat,cx,y,0);
        slab('light',2*w+.24,.27,.083,w-.015,y-.018);
        const count=Math.ceil(w/.82);
        for(let j=1-count;j<count;j++){
          if(Math.abs(j)<1)continue;
          const u=j*w/count;
          A.bell(B,cx+(dir?k*w:u),y+.045,dir?u:k*w,.16,.23);
        }
        if(!dir)for(let j=-1;j<=1;j+=2){
          A.bell(B,cx+j*(w-.1),y+.02,k*(w-.1),.31,.48);
        }
        if(i%2===0)A.gavaksha(B,cx+(dir?k*(w-.07):0),y+.09,dir?0:k*(w-.07),dir?k:0,dir?0:k,.31,.12);
      }
    }
    for(const j of [-1,1])B.box('dark',1.32,.27,.35,cx+k*1.01,low+.19,j*1.01,j*k*PI/4);
  }
  B.lathe('dark',[[1.23,0],[2,0],[2,.28],[1.23,.28],[1.23,0]],cx,low+.33,0,48);
  B.cyl('stone',1.1,1.32,.23,cx,low+4.8,0,16);
  B.cyl('light',.76,1,.25,cx,low+5.03,0,20);
  vault(B,cx,0,low+.305,1.32,2.77,10);
}
function hall(B) {
  pad(B,cx,0,10.34,10.34,base,floor);
  // The west opening is continuous with the vestibule.
  for(const k of [-1,1]){
    block(B,-3.84,2.34*k,2.08,2.26,floor,3.68);
    B.box('dark',.09,1.55,1.05,-2.78,floor+.71,k*2.22);
    A.doorway(B,-2.73,k*2.22,floor+.7,.81,1.14,1,false);
  }
  const axes=[[1,0],[0,1],[0,-1]];
  for(const [dx,dz] of axes){
    function box(m,w,h,d,a,y,u,solid=false) {
      const x=cx+dx*a+dz*u,z=dz*a+dx*u;
      B.box(m,dx?d:w,h,dx?w:d,x,floor+y,z);
      if(solid)collide(x,z,dx?d:w,dx?w:d,floor+y,floor+y+h);
    }
    for(const k of [-1,1]){
      box('stone',2.63,3.73,1.82,4.27,0,k*2.085,true);
      // Recessed corners and projecting exterior pilasters.
      for(let j=0;j<3;j++){
        const d=4.84-j*.37, off=3.36+j*.37;
        box('stone',.74,3.71,d-3,d*.5+1.5,0,k*off,true);
        for(const [y,h,m,o] of [[0,.21,'dark',.24],[.21,.18,'light',.2],[.39,.27,'carved',.12],[.66,.11,'light',.22],[.77,1.4,'flower',.14],[2.17,.14,'light',.22],[2.31,.38,'carved',.15],[2.69,.28,'band',.16],[2.97,.2,'light',.19],[3.17,.54,'stone',.13]])
          box(m,.71,h,o,d+o/2,y,k*off);
        for (const side of [-1,1])box('band',.065,1.41,.18,d+.12,.77,k*off+side*.31);
      }
      for(let t=0;t<3;t++)box(t===1?'panel':'light',.085,2.24+t*.12,.19,5.25,0,k*(.83+t*.12));
      // Open porches have seats, not full-height outer walls.
    }
    box('stone',1.63,1.51,1.82,4.27,2.22,0,true);
    box('carved',2.7,.42,.29,5.29,2.24,0);
    box('light',2.98,.1,.42,5.34,2.66,0);
    pad(B,cx+dx*6.48,dz*6.48,dx?2.79:4.65,dx?4.65:2.79,base,floor);
    stair(B,cx+dx*7.875,dz*7.875,dx,dz,2.23,2.07,floor,base,8);
    for (const k of [-1,1]){
      const x=cx+dx*7.39+dz*k*1.4,z=dz*7.39+dx*k*1.4;
      A.pillar(B,x,z,floor,2.96,.247);
      collide(x,z,.6,.6,floor,floor+2.96);
      box('stone',.52,.41,2.36,6.39,0,k*1.99,true);
      box('light',.67,.1,2.5,6.39,.41,k*1.99);
      box('carved',.27,.62,2.52,6.39,.51,k*2.14,true);
      box('light',.38,.11,2.64,6.39,1.13,k*2.14);
    }
    box('carved',5,.32,3.12,6.53,2.96,0);
    const px=cx+dx*6.53,pz=dz*6.53;
    vault(B,px,pz,floor+2.48,.97,.48,3);
    A.tierRoof(B,px,pz,floor+3.28,dx?3:4.76,dx?4.76:3,4);
  }
  roof(B);
}

function sanctuary(B,mats,group){
  const G = A.Builder(sanctum.mats(mats));
  sanctum.build(G,group,collide);
  G.finish(group);
  // Major courses track the height of the assembly hall eaves in XLVIII.
  const y=A.mouldings(B,-9,0,7.28,base,[[.31,.54],[.17,.28,'light'],[.70,.21,'dark'],[.13,.31,'band'],[.11,.39,'light'],[.10,.15]]);
  A.wall(B,-9,0,7.28,y,3.52,1,true);
  for(const [dx,dz] of [[-1,0],[0,1],[0,-1]]){
    const face=(m,w,h,out,off,up,d)=>B.box(m,dx?d:w,h,dx?w:d,-9+dx*out+dz*off,floor+up,dz*out+dx*off);
    face('dark',.84,.94,4.23,0,2.04,.13);
    for(const k of [-1,1]){
      const X=-9+dx*4.41+dz*.48*k,Z=dz*4.41+dx*.48*k;
      B.lathe('light',[[.16,0],[.17,.09],[.104,.14],[.081,.3],[.089,.71],[.144,.8],[.128,.86],[.17,.91],[.17,.97]],X,floor+2.05,Z,8,PI/8);
      face('band',.18,.95,4.24,k*.5,2.05,.29);
    }
    for(const [w,h,up,m,d] of [[1.34,.12,1.95,'light',.44],[1.4,.1,3,'band',.5],[1.53,.09,3.1,'light',.65],[1.12,.12,3.19,'dark',.36],[.82,.14,3.31,'band',.29]])
      face(m,w,h,4.28,0,up,d);
  }
  A.makara(B,-9,floor+.2,-4.2);
  const eave=A.mouldings(B,-9,0,7.28,y+3.52,[[.14,.24,'band'],[.18,.5,'light'],[.16,.17,'dark']]);
  const top=A.shikhara(B,-9,0,eave,8.05,base+towerRise-eave,15,5,true);
  B.cyl('dark',.026,.04,2.03,-9,top,0,12);
  const flag=makeFlag(1.18,.68);
  flag.mesh.position.set(-9,top+1.59,0);
  group.add(flag.mesh);
  for(const k of [-1,1]){
    B.box('stone',3.12,5.25,1.33,-4.39,base,k*1.88);
    for(const [h,d,m] of [[0,.32,'light'],[.26,.54,'dark'],[.8,.42,'carved'],[1.22,1.96,'flower'],[3.18,.33,'carved'],[3.51,.12,'light'],[3.63,.45,'band'],[4.08,.32,'light']])
      B.box(m,2.05,d,.23,-4.89,base+h,2.57*k);
    B.box('stone',1.94,2.5,1.43,-5.39,floor+3.74,k*.85);
    A.doorway(B,-4.43,k*.64,floor+3.78,.55,1.28,1,false);
  }
  B.box('stone',2.3,1.52,2.49,-4,base,0);
  B.box('stone',2.3,.72,2.49,-4,floor+3.12,0);
  landings.push({x:-6.94,z:0,w:8.32,d:2.5,top:floor});
  A.tierRoof(B,-5.42,0,floor+6.22,2.04,3.34,3);
  sanctum.front(B);
  A.doorway(B,-2.73,0,floor,1.52,2.39,1,true);
  return flag;
}

// Two flights and a covered passage on the south approach.
function gateway(B){
  const x=1.5,z=34,h=1.06;
  pad(B,x,z,9.24,4.7,.04,h);
  for(const k of [-1,1]){
    stair(B,x,z+2.35*k,0,k,2.65,1.8,h,.04,5);
    block(B,x+2.68*k,z,3.73,3.36,h,2.93);
    for(const j of [-1,1]){
      const pz=z+j*2.02;
      A.pillar(B,x+k*1.33,pz,h,2.92,.28);
      collide(x+k*1.33,pz,.58,.58,h,h+2.92);
      for(let i=0;i<4;i++){
        const px=x+k*(1.83+i*.76);
        for(const [y,b,d,m] of [[0,.34,.27,'light'],[.34,.24,.38,'band'],[.58,.25,.33,'dark'],[.83,1.08,.21,'flower'],[1.91,.19,.28,'band'],[2.1,.59,.24,'stone'],[2.69,.21,.4,'light']])
          B.box(m,.74,b,d,px,h+y,z+j*(1.67+d*.48));
      }
      for(let i=0;i<3;i++)B.box(i===1?'band':'light',.12,2.47,.23,x+k*(.86+.14*i),h,z+j*1.74);
    }
  }
  B.box('carved',1.68,.54,3.44,x,h+2.39,z);
  B.box('stone',9.36,.21,4.04,x,h+2.89,z);
  B.box('stone',3.94,.31,5.34,x,h+2.92,z);
  for(let i=-4;i<=4;i++)B.box('dark',.96,.11+.12*Math.cos(i*7.9)**2,3.97,x+i*.97,h+3.1,z);
}

function nandi(B){
  const deck=base+.89;
  pad(B,14.72,0,4.5,4.58,base,deck);
  stair(B,16.97,0,1,0,2,1.05,deck,base,5);
  stair(B,12.47,0,-1,0,2,1.05,deck,base,5);
  for(const k of [-1,1])for(const j of [-1,1]){
    const x=14.72+k*1.58,z=j*1.54;
    A.pillar(B,x,z,deck,2.86,.249);
    collide(x,z,.65,.65,deck,deck+2.88);
  }
  B.box('carved',4.82,.29,4.82,14.72,deck+2.86,0);
  vault(B,14.72,0,deck+2.56,1.32,.3,3);
  A.tierRoof(B,14.72,0,deck+3.15,4.64,4.64,4);
  sanctum.nandi(B,14.72,deck,0);
  collide(14.72,0,3.1,1.9,deck,deck+3.02);
}

async function finishStone(mats) {
  const loader=new T.TextureLoader();
  const [albedo,normal]=await Promise.all([stoneFile,grainFile].map(url=>loader.loadAsync(url)));
  for(const t of [albedo,normal]){
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=4;
  }
  albedo.colorSpace=T.SRGBColorSpace;
  // Keep the mapped courses, add fine stone variation at a consistent world scale.
  for(const name of ['stone','dark','light','band','panel','flower','paving','gava','carved']){
    const m=mats[name], weather=m.onBeforeCompile;
    m.customProgramCacheKey=()=> 'tourStone';
    m.onBeforeCompile=(s,r)=>{
      weather(s,r);
      s.uniforms.grain={value:albedo}; s.uniforms.grainN={value:normal};
      s.fragmentShader='uniform sampler2D grain,grainN;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 stoneUV = (abs(vWNor.y)>.67 ? vWPos.xz : vec2(vWPos.x+vWPos.z,vWPos.y))*.48;
        vec3 grit=texture2D(grain,stoneUV).rgb;
        diffuseColor.rgb *= clamp(.54+grit*2.55,.55,1.65);
        float room = 1.-smoothstep(3.45,5.5,max(abs(vWPos.x-.5),abs(vWPos.z)));
        diffuseColor.rgb *= 1.-.47*room*(1.-smoothstep(6.22,7.0,vWPos.y));
        float staining = smoothstep(.12,.58,grit.r);
        diffuseColor.rgb *= mix(vec3(.88,.85,.81), vec3(1.13,1.1,1.08), staining);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 pit = texture2D(grainN, stoneUV).xy*2.-1.;
        vec3 delta = abs(vWNor.y)>.67 ? vec3(pit.x,0.,pit.y) :
          (abs(vWNor.x)>.67 ? vec3(0.,pit.y,pit.x) : vec3(pit,0.));
        normal=normalize(normal+mat3(viewMatrix)*delta*.35);
      `);
    };
  }
  return new T.MeshStandardMaterial({color:'#aea192',map:albedo,normalMap:normal,normalScale:new T.Vector2(.24,.24),roughness:.88});
}

export async function construct(scene) {
  const world = makeTemple(scene);
  await world.ready;
  return world;
}
export function makeTemple(scene,game=false,period=false) {
  bindTerrain(level);
  const mats=A.masonry(), B=A.Builder(mats), group=new T.Group();
  scene.add(group);
  for(const [name,m] of Object.entries(mats))m.name=name;
  const stone=finishStone(mats);
  sanctum.init(shrines,base);
  B.box('paving',46,.04,36,0,0,0);
  pad(B,0,0,38.1,28.96,0,base);
  for(const k of [-1,1]) {
    stair(B,.5,k*14.48,0,k,4.4,2.48,base,.04,8);
    stair(B,k*19.05,0,k,0,4,2.48,base,.04,8);
  }
  eastGate(B,A,collide,stair,pad);
  gateway(B);
  const flag=sanctuary(B,mats,group);
  hall(B);nandi(B);
  // The comparison camera shows an unobstructed south elevation.
  // The corner towers occupy the foreground and are omitted from that view.
  const corners=new T.Group(), small=A.Builder(mats);
  corners.name='Corner shrines';
  group.add(corners);
  for(const {x,z} of shrines) {
    const f=-Math.sign(x);
    A.smallShrine(small,x,z,f,base);
    landings.push({x:x-f*.52,z,w:2.7,d:1.56,top:base+.88});
    pad(small,x+f*1.66,z,1.74,3.12,base,base+.88);
    stair(small,x+f*2.53,z,f,0,1.4,1.42,base+.88,base,5);
  }
  B.finish(group);small.finish(corners);
  const outdoors=new T.Group();
  scene.add(outdoors);
  const nature=buildNature(scene,outdoors,collide,(x,z)=>Math.abs(x)<23.6 && Math.abs(z)<18.6,true,game,period);
  nature.sky.visible=game;
  const ready=Promise.all([stone.then(m=>columns(group,m)),sanctum.ready]);
  const topY=base+towerRise;
  const kalash=new T.Group(), roof=new T.Group();
  if(game){
    group.add(kalash,roof);
    kalash.position.set(-9,topY-.1,0);
    kalash.visible=false;
    flag.mesh.position.y+=1.11;
    const pole=new T.Mesh(new T.CylinderGeometry(.023,.029,1.32,10),mats.dark);
    pole.position.set(-9,topY+2.57,0);
    group.add(pole);
    const fill=new T.PointLight('#ffd6a2',6,7,1.7);
    fill.position.set(.5,6.14,0);group.add(fill);
  }
  return {group,nature,ready,topY,kalash,roof,light:nature.light,update(t,dt,comparing=false){corners.visible=outdoors.visible=!comparing;nature.update(t);sanctum.update(t,dt);flag.update(t)}};
}
