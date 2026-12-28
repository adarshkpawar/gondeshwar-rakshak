import * as T from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import sky from './materials/kloofendal_48d_partly_cloudy_puresky_1k.hdr';
import {construct,free,level,base,towerRise,stature} from './structure.js';
import {stops} from './stops.js';
import {makeHero, HEROES} from '../src/chars.js';
import {animate} from '../src/anim.js';
import {guide} from './guide.js';

const $=id=>document.getElementById(id), vec=(...v)=>new T.Vector3(...v);
const coarse=matchMedia('(pointer:coarse)').matches;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.035,480);
const ground=vec(), direction=vec(), desired=vec();
let yaw=0, pitch=0, zoom=1, third=false, clock=0, walkTo=null, pending=0;
const visitor=makeHero({...HEROES[0],weapon:null,shirt:'#20958e',pants:'#37383c',shoes:'#382419'});
// Calibrate the dressed mesh in its standing pose, including the shoes and hair.
scene.add(visitor.root);
animate(visitor.rigger,{t:0,dt:0,speed:0,still:true});
function bounds(){
  visitor.root.updateMatrixWorld(true);
  return new T.Box3().setFromObject(visitor.root,true);
}
const rest=bounds(), fit=stature/(rest.max.y-rest.min.y);
visitor.root.scale.multiplyScalar(fit);
const shoe=-rest.min.y*fit;
let comparing=false, eyeFloor=0;
const elevation=new T.OrthographicCamera(-1,1,1,-1,.01,18.25);
// Face the cut through the platform so the stone plinth reads continuously.
const cut=new T.Mesh(new T.BoxGeometry(38.1,base,.04),new T.MeshBasicMaterial({color:'#423a33'}));
cut.position.set(0,base/2,9.09);
cut.visible=false;scene.add(cut);
const backdrop=new T.Color('#34474d');
function measure(){
  const w=innerWidth,h=innerHeight;
  const portrait=w<h;
  const px=Math.min(w/(portrait?28:33),h/26), mid=portrait?-2.7:-2;
  const bottom=portrait?h*.46+px*towerRise/2:h*.755;
  elevation.position.set(mid,base+(bottom-h*.5)/px,9.16);
  elevation.left=-(elevation.right=w/(2*px));
  elevation.bottom=-(elevation.top=h/(2*px));
  elevation.updateProjectionMatrix();
  for(const [id,x,rise] of [['rise',-14.45,towerRise],['height',-5.74,stature]]){
    const el=$(id);
    Object.assign(el.style,{left:(w/2+(x-mid)*px)+'px',top:(bottom-rise*px)+'px',height:rise*px+'px'});
    el.firstChild.textContent=(id==='rise'?'≈ ':'')+rise.toFixed(id==='rise'?1:2)+' m';
  }
}
$('view').addEventListener('webglcontextcreationerror',()=>{
  $('loading').textContent='WebGL 2 आवश्यक आहे · Enable graphics acceleration and reload.';
});
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:$('view')});
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const sun=new T.DirectionalLight('#fff2de',4.25);
sun.position.set(43,33,30);
sun.castShadow=true;
sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,coarse?2048:4096));
Object.assign(sun.shadow.camera,{left:-26,right:26,top:22,bottom:-22,near:5,far:117});
sun.shadow.normalBias=.019;sun.shadow.bias=-.00013;
scene.add(sun,sun.target,new T.HemisphereLight('#ecf4ff','#b9a28a',.88));
scene.fog=new T.FogExp2('#e5ded1',.0061);
const hdr=new RGBELoader().parse(sky.buffer);
const env=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,hdr.type);
env.mapping=T.EquirectangularReflectionMapping;env.flipY=true;
env.minFilter=env.magFilter=T.LinearFilter;
env.needsUpdate=true;
scene.background=scene.environment=env;
scene.backgroundIntensity=.68;
scene.environmentIntensity=.44;
const fill=new T.PointLight('#fff2de',7.4,8,1.6);
fill.position.set(.5,6.22,0);scene.add(fill);
function project(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=T.MathUtils.clamp(53/camera.aspect**.47,48,92);
  camera.zoom=zoom;camera.updateProjectionMatrix();
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.35:1.65));
  renderer.setSize(innerWidth,innerHeight,false);project();measure();
}
addEventListener('resize',resize);resize();
function jump(i){
  const {at:[x,z],look:[tx,ty,tz]}=stops[i];
  ground.set(x,level(x,z),z);eyeFloor=ground.y;
  yaw=Math.atan2(tx-x,tz-z);
  pitch=Math.atan2(ty-ground.y-1.58,Math.hypot(tx-x,tz-z));
  zoom=1;project();walkTo=null;pending=0;
  if(i===0 && camera.aspect<1){yaw+=.106;pitch+=.049}
  if(i===0 && camera.aspect>=1){zoom=.735;project()}
}
const keys=new Set(), stick=new T.Vector2();
const screen=$('view'), joy=$('joy');
let drag=null;
screen.onpointerdown=e=>{
  if(drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
  screen.setPointerCapture(e.pointerId);
};
screen.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.d+=Math.abs(dx)+Math.abs(dy);
  yaw+=dx*.004/zoom; pitch=T.MathUtils.clamp(pitch+dy*.004/zoom,-1.47,1.565);
  drag.x=e.clientX;drag.y=e.clientY;
};
screen.onlostpointercapture=()=>drag=null;
screen.onpointerup=e=>{
  if(e.pointerId!==drag?.id || drag.d>6)return;
  const ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight),camera);
  const hit=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-ground.y),vec());
  if(hit)walkTo=hit;
};
screen.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.63,2.8);project()};
function joystick(e){
  const b=joy.getBoundingClientRect();
  stick.set(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2).divideScalar(32).clampLength(0,1);
  joy.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)';
}
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joystick(e)};
joy.onpointermove=e=>{if(joy.hasPointerCapture(e.pointerId))joystick(e)};
joy.onlostpointercapture=()=>{stick.set(0,0);joy.firstElementChild.style.transform=''};
function reset(){keys.clear();walkTo=null;stick.set(0,0)}
window.onblur=reset;
function toggle(){
  third=!third;visitor.root.visible=third;
  renderer.shadowMap.needsUpdate=true;
  $('person').setAttribute('aria-pressed',String(third));
}
const ui=guide({jump,toggle,reset,ground});
$('scale').onclick=()=>{
  comparing=!comparing;
  reset();ui.pause();drag=null;
  document.body.classList.toggle('comparing',comparing);
  $('compare').hidden=!comparing;
  $('scale').setAttribute('aria-pressed',String(comparing));
  $('scale').querySelector('span').hidden=!comparing;
  cut.visible=comparing;
  scene.background=comparing?backdrop:env;
  renderer.shadowMap.needsUpdate=true;
  if(comparing){
    visitor.root.visible=true;
    visitor.root.position.set(-6.65,base+shoe,6.2);
    visitor.root.rotation.y=-.8;
    Object.assign(visitor.rigger.foot,{L:0,R:0});
    animate(visitor.rigger,{t:0,dt:0,speed:0,still:true});
  }
};
window.onkeydown=e=>{
  if(ui.modal())return;
  if(!e.repeat && (e.code==='KeyC'||(comparing && e.code==='Escape'))){$('scale').click();return}
  if(comparing || e.target.type==='range' && e.code.startsWith('Arrow'))return;
  if(e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);
  if(!e.repeat){
    if(e.code==='KeyV')toggle();
    if(e.code==='KeyM')$('map').click();
    if(e.code==='KeyR')$('read').click();
    if(e.code==='KeyL')$('listen').click();
    if(e.code==='BracketRight')$('next').click();
    if(e.code==='BracketLeft')$('prev').click();
  }
};
window.onkeyup=e=>keys.delete(e.code);
function walk(dt){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const along=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y;
  const right=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x;
  yaw+=dt*1.5*(held('KeyQ','KeyQ')-held('KeyE','KeyE'));
  direction.set(Math.sin(yaw),0,Math.cos(yaw));
  desired.set(along*direction.x-right*direction.z,0,along*direction.z+right*direction.x).clampLength(0,1);
  if(desired.lengthSq()>0)walkTo=null;
  if(walkTo){
    desired.subVectors(walkTo,ground).setY(0);
    if(desired.length()<.17)walkTo=null;
    desired.clampLength(0,1);
  }
  const speed=held('ShiftLeft','ShiftRight')?3.25:1.95;
  const oldX=ground.x,oldZ=ground.z;
  if(!ui.modal())for(const a of ['x','z']){
    const tmp=ground[a];
    ground[a]+=desired[a]*speed*dt;
    if(!free(ground.x,ground.z,ground.y))ground[a]=tmp;
    ground.y=level(ground.x,ground.z);
  }
  const distance=Math.hypot(ground.x-oldX,ground.z-oldZ);
  if(!distance)walkTo=null;
  if(distance>.00001 || pending>0){
    pending+=dt;
    if(pending>.16){ui.nearby(yaw);pending=0}
  }
  visitor.root.visible=false;
  if(third){
    visitor.root.position.copy(ground);visitor.root.position.y+=shoe;
    if(distance>0)visitor.root.rotation.y=Math.atan2(desired.x,desired.z);
    else visitor.root.rotation.y=yaw;
    animate(visitor.rigger,{dt,t:clock,speed:distance/Math.max(.001,dt),still:!distance});
  }
  eyeFloor=T.MathUtils.damp(eyeFloor,ground.y,15,dt);
  camera.position.copy(ground);camera.position.y=eyeFloor+1.58;
  if(third && Math.abs(pitch)<.58) {
    let d=0;
    for(let v=.15;v<4.7;v+=.15){
      const x=ground.x-direction.x*v,z=ground.z-direction.z*v;
      if(!free(x,z,level(x,z),.21) || level(x,z)>ground.y+1.12)break;
      d=v;
    }
    if(d>1.35){
      visitor.root.visible=true;
      camera.position.addScaledVector(direction,-d);camera.position.y+=.31;
    }
  }
  camera.rotation.set(visitor.root.visible?pitch*.62-.126:pitch,Math.PI+yaw,0,'YXZ');
  renderer.shadowMap.needsUpdate ||= third;
  ui.orient(yaw);
}
async function begin(){
  const built=await construct(scene);
  built.nature.light.update(.06,sun,new T.HemisphereLight(),scene);
  sun.intensity=4.25;sun.color.set('#fff2de');
  built.nature.light.uniforms.sunDir.value.copy(sun.position).normalize();
  scene.environmentIntensity=.44;
  renderer.shadowMap.needsUpdate=true;
  ui.go(0);
  let last=0;
  function draw(now){
    const dt=Math.min(.06,(now-last)/1000);clock+=dt;last=now;
    if(!comparing)walk(dt);
    built.update(clock,dt,comparing);
    renderer.render(scene,comparing?elevation:camera);
    $('loading')?.remove();
  }
  if(typeof __INSPECT__!=='undefined' && __INSPECT__)window.walkTest={bounds,visitor,elevation,ui,draw,scene,camera,built,ground,renderer,free,level,stops,walk};
  renderer.setAnimationLoop(draw);
}
begin().catch(e=>{$('loading').textContent=String(e);console.error(e)});
