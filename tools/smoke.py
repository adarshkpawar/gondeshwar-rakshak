"""Run after npm run build with Python Playwright and Chromium installed.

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
        if (this.buffer?.duration > 1) window.voiced = true;
        return start.apply(this,args);
      };
    """)
    bundle = Path(__file__).resolve().parents[1] / 'index.html'
    page.route('**/*', lambda r: r.fulfill(path=bundle, content_type='text/html')
               if r.request.resource_type == 'document' else r.fulfill(status=204))
    page.goto('http://localhost/index.html', timeout=120000)
    evaluate = page.evaluate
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
    evaluate("story.skip(); click('weapon')")
    assert evaluate("game.hero().weapon.id") == 'spear'
    for key, name in [('1', 'gada'), ('E', 'sword'), ('3', 'spear')]:
        page.keyboard.press(key.lower())
        assert evaluate("game.hero().weapon.id") == name

    for stage, count in enumerate([5, 3, 6, 9, 1]):
        assert evaluate("game.stage") == stage
        if stage == 2:
            page.keyboard.press('f')
            assert evaluate('story.task.count') == 0
        if stage == 3:
            evaluate('moveToItem(story.task.items[1],2.2)')
            assert evaluate('story.needsColours() && !story.task.count')
        for i in range(count):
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
            evaluate("game.step(.1); story.skip(); game.killAll(); game.step(.2); story.skip()")
            assert evaluate("game.state") == 'win'
            break
        evaluate("moveToItem(story.g.beacon.position,2.2)")
        for wave in range(3):
            evaluate("game.step(2)")
            assert evaluate("game.enemies().length"), (stage, wave)
            evaluate("game.killAll(); game.step(.2)")
        evaluate("moveToItem(story.g.beacon.position,2.2)")
        assert evaluate("game.state") == 'dialog'
        evaluate("click('dbtn'); click('skip')")
        print('Completed chapter', stage + 1)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 800, 'height': 520})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    play(page)
    assert not errors, errors
    browser.close()
    print('Reached victory')
