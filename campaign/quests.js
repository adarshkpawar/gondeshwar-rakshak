// Campaign checkpoints store the actor's actual location at a stage boundary.
// Only chapter selection, retry and restore may create a new world position.
const campaign=(()=>{
  const L=St,M=kn(),base=passageWorld.base,hub=ft.hub;
  const crowns=[[-14.9,11.15,'गणेश','Ganesh'],[14.9,-11.15,'सूर्य','Surya'],[-14.9,-11.15,'पार्वती','Parvati'],[14.9,11.15,'विष्णू','Vishnu']];
  let loadPoint=false,escorted=null,carried=null,ascend=null,submerge=0,diving=false;
  const shrines=crowns.map(([x,z])=>{
    const q=TR();hub.group.add(q);q.position.set(x+Math.sign(x)*.62,3.82,z);return q
  });
  const disc=templeSlab(), rings=[];
  for(let i=0;i<3;i++){
    const r=pe(new ae(.23+.128*i,.026,10,48),M.brass,.038,0,0,disc);
    r.rotation.y=Math.PI/2;rings.push(r);
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,d=.23+.128*i;
      pe(Mt(.018,.023,.08,8),M.brass,d*Math.sin(a),d*Math.cos(a),0,r).rotation.z=-a
    }
  }
  const seal=TR();disc.add(seal);seal.position.set(.07,-.18,0);
  const near=(x,z)=>Math.hypot(x-$.pos.x,z-$.pos.z);
  function refresh(){
    const n=P.save.crowns?.length||0;
    shrines.forEach((q,i)=>q.visible=i<n);
    Hc.forEach((g,i)=>{if(g.barrier){g.barrier.visible=!P.save.liberated;g.barrier.material.color.set(i<3*n?'#dda441':'#a644d9')}});
    hub.world.kalash.visible=!!P.save.liberated
  }
  function cleanup(){
    P.under=false;
    discoveries.reset();arsenal.reset();P.cast={};escorted=null;$.carry=false;$.gesture=null;
    carried?.removeFromParent();carried=ascend=null;submerge=0;diving=false;
    $.swimming=false;$.inWater=0;templeDoor(false);
    DA('kit').hidden=true;
  }
  function prepare(m,s){
    P.under=false;loadPoint=true;
    if(m<5){refresh();return}
    const save=P.save;
    const n=[6,8,10,11].filter(k=>m>k).length;
    Object.assign(save,{crowns:crowns.slice(0,n).map(row=>row[3]),chiku:true,scouted:m>5,
      bow:m>=8,ward:m>=10,spear:m>=12,victory:m>=18,carry:m===18&&s>0,liberated:false});
    refresh();
  }
  function chapter(m,mr,en,stages){
    va.push({id:'M'+String(m).padStart(2,'0'),title:[mr,en],stages:stages.map(([x,z,fn],s)=>async()=>{
      const save=P.save, underground=m>=15&&(m<18||s===0);
      P.under=underground;
      if(loadPoint&&!P.walkedOut){
        const a=save.anchor?.m===m&&save.anchor.s===s?save.anchor:{x,z,face:Math.PI};
        P.go('hub',{...a,day:.38,chiku:true});
        if(underground){passageWorld.enter();$.place(a.x,a.z,a.face);dn.copy($.pos)}
      }
      P.walkedOut=false;loadPoint=false;
      save.anchor={m,s,x:$.pos.x,z:$.pos.z,face:$.face};
      save.chiku=true;P.cast={};if(!P.pet)P.companion($.pos.x-.66,$.pos.z+.52);
      P.pet.root.visible=true;$.root.visible=true;Oe.active=!P.under;
      if(!$.armed)$.arm('gada');
      P.applyBonus(true);refresh();Xc();
      await fn()
    })})
  }
  function actor(role,x,z,style=Sc[0],ghost=false){
    const p=No(P,P.temp(at),style,x,z,Math.atan2($.pos.x-x,$.pos.z-z));
    if(ghost)HR(p);
    P.cast[role]=p;return p
  }
  const walk=(x,z,mr,en,r=2.25)=>P.walkTo(x,z,L(mr,en),r);
  async function use(x,z,mr,en,r=1.8){
    const name=L(mr,en);P.goal(name);await P.interact(x,z,name,r);$.reach=.5;he.pickup();await P.wait(.42)
  }
  const scout=(id,x,z,mr,en)=>P.scout(id,x,z,L(mr,en));
  function keys(i,j){return Array.from({length:j-i+1},(_,k)=>'s'+Po.m+'_'+(k+i))}
  const say=(i,j=i)=>P.talk(keys(i,j));
  // Shot / reverse shot from the actual players. Pull in to the speaking role.
  async function scene(i,j,partner){
    const a=$.pos.clone(),b=partner?.root?.position.clone()||a.clone().add(qt(Math.sin($.face)*2,0,Math.cos($.face)*2));
    const d=b.clone().sub(a).setY(0).normalize(),side=qt(d.z,0,-d.x);
    $.face=Math.atan2(d.x,d.z);$.root.visible=true;
    if(partner)partner.root.rotation.y=$.face+Math.PI;
    await P.cine(keys(i,j).map((line,k)=>{
      const lead=campaignLines[line][0]==='a',subject=lead?a:b;
      const eye=subject.clone().add(qt(0,lead?1.51:1.44,0));
      const start=eye.clone().addScaledVector(d,lead?1.82:-1.98).addScaledVector(side,1.09);
      start.y+=.22;
      return {line,d:1.65,cam:[start,start.clone().lerp(eye,.18)],look:[eye,eye],on:()=>{$.gesture=lead?'talk':null}}
    }));
    $.gesture=null;
  }
  async function puzzle(label,options,answer,clue){
    while(await P.choose(label,options.map((v,i)=>[i,v]))!==answer){he.hit();label=clue}
    he.bell()
  }
  async function battle(x,z,heavy=false){
    P.goal(L('छायांचा पराभव करा','Clear the shadows'));
    await P.fight([[heavy?'brute':'revenant',x-2.5,z-4],['revenant',x+2.5,z-5]])
  }
  function pedestal(x,z){
    const g=P.temp(at);g.position.set(x,Be(x,z),z);
    for(let i=0;i<4;i++)pe(Mt(.55-i*.055,.62-i*.055,.24,10),i===3?M.brass:M.dark,0,.12+i*.24,0,g);
    const item=TR();g.add(item);item.position.y=.96;item.scale.setScalar(1.46);
    tm(g,'#ffc552',.08).position.y=1.53;
    return item
  }
  async function recover(x,z){
    const q=pedestal(x,z);await walk(x,z,'मुकुट शोधा','Find the crown');
    await use(x,z,'मुकुट घ्या','Collect the crown',2.2);q.visible=false;$.carry=true;
    carried=TR();$.root.add(carried);carried.position.set(0,.97,.43)
  }
  async function restore(i){
    const [x,z,mr,en]=crowns[i];
    await walk(.5,18,'दक्षिण प्रवेशद्वाराकडे परता','Return through Gondeshwar’s south gate',3.1);
    if(z<0){
      await walk(Math.sign(x)*9,10,'पायवाट घ्या','Follow the path beside the hall',2);
      await walk(Math.sign(x)*9.4,-8,'मंडपाच्या बाजूने पुढे जा','Pass the mandapa on the outer walkway',1.7)
    }
    await walk(Math.sign(x)*10,z,mr+' मंदिराच्या पायऱ्या शोधा','Take the steps to '+en,2.1);
    await walk(x,z,mr+' मंदिरात जा','Step inside the '+en+' shrine',1.45);
    await use(x,z,mr+' मुकुट ठेवा','Restore the '+en+' crown',1.48);
    $.carry=false;carried?.removeFromParent();$.gesture='pray';
    P.save.crowns=crowns.slice(0,i+1).map(r=>r[3]);refresh();he.bell();P.impact($.pos,'#ffd577',36);
    P.toast(L('बारा वेशींपैकी ','Gates rekindled · ')+(i+1)*3+' / 12',5);
    await P.wait(1.5);$.gesture=null
  }
  const dossier=(n)=>P.journal(...[
    [L('चार मुकुट','Four crowns'),L('गणेश, सूर्य, पार्वती, विष्णू. प्रत्येकाशी तीन वेशी जोडलेल्या आहेत.','Ganesh, Surya, Parvati, Vishnu. Each crown lights three gates. The kalash alone releases the outer boundary.')],
    [L('वेढा','The siege'),L('ताम्रवीराने गाव वाचवलं.','A copper plate names Tamraveer as the guardian who broke the siege.')],
    [L('कालबंधन','Kaalbandhan'),L('गाव वाचवण्यासाठी त्याने कालबंधन निवडलं.','He bound the roads to stop another invasion.')],
    [L('बंदी','Coercion'),L('लोकांना वेशीपलीकडे जाऊ दिलं नाही.','His order forbade even the villagers to cross the boundary.')],
    [L('कैद','Confinement'),L('रक्षकांना त्याच्याच वाड्यात त्याला बंद करावं लागलं.','The other guardians confined him in his own wada. His fear survived as Tamasur.')]
  ][n]);
  chapter(5,'हरवलेली वही','The stolen ledger',[
    [-112,107,async()=>{
      P.hint(L('H घोडा · E उतरा · M नकाशा','H calls your horse · E dismounts · M opens the map'),10);
      const l=actor('l',2.8,53,Sc[1]);
      await walk(1.5,54,'बाजारात लक्ष्मीला भेटा','Meet Lakshmi in the market');
      await scene(0,2,l);
      await scout('M05',1.5,48,'वरच्या खिडकीतून वही आणा','Climb to the window and retrieve the ledger');
      await scene(3,5,l);dossier(0)
    }]
  ]);
  chapter(6,'बाजाराखालचा खजिना','Ganesh · The buried market',[
    [1.5,54,async()=>{
      const p=actor('p',3.1,57,Sc[2]);await scene(0,1,p);
      for(const [x,z,mr,en] of [[1.5,61,'उंदीर','Mouse'],[1.5,69,'मोदक','Modak'],[1.5,78,'कमळ','Lotus']]){
        pedestal(x,z).visible=false;
        await walk(x,z,'बाजाराची मोहर · '+mr,'Read the market seal · '+en);
        await use(x,z,mr,en,2.2)
      }
      await puzzle(L('पहिली मोहर कोणती?','Which seal came first?'),[L('मोदक','Modak'),L('उंदीर','Mouse'),L('कमळ','Lotus')],1,L('गणेशाचं वाहन','The mount of Ganesh'));
      await walk(1,86,'जुनी वाट उघडा','Open the buried road');await battle(1,87);
      await recover(1,91);await say(2,3);await restore(0);await say(4)
    }]
  ]);
  chapter(7,'तलावातील नाद','The lake of echoes',[
    [-14,11,async()=>{
      const boatman=actor('v',54,1);await walk(53,0,'पूर्व दरवाजातून घाटाकडे जा','Take the circular gateway east to the lake');
      await scene(0,1,boatman);
      await walk(70,0,'तलावात उतरा','Enter the lake and swim to the sunken chain');
      await dive(70,0);await say(2);
      const raft=P.temp(at);raft.position.set(73,-.25,0);
      for(let i=-3;i<=3;i++)pe(Mt(.15,.15,3.4,10),M.wood,0,0,i*.29,raft).rotation.z=Math.PI/2;
      const people=[-1,1].map(k=>actor('v',73+k*.66,0,Sc[k===1?1:2]));
      P.actors.push(()=>{
        raft.position.x=Math.min(raft.position.x,Math.max(57,$.pos.x+3.2));raft.position.y=-.23+.044*Math.sin(Kt*2);
        people.forEach(({root},i)=>root.position.set(raft.position.x+i*1.25-.6,raft.position.y+.13,0))
      });
      await walk(54,0,'तराफ्याला घाटावर न्या','Lead the raft back to the ghat',2.8)
    }],
    [54,0,async()=>{
      await walk(18.42,0,'पूर्व पायऱ्या चढा','Climb the east steps',.74);
      await walk(18.12,-3.58,'मंडपाला वळसा घाला','Pass to the right of the pavilion',.85);
      await walk(10,-3.58,'पश्चिम पायऱ्यांकडे जा','Reach the west steps of the pavilion',.94);
      await walk(10.18,0,'नंदीच्या दिशेने वळा','Turn toward Nandi',.85);
      await walk(12.4,0,'नंदीच्या मंडपात या','Enter Nandi’s pavilion',.78);
      await walk(13.64,.77,'नंदीच्या कानाजवळ या','Approach Nandi’s ear',.71);
      await use(13.88,1.03,'नंदीला प्रार्थना करा','Whisper to Nandi',1.2);
      await travel.face(13.9,1.03,Math.PI);$.gesture='whisper';$.root.visible=true;
      if(P.pet)P.pet.root.visible=false;
      const a=qt(13.93,4.28,.65);
      await P.cine(keys(3,5).map((line,i)=>({line,d:2,cam:i===2?[qt(12.6,4.15,-.31),qt(12.9,4.15,-.21)]:[qt(12.35,4.72,.64),qt(12.74,4.48,.61)],look:[a,a]})));
      if(P.pet)P.pet.root.visible=true;
      $.gesture=null;P.save.bow=true;he.bell();P.toast(L('नंदी धनुष्य · X','Nandi Dhanush · Hold and release X'),6)
    }]
  ]);
  async function dive(x,z){
    const chain=P.temp(at);chain.position.set(x,Be(x,z)+.25,z);
    for(let i=0;i<7;i++)pe(new ae(.13,.029,7,18),M.brass,0,.12*i,0,chain).rotation.y=i%2*Math.PI/2;
    await use(x,z,'बुडी घेऊन साखळी सोडवा','Dive and unhook the chain',2.7);diving=true;
    await P.wait(1.15);diving=false;chain.visible=false;he.water('enter')
  }
  chapter(8,'सूर्य मुकुट','Surya · The watchtower',[
    [13.9,1,async()=>{
      await say(0,1);
      await walk(30,0,'पूर्व दरवाजातून बाहेर पडा','Leave through the east gate');
      await walk(128,-171.6,'पूर्व बुरुजाकडे जा','Ride north to the eastern watchtower',2.6);
      if($.pos.y<10){
        await use(128,-171.6,'बुरुज चढा','Climb the tower',2.8);
        await new Promise(resolve=>$.climbTo(qt(128,17,-174.4),3.2,resolve))
      }
      await say(2);
      for(const [x,z] of [[119,-185],[139,-178]]){
        const y=Be(x,z);pe(Mt(.1,.24,16-y),M.wood,x,(16+y)/2,z,P.temp(at));
        await arsenal.aim(x,16,z,L('आरशावर बाण मारा','Shoot the mirror · X'))
      }
      await say(3);
      if($.pos.y>8){
        await use(128,-174.4,'शिडी उतरा','Descend the ladder',3.5);

        await new Promise(resolve=>$.climbTo(qt(128,Be(128,-171.5),-171.5),3,resolve))
      }
      await walk(119,-162,'ताम्रपट शोधा','Follow the reflected light');await battle(119,-162);
      await recover(119,-167);await restore(1);await say(4,5);dossier(1)
    }]
  ]);
  chapter(9,'हरवलेलं मूल','Aishwarya · The lost child',[
    [14,-11,async()=>{
      const mother=actor('m',-165,35,Sc[1]);
      await walk(-164,36,'ऐश्वर्य मंदिराकडे जा','Reach Aishwarya temple by the western road');
      await scene(0,1,mother);
      await walk(-189,48,'पायवाट तपासा','Follow the footprints');await say(2);
      await scout('M09',-190,42,'झाडावरून वाट शोधा','Find the real trail from the branches');
      const child=actor('y',-202,53,Sc[2]);child.root.scale.multiplyScalar(.62);
      await walk(-201,53,'मुलाला शोधा','Find the missing child');await scene(3,4,child);
      escorted=child;Oe.active=false;
      await walk(-164,36,'मुलाला आईकडे न्या','Walk the child back to the mother');
      await P.until(()=>child.root.position.distanceTo($.pos)<2.4);escorted=null;
      await say(5);P.save.ward=true;he.bell();dossier(2);
      P.hint(L('T कवच · Z तलवार','T raises your ward · Z switches to the blade'),8)
    }]
  ]);
  chapter(10,'पार्वती मुकुट','Parvati · False voices',[
    [-164,36,async()=>{
      await walk(-168,150,'रानाच्या वाटेने जा','Follow the trail to the shadow wood');await say(0,1);
      for(const [x,z] of [[-176,156],[-184,161],[-191,166]]){
        Fs(P.temp(at),x,Be(x,z),z);
        await walk(x,z,'दिव्यांचा माग घ्या','Follow the bells and the amber lamps',2.6);he.bell()
      }
      await scout('M10',-193,160,'वरचा दोर ओढा','Pull the canopy rope');await say(2,3);
      await battle(-192,166,true);await recover(-194,161);await restore(2);await say(4);dossier(3)
    }]
  ]);
  chapter(11,'विष्णू मुकुट','Vishnu · Flooded ruins',[
    [-14,-11,async()=>{
      await walk(-9,-11.15,'पायऱ्या उतरा','Descend the Parvati shrine steps',1.3);
      await walk(9,-11.15,'सूर्य मंदिराच्या दिशेने जा','Follow the north edge toward Surya',1.6);
      await walk(10,-4.55,'पूर्व वाटेवर या','Turn toward the east gate',1.45);
      await walk(18,-4.55,'मंडप पार करा','Pass Nandi’s pavilion',1.5);
      await walk(18.48,0,'पूर्व पायऱ्या उतरा','Descend the east steps',1.15);
      await walk(29,0,'पूर्व दरवाजाने जा','Walk east through the temple gate',3);
      await walk(55,0,'तलावाच्या घाटावर या','Descend the stone ghat',2.8);
      await walk(88,0,'पैलतीराकडे पोहा','Swim to the submerged arch',2);
      const g=P.temp(at);
      for(const k of [-1,1])for(let j=0;j<6;j++)pe($A(1,.5,1),j%2?M.dark:M.lime,90,-1.62+j*.5,2.7*k,g);
      pe($A(1,.63,6.8),M.lime,90,1.41,0,g);
      await dive(89,0);await walk(100,0,'कमानीतून पुढे जा','Swim through the arch',3);
      await walk(157,12,'पैलतीर गाठा','Reach the far bank',4);
      await walk(198,52,'अवशेषांमधील नोंद शोधा','Inspect the ruins',3);await say(0,1)
    }],
    [198,52,async()=>{
      const pool=P.temp(at);pool.position.set(199,Be(199,43),43);
      const water=pe($A(9,.1,7),M.water,0,1.6,0,pool);
      for(const k of [-1,1]){
        pe($A(9,1.8,.56),M.lime,0,.87,k*3.55,pool);
        pe($A(.56,1.8,7),M.lime,k*4.54,.87,0,pool)
      }
      await scout('M11',198,47,'पाण्याच्या चाकाची कडी उघडा','Unlatch the sluice wheel');
      const wheel=pe(new ae(.76,.085,10,38),M.brass,199,1.12+pool.position.y,47,P.temp(at));
      for(let i=0;i<4;i++)pe($A(.08,1.58,.08),M.wood,0,0,0,wheel).rotation.z=i*Math.PI/4;
      await walk(199,48,'पाणी सोडा','Open the sluice');
      for(let i=1;i<=3;i++){
        await use(199,47.5,'चाक फिरवा · '+i+'/3','Turn the wheel · '+i+'/3',2.6);
        let t=0;await P.until(dt=>{t+=dt;water.position.y-=dt*.9;wheel.rotation.z+=dt*2.5;return t>.56})
      }
      await walk(209,51,'जलरक्षकाला सामोरे जा','Confront the drowned sentry');await battle(209,51,true);
      await recover(211,47);await walk(156,12,'तलावाकडे परता','Return to the far shore',4);
      await walk(55,0,'घाटावर परता','Cross the lake to the ghat',4);
      await restore(3);P.save.spear=true;dossier(4);
      const l=actor('l',6,22,Sc[1]);await walk(5,22,'लक्ष्मीला भेटा','Speak to Lakshmi at the south gate');await scene(2,5,l)
    }]
  ]);
  chapter(12,'रक्षकाचा अधःपात','A protector’s fall',[
    [5,22,async()=>{
      await walk(-10.5,36,'आजीच्या अंगणात या','Go to Aaji’s courtyard');
      const g=actor('g',-12,36,Sc[1]),t=actor('r',-10,32,Sc[2],true),j=actor('j',-12,32,em,true);
      const events=[L('वेढा','Siege'),L('कालबंधन','Kaalbandhan'),L('बंदी','Coercion'),L('कैद','Confinement')];
      for(let i=0;i<3;i++){
        const opts=events.slice(i);opts.push(opts.shift());
        await puzzle(L('घटनाक्रम · ','Reconstruct the record · ')+(i+1),opts,opts.length-1,L('पुढची घटना · ','Next event · ')+events[i])
      }
      await scene(0,2,t);t.root.visible=false;
      await scene(3,4,g);await scene(5,6,j)
    }]
  ]);
  chapter(13,'बंद दरवाजा','The mountain refuses',[
    [-10.5,36,async()=>{
      await walk(-42,24,'पहिल्या वेशीकडे जा','Take the western road');
      await walk(-20,-220,'धाग्या डोंगराकडे जा','Ride north to Dhagya Dongar',6);
      await walk(10,-249,'वाड्याच्या रक्षकाला गाठा','Confront the outer guard',4);
      await battle(10,-249,true);await walk(40,-267,'वाड्याच्या सीमेकडे जा','Approach the sealed wada',3);
      const wall=actor('t',40,-270,Sc[2],true);await scene(0,2,wall);
      await use(40,-268,'जुनी मोहर तपासा','Inspect the guardian seal',3.6);await say(3,4)
    }]
  ]);
  chapter(14,'गुप्त दालन','Beneath Gondeshwar',[
    [40,-267,async()=>{
      await walk(-42,24,'पश्चिम वाटेने परता','Return by the western trail',5);
      await walk(.5,18,'दक्षिण प्रवेशद्वार गाठा','Reach the south gate',3);
      await walk(.5,.2,'सभामंडपात या','Enter the mandapa',1.6);
      await walk(-7.36,0,'गर्भगृहात या','Enter the gabhara',1.13);
      await walk(-9,1.57,'उजवीकडून भिंतीकडे जा','Go around the Shivling to the back wall',.9);
      await walk(-10.61,0,'भिंतीवरची मोहर शोधा','Examine the wall seal',.89);
      await say(0,1);
      for(let i=0;i<3;i++){
        await use(-10.65,0,'मोहर बसवा · '+(i+1)+'/3','Fit the seal · '+(i+1)+'/3',1.37);
        let k=0;await P.until(dt=>{rings[i].rotation.x+=dt*2;return (k+=dt)>.48});he.bell()
      }
      const elder=actor('j',-10.28,-1.54,em,true);await scene(2,6,elder);
      P.view(Math.PI/2,.12);templeDoor(true);he.hit();P.shake(.18);await P.wait(1.5);
      await walk(-12.62,0,'भुयारात जा','Walk through the opening',.47);
      passageWorld.enter()
    }]
  ]);
  chapter(15,'भुयारातील पाच परीक्षा','The five trials below',[
    [-12.6,0,async()=>{
      await walk(-25,0,'पश्चिमेकडे जा','Find the stair at the end of the passage',1.35);
      await walk(-25,-34,'पायऱ्या उतरा','Descend the stairway');await say(0);
      for(const [x,z] of [[-19,-42],[-31,-49],[-19,-57],[-1,-57.7],[6,-58],[11,-64],[18,-64],[40,-62]])
        await walk(x,z,'भिंतींमधून वाट शोधा','Thread the maze · Follow the gold marks',1.68)
    }],
    [40,-62,async()=>{
      await walk(40,-93,'दगडी यंत्रणा शोधा','Find the winch');await say(1);
      await scout('M15B',40,-98,'कडी धरा','Hold the upper latch');
      const stone=pe($A(16,4,.8),M.lime,40,base+2,-102,P.temp(at));
      await use(40,-94,'चाक फिरवा','Turn the wheel',3);
      let t=0;await P.until(dt=>{stone.position.y=base+2+3.9*ZA.smoothstep(t+=dt,0,1.9);return t>2});
      await walk(40,-111,'दारातून जा','Pass beneath the slab')
    }],
    [40,-111,async()=>{
      await walk(40,-131,'नदीपर्यंत जा','Reach the river');await say(2);
      await scout('M15C',40,-136,'वरची किल्ली घ्या','Collect the flood key');
      await walk(40,-148,'साखळी शोधा','Swim to the chain');await dive(40,-148);
      await walk(40,-166,'नदी ओलांडा','Cross the underground river')
    }],
    [40,-166,async()=>{
      await walk(40,-180,'रक्षकांचा कक्ष','Enter the hall of the guards');
      await battle(40,-181,true);await use(40,-190,'शिलालेख वाचा','Read the inscription',2);await say(3)
    }],
    [40,-190,async()=>{
      await walk(40,-209,'शेवटचा दरवाजा','Find the last lock');await say(4);
      await scout('M15E',40,-214,'शेवटची कडी','Pull the last latch');
      await arsenal.aim(40,base+2.75,-223,L('कुलूप फोडा · X','Shoot the gate lock · X'));
      await walk(40,-230,'वाड्याचे तळघर गाठा','Reach the wada cellar')
    }]
  ]);
  chapter(16,'शापित वाडा','The cursed wada',[
    [40,-230,async()=>{
      await walk(40,-244,'लाकडी दालन तपासा','Search the timber gallery');await say(0,1);
      await scout('M16',40,-249,'वरच्या खोलीत पुरावा शोधा','Retrieve the last record');
      await walk(40,-263,'पहारा तोडा','Break the guard');await battle(40,-265);
      await walk(40,-294,'दरबाराकडे जा','Enter the audience hall');await say(2,3)
    }]
  ]);
  function lord(phase,x,z){
    const f=yn.spawn('brute',x,z);
    f.lord=true;f.turn=0;f.phase=phase;f.maxHp=f.hp=[0,196,213,224][phase];
    f.moves=[...QR.brute,{...QR.brute[0],wind:.75,range:3.7,dmg:13,rec:.94}];
    f.base.multiplyScalar(1.11);
    const collar=new vA();
    f.h.attach('chest',collar,f.h.rest.chest.toArray());
    for(let i=0;i<11;i++){
      const a=(i-5)*.29;
      pe(new zA(.044,12,10),i%2?M.brass:M.dark,.22*Math.sin(a),.08-.11*Math.cos(a),.19*Math.cos(a),collar)
    }
    tm(collar,'#ff5712',.061).position.set(0,-.054,.244);
    P.cast.t=f;P.boss(f,L('तमासुर','Tamasur')+'   ·   '+['','I','II','III'][phase]);
    return f
  }
  async function duel(f){
    P.fighting=true;P.goal(L('तमासुराचा पराभव करा','Defeat Tamasur · Dodge red attacks'));
    await P.until(()=>f.state==='dead');P.boss(null);P.lock=null;P.fighting=false;await P.wait(.95)
  }
  chapter(17,'तमासुर','Tamasur · The fallen guardian',[
    [40,-295,async()=>{
      await walk(40,-304,'तमासुराला सामोरे जा','Challenge Tamasur',3);
      const f=lord(1,40,-312);
      const target=qt(40,base+3,-320);
      await P.cine([{d:3.5,cam:[qt(39,base+2,-298),qt(34,base+4.3,-306)],look:[target,target],line:'s17_0'}]);
      await scene(1,5,f);await duel(f)
    }],
    [40,-308,async()=>{
      await say(6,7);
      for(const [i,x] of [30,40,50].entries()){
        await arsenal.aim(x,base+3,-317,L('कालबंधन तोडा · ','Break the curse nodes · ')+(i+1)+'/3 · X')
      }
      const f=lord(2,40,-313);
      P.hint(L('T · धक्क्यापूर्वी कवच वापरा','T · Ward the shockwave when warned'),6);await duel(f)
    }],
    [40,-307,async()=>{
      await say(8,9);
      for(const x of [33,47]){
        const node=pedestal(x,-310);await walk(x,-310,'ऊर्जा वळवा','Redirect the energy node');
        await use(x,-310,'बंधन तोडा','Sever the tether',2.4);node.visible=false
      }
      P.save.awake=true;$.arm('gada');P.impact($.pos,'#ffd669',45);
      P.hint(L('कामोदांश जागृत झाला','Kamodansh awakened · Heavy strikes now deal extra damage'),6);
      const f=lord(3,40,-315);await duel(f);
      P.save.victory=true;he.bell();
      const spirit=actor('r',$.pos.x,$.pos.z-2,Sc[2],true);
      await scene(10,13,spirit);spirit.root.visible=false
    }]
  ]);
  function bear(){
    $.carry=true;carried=P.kalash($.root);carried.scale.setScalar(.41);carried.position.set(0,.98,.4)
  }
  chapter(18,'खरा गोंदेश्वर रक्षक','The true guardian',[
    [40,-311,async()=>{
      await walk(40,-318,'कलशाजवळ या','Approach the intact kalash');
      await use(40,-319,'कलश सांभाळून घ्या','Lift the kalash',3.4);P.save.carry=true;bear();
      await walk(40,-294,'प्रकाशाकडे जा','Return by the south stair',1.8);passageWorld.returnFlight();
      await walk(40,-212,'गावात परता','Climb into daylight',1.1);
      passageWorld.exit();$.pos.y=Be($.pos.x,$.pos.z);dn.copy($.pos)
    }],
    [40,-212,async()=>{
      P.stormGoal=0;P.day=.29;bear();Oe.active=false;
      await walk(-20,-175,'गावाची वाट धरा','Carry the kalash down the north road',5);
      const aaji=actor('g',-12,36,Sc[1]);
      await walk(-42,24,'पहिल्या वेशीतून या','Return through the first gate',5);
      await walk(-10,36,'आजीला भेटा','Come home to Aaji');await scene(0,1,aaji);
      await walk(.5,18,'मंदिराकडे जा','Join the procession at the south gate',3);
      await walk(.5,9,'कलश अर्पण करा','Offer the kalash at the mandapa',1.6);
      await use(.5,9,'कलश परत ठेवा','Restore the kalash',1.75);
      const from=$.pos.clone().add(qt(0,1,.42)),top=hub.world.kalash.position.clone();
      carried.removeFromParent();carried=P.kalash(P.temp(at));$.carry=false;$.gesture='pray';
      he.bell();await P.cine([{d:5,cam:[qt(8,6,19),qt(13,18,24)],look:[from,top],tick:s=>{
        carried.position.lerpVectors(from,top,s);carried.position.y+=5*Math.sin(s*Math.PI);carried.scale.setScalar(.41+.59*s);carried.rotation.y=6.28*s
      }}]);
      carried.visible=false;P.save.liberated=true;P.save.carry=false;refresh();await say(2,4);
      const eye=qt(-104,59,0);
      P.deity('hanuman',{x:-104,y:11,z:0,face:Math.PI/2,size:88}).show(1,2);
      P.cosmos(.78,2);
      if(P.pet)P.impact(P.pet.root.position,'#ffe199',42);
      await P.cine(keys(5,10).map((line,i)=>({line,d:2.1,cam:[qt(21+i*3,4+i*2,19),qt(24+i*3,6+i*2,18)],look:[eye,eye],
        tick:s=>{if(i===0&&P.pet)P.pet.root.scale.setScalar(1-s)}})));
      P.dropPet();P.cosmos(0,2);P.hideGods();$.gesture=null;
      await P.cine([{d:6,cam:[qt(35,16,28),qt(95,67,96)],look:[top,qt(0,0,0)]}]);
      await P.title(L('सिन्नर मुक्त झाले','Sinnar is free'),L('गोंदेश्वर रक्षक','Gondeshwar Rakshak'))
    }]
  ]);
  function epilogue(){Po=null;P.mode='play';Oe.active=true;P.save.done=true;Xc();P.hint(L('सिन्नर मुक्त झाले · M नकाशा','Sinnar is free · Explore the valley · M opens your map'),12)}
  function tick(dt){
    if(P.mode==='menu'||P.mode==='darshan'||P.mode==='dead')return;
    const pos=$.pos;
    $.inWater=P.region===hub&&pos.x>=58&&pos.x<161&&pos.z>-38&&pos.z<107?Jn(-.3-pos.y,0,1.2):
      P.under&&pos.z< -136&&pos.z> -163?Jn(base-.3-pos.y,0,1.2):0;
    $.swimming=$.inWater>.7;
    if(!$.busy&&!Vi&&!Oe.mount){
      const evt=campaignSwim($.h,$,dt);if(evt)he.water(evt);
      submerge+=((diving?1:0)-submerge)*Math.min(1,dt*4);
      if($.swimming)$.root.position.y-=submerge*.77
    }
    if($.carry)$.h.weaponHolder.visible=false;
    if(P.mode==='cine'||P.mode==='talk'){
      const speaker=P.cast?.[P.speaker];
      if(speaker?.rig&&speaker.speed===0){
        speaker.rig.turn("head",.05*Math.sin(Kt*3),.09*Math.sin(Kt*1.2),0);
        speaker.rig.arm("L",li(.46,-.78,.26),li(-.4,.28+.13*Math.sin(Kt*4),.84),null,.85)
      }
    }
    arsenal.tick(dt);
    if(Oe.mount&&an.visible&&near(an.position.x,an.position.z)<6)P.hint(L('E · घोड्यावरून उतरा','E · Dismount here','E · यहाँ उतरें'),.4);
    if(Po?.m>=5){
      if(P.save.victory){P.stormGoal=0;P.day+=dt*(.26-P.day)*.28}
      if(escorted){
        const p=escorted.root.position,d=near(p.x,p.z);escorted.speed=Math.min(7,Math.max(0,(d-1.3)*3));
        if(d>1.31){escorted.root.rotation.y=Math.atan2(pos.x-p.x,pos.z-p.z);p.lerp(pos,dt*escorted.speed/d);p.y=Be(p.x,p.z)}
      }
    }
  }
  function hud(){
    discoveries.tick();
    const bar=DA('kit');
    bar.classList.toggle('duel',!!P.bossFoe);
    bar.hidden=!ur()||!P.save.bow||P.isChiku?.()||templeQuiet()||!!Oe.mount||P.calm||$.swimming;
    if(bar.hidden)return;
    DA('equipped').textContent=arsenal.name();
    DA('blade').hidden=DA('ward').hidden=!P.save.ward;
    DA('blade').textContent=L('Z शस्त्र','Z Switch');
    DA('ward').textContent=arsenal.cooldown>0?'T · '+Math.ceil(arsenal.cooldown):L('T कवच','T Ward');
    DA('bow').textContent=arsenal.charging?'X · '+Math.floor(Math.min(1,arsenal.charging)*100)+'%':L('X बाण','X Bow')
  }
  function gate(g){return P.save.liberated?L('वेस मुक्त झाली','The gate is free'):Hc.indexOf(g)<3*(P.save.crowns||[]).length?L('दीप लागला · कलश परत आणा','The gate is lit · Restore the kalash to break the boundary'):''}
  return {tick,hud,gate,clear:arsenal.clear,cleanup,epilogue,prepare,direct(){
    if(P.under&&P.region===ft.vault){
      at.fog.color.set('#211b25');
      Lc.color.set('#9daac6');
      di.intensity*=.5;
    }
  }}
})();
