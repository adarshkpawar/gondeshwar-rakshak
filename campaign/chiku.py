"""Integrate the articulated companion into existing rescue shots."""
def patch(src):
    def change(before, after):
        nonlocal src
        assert before in src, before
        src = src.replace(before, after, 1)

    # M03: land on the limb, ride it down, jump clear, and run back to Adarsh.
    change('I.scale.setScalar(1.15), c.add(I)', '''I.visible=false, I.scale.setScalar(1.15), c.add(I)''')
    change('on: () => I.position.set(s + 1.4, a + 6.8, r - 1)', '''on: () => {
        I.visible=true;I.rotation.y=-Math.PI/2;
        I.position.set(s+1.4,a+6.8,r-1);
    }''')
    change('I.position.x = cr(s + 1.4, s - 0.3, Math.min(1, h * 2)), h > 0.5 && (n.limb.position.y = cr(a + 6.5, a + 2.1, (h - 0.5) * 2), n.limb.rotation.z = (h - 0.5) * 0.8);', '''
      const leap=Math.min(1,h*2),drop=Math.max(0,h*2-1)**2;
      n.limb.position.y=cr(a+6.5,a+2.1,drop);
      n.limb.rotation.z=drop*.4;
      I.position.set(cr(s+1.4,s-.3,leap),n.limb.position.y+.37+1.9*leap*(1-leap),cr(r-1,r,leap));
      I.userData.pose(.033,2*h,2.2,{flying:leap<1});''')
    change('he.hit(), t.shake(0.5), t.smoke(s, a + 1.8, r, 30), o.stun(1e9);', '''
      he.hit(), t.shake(0.5), t.smoke(s, a + 1.8, r, 30), o.stun(1e9);
    },tick:h=>{
      const q=Math.min(1,h*2.2),end=Be(s-2.6,r+1.1);
      I.position.set(cr(s-.3,s-2.6,q),cr(a+2.47,end,q)+2.75*q*(1-q),r+1.1*q);
      I.userData.pose(.033,2*h,q<1?2:0,{flying:q<1});''')
    change('I.position.set(s - 4.2, a, r + 1.1)', 'I.position.set(s-2.6,Be(s-2.6,r+1.1),r+1.1)')
    change('I.position.y = a + Math.abs(Math.sin(h * 18)) * 0.18 * (h < 0.65 ? 1 : 0)', '''I.position.y = Be(I.position.x,I.position.z), I.userData.pose(.033,h*4.2,h<.65?1.12:0,{grab:Math.max(0,Math.sin(h*5))})''')
    change('I.position.set(s - 7, a, r + 2)', 'I.position.set(s-5.4,Be(s-5.4,r+1.1),r+1.1)')
    change('F — follow / wait / investigate / distract','F — follow, wait, scout, distract · G — shoulder · V — play as Chiku after the ledger')
    change('F — सोबत / थांब / शोध / लक्ष वेध','F — सोबत, थांब, शोध, लक्ष वेध · G — खांदा · V — वही मिळाल्यावर चिकूला चालवा')
    return src
