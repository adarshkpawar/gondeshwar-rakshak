// मंदिराच्या अगदी पूर्वेचा तलाव (नकाशाप्रमाणे). पूर्वेकडील घाटातून पाण्यात उतरता येते.
import { atmosphere } from './daylight.js';
import * as THREE from 'three';

// [x, z] — पश्चिम काठ घाटाजवळ सरळ, बाकी वेडावाकडा
const SHORE = [[58.5, -10], [61, -27], [72, -35], [92, -37], [99, -22], [106, -14], [118, -26], [142, -8], [160, 30], [152, 72], [124, 98], [92, 106], [70, 86], [62, 56], [58.5, 24]];
export const WATER_Y = -0.3;

// काठापासूनचे अंतर: आत धन, बाहेर ऋण
export function lakeDepth(x, z) {
  let inside = false, best = 1e9;
  for (let i = 0, j = SHORE.length - 1; i < SHORE.length; j = i++) {
    const [ax, az] = SHORE[j], [bx, bz] = SHORE[i];
    if ((az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax)) inside = !inside;
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return inside ? best : -best;
}
export const shore = SHORE;

// Match the bed profile used by nature.js. The masonry extends from the
// paved landing to just below the waterline before yielding to the slope.
export const ghatTreads = [.04, -.12, -.33, -.59, -.85, -1.11];
export function lakeGround(x, z) {
  if(x < 58.5 || z < -37 || z > 106 || x > 160) return 0;
  const d = lakeDepth(x,z);
  const bed = -1.5 * THREE.MathUtils.smoothstep(d, 0, 3.5);
  if (x < 61.8 && Math.abs(z) < 5.8) {
    const step = Math.floor((x - 58.2) / .6);
    return Math.max(bed, ghatTreads[step] ?? bed);
  }
  return bed;
}

// A fixed set of impact centres drives both surface normals and foam.
const waves = Array.from({length:8}, () => new THREE.Vector4(0,0,3,0));
const drops = Array.from({length:72}, () => ({p:new THREE.Vector3(), v:new THREE.Vector3(), life:0}));
let spray, waveIndex=0, dropIndex=0, active=0;
const dummy = new THREE.Object3D();
export function splashAt(x,z,strength) {
  waves[waveIndex++ % waves.length].set(x,z,0,strength);
  active=2.2;
  for(let i=0; i<strength*15; i++) {
    const d=drops[dropIndex++ % drops.length];
    const a=Math.random()*Math.PI*2, v=.35+Math.random()*strength*1.3;
    d.p.set(x,WATER_Y+.008,z);
    d.v.set(v*Math.sin(a),.48+Math.random()*strength*2.6,v*Math.cos(a));
    d.life=.8;
  }
}
export function updateWake(dt) {
  if(active<=0) return;
  active-=dt;
  for(const w of waves)w.z+=dt;
  if(!spray)return;
  let n=0;
  for(const d of drops) {
    if(d.life<=0)continue;
    d.life-=dt;
    d.v.y-=9.8*dt;
    d.p.addScaledVector(d.v,dt);
    if(d.p.y<WATER_Y){d.life=0;continue}
    dummy.position.copy(d.p);
    dummy.scale.set(.009,.013+.005*Math.abs(d.v.y),.009);
    dummy.updateMatrix();
    spray.setMatrixAt(n++,dummy.matrix);
  }
  spray.count=n;
  spray.visible=n>0;
  if(n)spray.instanceMatrix.needsUpdate=true;
}

export function buildLake(world, time, noise, light) {
  const shape = new THREE.Shape(SHORE.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...light.uniforms };
  uniforms.waves={value:waves};
  spray=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({color:'#b2dce5',roughness:.17,transparent:true,opacity:.73}),drops.length);
  spray.frustumCulled=false;
  spray.visible=false;
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  world.add(spray);
  uniforms.time = time; uniforms.noise = { value: noise };
  const water = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `#include <fog_pars_vertex>
varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float time;${atmosphere}
uniform sampler2D noise;
uniform vec4 waves[8];
varying vec3 w;
#include <fog_pars_fragment>
void main(){
 vec2 p=w.xz;
 vec2 a=texture2D(noise,p*0.021+vec2(time*.012,time*.006)).gg, b=texture2D(noise,p*0.052-vec2(time*.008,time*.017)+.37).gg;
 vec2 c=texture2D(noise,p.yx*0.019+vec2(-time*.01,time*.009)+.71).gg;
 vec3 n=normalize(vec3((a.x+b.x-1.)*.16,1.,(c.x+b.y-1.)*.16));
 float foam=0.;
 if(distance(cameraPosition.xz,p)<19.){
   for(int i=0;i<8;i++){
     vec4 wave=waves[i];
     if(wave.z>2.)continue;
     vec2 radial=p-wave.xy;
     float len=length(radial);
     float offset=len-.09-wave.z*1.04;
     float envelope=wave.w*(1.-wave.z*.5)*(1.-smoothstep(.035,.37,abs(offset)));
     n.xz+=.28*envelope*sin(offset*31.)*radial/max(len,.01);
     foam+=envelope*(1.-smoothstep(.012,.085,abs(offset)))*(.24+.4*b.x);
   }
   n=normalize(n);
 }
 vec3 v=normalize(cameraPosition-w);
 vec3 r=reflect(-v,n);r.y=abs(r.y);
 vec3 sky=skylight(r);
 float cl=texture2D(noise,r.xz/(r.y+.2)*0.27+vec2(time*.0016,time*.0007)).r;
 sky=mix(sky,mix(cloudBase,sunTint*(1.-night*.92),.58),smoothstep(.52,.70,cl)*.85);
 sky=mix(vec3(.06,.10,.06),sky,smoothstep(.015,.09,r.y));   // दूरच्या काठाचे प्रतिबिंब
 float f=0.04+0.96*pow(1.-max(dot(n,v),0.),4.);
 vec3 deep=mix(vec3(.052,.085,.052),vec3(.105,.115,.055),texture2D(noise,p*.006).r);
 vec3 col=mix(deep*(1.-night*.86),sky,clamp(f*1.25,0.,.92));
 col+=sunTint*(1.-night*.90)*pow(max(dot(r,sunDir),0.),220.)*2.2;
 col=mix(col,vec3(.72,.84,.88)*(1.-night*.78),clamp(foam,0.,.82));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
  }));
  water.position.y = WATER_Y; world.add(water);
}
