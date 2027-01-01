"""Pose corrections and consistent in-world character models."""
def patch(src):
    def change(before, after):
        nonlocal src
        assert src.count(before)==1, before
        src=src.replace(before,after)
    def span(left,right,after):
        start=src.index(left)
        end=src.index(right,start)
        change(src[start:end],after)

    # The original portraits had both a spectacle mesh and a pair painted on
    # the face. Leave the procedural eyes and brows exposed between the
    # forehead and cheek samples from Adarsh's face material.
    change('hairStyle: "quiff", glasses: true, weapon: "gada"','hairStyle: "quiff", glasses: false, weapon: "gada"')
    change('curls: true, snugGlasses: true','curls: true, hairStyle: "swept"')
    change('let w = z4(A, t.skin, !t.face);','let w = z4(A, t.skin, true);')
    change('texture2D(faceMap,vFaceUv).rgb,vFaceW);','''texture2D(faceMap,vFaceUv).rgb,vFaceW*
      (1.-smoothstep(.405,.46,vFaceUv.y)+smoothstep(.77,.83,vFaceUv.y)));''')
    span('  function $4(t, A, e, i, n) {','  function Si(t)', '')
    change('t.curls && $4(A, e, t.hair, o.head, s.head)','t.curls && sweptLocks(A, e, t.hair, o.head, s.head)')

    # Keep the feet inside the hip width during a crouch. Stance was
    # multiplying the vertical drop directly into lateral foot placement.
    change('(A.stance || 0) * 0.8','Math.min(.051,(A.stance || 0) * .38)')
    change('Z + B * 0.08), W * 0.5', 'Z + B * 0.08 - (A.squat || 0) * .133), W * 0.5')
    change('      let s = n.phase < 0.5;', '''      const folded=devotionalPose(this,A,e);
      let s = n.phase < 0.5;''')
    change('stance: this.crouch ? 0.34 : this.guard ? 0.07 : this.G.fighting ? 0.035 : 0, windup: 0, gesture: this.gesture',
           '''squat:this.squat,stance:Math.max(this.squat*.34,this.guard?.07:this.G.fighting?.035:0),windup:0,gesture:folded?"pray":this.gesture''')
    change('&& !this.gesture, this.crouch && (n.turn("spine", 0.5, 0, 0), n.turn("chest", 0.3, 0, 0), n.turn("neck", -0.35, 0, 0), n.turn("head", -0.3, 0, 0))',
           '''&& !this.gesture && !folded, this.squat && (n.turn("spine",.38*this.squat,0,0),n.turn("chest",.27*this.squat,0,0),n.turn("neck",-.34*this.squat,0,0),n.turn("head",-.2*this.squat,0,0))''')
    change('      !this.inWater && !this.air && this.speed > 0.6', '''      if(this.kneel)kneelingPose(this,n);
      !this.inWater && !this.air && this.speed > 0.6''')
    change('this.h && (this.h.rig.rotation.set(0, 0, 0)', 'this.salute=this.squat=this.kneel=0, this.h && (this.h.rig.rotation.set(0, 0, 0)')
    change('s.visible = r.visible = false, e.arm("gada"), he.pickup()', 's.visible = r.visible = false, t.meditate=false, e.arm("gada"), he.pickup()')

    # Reuse Hanuman's sculpt, crown, tail, mala and facial geometry. Change
    # the floating mountain pose into a standing stance with a shoulder mace.
    span('    n.hips(KA(0, o, 0), 0.09, -0.12, 0)', 'PR(e), rw(e,', '''    marutiStance(e);
    ''')
    span('    let B = i.palm("L", 0.05), v = $d(i, e.rig, 1.02);', '  function OR(t, A, e)', '''    marutiGada(e,i);
    return { h:e, k:i, height:2.08, halo:KA(0,1.53,-.66), haloR:.91, parts:[], animate(time){
      n.turn("neck",.024+.02*Math.sin(time*.8),.04*Math.sin(time*.41),0);
      n.turn("head",.01,.023*Math.sin(time*.7),0);
    }};
  }
''')
    change('return { id: t, group: s, name: e.name, size: A, get value()', 'return { id: t, body:o, group: s, name: e.name, size: A, get value()')
    span('EA($A(2.4, 0.5, 0.8), e.floor, 0, 0.25, -12.7, i)', 'Pc(A, -1.8, -12, 0, true)', '''EA($A(2.4,.42,1.3), e.floor,0,.21,-12.38,i),
      EA($A(2.55,.1,1.45), e.brass,0,.45,-12.38,i),
      A.solid(0,-12.38,2.55,1.45,0,1.92), ''')
    # Make the same idol visible on approach, inside the ring and in free roam.
    change('  Gm();\n  Jw();','  castMaruti(ft.akhada);\n  Gm();\n  Jw();')
    # Preserve the narrated blessing while keeping the camera at the shrine.
    span('    let s = t.deity("hanuman", { x: 0, y: 28', 'text: ["n", A("पर्वत उचलणारं', '''    await t.cine([
      {d:3,cam:[sA(2.05,1.48,-8.45),sA(1.35,1.42,-9.25)],
       look:[sA(0,1.22,-10.55),sA(0,1.03,-11.82)],on:()=>{yt("light");he.conch()}},
      {d:6,cam:[sA(.5,1.15,-10.62),sA(-.16,1.09,-10.96)],
       look:[sA(0,1,-12.38),sA(0,1.08,-12.38)], ''')
    span('}, { d: 4, cam: [sA(3, 1.8, -5)', 'e.gesture = null;\n  }, async (t) => {\n    let { t: A, hero: e } = t, i = travel.enter("akhada"', '''},
      {d:2.6,cam:[sA(-2,1.36,-10.4),sA(-2.5,1.55,-9.28)],
       look:[sA(0,1.1,-11.1),sA(0,1.28,-10.72)]}
    ]), ''')

    # The last encounter was spawning the same green tree spirit used by
    # forest ambushes. Keep its combat radius and move set, use the prologue rig.
    change('    spawn(A, e, i) {\n      let n = new ow(this.G, A, e, i);','''    spawn(A, e, i, lord=false) {
      let n = new ow(this.G, A, e, i, lord);''')
    change('constructor(A, e, i, n) {\n      this.G = A, this.kind = e, this.moves = QR[e];', '''constructor(A, e, i, n, lord=false) {
      this.G = A, this.kind = e, this.moves = QR[e];''')
    change('Rc(e === "brute" ? "brute" : "shadow");\n      if (e === "brute") {','''Rc(lord?"boss":e === "brute" ? "brute" : "shadow");
      if(lord)o.root.scale.setScalar(1.83);
      else if (e === "brute") {''')
    change('let s = new Ie({ color: e === "brute" ? "#b6ff5a"', 'let s = new Ie({ color: lord?"#ff5018":e === "brute" ? "#b6ff5a"')
    change('const f=yn.spawn(\'brute\',x,z);', 'const f=yn.spawn("brute",x,z,true);')
    change('e.attach("neck", pe(new ae(0.088, 0.017, 8, 30), s)', 'tamasurArmour(e,s); e.attach("neck", pe(new ae(0.088, 0.017, 8, 30), s)')
    return src

def layout(html):
    return (html.replace('<button data-a="light">','<button id="namaste" aria-pressed="false">🙏</button><button data-a="light">')
            .replace('<p data-mr="WASD', '''<p data-mr="U किंवा 🙏 · हात जोडा. चालायला लागल्यावर नमस्कार संपेल." data-hi="U या 🙏 · हाथ जोड़ें। चलते ही हाथ नीचे हो जाएँगे।" data-en="U or 🙏 · Fold your hands. Move to release."></p>
  <p data-mr="WASD''')
            .replace('</style>', '''@media(orientation:landscape){
  body.touch #btns{grid-template-columns:repeat(6,var(--pad))}
  body.touch #namaste{grid-column:1;grid-row:1 / span 2;align-self:end}
}
</style>'''))
