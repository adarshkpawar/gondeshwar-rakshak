"""Link the original prototype engine to the continuing campaign."""
import re,json,os,base64,subprocess
from pathlib import Path

def patch(src):
    def sub(a,b):
        nonlocal src
        assert a in src,a
        src=src.replace(a,b,1)
    sub('await t.until(() => e.pos.x < -43.6 && Math.abs(e.pos.z - 24) < 8)', '''await t.walkTo(-45,24,A("वेशीतून बाहेर पडा","Walk back out through the gate"),1.32)''')
    sub('    gs(A, w);','''    g(40,12.52,6.25,"broad");gs(A,w);''')
    # Legacy music and its decoder are replaced by the supplied soundtrack.
    src=re.sub('var hM = be\\("[^"]+"\\);','var hM = null;',src)
    sub('setInterval(s4, 250);','setInterval(s4, 250); journeyAudio.start();')
    sub('function mE(t) {','function mE(t) { journeyAudio.say(t && vw(t));')
    sub('vw(e)[1].length * 0.055 + 1.2','vw(e)[1].length * 0.055 + 1.2, journeyAudio.duration()')
    sub('s >= 1;\n      });\n    }\n    mE(null)', 's >= 1 && (lE || yo || !journeyAudio.speaking());\n      });\n    }\n    mE(null)')
    sub('vw(i)[1].length * 0.09 + 4','journeyAudio.duration() || Math.min(10,vw(i)[1].length * .062 + 1.6)')
    sub('(n += s) > o || yo','(n += s) > o && !journeyAudio.speaking() || yo')
    sub('function hr() {','function hr() { journeyAudio.say(null); campaign.cleanup();')
    sub('function vx(t) {','function vx(t) { journeyAudio.tick(t);campaign.hud(t);')
    sub('    cx(A), ax(t);','    campaign.tick(t); cx(A), ax(t);')
    sub('for (let a in Pa) Pa[a].update(A, Qe);','for (let a in Pa) Pa[a].update(A, Qe); campaign.direct(A);')
    sub('P.stormNow, Tc.z.wada * 0.9','P.stormNow, P.save.liberated ? 0 : Tc.z.wada * 0.9, Po && Po.m>=1 && !P.save.victory && !P.under ? .81 : 0')
    sub('M.h.root.visible = p < 85','M.h.root.visible = p < 85 && !t.fighting && (!Po || Po.m===0 || P.save.liberated || (P.save.crowns||[]).length>I.indexOf(M)%4)')
    sub('p.userData.keep = true, p.castShadow = false, t.updates.push((d) => p.material.opacity','F.barrier=p, p.userData.keep = true, p.castShadow = false, t.updates.push((d) => p.material.opacity')
    sub('C && s.gate !== C.id && t.toast(t.t(', 'C && s.gate !== C.id && t.toast(campaign.gate(C) || t.t(')
    sub('if (!s.active) return;\n      w(), c(Q);','if (!s.active) return;\n      if(!Po)w(); c(Q);')
    sub('F.x > 58 && Nt(F.x, F.z) > 0.9','false')
    sub('this.G.calm && (o = Math.min(o, 3.2));','this.G.calm && (o = Math.min(o, 3.2)); if(this.swimming)o=3.3;')
    sub('!this.air && this.speed > 0.6 && s !== n.phase','!this.inWater && !this.air && this.speed > 0.6 && s !== n.phase')
    sub('this.weapon = A, this.armed', 'this.h.equip(["sword","spear"].includes(A)?A:"gada"); this.weapon = A, this.armed')
    sub('if (!this.armed || this.busy', 'if (this.swimming || this.G.calm || !this.armed || this.busy')
    sub('if (this.inv > 0 || this.mode === "down"', 'if (this.ward>0 || this.inv > 0 || this.mode === "down"')
    sub('h < 2.15 + a.r', 'h < (A.weapon==="spear"?3.15:A.weapon==="sword"?1.94:2.15) + a.r')
    sub('if (!u && !f) continue;', 'if ((!u && !f) || !campaign.clear(A.pos,a.pos)) continue;')
    sub('!this.landed && this.t < m.act * 0.6','!this.landed && this.t < m.act * 0.6 && campaign.clear(this.pos,i.pos)')
    sub('this.attack -= A / E.dur','this.attack -= A / E.dur * (this.weapon==="sword"?1.38:this.weapon==="spear"?1.1:1)')
    sub('A.weapon === "wood" ? 0.8 : 1','A.weapon==="wood"?.8:A.weapon==="sword"?.83:A.weapon==="spear"?.92:P.save.awake?1.65:1')
    sub('t.open && !t.spar','t.open && !t.spar && !t.lord')
    sub('this.kind === "brute" ? Math.random() < 0.42 ? 1 : 0','this.lord ? this.turn++ % 3 : this.kind === "brute" ? Math.random() < 0.42 ? 1 : 0')
    start=src.index('    await P.title(St("पहिला भाग')
    end=src.index('\n  }',start)
    src=src[:start]+'    if(i===P.gen)campaign.epilogue();'+src[end:]
    sub('DA("continue").onclick = () => yw(', 'DA("continue").onclick = () => P.save.done ? Rw() : yw(')
    sub('Po = null, Jm(t, A);','Po = null, campaign.prepare(t,A), Jm(t, A);')
    sub('Po = null, $.hp = $.maxHp, Jm(t.m, t.s);','Po = null, $.hp = $.maxHp, campaign.prepare(t.m,t.s), Jm(t.m, t.s);')
    sub('Uw(), await n.stages[A](P)','t<5 && Uw(), await n.stages[A](P)') if 'Uw(), await n.stages[A](P)' in src else None
    sub('      F.fillStyle = E.id === "home" ? "#e8dcc0" : "#221a12";', '''      if(E.id==='vault'||E.id==='stairs'){
        F.fillStyle='#5f4933';
        if(E.id==='stairs')F.fillRect(37,-300,6,92);
        else{
          F.fillRect(-27,-2,15,4); F.fillRect(-27,-33,4,33);
          for(const [x,z,w,d] of E.rooms)F.fillRect(x-w/2,z-d/2,w,d)
        }
      }
      F.fillStyle = E.id === "home" ? "#e8dcc0" : "#221a12";''')
    # Reuse the original rig-based swimming and splash animation.
    swim=Path('../src/swim.js').read_text().split('const V =')[1]
    swim=('const V ='+swim).replace('export function','function').replace('new T.Quaternion()','h.root.quaternion.clone()').replace('T.Vector3','J').replace('T.MathUtils','ZA')
    lake=Path('../src/lake.js').read_text().split('export function splashAt')[1].split('export function buildLake')[0]
    swim=swim.replace('const depth=waterDepth(p.pos);','const depth=p.inWater||0;')
    swim=swim.replace('splashAt(p.pos.x','if(!P.under)splashAt(p.pos.x')
    swim='const campaignSwim=(()=>{const WATER_Y=-.3,waves=OC,drops=GC,dummy=Sx;let waveIndex=0,dropIndex=0,active=0;function splashAt'+lake.replace('export function','function').replace('spray','dc')+swim+';return animateSwim})();'
    lines=json.load(open('lines.json'))
    hi=json.load(open('hi.json'))
    for k,v in lines.items():v.append(hi[k])
    files=[p for p in Path('voice').glob('*.mp3') if p.stat().st_size]+list(Path('score').glob('*.mp3'))
    pack={}
    if os.getenv('PC'):
        # A separate script works even when a browser blocks audio fetches from file URLs.
        media=Path(os.environ['PC_DIR'])/'game'
        media.mkdir(exist_ok=True)
        with (media/'audio.js').open('w') as dest:
            dest.write('window.gondeshwarAudio={')
            for p in sorted(files):
                dest.write(json.dumps(str(p))+':"data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode()+'",')
            dest.write('};')
    elif os.getenv('OFFLINE'):
        pack={str(p):'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in files}
    durations={p.stem:round(p.stat().st_size/7000+.23,2) for p in files if p.parent.name=='voice'}
    durations.update(json.load(open('sarvam-durations.json')))
    data='const campaignLines='+json.dumps(lines,ensure_ascii=False)+', mediaClips='+json.dumps(pack)+', clipLengths='+json.dumps(durations)+';'
    code='\n'.join(Path(f+'.js').read_text() for f in ['sound','vault','combat','optional','quests'] if Path(f+'.js').exists())
    src=src.replace('gr2_save','gr3_save').replace('t>=5 && t<5 && Uw(), ','')
    return src.replace('\n  Gm();\n','\n'+data+swim+'\n'+code+'\n  Gm();\n')

def layout(html):
    return html.replace('</style>',Path('design.css').read_text()+'</style>')+Path('controls.html').read_text()
