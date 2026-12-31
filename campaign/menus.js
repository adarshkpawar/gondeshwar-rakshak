// Settings are shared between title and pause. Values apply on input, even
// when the dialog is dismissed with Escape while a slider has focus.
(()=>{
  const prefs=DA("settings"), chooser=DA("missions"), select=DA("chapter");
  js=!!ze.muteAll;
  if(!["auto","low","balanced","high"].includes(ze.quality))ze.quality="auto";
  function settings(){
    DA("muteAll").checked=js;
    for(const key of ["sens","musicVol","voiceVol"]){
      const input=DA(key);
      input.value=ze[key]??1;
      const update=()=>{
        const val=input.valueAsNumber;
        input.nextElementSibling.value=key==="sens"?val.toFixed(1)+"×":Math.round(val*100)+"%";
      };
      update();
      input.oninput=()=>{
        ze[key]=input.valueAsNumber;
        update();
        Oo.set("gr2_prefs",ze)
      };
    }
    prefs.showModal();
  }
  DA("settingsMain").onclick=DA("settingsPause").onclick=settings;
  DA("guideMain").onclick=DA("guidePause").onclick=()=>DA("guide").showModal();
  DA("muteAll").onchange=ev=>{if(js!==ev.target.checked)wM()};
  // Select a chapter without changing save data until Begin is chosen.
  const launch=select.onchange;
  select.onchange=()=>DA("playMission").disabled=!select.value;
  DA("pickMission").onclick=()=>{
    select.value="";
    select.onchange();
    DA("overwrite").hidden=P.save.m==null;
    chooser.showModal();
  };
  DA("playMission").onclick=ev=>{
    ev.preventDefault();
    if(!select.value)return;
    chooser.close();
    launch({target:select});
  };
  const fresh=DA("new").onclick;
  DA("new").onclick=()=>{
    if(P.save.m==null)fresh();
    else DA("restartJourney").showModal();
  };
  DA("confirmRestart").onclick=ev=>{
    ev.preventDefault();
    DA("restartJourney").close();fresh();
  };
  // Keep hidden HUD buttons out of the keyboard focus order while paused.
  new MutationObserver(()=>{
    DA("hud").inert=P.mode==="pause";
  }).observe(DA("pause"),{attributeFilter:["class"]});
  for(const dlg of [prefs,chooser,DA("guide"),DA("restartJourney")]){
    dlg.addEventListener("click",ev=>{
      if(ev.target!==dlg)return;
      const {left,right,top,bottom}=dlg.getBoundingClientRect();
      if(ev.clientX<left||ev.clientX>right||ev.clientY<top||ev.clientY>bottom)dlg.close();
    })
  }
})();
