"""Connect menu controls to the existing game loop."""
from pathlib import Path

def patch(src):
    def replace(a,b):
        nonlocal src
        assert src.count(a)==1,a
        src=src.replace(a,b)
    replace('var ze = Oo.get("gr2_prefs") || { lang: "mr", assist: false, quality: pw ? "low" : "high" }',
            '''var ze = { lang:"mr",assist:false,quality:"auto",musicVol:1,voiceVol:1,sens:1,...Oo.get("gr2_prefs") }''')
    # Don't let game hotkeys cancel native navigation or leak held movement into resume.
    replace('    if (["Space", "Tab", "ArrowUp", "ArrowDown"].includes(t.code)',
            '''    if (document.querySelector("dialog[open]") || ["menu","choose","dead"].includes(P.mode)) return;
    if (P.mode==="pause" && !["KeyP","Escape"].includes(t.code)) return;
    if (P.mode==="darshan") { if(t.code==="Escape") Jw(); return; }
    if (["Space", "Tab", "ArrowUp", "ArrowDown"].includes(t.code)''')
    replace('  function Ow() {','''  function Ow() {
    if(document.querySelector("dialog[open]")) return;
    for(const key in Xt) Xt[key]=false;
    ko.guard=false; Nw=Pn=null; Rs.x=Rs.y=0; ym.style.transform="";
    DA("pauseMission").textContent = Po ? va[Po.m].title[ze.lang==="mr"?0:1] : "";
    ''')
    replace('P.mode = bc, bc = null, DA("pause").classList.add("hide");','P.mode = bc, bc = null, DA("pause").classList.add("hide");document.activeElement?.blur();')
    replace('DA("pause").classList.remove("hide"));','DA("pause").classList.remove("hide"),DA("resume").focus());')
    replace('let t = ze.quality;', '''let t = ze.quality==="auto" ? (pw?"low":"high") : ze.quality==="balanced"?"medium":ze.quality;
    gE=dw=fE=0;''')
    replace('fE >= 3 && Cs.quality === "high"', 'fE >= 3 && ze.quality==="auto" && Cs.quality === "high"')
    replace('let e = dw / gE, i = Jn(ME +','let e = dw / gE, i = ze.quality!=="auto"?BE:Jn(ME +')
    replace('return js = !js, Bo && (Bo.gain.value = js ? 0 : 0.55), js;', '''js=!js;ze.muteAll=js;Oo.set("gr2_prefs",ze);if(Bo)Bo.gain.value=js?0:.55;return js;''')
    replace('  function Pw() {','''  function Pw() {
    DA("new").classList.toggle("main",P.save.m==null);
    document.title=St("गोंदेश्वर रक्षक — सिन्नरचा शाप","Gondeshwar Rakshak — The Curse of Sinnar");''')
    return src

def layout(html):
    return html.replace('</style>',Path('menus.css').read_text()+'</style>')
