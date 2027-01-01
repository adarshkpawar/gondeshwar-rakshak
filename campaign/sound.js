// Score transitions are independent of dialogue and run through the mute bus.
const journeyAudio=(()=>{
  const music=new Map(), samples=new Float32Array(256);
  Object.assign(nm,{l:['लक्ष्मी','Lakshmi'],m:['आई','Mother'],y:['मूल','Child'],b:['नंदी','Nandi'],H:['हनुमान','Hanuman'],D:['देवी','Devi'],r:['ताम्रवीर','Tamraveer'],f:['भास','Echo']});
  Object.assign(Iw,campaignLines);
  let playing='',speaking=null,sourceNode,analyser,last='',active=false,elapsed=0;
  const url=k=>window.storyRecordings?.[k] || window.gondeshwarAudio?.[k] || mediaClips[k] || 'campaign/'+k+
    (/^voice\/(mr|en)-/.test(k)?'?v=sarvam-v3':'');
  function score(name){
    if(!vt||name===playing)return;
    playing=name;
    if(!music.has(name)){
      const track=new Audio(url('score/'+name+'.mp3'));
      track.loop=true;track.volume=0;
      const source=vt.createMediaElementSource(track);
      source.connect(Xs);music.set(name,track);
    }
    music.get(name).play().catch(()=>{playing=''});
  }
  function theme(){
    if(P.mode==='menu'||P.mode==='darshan')return 'temple';
    const n=Po?.m;
    if(P.save.victory || n===18)return 'dawn';
    if(P.fighting || n===17)return 'boss';
    if(P.under||n===13||n===16||n===0)return 'storm';
    if([3,9,10].includes(n)||$.pos.x<-160&&$.pos.z>110)return 'forest';
    if([1,4,5,12].includes(n))return 'home';
    if([2,7,14].includes(n))return 'temple';
    return 'storm';
  }
  function say(row){
    if(speaking){sourceNode?.disconnect();speaking.pause();speaking.onended=null;speaking.onerror=null;speaking.removeAttribute("src");speaking.load();speaking=null}
    active=false;elapsed=0;last='';
    if(!vt)return;
    Xs.gain.setTargetAtTime(.68,vt.currentTime,.38);
    if(!row)return;
    const [who,body,id]=row;
    if(who==='c'){Zt(1190,.12,'sine',.12,520);setTimeout(()=>Zt(1580,.17,'sine',.1,-450),145);return}
    const key=ze.lang+'-'+id;
    if(!clipLengths[key])return;
    const audio=speaking=new Audio(url('voice/'+key+'.mp3'));
    if(!analyser){analyser=vt.createAnalyser();analyser.fftSize=samples.length;analyser.connect(Bo)}
    const source=sourceNode=vt.createMediaElementSource(audio);
    source.connect(analyser);
    active=true;last=key;P.speaker=who;
    Xs.gain.setTargetAtTime(.19,vt.currentTime,.055);
    audio.onended=audio.onerror=()=>{source.disconnect();if(speaking===audio){active=false;Xs.gain.setTargetAtTime(.68,vt.currentTime,.28)}};
    audio.volume=ze.voiceVol??1;audio.play().catch(()=>audio.onerror?.());
  }
  function tick(dt){
    if(!vt)return;
    if(P.mode==='pause'){
      if(active&&speaking&&!speaking.paused)speaking.pause();
      return
    }
    if(active&&speaking?.paused&&!speaking.ended)speaking.play().catch(()=>{active=false});
    score(theme());
    for(const [name,a] of music){
      const level=Jn(a.volume+(name===playing?.48:-.52)*dt,0,ze.musicVol??1);
      if(a.volume!==level)a.volume=level;
      if(a.volume===0 && !a.paused && name!==playing)a.pause();
    }
    if(speaking&&speaking.volume!==(ze.voiceVol??1))speaking.volume=ze.voiceVol??1;elapsed+=dt;
    let level=0;
    if(active && analyser){
      analyser.getFloatTimeDomainData(samples);
      for(const v of samples)level+=v*v;
      level=Math.min(1,Math.sqrt(level/samples.length)*7);
    }
    $.root.userData.voiceLevel=P.speaker==='a'?level:0;
    $.h.expression?.($.root.userData.voiceLevel,dt);
    P.cast?.[P.speaker]?.h.expression?.(level,dt);
  }
  return {tick,say,start:()=>score(theme()),duration:()=>clipLengths[last]||0,speaking:()=>active&&elapsed<(Number.isFinite(speaking?.duration)?speaking.duration:clipLengths[last]||0)+3};
})();
