"""Bind horse animation to both free movement and guided story journeys."""
def patch(src):
    def change(a,b):
        nonlocal src
        assert src.count(a)==1,a
        src=src.replace(a,b)
    def span(a,b,c):
        i=src.index(a)
        j=src.index(b,i)
        change(src[i:j],c)
    change('0, 1.53, -0.1, 0.33, 0.045','0, 1.53, -0.1, 0.235, 0.045')
    change('0, 1.54, 0.22, 0.3, 0.04','0, 1.54, 0.22, 0.235, 0.04')
    # Replace fixed bridle ropes and tiny stirrups with fitted tack.
    span('    for (let I of [-1, 1]) {\n      gt([[I * 0.3, 1.45', '    let c = [];','')
    span('    return t.userData.gait = (o, s) => {','  function AE()', '''
    return saddle.fit(t,A,e,i,n);
  }
''')
    change('function gw(t, A, e, i, n, o) {','function gw(t, A, e, i, n, o) { if(n) return saddle.sit(A);')
    change('if ($.update(t, i ? e : { x: 0, z: 0, forward: 0, side: 0 }), Vi) gx();','if ($.update(t, i ? e : { x: 0, z: 0, forward: 0, side: 0 }), saddle.changing()) saddle.transfer(); else if(Vi) gx();')
    change('s.ride = () => {\n      let m = s.horse;', '''s.ride = async () => {
      if (e.busy||e.air||e.attack>0||e.roll>0||e.inWater>.3||t.fighting) return;
      let m = s.horse;
      s.coming=false;
      await saddle.mount(m);''')
    change('e.place(m.position.x, m.position.z, m.rotation.y), e.script({ type: "walk" }),','e.pos.copy(m.position), e.script({ type: "walk" }),')
    change('"Dismount"), run: s.dismount','"Dismount"), run: () => saddle.leave(s)')
    # The world-events flag stays off in chapters 1–4. Allow riding without
    # enabling camps, optional quests or village interactions during the story.
    span('    s.precinct = u, s.callHorse = () => {','s.ride = async () => {','''
    s.precinct=u;
    s.ridingArea=()=>t.region===ft.hub&&(s.active||Po?.m>=1&&Po.m<=4)||
      t.region===ft.akhada&&Po?.m===4&&Po.s===1;
    s.callHorse=()=>whistle(s,E);
''')
    span('      } else if (s.coming) {','      } else C.userData.gait(Q, 0);',
         '      } else if (s.coming) {approachRider(s,C,m,Q);\n')
    change('if (!s.active || e.busy || s.camp) return null;',
           'if (!s.ridingArea() || e.busy || s.camp || t.fighting) return null;')
    change('M(s.horse.position.x, s.horse.position.z) < 2.4','M(s.horse.position.x, s.horse.position.z) < 2.5')
    change('run: s.ride };','run: s.ride }; if(!s.active)return null;')
    change('P.region === ft.hub && Oe.near()?.run();','Oe.near()?.run();')
    change('!n && P.region === ft.hub && Oe.near();','!n && Oe.near();')
    change('i && P.region === ft.hub && Oe.update(t, e, Kt)',
           'i && (P.region===ft.hub||Oe.ridingArea()) && Oe.update(t,e,Kt)')
    change('h(m), f(m, M, Q);','f(m,M,Q);if(t.region!==ft.hub)return;h(m);')
    change('Oe.horse?.visible && !Oe.mount && P.region === ft.hub','Oe.horse?.visible && !Oe.mount && Oe.ridingArea()')
    change('t.code === "KeyH" && Oe.callHorse()', 't.code === "KeyH" && !t.repeat && Oe.callHorse()')
    change('if (F) {\n        let D = Math.min(1, Math.hypot(M.x, M.z));','if (F) {\n        let D = F.stopping ? 0 : Math.min(1, Math.hypot(M.x, M.z));')
    change('0.7, 0.45, 2.2), u(d) ?', '0.7, 0.45, 2.2), !horseGround(d) || Math.abs(Be(d.x,d.z)-Be(B,v))>.5 ?')
    change('"Sacred ground — go on foot"), 1.6)', '"Dismount and continue on foot"), 1.6)')
    change('पवित्र आवार — इथे पायी जा', 'इथून पुढे पायी जा')
    change(', (F.step += F.speed * m) > 1.5 && (F.step = 0, Fc("stone", Math.min(1.2, F.speed / 8)))','')
    change('x: -30, z: 27, face: -1.9','x: -18, z: 34, face: -1.9')
    change('s.position.x += 0.18, he.hit()', 's.position.x += 0.18, s.position.z += .59, he.hit()')
    change('i = e ? 7.2 : P.fighting', 'i = e ? 5.45 : P.fighting')
    change('Sc[3], -36.6, 19.6, 0.9','Sc[3], -35.4, 21.82, 2.8')
    # The gate tree was directly centred on the bridle path, intersecting
    # the horse even with neutral steering. Keep it beside the road.
    change('h("banyan", -48, 26, 1.05)','h("banyan", -48, 31.6, 1.05)')
    # Put the mount input inside the ride checkpoint. A reload starts at the
    # village stable, just like a continuous run. No spawn at the hill.
    span('    s.rotation.z = 0, await t.interact(-34.6', 'await t.talk([["a", A("पायवाट इथेच संपते.', '''
    s.rotation.z=0;
  }, async t=>{
    let {t:A, hero:e}=t, i=travel.enter("hub",{x:-34,z:19,face:-2.2,day:.18});
    let n=Da();
    const crew=t.temp(i.group),cart=AE();
    crew.add(n,cart);
    cart.position.set(-37.68,Be(-37.68,23.96),23.96);cart.rotation.y=.5;
    No(t,crew,Sc[3],-35.4,21.82,2.8);
    n.position.set(-34.6,Be(-34.6,17.6),17.6);n.rotation.y=-1;
    e.arm("none");t.rope(-.7);
    t.goal(A("विष्णू डोंगरासाठी घोड्यावर बसा","Mount the horse for Vishnu hill"));
    await t.interact(-34.6,17.6,A("घोड्यावर बसा","Mount the horse"),2.3,"storyMount");
    await travel.approach(n);
    travel.enter("hill");
    t.view(-Math.PI/2);
    ''')
    change('o.position.set(-9.5, 0, 1.6), o.rotation.y = Math.PI / 2;', 'o.position.set(-9.5, Be(-9.5,1.6), 1.6), o.rotation.y = Math.PI / 2;')
    change('r += E, o.userData.gait(r, a ? 8 : 0), a && (o.position.x -= E * 7, o.position.x < -30 && (o.visible = false));','''if (a) {
        r+=E;
        o.rotation.y=Math.PI/2+Math.PI*pa(r/.75);
        const speed=7*pa((r-.28)/.63);
        o.position.x+=Math.sin(o.rotation.y)*speed*E;
        o.position.z+=Math.cos(o.rotation.y)*speed*E;
        o.position.y=Be(o.position.x,o.position.z);
        if(o.position.x < -30)o.visible=false;
        o.userData.gait(Kt,speed);
      }else o.userData.gait(Kt,0);''')
    change('Oe?.stop(), bi = null,','saddle.cancel(); Oe?.stop(), bi = null,')
    return src
