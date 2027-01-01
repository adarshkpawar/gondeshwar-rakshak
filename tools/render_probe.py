"""Measure the same camera routes with instrumented baseline and candidate builds."""
import sys,shutil,json
from pathlib import Path
from playwright.sync_api import sync_playwright
build=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 pg=b.new_page(viewport={'width':640,'height':360})
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)[:360]))
 pg.on('console',lambda m:errors.append(m.text[:380]) if m.type=='error' else None)
 pg.route('**/*',lambda r:r.fulfill(path=build,content_type='text/html') if r.request.resource_type=='document' else r.fulfill(status=204))
 pg.add_init_script("""let seed=423; Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);window.requestAnimationFrame=f=>window.frame=f;localStorage.setItem("gr2_prefs",JSON.stringify({quality:"low",lang:"en"}));""")
 pg.goto('http://localhost/index.html',timeout=200000)
 pg.wait_for_function('window.engine && document.getElementById("loading").classList.contains("hide")',polling=100,timeout=220000)
 ev=pg.evaluate
 ev("""async()=>{
 const x=engine,r=x.cn,original=r.renderBufferDirect;
 window.x=x;window.step=async(n=1)=>{for(let i=0;i<n;i++){x.vx(.033);await Promise.resolve()}};
 x.P.save={};document.getElementById("roam").click();await step(25);
 window.measure=async(px,pz,yaw)=>{
   x.hero.place(px,pz,0);x.P.view(yaw);await step(22);
   const times=[];
   for(let i=0;i<60;i++){const a=performance.now();await step();times.push(performance.now()-a)}
   times.sort((a,b)=>a-b);
   const rows=[],stats={main:[0,0],shadow:[0,0]};let seen=0,lights=0;
   r.shadowMap.autoUpdate=true;
   r.renderBufferDirect=function(camera,scene,geo,mat,obj,group){
     const n=Math.min(geo.drawRange.count,group?.count??Infinity,geo.index?.count||geo.attributes.position.count);
     const t=Math.round(n*(obj.count??geo.instanceCount??1)/3);
     const pass=camera===x.Qe?'main':'shadow';
     stats[pass][0]++;stats[pass][1]+=t;
     let path=[];for(let p=obj;p;p=p.parent)path.push(p.name||p.id);
     const center=geo.boundingSphere?.center.clone().applyMatrix4(obj.matrixWorld);
     rows.push([pass,t,obj.count||geo.instanceCount||1,path.reverse().join('/'),geo.type,mat.type,mat.name,geo.boundingSphere?.radius.toFixed(1),center?.toArray().map(Math.round),obj.castShadow]);
   };
   x.Cx();r.renderBufferDirect=original;
   x.at.traverseVisible(o=>{seen++;if(o.isPointLight&&x.Qe.layers.test(o.layers))lights++});
   return {pos:[px,pz],mode:x.P.mode,updates:[times[30],times[56]],visible:seen,lights,stats,rows:rows.sort((a,b)=>b[1]-a[1])}
 };
}""")
 if '--gpu' in sys.argv:
  for coords in ['29,2,1.57','-12,35,3.14','3,0,1.57']:
   result=ev("""async()=>{
      const [px,pz,yaw]=[COORDS];
      x.hero.place(px,pz,0);x.P.view(yaw);await step(32);
      const gl=x.cn.getContext(),pixel=new Uint8Array(4),times=[];
      x.cn.shadowMap.autoUpdate=true;
      for(let j=0;j<2;j++){
        const t=performance.now();x.Cx();
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        times.push(Math.round(performance.now()-t));
      }
      return [x.cn.info.programs.length,times,x.cn.info.render.triangles,gl.getError()];
    }""".replace('COORDS',coords))
   print(coords, 'programs, cold/warm ms including readback, triangles, GL error',result,flush=True)
   assert result[-1]==0 and not errors,errors
  b.close()
  sys.exit(0)
 reports=[]
 for px,pz,yaw in [(29,2,1.57),(-12,35,3.14),(-40,21,1.57),(5,96,0),(-9,0,-1.57),(3,0,1.57),(-113,92,-1.57)]:
  row=ev(f'measure({px},{pz},{yaw})')
  assert row["mode"]=="play",row["mode"]
  reports.append(row)
  print({k:v for k,v in row.items() if k!='rows'},flush=True)
 assert not errors,errors
 Path(sys.argv[2]).write_text(json.dumps(reports))
 b.close()
