// जागेनुसार वातावरण: सावल्यांचं रान आणि शापित वाडा आपलं स्वतःचं आकाश, धुकं आणि रंग घेऊन येतात.
import * as THREE from 'three';

const C = (c) => new THREE.Color(c);
const { lerp, smoothstep } = THREE.MathUtils;
const FOREST = { x: -225, z: 195 }, WADA = { x: 40, z: -300 };
const BASE = { tint: C('#ffffff'), shadow: C('#e6ecff'), mist: C('#c9b49a') };
const JUNGLE = { fog: C('#3f5236'), tint: C('#e6f5d4'), shadow: C('#a9cbb4'), mist: C('#6f8a68'), ray: C('#e9f0a8') };
const CURSED = { fog: C('#3b1f4f'), tint: C('#e2d4ff'), shadow: C('#b6a2e0'), mist: C('#56306c'), sun: C('#a593f0') };

export const jungleWeight = (x, z) => smoothstep(125 - Math.hypot(x - FOREST.x, z - FOREST.z), 0, 55);
export const wadaWeight = (x, z) => smoothstep(210 - Math.hypot(x - WADA.x, z - WADA.z), 0, 120);

export function createZones() {
  const z = { jungle: 0, wada: 0 };
  return {
    z,
    // आकाश अद्ययावत होण्यापूर्वी: प्रदेश आणि पात्राची जागा यावरून वजनं
    sense(region, pos, dt, snap) {
      const j = region.id === 'hub' ? jungleWeight(pos.x, pos.z) : region.zone === 'jungle' ? 1 : 0;
      const w = region.id === 'hub' ? wadaWeight(pos.x, pos.z) : 0;
      const k = snap ? 1 : Math.min(1, dt * 1.6);
      z.jungle = lerp(z.jungle, j, k); z.wada = lerp(z.wada, w, k);
    },
    // आकाश आणि प्रदेशाची मूल्यं लागल्यानंतर
    apply({ sun, hemi, rim, fill, scene, renderer, look, indoor, flash, stormNow }) {
      const j = z.jungle, w = z.wada;
      hemi.intensity *= (indoor ? 1 : .88) * (1 - .05 * j) * (1 + .35 * w);
      hemi.color.lerp(CURSED.sun, w * .6);
      sun.intensity *= (indoor ? 1 : 1.12) * (1 - .1 * j) * (1 + .5 * w);
      fill.intensity = .8 + 2.6 * j + 7 * w; fill.color.set('#ffe2c0').lerp(JUNGLE.ray, j * .5).lerp(CURSED.sun, w * .7);
      sun.color.lerp(CURSED.sun, w * .7);
      scene.fog.color.lerp(JUNGLE.fog, j * .9).lerp(CURSED.fog, w);
      scene.fog.density = lerp(lerp(scene.fog.density, .014, j), .0085, w);
      scene.environmentIntensity *= (1 - .15 * j) * (1 - .15 * w);
      rim.intensity = .55 + .5 * j + 1.5 * w; rim.color.set('#9fb8ff').lerp(CURSED.sun, w);
      renderer.toneMappingExposure = 1.1 * (1 + .14 * j) * (1 + .22 * w) + flash * 1.1;
      hemi.intensity += flash * 2.2;
      look.tint.value.copy(BASE.tint).lerp(JUNGLE.tint, j).lerp(CURSED.tint, w);
      look.shadowTint.value.copy(BASE.shadow).lerp(JUNGLE.shadow, j).lerp(CURSED.shadow, w);
      look.mistColor.value.copy(BASE.mist).lerp(JUNGLE.mist, j).lerp(CURSED.mist, w);
      look.mist.value = indoor ? 0 : lerp(lerp(.0035, .026, j), .013, w) * (1 - .5 * stormNow * (1 - w));
      look.mistHeight.value = lerp(lerp(2.5, 3.2, j), 5, w);
      look.contrast.value = 1.12 + .04 * w; look.saturation.value = 1.08 - .16 * w + .02 * j; look.vignette.value = .3 + .1 * j + .16 * w;
      look.rayColor.value.set('#ffcf8a').lerp(JUNGLE.ray, j).lerp(CURSED.sun, w);
      return (.22 + .75 * j) * (1 - .8 * w);   // सूर्यकिरणांचा जोर
    },
  };
}
