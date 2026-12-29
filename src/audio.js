// संवाद व इतर आवाज एकाच WebAudio mixer मधून ऐकू येतात.
import { voiceLine } from './dialogue.js';
import score from '../assets/sound/music.mp3';
import splash from '../assets/sound/splash.mp3';
import clang from '../assets/sound/clang.mp3';
import thunder from '../assets/sound/thunder.mp3';
let ac, master, music;
const buffers = {};
function playClip(name, volume, rate = 1, offset = 0) {
  if (!buffers[name]) return;
  const source = ac.createBufferSource(), gain = ac.createGain();
  source.buffer = buffers[name];
  source.playbackRate.value = rate;
  source.loop = name === 'score';
  gain.gain.value = volume;
  source.connect(gain).connect(source.loop ? music : master);
  source.start(0, offset);
}
export let muted = false;
export function initAudio() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.5; music.connect(master);
  for (const [name, bytes] of Object.entries({score,splash,clang,thunder})) {
    if (!bytes) continue;
    ac.decodeAudioData(bytes.slice().buffer).then(buffer => {
      buffers[name] = buffer;
      if (name === 'score') playClip(name, .87);
    }).catch(err => console.warn('Audio unavailable', name, err));
  }
  setInterval(ambience, 250);
}
export let intensity = 0;
export function setIntensity(v) { intensity = v; }
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; }
function tone(f, dur, type = 'sine', vol = 0.2, slide = 0, out = master) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  if (!ac) return;
  const n = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = n; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start();
}
// कथेतील आवाज: अंधार, उजेड, नवा अध्याय, दिवा
export function cue(name) {
  if (!ac || muted) return;
  const later = (ms, ...a) => setTimeout(() => tone(...a), ms);
  if (name === 'dark') { tone(58, 4, 'sawtooth', 0.2, 12); tone(61, 4, 'sawtooth', 0.16, -9); noise(2.6, 0.22, 160); }
  else if (name === 'light') [523, 659, 784, 1047].forEach((f, i) => later(i * 170, f, 1.6, 'sine', 0.13));
  else if (name === 'chapter') { tone(72, 0.7, 'sine', 0.34, -32); tone(392, 1.3, 'triangle', 0.11); later(230, 587, 1.5, 'triangle', 0.09); }
  else if (name === 'diya') { noise(0.25, 0.16, 1400); tone(660, 0.55, 'sine', 0.12, 230); }
}
// वातावरण: दिवसा पाखरे, रात्री रातकिडे
let night = 0;
export function setNight(v) { night = v; }
function ambience() {
  if (intensity > 0 || Math.random() > 0.05) return;
  if (night < 0.4) { const f = 2100 + Math.random() * 900; tone(f, 0.09, 'sine', 0.022, 700, music); setTimeout(() => tone(f * 1.1, 0.07, 'sine', 0.018, -500, music), 120); }
  else for (let i = 0; i < 4; i++) setTimeout(() => tone(4300, 0.035, 'sine', 0.012, 0, music), i * 55);
}
export const sfx = {
  swing: () => noise(0.14, 0.35, 900),
  hit: () => { playClip('clang', .56, .78 + Math.random()*.34, .18); noise(.11, .4, 240); },
  thunder: () => playClip('thunder', .88),
  water: kind => playClip('splash', kind === 'enter' ? .9 : kind === 'step' ? .32 : .24,
    .87 + Math.random()*.34, kind === 'stroke' ? .17 : .035),
  kill: () => { tone(500, 0.35, 'sawtooth', 0.12, -440); },
  hurt: () => tone(220, 0.25, 'sawtooth', 0.22, -140),
  jump: () => tone(300, 0.14, 'sine', 0.14, 260),
  dodge: () => noise(0.2, 0.25, 500),
  pickup: () => { tone(880, 0.12, 'sine', 0.2); setTimeout(() => tone(1320, 0.2, 'sine', 0.2), 90); },
  bell: () => [1, 2.76, 5.4].forEach((m, i) => tone(523 * m, 2 - i * 0.5, 'sine', 0.18 / (i + 1))),
  blast: () => { tone(120, 0.7, 'sawtooth', 0.3, -85); noise(0.6, 0.6, 600); },
  shoot: () => tone(700, 0.25, 'square', 0.07, -500),
  conch: () => tone(233, 1.6, 'sawtooth', 0.14, 30),
};

// A new line cancels both active speech and any previous decode still in flight.
const clips = __VOICE_PACK__;
let current, analyser;
const samples = new Float32Array(512);
export function stopVoice() {
  current?.source?.stop();
  current = null;
  if (ac) music.gain.setTargetAtTime(0.5, ac.currentTime, 0.18);
}
export function speaking() { return !!current && ac.state === 'running'; }
export function speechLevel(who) {
  if (!analyser || current?.who !== who) return 0;
  analyser.getFloatTimeDomainData(samples);
  let power = 0;
  for (const v of samples) power += v * v;
  return Math.min(1, Math.sqrt(power / samples.length) * 6);
}
export async function speak(rows, female) {
  stopVoice();
  if (!ac) return;
  const take = current = {};
  try {
    for (const row of rows) {
      const { speaker, text } = voiceLine(row, female);
      const encoded = clips[JSON.stringify([speaker, text])];
      if (!encoded) continue;
      const buffer = await ac.decodeAudioData(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer);
      if (current !== take) return;
      if (!analyser) {
        analyser = ac.createAnalyser();
        analyser.fftSize = samples.length;
        analyser.connect(master);
      }
      take.who = row[0];
      const source = take.source = ac.createBufferSource();
      source.buffer = buffer;
      source.connect(analyser);
      music.gain.setTargetAtTime(0.15, ac.currentTime, 0.04);
      await new Promise(resolve => {
        source.onended = resolve;
        source.start();
      });
      if (current !== take) return;
    }
  } catch (err) {
    console.warn('Dialogue audio unavailable', err);
  } finally {
    if (current === take) stopVoice();
  }
}

export function footfall(surface, force) {
  if (!ac || muted) return;
  const pitch = 0.92 + Math.random() * 0.16;
  const stone = surface === 'stone';
  tone((stone ? 144 : 96) * pitch, 0.1, 'sine', 0.16 * force, -62);
  noise(stone ? 0.05 : 0.15, (stone ? 0.17 : 0.22) * force, (stone ? 2050 : surface === 'grass' ? 3400 : 950) * pitch);
}
