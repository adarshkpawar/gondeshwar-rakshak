"""Turn legacy cutscene and inspection text into stable recording IDs."""
import json,re
from pathlib import Path

def patch(src):
    def edit(a,b):
        nonlocal src
        assert src.count(a)==1,a
        src=src.replace(a,b)
    lines=json.loads(Path('lines.json').read_text())
    hi=json.loads(Path('hi.json').read_text())
    assert lines.keys()==hi.keys()
    # Validate against English source as well as the speaker to catch script drift.
    for key,(who,mr,en) in lines.items():
        if key.startswith('aside'):
            old=f'["{who}", A("{mr}", "{en}")]'
            edit(old,json.dumps(key))
    for start in [0,3]:
        src=src.replace('await t.talk([["a", E]])',
            f'await t.talk(["inspect"+({start}+index)])',1)
    assert src.count('map(async ([c, I, h, E]) =>')==2
    src=src.replace('map(async ([c, I, h, E]) =>','map(async ([c, I, h, E],index) =>')
    edit('line: cm[Q % cm.length]', 'line:"villager"+(Q%cm.length)')
    edit('t.talk([["v", t.t(...C.line)]]','t.talk([C.line]')
    words=json.loads(Path('menu-hi.json').read_text())
    words.update(json.loads(Path('terrain-hi.json').read_text()))
    edit('St = (t, A) => ze.lang === "mr" ? t : A,',
         'hindiUI='+json.dumps(words,ensure_ascii=False)+', St=(mr,en,hi)=>ze.lang==="hi"?(hi??hindiUI[en]??en):ze.lang==="mr"?mr:en,')
    edit('hx = (t) => nm[t][ze.lang === "mr" ? 0 : 1]', 'hx = (t) => St(...nm[t])')
    edit('[Iw[t][0], Iw[t][ze.lang === "mr" ? 1 : 2]]','[Iw[t][0], St(...Iw[t].slice(1)),t]')
    edit('ze.lang === "mr" ? A.dataset.mr : A.dataset.en','St(A.dataset.mr,A.dataset.en,A.dataset.hi)')
    edit('ze.lang === "mr" ? "en" : "mr"','({mr:"hi",hi:"en",en:"mr"})[ze.lang]||"mr"')
    edit('ze.lang === "mr" ? "English" : "मराठी"', '({mr:"हिन्दी",hi:"English",en:"मराठी"})[ze.lang]')
    for name in ['n.title','A.title','va[Po.m].title','aw[t].name','Fm[t.mode]']:
        src=re.sub(re.escape(name)+r'\[ze.lang\s*===\s*"mr"\s*\?\s*0\s*:\s*1\]',f'St(...{name})',src)
    return src
