"""Reuse the town's architecture batcher. Replace the cave including its colliders."""
def patch(src):
    def change(old, new):
        nonlocal src
        assert src.count(old)==1,old
        src=src.replace(old,new)
    change('सिन्नर • बाजारपेठ आणि गुहा','सिन्नर • बाजारपेठ आणि व्यापारी सभामंडप')
    # Provide a real opening in the ledger balcony over the fruit awning.
    change('for (let pA of [3.18, 4.01]) V(E, g, 0, pA, z + 0.88, iA, 0.078, 0.11);', """const ledger=L===12.4 && _===44;
        for (let pA of [3.18,4.01]){
          if(!ledger)V(E,g,0,pA,z+.88,iA,.078,.11);
          else for(const [center,length] of [[-1.28,4.54],[2.98,1.14]])
            V(E,g,center,pA,z+.88,length,.078,.11)
        }""")
    change('for (let pA = 0; pA <= 24; pA++) V(E, wA,', 'for(let pA=0;pA<=24;pA++)if(!ledger||pA<16||pA>20)V(E,wA,')
    start=src.index('    function Y(L, _, QA, iA, dA, tA)',src.index('    let S = fR.x;'))
    end=src.index('    let O = new Pt("#ff9d48"',start)
    src=src[:start]+'''
    // An open guild hall. Keep the whole central aisle clear to the south road.
    for(let i=0;i<10;i++)C(r,i%2?"#b29c84":"#bda18a",S,-.11,64+i*1.7,11,.17,1.698);
    for(let k of [-1,1]){
      const x=S+4.2*k;
      const roof=new ke(5.92,.18,18.1);
      roof.rotateZ(-k*.35);
      const uv=roof.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*3,uv.getY(j)*8);
      M.add(I,roof,S+k*2.735,5.32,71.8,0,0,0,$n("#b47452"));
      C(E,w,x,4.1,71.8,.46,.48,17.7);
      for(let j=0;j<5;j++){
        let z=64+j*3.9;
        A(x,z,.78,.78,0,4.45);
        F(r,m,x,0,z,.64,.66,.39,8);
        F(E,g,x,.37,z,.23,.29,3.61,8);
        for(let y of [.43,.65,.85,3.35,3.57,3.75]){
          F(E,w,x,y,z,.34,.34,.12,8);
          F(u,l,x,y+.1,z,.345,.345,.043,8);
        }
        for(let side of [-1,1]){
          D(Ti(x,3.25,z),Ti(x,4.2,z+side*1.14),.136);
          D(Ti(x,3.05,z),Ti(x-k*1.18,4.47,z),.1,w);
        }
        D(Ti(x+k*1.23,4.18,z),Ti(S,6.18,z),.155,w);
        if(k===1){
          C(E,w,S,4.33,z,9.44,.33,.31);
          C(E,w,S,4.65,z,.22,1.61,.28);
        }
        if(j%2===0)d(x-k*.39,3.19,z);
      }
      for(let z of [66,70,74,78]){
        const bx=S+k*3.53;
        C(E,g,bx,.04,z,1.16,.56,2.4);
        C(E,w,bx,.58,z,1.31,.08,2.52);
        A(bx,z,1.25,2.44,0,.68);
        for(let i=-1;i<=1;i++){
          F(a,"#dbad7d",bx,.67,z+i*.66,.23,.31,.65,9);
          F(a,"#a47650",bx,1.32,z+i*.66,.11,.23,.13,9);
          F(E,w,bx,1.44,z+i*.66,.14,.14,.042,9);
        }
      }
    }
    C(E,w,S,6.22,71.8,.44,.24,18.4);
    // Suspended balance and brass pans over the entrance.
    D(Ti(S,5.46,63.7),Ti(S,3.54,63.7),.044,l,u);
    C(E,w,S,3.69,63.7,3.75,.13,.14);
    p(u,l,S,3.76,63.7,.29,.056);
    for(let k of [-1,1]){
      let x=S+1.65*k;
      for(let side of [-1,1])D(Ti(x,3.7,63.7),Ti(x+side*.46,2.82,63.7),.022,l,u);
      F(u,l,x,2.67,63.7,.51,.25,.16,18);
    }
    M.finish(e,ce);
''' +src[end:]
    change("chapter(6,'बाजाराखालचा खजिना','Ganesh · The buried market'", "chapter(6,'व्यापाऱ्यांच्या तीन मोहरा','Ganesh · The merchants’ seals'")
    change('''      for(const [x,z,mr,en] of [[1.5,61,'उंदीर','Mouse'],[1.5,69,'मोदक','Modak'],[1.5,78,'कमळ','Lotus']]){
        pedestal(x,z).visible=false;
        await walk(x,z,'बाजाराची मोहर · '+mr,'Read the market seal · '+en);
        await use(x,z,mr,en,2.2)
      }''','''      await terrain.merchantSeals(walk,use);''')
    change("await walk(1,86,'जुनी वाट उघडा','Open the buried road')","await walk(1,86,'सभामंडपाच्या पलीकडे जा','Cross the guild hall to the south road')")
    change("await scout('M05',1.5,48", "await scout('M05',8.65,46.06")
    # Link the sluice latch to the same wheel Adarsh turns after Chiku returns.
    pos=src.index("      await scout('M11'")
    end=src.index("      await walk(199,48",pos)
    line,tail=src[pos:end].split('\n',1)
    src=src[:pos]+tail+line+'\n'+src[end:]
    change("      await scout('M15B',40,-98,'कडी धरा','Hold the upper latch');\n      const stone=pe($A(16,4,.8),M.lime,40,base+2,-102,P.temp(at));", """      const {stone,winch,unlock}=terrain.slab();
      await scout('M15B',40,-98,'कडी धरा','Hold the upper latch');""")
    change("stone.position.y=base+2+3.9*ZA.smoothstep(t+=dt,0,1.9);return t>2", "stone.position.y=base+2+3.9*ZA.smoothstep(t+=dt,0,1.9);winch.rotation.z+=dt*3;if(t>2)unlock();return t>2")
    change("await dive(40,-148);","await dive(40,-148);await terrain.floodLock(use);")
    # Guarantee both quest banyans exist before the player approaches them.
    change('g(40,12.52,6.25,"broad");', '''g(40,12.52,6.25,"broad");
    for(const [x,z] of [[-190,42],[-193,160]]){
      g(x,z,10,"banyan");t.solid(x,z,.83,.83,-1,Ii(x,z)+4)
    }''')
    change('!travelReserve(F,D) && !IE(F, D, 4.6)', '!travelReserve(F,D) && Math.hypot(F+193,D-160)>6 && !IE(F, D, 4.6)')
    return src
