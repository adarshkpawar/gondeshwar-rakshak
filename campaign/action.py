"""Wire contextual traversal and trained attack chains into the original rig."""

def patch(src):
    def replace(old,new):
        nonlocal src
        assert src.count(old)==1,old
        src=src.replace(old,new)

    # Training and story code owns weapon changes in the shrine and the ring.
    start=src.index("    const bar=DA('kit');")
    end=src.index("\n  }",start)
    replace(src[start:end], "    arsenal.hud();")
    replace('this.attack = 1, this.hitSet.clear()', 'techniques.start(this,A); this.attack = 1, this.hitSet.clear()')
    replace('if (this.swimming || this.G.calm || !this.armed || this.busy',
            'if (arsenal.charging || this.swimming || this.G.calm || !this.armed || this.busy')
    replace('let w = n === eE.heavy || n.combo === 2;', 'let w = n === eE.heavy || n.combo === 2 || n.sweep;')
    replace('this.G.stat(n === eE.heavy ? "heavy"', 'this.G.stat(n === eE.heavy || n.sweep ? "heavy"')
    replace('!this.busy && this.roll <= 0 && (this.buffer = 0.16);',
            'if(!techniques.mantle(this) && !this.busy && this.roll<=0)this.buffer=.16;')
    replace('t.journal(A("कामोदांश गदा",','techniques.teach(1), t.journal(A("कामोदांश गदा",')
    replace('t.journal(A("आजोबांचा नकाशा",','techniques.teach(2), t.journal(A("आजोबांचा नकाशा",')
    return src

def layout(html):
    html=html.replace('</style>',"""
#bowAim{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:17px;height:17px;border:1px solid #ffe6b0;border-radius:100%;box-shadow:0 0 3px #000a;pointer-events:none;z-index:4}
#bowAim::after{content:"";display:block;width:3px;height:3px;margin:6px;border-radius:50%;background:#fff8ce;box-shadow:0 0 3px black}
</style>""")+'<div hidden id="bowAim" aria-hidden="true"></div>'
    return html.replace('<p data-mr="WASD', '''<p data-mr="कड्याकडे तोंड करून उडी दाबा. गावात Z ने सरावाची गदा किंवा तलवार घ्या. विष्णू डोंगरानंतर हलक्या वारामागे जड वार करा. आखाड्यानंतर चकवा देताच हलका वार करा." data-hi="किनारे की ओर देखकर कूदें। गाँव में Z से अभ्यास की गदा या तलवार चुनें। विष्णु पहाड़ी के बाद हल्के वार के तुरंत बाद भारी वार करें। अखाड़े के बाद चकमा देते ही हल्का वार करें।" data-en="Face a low ledge and press Jump to climb. Z switches between the practice mace and blade in the village. After Vishnu Hill, chain Strike into Heavy for a sweep. After the akhada, Strike just after a Dodge for a lunging counter."></p>
  <p data-mr="WASD''')
