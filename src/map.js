import { shore } from './lake.js';
import { BEL_TREES } from './grounds.js';
import { PLAT, SHRINES, STAIRS } from './world.js';

// Fixed north, metres in world space. Cache the stonework and paths.
export function makeMap(canvas) {
  const ground = document.createElement('canvas');
  const region = document.getElementById('region');
  const radius = 160;
  ground.width = ground.height = 1280;
  canvas.width = canvas.height = 320;
  region.width = region.height = 960;
  const base = ground.getContext('2d');
  base.setTransform(4,0,0,4,640,640);
  const dot = (c,x,z,r,color) => {
    c.fillStyle = color; c.beginPath(); c.arc(x,z,r,0,Math.PI*2); c.fill();
  };
  const rect = (x,z,w,d,color) => {
    base.fillStyle = color; base.fillRect(x-w/2,z-d/2,w,d);
  };
  rect(0,0,320,320,'#1b2926');
  base.fillStyle = '#376675';
  base.beginPath();
  for (const [x,z] of shore) base.lineTo(x,z);
  base.fill();
  rect(1.5,14,4,108,'#635641'); rect(30,0,60,4,'#635641');
  rect(1.5,54,63,5,'#635641');
  for (const side of [-1,1]) {
    for(const [x,z] of [[11,44],[11,51],[11,59],[20,45],[20,63],[29,45],[29,63],
                        [37,47],[37,56],[37,65],[14,72],[21,72],[29,72]]){
      rect(1.5+side*x,z,6,5,'#a46546');
      rect(1.5+side*x,z+1,6,2.5,'#814b38');
    }
  }
  for(let x=56;x<=61;x++)rect(x,0,.65,10,'#ac9872');

  base.lineWidth = .85; base.strokeStyle = '#776949';
  base.strokeRect(-40,-34,80,68);
  for (const z of [-34,34]) rect(1.5,z,5,1.5,'#c2a376');
  rect(40,0,1.5,8,'#c2a376');
  rect(0,0,PLAT.x*2,PLAT.z*2,'#9a845f');
  for (const s of STAIRS) rect((s.x1+s.x2)/2,(s.z1+s.z2)/2,s.x2-s.x1,s.z2-s.z1,'#bca57a');
  rect(-2,0,21,8,'#423324'); rect(2,0,9,15,'#423324'); rect(14,0,5,5,'#423324');
  for (const s of SHRINES) rect(s.x,s.z,5,5,'#423324');
  for (const [x,z] of BEL_TREES) dot(base,x,z,2.6,'#78a365');
  let last = -1;
  return (player, enemies, story, beacon, t, full=false, secret) => {
    if (!full && t-last < .065) return;
    if(!full) last=t;
    const screen=full?region:canvas, ctx=screen.getContext('2d');
    const {x,z}=player.pos, cx=full?19:x, cz=full?11:z;
    const span=full?97:43, mid=screen.width/2, scale=mid/span;
    ctx.setTransform(scale,0,0,scale,mid-cx*scale,mid-cz*scale);
    ctx.drawImage(ground,-radius,-radius,2*radius,2*radius);
    ctx.font='600 '+(full?6.4:6)+'px sans-serif';
    ctx.lineJoin='round';ctx.textAlign='center';ctx.lineWidth=1.65;
    ctx.fillStyle='#fff0cf';ctx.strokeStyle='#130f0c';
    const label=(s,u,v)=>{ctx.strokeText(s,u,v);ctx.fillText(s,u,v)};
    label('N',cx,cz-span+8);
    if(full) {
      label('गोंदेश्वर',0,-20);label('बेल',-31,-12);
      label('बाजार',1.5,46);label('तलाव',80,10);label('पूर्वद्वार',45,-8);
      if(secret.crossed||secret.armour)label('गुहा',1.5,82);
    }
    const size=full?1.42:1;
    for (const e of enemies) dot(ctx,e.pos.x,e.pos.z,1.55*size,'#ff5d50');
    const target = story.target() || (beacon.visible && beacon.position);
    if (target) {
      const a=full?1:Math.min(1,(span-4)/Math.hypot(target.x-x,target.z-z));
      const u=x+(target.x-x)*a,v=z+(target.z-z)*a;
      dot(ctx,u,v,(4+Math.sin(t*5))*size,'#ffb21d80');
      dot(ctx,u,v,2.3*size,'#ffe061');
    }
    ctx.save();ctx.translate(x,z);ctx.rotate(-player.face);ctx.scale(size,size);
    ctx.beginPath(); ctx.moveTo(0,4); ctx.lineTo(3,-3); ctx.lineTo(0,-2); ctx.lineTo(-3,-3); ctx.closePath();
    ctx.strokeStyle = '#063032'; ctx.lineWidth=1.4; ctx.stroke(); ctx.fillStyle='#abffff'; ctx.fill(); ctx.restore();
  };
}
