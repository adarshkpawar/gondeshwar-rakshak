// Lake movement overlays the ground pose, so exiting the lake restores
// the walk cycle on the current foot without a separate player controller.
import * as T from 'three';
import { WATER_Y, splashAt, updateWake } from './lake.js';

const V = (x,y,z) => new T.Vector3(x,y,z);
const {smoothstep, lerp, clamp} = T.MathUtils;
const tau = Math.PI*2;

export function waterDepth(pos) {
  if(pos.x<58.5 || pos.z < -37 || pos.z > 106 || pos.x > 160) return 0;
  return clamp(WATER_Y-pos.y,0,1.2);
}

function swimPose(h,depth,move,phase,weight) {
  const r=h.rigger;
  const bones=h.bones;
  const cache=h.swimPose ||= Object.values(bones).map(b=>[b,new T.Quaternion()]);
  const oldPos=bones.hips.position.clone();
  for(const [b,q] of cache)q.copy(b.quaternion);

  // Keep the mouth above water at every scale. As the swimmer accelerates,
  // the legs rise behind the body and the shoulders roll into each pull.
  const angle=phase*tau;
  const lean=.23+move*.94;
  const roll=move*.23*Math.sin(angle);
  const bob=Math.sin(angle*2)*.023;
  const back=h.rest.neck.y-h.rest.hips.y;
  const y=depth/h.root.scale.y-back*Math.cos(lean)+.05+bob;
  r.hips(V(0,y,-move*.27),lean,roll*.55,0);
  r.turn('spine',.025,roll*.2,0);
  r.turn('chest',-.08,roll*.25,0);
  r.turn('neck',-.57*lean,.16*move*Math.cos(angle),0);
  r.turn('head',-.39*lean,-.05,0);

  for(const [side,k] of [['L',1],['R',-1]]){
    const a=angle+(k<0 ? Math.PI : 0);
    const kick=Math.sin(a*3);
    // Scull at rest, then catch, pull down and recover elbow first.
    const up=V(k*(.7+.19*Math.cos(a)),-.46,.35);
    const fore=V(-k*.24,-.09+.16*Math.sin(a),.88);
    up.lerp(V(.43*k,Math.cos(a),Math.sin(a)),move).normalize();
    // A bent elbow clears the water in recovery while the wrist trails
    // just over the surface, then extends into the next catch.
    const recovery=smoothstep(-Math.sin(a),.08,.85);
    fore.lerp(V(k*(.25+.35*recovery),Math.cos(a-.56)+.98*recovery,
      .38+.66*Math.sin(a-.56)+.56*recovery),move).normalize();
    r.arm(side,up,fore,null,.12);
    r.turn('thigh_'+side,-.39+.2*move+.24*kick,0,k*.1);
    r.turn('shin_'+side,.34+.29*Math.cos(a*3-.4),0,0);
    r.turn('foot_'+side,.55+.63*move,0,0);
  }
  bones.hips.position.lerp(oldPos,1-weight);
  for(const [b,q] of cache)b.quaternion.slerp(q,1-weight);
}

export function animateSwim(h,p,dt) {
  updateWake(dt);
  const depth=waterDepth(p.pos);
  if(depth<=.01){h.inLake=false;h.swimMotion=0;return null}
  const enter=!h.inLake;
  h.inLake=true;
  // Let the body coast into a tread after the player releases movement.
  h.swimMotion=lerp(h.swimMotion||0,smoothstep(p.speed,.08,1.75),1-Math.exp(-dt*7));
  const motion=h.swimMotion;
  const blend=smoothstep(depth,.66,1.13);
  const prev=h.swimPhase||0;
  h.swimPhase=(prev+dt*lerp(.43,.91,motion))%1;
  if(depth>.66){
    if(h.weaponHolder)h.weaponHolder.visible=false;
    swimPose(h,depth,motion,h.swimPhase,blend);
  }
  const stroke=blend>.5;
  const phase=stroke?h.swimPhase:h.rigger.phase;
  const edge=phase<.5;
  const crossed=edge!==h.strokeSide;
  h.strokeSide=edge;
  if(!enter && (!crossed || (!stroke && p.speed<.25)))return null;

  const f=Math.sin(p.face), c=Math.cos(p.face);
  const along=enter?0:stroke ? .68*motion:.14;
  const side=enter?0:(edge?1:-1)*(stroke ? .36:.14);
  const power=enter?1.16:stroke ? .21+.47*motion:.42;
  splashAt(p.pos.x+along*f+side*c,p.pos.z+along*c-side*f,power);
  if(enter)return 'enter';
  if(!stroke)return 'step';
  return motion>.12?'stroke':null;
}
