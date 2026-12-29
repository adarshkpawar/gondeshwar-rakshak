// कथा: संवाद, चलचित्र-दृश्ये (cinematics), अध्याय, आणि प्रत्येक अध्यायातील छोटे (लढाई नसलेले) काम.
// कथा पूर्णपणे काल्पनिक आहे. मंदिराविषयीची माहिती फक्त प्रस्तावनेच्या पहिल्या दोन ओळी आणि ℹ️ ओळींत.
import { BEL_BRANCHES, COLOURS } from './grounds.js';
import { TEXT, inflect } from './dialogue.js';
import { pickup } from './props.js';
import * as THREE from 'three';
import { makeAaji, animateAaji, makeChiku, makeEnemy, makeHero, animateHero } from './chars.js';
import { makeHuman } from './human.js';
import { Rig, animate } from './anim.js';
import { groundHeight, colliders, SHRINES } from './world.js';
import { sfx, cue, setNight, initAudio, speak, speaking, stopVoice, speechLevel } from './audio.js';

const $ = (id) => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DEV = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
const smooth = (k) => (k = Math.min(1, Math.max(0, k))) * k * (3 - 2 * k);

// ---------- मजकूर ----------  who: n=निवेदक h=नायक a=आजी c=चिकू t=तमासुर d=दीपक i=माहिती
// {h} = नायकाचे नाव, [पुल्लिंग|स्त्रीलिंग]
const NAMES = { n: '', a: 'गोदा आजी', c: 'चिकू', t: 'तमासुर', d: 'दीपक', i: 'मंदिराविषयी' };
const CHAPTERS = [
  ['प्रस्तावना', 'त्रिपुरारीची चाहूल', ['intro']],
  ['अध्याय १', 'पहिला दिवा', ['c1', 'c1done', 'p1']],
  ['अध्याय २', 'हरवलेला नाद', ['c2', 'c2done', 'p2']],
  ['अध्याय ३', 'सूर्याची साक्ष', ['c3', 'c3done', 'p3']],
  ['अध्याय ४', 'आईची रांगोळी', ['c4', 'c4done', 'p4']],
  ['अध्याय ५', 'अंधाराचं नाव', ['c5', 'nandi', 'half']],
  ['उपसंहार', 'दीपोत्सव', ['end']],
];
const CREDITS = `<h2>गोंदेश्वर रक्षक</h2><p>हर हर महादेव 🙏</p>
<h3>पात्रे</h3><p>{h}<br>गोदा आजी<br>चिकू<br>दीपक (तमासुर)</p>
<h3>स्थळ</h3><p>गोंदेश्वर मंदिर, सिन्नर (जि. नाशिक)<br>3D मॉडेल ही कलात्मक पुनर्रचना आहे</p>
<h3>संदर्भ व्हिडिओ</h3><p>@kiran_harak</p>
<h3>तंत्र</h3><p>three.js · MakeHuman (CC0)<br>मराठी कृत्रिम आवाज · SYSPIN, IISc Bengaluru</p>
<h3>टीप</h3><p>तमासुर, दीपक, सुवर्ण कलश, गुप्त वाट आणि गुहा<br>पूर्णपणे काल्पनिक आहेत.</p>
<p>खऱ्या गोंदेश्वराला नक्की भेट द्या —<br>स्वच्छ ठेवा, कोरीव काम जपा.</p>
<h3>— समाप्त —</h3>`;

// ---------- अध्यायातील कामे ----------
const rangoliX = -8.25, rangoliZ = -10.8;
const ring8 = Array.from({length:8}, (_, i) =>
  [rangoliX + Math.cos(i*Math.PI/4)*1.7, rangoliZ + Math.sin(i*Math.PI/4)*1.7]);
const TASKS = [
  { type: 'diya', icon: '🪔', goal: 'दिवे लावा', at: [[-9.4, 11.1], [-11.6, 8.3], [-14.9, 8], [-17.9, 9], [-16.5, 13.75]] },
  { type: 'bell', icon: '🔔', goal: 'घंटेजवळ ⚔️ वार करा', at: [[9.9, 11.1]], need: 3 },
  { type: 'leaf', icon: '🌿', goal: 'बेलाच्या झाडांवरून पाने घ्या', at: BEL_BRANCHES.map(b => [b.x,b.z]) },
  { type: 'rangoli', icon: '🌸', goal: 'रांगोळी पूर्ण करा', at: [COLOURS, ...ring8], need: 8 },
  { type: 'nandi', icon: '🐂', goal: 'नंदीच्या कानात इच्छा सांगा', at: [[12.42, 0.25]] },
];
const STORM = .82, DAWN = .08;

export class Story {
  // g: game.js कडून { scene, camera, renderer, world, sun, hemi, aaji, chiku, beacon, P, hero(), heroDef(), dialog, toast, state(), setState, burst, resize, hasPortrait }
  constructor(g) {
    this.storm = false; this.reaction = null;
    // Fixed light count avoids shader recompilation at each cut.
    this.key = new THREE.PointLight('#ffcf8b',0,6,1.6);
    g.scene.add(this.key);
    this.g = g; this.seq = null; this.task = null; this.done = new Set(); this.faces = {}; this.extras = new THREE.Group(); g.scene.add(this.extras);
    this.props = new THREE.Group(); g.scene.add(this.props); this.ownColliders = []; this.fly = []; this.mood = 0; this.moodTo = 0; this.chapT = 0; this.orbit = 0; this.look = V(0, 8, 0);
    try { this.seen = new Set(JSON.parse(localStorage.getItem('gr_story') || '[]')); } catch { this.seen = new Set(); }
    this.gold = new THREE.MeshStandardMaterial({ color: '#ffd04a', metalness: 0.65, roughness: 0.3, emissive: '#6a4400' });
    this.clay = new THREE.MeshStandardMaterial({ color: '#b5622c', roughness: 0.85, side: THREE.DoubleSide });
    this.flameMat = new THREE.MeshBasicMaterial({ color: '#ffc12e', toneMapped: false });
    this.glowTex = glowTexture();
    this.initMood();
    // Two steady lamps mark the east stair, separately from the quest lamps.
    this.entryLamps = [-3.3,3.3].map(z => {
      const item = { o:new THREE.Group() };
      this.diya(item);
      item.o.position.set(18.6,groundHeight(18.6,z),z);
      const halo = sprite(this.glowTex,'#ffac43',2.6,.85);
      halo.position.copy(item.flame.position);
      const light = new THREE.PointLight('#ff952f',0,10,1.65);
      light.position.set(.58,1.1,0);
      item.o.add(halo,light);
      g.scene.add(item.o);
      return {light,halo,flame:item.flame};
    });
    $('bBook').onclick = $('bStory').onclick = () => this.openBook();
    $('bookClose').onclick = () => this.closeBook();
    $('bookIntro').onclick = () => { this.closeBook(); this.replayIntro(); };
    addEventListener('keydown', (e) => {   // पुस्तक उघडे असताना कळा खेळापर्यंत जाऊ नयेत
      if (e.target.matches('input')) return;
      if ($('book').classList.contains('hide')) { if (e.code === 'KeyB' && !e.repeat && ['menu', 'play', 'pause', 'dialog'].includes(this.g.state())) this.openBook(); return; }
      e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyB') this.closeBook();
    }, true);
    addEventListener('pointerdown', (e) => { if (this.seq && !e.target.closest('button, #book, a')) this.advance(); });
  }

  // ----- मजकूर -----
  fmt(s) {
    const d = this.g.heroDef(), f = d.variant === 'woman';
    return inflect(s, f).replace(/\{h\}/g, () => esc(d.name));
  }
  voice(rows) { speak(rows, this.g.heroDef().variant === 'woman'); }
  name(who) { return who === 'h' ? this.g.heroDef().name : NAMES[who]; }
  mark(id) {
    if (this.seen.has(id)) return; this.seen.add(id);
    try { localStorage.setItem('gr_story', JSON.stringify([...this.seen])); } catch {}
  }
  // खेळ न थांबवता छोटा संवाद (चेहऱ्यासह)
  bark(id, sec = 5) {
    this.mark(id);
    this.voice(TEXT[id]);
    this.g.toast(TEXT[id].map(([w, s]) => `<span class="bk">${w === 'n' || w === 'i' ? '' : `<img src="${this.face(w)}" alt="">`}<span><b>${esc(this.name(w))}:</b> ${this.fmt(s)}</span></span>`).join(''), sec);
  }
  // क्रमाने संवाद; "वगळा" सर्व ओळी सोडून देतो
  talk(id, then) {
    this.mark(id);
    const chapter = Number(id.slice(1))-1;
    if (/^p[1-4]$/.test(id)) this.stageConversation(chapter);
    const lines = TEXT[id], end = () => { this.restoreConversation(); stopVoice(); $('skip').classList.add('hide'); this.g.setState('play'); then?.(); };
    const show = (i) => {
      const [w, s] = lines[i], last = i === lines.length - 1;
      this.g.dialog(this.name(w) || 'कथा', w === 'i' ? `<small>ℹ️ ${s}</small>` : this.fmt(s), w === 'i' ? null : this.face(w), last ? 'पुढे ▶' : `पुढे ▶ (${DEV(i + 1)}/${DEV(lines.length)})`, last ? end : () => show(i + 1));
      if (this.reaction) {
        const shot = w === 'i' ? this.reaction.insert : this.reaction[w] || this.reaction.two;
        Object.assign(this.reaction,{shot,w,time:0});
      }
      this.voice([lines[i]]);
      $('skip').classList.toggle('hide', last);
      $('skip').onclick = () => { $('dialog').classList.add('hide'); end(); };
    };
    show(0);
  }

  // Stage each conversation on the apron facing the shrine. Gameplay positions
  // stay untouched while the actors step into their marks for the reverse shots.
  stageConversation(chapter) {
    const g = this.g, hero = g.hero(), a = g.aaji.root, s = SHRINES[chapter];
    const cast = [hero.root, hero.rig, a, g.chiku].map(o=>({
      o, pos:o.position.clone(), q:o.quaternion.clone(), visible:o.visible,
    }));
    const dx = Math.sign(s.x), dz = Math.sign(s.z);
    const x = dx*8.25, z = dz*10.8, y = groundHeight(x,z);
    this.place(hero.root,x,z-.82*dz,x,z+.82*dz);
    this.place(a,x,z+.82*dz,x,z-.82*dz);
    this.place(g.chiku,x-.94*dx,z+.9*dz,x,z-.5*dz);
    hero.rig.rotation.set(0,0,0); hero.rig.position.set(0,0,0);
    a.visible = hero.root.visible = g.chiku.visible = true;
    const shot = (from, to, target) => ({ cam:[from,to], look:[target,target] });
    const shoulder = (side,eye) => shot(
      V(x-1.32*dx,y+1.59,z-side*dz), V(x-1.04*dx,y+1.52,z-.78*side*dz),
      V(x,y+eye-.21,z+side*.68*dz));
    const inserts = [
      [V(-11,3.15,6.8),V(-9.8,2.98,6.2),V(-9,2.65,4.36)],
      [V(-7.65,3.6,-7.25),V(-8.36,3.58,-6.34),V(-9,3.5,-4.65)],
      [V(-20,9,11),V(-18,11,8),V(-9,12,0)],
      [V(2.98,4.9,.22),V(2.68,5,.15),V(.5,6.2,0)]
    ];
    this.reaction = { cast, h:shoulder(-1,hero.V.eye_L[1]*hero.root.scale.y),
      a:shoulder(1,g.aaji.V.eye_L[1]*a.scale.y),
      c:shot(V(x-2*dx,y+1.15,z-.5*dz),V(x-1.7*dx,y+1,z-.28*dz),V(x-.94*dx,y+.57,z+.92*dz)),
      two:shot(V(x-3.3*dx,y+1.77,z),V(x-2.98*dx,y+1.5,z),V(x,y+1.27,z)),
      insert:shot(...inserts[chapter]) };
    document.body.classList.add('cine');
    $('dialog').classList.add('sub');
    $('toast').classList.remove('on');
  }
  restoreConversation() {
    if (!this.reaction) return;
    for (const {o,pos,q,visible} of this.reaction.cast) {
      o.position.copy(pos); o.quaternion.copy(q); o.visible=visible;
    }
    this.reaction = null; this.key.intensity=0;
    $('dialog').classList.remove('sub'); document.body.classList.remove('cine');
  }
  // ----- चेहरे: पात्रांच्या 3D model वरूनच काढलेली चित्रे -----
  face(w, def = this.g.heroDef()) {
    if (w === 'h' && def.portraits?.ready) return def.portraits.ready;
    const key = w === 'h' ? 'h_' + def.id + def.shirt : w;
    if (this.faces[key]) return this.faces[key];
    let obj, at, dist, bg;
    const human = (h, b) => { obj = h.root; const s = h.root.scale.y, e = h.V.eye_L; at = V(0, (e[1] - 0.035) * s, e[2] * s); dist = 0.78 * s; bg = b; };
    if (w === 'a') { const h = makeAaji(); animateAaji(h, 0, 0.1); human(h, '#8a5a2b'); }
    else if (w === 't') { human(makeEnemy('boss'), '#2a0d3a'); dist *= 1.05; }
    else if (w === 'd') human(this.makeDipak(), '#d99b2b');
    else if (w === 'c') { obj = makeChiku(); at = V(0, 0.77, 0.14); dist = 0.82; bg = '#2f6a45'; }
    else { human(makeHero(def), '#40332a'); dist *= 1.24; }
    const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.environment = this.g.scene.environment; scene.environmentIntensity = 0.5;
    const key1 = new THREE.DirectionalLight('#ffe9cc', 2.6); key1.position.set(1.2, 1.4, 2);
    const rim = new THREE.DirectionalLight('#b8c8ff', 1.8); rim.position.set(-2, 1, -1);
    scene.add(obj, key1, rim, new THREE.HemisphereLight('#dfe8ff', '#6a5540', 1.5));
    const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20); cam.position.set(at.x + dist * 0.42, at.y + dist * 0.04, at.z + dist * 1.0); cam.lookAt(at);
    // Keep the live framebuffer intact when a new speaker appears between frames.
    const R = this.g.renderer, previous = R.getRenderTarget(), n = 192;
    const target = new THREE.WebGLRenderTarget(n,n,{ colorSpace:THREE.SRGBColorSpace, samples:4 });
    const pixels = new Uint8Array(n*n*4);
    try {
      R.setRenderTarget(target);
      R.render(scene,cam);
      R.readRenderTargetPixels(target,0,0,n,n,pixels);
    } finally {
      R.setRenderTarget(previous);
      target.dispose();
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(n,n);
    for (let i=0; i<n; i++) image.data.set(pixels.subarray(i*n*4,(i+1)*n*4),(n-i-1)*n*4);
    ctx.putImageData(image,0,0);
    const url = canvas.toDataURL('image/jpeg',.9);
    obj.traverse((o) => o.geometry?.dispose());
    return (this.faces[key] = url);
  }
  makeDipak() {
    const h = makeHuman({ variant: 'man', skin: '#b47a55', pants: '#f1e8d0', pantsBottom: 0.2, dhoti: true, hair: '#141011', hairStyle: 'short', mustache: '#141011' });
    h.root.scale.setScalar(1.08); h.rigger = new Rig(h);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 28), new THREE.MeshStandardMaterial({ color: '#ff7a14', roughness: 0.8 }));
    sash.scale.set(1, 1.5, 0.75); sash.rotation.z = 0.62; h.attach('chest', sash, [0, h.rest.chest.y + 0.02, 0.0]);
    return h;
  }

  // ----- रात्र/संध्याकाळ -----
  initMood() {
    const p = []; let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 320; i++) { const a = r() * 6.283, y = 0.08 + r() * 0.92, c = Math.sqrt(1 - y * y); p.push(Math.cos(a) * c * 395, y * 395, Math.sin(a) * c * 395); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6dd', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.stars.visible = false;
    this.stars.renderOrder = -1;
    this.g.scene.add(this.stars);
  }
  lightEntry(k,t) {
    const amount = THREE.MathUtils.smoothstep(k,.36,.63);
    for (const {light,halo,flame} of this.entryLamps) {
      const flicker = 1 + .055*Math.sin(15*t+light.id) + .04*Math.sin(19*t);
      halo.visible = flame.visible = amount > .01;
      halo.material.opacity = .85 * amount * flicker;
      flame.scale.y = flicker;
      light.intensity = 19 * amount * flicker;
    }
  }
  applyMood(k) {
    if (this.g.state()==='menu' && this.night) k = .85;
    this.stars.material.opacity = this.storm ? 0 : THREE.MathUtils.smoothstep(k, 0.53, 0.84);
    this.stars.visible = this.stars.material.opacity > 0;
    setNight(k);
  }
  // दर frame (सर्व अवस्थांत)
  ambient(dt) {
    if (Math.abs(this.moodTo - this.mood) > 0.001) { this.mood += (this.moodTo - this.mood) * Math.min(1, dt * 1.8); this.applyMood(this.mood); }
    const night = this.g.state()==='menu' && $('night').checked;
    if (this.night !== night) {
      this.night = night;
      this.applyMood(this.mood);
    }
    const g = this.g;
    g.hero().expression(speechLevel('h'), dt);
    g.aaji.expression(speechLevel('a'), dt);
    this.tam?.h.expression(speechLevel('t'), dt);
    this.dipak?.h.expression(speechLevel('d'), dt);
    if (this.chapT > 0 && (this.chapT -= dt) <= 0) $('chap').classList.remove('on');
    if (this.g.state() === 'menu') this.moodTo = 0;
  }
  title(small, big, sec = 3.4) { $('chap').innerHTML = `<small>${small}</small><b>${big}</b>`; $('chap').classList.add('on'); this.chapT = sec; cue('chapter'); }

  // ----- अध्याय व कामे -----
  reset() {
    this.restoreConversation(); this.storm=false; this.endSeq(); this.task = null; this.done.clear(); this.fly = []; this.moodTo = 0;
    this.props.clear(); this.extras.clear(); this.g.beacon.visible = false; this.bellItem = null; this.dipak = null;
    for (const c of this.ownColliders) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); }
    this.ownColliders = []; this.halfSaid = false; this.introducedBoss = false; this.bossGlow = null; this.tam = null; this.g.chiku.visible = true;
    this.g.aaji.root.rotation.y = this.aajiRy ?? this.g.aaji.root.rotation.y;
    $('chap').classList.remove('on');
  }
  ready(stage) { return this.done.has(stage); }
  startStage(stage) {
    this.storm=true; this.mood=this.moodTo=STORM; this.applyMood(STORM); this.halfSaid = false; this.title(...CHAPTERS[stage + 1].slice(0, 2)); this.clearTask();
    if (this.done.has(stage)) return;
    const t = TASKS[stage], group = new THREE.Group(); this.props.add(group);
    const task = (this.task = { stage, ...t, count: 0, need: t.need || t.at.length, group, items: [], swing: 0, prev: 0, home: this.g.beacon.position.clone() });
    for (const [x, z] of t.at) {
      const y = groundHeight(x, z), o = new THREE.Group(); o.position.set(x, y, z); group.add(o);
      const item = { x, y, z, o, got: false };
      if (t.type === 'diya') this.diya(item);
      else if (t.type === 'bell') this.bell(item);
      else if (t.type === 'leaf') this.leaf(item, BEL_BRANCHES[task.items.length]);
      else if (t.type === 'rangoli' && !task.items.length) {
        item.colours = true;
        for (const [j, color] of ['#d32651', '#ffae23', '#178874'].entries()) {
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.21,.12,.15,24), this.clay);
          const powder = new THREE.Mesh(new THREE.ConeGeometry(.19,.15,24), new THREE.MeshStandardMaterial({color}));
          bowl.position.set((j-1)*.43,.13,0); powder.position.copy(bowl.position); powder.position.y += .15;
          o.add(bowl,powder);
        }
      }
      else if (t.type === 'rangoli') { const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: '#fff4dc' })); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; o.add(d); item.dot = d; }
      if (t.type !== 'bell') { item.glow = sprite(this.glowTex, t.type === 'leaf' ? '#9dff8a' : t.type === 'diya' ? '#a9c4ff' : '#ffcc55', t.type === 'nandi' ? 1.6 : 1.1, t.type === 'diya' ? 0.28 : 0.55); item.glow.position.y = t.type === 'nandi' ? 1.9 : 0.55; o.add(item.glow); }
      if (item.spin) item.glow.position.y = item.spin.position.y - .18;
      if (item.dot) o.visible = false;
      task.items.push(item);
    }
    this.goal();
    setTimeout(() => { if (this.task === task && this.g.state() === 'play') this.bark('c' + (stage + 1), 7); }, 600);
  }
  clearTask() { $('gather').classList.add('hide'); const t = this.task; if (t && !this.done.has(t.stage)) this.props.remove(t.group); this.task = null; this.g.beacon.scale.set(1, 1, 1); }
  goal() {
    const t = this.task; if (!t) return;
    if (this.needsColours()) { $('goal').textContent = 'गावच्या बाजारातून रंग घ्या'; return; }
    $('goal').textContent = `${t.icon} ${t.goal}${t.need > 1 ? ` · ${DEV(t.count)}/${DEV(t.need)}` : ''}`;
  }
  diya(item) {
    const prof = [[0.001, 0], [0.12, 0.01], [0.28, 0.12], [0.33, 0.19], [0.29, 0.19], [0.22, 0.13], [0.001, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), this.clay); bowl.position.y = 0.3; bowl.castShadow = true;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.19, 0.3, 10), this.clay); stand.position.y = 0.15; stand.castShadow = true;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 8), this.flameMat); flame.position.set(0.16, 0.6, 0); flame.visible = false;
    item.o.add(stand, bowl, flame); item.flame = flame;
  }
  leaf(item, branch) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.14, 0.14, 0, 0.42); s.quadraticCurveTo(-0.14, 0.14, 0, 0);
    const g = new THREE.ShapeGeometry(s, 8), m = new THREE.MeshStandardMaterial({ color: '#4f9a2e', emissive: '#1d4a0c', roughness: 0.6, side: THREE.DoubleSide });
    const leaf = new THREE.Group(); leaf.position.y = branch.y + .3; leaf.rotation.z = Math.PI;
    for (const [a, sc] of [[0, 1], [1.05, 0.82], [-1.05, 0.82]]) { const l = new THREE.Mesh(g, m); l.rotation.z = a; l.scale.setScalar(sc); l.castShadow = true; leaf.add(l); }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), m); stem.position.y = -0.1; leaf.add(stem);
    item.o.add(leaf); item.spin = leaf;
  }
  bell(item) {
    const stone = new THREE.MeshStandardMaterial({ color: '#66574e', roughness: 0.9 });
    const bronze = new THREE.MeshStandardMaterial({ color: '#c58a2c', metalness: 0.9, roughness: 0.32, emissive: '#2a1800', side: THREE.DoubleSide });
    const box = (w, h, d, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stone); m.position.set(0, y, z); m.castShadow = true; item.o.add(m); };
    for (const k of [-1, 1]) {
      box(0.34, 2.5, 0.24, 1.25, k * 0.85); box(0.46, 0.22, 0.4, 0.11, k * 0.85);
      const c = { x1: item.x - 0.18, x2: item.x + 0.18, z1: item.z + k * 0.85 - 0.14, z2: item.z + k * 0.85 + 0.14, y1: item.y, y2: item.y + 2.6 }; colliders.push(c); this.ownColliders.push(c);
    }
    box(0.4, 0.22, 2.2, 2.6, 0); box(0.5, 0.1, 2.4, 2.76, 0);
    const swing = new THREE.Group(); swing.position.y = 2.48; item.o.add(swing);
    const prof = [[0.001, 0], [0.08, -0.02], [0.2, -0.1], [0.23, -0.34], [0.27, -0.55], [0.38, -0.68], [0.34, -0.7]].map(([x, y]) => new THREE.Vector2(x, y));
    const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), bronze); b.position.y = -0.22; b.castShadow = true;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), bronze); chain.position.y = -0.11;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bronze); clapper.position.y = -0.92;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 5), bronze); rod.position.y = -0.62;
    swing.add(b, chain, clapper, rod); item.swing = swing; item.amp = 0; this.bellItem = item;
  }
  // पूर्ण रांगोळी: canvas वर काढलेले मंडल
  rangoli() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
    const petals = (n, r, len, wid, color) => { g.fillStyle = color; for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * Math.PI * 2); g.beginPath(); g.ellipse(0, -r, wid, len, 0, 0, Math.PI * 2); g.fill(); g.restore(); } };
    petals(8, 84, 40, 20, '#e8388a'); petals(8, 84, 26, 11, '#ffd23c'); g.rotate(Math.PI / 8); petals(8, 74, 30, 15, '#1f9d6b'); petals(16, 46, 22, 9, '#ff7a14');
    for (const [r, col] of [[38, '#fff4dc'], [30, '#c9262b'], [18, '#ffd23c'], [7, '#fff4dc']]) { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff4dc'; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 122, Math.sin(a) * 122, 4, 0, Math.PI * 2); g.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.3), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(rangoliX, groundHeight(rangoliX, rangoliZ) + 0.02, rangoliZ); m.receiveShadow = true; return m;
  }
  progress(item) {
    const t = this.task;
    if (item.colours) {
      item.got = true; item.o.visible = false;
      for (const it of t.items) if (it.dot) it.o.visible = true;
      sfx.pickup(); this.goal();
      this.g.toast('रंग मिळाले! आता पार्वती मंदिराकडे जा.');
      return;
    }
    t.count++;
    if (t.type === 'diya') { item.got = true; item.flame.visible = true; item.glow.scale.setScalar(1.7); item.glow.material.opacity = 0.9; item.glow.material.color.set('#ffb733'); cue('diya'); this.g.burst(item.o.position, '#ffcf5a', 7, 0.6); }
    else if (t.type === 'leaf') { item.got = true; item.o.visible = false; sfx.pickup(); this.g.burst(item.o.position.clone().setY(item.spin.position.y), '#8fe05a', 8, 0.6); }
    else if (t.type === 'rangoli') { item.got = true; item.dot.material.color.set(['#e8388a', '#ff7a14', '#ffd23c', '#1f9d6b'][t.count % 4]); item.dot.scale.setScalar(1.7); item.glow.visible = false; sfx.pickup(); this.g.burst(item.o.position, '#ff6fae', 5, 0.2); }
    else if (t.type === 'bell') { item.amp = 1; sfx.bell(); this.g.burst(item.o.position, '#ffe08a', 10, 1.8); if (t.count >= t.need) item.got = true; }
    else { item.got = true; item.glow.visible = false; this.g.P.hp = this.g.heroDef().hp; this.g.P.energy = 100; cue('light'); this.g.burst(item.o.position, '#ffe9a8', 24, 1.8); this.g.toast('🙏 नंदीचा आशीर्वाद — आरोग्य आणि तेज पूर्ण!', 3); }
    this.goal();
    if (t.count < t.need) return;
    this.done.add(t.stage); this.task = null;
    if (t.type === 'rangoli') this.props.add(this.rangoli());
    this.g.beacon.position.copy(t.home); this.g.beacon.scale.set(1, 1, 1);
    const shrine = SHRINES[t.stage];
    $('goal').textContent = shrine ? `➤ ${shrine.name.replace('मंदिर', 'मंदिराकडे')} जा` : '⚔️ तमासुर येतोय!';
    $('gather').classList.add('hide');
    if (t.stage < 4) this.bark('c' + (t.stage + 1) + 'done', 4);
  }
  // खेळ चालू असताना दर frame
  play(dt, enemies) {
    const P = this.g.P, boss = enemies.find((e) => e.type === 'boss');
    if (boss && !this.halfSaid && boss.hp < boss.max / 2) { this.halfSaid = true; this.bark('half', 6); }
    this.animateProps(dt);
    const t = this.task; if (!t) return;
    const near = this.nearest();
    if (!near) return;
    const nd = Math.hypot(near.x - P.pos.x, near.z - P.pos.z);
    this.g.beacon.visible = true; this.g.beacon.position.set(near.x, near.y + 15, near.z); this.g.beacon.scale.set(0.32, 1, 0.32);
    const level = Math.abs(P.pos.y - near.y) < 1.6;
    if (t.type === 'leaf') {
      $('gather').classList.toggle('hide', !this.canGather(near));
      return;
    }
    if (t.type === 'bell') {   // नवा वार सुरू झाला → थोड्या वेळाने घंटा
      if (P.attack > t.prev + 0.2 && nd < 2.6 && level) t.swing = 0.16;
      t.prev = P.attack;
      if (t.swing > 0 && (t.swing -= dt) <= 0) this.progress(near);
    } else if (nd < (t.type === 'nandi' ? 1.8 : 1.15) && level) this.progress(near);
  }
  animateProps(dt) {
    const now = performance.now() / 1000, t = this.task, b = this.bellItem;
    this.props.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material === this.flameMat) o.scale.y = 1 + Math.sin(now * 17 + o.id) * 0.18; });
    if (t?.type === 'leaf') for (const it of t.items) it.spin.rotation.y = Math.sin(now * 1.7 + it.x) * .4;
    if (b) { b.amp = Math.max(0, b.amp - dt * 0.4); b.swing.rotation.x = Math.sin(now * 8) * 0.45 * b.amp; }   // घंटेचा झोका
  }
  needsColours() { return this.task?.type === 'rangoli' && !this.task.items[0].got; }
  canGather(it) {
    const p = this.g.P;
    return it && !p.air && !p.kd && p.roll <= 0 &&
      Math.abs(it.y-p.pos.y) <= .55 && Math.hypot(it.x-p.pos.x, it.z-p.pos.z) <= 1.55;
  }
  gather() {
    if (this.g.state() !== 'play' || this.task?.type !== 'leaf') return;
    const p = this.g.P, it = this.nearest();
    if (!this.canGather(it)) return;
    p.face = Math.atan2(it.x-p.pos.x, it.z-p.pos.z);
    p.reach = .45;
    this.progress(it);
    $('gather').classList.add('hide');
  }
  nearest() {
    const p = this.g.P.pos;
    let nearest = null, best = Infinity;
    if (!this.task) return null;
    for (const item of this.task.items) {
      if (item.got || !item.o.visible) continue;
      const d = (item.x-p.x)**2 + (item.z-p.z)**2;
      if (d < best) { best = d; nearest = item; }
    }
    return nearest;
  }
  // bot/चाचणीसाठी: पुढचे लक्ष्य
  target() {
    const t = this.task; if (!t) return null;
    const it = this.nearest();
    return it ? { x: it.x, z: it.z, strike: t.type === 'bell' } : null;
  }

  // ----- कलशाचे तुकडे -----
  pieceMesh(i) { return pickup('kalash', i); }   // props.js मधील Blender ने बनवलेले तुकडे
  flyPieces(back) {   // back=false: शिखरावरून उपमंदिरांकडे तुटून उडणे; true: परत जुळणे
    const start = this.g.world.kalash.position;
    this.fly = SHRINES.map((s, i) => {
      const m = this.pieceMesh(i); this.extras.add(m);
      const gl = sprite(this.glowTex, '#ffc94a', 1.7, 0.8); m.add(gl);
      const a = start.clone().add(V(0,.54*i,0));
      const b = V(s.x, groundHeight(s.x,s.z)+.9, s.z);
      return { m, from: back ? b : a, to: back ? a : b, t: -i * 0.18, back };
    });
  }
  updateFly(dt) {
    for (const f of this.fly) {
      f.t += dt / 2.8; const k = smooth(f.t);
      f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * 7;
      f.m.rotation.set(f.back ? (1 - k) * 6 : k * 9, k * 7, 0); f.m.scale.setScalar(1 + Math.sin(Math.PI * k) * 1.6);
      if (k > 0 && k < 1 && Math.random() < 0.5) this.g.burst(f.m.position, '#ffd257', 1, 0);
      if (f.back && k >= 1 && !f.landed) { f.landed = true; f.m.visible = false; this.g.world.kalash.visible = this.fly.every(p=>p.landed); this.g.burst(V(-9, this.g.world.topY, 0), '#ffe9a8', 40, 1); sfx.bell(); }
    }
  }

  // ----- दीपोत्सव: जगतीभोवती दिवे -----
  festival() {
    const pts = [];
    for (let x = -18.6; x <= 18.6; x += 1.55) { if (x < -2.2 || x > 5.2) pts.push([x, groundHeight(x,14.3), 14.3], [x, groundHeight(x,-14.3), -14.3]); }
    for (let z = -12.8; z <= 12.8; z += 1.55) { if (Math.abs(z)>2.5) pts.push([-18.8, groundHeight(-18.8,z), z], [18.8, groundHeight(18.8,z), z]); }
    for (let i = 0; i < 10; i++) for (const k of [-1, 1]) { const x = 19.3 + i * 0.38; pts.push([x, groundHeight(x, k * 3.17), k * 3.17]); }
    for (let x = 24; x <= 40; x += 2) for (const k of [-1, 1]) pts.push([x, 0.06, k * 2.5]);
    for (const s of SHRINES) for (let i = 0; i < 8; i++) {
      const x=s.x+Math.cos(i*Math.PI/4)*2.8, z=s.z+Math.sin(i*Math.PI/4)*2.8;
      pts.push([x,groundHeight(x,z),z]);
    }
    const d = new THREE.Object3D();
    const bowls = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.09, 0.09, 8), this.clay, pts.length);
    const flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.24, 6), this.flameMat, pts.length);
    const gp = [];
    pts.forEach(([x, y, z], i) => {
      d.position.set(x, y + 0.05, z); d.updateMatrix(); bowls.setMatrixAt(i, d.matrix);
      d.position.y += 0.17; d.updateMatrix(); flames.setMatrixAt(i, d.matrix); gp.push(x, y + 0.24, z);
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    const glow = new THREE.Points(geo, new THREE.PointsMaterial({ map: this.glowTex, color: '#ffab33', size: 2.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.props.add(bowls, flames, glow);
  }

  // ----- चलचित्र इंजिन -----
  // shot: { line: [who,text] | null, cam: [from,to], look: [from,to], d, on(), tick(t,dt), credits }
  run(shots, state, done, skipLabel = '⏭ कथा वगळा') {
    this.seq = { shots, i: -1, t: 0, done, skipLabel };
    this.g.setState(state); document.body.classList.add('cine'); document.exitPointerLock?.();
    $('toast').classList.remove('on'); $('skip').classList.add('hide'); $('chap').classList.remove('on'); this.chapT = 0; this.g.beacon.visible = false;
    this.next();
  }
  next() {
    const s = this.seq; if (!s) return;
    if (++s.i >= s.shots.length) return this.finish();
    s.t = 0; const sh = s.shots[s.i], box = $('dialog');
    const [w, text] = sh.line || ['n', ''];
    sh.d ||= Math.min(9, Math.max(4, 2.2 + this.fmt(text).length * 0.058));
    sh.on?.();
    if (sh.line) this.voice([sh.line]); else stopVoice();
    const img = text && w !== 'n' ? this.face(w) : '';
    box.classList.remove('hide'); box.classList.add('sub'); box.classList.toggle('bare', !text);
    $('dimg').style.display = img ? '' : 'none'; if (img) $('dimg').src = img;
    $('dwho').textContent = this.name(w); $('dtext').innerHTML = this.fmt(text);
    $('dbtn').textContent = s.skipLabel; $('dbtn').onclick = () => this.skip(); $('dbtn').blur();
    $('credits').classList.toggle('hide', !sh.credits);
    if (sh.credits) $('roll').innerHTML = this.fmt(CREDITS);
  }
  advance() { if (this.seq && this.seq.t > 0.35) this.next(); }
  skip() { if (this.seq) this.finish(); }
  finish() {
    const s = this.seq; if (!s) return;
    this.endSeq(); s.done?.();
  }
  endSeq() {
    stopVoice();
    this.key.intensity=0; this.seq = null; $('chap').classList.remove('on'); this.chapT = 0;
    document.body.classList.remove('cine'); $('credits').classList.add('hide');
    const box = $('dialog'); box.classList.add('hide'); box.classList.remove('sub', 'bare');
  }
  // 'story'/'cine'/'win' अवस्थेत दर frame
  update(dt) {
    const g = this.g, t = performance.now() / 1000, s = this.seq, hero = g.hero();
    const shot = s?.shots[s.i], who = this.reaction?.w || shot?.line?.[0];
    const gesture = shot?.gesture || (who === 'h' ? 'talk' : 'listen');
    animateHero(hero, { dt, t, speed:0, still:true, gesture });
    if (this.reaction) this.reaction.time+=dt;
    if (who === 'c') g.chiku.rotation.z = .085*Math.sin(t*10);
    else g.chiku.rotation.z = 0;
    this.animateProps(dt); this.updateFly(dt); this.orbit += dt;
    if (this.tam?.h.root.parent) { animate(this.tam.h.rigger, { dt, t, speed: 0, claw: true, windup: this.tam.wind, hurt: this.tam.hurt, stance: 0.04 }); }
    if (this.dipak?.h.root.parent) { const d = this.dipak; animate(d.h.rigger, { dt, t, speed: 0, still: true }); if (d.rise) { d.h.root.position.y += dt * d.rise; d.rise += dt * 0.5; if (Math.random() < 0.7) g.burst(d.h.root.position, '#ffe9a8', 2, 0.8); if (d.h.root.position.y > 9) this.extras.remove(d.h.root); } }
    if (this.smoke && Math.random() < 0.6) g.burst(V(this.smoke.x + Math.random() * 3 - 1.5, this.smoke.y + Math.random() * 4, this.smoke.z + Math.random() * 3 - 1.5), '#5a1f8a', 1, 0);
    if (!s) return;
    s.t += dt; const sh = s.shots[s.i];
    sh.tick?.(s.t, dt);
    if (s.t >= sh.d && !speaking()) this.next();
  }
  camera(cam) {
    const s = this.seq, sh = this.reaction?.shot ?? s?.shots[s.i];
    if (sh?.cam) {
      const k = smooth(this.reaction ? this.reaction.time/5.5 : s.t/sh.d);
      cam.position.lerpVectors(sh.cam[0], sh.cam[1], k); this.look.lerpVectors(sh.look[0], sh.look[1], k);
      if (cam.aspect < 1) cam.position.sub(this.look).multiplyScalar(sh.tall ?? 1.3).add(this.look);   // उभ्या स्क्रीनवर थोडे मागे
    } else {   // सावकाश परिक्रमा (विजयानंतर)
      const a = 0.6 + this.orbit * 0.1; cam.position.set(Math.cos(a) * 40, 17 + Math.sin(this.orbit * 0.2) * 3, Math.sin(a) * 40); this.look.set(-3, 8, 0);
    }
    if (sh?.shake) { cam.position.x += (Math.random() - 0.5) * sh.shake; cam.position.y += (Math.random() - 0.5) * sh.shake; }
    // A warm bounce near the speaker keeps lips and eyes legible in the storm.
    const speaker=this.reaction?.w ?? sh?.line?.[0];
    this.key.intensity = ['h','a','d','c','t'].includes(speaker) ? 4.9 : 0;
    this.key.position.lerpVectors(this.look,cam.position,.53);
    this.key.position.y += .58;
    cam.lookAt(this.look);
    return this.look;
  }
  place(obj, x, z, faceX, faceZ, lift = 0) { obj.position.set(x, groundHeight(x, z) + lift, z); obj.rotation.y = Math.atan2(faceX - x, faceZ - z); }
  // आजी-नायक-चिकू भेटीचे दृश्य; कॅमेऱ्याच्या जागा परत देतो
  meeting() {
    const g = this.g, a = g.aaji.root, ax = a.position.x, az = a.position.z, hx = ax - 1.7, hz = az + 0.9, hero = g.hero();
    this.aajiRy ??= a.rotation.y;
    a.visible = true; this.place(a, ax, az, hx, hz); this.place(hero.root, hx, hz, ax, az); hero.root.visible = true; hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0);
    this.place(g.chiku, hx - 0.2, hz + 1.3, ax + 0.6, az + 3);
    const y = a.position.y, mid = V((ax + hx) / 2, y + 1.3, (az + hz) / 2), side = V(0.47, 0, 0.88), dir = V(-0.88, 0, 0.47), eye = y + 1.55;
    const near = (p, from, dist, off) => V(p.x, eye + 0.1, p.z).addScaledVector(dir, from * dist).addScaledVector(side, off);
    const aa = V(ax, eye - 0.12, az), hh = V(hx, eye, hz);
    return {
      two: { cam: [mid.clone().addScaledVector(side, 4.6).setY(y + 2.3), mid.clone().addScaledVector(side, 3.9).setY(y + 1.9)], look: [mid, mid] },
      aaji: { cam: [near(aa, 1, 2.1, 1.1), near(aa, 1, 1.8, 0.9)], look: [aa, aa] },
      hero: { cam: [near(hh, -1, 2.1, 1.1), near(hh, -1, 1.8, 0.9)], look: [hh, hh] },
      chiku: { cam: [V(hx + 0.9, y + 1.3, hz + 3.6), V(hx + 0.4, y + 1.1, hz + 2.9)], look: [V(hx - 0.2, y + 0.75, hz + 1.3), V(hx - 0.2, y + 0.75, hz + 1.3)] },
    };
  }
  tamasur(x, y, z, lookX, lookZ) {
    if (!this.tam) this.tam = { h: makeEnemy('boss'), wind: 0, hurt: 0 };
    const o = this.tam.h.root; this.extras.add(o); o.position.set(x, y, z); o.rotation.y = Math.atan2(lookX - x, lookZ - z); o.visible = true;
    if (!this.bossGlow) this.bossGlow = sprite(this.glowTex, '#8a2be2', 9, 0.75);
    this.bossGlow.position.set(x - (lookX - x) * 0.08, y + 2.8, z - (lookZ - z) * 0.08); this.extras.add(this.bossGlow);
    this.smoke = V(x, y, z);
  }
  hideTamasur() { this.tam?.h.root.removeFromParent(); this.bossGlow?.removeFromParent(); this.smoke = null; }

  // ----- प्रस्तावना -----
  intro(done, replay = false) {
    const g = this.g, top = g.world.topY, L = TEXT.intro;
    this.mark('intro');
    this.storm = false;
    const crown = g.world.kalash, rest = V(-9,top-.1,0), stolen = V(-8.42,top+1.19,1.44);
    crown.position.copy(rest);
    // Storm state is latched even when the player advances before the lift ends.
    const darken = () => {
      if (this.storm) return;
      this.storm = true; this.moodTo = STORM; this.applyMood(this.mood);
      cue('dark'); sfx.blast();
    };
    const kal = V(-9, top + 0.8, 0);
    let M;
    const shots = [
      { line: L[0], cam: [V(52, 20, 40), V(30, 13, 38)], look: [V(-2, 8, 0), V(-4, 8, 0)], tall: 1.5, on: () => { this.moodTo = 0.05; crown.visible = true; g.hero().root.visible = false; g.chiku.visible = false; } },
      { line: L[1], cam: [V(17, 45, 30), V(1, 54, 12)], look: [V(0, 2, 0), V(-1, 2, 0)], tall: 1.5 },
      { line: L[2], cam: [V(7, top + 3, 13), V(-1, top + 1.5, 8)], look: [kal, kal], on: () => { g.world.kalash.visible = true; g.world.kalash.position.set(-9, top - 0.1, 0); } },
      { line:L[3], cam:[V(-20,top-4,14),V(-13,top+1,8)], look:[kal,kal], tall:1.4,
        on:()=>{this.moodTo=.25;this.tamasur(-8.01,top,1.18,-9,0);this.tam.wind=.15;this.tam.hurt=0} },
      { line:L[4], cam:[V(-14,top+2.37,6),V(-12.8,top+2.6,4.2)],
        look:[V(-8.6,top+2.26,.3),V(-8.3,top+2.45,.82)],
        tick:t=>{
          const lift=smooth((t-2.1)/1.24);
          this.tam.wind=.12+lift*.88;
          crown.position.lerpVectors(rest,stolen,lift);
          crown.position.y+=.31*Math.sin(lift*Math.PI);
          if(lift>.2) darken();
        }},
      { line:L[5], d:5.7, cam:[V(-14,top+3.8,8),V(-29,top+8,29)],
        look:[V(-8.5,top+1.9,.9),V(-4,top-9,0)], tall:1.22,
        on:()=>{
          darken();this.tam.wind=1;crown.position.copy(stolen);
          crown.visible=false;this.flyPieces(false);sfx.blast();g.burst(stolen,'#ffd257',40,0);
        },tick:t=>{shots[5].shake=.19*(1-smooth(t/.58))}},
      { line: L[6], on: () => { this.moodTo = STORM; this.hideTamasur(); this.clearFly(); g.chiku.visible = true; M = this.meeting(); Object.assign(shots[6], M.aaji); Object.assign(shots[7], M.hero); Object.assign(shots[8], M.two); Object.assign(shots[9], M.hero); Object.assign(shots[10], M.aaji); Object.assign(shots[11], M.chiku); } },
      { line: L[7] }, { line: L[8] }, { line: L[9] }, { line: L[10] }, { line: L[11] },
      { d: 4.5, cam: [V(7,13,63), V(1.5,10,48)], look: [V(0,1,46), V(-4,8,0)], tall: 1.2, on: () => this.title('काल्पनिक कथा', 'गोंदेश्वर रक्षक', 3.4) },
    ];
    this.run(shots, 'story', () => {
      this.storm=!replay; this.mood=this.moodTo=replay?0:STORM; this.applyMood(this.mood);
      this.hideTamasur(); this.clearFly(); crown.position.copy(rest); crown.visible=replay; g.chiku.visible = true; g.hero().root.visible = true;
      g.aaji.root.rotation.y = this.aajiRy ?? g.aaji.root.rotation.y;
      done();
    }, replay ? '⏭ बंद करा' : '⏭ कथा वगळा');
  }
  clearFly() { for (const f of this.fly) this.extras.remove(f.m); this.fly = []; }
  replayIntro() {
    initAudio();
    const g = this.g, hero = g.hero(), at = hero.root.position.clone(), ry = hero.root.rotation.y, cp = g.chiku.position.clone();
    $('menu').classList.add('hide');
    this.intro(() => { g.setState('menu'); $('menu').classList.remove('hide'); hero.root.position.copy(at); hero.root.rotation.y = ry; g.chiku.position.copy(cp); }, true);
  }

  // ----- तमासुराचे आगमन -----
  bossIntro(done) {
    if (this.introducedBoss) return done();
    this.introducedBoss = true; this.mark('nandi');
    const g = this.g, L = TEXT.nandi, hero = g.hero(), back = hero.root.position.clone();
    const chiku = g.chiku.visible;
    // The local ear tip (.39,1.11,.85) on Nandi rotates west, scale 1.16.
    const ear = V(13.834,4.368,.452), deck = groundHeight(14,1.1);
    const actor = hero.root, pose = hero.V.eye_L[1]*actor.scale.y;
    const face = V(13.93,deck+pose-.14,.99);
    const frame = ear.clone().lerp(face,.56);
    frame.y-=.10;
    this.place(actor,13.98,1.13,ear.x,ear.z);
    actor.visible=true; hero.rig.rotation.set(0,0,0);hero.rig.position.set(0,0,0);
    g.chiku.visible=false;
    this.run([
      { line:L[0], gesture:'pray', cam:[V(11.26,4.03,-.17),V(11.94,4.26,.12)],
        look:[V(14,3.93,.48),V(13.92,4.05,.57)], tall:1.18, on:()=>cue('light') },
      { line:L[1], gesture:'whisper', cam:[V(12.45,4.39,.56),V(12.88,4.41,.49)],
        look:[frame,frame], tall:1.48, on:()=>{actor.position.set(13.90,deck,1.01)} },
      { line:L[2], gesture:'talk', cam:[V(12.81,4.41,.58),V(11.89,4.16,.14)],
        look:[frame,V(13.99,4.09,.56)], tall:1.34, on:()=>sfx.bell(),
        tick:t=>{actor.rotation.y=Math.atan2(ear.x-13.9,ear.z-1.01)+1.36*smooth(t/1.7)} },
      { line:L[3], cam:[V(22.2,1.23,1.75),V(23.9,2.18,.92)],
        look:[V(28,1.9,0),V(28,3.37,0)], tall:1.22,
        on:()=>{this.tamasur(28,groundHeight(28,0),0,22,0);this.tam.wind=.8;cue('dark');sfx.blast()},
        tick:t=>{this.seq.shots[3].shake=.094*(1-smooth(t/.7))} },
    ],'story',()=>{
      this.hideTamasur(); actor.position.copy(back);g.chiku.visible=chiku;
      this.moodTo=STORM; done();
    },'⏭ वगळा');
  }

  // ----- शेवट -----
  ending(done) {
    const g = this.g, top = g.world.topY, L = TEXT.end, hero = g.hero();
    this.mark('end'); this.storm=false; this.clearTask(); g.beacon.visible = false; this.hideTamasur();
    hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0);
    const scene27 = { look: [V(28, 2.3, 0), V(28, 2.2, 0)] };
    let diya, M;
    const shots = [
      { line: L[0], cam: [V(33, 2.8, 9), V(31.5, 2.6, 8)], ...scene27, on: () => { this.moodTo = .34; this.tamasur(27,groundHeight(27,0),0,31,2); this.tam.wind = 0; this.tam.hurt = 0.9; this.place(hero.root, 30.3, 0.4, 27, 0); hero.root.visible = true; this.place(g.chiku, 30.8, 1.8, 27, 0); g.chiku.visible = true; } },
      { line: L[1], gesture:'pray', cam: [V(28.84, 1.92, 2.9), V(28.95,1.42,1.9)], look:[V(30.15,1.18,.45),V(29.71,.92,.4)], on: () => {
        diya = { o: new THREE.Group() }; diya.o.position.set(29,groundHeight(29,.3),.3); this.props.add(diya.o); this.diya(diya); },
        tick: (t) => { if (t > 2 && !diya.flame.visible) { diya.flame.visible = true; const gl = sprite(this.glowTex, '#ffcc55', 2.6, 0.9); gl.position.set(0.16, 0.65, 0); diya.o.add(gl); cue('diya'); g.burst(diya.o.position, '#ffcf5a', 14, 0.7); } } },
      { line: L[2], d: 7, cam: [V(30, 1.8, 3.4), V(30.8, 2.6, 4.8)], look: [V(27.7, 1.05, 0.1), V(27.3, 2.8, 0)], on: () => {
        this.hideTamasur(); const h = this.makeDipak(); this.dipak = { h, rise: 0 }; this.extras.add(h.root); this.place(h.root, 27.3, 0, 31, 3); this.moodTo = .22; cue('light'); g.burst(V(27, 0, 0), '#fff2b8', 70, 2); },
        tick: (t) => { if (t > 4.2 && !this.dipak.rise) this.dipak.rise = 0.3; } },
      { line: L[3], d: 7.5, cam: [V(19, top + 5, 24), V(5, top + 2.5, 13)], look: [V(-6, top - 7, 0), V(-9, top + 0.8, 0)], tall: 1.4, on: () => { this.extras.remove(this.dipak.h.root); g.world.kalash.visible = false; g.world.kalash.position.set(-9, top - 0.1, 0); this.flyPieces(true); this.moodTo = .16; cue('light'); } },
      { line: L[4], d: 8.5, cam: [V(7,13,63),V(2,12,27)], look:[V(0,1,46),V(-4,7,0)], tall: 1.5, on: () => { this.clearFly(); g.world.kalash.visible = true; this.moodTo = DAWN; this.festival(); sfx.bell(); sfx.conch(); } },
      { line: L[5], on: () => { this.moodTo = DAWN; M = this.meeting(); Object.assign(shots[5], M.aaji); Object.assign(shots[6], M.two); Object.assign(shots[7], M.chiku); } },
      { line: L[6] }, { line: L[7] },
      { d: 30, credits: true, on: () => { this.moodTo = DAWN; this.orbit = 0; sfx.bell(); } },
    ];
    this.run(shots, 'cine', () => {
      this.hideTamasur(); this.clearFly(); if (this.dipak) this.extras.remove(this.dipak.h.root);
      if (!this.props.children.some((c) => c.isInstancedMesh)) this.festival();
      this.mood = this.moodTo = DAWN; this.applyMood(DAWN); g.world.kalash.visible = true; g.world.kalash.position.set(-9, top - 0.1, 0);
      g.aaji.root.rotation.y = this.aajiRy ?? g.aaji.root.rotation.y;
      done();
    }, '⏭ वगळा');
  }

  // ----- कथा-पुस्तक -----
  openBook() {
    stopVoice();
    const inMenu = this.g.state() === 'menu';
    if (this.g.state() === 'play') { this.paused = true; this.g.setState('pause'); document.exitPointerLock?.(); }
    $('bookText').innerHTML = CHAPTERS.map(([k, name, ids]) => {
      const lines = ids.filter((id) => this.seen.has(id)).flatMap((id) => TEXT[id]);
      if (!lines.length) return `<section class="locked"><h3>🔒 ${k}</h3><p>खेळत पुढे जा — हा भाग उघडेल.</p></section>`;
      return `<section><h3>${k} — ${name}</h3>${lines.map(([w, s]) => (w === 'n' ? `<p><i>${this.fmt(s)}</i></p>` : w === 'i' ? `<p class="info">ℹ️ ${s}</p>` : `<p><b>${esc(this.name(w))}:</b> ${this.fmt(s)}</p>`)).join('')}</section>`;
    }).join('');
    $('bookIntro').classList.toggle('hide', !inMenu);
    $('book').classList.remove('hide'); $('book').scrollTop = 0;
  }
  closeBook() {
    $('book').classList.add('hide');
    if (this.paused) { this.paused = false; if (this.g.state() === 'pause') this.g.setState('play'); }
  }
}

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function sprite(map, color, size, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size); return s;
}
