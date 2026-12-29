import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {stops} from './stops.js';
const pack = {name:'assets',setup(b){
  // The tour has its own narration and no battle or score track.
  b.onLoad({filter:/\.mp3$/},()=>({contents:'export default null'}));
  b.onLoad({filter:/gabhara_.*\.glb$/},({path})=>({contents:gzipSync(readFileSync(path)),loader:'binary'}));
}};
const script=JSON.parse(readFileSync('tour/voice/script.json','utf8'));
const clips=stops.map(s=>{
  if(script[s.id]?.[1]!==s.body) throw new Error('Outdated tour narration '+s.id);
  return readFileSync('tour/voice/'+s.id+'.mp3','base64');
});
const {outputFiles}=await build({entryPoints:['tour/main.js'],bundle:true,format:'iife',write:false,
  minify:true,plugins:[pack],define:{__INSPECT__:String(!!process.env.INSPECT),__VOICE_PACK__:"{}",__NARRATION__:JSON.stringify(clips)},
  loader:{'.glb':'binary','.webp':'dataurl','.jpg':'dataurl','.hdr':'binary','.png':'dataurl'}});
const html=readFileSync('tour/layout.html','utf8').replace('/*BUNDLE*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
writeFileSync('tour/index.html',html);
console.log('Standalone tour',Math.round(html.length/1024),'KiB');
