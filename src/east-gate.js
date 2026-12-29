// Eastern entrance on the temple–Nandi axis. Dimensions in metres,
// estimated from the height of the door, steps and exposed ceiling.
import * as T from 'three';

const X = 40, deck = .73, beam = 3.75, twoSides = [-1,1];

function ceiling(B) {
  // Four main lintels and an octagon of shorter diagonal bearings.
  for (const s of twoSides) {
    B.box('stone',5.72,.33,.58,X,beam,s*2.56);
    B.box('stone',.58,.33,4.54,X+s*2.56,beam,0);
    B.box('band',4.5,.12,.1,X,beam+.08,s*2.26);
    B.box('band',.1,.12,4.5,X+s*2.26,beam+.08,0);
  }
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4, u=Math.sin(a), v=Math.cos(a);
    B.box('stone',2.15,.26,.54,X+u*2.47,4.08,v*2.47,a);
    B.box('light',1.85,.07,.1,X+u*2.19,4.18,v*2.19,a);
    B.box('dark',1.81,.05,.07,X+u*2.19,4.26,v*2.19,a);
  }

  // Use a real cut in the roof so sky and sunlight pass through.
  const slab = new T.Shape();
  slab.moveTo(-3.19,-5.13);
  slab.lineTo(3.19,-5.13);
  slab.lineTo(3.19,5.13);
  slab.lineTo(-3.19,5.13);
  slab.closePath();
  const eye = new T.Path();
  eye.absarc(0,0,2.23,0,2*Math.PI,true);
  slab.holes.push(eye);
  B.add('stone',new T.ExtrudeGeometry(slab,{depth:.19,bevelEnabled:false,curveSegments:32})
    .rotateX(-Math.PI/2),X,4.34,0);

  // Receding courses, with a bead, cove and recessed bed joint in section.
  for (let i=0;i<5;i++) {
    const r=2.2-i*.065, y=4.34+i*.135;
    B.lathe(i%2?'light':'stone',[
      [r,.135],[r,.113],[r-.024,.1],[r-.024,.075],[r+.016,.057],
      [r+.016,.033],[r,.022],[r,0],[r+.265,0],[r+.265,.135],[r,.135]
    ],X,y,0,64);
    B.lathe('dark',[[r+.005,.059],[r+.005,.028]],X,y,0,64);
  }
  // Pendant stone bosses under the diagonal members.
  for (let i=0;i<4;i++) {
    const a=(i+.5)*Math.PI/2;
    B.lathe('light',[[0,0],[.058,.015],[.075,.055],[.133,.063],
      [.149,.11],[.179,.131],[.179,.16]],X+2.5*Math.sin(a),3.92,2.5*Math.cos(a),12);
  }
}

// Recessed lozenge panels with carved borders and projecting lotus centres.
function panel(B,side,z) {
  const x=X+side*3.12;
  B.box('flower',.08,1.92,1.18,x,deck+.65,z);
  for(const k of twoSides) {
    B.box('dark',.1,2.08,.08,x,deck+.57,z+k*.62);
    B.box('light',.16,2.08,.06,x+side*.03,deck+.57,z+k*.69);
    B.box('stone',.23,2.2,.11,x+side*.04,deck+.51,z+k*.775);
    B.box('light',.16,.085,1.38,x+side*.03,deck+1.57+k, z);
  }
  const y=deck+1.61;
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const petal=new T.SphereGeometry(1,8,5).scale(.047,.112,.046).rotateX(a);
    B.add('light',petal,x+side*.043,y+.16*Math.cos(a),z+.16*Math.sin(a));
  }
  B.add('stone',new T.SphereGeometry(.093,12,6),x+side*.063,y,z);
}

export function eastGate(B,A,collide,stair,pad) {
  pad(B,X,0,6.24,10.16,.04,deck);
  for(const side of twoSides) {
    const face=X+side*3.12;
    stair(B,face,0,side,0,2.6,1.14,deck,.04,3);
    // Recess the threshold so its moonstone rests on the top tread.
    A.doorway(B,X+side*2.96,0,deck,1.64,2.39,side,true);
    B.box('stone',.32,.63,1.64,X+side*2.94,deck+2.39,0);
    collide(X+side*2.94,0,.48,1.64,deck+2.39,beam);
    for (const k of twoSides) {
      const px=X+side*2.56, pz=k*2.56;
      A.pillar(B,px,pz,deck,beam-deck,.302);
      collide(px,pz,.79,.79,deck,beam);
      B.box('dark',.32,3.02,4.22,X+side*2.94,deck,k*2.93);
      collide(X+side*3,k*2.93,.52,4.22,deck,beam);
      for(const d of [2.19,3.99])panel(B,side,d*k);
      for (const [m,h,w,y] of [
        ['light',.17,.36,0],['stone',.18,.25,.17],['band',.12,.33,.35],
        ['dark',.12,.29,.47],['stone',.08,.23,2.64],['carved',.22,.29,2.72],
        ['light',.08,.34,2.94]
      ]) B.box(m,w,h,3.71,face,deck+y,k*3.19);
      for (const d of [1.32,3.09,4.91]) {
        B.box('stone',.23,2.04,.13,face,deck+.59,k*d);
        B.box('band',.28,.26,.2,face,deck+.59,k*d);
        B.box('light',.29,.1,.22,face,deck+2.54,k*d);
      }
    }
    for (const [m,h,w,y] of [
      ['dark',.1,.5,3.75],['carved',.23,.44,3.85],['light',.08,.55,4.08],
      ['stone',.18,.43,4.16]
    ]) B.box(m,w,h,10.18,X+side*3.015,y,0);

    // Solid side bays and low sitting ledges between pairs of pillars.
    B.box('stone',5.56,3.61,2.08,X,deck,side*4);
    collide(X,side*4,5.56,2.08,deck,4.34);
    B.box('dark',4.33,.33,.63,X,deck,side*2.65);
    B.box('band',4.33,.11,.66,X,deck+.21,side*2.65);
    for(let i=-1;i<=1;i++)
      B.box('light',1.438,.105,.73,X+i*1.445,deck+.33,side*2.63);
    collide(X,side*2.63,4.33,.73,deck,deck+.435);
    for(let i=-2;i<=2;i++) {
      B.box('stone',.857,.66,.11,X+i*.87,deck+.435,side*2.91);
      B.box('band',.857,.16,.15,X+i*.87,deck+1.095,side*2.89);
      B.box('flower',.71,1.36,.08,X+i*.87,deck+1.36,side*2.941);
    }
  }
  ceiling(B);
}
