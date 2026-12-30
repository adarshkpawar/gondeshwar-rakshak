// रानात हवेत तरंगणारे कण आणि काजवे.
import * as THREE from 'three';

export function createMotes(scene, map, n = 320) {
  const pos = new Float32Array(n * 3), seed = [...Array(n)].map(() => [Math.random() * 30, Math.random() * 6, Math.random() * 30, Math.random() * 6.28]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map, color: new THREE.Color('#d9f27a').multiplyScalar(2.2), size: .09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.visible = false; scene.add(points);
  return (t, centre, amount) => {
    points.visible = amount > .05; if (!points.visible) return;
    mat.opacity = amount;
    const wrap = (v, c) => ((v - c) % 30 + 45) % 30 - 15 + c;
    seed.forEach(([x, y, z, p], i) => pos.set([wrap(x + Math.sin(t * .3 + p) * 1.2, centre.x), centre.y + .2 + y * .7 + Math.sin(t * .8 + p) * .25, wrap(z + Math.cos(t * .27 + p) * 1.2, centre.z)], i * 3));
    geo.attributes.position.needsUpdate = true;
  };
}
