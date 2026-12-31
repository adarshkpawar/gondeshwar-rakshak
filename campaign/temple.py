"""Reconcile the prototype's surveyed shell with the enlarged playable interior.

The passage and the room proportions are a fictional interpretation for play.
Keep the educational tour's geometry unchanged.
"""
def patch(src):
    def change(old,new):
        nonlocal src
        if src.count(old)!=1:
            raise ValueError('Temple source anchor changed: '+old[:90])
        src=src.replace(old,new)

    # The uploaded prototype forced a 3.08 x 2.96 m room, disabled its reliefs
    # and lamps, and provided a raised floor only in a 2.5 m central strip.
    change('Object.assign(Oi, { x1: -10.53, x2: -7.45, z: 1.48 }), Gi.x = -9.1, Jf.length = 0',
           'Object.assign(Oi, { x1: -11.72, x2: -6.42, z: 2.5 }), Gi.x = -9.1, Jf.splice(0,Jf.length,[-11,1.84],[-11,-1.84],[-7,1.88],[-7,-1.88])')
    change('WA + _e.h + 0.1);\n    for (let e of Qh)', '''WA + _e.h + 0.1);
    pf(-13.09,Oi.x1+.01,-.86,.86,WA,WA+2.66);
    for (let e of Qh)''')
    change('i(-13.3, Oi.x1, -4.3, 4.3);','templeEntrance(t,i);')
    change('t.box("stone", 0.12, n, i * 2 + 0.24, A - 0.06, WA, 0);','templeWestWall(t,"stone",.12,n,A-.06,WA,i+.12);')
    change('WA + _e.h, 0), !ph) {','WA + _e.h, 0), true) {')
    change('t.box(E, h, I, i * 2, A + h / 2, WA + c, 0);','templeWestWall(t,E,h,I,A+h/2,WA+c,i);')
    change('a(A + 0.05, 0, true), a(s, -i + 0.05, false)', 'a(s, -i + 0.05, false)')
    change('Gi.x + 0.5, WA + n - 0.02', 'Gi.x, WA + n - 0.02')
    change('Gi.x + 0.5, WA + n, 0, 16', 'Gi.x, WA + n, 0, 32')
    change('[-10.4, WA + 2.1, 1.1, 12, 5.5], [-8.1, WA + 2.45, -0.8, 11, 5.8]',
           '[-10.53, WA + 1.92, 1.31, 9, 5.5], [-7.7, WA + 2.08, -0.74, 10, 5.8]')
    change('ph ? "#ffe5c4" : "#ff9840"', 'c < -9 ? "#ffb56c" : "#ffdaae"')
    change('Nf && r(s.nandi, 0.95, ...Nf, -a, 1.16, true);',
           'Nf && dressNandi(r(s.nandi, 0.95, ...Nf, -a, 1.16, true,.085));')
    change('E4 = t, vf -= A,', 'templeSlide(A); E4 = t, vf -= A,')
    # Loading the pillar mesh is async. Previously the room already copied
    # the collider list before the pillars loaded, allowing walk-through.
    change('qn(a, c, 0.68, 0.68, ot, ot + 2.9);','')
    change('function IR(t) {','''function IR(t) {
    for(const sx of [-1,1]) for(const sz of [-1,1])
      qn(ci+sx*1.44,sz*1.39,.68,.68,ot,ot+2.9);''')
    change('function Dm(t) {','''function Dm(t) {
    if(templeCamera(t))return;''')
    # Discard decorative modern park benches, shoes and the metal flagpole.
    change('l(31, 6.6, Math.PI), l(36.5, -6.6, 0), l(47, 6.6, Math.PI), l(8.4, 24, -Math.PI / 2), l(53, -8.5, Math.PI / 2), n','n')
    change('[[25.6, 4.1, 9], [25.2, -4.2, 6], [-2.3, 19.4, 8], [5.4, 19.5, 5]]','o ? [] : [[25.6, 4.1, 9], [25.2, -4.2, 6], [-2.3, 19.4, 8], [5.4, 19.5, 5]]')
    change('let C = [], F = new UA(new jA(0.045, 0.08, 9, 7)', 'if(o)return {update(){}};\n    let C = [], F = new UA(new jA(0.045, 0.08, 9, 7)')
    change('qn(14.72, 0, 3.1, 1.9, A, A + 3.02);', 'qn(14.72,0,2.55,1.02,A,A+1.84);')
    return src
