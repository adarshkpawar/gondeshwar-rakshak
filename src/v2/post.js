// चित्र-प्रक्रिया: कोपऱ्यांतल्या सावल्या (AO), तेज (bloom), सूर्यकिरणं, जमिनीवरचं धुकं आणि रंगसंगती.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
const U = (value) => ({ value });

// स्थानिक खोलीवरून दृश्य-अवकाशातली जागा
const POS = `uniform sampler2D tDepth; uniform mat4 invProj;
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 p = invProj * vec4(uv*2.-1., d*2.-1., 1.); return p.xyz / p.w; }`;

export function createPost(renderer) {
  const quad = new FullScreenQuad(), size = new THREE.Vector2(), sunScreen = new THREE.Vector4();
  let quality = 'high', scene3 = null, ao, bright, chain = [], rays, w = 0, h = 0;
  const rt = (width, height, extra) => new THREE.WebGLRenderTarget(Math.max(1, width | 0), Math.max(1, height | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...extra });

  const aoMat = pass(`varying vec2 vUv; ${POS} uniform mat4 proj; uniform vec2 texel;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      float d = texture2D(tDepth, vUv).x;
      if (d >= .99999) { gl_FragColor = vec4(1., 1000., 0., 1.); return; }
      vec3 p = viewPos(vUv);
      vec3 px = viewPos(vUv + vec2(texel.x, 0.)) - p, nx = p - viewPos(vUv - vec2(texel.x, 0.));
      vec3 py = viewPos(vUv + vec2(0., texel.y)) - p, ny = p - viewPos(vUv - vec2(0., texel.y));
      vec3 n = normalize(cross(abs(px.z) < abs(nx.z) ? px : nx, abs(py.z) < abs(ny.z) ? py : ny));
      float radius = .75, screen = radius * proj[1][1] * .5 / -p.z, a = hash(gl_FragCoord.xy) * 6.28, occ = 0.;
      for (int i = 0; i < 12; i++) {
        float t = (float(i) + .5) / 12.; a += 2.39996;
        vec2 o = vec2(cos(a) * proj[0][0] / proj[1][1], sin(a)) * screen * t;
        vec3 v = viewPos(vUv + o) - p; float len = length(v) + 1e-4;
        occ += max(0., dot(n, v / len) - .12) * (1. - smoothstep(radius * .6, radius * 2., len));
      }
      gl_FragColor = vec4(clamp(1. - occ / 12. * 1.9, .2, 1.), -p.z, 0., 1.);
    }`, { tDepth: U(), invProj: U(new THREE.Matrix4()), proj: U(new THREE.Matrix4()), texel: U(new THREE.Vector2()) });

  const brightMat = pass(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 texel; uniform float threshold;
    void main(){
      vec3 c = vec3(0.);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); vec3 s = texture2D(tSrc, vUv + o * texel).rgb; c += min(max(s, 0.), vec3(40.)); }
      c *= .25; float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * max(0., l - threshold) / (l + 1e-4), 1.);
    }`, { tSrc: U(), texel: U(new THREE.Vector2()), threshold: U(1.15) });

  const blur = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 texel;
    void main(){
      vec3 c = texture2D(tSrc, vUv).rgb * 4.;
      c += texture2D(tSrc, vUv + texel * vec2(-1., -1.)).rgb + texture2D(tSrc, vUv + texel * vec2(1., -1.)).rgb
         + texture2D(tSrc, vUv + texel * vec2(-1., 1.)).rgb + texture2D(tSrc, vUv + texel * vec2(1., 1.)).rgb;
      gl_FragColor = vec4(c / 8., 1.);
    }`;
  const downMat = pass(blur, { tSrc: U(), texel: U(new THREE.Vector2()) });
  const upMat = pass(blur, { tSrc: U(), texel: U(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });

  // आकाशातला प्रकाश सूर्याकडे ओढून किरणं
  const rayMat = pass(`varying vec2 vUv; uniform sampler2D tSrc, tDepth; uniform vec2 sun;
    void main(){
      vec2 step = (sun - vUv) / 36., p = vUv; vec3 acc = vec3(0.); float w = 1.;
      for (int i = 0; i < 36; i++) {
        p += step;
        if (p.x > 0. && p.x < 1. && p.y > 0. && p.y < 1. && texture2D(tDepth, p).x >= .99999) acc += min(texture2D(tSrc, p).rgb, vec3(4.)) * w;
        w *= .95;
      }
      float falloff = 1. - smoothstep(.2, 1.15, length((sun - vUv) * vec2(1.6, 1.)));
      gl_FragColor = vec4(acc / 17. * falloff, 1.);
    }`, { tSrc: U(), tDepth: U(), sun: U(new THREE.Vector2()) });

  const final = pass(`varying vec2 vUv; uniform sampler2D tSrc, tBloom, tRays, tAO; ${POS}
    uniform mat4 camWorld; uniform vec2 aoTexel; uniform float useAO, exposure, bloom, rayGain, time, contrast, saturation, vignette, mist, mistBase, mistHeight;
    uniform vec3 tint, shadowTint, mistColor, rayColor;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
    float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
    vec3 rrt(vec3 v){ return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); }
    vec3 aces(vec3 c){
      const mat3 i = mat3(.59719,.07600,.02840, .35458,.90834,.13383, .04823,.01566,.83777);
      const mat3 o = mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
      return clamp(o * rrt(i * (c * exposure / .6)), 0., 1.);
    }
    void main(){
      vec3 c = max(texture2D(tSrc, vUv).rgb, 0.);
      float depth = texture2D(tDepth, vUv).x;
      vec3 vp = viewPos(vUv);
      float dist = length(vp);
      if (useAO > .5 && depth < .99999) {
        float z = -vp.z, sum = 0., weight = 1e-4;
        for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) {
          vec2 s = texture2D(tAO, vUv + (vec2(x, y) - .5) * aoTexel).rg;
          float k = max(0., 1. - abs(s.g - z) * 4. / max(1., z * .1)); sum += s.r * k; weight += k;
        }
        float ao = weight > .01 ? sum / weight : 1.;
        c *= mix(1., ao, 1. - smoothstep(40., 90., z));
      }
      if (mist > 0. && depth < .99999) {
        vec3 wp = (camWorld * vec4(vp, 1.)).xyz;
        float low = exp(-max(0., wp.y - mistBase) / mistHeight);
        float swirl = .45 + 1.1 * noise(vec3(wp.x * .09 + time * .12, wp.y * .25, wp.z * .09 - time * .07));
        float f = (1. - exp(-dist * mist * swirl)) * low;
        c = mix(c, mistColor, clamp(f, 0., .9));
      }
      c += texture2D(tBloom, vUv).rgb * bloom;
      c += texture2D(tRays, vUv).rgb * rayColor * rayGain;
      c = aces(c * tint);
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, saturation);
      c = mix(c * shadowTint, c, smoothstep(0., .45, l));
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
      c = clamp(mix(c, c * c * (3. - 2. * c), (contrast - 1.) * 1.6), 0., 1.);   // सावल्या काळ्या न होऊ देता उठाव
      vec2 q = vUv - .5;
      c *= 1. - vignette * smoothstep(.18, .78, dot(q, q) * 1.7);
      c += (hash(vec3(gl_FragCoord.xy, fract(time) * 60.)) - .5) * .022;
      gl_FragColor = vec4(c, 1.);
    }`, {
    tSrc: U(), tBloom: U(), tRays: U(), tAO: U(), tDepth: U(), invProj: U(new THREE.Matrix4()), camWorld: U(new THREE.Matrix4()), aoTexel: U(new THREE.Vector2()),
    useAO: U(1), exposure: U(1), bloom: U(.55), rayGain: U(0), time: U(0), contrast: U(1.1), saturation: U(1.06), vignette: U(.34), mist: U(0), mistBase: U(0), mistHeight: U(2),
    tint: U(new THREE.Color(1, 1, 1)), shadowTint: U(new THREE.Color(1, 1, 1)), mistColor: U(new THREE.Color()), rayColor: U(new THREE.Color(1, .8, .55)),
  });

  const draw = (mat, target, clear = true) => { quad.material = mat; renderer.setRenderTarget(target); renderer.autoClear = clear; quad.render(renderer); renderer.autoClear = true; };
  function resize() {
    renderer.getDrawingBufferSize(size);
    if (size.x === w && size.y === h && scene3) return;
    w = size.x; h = size.y;
    [scene3, ao, bright, rays, ...chain].forEach((t) => t?.dispose());
    const depth = new THREE.DepthTexture(w, h); depth.type = THREE.UnsignedIntType;
    scene3 = rt(w, h, { depthBuffer: true, depthTexture: depth, samples: quality === 'high' ? 4 : 0 });
    ao = rt(w / 2, h / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    bright = rt(w / 2, h / 2); rays = rt(w / 4, h / 4);
    chain = [4, 8, 16, 32].map((k) => rt(w / k, h / k));
  }
  const api = {
    look: final.uniforms,
    setQuality(q) { quality = q; scene3?.dispose(); scene3 = null; },
    get quality() { return quality; },
    // sunDir: जगातली दिशा; rayStrength: 0 म्हणजे किरणं नाहीत
    render(scene, camera, sunDir, rayStrength, time) {
      if (quality === 'low') { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      resize();
      renderer.setRenderTarget(scene3); renderer.render(scene, camera);
      const depth = scene3.depthTexture, src = scene3.texture;
      const high = quality === 'high';
      if (high) {
        const u = aoMat.uniforms; u.tDepth.value = depth; u.invProj.value.copy(camera.projectionMatrixInverse); u.proj.value.copy(camera.projectionMatrix); u.texel.value.set(1 / w, 1 / h);
        draw(aoMat, ao);
      }
      brightMat.uniforms.tSrc.value = src; brightMat.uniforms.texel.value.set(1 / w, 1 / h); draw(brightMat, bright);
      let from = bright;
      for (const t of chain) { downMat.uniforms.tSrc.value = from.texture; downMat.uniforms.texel.value.set(1 / from.width, 1 / from.height); draw(downMat, t); from = t; }
      for (let i = chain.length - 2; i >= -1; i--) { const to = i < 0 ? bright : chain[i]; upMat.uniforms.tSrc.value = from.texture; upMat.uniforms.texel.value.set(1 / from.width, 1 / from.height); draw(upMat, to, false); from = to; }
      let gain = 0;
      if (rayStrength > 0 && sunDir) {
        sunScreen.set(sunDir.x, sunDir.y, sunDir.z, 0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
        if (sunScreen.w > 0) {
          const sx = sunScreen.x / sunScreen.w * .5 + .5, sy = sunScreen.y / sunScreen.w * .5 + .5;
          if (sx > -.6 && sx < 1.6 && sy > -.4 && sy < 1.7) { rayMat.uniforms.sun.value.set(sx, sy); rayMat.uniforms.tSrc.value = src; rayMat.uniforms.tDepth.value = depth; draw(rayMat, rays); gain = rayStrength; }
        }
      }
      const u = final.uniforms;
      u.tSrc.value = src; u.tBloom.value = bright.texture; u.tRays.value = rays.texture; u.tAO.value = ao.texture; u.tDepth.value = depth;
      u.invProj.value.copy(camera.projectionMatrixInverse); u.camWorld.value.copy(camera.matrixWorld); u.aoTexel.value.set(1 / ao.width, 1 / ao.height);
      u.useAO.value = high ? 1 : 0; u.rayGain.value = gain; u.time.value = time; u.exposure.value = renderer.toneMappingExposure;
      u.bloom.value = u.bloom.value || .55;
      draw(final, null);
    },
  };
  return api;
}
