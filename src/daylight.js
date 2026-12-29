// One light direction and palette for the stone, water, distant hills and sky.
// Chapter progress is the time of day. The prologue and finale can reverse it.
import * as THREE from 'three';

const frames = [
  // time, azimuth, elevation, strength, sun, fill, horizon, zenith, cloud shadow
  [0,    26, 33, 4.1, '#ffdfae', '#d4e3fd', '#e6dac5', '#3676ab', '#8a98b0'],
  [0.12, 91, 56, 3.9, '#fff0d3', '#c6ddfc', '#c3d6df', '#2365a5', '#8798af'],
  [0.26,155, 28, 4.2, '#ffd197', '#f0dfcd', '#ffd59c', '#4e79a1', '#a4887c'],
  [0.42,190, 14, 4.3, '#ffab62', '#ffdfbe', '#ffb265', '#505782', '#925963'],
  [0.56,195,  3, 1.1, '#ff8457', '#dababa', '#e5806b', '#303565', '#582f50'],
  [0.70,202, 23, 0.9, '#b0c9ff', '#a7b3eb', '#584674', '#101440', '#212044'],
  [0.85,215, 39, 1.45, '#a3c6ff', '#a1bafa', '#233055', '#060c25', '#10162f'],
].map(([time, a, e, power, ...colors]) => ({
  time, a: THREE.MathUtils.degToRad(a), e: THREE.MathUtils.degToRad(e),
  power, colors: colors.map(c => new THREE.Color(c)),
}));

export function daylight() {
  const uniforms = {
    storm: {value:0}, sunDir: { value: new THREE.Vector3() }, dusk: { value: 0 }, night: { value: 0 },
    horizon: { value: new THREE.Color() }, zenith: { value: new THREE.Color() },
    cloudBase: { value: new THREE.Color() }, sunTint: { value: new THREE.Color() }
  };
  function update(k, sun, hemi, scene) {
    const end = frames.findIndex((f, i) => i > 0 && k <= f.time);
    const hi = end < 0 ? frames.length - 1 : end, low = frames[hi - 1], high = frames[hi];
    const t = THREE.MathUtils.clamp((k - low.time) / (high.time - low.time), 0, 1);
    const mix = (v, w) => THREE.MathUtils.lerp(v, w, t);
    const a = mix(low.a, high.a), e = mix(low.e, high.e);
    const u = uniforms;
    u.sunDir.value.set(Math.cos(e)*Math.cos(a), Math.sin(e), Math.cos(e)*Math.sin(a));
    u.dusk.value = THREE.MathUtils.smoothstep(k, 0.16, 0.42);
    u.night.value = THREE.MathUtils.smoothstep(k, 0.51, 0.76);
    [sun.color, hemi.color, u.horizon.value, u.zenith.value, u.cloudBase.value]
      .forEach((c, i) => c.copy(low.colors[i]).lerp(high.colors[i], t));
    u.sunTint.value.copy(sun.color);
    sun.intensity = mix(low.power, high.power);
    scene.fog.color.copy(u.horizon.value);
    scene.fog.density = 0.0053 + 0.0025 * u.dusk.value;
    scene.environmentIntensity = 0.41 - 0.24 * u.night.value;
  }
  return { uniforms, update };
}

// Linear radiance, including the broad forward-scattering halo and solar disc.
export const atmosphere = `
uniform vec3 sunDir, sunTint, horizon, zenith, cloudBase;
uniform float dusk, night;
vec3 skylight(vec3 d) {
  float up = max(0., d.y);
  float sun = max(0.,dot(d,sunDir));
  vec3 col = mix(horizon, zenith, 1.-exp(-up*3.3));
  float strength = mix(1.,.055,night);
  col += sunTint * strength * (pow(sun,7.)*.48 + pow(sun,65.)*.85 + pow(sun,870.)*1.2);
  return col;
}
`;
