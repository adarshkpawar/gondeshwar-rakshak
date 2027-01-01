"""Touch regression test. Drive Chromium using its emulated touchscreen."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, shutil, subprocess, sys

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    if len(sys.argv) == 2:
        build = Path(sys.argv[1]).resolve()
    else:
        build = Path(tmp)/'phone.html'
        subprocess.run(['python3','campaign/build.py',str(build)],cwd=root,
                       env={**os.environ,'INSPECT':'1'},check=True)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    pg = browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors = []
    pg.on('pageerror',lambda e: (errors.append(str(e)),print('Page error',e)))
    pg.route('**/*',lambda r: r.fulfill(path=build,content_type='text/html')
             if r.request.resource_type=='document' else r.fulfill(status=204))
    pg.add_init_script('''window.requestAnimationFrame=fn=>window.frame=fn;
        localStorage.setItem("gr2_prefs",JSON.stringify({quality:"low",lang:"en"}))''')
    pg.goto('http://localhost/index.html',timeout=180000)
    pg.wait_for_function('window.engine && document.getElementById("loading").classList.contains("hide")',
                         polling=200,timeout=150000)
    ev = pg.evaluate
    ev("""window.x=engine;window.p=x.P;window.h=x.hero;window.step=async(n=1)=>{
        for(let i=0;i<n;i++){x.vx(.05);await Promise.resolve()}
    };window.start=async(m,s=0)=>{p.save={};x.yw(m,s);await step(s?5:94)};void 0""")
    session = pg.context.new_cdp_session(pg)
    def point(selector):
        box = pg.locator(selector).bounding_box()
        assert box, selector
        return [round(box['x']+box['width']/2),round(box['y']+box['height']/2)]
    def touch(kind,*points):
        session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[
            {'id':i+1,'x':xy[0],'y':xy[1]} for i,xy in enumerate(points)]})
    def tap(selector):
        pg.touchscreen.tap(*point(selector))
    def act(action):
        return '[data-a="'+action+'"]'
    def check_layout():
        bad = ev("""()=>[...document.querySelectorAll('#joy,#namaste,[data-a],#kit button,#top button,#mini')]
         .filter(el=>{const b=el.getBoundingClientRect();if(!b.width)return false;
          const t=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
          return !el.contains(t)||b.left<0||b.top<0||b.bottom>innerHeight||b.right>innerWidth
         }).map(el=>el.id||el.dataset.a)""")
        assert not bad, (pg.viewport_size,bad,ev('[p.mode, document.body.className,innerWidth,innerHeight]'))
    tap('#menu h1')
    pg.wait_for_function('document.fullscreenElement===document.documentElement',polling=100)
    ev('document.exitFullscreen()')
    pg.wait_for_function('!document.fullscreenElement',polling=100)
    tap('#menu h1')
    assert not ev('!!document.fullscreenElement')
    tap('#menu [data-fullscreen]')
    pg.wait_for_function('!!document.fullscreenElement',polling=100)
    print('First tap, exit and manual fullscreen passed')
    # The chapter starts a short walk away from a mount.
    ev("start(2,1)")
    check_layout()
    ev("document.getElementById('settingsPause').click()")
    tap("#showFrames")
    ev("document.getElementById('settings').close();for(let i=1;i<=51;i++)x.frameMeter(i*20)")
    assert ev("!document.getElementById('frameMeter').hidden && document.getElementById('frameMeter').textContent.includes('50 FPS')")
    ev("document.getElementById('showFrames').click()")
    assert ev("document.getElementById('frameMeter').hidden")
    print('Landing',ev("[p.mode,h.pos.toArray(),p.spots.length]"))
    tap(act('use'))
    ev('step(95)')
    assert ev('h.busy && h.pos.x < -35'),ev('h.pos.toArray()')
    joy=point('#joy')
    touch('Start',[joy[0],joy[1]+45])
    ev('step(26)')
    stopped=ev('h.pos.toArray()')
    ev('step(10)')
    assert stopped==ev('h.pos.toArray()'),(stopped,ev('h.pos.toArray()'))
    touch('End')
    touch('Start',[joy[0],joy[1]-45])
    ev('step(24)')
    assert ev('h.pos.x')<stopped[0]-1
    touch('End')
    print('Use, mount, brake and resume passed')
    ev('start(12)')
    ev('h.place(5,96,Math.PI);step(5)')
    for width,height in [(320,568),(390,844),(568,320),(667,375),(844,390)]:
        pg.set_viewport_size({'width':width,'height':height})
        ev('step(3)')
        check_layout()
    print('Button hit targets passed')
    ev('start(12);')
    ev('h.place(5,96,Math.PI);step(4)')
    check_layout()
    joy=point('#joy')
    up=[joy[0],joy[1]-48]
    touch('Start',joy)
    touch('Move',up)
    pg.wait_for_selector('#joy.held',state='attached')
    ev('step(12)')
    assert ev('Math.hypot(h.pos.x-5,h.pos.z-96)>1'),ev('h.pos.toArray()')
    yaw=ev('x.yaw')
    touch('Start',up,[400,163])
    touch('Move',up,[454,163])
    touch('Move',up,[495,163])
    pg.wait_for_function('yaw=>Math.abs(x.yaw-yaw)>.1',arg=yaw,polling=30,timeout=3000)
    ev('step(3)')
    assert abs(ev('x.yaw')-yaw)>.1
    touch('End')
    touch('Start',up)
    touch('Start',up,point(act('jump')))
    ev('step(3)')
    assert ev('h.air && h.speed>0'),ev('[h.air,h.speed]')
    touch('Cancel')
    ev('step(30)')
    assert ev('h.speed<.02'),ev('h.speed')
    print('Move, camera, simultaneous jump and cancel passed')
    tap(act('sprint'))
    assert ev('document.querySelector("[data-a=sprint]").classList.contains("on")')
    tap(act('crouch'))
    ev('step(2)')
    assert ev('h.crouch')
    tap(act('crouch'))
    touch('Start',point(act('guard')))
    ev('step(3)')
    assert ev('h.guard')
    touch('End')
    ev('step(4)')
    assert not ev('h.guard')
    tap(act('light'))
    assert ev('h.attack>0')
    ev('step(30)')
    tap(act('heavy'))
    assert ev('h.attack>0')
    ev('step(35)')
    tap(act('dodge'))
    assert ev('h.roll>0')
    ev('step(30)')
    tap('#blade')
    assert ev("h.weapon==='sword'"),ev("h.weapon")
    tap('#ward')
    assert ev('h.ward>0')
    touch('Start',point('#bow'))
    ev('step(5)')
    assert ev('x.arsenal.charging>.1')
    touch('End')
    assert not ev('x.arsenal.charging')
    print('Combat buttons passed')
    ev('step(20)')
    touch('Start',point('#bow'))
    ev('step(5)')
    assert ev('x.arsenal.charging>.1')
    touch('Cancel')
    assert not ev('x.arsenal.charging')
    tap('#pbtn')
    assert ev("p.mode==='pause'")
    tap('#pause [data-fullscreen]')
    pg.wait_for_function('!document.fullscreenElement',polling=100)
    tap('#resume')
    assert ev("p.mode==='play'")
    assert not ev('document.querySelector("[data-a=sprint]").classList.contains("on")')
    pg.set_viewport_size({'width':390,'height':844})
    ev('step(4)')
    check_layout()
    joy=point('#joy')
    touch('Start',joy)
    touch('Move',[joy[0]+46,joy[1]])
    ev('step(7)')
    assert ev('h.speed>1')
    touch('End')
    ev('step(20)')
    assert ev('h.speed<.02')
    # Early story uses its own triggers. Neither an inactive world nor the
    # temple exclusion around (0,0) should suppress a call in local arena space.
    ev("start(4,1)")
    ev("step(15)")
    assert ev("""()=>{
      const mesh=x.ft.akhada.maruti;mesh.updateMatrix();mesh.geometry.computeBoundingBox();
      const b=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
      return b.min.y>=.5&&b.max.y<1.5&&b.max.y-b.min.y>.8&&b.max.z< -11.65&&b.min.z> -13.1
    }""")
    ev("""window.mountState=()=>[p.mode,p.region.id,h.pos.toArray(),x.Oe.horse?.position.toArray(),
        x.Oe.coming,x.Oe.near()?.label,x.DA('toast').textContent, h.busy, !!x.Oe.mount]""")
    def horse_arrives():
        assert ev("x.Oe.coming&&x.Oe.horse.visible"),ev("mountState()")
        ev("step(75)")
        assert ev("!x.Oe.coming&&x.Oe.near()?.label==='Mount the horse'"),ev("mountState()")
    ev("""async()=>{
      h.place(x.goal.x,x.goal.z);await step(6);
      for(let i=0;i<8&&p.mode==='talk';i++){x.km();await step(8)}
    }""")
    assert ev("x.DA('goal').textContent==='Stand before the shrine'"),ev("mountState()")
    tap(act('horse'))
    horse_arrives()
    tap(act('use'))
    ev("step(72)")
    assert ev("!!x.Oe.mount"),ev("mountState()")
    tap(act('horse'))
    ev("step(40)")
    assert ev("!x.Oe.mount&&!h.busy"),ev("mountState()")
    print("Akhada shrine, horse call, mount and dismount passed")
    ev("document.getElementById('roam').click();step(12)")
    pg.keyboard.press('h')
    horse_arrives()
    pg.keyboard.press('e')
    ev("step(70)")
    assert ev("!!x.Oe.mount"),ev("mountState()")
    pg.keyboard.press('e')
    ev("step(40)")
    assert ev("!x.Oe.mount&&!h.busy"),ev("mountState()")
    ev("h.place(0,10,0);step(3)")
    tap(act('horse'))
    assert ev("!x.Oe.coming&&x.DA('toast').textContent.includes('temple grounds')"),ev("mountState()")
    ev("start(2,1)")
    tap(act('horse'))
    ev("step(95)")
    assert ev("h.busy&&h.pos.x< -35&&!x.Oe.horse.visible"),ev("mountState()")
    print("Free roam keyboard, temple boundary and guided horse shortcut passed")
    assert not errors,errors
    print('Pause, resume and portrait input passed')
    browser.close()
