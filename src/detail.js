import * as THREE from 'three';

// Split each triangle into four. Project edge midpoints toward the two
// tangent planes so rounded profiles improve even in silhouette.
function subdivide(source) {
  const g = new THREE.BufferGeometry(), src = source.attributes;
  const n = src.position.count, edges = new Map(), pairs = [], triangles = [];
  const midpoint = (a,b) => {
    const key = Math.min(a,b)*n + Math.max(a,b);
    if (!edges.has(key)) {
      edges.set(key, n + pairs.length);
      pairs.push([a,b]);
    }
    return edges.get(key);
  };
  const index = source.index.array;
  for (let i = 0; i < index.length; i+=3) {
    const a = index[i], b = index[i+1], c = index[i+2];
    const x = midpoint(a,b), y = midpoint(b,c), z = midpoint(c,a);
    triangles.push(a,x,z, b,y,x, c,z,y, x,y,z);
  }
  g.setIndex(triangles);
  const extend = attr => {
    const size = attr.itemSize, arr = attr.array;
    const out = new arr.constructor((n+pairs.length)*size);
    out.set(arr);
    pairs.forEach(([a,b],i) => {
      for (let j=0; j<size; j++) out[(n+i)*size+j] = (arr[a*size+j]+arr[b*size+j])*.5;
    });
    return new THREE.BufferAttribute(out,size);
  };
  for (const [name, attr] of Object.entries(src)) if (name !== 'normal') g.setAttribute(name,extend(attr));
  const {position, skinIndex, skinWeight} = g.attributes;
  const delta = new THREE.Vector3(), na = new THREE.Vector3(), nb = new THREE.Vector3(), point = new THREE.Vector3();
  pairs.forEach(([a,b],i) => {
    na.fromBufferAttribute(src.normal,a); nb.fromBufferAttribute(src.normal,b);
    delta.fromBufferAttribute(position,b).sub(point.fromBufferAttribute(position,a));
    if (na.dot(nb) > .2) {
      point.fromBufferAttribute(position,n+i)
        .addScaledVector(na,-delta.dot(na)*.125).addScaledVector(nb,delta.dot(nb)*.125);
      position.setXYZ(n+i,point.x,point.y,point.z);
    }
    // Merge bone influences by bone ID. Averaging the indices bends unrelated bones.
    const bones = new Map();
    for (const v of [a,b]) for (let j=4*v; j<4*v+4; j++) {
      const id = skinIndex.array[j];
      bones.set(id, (bones.get(id) || 0) + skinWeight.array[j]);
    }
    const best = [...bones].sort((a,b) => b[1]-a[1]).slice(0,4);
    const total = best.reduce((sum,p) => sum+p[1],0) || 1;
    for (let j=0; j<4; j++) {
      const [id,w] = best[j] || [0,0];
      skinIndex.array[(n+i)*4+j] = id;
      skinWeight.array[(n+i)*4+j] = w/total;
    }
  });
  g.morphTargetsRelative = source.morphTargetsRelative;
  if (source.morphAttributes.position) g.morphAttributes.position = source.morphAttributes.position.map(extend);
  g.computeVertexNormals();
  return g;
}

const levels = new WeakMap();
export function setDetail(actor, high) {
  actor.rig.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    if (!levels.has(mesh)) levels.set(mesh,{ base:mesh.geometry });
    const level = levels.get(mesh);
    if (high) level.fine ??= subdivide(level.base);
    mesh.geometry = high ? level.fine : level.base;
  });
}
