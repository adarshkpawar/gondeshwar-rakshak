// मंदिराच्या अगदी पूर्वेचा तलाव (नकाशाप्रमाणे). खेळाडूच्या हद्दीबाहेर (x >= 58).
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

export function buildLake(world, time, noise) {
  const shape = new THREE.Shape(SHORE.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { sunDir: { value: new THREE.Vector3(35, 48, 28).normalize() } }]);
  uniforms.time = time; uniforms.noise = { value: noise };
  const water = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `#include <fog_pars_vertex>
varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float time;uniform vec3 sunDir;uniform sampler2D noise;varying vec3 w;
#include <fog_pars_fragment>
void main(){
 vec2 p=w.xz;
 vec2 a=texture2D(noise,p*0.021+vec2(time*.012,time*.006)).gg, b=texture2D(noise,p*0.052-vec2(time*.008,time*.017)+.37).gg;
 vec2 c=texture2D(noise,p.yx*0.019+vec2(-time*.01,time*.009)+.71).gg;
 vec3 n=normalize(vec3((a.x+b.x-1.)*.16,1.,(c.x+b.y-1.)*.16));
 vec3 v=normalize(cameraPosition-w);
 vec3 r=reflect(-v,n);r.y=abs(r.y);
 vec3 sky=mix(vec3(.46,.62,.82),vec3(.10,.28,.66),smoothstep(0.,.5,r.y));
 float cl=texture2D(noise,r.xz/(r.y+.2)*0.27+vec2(time*.0016,time*.0007)).r;
 sky=mix(sky,vec3(.86,.87,.88),smoothstep(.52,.70,cl)*.85);
 sky=mix(vec3(.06,.10,.06),sky,smoothstep(.015,.09,r.y));   // दूरच्या काठाचे प्रतिबिंब
 float f=0.04+0.96*pow(1.-max(dot(n,v),0.),4.);
 vec3 deep=mix(vec3(.052,.085,.052),vec3(.105,.115,.055),texture2D(noise,p*.006).r);
 vec3 col=mix(deep,sky,clamp(f*1.25,0.,.92));
 col+=vec3(1.,.9,.7)*pow(max(dot(r,sunDir),0.),220.)*2.2;
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`,
  }));
  water.position.y = WATER_Y; world.add(water);
}
