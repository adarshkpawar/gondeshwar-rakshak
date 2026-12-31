"""Reduce work on low-power displays without lowering the selected high preset."""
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
    change('if (Cm = t, vx(A), Cx(),','''if (Cm = t, vx(A), drawGame(t),''')
    change('var Cm = performance.now();','''let lastDraw=-Infinity,lastShadow=-Infinity,lastRegion;
  function drawGame(now){
    // Menus overlay the last rendered frame. Still redraw after a resize.
    const still=["pause","journal","choose","map"].includes(P.mode);
    if(still && now-lastDraw<200)return;
    lastDraw=now;
    const low=Cs.quality==="low";
    cn.shadowMap.autoUpdate=!low;
    if(low && (P.region!==lastRegion||now-lastShadow>=66)){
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
    return src
