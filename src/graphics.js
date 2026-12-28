import * as THREE from 'three';

// Original floating-point lat-long panorama. Store radiance above 1 for the
// moon and pin lights, so PMREM can retain them in rough metal reflections.
export function nightPanorama() {
  const w = 512, h = 256, data = new Uint16Array(w*h*4);
  let seed = 84;
  const random = () => (seed = (seed*16807)%2147483647)/2147483647;
  const half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < h; j++) {
    const alt = ((j+.5)/h-.5)*Math.PI, y = Math.sin(alt);
    for (let i = 0; i < w; i++) {
      const az = ((i+.5)/w-.5)*Math.PI*2;
      const moon = Math.cos(az-215*Math.PI/180)*Math.cos(alt)*Math.cos(39*Math.PI/180) + y*Math.sin(39*Math.PI/180);
      const halo = Math.pow(Math.max(0,moon),90);
      const point = moon > .99982 ? 24 : y>.07 && random()>.992 ? random()*3 : 0;
      const lamps = Math.abs(y)<.02 && random()>.95 ? random()*1.8 : 0;
      const k = 4*(j*w+i), haze = Math.exp(-Math.abs(y)*6);
      data[k] = half(.007+.045*haze+.09*halo+point*.7+lamps);
      data[k+1] = half(.014+.069*haze+.14*halo+point*.85+lamps*.36);
      data[k+2] = half(.038+.13*haze+.29*halo+point+lamps*.07);
      data[k+3] = half(1);
    }
  }
  const tex = new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// View-aligned samples integrate in-scattered light up to the opaque depth.
// Single instanced draw, no full-resolution scene copy or additional shadow pass.
export function shafts(sun, light) {
  const uniforms = {
    ...light.uniforms, lightMap: {value:null}, toLight:{value:sun.shadow.matrix},
    power: {value:0}, layers:{value:24}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform mat4 toLight;
      uniform float layers;
      varying vec3 shadowPos, ray;
      varying float stepLength;
      void main(){
        float t = (float(gl_InstanceID)+.5)/layers;
        float depth = .25+34.*t*t;
        stepLength = 68.*t/layers;
        vec2 xy = (position.xy + vec2(projectionMatrix[2])) / vec2(projectionMatrix[0].x,projectionMatrix[1].y);
        vec4 v = vec4(xy*depth,-depth,1.);
        ray = v.xyz * mat3(viewMatrix);
        shadowPos = (toLight*vec4(cameraPosition+ray,1.)).xyz;
        gl_Position = projectionMatrix*v;
      }`,
    fragmentShader:`
      #include <packing>
      uniform sampler2D lightMap;
      uniform vec3 sunDir, sunTint;
      uniform float power;
      varying vec3 shadowPos, ray;
      varying float stepLength;
      void main(){
        vec3 edge = min(shadowPos, 1.-shadowPos);
        float weight = smoothstep(.0,.08,min(min(edge.x,edge.y),edge.z));
        float lit = step(shadowPos.z,unpackRGBAToDepth(texture2D(lightMap,shadowPos.xy)));
        float alignment = max(0.,dot(normalize(ray),sunDir));
        float phase = .16+pow(alignment,5.);
        gl_FragColor = vec4(sqrt(sunTint), power*weight*lit*phase*stepLength*.006);
      }`
  });
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2,2));
  geo.instanceCount = uniforms.layers.value;
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -3;
  mesh.onBeforeRender = () => {
    uniforms.lightMap.value = sun.shadow.map?.texture;
    uniforms.power.value = sun.intensity*.26;
  };
  return mesh;
}
