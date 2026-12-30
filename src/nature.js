// परिसर: जमीन (कोरडी माती, गवताचे पट्टे, दूरची शेते), तलाव, आकाश, डोंगर, गाव, झाडे, वास्तू-साहित्य, माणसे आणि पक्षी.
import * as THREE from 'three';
import { rnd, between, value, fbm, ss, canvas, texture } from './util.js';
import { daylight } from './daylight.js';
import { buildSky, noiseTexture } from './sky.js';
import { buildLandscape } from './landscape.js';
import { plantTrees, plantGround } from './flora.js';
import { buildSurroundings } from './surroundings.js';
import { buildLake, lakeDepth } from './lake.js';
import { buildLife } from './life.js';

const small = matchMedia('(pointer:coarse)').matches;

// ---------- जमिनीची चित्रे ----------
function lawnTexture() {
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = '#6f8040'; g.fillRect(0, 0, 512, 512);
  const wrap = (x, y, draw) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -60 && x + ox < 572 && y + oy > -60 && y + oy < 572) draw(x + ox, y + oy); };
  for (let i = 0; i < 90; i++) {   // गडद/उजळ डाग
    const x = rnd() * 512, y = rnd() * 512, r = between(14, 56), hue = between(50, 96), a = between(0.18, 0.45), l = between(24, 48);
    wrap(x, y, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `hsla(${hue},40%,${l}%,${a})`); gr.addColorStop(1, `hsla(${hue},40%,${l}%,0)`); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); });
  }
  g.lineWidth = 1.5; g.lineCap = 'round';
  for (let i = 0; i < 15000; i++) {
    const x = rnd() * 512, y = rnd() * 512, dx = between(-4, 4), dy = between(-7, 7);
    g.strokeStyle = rnd() < 0.14 ? `hsl(${between(40, 56)},${between(30, 48)}%,${between(46, 66)}%)` : `hsl(${between(64, 100)},${between(28, 54)}%,${between(20, 48)}%)`;
    wrap(x, y, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + dx, py + dy); g.stroke(); });
  }
  return texture(c);
}
function soilTexture() {   // फिकट कोरडी माती, खडे आणि वाळके गवत
  const c = canvas(512), g = c.getContext('2d');
  g.fillStyle = '#967e62'; g.fillRect(0, 0, 512, 512);
  const wrap = (x, y, draw) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -70 && x + ox < 582 && y + oy > -70 && y + oy < 582) draw(x + ox, y + oy); };
  for (let i = 0; i < 120; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = between(14, 66), col = rnd() < 0.5 ? '116,90,66' : '196,174,140', a = between(0.14, 0.42);
    wrap(x, y, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); });
  }
  for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(${rnd() < 0.55 ? '78,60,44' : '238,224,196'},${between(0.14, 0.5)})`; g.fillRect(rnd() * 512, rnd() * 512, between(1, 3.2), between(1, 3.2)); }
  for (let i = 0; i < 460; i++) {   // खडे: सावलीसह
    const x = rnd() * 512, y = rnd() * 512, r = between(1.4, 5), v = between(95, 180);
    wrap(x, y, (px, py) => { g.fillStyle = 'rgba(60,44,30,0.4)'; g.beginPath(); g.ellipse(px + 1.5, py + 2, r, r * 0.72, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v + 14},${v + 2},${v - 14})`; g.beginPath(); g.ellipse(px, py, r, r * 0.72, 0, 0, 7); g.fill(); });
  }
  for (let i = 0; i < 420; i++) { const x = rnd() * 512, y = rnd() * 512; g.strokeStyle = `hsl(${between(38, 56)},${between(30, 45)}%,${between(44, 68)}%)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + between(-9, 9), y + between(-9, 9)); g.stroke(); }
  return texture(c);
}

// ० = गवत, १ = उघडी माती. प्रत्यक्ष आवारात बहुतेक फिकट कोरडी माती, मधे गवताचे पट्टे.
export function soilAt(x, z) {
  let s = 0.8 - 0.72 * ss(fbm(x * 0.07 + 40, z * 0.07), 0.47, 0.62) - 0.22 * ss(fbm(x * 0.21, z * 0.21 + 9), 0.55, 0.72);
  const near = (d, w, k) => { s = Math.max(s, k * (1 - ss(d, w * 0.35, w))); };
  const ax = Math.abs(x), az = Math.abs(z);
  if (x > 22 && x < 58) near(az - 2.3, 2.6, 0.95);                                 // वाटेच्या कडा
  if (az > 18 && az < 44) near(Math.abs(x - 1.5) - 2.3, 2.6, 0.95);
  if (ax < 29 && az < 24) near(Math.max(ax - 23, az - 18), 5, 1);                  // जगतीभोवती पायदळी माती
  near(Math.abs(x + 31.5 + Math.sin(z * 0.11) * 3.2) + (az > 33 ? (az - 33) * 0.6 : 0), 2.1, 0.95);   // पायवाट
  near(Math.hypot(x + 48, z - 26), 7, 0.9); near(Math.hypot(x - 52, z - 40), 7, 0.9);   // वडाखाली
  const bank = -lakeDepth(x, z); if (bank < 7) s = Math.min(s, 0.2 + ss(bank, 2, 7) * 0.8);   // काठावर ओलावा, हिरवळ
  return s;
}

function ground(world, noise) {
  // मध्यभागी दाट, दूर विरळ जाळी
  const seg = small ? 130 : 170, g = new THREE.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3), soil = new Float32Array(p.count);
  const warp = (u) => 480 * (0.2 * u + 0.8 * u * u * u);
  const base = new THREE.Color(1, 1, 1), dry = new THREE.Color(1.4, 1.16, 0.8), deep = new THREE.Color(0.74, 0.9, 0.72), c = new THREE.Color(), bed = new THREE.Color(0.35, 0.34, 0.28);
  const plots = [[1.04, 1.18, 0.66, 0], [0.7, 0.88, 0.62, 0], [1.6, 1.34, 0.72, 0], [1.1, 1.0, 0.85, 0.9], [0.95, 1.05, 0.9, 0], [1.0, 0.86, 0.72, 0.95], [1.9, 1.62, 0.5, 0]];
  for (let i = 0; i < p.count; i++) {
    const x = warp(p.getX(i)), z = warp(p.getZ(i)), r = Math.hypot(x, z), depth = lakeDepth(x, z);
    p.setXYZ(i, x, -ss(depth, 0, 3.5) * 1.5, z); uv.setXY(i, x / 4.2, z / 4.2);
    c.copy(base).lerp(dry, ss(fbm(x * 0.038, z * 0.038), 0.46, 0.72)).lerp(deep, ss(fbm(x * 0.09 + 17, z * 0.09), 0.54, 0.74));
    let s = soilAt(x, z);
    const far = ss(r, 100, 130);
    if (far > 0 && depth < -8) {   // बांधांनी विभागलेली शेते
      const i2 = Math.floor((x + 700) / 23), j2 = Math.floor((z + 700) / 19), k = plots[Math.floor(value(i2 * 7.3 + 0.5, j2 * 5.1 + 0.5) * 97) % plots.length];
      c.lerp(new THREE.Color(k[0], k[1], k[2]), far); s = THREE.MathUtils.lerp(s, k[3], far);
    }
    if (depth > 0) c.lerp(bed, ss(depth, 0, 1.6));
    c.multiplyScalar(0.9 + fbm(x * 0.3, z * 0.3) * 0.2).toArray(col, i * 3); soil[i] = s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSoil', new THREE.BufferAttribute(soil, 1));
  g.computeVertexNormals();
  const soilMap = soilTexture();
  const mat = new THREE.MeshStandardMaterial({ map: lawnTexture(), vertexColors: true, roughness: 1, envMapIntensity: 0.4 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.soilMap = { value: soilMap }; s.uniforms.noiseMap = { value: noise };
    s.vertexShader = 'attribute float aSoil;\nvarying float vSoil;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil=aSoil;');
    s.fragmentShader = 'uniform sampler2D soilMap;\nuniform sampler2D noiseMap;\nvarying float vSoil;\n' + s.fragmentShader.replace('#include <color_fragment>', `
{ float macro=texture2D(noiseMap,vMapUv*0.043).r, fine=texture2D(noiseMap,vMapUv*0.21).g;
  vec3 turf=diffuseColor.rgb*vColor*(0.74+macro*0.56);
  vec3 earth=texture2D(soilMap,vMapUv*0.79+vec2(0.37,0.11)).rgb*(0.76+macro*0.4)*mix(vec3(1.),min(vColor,vec3(1.1)),0.35);
  float bare=smoothstep(0.36,0.66,vSoil+(fine-0.5)*0.95+(macro-0.5)*0.12);
  diffuseColor.rgb=mix(turf,earth,bare); }`);
  };
  mat.customProgramCacheKey = () => 'ground';
  const mesh = new THREE.Mesh(g, mat); mesh.position.y = -0.02; mesh.receiveShadow = true; world.add(mesh);
}

export function buildNature(scene, world, collide, blocked, quiet = false, game = false, period = false) {
  const time = { value: 0 }, noise = noiseTexture();
  // वाटा, रस्ता, फलक, तलाव यांवर गवत नको
  const paved = (x, z) => blocked(x, z) || (game && z>39 && z<86 && Math.abs(x)<38) || (Math.abs(z) < 2.7 && x > 0 && x < 60) || (x > -1.2 && x < 4.3 && z > -43) || (x > 54 && x < 60 && Math.abs(z) < 7) || Math.hypot(x - 25.5, z - 8.5) < 0.9 || lakeDepth(x, z) > -0.4;

  ground(world, noise);
  const light = daylight();
  buildLake(world, time, noise, light);
  const trees = plantTrees(world, collide, time, small, game || !quiet);
  const windmills = quiet ? null : buildLandscape(world, time, small, trees);
  plantGround(world, time, small, { blocked: paved, soilAt, noise: fbm });
  const props = buildSurroundings(world, collide, time, small, !quiet, period);

  // आकाश (ढग shader मध्ये); कॅमेराही येथूनच मिळतो
  const sky = buildSky(time, noise, light); scene.add(sky);
  let camera = null; sky.onBeforeRender = (renderer, s, cam) => { camera = cam; };
  const life = quiet ? null : buildLife(world, small);

  // शिखराभोवती घिरट्या घालणारी पाखरे
  const birdMat = new THREE.MeshBasicMaterial({ color: '#20232a', side: THREE.DoubleSide });
  const birds = [...Array(9)].map((_, i) => {
    const b = new THREE.Group(), wings = [-1, 1].map((k) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, k * 0.55, 0, -0.06, 0, 0, -0.09], 3));
      const m = new THREE.Mesh(g, birdMat); b.add(m); return m;
    });
    world.add(b); return { b, wings, r: 9 + rnd() * 16, h: 17 + rnd() * 9, s: 0.14 + rnd() * 0.14, o: i * 1.7 };
  });

  let last = 0;
  return {
    sky, light,
    update(t) {
      const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
      time.value = t;
      windmills?.(t); props.update(t); life?.update(t, dt, camera);
      for (const q of birds) {
        const a = t * q.s + q.o; q.b.position.set(-5 + Math.cos(a) * q.r, q.h + Math.sin(a * 2.3) * 1.2, Math.sin(a) * q.r); q.b.rotation.y = -a;
        const f = Math.sin(t * 7 + q.o) * 0.6; q.wings[0].rotation.z = -f; q.wings[1].rotation.z = f;
      }
    },
  };
}
