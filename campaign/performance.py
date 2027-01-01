"""Reduce work on low-power displays without lowering the selected high preset."""
import subprocess

def patch(src):
    def change(a,b):
        nonlocal src
        assert src.count(a)==1,a
        src=src.replace(a,b)
    # Explicit high remains available. Start automatic at balanced on desktop.
    change('ze.quality==="auto" ? (pw?"low":"high")','ze.quality==="auto" ? (pw?"low":"medium")')
    change('Math.min(0.8, BE), BE','Math.min(pw?.55:.68, BE), BE')
    change('fE >= 3 && ze.quality==="auto" && Cs.quality === "high" && (Cs.setQuality("medium"), Cw.build("medium"), fE = 0)',
           '''fE >= 3 && ze.quality==="auto" && Cs.quality === "medium" && ME<=.7 &&
              (Cs.setQuality("low"), Cw.build("low"), fE=0)''')
    # Only sample the HUD map ten times per second, independent of simulation Hz.
    change('function px(t) {','let radarBudget=0; function px(t) {')
    change('FE.draw(xw());','((radarBudget-=t)<=0 && (FE.draw(xw()),radarBudget=.1));')
    change('DA("prompt").textContent = A,','DA("prompt").textContent!==A && (DA("prompt").textContent=A),')
    change('DA("dist").textContent = i ?', 'const distanceText = i ?')
    change('${St("मी", "m")}` : "";','${St("मी", "m")}` : "";if(DA("dist").textContent!==distanceText)DA("dist").textContent=distanceText;')
    change('M.h.root.visible = p < 85', 'M.h.root.visible = p < (Cs.quality==="low"?42:85)')
    change('if (Cm = t, vx(A), Cx(),','''if (Cm = t, frameMeter(t), vx(A), drawGame(t),''')
    change('var Cm = performance.now();','''let lastDraw=-Infinity,lastShadow=-Infinity,lastRegion;
  function drawGame(now){
    // Menus overlay the last rendered frame. Still redraw after a resize.
    const still=["pause","journal","choose","map"].includes(P.mode);
    if(still && now-lastDraw<200)return;
    lastDraw=now;
    const low=Cs.quality==="low";
    cn.shadowMap.autoUpdate=Cs.quality==="high";
    if(!cn.shadowMap.autoUpdate && (P.region!==lastRegion||now-lastShadow>=(low?66:32))){
      cn.shadowMap.needsUpdate=true;
      lastShadow=now;lastRegion=P.region
    }
    Cx()
  }
  var Cm = performance.now();''')
    # Release old render targets immediately when switching to the direct renderer.
    change('n = D, o?.dispose(), o = null;', '''if(D===n)return;
      n=D;for(const buffer of [o,s,r,c,...a])buffer?.dispose();
      o=s=r=c=null;a=[];''')
    indices=subprocess.check_output(['node','carvings.mjs'],text=True)
    change('async function aR(t, A) {','const columnIndices='+indices+'; async function aR(t, A) { const parts=[];')
    change('r.setAttribute("uv", new ne(c, 2)), i[s.name] = r;', 'r.setAttribute("uv",new ne(c,2));r.name=s.name;i[s.name]=r;')
    change('I.position.set(r, ot, a), I.castShadow = I.receiveShadow = true, t.add(I);',
           'I.position.set(r, ot, a); I.castShadow=s.name==="Shaft";parts.push(I);')
    change('    }\n  }\n  function tw(t, A, e, i, n, o, s) {',
           '    }\n    columnVariants(t,A,parts);\n  }\n  function tw(t, A, e, i, n, o, s) {')
    change('M.scale.setScalar(g), cs.add(M), M;', 'M.scale.setScalar(g), M.userData.sacredDetail=true, cs.add(M), M;')
    change('bh = 64, wd = [];','bh = 64, wd = [], undergrowth=[];')
    change('I.castShadow = A !== "fern", I.computeBoundingSphere(), t.add(I);',
           'I.castShadow = A !== "fern", I.computeBoundingSphere(), undergrowth.push(I), t.add(I);')
    change('Cx = () => Cs.render(at, Qe, Ka.uniforms.sunDir.value, Ym, Kt);',
           'Cx = () => {renderBudget(); Cs.render(at,Qe,Ka.uniforms.sunDir.value,Ym,Kt)};')
    # Drawing fewer blades per clump keeps planted locations and wind intact.
    change('Q.setIndex(E), Q.setAttribute("position", new SA(h, 3))',
           'Q.setIndex(E.slice(0,l==="low"?27:l==="medium"?45:63)), Q.setAttribute("position", new SA(h, 3))')
    # Stop re-allocating the bloom chain on small refresh-rate fluctuations.
    # Track real display intervals independently of the simulation's 50ms cap.
    change('let A = Math.min(0.05, (t - Cm) / 1e3);',
           'const interval=(t-Cm)/1000;let A=Math.min(.05,Math.max(0,interval));')
    change('A > 0 && (gE += A, dw++, gE > 2)', 'interval>0 && interval<.5 && (gE+=interval,dw++,gE>2)')
    change('e < 26 ? -0.1 : e > 52 ? 0.05 : 0',
           'e<23?-.20:e<30?-.10:e>55&&++fastWindows>=3?.10:0')
    change('var Cm = performance.now();','let fastWindows=0; var Cm = performance.now();')
    change('Math.abs(i - ME) > 0.01 && cn.setPixelRatio(ME = i)',
           'if(e<=55||fastWindows>=3)fastWindows=0; Math.abs(i-ME)>.01 && cn.setPixelRatio(ME=i)')
    change('BE = Math.min(devicePixelRatio, t === "high" ? 1.6 : t === "low" ? 0.8 : 1.1)',
           'BE=Math.min(devicePixelRatio,t==="high"?1.6:t==="low"?.8:1.1,ze.quality==="auto"?Math.sqrt((pw?950000:2304000)/Math.max(1,innerWidth*innerHeight)):Infinity)')
    change('a = [4, 8, 16, 32].map','a = (n==="high"?[4,8,16,32]:[4,8,16]).map')
    return src
