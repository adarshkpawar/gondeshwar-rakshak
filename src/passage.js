// Fictional side quests. The ascent is a separate traversal mode: the rooms
// directly below it must keep their own walkable surfaces and collision planes.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {sfx,footfall} from './audio.js';
import {prop} from './props.js';
import {CAVE} from './village.js';

const V=(...v)=>new T.Vector3(...v);
const foot=V(-14.38,1.8,0), roof=V(-10.32,16.92,0);
const path=new T.CatmullRomCurve3([foot,V(-14.38,7.4,0),V(-13.84,9.7,0),V(-12.66,14,0),V(-11.58,16.87,0),roof]);
const top=path.getLength();
const $=id=>document.getElementById(id);
function makeLadder(scene){
  const g=new T.Group(), wood=[],brass=[];
  function rod(a,b,r,list){
    const d=b.clone().sub(a),m=a.clone().lerp(b,.5);
    const geo=new T.CylinderGeometry(r,r,d.length()+.014,10);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
    geo.translate(m.x,m.y,m.z);list.push(geo);
  }
  const last=35;
  for(let i=0;i<=last;i++){
    const p=path.getPointAt(.883*i/last).add(V(.33,0,0));
    rod(p.clone().add(V(0,0,-.46)),p.clone().add(V(0,0,.46)),.039,wood);
    for(const k of [-1,1]){
      const q=p.clone().add(V(0,0,k*.38));
      if(i)rod(q,path.getPointAt(.883*(i-1)/last).add(V(.33,0,k*.38)),.051,wood);
      if(i%4===0)rod(q,q.clone().add(V(.75,0,0)),.054,brass);
      rod(q.clone().add(V(0,-.04,0)),q.clone().add(V(0,.04,0)),.066,brass);
    }
  }
  const lip=new T.BoxGeometry(1.95,.14,1.22);lip.translate(-11.22,16.81,0);wood.push(lip);
  for(const [parts,color,metalness] of [[wood,'#835234',.04],[brass,'#c79b50',.64]]){
    const m=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({color,metalness,roughness:.63}));
    m.castShadow=m.receiveShadow=true;g.add(m);
  }
  scene.add(g);return g;
}

export function passage(scene,P,toast,reward,arrive){
  const ladder=makeLadder(scene);
  const rune=new T.Mesh(new T.TorusGeometry(.29,.021,7,48),new T.MeshBasicMaterial({color:'#ffbf51'}));
  rune.rotation.y=Math.PI/2;rune.position.set(-13.69,3.04,0);scene.add(rune);
  const iris=new T.Mesh(new T.RingGeometry(.44,.5,48),rune.material);
  iris.rotation.x=-Math.PI/2;iris.position.set(-9.7,16.93,0);scene.add(iris);
  const bells=[[.12,69.2],[2.9,72.45],[.14,75.6]].map(([x,z],i)=>{
    const root=prop('ghanta');root.position.set(x,2.06,z);scene.add(root);
    const mark=rune.clone();mark.rotation.set(0,0,0);mark.position.set(x,1.62,z);scene.add(mark);
    const stand=new T.Mesh(new T.CylinderGeometry(.045,.063,2.16,9),new T.MeshStandardMaterial({color:'#735237'}));
    stand.position.set(x,1.12,z+.26);scene.add(stand);
    const hook=new T.Mesh(new T.BoxGeometry(.1,.1,.42),stand.material);
    hook.position.set(x,2.12,z+.1);scene.add(hook);
    return {root,mark,x,z,i};
  });
  let progress=0,mode='',crossed=false,lit=0,near=null,t=0;
  const button=$('secret');
  const dist=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);
  function reset(){
    progress=lit=0;mode='';near=null;$('climbHint').classList.add('hide');ladder.visible=crossed=false;
    button.classList.add('hide');$('iris').classList.remove('on');
    $('charm').textContent='';
    for(const b of bells)b.mark.visible=true;
  }
  reset();
  function prompt(s){
    button.classList.toggle('hide',!s);
    if(s && button.textContent!==s)button.textContent=s;
  }
  function use(){
    if(mode==='tunnel')return;
    if(mode==='climb'){
      if(progress>=top-.01){mode='tunnel';progress=0;prompt('');sfx.blast()}
      else if(progress<=.01){mode='';arrive(-15.22,0,-Math.PI/2);prompt('')}
      return;
    }
    if(near==='west'){
      ladder.visible=true;mode='climb';progress=0;
      Object.assign(P,{air:false,roll:0,attack:0,vy:0,vx:0,vz:0,speed:0,buffer:0});
      P.face=Math.PI/2;P.pos.copy(foot);sfx.bell();
      toast('गुप्त वाट सापडली! वर चढा. खाली उतरायला मागे चला.',3.6);
    }else if(near==='return'){
      mode='climb';progress=top;P.pos.copy(roof);P.face=Math.PI/2;ladder.visible=true;
      toast('शिखरावर परतलात. मागे चालून शिडी उतरा.');
    }else if(near && near.i===lit){
      near.mark.visible=false;P.reach=.45;sfx.bell();lit++;
      if(lit===3){
        reward(750);P.energy=100;$('charm').textContent='वज्रकवच';
        toast('गुहेतील तीन घंटा जाग्या झाल्या! वज्रकवचामुळे आता एक तृतीयांश कमी इजा होईल.',5);
      }else toast('गुहेतील घंटा · '+lit+' / 3');
    }else if(near)toast('गुहेच्या तोंडापासून आतल्या दिशेने घंटा वाजवा.');
    near=null;prompt('');
  }
  function tick(dt,allowed,axis){
    t+=dt;
    rune.scale.setScalar(.94+Math.sin(t*2)*.09);
    rune.visible=!ladder.visible;
    iris.visible=ladder.visible;
    for(const b of bells)b.root.rotation.x=b.i<lit?.16*Math.sin(t*6):0;
    near=null;
    if(mode==='tunnel'){
      progress+=dt;
      $('iris').classList.toggle('on',progress<1.45);
      if(progress>.65 && P.pos.z<60)arrive(CAVE.x,CAVE.z,0);
      if(progress>=1.52){
        if(!crossed){reward(450);P.energy=100;sfx.pickup()}
        crossed=true;mode='';progress=0;
        toast(lit===3?'भुयारातून गावात आलात.':'शिखराखालचं भुयार! गुहेच्या तोंडापासून तिन्ही घंटा वाजवा.',5);
      }
    }else if(mode==='climb'){
      const prev=progress;
      progress=T.MathUtils.clamp(progress+axis*dt*2.35,0,top);
      path.getPointAt(progress/top,P.pos);
      if(Math.floor(prev/.84)!==Math.floor(progress/.84))footfall('wood',1.2);
      prompt(progress>=top-.01?'भुयारातून गुहेत जा':progress<=.01?'शिडी सोडा':'');
    }else if(allowed){
      if(dist(foot.x,foot.z)<2.1 && P.pos.y>1.5)near='west';
      else if(crossed && dist(1.5,78.5)<1.5)near='return';
      else near=bells.find(b=>b.i>=lit&&dist(b.x,b.z)<1.33);
      prompt(near==='west'?'शिखरावर चढा':near==='return'?'शिखरावर परत जा':near?'घंटा वाजवा':'');
    }else prompt('');
    $('climbHint').classList.toggle('hide',mode!=='climb');
  }
  function pose(hero,dt){
    if(mode!=='climb')return;
    const r=hero.rigger,phase=progress*Math.PI/.42;
    if(progress>top-1)return;
    for(const [side,k] of [['L',1],['R',-1]]){
      const s=Math.sin(phase)*k;
      r.arm(side,V(.29*k,.21+s*.57,.85).normalize(),V(.06*k,.84,.34).normalize(),null);
      const ankle=hero.rest['foot_'+side].y;
      r.leg(side,V(.16*k,ankle+.17*(1-s),.23),-.07,0);
    }
  }
  function camera(cam){
    if(mode!=='climb')return false;
    const p=P.pos, k=T.MathUtils.smoothstep(progress,top-5,top);
    cam.position.set(p.x-5.35+3.9*k,p.y+2.05+k*1.7,-2.86-2.35*k);
    cam.lookAt(p.x+.4,p.y+1.48-k,1.6*k);
    return true;
  }
  return {use,tick,pose,camera,reset,get active(){return !!mode},get armour(){return lit===3},get available(){return !!near||!!mode},get progress(){return progress},get crossed(){return crossed}};
}
