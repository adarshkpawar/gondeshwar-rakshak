// src/ + assets/ -> एकच स्वतंत्र index.html (GitHub Pages वर किंवा double-click ने चालते)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
// गाभाऱ्याची मॉडेल्स gzip करून घालतात (src/sanctum.js ती browser मध्ये उघडते)
const gzipModels = { name: 'gzip-gabhara', setup: (b) => b.onLoad({ filter: /gabhara_[a-z]+\.glb$/ }, (a) => ({ contents: gzipSync(readFileSync(a.path), { level: 9 }), loader: 'binary' })) };
const out = await build({ entryPoints: ['src/game.js'], plugins: [gzipModels], bundle: true, minify: true, format: 'iife', write: false,
  loader: { '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'binary' }, legalComments: 'inline' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/template.html', 'utf8').replace('/*__GAME__*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0), 'KB');
