"""Connect the uploaded slice's local maps at their actual entrances."""
def patch(src):
    idx=src.index("  function Hd(")
    prefix,src=src[:idx],src[idx:]
    def edit(before, after):
        nonlocal src
        assert src.count(before)==1, before
        src=src.replace(before,after)
    def span(left,right,new):
        a=src.index(left)
        b=src.index(right,a)
        edit(src[a:b],new)

    # Suppress the facade and empty second arena, leaving the furnished levels
    # in their place. Keep the road and map tied to the same route points.
    span('    r.position.set(-12.5, 0, 38.5)', '    let a = new vA();', '')
    edit('B(1.5 + L * 10.9, _, -L * Wt / 2, QA, 6.3, iA);',
         'if (L > 0 || _ !== 44) B(1.5 + L * 10.9, _, -L * Wt / 2, QA, 6.3, iA);')
    span('      let F = n(-112, 92);','      let F = n(-96, -86);','')
    span('      let F = Ii(-300, -90), D = n(-300, -90);','      let F = Ii(40, -300);','')
    edit('x: -300, z: -90, r: 105, top: 17, h: 30','x: -300, z: -90, r: 40, top: 17, h: 7.6')
    edit('[[[-42, 24], [-60, 40]', '''[
      [[-42,24],[-52,26],[-71,10],[-86,-34],[-114,-57],[-115,-90],[-173,-90]],
      [[-291,-51],[-289,8],[-280,62],[-309,151],[-311,187],[-303,195],[-285,195]],
      [[-169,195],[-151,195],[-148,152],[-112,109],[-100,103],[-87,80],[-66,66]],
      [[-42, 24], [-60, 40]''')
    edit('Ew = (t, A) => Math.hypot(t, A) > 118', 'Ew = (t, A) => !travelReserve(t,A) && Math.hypot(t, A) > 118')
    edit('m = (F, D) => !IE(F, D, 4.6)', 'm = (F, D) => !travelReserve(F,D) && !IE(F, D, 4.6)')
    edit('let l = w > 100 ? fe(9, 13)', 'if (g<0 && w>=94 && w<=121) continue; let l = w > 100 ? fe(9, 13)')
    edit('A.height = (a, c) => {\n      let I = Math.sin(a * 0.31)', 'A.height = (a, c) => {\n      if(a < -10 || a > 106) return travelForestSlope(a);\n      let I = Math.sin(a * 0.31)')
    edit('let n = EA($A(46, 0.03, 2.6), e.dirt, 10, 0.09, 0, i);',
         'let n = EA($A(42, 0.03, 2.6), e.dirt, 12, 0.09, 0, i);')
    edit('let n = EA($A(70, 0.2, 70), e.dirt, 0, -0.11, 0, i);',
         'let n = EA($A(29, 0.2, 28), e.dirt, 0, -0.11, 0, i);')

    # Replays and death use the saved spawn. Live stages inherit actual position.
    edit('async function Jm(t, A = 0) {','async function Jm(t, A = 0) {\n    travel.restart();')
    edit('P.mode = "play", Uw(), await n.stages[A](P)', 'P.mode = "play", t>=5 && Uw(), await n.stages[A](P)')
    start=src.index('}], bR = [async (t)')
    end=src.index('}], va = [{ id: "P00"',start)
    block=src[start:end]
    edit(block,block.replace('t.go("','travel.enter("'))
    edit('x: -58, z: 32, face: 2.06', 'x: -62, z: 34, face: 2.06')
    edit('e.place(-44.6, 27, 2.06)', 'await travel.stepOff(-44.6,27)')
    edit('e.place(-36, 20.6, 2.06)', 'await travel.recoil()')
    edit('await t.walkTo(-12.5, 37.2, A("आजीच्या घरी जा", "Go to Aaji\'s house"), 1.4);',
         'await travel.homeDoor();')
    edit('"(The low seat is still here... the bolster still holds his shape. I came too late.)")] }]);',
         '"(The low seat is still here... the bolster still holds his shape. I came too late.)")] }]); await travel.leaveHome();')
    edit('A("घोड्यावर बसा", "Mount the horse"), 2.2);','A("घोड्यावर बसा", "Mount the horse"), 2.2); await travel.approach(r);')
    edit('e.place(-6, 0, Math.PI / 2), await t.talk', 'await travel.stepOff(-6,0), await t.talk')
    edit('e.place(115.4, 0, Math.PI / 2)', 'await travel.face(115.4,0,Math.PI / 2)')
    edit('"LMB / J light   •   RMB / K heavy   •   Q guard"));',
         '"LMB / J light   •   RMB / K heavy   •   Q guard")); await travel.descend();')
    edit('}), e.place(-6, 0, Math.PI / 2);','}), await t.walkTo(-6,0,A("जंगलात शिरा","Enter the forest"),1.2);')
    edit('t.view(-Math.PI / 2), n.limb.visible = false;', 't.view(-Math.PI / 2), n.limb.visible = false; await t.walkTo(79,0,A("पुढच्या मोकळ्या जागेत जा","Reach the next clearing"),2.4);')
    edit('e.place(s - 3.4, r, Math.PI / 2), e.script', 'await travel.face(s - 3.4,r,Math.PI/2), e.script')
    edit('let i = t.companion(87, 1.4);', 'await t.walkTo(84,0,A("चिकूकडे जा","Approach Chiku"),2); let i = t.companion(87, 1.4);')
    edit('"Leave before the shadows gather  (F — command Chiku)"), 3);','"Leave before the shadows gather  (F — command Chiku)"), 3); await travel.homeward();')
    edit('A("आजी जखमेवर हळदीचा लेप लावते. रात्र सरते.", "Aaji dresses the wound with turmeric. The night passes.")),',
         'A("आजी जखमेवर हळदीचा लेप लावते. रात्र सरते.", "Aaji dresses the wound with turmeric. The night passes.")), await t.walkTo(-.5,-.25,A("आजीकडे जा","Join Aaji"),1.25),')
    edit('await t.talk(["ak1", "ak2"], { cam: sA(-3, 1.7, 0.2), look: sA(0, 1.3, 0) });',
         'await t.talk(["ak1", "ak2"], { cam: sA(-3, 1.7, 0.2), look: sA(0, 1.3, 0) }); await travel.training();')
    edit('e.place(0, Ve.shrine.z + 2.6, Math.PI)', 'await travel.face(0,Ve.shrine.z + 2.6,Math.PI)')
    edit('"A lead to the first sector and the old archive. Next: the stolen ledger."));',
         '"A lead to the first sector and the old archive. Next: the stolen ledger.")); await travel.leaveRing();')
    edit('$.place(t, e, Math.PI / 2), $.script', 'await travel.face(t,e,Math.PI/2), $.script')
    edit('$.place(A + 0.4, e, Math.PI / 2), he.pickup();', 'he.pickup();')
    edit('e.x = e.from, e.sway = 0, e.v = 0.2', 'e.x = Math.max(e.from,e.x-0.45), e.sway = 0, e.v = 0.2, e.recover=.65')
    edit('let n = A.forward > 0.3;', 'let n = A.forward > 0.3 && (e.recover=(e.recover||0)-t)<=0;')
    edit('तोल गेला — पुन्हा सुरुवातीपासून", "You lost balance — start again', 'तोल सांभाळा", "Steady yourself')
    edit('let e = Vi, i = e.o;', 'let e = Vi, i = e.o; if (e.curve) return travel.rideTick(e,t,A);')
    edit('n.update(Kt, t), n === ft.hub &&', 'travel.visibility(), n.update(Kt, t), n === ft.hub &&')
    edit('नकाशातून इथे येता येईल", "🪔 Resting lamp lit — you can travel here from the map', 'नकाशावर खूण करा", "🪔 Resting lamp lit — mark it on the map')
    edit('लावलेल्या दीपावर क्लिक: तिथे जा", "Click to set a marker · click a lit lamp to travel', 'दीप निवडा आणि वाटेने जा", "Click to mark a destination, then follow the trail')
    span('    Oe.dismount(), Oe.horse && (Oe.horse.visible = false), $.place(t.x + 1.6,', '  }\n  var FE = um', '''
    bi = {x:t.x,z:t.z};
    P.toast(St("नकाशावर दीपाची खूण केली","Lamp marked on your map"));
''')
    return prefix+src
