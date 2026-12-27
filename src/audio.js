// सर्व आवाज WebAudio ने तयार — कोणतीही बाहेरची फाईल नाही.
let ac, master, music, timer, step = 0;
export let muted = false;
export function initAudio() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.5; music.connect(master);
  for (const f of [110, 164.8]) { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.frequency.value = 420; g.gain.value = 0.035; o.connect(lp).connect(g).connect(music); o.start(); }
  timer = setInterval(beat, 210);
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
// ढोल-ताशा ताल; लढाईत दाट होतो
function beat() {
  if (!ac || muted) return;
  const s = step++ % 16;
  if (intensity > 0) {
    if ([0, 3, 6, 8, 11].includes(s)) tone(95, 0.18, 'sine', 0.32, -55, music);
    if (s % 2 === 1 || intensity > 1) noise(0.04, 0.12, 3200);
  } else if (s % 8 === 0) tone(80, 0.25, 'sine', 0.12, -40, music);
  const rag = [440, 494, 587, 659, 740, 880];
  ambience();
  if (s % 4 === 0 && Math.random() < 0.55) tone(rag[(Math.random() * rag.length) | 0], 0.7, 'triangle', 0.07, 0, music);
}
export const sfx = {
  swing: () => noise(0.14, 0.35, 900),
  hit: () => { tone(160, 0.12, 'square', 0.18, -90); noise(0.08, 0.3, 1800); },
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
