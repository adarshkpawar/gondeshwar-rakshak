// Finger ownership is per control. A second finger can tap or drag the
// camera without steering or releasing the first finger's joystick.
const stick=DA('joy'), knob=DA('knob');
const actionButtons=[...DA('btns').querySelectorAll('[data-a]')];
const actionNames={
  horse:['घोडा','Horse'], sprint:['धाव','Run'], pet:['चिकू','Chiku'],
  crouch:['वाक','Duck'], use:['कृती','Use'], guard:['बचाव','Guard'],
  dodge:['चकवा','Dodge'], jump:['उडी','Jump'], heavy:['जोर','Heavy'],light:['वार','Strike']
};
const fingers=new Map();
let stickId=null;
function updateTouchLabels(){
  for(const el of actionButtons){
    const label=St(...actionNames[el.dataset.a]);
    el.setAttribute('aria-label',label);
    el.dataset.caption=label;
  }
  stick.setAttribute('aria-label',St('हालचाल','Move'));
}
function releaseStick(){
  stickId=null; Rs.x=Rs.y=0;knob.style.transform='';
  stick.classList.remove('held')
}
function setStick(e){
  const rect=stick.getBoundingClientRect(),r=rect.width/2;
  const x=e.clientX-rect.left-r,y=e.clientY-rect.top-r;
  const d=Math.hypot(x,y),dead=r*.11;
  const scale=Jn((d-dead)/(r*.74-dead),0,1)/(d||1);
  Rs.x=x*scale;Rs.y=y*scale;
  const travel=r*.60;
  knob.style.transform='translate('+Rs.x*travel+'px,'+Rs.y*travel+'px)';
}
function resetTouch(){
  releaseStick();Pn=null;
  fingers.clear();
  for(const key in ko)ko[key]=false;
  for(const el of actionButtons){
    el.classList.remove('on','held');
    if(el.hasAttribute('aria-pressed'))el.setAttribute('aria-pressed','false')
  }
  arsenal.cancelCharge();
}
addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&!document.body.classList.contains('touch'))document.body.classList.add('touch')
},true);
stick.addEventListener('pointerdown',e=>{
  e.preventDefault();
  if(!ur()||stickId!==null)return;
  zs();stick.setPointerCapture(e.pointerId);stickId=e.pointerId;
  stick.classList.add('held');setStick(e)
});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)setStick(e)});
const releases=['pointerup','pointercancel','lostpointercapture'];
for(const event of releases)stick.addEventListener(event,e=>{
  if(e.pointerId===stickId)releaseStick()
});
for(const button of actionButtons){
  const id=button.dataset.a;
  const toggle=id==='sprint'||id==='crouch';
  if(toggle)button.setAttribute('aria-pressed','false');
  button.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();
    if(!ur()||fingers.has(id))return;
    zs();button.setPointerCapture(e.pointerId);fingers.set(id,e.pointerId);
    button.classList.add('held');
    if(toggle){
      ko[id]=!ko[id];
      button.classList.toggle('on',ko[id]);button.setAttribute('aria-pressed',String(ko[id]));
    }else if(id==='guard')ko.guard=true;
    else if(id==='use')km();
    else if(id==='horse')Oe.callHorse();
    else if(id==='light'||id==='heavy')$.attackInput(id);
    else if(id==='jump')$.jumpInput();
    else if(id==='dodge')$.dodgeInput();
    else if(id==='pet')Nm()
  });
  for(const event of releases)button.addEventListener(event,e=>{
    if(fingers.get(id)!==e.pointerId)return;
    fingers.delete(id);button.classList.remove('held');
    if(id==='guard')ko.guard=false
  })
}
addEventListener('blur',resetTouch);
addEventListener('orientationchange',resetTouch);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouch()});
for(const area of [stick,DA('btns'),DA('kit')])area.addEventListener('contextmenu',e=>e.preventDefault());
