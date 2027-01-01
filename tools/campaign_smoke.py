"""Python Playwright. Builds outside the worktree so test controls cannot ship."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, shutil, tempfile, subprocess
root=Path(__file__).resolve().parents[1]
os.chdir(root)
temp=tempfile.TemporaryDirectory()
subprocess.run(["python3","campaign/build.py",temp.name+"/inspect.html"],check=True,env={**os.environ,'INSPECT':'1'})
lines=json.loads(Path("campaign/lines.json").read_text())
lengths=json.loads(Path('campaign/sarvam-durations.json').read_text())
assert set(lengths)=={lang+'-'+key for key,row in lines.items() if row[0]!='c' for lang in ('mr','en')}
assert all(0<t<30 for t in lengths.values())
for key,row in lines.items():
 if row[0]!='c':
  for lang in ["mr","en","hi"]:
   assert Path("campaign/voice",f"{lang}-{key}.mp3").stat().st_size>1100
assert len(list(Path("campaign/score").glob("*.mp3")))==6

w=Path(temp.name)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
 pg=browser.new_page(viewport={'width':920,'height':576})
 errors=[]
 def err(e):
  print('ERROR',str(e)[:310],getattr(e,'stack','')[:500],flush=True);errors.append(str(e)[:220])
 pg.on('pageerror',err)
 pg.on('console',lambda m:err(m.text[:410]) if m.type=='error' else None)
 def route(r):
  path=Path(r.request.url.split('localhost/')[-1].split('?')[0])
  if r.request.resource_type=='document':r.fulfill(path=w/'inspect.html',content_type='text/html')
  elif path.is_file():r.fulfill(path=path,content_type='audio/mpeg')
  else:r.fulfill(status=204)
 pg.route('**/*',route)
 pg.add_init_script('localStorage.setItem("gr2_prefs",JSON.stringify({quality:"low",lang:"en"}));window.requestAnimationFrame=fn=>window.frame=fn;')
 pg.goto('http://localhost/index.html',timeout=240000)
 ev=pg.evaluate
 pg.wait_for_function('window.engine && document.getElementById("loading").classList.contains("hide")',polling=150,timeout=200000)
 ev('''window.x=engine;window.p=x.P;window.h=x.hero;window.$=x.DA;window.step=async(n=1)=>{for(let i=0;i<n;i++){x.vx(.05);await Promise.resolve()}}; window.report=()=>[p.mode,x.stage,p.region.id,h.pos.toArray(),$('goal').textContent,$('prompt').textContent];window.start=(m,s=0)=>{p.save={};x.ze.lang='en';x.yw(m,s)}; void 0''')
 ev("""window.key=(type,code)=>dispatchEvent(new KeyboardEvent(type,{code,key:code.slice(-1)}));window.gotoGoal=async()=>{const g=x.goal;if(g){h.place(g.x,g.z);await step(2)}};
 window.round=async()=>{
  for(let k=0;k<15;k++){
  const mode=p.mode;
  if(p.save.done)return "done"
  if(mode==='card'||mode==='talk')x.km();
  else if(mode==='cine')$('skip').click();
  else if(mode==='choose')$('chlist').children[x.stage.m===6?1:$('chlist').children.length-1].click()
  else if(mode==='play'){
    if(!$('rhythm').classList.contains('hide')){x.km();await step(2);continue}
    if(!$('balance').classList.contains('hide')){x.Xt.KeyW=true;await step(5);x.Xt.KeyW=false;continue}
    if(p.spar&&p.spar!=='bout'){p.stat('evade');p.stat('block');p.stat('parry');await step(3);continue}
    if(p.spar==='bout'){for(const e of x.yn.alive())e.damage(100,0,0,false);await step(4);continue}
    if(p.isChiku()){
     const back=$('prompt').textContent.includes('↓')||$('goal').textContent.includes('↓');
     x.Xt.KeyW=!back;x.Xt.KeyS=back;x.km();
     await step(4);x.Xt.KeyS=x.Xt.KeyW=false;continue;
    }
    if(x.arsenal.target){key("keydown","KeyX");await step(4);key("keyup","KeyX")}
    else if(p.fighting){
     for(const e of x.yn.alive())e.damage(500,60,0,false)
    }
    else if(p.spots.length){await gotoGoal();x.km()}
    else if(x.goal&&!h.busy)await gotoGoal()
  }
  await step(mode==='play'?5:9);
  }
  return report()
 };void 0""")
 print('setup',ev('''()=>[x.va.length,x.ft.hub.world.kalash.position.toArray(),x.ft.hub.colliders.length,typeof h.h.equip]'''))

 # Confirm that intro progression reaches Adarsh's cart, then all M01 checkpoints.
 ev("start(0)")
 for _ in range(22):
  ev("round()")
  if ev("x.stage?.m===2"):break
 assert ev("x.stage.m===2"),ev("report()")
 print("Homecoming passed")

 # Real movement, physical climb and E/Space inputs on the hill.
 ev('''window.run=async n=>{for(let i=0;i<n;i++){if(p.mode==='card'||p.mode==='talk'||p.mode==='cine')x.km();await step()}}
 window.go=async (xx,zz,opts={})=>{
  let q;
  const release=()=>{for(const k of ['KeyW','KeyS','KeyD','KeyA','KeyC'])x.Xt[k]=false};
  for(let i=0;i<220;i++){
    let dx=xx-h.pos.x,dz=zz-h.pos.z;
    if(Math.hypot(dx,dz)<.29)break;
    release(); const a=x.yaw, f=-Math.sin(a)*dx-Math.cos(a)*dz,s=Math.cos(a)*dx-Math.sin(a)*dz;
    x.Xt.KeyC=!!opts.crouch;
    if(Math.abs(f)>Math.abs(s)*.44)x.Xt[f>0?'KeyW':'KeyS']=true;
    if(Math.abs(s)>Math.abs(f)*.44)x.Xt[s>0?'KeyD':'KeyA']=true;
    if(opts.jump&&h.pos.x>33&&h.pos.x<33.5&&!h.air) h.jumpInput();
    await run(1);
  }
  release();await run(6);
  return report();
 };
 window.press=async (n=10)=>{x.km();await run(n);return report()};void 0''')
 def test(cmd):
  print(cmd,ev('async()=>{'+cmd+';return [report(),h.task?.type,h.air,x.yaw] }'))
 def walk(x,z,opt='{}'):
  test(f'await go({x},{z},{opt})')
 test('start(2,1);await run(30);await press(765)')
 walk(7.46,-3)
 test('await press(20);x.Xt.KeyW=true;await run(84);x.Xt.KeyW=false')
 walk(21.55,-7)
 test('await press(24);x.Xt.KeyD=true;await run(193);x.Xt.KeyD=false')
 pg.keyboard.press("Space")
 test('await run(25)')
 walk(31,0)
 walk(39,0,'{jump:true}')
 walk(47.45,0)
 test('await press(42);')
 pg.keyboard.press("Space")
 test('await run(25)')
 for x,z in [(67,0),(70,0),(73.1,1.5),(76,-.5),(82,0),(83.61,7)]:walk(x,z)
 walk(89,7,'{crouch:true}')
 walk(94,5)
 walk(99,-5)
 test('await press(15);await press(15);await press(48);')
 walk(101,5.4)
 test('await press()')
 walk(111.1,5.3)
 test('await press(20)')
 for x,z,n in [(104,-4.1,2),(110,-4.1,1),(110,-1.65,3)]:
  walk(x,z)
  for i in range(n):test('await press(17)')
 walk(115.4,0)
 test('await press(70)')
 test('await run(30)')
 assert ev('h.weapon')=='gada'
 assert ev('x.stage.s')==5
 walk(110,-10)
 test('await run(10)')
 if ev("p.region.id")=="hub":
  walk(-291,-52)
  walk(-291,-49)
  test('await press(790)')

 assert ev("x.stage.m===3"),ev("report()")
 print("Vishnu hill passed")
 ev("start(3)")
 for j in range(68):
  current=ev('round()')
  print(j,current)
  if ev("x.stage?.m===5"):break
 assert ev("x.stage.m===5"),ev('report()')
 print('Forest and akhada passed')
 # Use test-only placement and damage to check progression and persistence.
 ev("start(5)")
 for j in range(145):
  result=ev("round()")
  if result=='done':break
  if j%10==0:print(j,result)
 assert ev("p.save.liberated&&p.save.done&&p.save.victory&&p.save.crowns.length===4"),ev("report()")
 assert ev("x.ft.hub.world.kalash.visible")
 print("Campaign ending passed")

 assert not errors,errors
 browser.close()
temp.cleanup()
