// पावसाळी आकाश: गडद निळा घुमट, वाऱ्याने सरकणारे मोठे कापसासारखे ढग आणि क्षितिजावरील ढगांचे थर.
// ढग आधीच तयार केलेल्या noise texture वरून — फोनवरही हलके.
import { atmosphere } from './daylight.js';
import * as THREE from 'three';

// सर्व बाजूंनी जुळणारा fbm noise (R = मोठे आकार, G = बारीक तपशील)
export function noiseTexture(n = 256) {
  let s = 911; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const data = new Uint8Array(n * n * 4);
  const channel = (c, base, octaves, gain) => {
    const acc = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < octaves; o++) {
      const f = base << o, lat = new Float32Array(f * f).map(r);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = (x / n) * f, fy = (y / n) * f, i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = lat[j * f + i], b = lat[j * f + ((i + 1) % f)], cc = lat[((j + 1) % f) * f + i], d = lat[((j + 1) % f) * f + ((i + 1) % f)];
        acc[y * n + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (cc * (1 - sx) + d * sx) * sy);
      }
      sum += amp; amp *= gain;
    }
    let lo = 1, hi = 0; for (let i = 0; i < n * n; i++) { acc[i] /= sum; lo = Math.min(lo, acc[i]); hi = Math.max(hi, acc[i]); }
    for (let i = 0; i < n * n; i++) data[i * 4 + c] = ((acc[i] - lo) / (hi - lo)) * 255;
  };
  channel(0, 4, 6, 0.55); channel(1, 16, 4, 0.6);
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export function buildSky(time, noise, light) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(440, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time, noise: { value: noise }, ...light.uniforms },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}',
    fragmentShader: `uniform float time,storm;${atmosphere}
uniform sampler2D noise;varying vec3 v;
float dens(vec2 p){ return texture2D(noise,p).r*0.86+texture2D(noise,p*2.6+vec2(0.31,0.57)+time*0.0011).g*0.14; }
void main(){
 vec3 d=normalize(v);float up=max(d.y,0.);
 float sd=max(dot(d,sunDir),0.);
 vec3 col=skylight(d);
 float wrap=atan(d.z,d.x)*0.15915494;
 // वरचे कापसासारखे ढग
 vec2 p=d.xz/(up+.24)*0.2+vec2(time*.0016,time*.0007);
 float c=dens(p)+.085*(texture2D(noise,p*3.8).g-.5);
 float cover=smoothstep(.49,.65,c)*smoothstep(.09,.24,d.y);
 float toSun=dens(p+sunDir.xz*0.028);
 float light=clamp(0.62+(c-toSun)*4.5-smoothstep(.62,.86,c)*0.42,0.,1.);
 vec3 litCloud=mix(vec3(1.,.98,.94),sunTint*1.3,dusk)*(1.-night*.92);
 vec3 cloud=mix(cloudBase,litCloud,light)+sunTint*pow(sd,8.)*(1.-cover)*1.6*(1.-night);
 col=mix(col,cloud,cover*.96);
 // क्षितिजावर उभे राहिलेले ढगांचे डोंगर
 vec2 q=vec2(wrap*3.0+time*.0005, d.y*1.1);
 float big=texture2D(noise,vec2(wrap*2.0+time*.0004,.37)).r;
 float billow=dens(q*vec2(1.,1.3));
 float top=0.015+smoothstep(.3,.8,big)*0.19+(billow-.5)*0.16;
 float bank=(1.-smoothstep(top-.028,top,d.y))*smoothstep(-.02,.03,d.y)*smoothstep(.16,.5,big);
 float puff=dens(q*vec2(2.2,4.)+.13);
 float lit=clamp(0.12+(d.y/max(top,.02))*0.8+(puff-.55)*1.5,0.,1.);
 vec3 bc=mix(cloudBase,litCloud,lit);
 col=mix(col,bc,bank*.86);
 col=mix(col,horizon,(1.-smoothstep(.0,.08,d.y))*.95);
 float disc=1.-smoothstep(.012,.015,length(d-sunDir));
 col+=disc*mix(vec3(3.,2.,1.),vec3(.68,.76,.9),night)*(1.-cover*.84);
 col+=(texture2D(noise,d.xz*7.).g-.5)*.006;
 if(storm>0.){
   vec2 w=d.xz/(up+.18)*.16+time*vec2(.005,-.002);
   float low=dens(w), high=dens(w*.65-vec2(time*.004,0.));
   float density=.55*low+.38*high+.07*dens(w*4.);
   float edge=smoothstep(.12,.6,low-dens(w+.041));
   vec3 scud=mix(vec3(.093,.121,.188),vec3(.008,.009,.021),smoothstep(.29,.72,density));
   scud+=vec3(.046,.051,.08)*edge;
   col=mix(col,mix(vec3(.022,.029,.056),scud,smoothstep(-.03,.13,d.y)),storm);
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`,
  }));
  sky.frustumCulled = false;
  return sky;
}
