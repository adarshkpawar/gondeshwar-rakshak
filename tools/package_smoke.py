"""Exercise the shipped launcher and audio without instrumenting game source."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,shutil,tempfile,zipfile
from urllib.parse import urlparse
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    root=Path(__file__).resolve().parents[1]
    pc=len(sys.argv)>1
    if pc:
        root=Path(tmp)
        with zipfile.ZipFile(sys.argv[1]) as z:z.extractall(root)
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:225]))
    def handle(r):
        path=root/urlparse(r.request.url).path.lstrip('/')
        if path.is_file():r.fulfill(path=path)
        else:r.fulfill(status=404)
    page.route('**/*',handle)
    page.add_init_script('''window.requestAnimationFrame=fn=>window.frame=fn;
      localStorage.setItem("gr2_prefs",JSON.stringify({quality:"low",lang:"mr"}));
      window.played=[];const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){window.played.push(this);return play.call(this)}''')
    page.goto('http://localhost/index.html',timeout=240000)
    ev=page.evaluate
    def wait(expr,timeout=12000):
        page.wait_for_function(expr,polling=100,timeout=timeout)
    wait("document.querySelector('#loading.hide') && !document.getElementById('savedGames').hidden",250000)
    assert not ev('!!window.engine')
    ev("document.getElementById('lang').click()")
    assert ev("document.documentElement.lang==='hi'")
    assert ev("document.getElementById('new').textContent==='नई यात्रा'")
    ev("document.getElementById('new').click()")
    wait("document.getElementById('stext').textContent.includes('सिन्नर के बारह')")
    wait('played.some(a=>!a.loop && a.currentTime>0 && a.duration>1)')
    if pc:assert ev("played.every(a=>a.src.startsWith('data:audio/'))")
    else:assert ev("played.some(a=>a.src.endsWith('/hi-open.mp3'))")
    wait('''async()=>{const db=await new Promise(ok=>indexedDB.open("gondeshwar-sinnar").onsuccess=e=>ok(e.target.result));
      const rows=await new Promise(ok=>db.transaction("chapters").objectStore("chapters").getAll().onsuccess=e=>ok(e.target.result));db.close();return rows.some(x=>x.chapter===0)}''')
    assert not errors,errors
    print('PASS', 'PC' if pc else 'web','launcher, Hindi text, audio playback, chapter database')
    browser.close()
