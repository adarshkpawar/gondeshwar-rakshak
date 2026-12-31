"""Make the Vishnu climb continuous and keep every interaction reachable."""
def patch(src):
    def change(a,b):
        nonlocal src
        assert src.count(a)==1, a
        src=src.replace(a,b)
    def span(left,right,b):
        start=src.index(left)
        end=src.index(right,start)
        change(src[start:end],b)

    # The input guard used to swallow *all* jumps while swinging on the rope.
    change('!this.busy && this.roll <= 0 && (this.buffer = 0.16);','''if (this.task?.type==="swing" || this.task?.type==="hang"){
        this.buffer = .38; return;
      }
      !this.busy && this.roll <= 0 && (this.buffer = 0.16);''')
    change('i.t = Math.min(1, i.t + A / i.dur);','''if(i.handholds){
          if (!pilgrimage.climbing(this,i,e,A))return;
        } else if (i.release) {
          pilgrimage.land(this,i,A);return;
        } else i.t = Math.min(1, i.t + A / i.dur);''')
    change('this.G.say("press", "jump");','this.G.hint(St("झोका पुढे गेल्यावर उडी मारा","Jump when the rope swings over the far bank"), 4);')
    span('this.G.rope(i.a), this.buffer > 0 &&','\n      }\n    }\n    update(A, e)', 'this.G.rope(i.a), pilgrimage.swing(this,i);')
    change('let n = Ca(e.side, -1, 1);','let n = Ca(e.side || e.forward, -1, 1);')
    change('if (o.type === "climb") {','''if(o.release){
          ei(n,{dt:A,t:e,speed:4,air:true,vy:3.8-7.6*o.t});
        } else if (o.handholds && o.t<.6){
          pilgrimage.reach(i,n,o,A,e);
        } else if (o.type === "climb") {''')
    change('er(this.pos, this.vx * A, this.vz * A, 0.36, 0.65, this.crouch ? 1 : 1.7);','''const previousX=this.pos.x;
      er(this.pos, this.vx * A, this.vz * A, 0.36, 0.65, this.crouch ? 1 : 1.7);
      if (P.region===ft.hill)pilgrimage.edge(this,previousX);''')
    span('    let t = $.pos, A = t.x > 68','\n  }\n  P.rope =', '    pilgrimage.rescue($);')
    change('w < 92 ? 7 : 8, iw(i','w < 92 ? summitStep(w,g) : 8, iw(i')
    change('w < 68 ? 7 : w < 80 ? Ke.stones.some(([l, m]) => Math.hypot(w - l, g - m) < 1.05) ? 7 : 5.5', 'w < 68 ? 7 : w < 80 ? streamHeight(w,g)')
    change('for (let [w, g] of Ke.stones) EA','for (let [w, g] of steppingStones()) EA')
    change('The distant hill','Vishnu hill')
    change('await new Promise((o) => e.climbTo(sA(9, 4, Ke.climb.z), 2.1, o))','await pilgrimage.ascend(e)')
    change('await new Promise((n) => e.hang({ x: i.x, from: i.from, to: i.to, top: i.top, done: n }))','await pilgrimage.grip(e,i)')
    change('Shimmy with A / D, then press Space to climb','Hold D or W to the right · Jump at the last mark')
    change('await t.walkTo(39, 0, A("धावत येऊन दरीवरून उडी मारा (Space)", "Run and leap the gap (Space)"), 2.5)','''await t.walkTo(30.5,0,A("लाल खुणेपर्यंत जा","Follow the red pennant to the ravine"),2.1),
      await t.walkTo(39, 0, A("काठावरून धावत उडी मारा (Space)", "Jump at the red pennant while moving forward"), 2.5)''')
    change('await new Promise((n) => e.swingRope({ anchor: i.anchor, land: i.land, done: n }))','''await travel.face(47.46,0,Math.PI/2),
      await new Promise((n) => e.swingRope({ anchor: i.anchor, land: i.land, done: n }))''')
    change('await t.until(() => e.pos.x > 84 && e.pos.z > 4)','await t.walkTo(83.7,7,A("झाडाच्या उजवीकडे वळा","Turn right around the fallen tree"),1.8)')
    change('await t.walkTo(94, 1, A("कमानीखालून वाकून पलीकडे जा", "Crawl through the arch"), 3.2)','''await t.walkTo(89, 7, A("C धरून कमानीतून जा", "Hold crouch through the arch"), 1.35),
      await t.walkTo(94,5,A("मंदिराच्या पायऱ्या चढा","Climb the steps to the shrine"),2.1)''')

    # Give the three trials unambiguous goals. Keep the original localized dialogue.
    span('    let a = 0, c = () => t.goal(A(`तीन परीक्षा','    let I = async () => {','''    let a=0,c=()=>he.bell();
    ''')
    change('for (let u = 0; u < 3; u++) await t.interact(Ke.pilgrim.x','''await t.walkTo(99,-4.9,A("१ / ३  यात्रेकरूला मदत करा","1 / 3   Free the trapped pilgrim"),1.7);
      await travel.face(99,-5.16,Math.PI);
      for (let u = 0; u < 3; u++) t.goal(A(`ओंडका उचला  ${u}/३`,`Lift the log   ${u}/3`)),await t.interact(Ke.pilgrim.x''')
    change('i.log.position.y += 0.38, he.jump(), t.shake(0.08);','await pilgrimage.lift(i.log,u), t.shake(0.08);')
    change('await t.interact(Ke.pond.x, Ke.pond.z - 1.6','''await t.walkTo(101,5.4,A("२ / ३  कुंडातून पाणी भरा","2 / 3   Fill the vessel at the pool"),1.65);
      await t.interact(Ke.pond.x, Ke.pond.z - 1.6''')
    change('let u = pe(new zA(0.17, 14, 10), new NA({ color: "#c28442", roughness: 0.5, metalness: 0.5 }));','let u = pilgrimage.vessel();')
    change('await t.interact(Ke.keeper.x - 0.9','''await t.walkTo(111.1,5.3,A("दीपरक्षकाला पाणी द्या","Bring water to the lamp keeper"),1.7);
        await t.interact(Ke.keeper.x - 0.9''')
    span('      g(), await new Promise((l) => {',' a++, c(), yt("light");','''      g();
      for (let m=0; m<3; ++m) {
        const [x,z]=Ke.mirrors[m];
        await t.walkTo(x,z,A(`३ / ३   किरण वळवा · आरसा ${m+1}/३`,`3 / 3   Redirect the beam · Mirror ${m+1}/3`),1.25);
        while(f[m]%4){
          await t.interact(x,z,A("आरसा फिरवा","Turn mirror"),1.5,"mirror");
          e.face=Math.atan2(x-e.pos.x,z-e.pos.z);await pilgrimage.rotate(i.mirrors[m]);f[m]++;g();
        }
        he.bell();t.impact(w[m+1],"#ffe188",10,0);
      }
      ''')
    change('await Promise.all([I(), h(), E()]);','await I();await h();await E();')
    change('t.goal(A("मंदिरासमोर शांत बसा", "Sit quietly before the shrine"))','await t.walkTo(115.4,0,A("मंदिरासमोर शांत बसा", "Sit quietly before the shrine"),1.9)')
    # A finishing blow lands midway through its camera shot. Let the camera
    # return to play before the next dialogue, cut or area takes ownership.
    change('await P.until(() => A.every((e) => e.state === "dead"))','await P.until(() => P.mode!=="finisher" && A.every((e) => e.state === "dead"))')
    change('await t.until(() => o.state === "dead"), await t.wait(2.4)', 'await t.until(() => t.mode!=="finisher" && o.state==="dead"),await t.wait(1.2)')
    change('o = t.combat.spawn("brute", 92, 0), he.thunder()', 'o = t.combat.spawn("brute", 92, 0), o.rescuePending=true, t.fighting=true, he.thunder()')
    change('this.hp = Math.max(this.spar ? 1 : 0, this.hp - A', 'this.hp = Math.max(this.spar || this.rescuePending ? 1 : 0, this.hp - A')
    change('t.open && !t.spar && Math.hypot', 't.open && !t.spar && !t.rescuePending && Math.hypot')
    change('o.stun(1e9);','o.rescuePending=false;o.stun(1e9);')
    change('Red ring cannot be blocked — evade. Press E when it staggers','Evade the red ring · Strike after the slam')
    change('लाल वर्तुळ रोखता येत नाही — चुकवा. तोल गेल्यावर E', 'लाल वर्तुळ चुकवा, त्याचा वार संपल्यावर हल्ला करा')
    # Clean up props on a manual restart.
    change('      let u = pilgrimage.vessel();','      let u = pilgrimage.vessel();t.temps.push(u);')
    change('    e.arm("none"), await t.talk([["u", A("पहिलं: पायाची बैठक.', '''    pilgrimage.restoreTraining(i);
    e.arm("none"), await t.talk([["u", A("पहिलं: पायाची बैठक.''')
    change('function hr() {','function hr() { if(vs)pilgrimage.restoreTraining(ft.akhada);')
    return src
