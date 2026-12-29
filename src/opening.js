// Begin under the eastern oculus, tilt down the axis to Nandi, then cut
// to a descending three-quarter view of the shikhara.
import { MathUtils as M } from 'three';
export function opening(camera,initAudio) {
  const intro=document.getElementById('prologue'),menu=document.getElementById('menu');
  let started=null;
  function lens(fov){
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  const defaultLens=()=>camera.aspect<1?76:62;
  const finish=()=>{
    lens(defaultLens());
    menu.classList.remove('hide');
    intro.remove();
    removeEventListener('keydown',skip,true);
  };
  function skip(e){
    if(e.type==='keydown'){
      e.stopImmediatePropagation();
      if(!['Escape','Enter','Space'].includes(e.code))return;
      e.preventDefault();
    }
    initAudio();finish();
  }
  const audio=document.getElementById('listen');
  audio.onclick=e=>{
    e.stopPropagation();initAudio();audio.remove();
  };
  intro.onclick=skip;
  addEventListener('keydown',skip,true);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
  return () => {
    if(!intro.isConnected)return false;
    const now=performance.now();
    started??=now;
    const s=(now-started)/1000;
    if(s>9){finish();return false}
    if(s<5.2){
      const tilt=M.smootherstep(s,.6,4.75);
      const a=M.lerp(1.54,.105,tilt);
      lens(M.lerp(camera.aspect<1?114:91,defaultLens(),tilt));
      camera.position.set(40-.98*s/5.2,1.68+.38*tilt,0);
      camera.rotation.set(a,Math.PI/2,0,'YXZ');
    }else{
      lens(defaultLens());
      const t=(s-5.2)/3.8;
      camera.position.set(19-9*t,16-7*t,30-3*t);
      camera.lookAt(-4,7,0);
    }
    intro.firstElementChild.style.opacity=M.smoothstep(s,2.8,4.7);
    return true;
  };
}
