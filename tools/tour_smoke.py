"""Build with INSPECT=1 npm run tour first. Rebuild without INSPECT for release."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'), args=[
        '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    pg.add_init_script("""window.requestAnimationFrame=()=>{};
        const NativeAudio=Audio;
        window.Audio=function(){return window.player=new NativeAudio()};""")
    bundle = Path(__file__).resolve().parents[1]/'tour/index.html'
    pg.route('**/*', lambda r: r.fulfill(path=bundle, content_type='text/html')
             if r.request.resource_type == 'document' else r.fulfill(status=204))
    pg.goto('http://localhost/index.html', timeout=120000)
    pg.wait_for_function('!!window.walkTest', polling=200, timeout=90000)
    ev = pg.evaluate
    ev('window.T=walkTest;void 0')
    # A spawn may be valid but stranded on a disconnected platform. Flood from
    # the court in 12.5 cm strides with the same collision and step limit as WASD.
    unreachable = ev("""()=>{
      const {free,level,stops}=T, N=720, origin=360;
      const map=new Uint8Array(N*N), queue=new Int32Array(N*N);
      const id=([x,z])=>Math.round(x*8)+origin+(Math.round(z*8)+origin)*N;
      let head=0,tail=0;
      queue[tail++]=id(stops[0].at);
      while(head<tail){
        const k=queue[head++],x=(k%N-origin)/8,z=(Math.floor(k/N)-origin)/8;
        const y=level(x,z);
        for(const j of [k+1,k-1,k+N,k-N]){
          if(map[j])continue;
          if(free((j%N-origin)/8,(Math.floor(j/N)-origin)/8,y)){
            map[j]=1;queue[tail++]=j;
          }
        }
      }
      return stops.filter(({at:[x,z]})=>!free(x,z,level(x,z))||!map[id([x,z])]).map(s=>s.id);
    }""")
    print('Unreachable stops', unreachable)
    assert not unreachable
    pg.keyboard.press('c')
    height = ev('T.bounds().max.y-T.bounds().min.y')
    print('Standing height', height)
    assert abs(height-1.70) < .001
    pg.keyboard.press('Escape')
    pg.keyboard.press("v")
    ev("T.walk(.05)")
    assert ev("T.visitor.root.visible")
    pg.keyboard.press("v")
    pg.keyboard.down('w')
    ev('for(let i=0;i<75;i++)T.walk(.05)')
    pg.keyboard.up('w')
    assert ev('T.ground.z<24')
    assert ev('document.querySelector("#num").innerText.startsWith("03")')
    ev('document.querySelector("#language").click()')
    pg.keyboard.press('m')
    assert ev('document.querySelectorAll("#places button").length===20')
    ev('document.querySelectorAll("#places button")[7].click()')
    pg.keyboard.press('r')
    assert 'assembly hall' in ev('document.querySelector("#article h2").textContent')
    pg.keyboard.press('Escape')
    pg.keyboard.press('l')
    pg.wait_for_function('player.currentTime>0', polling=100, timeout=8000)
    pg.keyboard.press('l')
    assert ev('player.paused')
    ev('T.ui.go(9)')
    assert ev('document.querySelector("#playhead").hidden')
    ev('T.draw(performance.now())')
    pg.screenshot(timeout=120000)
    assert not errors, errors
    print('Navigation, geometry, scale, map, guide and voice passed.')
    b.close()
