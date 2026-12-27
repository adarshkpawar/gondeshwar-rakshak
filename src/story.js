// कथा: संवाद, चलचित्र-दृश्ये (cinematics), अध्याय, आणि प्रत्येक अध्यायातील छोटे (लढाई नसलेले) काम.
// कथा पूर्णपणे काल्पनिक आहे. मंदिराविषयीची माहिती फक्त प्रस्तावनेच्या पहिल्या दोन ओळी आणि ℹ️ ओळींत.
import * as THREE from 'three';
import { makeAaji, animateAaji, makeChiku, makeEnemy, makeHero, animateHero } from './chars.js';
import { makeHuman } from './human.js';
import { Rig, animate } from './anim.js';
import { groundHeight, colliders, SHRINES } from './world.js';
import { sfx, cue, setNight, initAudio } from './audio.js';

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
const TEXT = {
  intro: [
    ['n', 'नाशिक जिल्ह्यातलं सिन्नर. इथे उभं आहे गोंदेश्वर — साधारण ११व्या–१२व्या शतकातलं, यादव काळातलं मानलं जाणारं दगडी शिवमंदिर.'],
    ['n', 'मध्यभागी महादेव आणि चारी बाजूंना गणपती, विष्णू, सूर्य, पार्वती — यालाच म्हणतात ‘शिवपंचायतन’.'],
    ['n', 'पुढची गोष्ट मात्र काल्पनिक आहे… या शिखरावर एक सुवर्ण कलश होता. त्याच्या उजेडानं अंधार गावाबाहेरच थांबायचा.'],
    ['n', 'पण काल रात्री, त्रिपुरारी पौर्णिमेच्या आधी… अंधार उठला.'],
    ['t', 'एकही दिवा नाही… एकही माणूस नाही. मग हा उजेड कुणासाठी?'],
    ['t', 'तुटू दे! चार तुकडे, चार अंधारे कोपरे. शोधून दाखवा!'],
    ['a', '{h}! बाळा, बरं झालं [आलास|आलीस]. बघ, शिखर कसं ओकंबोकं दिसतंय.'],
    ['h', 'आजी, कलश कुठे गेला? आणि या काळ्या सावल्या कसल्या?'],
    ['a', 'तमासुराची सेना. कलशाचे चार तुकडे चारही उपमंदिरांत लपवलेत. पौर्णिमेचे दिवे लागायच्या आत तो शिखरावर बसायला हवा.'],
    ['h', 'आजोबा दर पौर्णिमेला इथे पहिला दिवा लावायचे. पुढच्या वर्षी सोबत येईन, असा शब्द दिला होता मी… आणि [आलोच|आलेच] नाही.'],
    ['a', 'आज [आलास|आलीस] ना? तेच पुरे. आजोबा म्हणायचे, “अंधाराशी नुसतं भांडून भागत नाही, दिवा लावावा लागतो.” सुरुवात विघ्नहर्त्यापासून कर.'],
    ['c', 'खी खी! खिखी! (मी पण येतो! दगड मी फेकतो, मोदक तू दे.)'],
  ],
  c1: [['a', 'गणपतीच्या मंदिराभोवती पाच दिवे लाव. उजेड पडला की लपलेल्या सावल्या बाहेर येतील.']],
  c1done: [['c', 'खीईई! (उजेड पडला… आणि सावल्याही आल्या!)']],
  p1: [
    ['h', 'कलशाचा पाया मिळाला! आजी, याच्यावर काहीतरी कोरलंय… “दी…”'],
    ['a', 'जुनी अक्षरं आहेत. पुढचं झिजलंय. आधी बाकीचे तुकडे शोधू.'],
    ['i', 'गोंदेश्वर मंदिर साधारण ११व्या–१२व्या शतकातलं, यादव (सेऊण) काळातलं मानलं जातं. ते नेमकं कोणी आणि केव्हा बांधलं, याबद्दल मतभेद आहेत.'],
  ],
  c2: [['a', 'विष्णू मंदिरासमोरची घंटा कित्येक वर्षांत वाजलीच नाही. जवळ जाऊन तीन वेळा वाजव!']],
  c2done: [['t', 'ती घंटा… कोण वाजवतंय? बंद करा तो आवाज!']],
  p2: [
    ['h', 'आजी, घंटा ऐकून तमासुर रागावला… की दचकला?'],
    ['a', 'दचकला. जणू एखादी जुनी आठवण जागी झाली.'],
    ['c', 'खिक्! (माझे कान मात्र दुखले!)'],
    ['i', 'ही “पंचायतन” रचना आहे: मध्यभागी शिवमंदिर आणि भोवती चार उपमंदिरे — गणेश, विष्णू, सूर्य, पार्वती.'],
  ],
  c3: [['a', 'ऊन कलायला लागलंय. महादेवासाठी सहा बेलपत्रं गोळा कर.']],
  c3done: [['a', 'शाब्बास! आता सावध — दगडी राक्षस येतोय. गुंडाळी मारून चुकव.']],
  p3: [
    ['h', 'आजी, उन्हात भिंतीवर एक सावली दिसली… एक माणूस एकटाच दिवे लावत होता.'],
    ['a', 'आजोबांच्या गोष्टीतला दीपक! या देवळाचा पहिला दीपरक्षक, असं ते सांगायचे.'],
    ['t', 'ते नाव घेऊ नका!'],
    ['i', 'मुख्य शिखर “भूमिज” शैलीत आहे — लहान लहान शिखरांच्या उभ्या रांगा. समोर नंदी मंडप आहे.'],
  ],
  c4: [['a', 'पार्वती मंदिरापुढे रांगोळी पूर्ण कर. आठही ठिपक्यांवरून जा.']],
  c4done: [['a', 'सुरेख! आई पार्वती पाठीशी आहे. शेवटचा तुकडा — पूर्ण ताकदीनं!']],
  p4: [
    ['h', 'चारही तुकडे मिळाले! आणि शेवटच्या तुकड्यावर पूर्ण नाव आहे — “दीपक”.'],
    ['a', 'म्हणजे गोष्ट खरी होती… लोक देवळात येईनासे झाले, तरी दीपक रोज एकटा दिवे लावत राहिला.'],
    ['a', 'वर्षानुवर्षं कुणी आलं नाही. एका रात्री शेवटचा दिवा विझला — आणि मनातल्या अंधारानं त्यालाच गिळलं. तोच तमासुर.'],
    ['h', 'म्हणजे त्याला कलश नको होता… “कुणीतरी या” एवढंच सांगायचं होतं.'],
    ['h', 'मग त्याला संपवायचं नाही, आजी. त्याला परत आणायचं.'],
    ['a', 'आधी त्याचं सावलीचं कवच फोडावं लागेल. पण आधी नंदीच्या कानात तुझी इच्छा सांग.'],
    ['i', 'हा मंदिरसमूह सुमारे १२५ × ९५ फुटांच्या उंच जगतीवर उभा आहे. हे संरक्षित स्मारक आहे — पाहायला गेलात तर जपा.'],
  ],
  c5: [['a', 'नंदी महादेवापर्यंत निरोप पोचवतो. त्याच्या कानापाशी जा.']],
  nandi: [
    ['h', 'नंदीराया, महादेवांना सांग… दीपकाला त्याचा उजेड परत मिळू दे.'],
    ['t', 'दीपक संपला! उरलाय फक्त अंधार. ये, विझव मला — जमलं तर!'],
  ],
  half: [['t', 'का… का [लढतोयस|लढतेयस] या जुन्या देवळासाठी?'], ['h', 'कारण ते आपलं आहे. आणि तू सुद्धा!']],
  end: [
    ['t', '[थांबलास|थांबलीस] का? संपव मला… पुन्हा त्या अंधारात एकटं नाही राहायचं.'],
    ['h', 'अंधार मारता येत नाही, दीपक. तिथे दिवा लावायचा असतो.'],
    ['d', 'माझ्यासाठी… कुणीतरी दिवा लावला. खूप वर्षांनी.'],
    ['n', 'सावली विरली. चारही तुकडे आकाशात उठले… आणि कलश पुन्हा शिखरावर विराजमान झाला.'],
    ['n', 'त्या रात्री गोंदेश्वर दिव्यांनी उजळून निघालं — आणि पहिल्यांदाच सगळं गाव पाहायला आलं.'],
    ['a', 'पुढच्या पौर्णिमेला येशील ना, बाळा?'],
    ['h', 'दर वर्षी, आजी. आणि [एकटा|एकटी] नाही — सगळ्यांना घेऊन.'],
    ['c', 'खी खी! (आणि मोदक पण!)'],
  ],
};
const CREDITS = `<h2>गोंदेश्वर रक्षक</h2><p>हर हर महादेव 🙏</p>
<h3>पात्रे</h3><p>{h}<br>गोदा आजी<br>चिकू<br>दीपक (तमासुर)</p>
<h3>स्थळ</h3><p>गोंदेश्वर मंदिर, सिन्नर (जि. नाशिक)<br>3D मॉडेल ही कलात्मक पुनर्रचना आहे</p>
<h3>संदर्भ व्हिडिओ</h3><p>@kiran_harak</p>
<h3>तंत्र</h3><p>three.js · MakeHuman (CC0)<br>सर्व आवाज WebAudio ने तयार</p>
<h3>टीप</h3><p>तमासुर, दीपक, सुवर्ण कलश आणि ही कथा<br>पूर्णपणे काल्पनिक आहेत.</p>
<p>खऱ्या गोंदेश्वराला नक्की भेट द्या —<br>स्वच्छ ठेवा, कोरीव काम जपा.</p>
<h3>— समाप्त —</h3>`;

// ---------- अध्यायातील कामे ----------
const ring8 = [...Array(8)].map((_, i) => [10.2 + Math.cos((i / 8) * Math.PI * 2) * 1.7, -10.5 + Math.sin((i / 8) * Math.PI * 2) * 1.7]);
const TASKS = [
  { type: 'diya', icon: '🪔', goal: 'दिवे लावा', at: [[11.4, 8], [9, 10.6], [11.4, 13], [12.6, 5], [17.5, 6.6]] },
  { type: 'bell', icon: '🔔', goal: 'घंटेजवळ ⚔️ वार करा', at: [[-10.2, 10.5]], need: 3 },
  { type: 'leaf', icon: '🌿', goal: 'बेलपत्रे गोळा करा', at: [[-11, -8], [-7.5, -6], [-7, -10.5], [-11, -13], [-17.6, -12.5], [-17, -7.5]] },
  { type: 'rangoli', icon: '🌸', goal: 'रांगोळी पूर्ण करा', at: ring8 },
  { type: 'nandi', icon: '🐂', goal: 'नंदीच्या कानात इच्छा सांगा', at: [[11.8, 0.5]] },
];
const MOODS = [0, 0.08, 0.15, 0.24, 0.42];

export class Story {
  // g: game.js कडून { scene, camera, renderer, world, sun, hemi, aaji, chiku, beacon, P, hero(), heroDef(), dialog, toast, state(), setState, burst, resize, hasPortrait }
  constructor(g) {
    this.g = g; this.seq = null; this.task = null; this.done = new Set(); this.faces = {}; this.extras = new THREE.Group(); g.scene.add(this.extras);
    this.props = new THREE.Group(); g.scene.add(this.props); this.ownColliders = []; this.fly = []; this.mood = 0; this.moodTo = 0; this.chapT = 0; this.orbit = 0; this.look = V(0, 8, 0);
    try { this.seen = new Set(JSON.parse(localStorage.getItem('gr_story') || '[]')); } catch { this.seen = new Set(); }
    this.gold = new THREE.MeshStandardMaterial({ color: '#ffd04a', metalness: 0.65, roughness: 0.3, emissive: '#6a4400' });
    this.clay = new THREE.MeshStandardMaterial({ color: '#b5622c', roughness: 0.85, side: THREE.DoubleSide });
    this.flameMat = new THREE.MeshBasicMaterial({ color: '#ffc12e', toneMapped: false });
    this.glowTex = glowTexture();
    this.initMood();
    $('bBook').onclick = $('bStory').onclick = () => this.openBook();
    $('bookClose').onclick = () => this.closeBook();
    $('bookIntro').onclick = () => { this.closeBook(); this.replayIntro(); };
    addEventListener('keydown', (e) => {   // पुस्तक उघडे असताना कळा खेळापर्यंत जाऊ नयेत
      if ($('book').classList.contains('hide')) { if (e.code === 'KeyB' && !e.repeat && ['menu', 'play', 'pause', 'dialog'].includes(this.g.state())) this.openBook(); return; }
      e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyB') this.closeBook();
    }, true);
    addEventListener('pointerdown', (e) => { if (this.seq && !e.target.closest('button, #book, a')) this.advance(); });
  }

  // ----- मजकूर -----
  fmt(s) {
    const d = this.g.heroDef(), f = d.variant === 'woman';
    return s.replace(/\{h\}/g, () => esc(d.name)).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, w) => (f ? w : m));
  }
  name(who) { return who === 'h' ? this.g.heroDef().name : NAMES[who]; }
  mark(id) {
    if (this.seen.has(id)) return; this.seen.add(id);
    try { localStorage.setItem('gr_story', JSON.stringify([...this.seen])); } catch {}
  }
  // खेळ न थांबवता छोटा संवाद (चेहऱ्यासह)
  bark(id, sec = 5) {
    this.mark(id);
    this.g.toast(TEXT[id].map(([w, s]) => `<span class="bk">${w === 'n' || w === 'i' ? '' : `<img src="${this.face(w)}" alt="">`}<span><b>${esc(this.name(w))}:</b> ${this.fmt(s)}</span></span>`).join(''), sec);
  }
  // क्रमाने संवाद; "वगळा" सर्व ओळी सोडून देतो
  talk(id, then) {
    this.mark(id);
    const lines = TEXT[id], end = () => { $('skip').classList.add('hide'); this.g.setState('play'); then?.(); };
    const show = (i) => {
      const [w, s] = lines[i], last = i === lines.length - 1;
      this.g.dialog(this.name(w) || 'कथा', w === 'i' ? `<small>ℹ️ ${s}</small>` : this.fmt(s), w === 'i' ? null : this.face(w), last ? 'पुढे ▶' : `पुढे ▶ (${DEV(i + 1)}/${DEV(lines.length)})`, last ? end : () => show(i + 1));
      $('skip').classList.toggle('hide', last);
      $('skip').onclick = () => { $('dialog').classList.add('hide'); end(); };
    };
    show(0);
  }

  // ----- चेहरे: पात्रांच्या 3D model वरूनच काढलेली चित्रे -----
  face(w) {
    const def = this.g.heroDef();
    if (w === 'h' && def.portraits?.ready) return def.portraits.ready;
    const key = w === 'h' ? 'h_' + def.id + def.shirt : w;
    if (this.faces[key]) return this.faces[key];
    let obj, at, dist, bg;
    const human = (h, b) => { obj = h.root; const s = h.root.scale.y, e = h.V.eye_L; at = V(0, (e[1] - 0.035) * s, e[2] * s); dist = 0.78 * s; bg = b; };
    if (w === 'a') { const h = makeAaji(); animateAaji(h, 0, 0.1); human(h, '#8a5a2b'); }
    else if (w === 't') { human(makeEnemy('boss'), '#2a0d3a'); dist *= 1.05; }
    else if (w === 'd') human(this.makeDipak(), '#d99b2b');
    else if (w === 'c') { obj = makeChiku(); at = V(0, 0.77, 0.14); dist = 0.82; bg = '#2f6a45'; }
    else human(makeHero(def), '#2a6a8c');
    const scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.environment = this.g.scene.environment; scene.environmentIntensity = 0.5;
    const key1 = new THREE.DirectionalLight('#ffe9cc', 2.6); key1.position.set(1.2, 1.4, 2);
    const rim = new THREE.DirectionalLight('#b8c8ff', 1.8); rim.position.set(-2, 1, -1);
    scene.add(obj, key1, rim, new THREE.HemisphereLight('#dfe8ff', '#6a5540', 1.5));
    const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20); cam.position.set(at.x + dist * 0.42, at.y + dist * 0.04, at.z + dist * 1.0); cam.lookAt(at);
    const R = this.g.renderer, pr = R.getPixelRatio();
    R.setPixelRatio(1); R.setSize(192, 192, false); R.render(scene, cam);
    const url = R.domElement.toDataURL('image/jpeg', 0.88);
    R.setPixelRatio(pr); this.g.resize();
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
    const { sun, hemi, scene } = this.g;
    this.base = { sun: sun.intensity, sunC: sun.color.clone(), hemi: hemi.intensity, hemiC: hemi.color.clone(), fog: scene.fog.color.clone(), env: scene.environmentIntensity };
    // आकाशावर गडद पडदा + तारे (आकाशाच्या shader ला हात न लावता)
    this.veil = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ color: '#0b0f2c', side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    const p = []; let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 320; i++) { const a = r() * 6.283, y = 0.08 + r() * 0.92, c = Math.sqrt(1 - y * y); p.push(Math.cos(a) * c * 395, y * 395, Math.sin(a) * c * 395); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6dd', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.veil.visible = this.stars.visible = false; this.veil.renderOrder = -2; this.stars.renderOrder = -1;
    this.g.scene.add(this.veil, this.stars);
  }
  applyMood(k) {
    const { sun, hemi, scene } = this.g, b = this.base;
    sun.intensity = b.sun * (1 - 0.8 * k); sun.color.copy(b.sunC).lerp(new THREE.Color(k < 0.5 ? '#ffb070' : '#9bb0ff'), Math.min(1, k * 2));
    hemi.intensity = b.hemi * (1 - 0.45 * k); hemi.color.copy(b.hemiC).lerp(new THREE.Color('#8f9cff'), k);
    scene.fog.color.copy(b.fog).lerp(new THREE.Color('#151a36'), k); scene.environmentIntensity = b.env * (1 - 0.65 * k);
    this.veil.material.opacity = Math.min(0.9, k * 1.05); this.stars.material.opacity = Math.max(0, k - 0.35) * 1.7;
    this.veil.visible = this.stars.visible = k > 0.01;
    setNight(k);
  }
  // दर frame (सर्व अवस्थांत)
  ambient(dt) {
    if (Math.abs(this.moodTo - this.mood) > 0.001) { this.mood += (this.moodTo - this.mood) * Math.min(1, dt * 1.8); this.applyMood(this.mood); }
    if (this.chapT > 0 && (this.chapT -= dt) <= 0) $('chap').classList.remove('on');
    if (this.g.state() === 'menu') this.moodTo = 0;
  }
  title(small, big, sec = 3.4) { $('chap').innerHTML = `<small>${small}</small><b>${big}</b>`; $('chap').classList.add('on'); this.chapT = sec; cue('chapter'); }

  // ----- अध्याय व कामे -----
  reset() {
    this.endSeq(); this.task = null; this.done.clear(); this.fly = []; this.moodTo = 0;
    this.props.clear(); this.extras.clear(); this.g.beacon.visible = false; this.bellItem = null; this.dipak = null;
    for (const c of this.ownColliders) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); }
    this.ownColliders = []; this.halfSaid = false; this.introducedBoss = false; this.bossGlow = null; this.tam = null; this.g.chiku.visible = true;
    this.g.aaji.root.rotation.y = this.aajiRy ?? this.g.aaji.root.rotation.y;
    $('chap').classList.remove('on');
  }
  ready(stage) { return this.done.has(stage); }
  startStage(stage) {
    this.moodTo = MOODS[stage] ?? 0; this.halfSaid = false; this.title(...CHAPTERS[stage + 1].slice(0, 2)); this.clearTask();
    if (this.done.has(stage)) return;
    const t = TASKS[stage], group = new THREE.Group(); this.props.add(group);
    const task = (this.task = { stage, ...t, count: 0, need: t.need || t.at.length, group, items: [], swing: 0, prev: 0, home: this.g.beacon.position.clone() });
    for (const [x, z] of t.at) {
      const y = groundHeight(x, z), o = new THREE.Group(); o.position.set(x, y, z); group.add(o);
      const item = { x, y, z, o, got: false };
      if (t.type === 'diya') this.diya(item);
      else if (t.type === 'bell') this.bell(item);
      else if (t.type === 'leaf') this.leaf(item);
      else if (t.type === 'rangoli') { const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: '#fff4dc' })); d.rotation.x = -Math.PI / 2; d.position.y = 0.03; o.add(d); item.dot = d; }
      if (t.type !== 'bell') { item.glow = sprite(this.glowTex, t.type === 'leaf' ? '#9dff8a' : t.type === 'diya' ? '#a9c4ff' : '#ffcc55', t.type === 'nandi' ? 1.6 : 1.1, t.type === 'diya' ? 0.28 : 0.55); item.glow.position.y = t.type === 'nandi' ? 1.9 : 0.55; o.add(item.glow); }
      task.items.push(item);
    }
    this.goal();
    setTimeout(() => { if (this.task === task && this.g.state() === 'play') this.bark('c' + (stage + 1), 7); }, 600);
  }
  clearTask() { const t = this.task; if (t && !this.done.has(t.stage)) this.props.remove(t.group); this.task = null; this.g.beacon.scale.set(1, 1, 1); }
  goal() {
    const t = this.task; if (!t) return;
    $('goal').textContent = `${t.icon} ${t.goal}${t.need > 1 ? ` · ${DEV(t.count)}/${DEV(t.need)}` : ''}`;
  }
  diya(item) {
    const prof = [[0.001, 0], [0.12, 0.01], [0.28, 0.12], [0.33, 0.19], [0.29, 0.19], [0.22, 0.13], [0.001, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), this.clay); bowl.position.y = 0.3; bowl.castShadow = true;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.19, 0.3, 10), this.clay); stand.position.y = 0.15; stand.castShadow = true;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 8), this.flameMat); flame.position.set(0.16, 0.6, 0); flame.visible = false;
    item.o.add(stand, bowl, flame); item.flame = flame;
  }
  leaf(item) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.14, 0.14, 0, 0.42); s.quadraticCurveTo(-0.14, 0.14, 0, 0);
    const g = new THREE.ShapeGeometry(s, 8), m = new THREE.MeshStandardMaterial({ color: '#4f9a2e', emissive: '#1d4a0c', roughness: 0.6, side: THREE.DoubleSide });
    const leaf = new THREE.Group(); leaf.position.y = 0.55;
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
    m.rotation.x = -Math.PI / 2; m.position.set(10.2, groundHeight(10.2, -10.5) + 0.02, -10.5); m.receiveShadow = true; return m;
  }
  progress(item) {
    const t = this.task; t.count++;
    if (t.type === 'diya') { item.got = true; item.flame.visible = true; item.glow.scale.setScalar(1.7); item.glow.material.opacity = 0.9; item.glow.material.color.set('#ffb733'); cue('diya'); this.g.burst(item.o.position, '#ffcf5a', 7, 0.6); }
    else if (t.type === 'leaf') { item.got = true; item.o.visible = false; sfx.pickup(); this.g.burst(item.o.position, '#8fe05a', 8, 0.6); }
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
    if (t.stage < 4) this.bark('c' + (t.stage + 1) + 'done', 4);
  }
  // खेळ चालू असताना दर frame
  play(dt, enemies) {
    const P = this.g.P, boss = enemies.find((e) => e.type === 'boss');
    if (boss && !this.halfSaid && boss.hp < boss.max / 2) { this.halfSaid = true; this.bark('half', 6); }
    this.animateProps(dt);
    const t = this.task; if (!t) return;
    let near = null, nd = 1e9;
    for (const it of t.items) {
      if (it.got) continue;
      const d = Math.hypot(it.x - P.pos.x, it.z - P.pos.z);
      if (d < nd) { nd = d; near = it; }
    }
    if (!near) return;
    this.g.beacon.visible = true; this.g.beacon.position.set(near.x, near.y + 15, near.z); this.g.beacon.scale.set(0.32, 1, 0.32);
    const level = Math.abs(P.pos.y - near.y) < 1.6;
    if (t.type === 'bell') {   // नवा वार सुरू झाला → थोड्या वेळाने घंटा
      if (P.attack > t.prev + 0.2 && nd < 2.6 && level) t.swing = 0.16;
      t.prev = P.attack;
      if (t.swing > 0 && (t.swing -= dt) <= 0) this.progress(near);
    } else if (nd < (t.type === 'nandi' ? 1.8 : 1.15) && level) this.progress(near);
  }
  animateProps(dt) {
    const now = performance.now() / 1000, t = this.task, b = this.bellItem;
    this.props.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material === this.flameMat) o.scale.y = 1 + Math.sin(now * 17 + o.id) * 0.18; });
    if (t?.type === 'leaf') for (const it of t.items) { it.spin.rotation.y += dt * 1.8; it.spin.position.y = 0.55 + Math.sin(now * 2.5 + it.x) * 0.1; }
    if (b) { b.amp = Math.max(0, b.amp - dt * 0.4); b.swing.rotation.x = Math.sin(now * 8) * 0.45 * b.amp; }   // घंटेचा झोका
  }
  // bot/चाचणीसाठी: पुढचे लक्ष्य
  target() {
    const t = this.task; if (!t) return null;
    const P = this.g.P.pos, it = t.items.filter((i) => !i.got).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    return it ? { x: it.x, z: it.z, strike: t.type === 'bell' } : null;
  }

  // ----- कलशाचे तुकडे -----
  pieceMesh(i) {
    const g = new THREE.Group(), add = (geo, y) => { const m = new THREE.Mesh(geo, this.gold); m.position.y = y; m.castShadow = true; g.add(m); return m; };
    if (i === 0) { add(new THREE.CylinderGeometry(0.34, 0.55, 0.22, 20), 0); add(new THREE.TorusGeometry(0.36, 0.06, 8, 24), 0.13).rotation.x = Math.PI / 2; }
    else if (i === 1) { add(new THREE.SphereGeometry(0.55, 22, 16), 0).scale.y = 0.85; add(new THREE.TorusGeometry(0.55, 0.035, 8, 32), 0).rotation.x = Math.PI / 2; }
    else if (i === 2) { add(new THREE.CylinderGeometry(0.22, 0.42, 0.34, 18), -0.12); add(new THREE.SphereGeometry(0.29, 18, 12), 0.2); }
    else { add(new THREE.ConeGeometry(0.19, 0.72, 14), 0.1); add(new THREE.SphereGeometry(0.19, 14, 10), -0.26); }
    return g;
  }
  flyPieces(back) {   // back=false: शिखरावरून उपमंदिरांकडे तुटून उडणे; true: परत जुळणे
    const top = this.g.world.topY, ys = [0.1, 0.65, 1.45, 2.2];
    this.fly = SHRINES.map((s, i) => {
      const m = this.pieceMesh(i); this.extras.add(m);
      const gl = sprite(this.glowTex, '#ffc94a', 1.7, 0.8); m.add(gl);
      const a = V(-9, top - 0.1 + ys[i], 0), b = V(s.x * 0.82, groundHeight(s.x * 0.82, s.z * 0.82) + 0.9, s.z * 0.82);
      return { m, from: back ? b : a, to: back ? a : b, t: -i * 0.18, back };
    });
  }
  updateFly(dt) {
    for (const f of this.fly) {
      f.t += dt / 2.8; const k = smooth(f.t);
      f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y += Math.sin(Math.PI * k) * 7;
      f.m.rotation.set(f.back ? (1 - k) * 6 : k * 9, k * 7, 0); f.m.scale.setScalar(1 + Math.sin(Math.PI * k) * 1.6);
      if (k > 0 && k < 1 && Math.random() < 0.5) this.g.burst(f.m.position, '#ffd257', 1, 0);
      if (f.back && k >= 1 && !f.landed) { f.landed = true; f.m.visible = false; this.g.world.kalash.visible = true; this.g.burst(V(-9, this.g.world.topY, 0), '#ffe9a8', 40, 1); sfx.bell(); }
    }
  }

  // ----- दीपोत्सव: जगतीभोवती दिवे -----
  festival() {
    const pts = [];
    for (let x = -18.6; x <= 18.6; x += 1.55) { if (x < -2.2 || x > 5.2) pts.push([x, 2.2, 14.3], [x, 2.2, -14.3]); }
    for (let z = -12.8; z <= 12.8; z += 1.55) { pts.push([-18.8, 2.2, z]); if (Math.abs(z) > 3.4) pts.push([18.8, 2.2, z]); }
    for (let i = 0; i < 10; i++) for (const k of [-1, 1]) { const x = 19.3 + i * 0.38; pts.push([x, groundHeight(x, k * 3.17) + 0.5, k * 3.17]); }
    for (let x = 24; x <= 40; x += 2) for (const k of [-1, 1]) pts.push([x, 0.06, k * 2.5]);
    for (const s of SHRINES) for (let i = 0; i < 8; i++) pts.push([s.x + Math.cos(i * 0.785) * 2.8, 2.22, s.z + Math.sin(i * 0.785) * 2.8]);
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
    this.seq = null; $('chap').classList.remove('on'); this.chapT = 0;
    document.body.classList.remove('cine'); $('credits').classList.add('hide');
    const box = $('dialog'); box.classList.add('hide'); box.classList.remove('sub', 'bare');
  }
  // 'story'/'cine'/'win' अवस्थेत दर frame
  update(dt) {
    const g = this.g, t = performance.now() / 1000, s = this.seq, hero = g.hero();
    animateHero(hero, { dt, t, speed: 0 }); this.animateProps(dt); this.updateFly(dt); this.orbit += dt;
    if (this.tam?.h.root.parent) { animate(this.tam.h.rigger, { dt, t, speed: 0, claw: true, windup: this.tam.wind, hurt: this.tam.hurt, stance: 0.04 }); }
    if (this.dipak?.h.root.parent) { const d = this.dipak; animate(d.h.rigger, { dt, t, speed: 0, still: true }); if (d.rise) { d.h.root.position.y += dt * d.rise; d.rise += dt * 0.5; if (Math.random() < 0.7) g.burst(d.h.root.position, '#ffe9a8', 2, 0.8); if (d.h.root.position.y > 9) this.extras.remove(d.h.root); } }
    if (this.smoke && Math.random() < 0.6) g.burst(V(this.smoke.x + Math.random() * 3 - 1.5, this.smoke.y + Math.random() * 4, this.smoke.z + Math.random() * 3 - 1.5), '#5a1f8a', 1, 0);
    if (!s) return;
    s.t += dt; const sh = s.shots[s.i];
    sh.tick?.(s.t, dt);
    if (s.t >= sh.d) this.next();
  }
  camera(cam) {
    const s = this.seq, sh = s?.shots[s.i];
    if (sh?.cam) {
      const k = smooth(s.t / sh.d);
      cam.position.lerpVectors(sh.cam[0], sh.cam[1], k); this.look.lerpVectors(sh.look[0], sh.look[1], k);
      if (cam.aspect < 1) cam.position.sub(this.look).multiplyScalar(sh.tall ?? 1.3).add(this.look);   // उभ्या स्क्रीनवर थोडे मागे
    } else {   // सावकाश परिक्रमा (विजयानंतर)
      const a = 0.6 + this.orbit * 0.1; cam.position.set(Math.cos(a) * 40, 17 + Math.sin(this.orbit * 0.2) * 3, Math.sin(a) * 40); this.look.set(-3, 8, 0);
    }
    if (sh?.shake) { cam.position.x += (Math.random() - 0.5) * sh.shake; cam.position.y += (Math.random() - 0.5) * sh.shake; }
    cam.lookAt(this.look);
    return this.look;
  }
  place(obj, x, z, faceX, faceZ, lift = 0) { obj.position.set(x, groundHeight(x, z) + lift, z); obj.rotation.y = Math.atan2(faceX - x, faceZ - z); }
  // आजी-नायक-चिकू भेटीचे दृश्य; कॅमेऱ्याच्या जागा परत देतो
  meeting() {
    const g = this.g, a = g.aaji.root, ax = a.position.x, az = a.position.z, hx = ax - 1.7, hz = az + 0.9, hero = g.hero();
    this.aajiRy ??= a.rotation.y;
    this.place(a, ax, az, hx, hz); this.place(hero.root, hx, hz, ax, az); hero.root.visible = true; hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0);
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
  hideTamasur() { this.extras.remove(this.tam?.h.root, this.bossGlow); this.smoke = null; }

  // ----- प्रस्तावना -----
  intro(done, replay = false) {
    const g = this.g, top = g.world.topY, L = TEXT.intro;
    this.mark('intro');
    const kal = V(-9, top + 0.8, 0);
    let M;
    const shots = [
      { line: L[0], cam: [V(52, 20, 40), V(30, 13, 38)], look: [V(-2, 8, 0), V(-4, 8, 0)], tall: 1.5, on: () => { this.moodTo = 0.05; g.world.kalash.visible = false; g.hero().root.visible = false; g.chiku.visible = false; } },
      { line: L[1], cam: [V(17, 45, 30), V(1, 54, 12)], look: [V(0, 2, 0), V(-1, 2, 0)], tall: 1.5 },
      { line: L[2], cam: [V(7, top + 3, 13), V(-1, top + 1.5, 8)], look: [kal, kal], on: () => { g.world.kalash.visible = true; g.world.kalash.position.set(-9, top - 0.1, 0); } },
      { line: L[3], cam: [V(20, 8, 26), V(14, 12, 22)], look: [V(-9, 12, 0), V(-9, top - 2, 0)], tall: 1.4, on: () => { this.moodTo = 0.85; cue('dark'); } },
      { line: L[4], cam: [V(3, top + 1.5, 15), V(0, top + 0.6, 11)], look: [V(-9, top - 0.5, 2), V(-9, top, 2)], on: () => { this.moodTo = 0.85; this.tamasur(-9, top - 3.2, 4.6, 3, 15); this.tam.wind = 0.15; } },
      { line: L[5], d: 5.5, cam: [V(6, top + 3, 19), V(13, top + 5, 26)], look: [V(-9, top - 1, 0), V(-6, top - 7, 0)], tall: 1.4, on: () => { this.tam.wind = 1; g.world.kalash.visible = false; this.flyPieces(false); sfx.blast(); g.burst(kal, '#ffd257', 40, 0); }, tick: (t) => { shots[5].shake = Math.max(0, 0.5 - t * 0.5); } },
      { line: L[6], on: () => { this.moodTo = 0; this.hideTamasur(); this.clearFly(); g.chiku.visible = true; M = this.meeting(); Object.assign(shots[6], M.aaji); Object.assign(shots[7], M.hero); Object.assign(shots[8], M.two); Object.assign(shots[9], M.hero); Object.assign(shots[10], M.aaji); Object.assign(shots[11], M.chiku); } },
      { line: L[7] }, { line: L[8] }, { line: L[9] }, { line: L[10] }, { line: L[11] },
      { d: 3.4, cam: [V(34, 5, 14), V(40, 9, 18)], look: [V(-6, 8, 0), V(-6, 11, 0)], tall: 1.4, on: () => this.title('काल्पनिक कथा', 'गोंदेश्वर रक्षक', 3.4) },
    ];
    this.run(shots, 'story', () => {
      this.moodTo = 0; this.hideTamasur(); this.clearFly(); g.world.kalash.visible = false; g.chiku.visible = true; g.hero().root.visible = true;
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
    const g = this.g, L = TEXT.nandi, p = g.P.pos, hero = g.hero(), back = { x: p.x, z: p.z };
    const head = V(p.x, p.y + 1.55, p.z);
    this.place(hero.root, p.x, p.z, 14.2, 0); hero.root.visible = true; hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0);
    this.run([
      { line: L[0], cam: [V(p.x - 3.2, p.y + 2.4, p.z + 2.6), V(p.x - 2.4, p.y + 2.1, p.z + 2)], look: [head, head], on: () => cue('light') },
      { line: L[1], cam: [V(40, 1.6, 9), V(36, 2.4, 6)], look: [V(27, 2.5, 0), V(27, 3.4, 0)], on: () => { this.moodTo = 0.55; this.tamasur(27, 0, 0, 38, 7); this.tam.wind = 0.8; cue('dark'); sfx.blast(); }, shake: 0.06 },
    ], 'story', () => { this.hideTamasur(); hero.root.position.set(back.x, groundHeight(back.x, back.z), back.z); this.moodTo = MOODS[4]; done(); }, '⏭ वगळा');
  }

  // ----- शेवट -----
  ending(done) {
    const g = this.g, top = g.world.topY, L = TEXT.end, hero = g.hero();
    this.mark('end'); this.clearTask(); g.beacon.visible = false; this.hideTamasur();
    hero.rig.rotation.set(0, 0, 0); hero.rig.position.set(0, 0, 0);
    const scene27 = { look: [V(28, 2.3, 0), V(28, 2.2, 0)] };
    let diya, M;
    const shots = [
      { line: L[0], cam: [V(33, 2.8, 9), V(31.5, 2.6, 8)], ...scene27, on: () => { this.moodTo = 0.55; this.tamasur(27, 0, 0, 31, 2); this.tam.wind = 0; this.tam.hurt = 0.9; this.place(hero.root, 30.3, 0.4, 27, 0); hero.root.visible = true; this.place(g.chiku, 30.8, 1.8, 27, 0); g.chiku.visible = true; } },
      { line: L[1], cam: [V(31.5, 2.6, 8), V(31, 2.2, 6)], ...scene27, on: () => {
        diya = { o: new THREE.Group() }; diya.o.position.set(29, 0, 0.3); this.props.add(diya.o); this.diya(diya); },
        tick: (t) => { if (t > 2 && !diya.flame.visible) { diya.flame.visible = true; const gl = sprite(this.glowTex, '#ffcc55', 2.6, 0.9); gl.position.set(0.16, 0.65, 0); diya.o.add(gl); cue('diya'); g.burst(diya.o.position, '#ffcf5a', 14, 0.7); } } },
      { line: L[2], d: 7, cam: [V(30, 1.8, 3.4), V(30.8, 2.6, 4.8)], look: [V(27.7, 1.05, 0.1), V(27.3, 2.8, 0)], on: () => {
        this.hideTamasur(); const h = this.makeDipak(); this.dipak = { h, rise: 0 }; this.extras.add(h.root); this.place(h.root, 27.3, 0, 31, 3); this.moodTo = 0.45; cue('light'); g.burst(V(27, 0, 0), '#fff2b8', 70, 2); },
        tick: (t) => { if (t > 4.2 && !this.dipak.rise) this.dipak.rise = 0.3; } },
      { line: L[3], d: 7.5, cam: [V(19, top + 5, 24), V(5, top + 2.5, 13)], look: [V(-6, top - 7, 0), V(-9, top + 0.8, 0)], tall: 1.4, on: () => { this.extras.remove(this.dipak.h.root); g.world.kalash.visible = false; g.world.kalash.position.set(-9, top - 0.1, 0); this.flyPieces(true); this.moodTo = 0.7; cue('light'); } },
      { line: L[4], d: 8.5, cam: [V(46, 16, 24), V(30, 22, 40)], look: [V(-3, 7, 0), V(-3, 6, 0)], tall: 1.5, on: () => { this.clearFly(); g.world.kalash.visible = true; this.moodTo = 0.66; this.festival(); sfx.bell(); sfx.conch(); } },
      { line: L[5], on: () => { this.moodTo = 0.58; M = this.meeting(); Object.assign(shots[5], M.aaji); Object.assign(shots[6], M.two); Object.assign(shots[7], M.chiku); } },
      { line: L[6] }, { line: L[7] },
      { d: 30, credits: true, on: () => { this.moodTo = 0.68; this.orbit = 0; sfx.bell(); } },
    ];
    this.run(shots, 'cine', () => {
      this.hideTamasur(); this.clearFly(); if (this.dipak) this.extras.remove(this.dipak.h.root);
      if (!this.props.children.some((c) => c.isInstancedMesh)) this.festival();
      this.moodTo = 0.68; g.world.kalash.visible = true; g.world.kalash.position.set(-9, top - 0.1, 0);
      g.aaji.root.rotation.y = this.aajiRy ?? g.aaji.root.rotation.y;
      done();
    }, '⏭ वगळा');
  }

  // ----- कथा-पुस्तक -----
  openBook() {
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
