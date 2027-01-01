// Run during packaging only. Retain the original Blender vertex attributes,
// emit compact alternate index buffers for small screens and middle distance.
import {MeshoptSimplifier as simplify} from 'meshoptimizer';
import fs from 'node:fs';
await simplify.ready;
const data=Buffer.from(fs.readFileSync('prototype.js','utf8').match(/var Pd = be\("([^"]+)"/)[1],'base64');
const end=20+data.readUInt32LE(12);
const gltf=JSON.parse(data.subarray(20,end));
function read(id){
  const a=gltf.accessors[id],view=gltf.bufferViews[a.bufferView];
  const type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  if(!type||view.byteStride)throw Error('Unexpected pillar buffer format');
  return new type(data.buffer,data.byteOffset+end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
}
const result={};
for(const mesh of gltf.meshes){
  const p=mesh.primitives[0],pos=read(p.attributes.POSITION),indices=Uint32Array.from(read(p.indices));
  const [next]=simplify.simplify(indices,pos,3,Math.floor(indices.length*.24/3)*3,.0035);
  if(process.argv.includes('--stats'))console.error(mesh.name,indices.length/3,next.length/3);
  if(next.length===indices.length)continue;
  if(pos.length/3>65535)throw Error("Carving needs a larger index format");
  result[mesh.name]=Buffer.from(Uint16Array.from(next).buffer).toString('base64');
}
process.stdout.write(JSON.stringify(result));
