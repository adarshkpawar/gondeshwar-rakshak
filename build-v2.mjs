// नवी मोहीम: src/v2 + assets -> v2/index.html (स्वतंत्र एक फाईल). मूळ खेळ व tour यांना हात लागत नाही.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const gzipModels = { name: 'gzip-gabhara', setup: (b) => b.onLoad({ filter: /gabhara_[a-z]+\.glb$/ }, (a) => ({ contents: gzipSync(readFileSync(a.path), { level: 9 }), loader: 'binary' })) };
const out = await build({ entryPoints: ['src/v2/main.js'], define: { __INSPECT__: String(!!process.env.INSPECT), __VOICE_PACK__: '{}' }, plugins: [gzipModels], bundle: true, minify: true, format: 'iife', write: false,
  loader: { '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'binary', '.hdr': 'binary', '.mp3': 'binary' }, legalComments: 'inline' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = readFileSync('src/v2/template.html', 'utf8').replace('/*__GAME__*/', () => js);
mkdirSync('v2', { recursive: true });
writeFileSync(process.env.OUT || 'v2/index.html', html);
console.log(process.env.OUT || 'v2/index.html', (html.length / 1024).toFixed(0), 'KB');
