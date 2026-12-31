"""Run after INSPECT=1 npm run classic with Python Playwright and Chromium installed.

Jump to objectives and use the debug combat shortcut, exercising the actual
chapter transitions, input handlers, speech decoding, collision and pickups.
"""
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright


def play(page):
    page.add_init_script("""
      // Step the simulation explicitly so the test doesn't depend on GPU speed.
      window.requestAnimationFrame = fn => { window.frame = fn };
      window.voiced = false;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        if (this.buffer?.duration > 1 && !this.loop && this.buffer?.numberOfChannels === 1) window.voiced = true;
        return start.apply(this,args);
      };
    """)
    bundle = Path(__file__).resolve().parents[1] / 'classic.html'
    page.route('**/*', lambda r: r.fulfill(path=bundle, content_type='text/html')
               if r.request.resource_type == 'document' else r.fulfill(status=204))
    page.goto('http://localhost/index.html', timeout=120000)
    page.wait_for_function('document.querySelector(".card") && !document.getElementById("start").disabled',polling=150,timeout=120000)
    evaluate = page.evaluate
    evaluate("document.getElementById('enter')?.click()")
    evaluate("""
      window.game = window.__gr;
      window.story = game.story;
      window.click = id => document.getElementById(id).click();
      window.moveToItem = (item,y) => {
        const p = game.P;
        p.pos.set(item.x,y,item.z);
        p.vx = p.vy = p.vz = 0;
        game.step(.1);
      };
      document.querySelectorAll('.card')[1].click();
      click('start');
    """)
    assert evaluate("story.g.heroDef().id") == 'meera'
    page.wait_for_function("window.voiced", polling=100, timeout=60000)
    evaluate("""
      window.shots = () => {
        const result=[];
        while(story.seq && result.length<25){
          const {i,shots}=story.seq;
          story.seq.t=3.45;
          story.update(1/30);
          story.camera(game.camera);
          if(!game.camera.position.toArray().every(Number.isFinite)) throw Error('Invalid camera');
          result.push([shots[i].gesture,story.storm]);
          story.next();
        }
        return result;
      }; void 0;
    """)
    opening=evaluate("shots()")
    assert not opening[3][1] and all(storm for _,storm in opening[4:])
    evaluate("click('weapon')")
    assert evaluate("game.hero().weapon.id") == 'spear'
    for key, name in [('1', 'gada'), ('E', 'sword'), ('3', 'spear')]:
        page.keyboard.press(key.lower())
        assert evaluate("game.hero().weapon.id") == name

    def walk(x, z, angle, seconds):
        evaluate(f"game.relocate({x},{z},{angle});game.step(.2)")
        page.keyboard.down('w')
        evaluate(f"game.step({seconds})")
        page.keyboard.up('w')
        pos=evaluate("game.P.pos.toArray()")
        print("Walk",x,z,pos)
        return pos

    assert evaluate("story.storm")
    page.keyboard.press('Tab')
    assert evaluate('document.querySelector("#atlas").open && game.state==="atlas"')
    page.keyboard.press('Escape')
    page.wait_for_function('game.state==="play"',polling=100)
    _,_,z = walk(1.5,28,3.14159265,5.5)
    assert z>65
    for sign in [-1,1]:
        for z in [-11.15,11.15]:
            x,y,_ = walk(10.1*sign,z,-sign*1.5707963,1.1)
            assert x*sign>14.38 and y>2.6
    x,y,_ = walk(34,0,-1.5707963,7)
    assert evaluate("game.waterDepth(game.P.pos)>1")
    x,y,_ = walk(x,0,1.5707963,6)
    assert x<58 and y>=0
    evaluate("game.relocate(-14.6,0,-Math.PI/2);game.step(.25)")
    page.keyboard.press('f')
    assert evaluate('game.secret.active')
    page.keyboard.down('w')
    evaluate("game.step(8)")
    page.keyboard.up('w')
    page.keyboard.press('f')
    evaluate("game.step(2)")
    assert evaluate("game.secret.crossed && game.P.pos.z>74")
    for x,z in [(.12,69.2),(2.9,72.45),(.14,75.6)]:
        evaluate(f"game.relocate({x},{z},0);game.step(.3)")
        page.keyboard.press('f')
    assert evaluate('game.secret.armour')
    evaluate("game.relocate(1.5,78.5,0);game.step(.3)")
    page.keyboard.press('f')
    page.keyboard.down('s')
    evaluate("game.step(8)")
    page.keyboard.up('s')
    page.keyboard.press('f')
    assert evaluate("!game.secret.active && game.P.pos.x<-14")
    evaluate("game.secret.reset()")
    print("Lake, shrines and cave passed")

    for stage, count in enumerate([5, 3, 6, 9, 1]):
        assert evaluate("game.stage") == stage
        if stage == 2:
            page.keyboard.press('f')
            assert evaluate('story.task.count') == 0
        if stage == 3:
            evaluate('moveToItem(story.task.items[1],2.2)')
            assert evaluate('story.needsColours() && !story.task.count')
        for i in range(evaluate("story.task.count"), count):
            evaluate("moveToItem(story.nearest(),story.nearest().y)")
            if stage == 1:
                page.keyboard.press('j')
                evaluate("game.step(.75)")
            if stage == 2:
                assert evaluate('story.task.count') == i
                if i % 2:
                    evaluate("click('gather')")
                else:
                    page.keyboard.press('f')
        assert evaluate("story.ready(game.stage)"), f"Objective {stage+1}"
        if stage == 4:
            evaluate("game.step(.1)")
            gestures=evaluate("shots()")
            assert gestures[1]==['whisper',True]
            assert evaluate('story.storm && game.enemies().some(e=>e.type==="boss")')
            page.keyboard.down('j')
            evaluate("for(let i=0;i<320&&game.state==='play';i++) game.step(.1)")
            page.keyboard.up('j')
            print(evaluate("[game.state,game.P.hp,game.P.pos.toArray(),game.enemies().map(e=>[e.type,e.hp,e.pos.toArray()])]"))
            assert all(not dark for _,dark in evaluate("shots()"))
            assert evaluate("!story.storm && story.g.world.kalash.visible")
            assert evaluate("game.state") == 'win'
            break
        evaluate("moveToItem(story.g.beacon.position,game.groundHeight(story.g.beacon.position.x,story.g.beacon.position.z))")
        for wave in range(3):
            evaluate("game.step(2)")
            assert evaluate("game.enemies().length"), (stage, wave)
            evaluate("game.killAll(); game.step(.2)")
        evaluate("moveToItem(story.g.beacon.position,game.groundHeight(story.g.beacon.position.x,story.g.beacon.position.z))")
        assert evaluate("game.state") == 'dialog'
        evaluate("game.step(.2);story.camera(game.camera);click('dbtn'); click('skip')")
        print('Completed chapter', stage + 1)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 800, 'height': 520})
    errors = []
    page.on('pageerror', lambda e: print(str(e)[:450],flush=True) or errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    play(page)
    assert not errors, errors
    browser.close()
    print('Reached victory')
