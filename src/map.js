import { shore } from './lake.js';
import { BEL_TREES } from './grounds.js';
import { PLAT, SHRINES, STAIRS } from './world.js';

// Fixed north, metres in world space. Cache the stonework and paths.
export function makeMap(canvas) {
  const ground = document.createElement('canvas');
  ground.width = ground.height = canvas.width = canvas.height = 320;
  const base = ground.getContext('2d'), ctx = canvas.getContext('2d');
  const radius = 67, scale = 160/radius;
  for (const c of [base, ctx]) { c.translate(160,160); c.scale(scale,scale); }
  const dot = (c,x,z,r,color) => {
    c.fillStyle = color; c.beginPath(); c.arc(x,z,r,0,Math.PI*2); c.fill();
  };
  const rect = (x,z,w,d,color) => {
    base.fillStyle = color; base.fillRect(x-w/2,z-d/2,w,d);
  };
  dot(base,0,0,radius,'#151e1c');
  base.fillStyle = '#376675';
  base.beginPath();
  for (const [x,z] of shore) base.lineTo(x,z);
  base.fill();
  rect(1.5,0,4,84,'#5b5140'); rect(27,0,57,4,'#5b5140');
  base.lineWidth = .85; base.strokeStyle = '#776949';
  base.strokeRect(-40,-34,80,68);
  for (const z of [-34,34]) rect(1.5,z,5,1.5,'#c2a376');
  rect(40,0,1.5,8,'#c2a376');
  rect(0,0,PLAT.x*2,PLAT.z*2,'#9a845f');
  for (const s of STAIRS) rect((s.x1+s.x2)/2,(s.z1+s.z2)/2,s.x2-s.x1,s.z2-s.z1,'#bca57a');
  rect(-2,0,21,8,'#423324'); rect(2,0,9,15,'#423324'); rect(14,0,5,5,'#423324');
  for (const s of SHRINES) rect(s.x,s.z,5,5,'#423324');
  for (const [x,z] of BEL_TREES) dot(base,x,z,2.6,'#78a365');
  base.font = 'bold 6px sans-serif'; base.fillStyle = '#f7ddad'; base.textAlign = 'center';
  base.fillText('N',0,-51);
  let last = -1;
  return (player, enemies, story, beacon, t) => {
    if (t-last < .065) return;
    last = t;
    ctx.clearRect(-radius,-radius,2*radius,2*radius);
    ctx.drawImage(ground,-radius,-radius,2*radius,2*radius);
    for (const e of enemies) dot(ctx,e.pos.x,e.pos.z,1.8,'#ff5d50');
    const target = story.target() || (beacon.visible && beacon.position);
    if (target) {
      dot(ctx,target.x,target.z,5+Math.sin(t*5),'#ffb21d80');
      dot(ctx,target.x,target.z,2.6,'#ffe061');
    }
    const pin = Math.min(1,(radius-5)/Math.hypot(player.pos.x,player.pos.z));
    ctx.save(); ctx.translate(pin*player.pos.x,pin*player.pos.z); ctx.rotate(-player.face);
    ctx.beginPath(); ctx.moveTo(0,4); ctx.lineTo(3,-3); ctx.lineTo(0,-2); ctx.lineTo(-3,-3); ctx.closePath();
    ctx.strokeStyle = '#063032'; ctx.lineWidth=1.4; ctx.stroke(); ctx.fillStyle='#abffff'; ctx.fill(); ctx.restore();
  };
}
