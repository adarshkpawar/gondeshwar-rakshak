import {stops} from './stops.js';

const $=id=>document.getElementById(id), q=sel=>document.querySelector(sel);
const audio=new Audio(), clips=__NARRATION__, panel=$('panel');
const count=stops.length;
const two=n=>String(n).padStart(2,'0');
const sources='<a href="https://archive.org/details/in.ernet.dli.2015.33309" target="_blank" rel="noopener">H. Cousens · 1931</a>';
export function guide({jump,toggle,reset,ground}){
  let current=-1,en=false,loaded=-1,playing=false;
  const t=(m,e)=>en?e:m;
  function caption(){
    q('#listen span').textContent=playing?t('थांबा','Pause'):t('ऐका','Listen · MR');
    $('again').textContent=playing?t('थांबा','Pause'):t('मराठीत ऐका','Listen in Marathi');
  }
  function paint(){
    const s=stops[current];
    $('num').textContent=two(current+1)+' / '+count;
    q('#progress i').style.width=(current+1)/count*100+'%';
    $('area').textContent=t('मंदिर सफर','TEMPLE WALK');
    $('title').textContent=t(s.mr,s.en);
    q('#map span').textContent=t('नकाशा','Map');
    q('#read span').textContent=t('वाचा','Read');
    $('language').textContent=t('EN','म');
    $('hint').textContent=t('W A S D  चालणे   ·   माउस ओढून पाहा','W A S D  Walk   ·   Drag to look');
    for(const [id,m,e] of [['scale','माणूस आणि मंदिर यांची उंची','Compare visitor and temple heights'],['person','पात्र दाखवा किंवा लपवा','Toggle visitor'],['map','नकाशा आणि ठिकाणे','Map and stops'],['prev','मागे','Previous stop'],['next','पुढे','Next stop'],['help','मदत व संदर्भ','Help and references'],['language','English','मराठी']]){
      $(id).title=t(m,e); $(id).setAttribute('aria-label',t(m,e));
    }
    $('close').setAttribute('aria-label',t('बंद करा','Close'));
    $('view').setAttribute('aria-label',t('गोंदेश्वर मंदिराचा त्रिमितीय परिसर','Gondeshwar Temple in 3D'));
    q('#scale span').textContent=t('सफरीकडे परत','Back to walk');
    q('#summary strong').textContent=t('चौथऱ्यापासून शिखरापर्यंत सुमारे नऊ माणसांची उंची','About nine visitors tall, from platform to stone crown');
    q('#summary small').textContent=t('दक्षिण बाजू · समान प्रमाण · अंदाजित उंची · ध्वज वगळून','South elevation at a common scale · Estimated from plate XLVIII · Flag excluded');
    caption();
  }
  function halt(){
    audio.pause();playing=false;
    $('playhead').hidden=true;
    if(loaded>=0)audio.currentTime=0;
  }
  function select(i){
    if(current!==i)halt();
    current=i;paint();
  }
  function go(i){
    if(panel.open)panel.close();
    reset();select((i+count)%count);jump(current);
  }
  function nearby(){
    const dist=s=>Math.hypot(s.at[0]-ground.x,s.at[1]-ground.z);
    let i=current;
    for(let j=0;j<count;j++)if(dist(stops[j])<dist(stops[i]))i=j;
    if(i!==current && dist(stops[i])+.25<dist(stops[current]))select(i);
  }
  const clock=n=>Math.floor(n/60)+':'+two(Math.floor(n%60));
  function tick(){
    if(!Number.isFinite(audio.duration))return;
    $('seek').value=1000*audio.currentTime/audio.duration;
    $('time').textContent=clock(audio.currentTime)+' / '+clock(audio.duration);
  }
  audio.ontimeupdate=audio.onloadedmetadata=tick;
  audio.onended=()=>{halt();caption()};
  audio.onpause=audio.onplay=()=>{playing=!audio.paused;caption()};
  $('seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/1000};
  $('listen').onclick=$('again').onclick=async()=>{
    if(!audio.paused){audio.pause();return}
    if(loaded!==current){
      loaded=current;
      audio.src='data:audio/mpeg;base64,'+clips[loaded];
    }
    $('playhead').hidden=false;
    try{await audio.play()}catch(e){
      if(e.name!=='AbortError')$('time').textContent=t('आवाज उपलब्ध नाही','Audio unavailable');
    }
  };
  function show(id,heading){
    reset();
    for(const block of panel.querySelectorAll('section'))block.hidden=block.id!==id;
    $('eyebrow').textContent=heading;
    panel.showModal();panel.scrollTop=0;
  }
  $('close').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target===panel && e.clientX<panel.getBoundingClientRect().left)panel.close()};
  $('read').onclick=()=>{
    const s=stops[current];
    q('#article h2').textContent=t(s.mr,s.en);
    q('#article p').textContent=t(s.body,s.english);
    $('note').innerHTML=sources+' · '+s.ref+'<br>'+t('ही ऐतिहासिक नोंदींवर आधारित कलात्मक पुनर्रचना आहे.','This is an interpretive reconstruction based on historic records.');
    show('article',two(current+1)+' / '+count);
  };
  $('map').onclick=()=>{
    const plan=$('plan');
    plan.innerHTML=`<g fill="#74644e" stroke="#bbac8b"><path d="M-19 -14.5h38v29h-38z"/><path d="M-2 14.5h5v2.5h-5zM-2 -14.5h5v-2.5h-5zM19 -2h3v4h-3zM-19 -2h-3v4h3z"/>
      <g fill="#332f28"><path d="M-4.7 -5.1h3v-3h4.4v3h3v3h2.7v4.2H5.7v3h-3v3h-4.4v-3h-3v-2.6h-1l-3.3 2-4.6-4.5L-9-4.5l3.3 2h1z"/>
      <path d="M12.4 -2.2h4.5v4.4h-4.5z"/>${[-1,1].flatMap(i=>[-1,1].map(k=>`<rect x="${15*i-2.45}" y="${11*k-1.66}" width="4.9" height="3.32"/>`)).join('')}</g></g>
      <path d="M.5 17v16M22 0h8M-3 34h9" stroke="#977e58" stroke-width="1"/>
      <g fill="#dfb778" stroke="none" font-size="2.7" text-anchor="middle"><path d="M-26 -17l-1 4 1-1 1 1z"/><text x="-26" y="-10">N</text></g>`;
    $('places').replaceChildren();
    stops.forEach((s,i)=>{
      const active=i===current;
      const btn=document.createElement('button');
      btn.innerHTML='<span>'+two(i+1)+'</span>'+t(s.mr,s.en);
      btn.setAttribute('aria-current',String(active));btn.onclick=()=>go(i);
      $('places').append(btn);
      const marker=document.createElementNS('http://www.w3.org/2000/svg','g');
      marker.setAttribute('transform','translate('+s.at.join(' ')+')');
      marker.style.cursor='pointer';
      marker.innerHTML=`<title>${t(s.mr,s.en)}</title><circle r="${active?1.12:.67}" fill="${active?'#fff':'#ffcd78'}" stroke="#2f2412"/>`;
      marker.onclick=()=>go(i);plan.append(marker);
    });
    const pin=document.createElementNS('http://www.w3.org/2000/svg','path');
    pin.setAttribute('d','M0 1.45L-1 -1.1 0 -.65 1 -1.1Z');
    pin.setAttribute('transform','translate('+ground.x+' '+ground.z+') rotate('+(-yaw*180/Math.PI)+')');
    pin.setAttribute('fill','#8ce9ee');pin.setAttribute('stroke','#000');pin.style.pointerEvents='none';plan.append(pin);
    show('atlas',t('नकाशा · ठिकाण निवडा','Map · Choose a stop'));
  };
  $('help').onclick=()=>{
    $('manual').innerHTML=t(`<h2>कशी फिराल?</h2>
    <p>बोटाने किंवा माउसने दृश्य ओढा. वाटेवर टिचकी द्या किंवा जॉयस्टिक वापरा. संगणकावर WASD किंवा बाण वापरा. माउसचं चाक फिरवून जवळून पाहा.</p>
    <p>फिरताना जवळच्या ठिकाणाची माहिती बदलते. ऐका किंवा वाचा निवडा. पुढच्या ठिकाणी थेट जाण्यासाठी उजवा बाण किंवा नकाशा वापरा. चालणाऱ्या व्यक्तीचं चिन्ह दाबून पात्र दाखवा. अरुंद जागेत दृश्य आपोआप बदलतं.</p>
    <h3>सफरीविषयी</h3><p>जुने आराखडे व छायाचित्रांच्या आधारे घडवलेलं हे त्रिमितीय रूप आहे. आजची प्रत्यक्ष मोजणी झालेली नाही. कोरीव प्रतिमा, रंग, गाभाऱ्यातील वस्तू आणि परिसर यांमध्ये कलात्मक अंदाज आहेत. मराठी आवाज कृत्रिम आहे.</p>`,
    `<h2>Explore the site</h2><p>Drag to look around. Tap the path to approach a point, or use the joystick. On a keyboard, use WASD or arrows to walk and Q or E to turn. Scroll to inspect a carving.</p>
    <p>The guide changes as you walk. Listen in Marathi or read in either language. The chevrons and map take you directly to a stop. The walking icon toggles the visitor. Narrow spaces switch to eye level.</p>
    <p>C · Scale &nbsp; V · Visitor &nbsp; M · Map &nbsp; L · Audio &nbsp; R · Read</p><h3>About this reconstruction</h3><p>The model interprets historical drawings and photographs. The ruler compares the building to a 1.70 m visitor using a parallel projection. Present-day dimensions, figures, finishes, ritual objects and surroundings are approximate. The Marathi narration is synthetic.</p>`)+
    '<h3>'+t('संदर्भ','Sources')+'</h3><p>'+sources+' · pp. 36–39, XLII–LII<br><a href="https://archive.org/details/wbsl.19223" target="_blank" rel="noopener">Nasik Gazetteer · 1883</a> · p. 648</p><small>Three.js · Blender · MakeHuman · Poly Haven · SYSPIN, IISc Bengaluru</small>';
    show('manual',t('मार्गदर्शक','Visitor guide'));
  };
  $('next').onclick=()=>go(current+1);$('prev').onclick=()=>go(current-1);
  $('language').onclick=()=>{en=!en;document.documentElement.lang=t('mr','en');paint()};
  $('person').onclick=toggle;
  let yaw=0;
  return {go,nearby,pause:()=>audio.pause(),modal:()=>panel.open,orient:y=>yaw=y};
}
