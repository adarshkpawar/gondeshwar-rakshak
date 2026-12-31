// src/ + assets/ -> एकच स्वतंत्र index.html (GitHub Pages वर किंवा double-click ने चालते)
import { script } from './src/dialogue.js';
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
// गाभाऱ्याची मॉडेल्स gzip करून घालतात (src/sanctum.js ती browser मध्ये उघडते)
const gzipModels = { name: 'gzip-gabhara', setup: (b) => b.onLoad({ filter: /gabhara_[a-z]+\.glb$/ }, (a) => ({ contents: gzipSync(readFileSync(a.path), { level: 9 }), loader: 'binary' })) };
// Only embed recordings whose spoken text matches the current subtitles.
const manifest = JSON.parse(readFileSync('assets/voice/script.json', 'utf8'));
const clips = {};
for (const { id, speaker, text } of script()) {
  const key = JSON.stringify([speaker, text]);
  if (JSON.stringify(manifest[id]) !== key) {
    console.warn('Missing or outdated voice, using subtitles:', id);
    continue;
  }
  clips[key] = readFileSync('assets/voice/' + id + '.mp3', 'base64');
}
const out = await build({ entryPoints: ['src/game.js'], define: { __INSPECT__:String(!!process.env.INSPECT), __VOICE_PACK__: JSON.stringify(clips) }, plugins: [gzipModels], bundle: true, minify: true, format: 'iife', write: false,
  loader: { '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'binary', '.hdr':'binary', '.mp3':'binary' }, legalComments: 'inline' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/template.html', 'utf8').replace('/*__GAME__*/', () => js);
writeFileSync('classic.html', html);
console.log('classic.html', (html.length / 1024).toFixed(0), 'KB');
