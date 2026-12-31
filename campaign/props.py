"""Link the animated yoke and the actual gate cart to their interactions."""
def patch(src):
    def swap(before,after):
        nonlocal src
        assert src.count(before)==1,before
        src=src.replace(before,after)
    swap('return { body: n, neck: o, tail: s, legs: c };','''batchHorseHair(o,e);batchHorseHair(s,e);
    return { body: n, neck: o, tail: s, legs: c };''')
    swap('t.userData.roll = (e, i) => {','''dressCart(t,A), t.userData.roll = (e, i) => {
      t.userData.bells.forEach((bell,j)=>bell.rotation.x=.24*Math.sin(i*4.2+j*1.5));''')
    swap('s.rotation.z *= 0.55, s.position.x += 0.18, s.position.z += .59, he.hit()', 'await shiftCart(s,c), he.hit()')
    swap('a.position.set(-25.6 - r * 0.8, Be(-25.6, 33), 33.2), he.pickup()', 'await moveBasket(a,-25.6-r*.8), he.pickup()')
    return src
