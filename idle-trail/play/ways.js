// How each kind of adventurer gets across a gap, all in their own way: the line they take, how they move, and what they use for it.
//  knight   charges up in a ring of golden light and makes one huge leap, landing like a hammer; on long drops they surf on their shield
//  wizard   sprouts wings of light and flaps across
//  barb     whirls two axes overhead like a propeller
//  elf      hangs under a giant leaf and glides down
//  dwarf    wears a rocket keg on their back
//  rider    gallops through the air on golden hoofprints
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
const PI=Math.PI,S=(p,x,y=0,z=0)=>p.rotation.set(x,y,z);
// k: 0 to 1 along the way. Returns [how far along, how high (1 = the full arc), sideways wobble]
const LINE={
  knight:k=>[k,(4*k*(1-k))**.8,0],
  wizard:k=>[lerp(k,ss(0,1,k),.6),Math.sin(k*PI)**.7*(1+.09*Math.sin(k*20)),.45*Math.sin(k*2*PI)],
  barb:k=>[lerp(k,ss(.08,.95,k),.7),ss(0,.4,k)*(1-ss(.62,1,k))*(1+.05*Math.sin(k*26)),.22*Math.sin(k*4*PI)*Math.sin(k*PI)],
  elf:k=>[k,k<.3?Math.sin(k/.3*PI/2):1-((k-.3)/.7)**1.45,.6*Math.sin(k*2*PI)*(1-k*.3)],
  dwarf:k=>[k**1.12,ss(0,.5,k)*(1-ss(.7,1,k)),.18*Math.sin(k*11)*Math.sin(k*PI)],
  rider:k=>[k,Math.sin(k*PI)**.85,0]};
export const TYPES=Object.keys(LINE);
export function wayLine(type,E,arc){const e=Array.isArray(E)?V(...E):E;return(k,p)=>{const[w,h,q]=LINE[type](k),v=p.clone().lerp(e,w),dx=e.x-p.x,dz=e.z-p.z,l=Math.hypot(dx,dz)||1,m=q*Math.min(1,arc/3);v.y+=arc*h;v.x+=-dz/l*m;v.z+=dx/l*m;return v}}
// gives every step marked as a way its own line for this hero
export const forHero=(clip,type)=>({...clip,route:clip.route.map(s=>{if(s.a!=='way'||!s.to||Array.isArray(s.to[0]))return s;const f=wayLine(type,s.to,s.arc||0);return{...s,fn:s.warp?(k,p)=>s.warp(k,f(k,p),p):f,to:undefined,arc:0}})});

// film routes: these steps keep their place in the story but are done the hero's own way
export const inStyle=(route,ids)=>route.map(s=>{const w=ids[s.id]||ids[s.name];return w?{...s,a:'way',long:w==='long'}:s});

// ---------- what they use
const GEAR={
  knight:mk=>{const ring=mk(B=>{for(let i=0;i<9;i++){const a=i/9*2*PI,h=.7+.5*((i*.618)%1);B.cone(.07,h,4,'#ffd75a',Math.cos(a)*.85,0,Math.sin(a)*.85,{layer:'glow',mul:2.2});B.cone(.04,h*.6,4,'#fff3c0',Math.cos(a+.3)*.62,.15,Math.sin(a+.3)*.62,{layer:'glow',mul:2.6})}B.cyl(.98,.98,.03,20,'#ffcf4d',0,.0,0,{layer:'glow',mul:1.1});B.cyl(.9,.9,.035,20,'#8a5a1c',0,.003,0)}),
    board=mk(B=>{B.cyl(.85,.72,.12,12,'#2f6fd8');B.cyl(.92,.86,.09,12,'#ffd34d',0,-.02,0,{layer:'glow',mul:1.1});B.cyl(.74,.74,.05,12,'#3f82ee',0,.1,0);B.box(.16,.05,1.1,'#ffd34d',0,.13,0);B.box(1.1,.05,.16,'#ffd34d',0,.13,0);B.cyl(.2,.24,.12,8,'#fff0b0',0,.1,0)});return{ring,board}},
  wizard:mk=>{const w=q=>mk(B=>{const P=[[0,0,0],[.55,.42,-.1],[1.15,.5,-.2],[1.75,.2,-.28]].map(p=>V(p[0]*q,p[1],p[2]));for(let i=0;i<3;i++)B.beam(P[i],P[i+1],.09-.02*i,'#ffffff',{layer:'glow',mul:1.7});
      for(let i=0;i<9;i++){const u=i/8,j=Math.min(2,u*3|0),p=P[j].clone().lerp(P[j+1],u*3-j),L=.62+.75*Math.sin((u*.75+.2)*PI),a=.1+u*.75,c=[ '#d9f7ff','#9fe8ff','#6fcfff'][i%3],n=V(q*Math.cos(1.45-a)*L,-Math.sin(1.45-a)*L,-.12),e=p.clone().add(n),s=V(q*.13,.05,0);const m=p.clone().lerp(e,.55);B.tri(p,m.clone().add(s),e,c,{layer:'glow',mul:1.25});B.tri(p,e,m.clone().add(s),c,{layer:'glow',mul:1.25});B.tri(p,e,m.clone().sub(s),c,{layer:'glow',mul:1.05});B.tri(p,m.clone().sub(s),e,c,{layer:'glow',mul:1.05})}},9);return{wl:w(-1),wr:w(1)}},
  barb:mk=>({prop:mk(B=>{for(let i=0;i<2;i++)B.at(0,i*.05,0,{ry:i*PI/2},()=>{B.beam([-1.05,0,0],[1.05,0,0],.07,'#5e3f29');for(const q of[-1,1]){B.box(.42,.05,.5,'#e6edf6',q*1.05,-.02,q*.12,{layer:'metal'});B.box(.46,.055,.07,'#ffb45a',q*1.05,-.022,q*.36,{layer:'glow',mul:1.6})}});B.cyl(.09,.09,.3,6,'#5e3f29',0,-.2,0);
      for(let i=0;i<28;i++){const a=i/28*2*PI,b=(i+.62)/28*2*PI,r=1.36,z=.05;B.tri(V(Math.cos(a)*r,0,Math.sin(a)*r),V(Math.cos(b)*r,0,Math.sin(b)*r),V(Math.cos(b)*(r-z),0,Math.sin(b)*(r-z)),'#ffb45a',{layer:'glow',mul:1.5});B.tri(V(Math.cos(a)*r,0,Math.sin(a)*r),V(Math.cos(b)*(r-z),0,Math.sin(b)*(r-z)),V(Math.cos(b)*r,0,Math.sin(b)*r),'#ffb45a',{layer:'glow',mul:1.5})}})}),
  elf:mk=>({leaf:mk(B=>{const N=8,W=u=>.98*Math.sin(u*PI)**.7*(1-.25*u),Y=(u,q)=>.32*Math.sin(u*PI)-.3*q*q+.12,P=(u,q)=>V(q*W(u),Y(u,q),(u-.5)*2.9);
      for(let i=0;i<N;i++)for(let j=-3;j<3;j++){const a=P(i/N,j/3),b=P(i/N,(j+1)/3),c=P((i+1)/N,j/3),d=P((i+1)/N,(j+1)/3),k=j%2?'#7fd04a':'#69bd3e',m='#4f9a38';B.tri(a,d,b,k);B.tri(a,c,d,k);B.tri(a,b,d,m);B.tri(a,d,c,m)}
      for(let i=0;i<N;i++)B.beam(P(i/N,0),P((i+1)/N,0),.06,'#d8f08a');for(let i=1;i<N;i++)for(const q of[-1,1])B.beam(P(i/N,0).add(V(0,.02,0)),P(Math.min(1,(i+.7)/N),q*.72).add(V(0,.03,0)),.028,'#b9e070');
      B.beam(P(0,0),P(0,0).add(V(0,.25,-.5)),.06,'#5a7a34');for(const q of[-1,1]){B.beam([q*.36,.02,-.1],[q*.43,-.5,.02],.035,'#8fc458');B.ball(.06,'#fff0a8',q*.43,-.5,.02,{layer:'glow',mul:1.6,d:0})}})}),
  dwarf:mk=>{const keg=mk(B=>{B.cyl(.3,.3,.8,9,'#9a5a30',0,-.4,0);B.cyl(.34,.34,.1,9,'#c9ced8',0,-.3,0,{layer:'metal'});B.cyl(.34,.34,.1,9,'#c9ced8',0,.18,0,{layer:'metal'});B.cone(.3,.4,9,'#d8433b',0,.4,0);for(const q of[-1,1]){B.box(.05,.42,.34,'#e2ae3d',q*.42,-.45,0,{rz:q*.35});B.cyl(.12,.17,.2,7,'#5a5f6c',q*.15,-.6,0,{layer:'metal'})}B.beam([-.2,.3,.25],[-.3,-.2,.42],.05,'#5a3a26');B.beam([.2,.3,.25],[.3,-.2,.42],.05,'#5a3a26')}),
    fire=mk(B=>{for(const q of[-1,1]){B.cone(.17,1.15,7,'#ff7a1c',q*.15,0,0,{rx:PI,layer:'glow',mul:2.4});B.cone(.1,.75,6,'#ffe28a',q*.15,-.02,.03,{rx:PI,layer:'glow',mul:4});B.cone(.1,.75,6,'#ffe28a',q*.15,-.02,-.03,{rx:PI,layer:'glow',mul:4})}});return{keg,fire}},
  rider:mk=>{const o={};for(let i=0;i<8;i++)o['s'+i]=mk(B=>{B.cyl(.5,.5,.03,14,'#ffcf4d',0,0,0,{layer:'glow',mul:1.5});B.cyl(.4,.4,.035,14,'#b7791c',0,.004,0,{layer:'glow',mul:.6});for(let k=0;k<7;k++){const a=(k/6-.5)*4.4+PI/2;B.box(.1,.03,.13,'#fff3c0',Math.cos(a)*.24,.035,Math.sin(a)*.24,{ry:-a,layer:'glow',mul:2.4})}});return o}};
const small=o=>{o.visible=false;o.traverse(m=>{m.castShadow=m.receiveShadow=false});return o};
export function makeGear(r,type,mk){const g=GEAR[type](mk),T=r.torso;for(const o of Object.values(g))small(o);
  if(type==='knight')r.root.add(g.ring,g.board);if(type==='wizard'){for(const[o,q]of[[g.wl,-1],[g.wr,1]]){o.position.set(q*.1,.42,-.24);T.add(o)}}if(type==='barb')r.root.add(g.prop);if(type==='elf')r.root.add(g.leaf);if(type==='dwarf'){g.keg.position.set(0,.3,-.42);g.fire.position.set(0,-.62,0);g.keg.add(g.fire);T.add(g.keg);g.fire.visible=true}r.gear=g;return r}
const up1=V(0,1,0);
// e: 0 hidden, 1 fully out. k: progress along the way, below 0 while winding up. long: a long glide rather than a leap
const USE={
  knight:(g,e,k,u,long,r)=>{const f=k<0&&!long?1:0;g.ring.visible=e*f>.02;g.ring.scale.set(1+.35*(1-e),Math.max(.01,e*f*1.5),1+.35*(1-e));g.ring.rotation.y=u*7;g.board.visible=!!long&&k>=0&&e>.02;g.board.scale.setScalar(Math.max(.01,e));g.board.position.y=-.24;r.wepL.scale.setScalar(g.board.visible?.001:1);g.board.rotation.set(-.12+.1*Math.sin(u*5),0,.12*Math.sin(u*3.7))},
  wizard:(g,e,k,u)=>{const f=k<0?.55+.2*Math.sin(u*16):.62*Math.sin(u*(k>.86?7:13));for(const[o,q]of[[g.wl,-1],[g.wr,1]]){o.visible=e>.02;o.scale.setScalar(Math.max(.01,e*(1.05+.2*Math.max(0,1-e))));o.rotation.set(0,q*(.25+.35*(1-e)),q*(.12+f)*e)}},
  barb:(g,e,k,u,long,r)=>{r.wepR.scale.setScalar(.001);g.prop.visible=e>.02;g.prop.scale.setScalar(Math.max(.01,e));g.prop.position.set(.37,lerp(1.5,1.74,ss(-.3,.05,k)),.08);g.prop.rotation.set(.14,u*(k<0?14:27),.05)},
  elf:(g,e,k,u,long,r)=>{r.wepL.scale.setScalar(.001);g.leaf.visible=e>.02;const L=r.look,d=L?Math.min(1,Math.max(0,L.y-.12)/.5):0,m=L?Math.hypot(L.x,L.z)||1:1,x=L?-L.x/m*d:0,z=L?-L.z/m*d:0,q=1-.32*d;g.leaf.scale.set(Math.max(.01,e*q),Math.max(.01,(.4+.6*e)*q),Math.max(.01,e*q));g.leaf.position.set(x*1.15,(k<0?1.8:1.94)-.42*d,.21+z*1.15);g.leaf.rotation.set(-.12+.07*Math.sin(u*4)+z*.75,0,.13*Math.sin(u*2.7)-x*.75) /* seen from above the leaf swings away from the camera, so that it never covers the elf */},
  dwarf:(g,e,k,u)=>{g.keg.visible=e>.02;g.keg.scale.setScalar(Math.max(.01,e));const b=k<0?.25*Math.max(0,Math.sin(u*31)):k<.86?1:Math.max(.05,(1-k)*5*Math.abs(Math.sin(u*40)));g.fire.scale.set(.8+.35*b,Math.max(.05,b*(1.15+.35*Math.sin(u*47))),.8+.35*b)},
  // golden hoofprints: each is left hanging where a hoof struck, and fades
  rider:(g,e,k,u,long,r)=>{const P=r.root.parent,s=r.root.scale.y;if(!P)return;if(k>=0&&k<1&&(!(u-(r.stepT??-9)<.13)||u<r.stepT)){r.stepT=u;const i=r.stepN=((r.stepN||0)+1)%8,d=g['s'+i],f=i%2?.55:-.35;if(d.parent!==P)P.add(d);d.userData.t=u;d.position.copy(r.root.position).add(V(Math.sin(r.root.rotation.y)*f*s,-.1*s,Math.cos(r.root.rotation.y)*f*s));d.position.x+=(i%4<2?1:-1)*.16*s*Math.cos(r.root.rotation.y);d.position.z-=(i%4<2?1:-1)*.16*s*Math.sin(r.root.rotation.y);d.rotation.y=r.root.rotation.y}
    for(const d of Object.values(g)){const q=u-(d.userData.t??-9),v=q<.08?q/.08*1.25:1.25*(1-ss(.12,.6,q));d.visible=q>=0&&v>.02;if(d.visible)d.scale.setScalar(v*s)}}};
export function gear(r,e,k,u,long){if(!r.gear)return;if(e<=.02){if(r.out)for(const o of Object.values(r.gear))o.visible=false;if(r.out&&r.gear.fire)r.gear.fire.visible=true;if(r.out)for(const w of[r.wepL,r.wepR])w?.scale.setScalar(1);r.out=false;return}r.out=true;USE[r.type](r.gear,e,k,u,long,r)}

// ---------- how they move. charge: winding up on the spot; way: in the air
const bend=(r,a,b,c,d)=>{r.shinL.rotation.x=a;r.shinR.rotation.x=b;r.foreL.rotation.x=-c;r.foreR.rotation.x=-d};
export const MOVE={
  knight:(r,a,t,k,seg,ph,u)=>{const fl=Math.sin(u*17)*.12;if(a==='charge'){const q=ss(0,.5,k),j=Math.sin(u*46)*.03*q;r.mid.position.y=lerp(.72,.6,q)+j;S(r.legL,-1.2*q,0,-.2);S(r.legR,.45*q,0,.2);S(r.torso,.55*q,.4*q);S(r.armR,lerp(-.2,-2.9,ss(.1,.8,k)),0,.25);S(r.armL,-.9*q,0,-.7*q);S(r.head,-.4*q);S(r.cape,.5*q+fl*2*q);bend(r,1.6*q,.8*q,.9*q,.2);return}
    if(seg.long){r.mid.position.y=.6;S(r.legL,-.75,0,-.3);S(r.legR,.45,0,.3);S(r.torso,.4,.5);S(r.armL,-1.3+Math.sin(u*4)*.2,0,-1.2);S(r.armR,-2.7,0,.5);S(r.head,-.1,-.35);S(r.cape,1.4+fl);bend(r,1,.55,.4,.2);return}
    const o=ss(0,.18,k),d=ss(.6,.86,k),w=ss(.2,.62,k);r.mid.rotation.x=lerp(.75*o,.15,d);S(r.torso,lerp(-.25,.55,d));S(r.armR,lerp(lerp(-2.2,-3.4,w),lerp(-3.5,-.7,ss(.82,1,k)),d),0,.12);S(r.armL,lerp(-.4,-1.4,d),0,-1.0);S(r.legL,lerp(lerp(-1.25,.4,w),-1.5,d));S(r.legR,lerp(lerp(.75,-1.1,w),.3,d));S(r.head,-.45);S(r.cape,1.35+fl);bend(r,lerp(1.7,1.2,d),lerp(.5,1.2,d),.5,.1)},
  wizard:(r,a,t,k,seg,ph,u)=>{const f=Math.sin(u*13),fl=Math.sin(u*9)*.1;if(a==='charge'){const q=ss(0,.6,k);r.mid.position.y=.72+.16*q+.03*Math.sin(u*8);S(r.armL,-1.1*q,0,-1.5*q);S(r.armR,-1.1*q,0,1.5*q);S(r.head,-.35*q);S(r.torso,-.12*q);S(r.legL,.15*q);S(r.legR,-.2*q);S(r.cape,.5*q+fl);bend(r,.5*q,.7*q,.2,.2);return}
    const o=Math.sin(Math.min(1,k*1.15)*PI)**.5;r.mid.position.y=.78-.05*f;r.mid.rotation.x=.62*o;S(r.armL,-1.0-.5*o,0,-.9+.15*f);S(r.armR,-2.4*o-.3,0,.35);S(r.legL,.45*o+.18*f);S(r.legR,.7*o-.18*f);S(r.head,-.5*o);S(r.cape,.4+fl);bend(r,.55+.2*f,.35-.2*f,.3,.1)},
  barb:(r,a,t,k,seg,ph,u)=>{const w=Math.sin(u*27);if(a==='charge'){const q=ss(0,.5,k);r.mid.position.y=lerp(.72,.52,q);S(r.legL,-.9*q,0,-.35*q);S(r.legR,-.3*q,0,.35*q);S(r.torso,.2*q,w*.12*q);S(r.armR,-3.0*q,0,.05);S(r.armL,-.7*q,0,-1.0*q);S(r.head,-.3*q);S(r.cape,.6*q);bend(r,1.2*q,1*q,.5,.05);return}
    r.mid.rotation.set(.18+.08*w,.25*Math.sin(u*6),.1*Math.sin(u*5));S(r.torso,-.05,w*.06);S(r.armR,-3.05,0,.02);S(r.armL,-.6+.25*Math.sin(u*9),0,-1.35);S(r.legL,-.5+.5*Math.sin(u*8),0,-.2);S(r.legR,.25-.5*Math.sin(u*8),0,.2);S(r.head,-.25);S(r.cape,.9);bend(r,.9+.4*Math.sin(u*8+1),.7-.4*Math.sin(u*8+1),.4,.02)},
  elf:(r,a,t,k,seg,ph,u)=>{const w=Math.sin(u*3.1);if(a==='charge'){const q=ss(0,.6,k);r.mid.position.y=lerp(.72,.56,q);S(r.legL,-.8*q);S(r.legR,.3*q);S(r.torso,.25*q);S(r.armL,-3.0*q,0,-.2);S(r.armR,-3.0*q,0,.2);S(r.head,-.4*q);S(r.cape,.4*q);bend(r,1.1*q,.8*q,.1,.1);return}
    const o=Math.sin(k*PI)**.5;r.mid.rotation.set(.3*o+.08*w,0,.12*Math.sin(u*2.7));S(r.armL,-3.05,0,-.22);S(r.armR,-3.05,0,.22);S(r.torso,.05);S(r.legL,.35*o+.25*w,0,-.06);S(r.legR,.6*o-.2*w,0,.06);S(r.head,-.3);S(r.cape,.8+.15*w);bend(r,.35+.2*w,.5,.05,.05)},
  dwarf:(r,a,t,k,seg,ph,u)=>{const j=Math.sin(u*50)*.05;if(a==='charge'){const q=ss(0,.5,k);r.mid.position.y=lerp(.72,.55,q)+j*q;S(r.legL,-.8*q,0,-.3*q);S(r.legR,-.5*q,0,.3*q);S(r.torso,.35*q,0,j*2*q);S(r.armL,-.5*q,0,-.9*q);S(r.armR,-.5*q,0,.9*q);S(r.head,.1,j*4*q);bend(r,1.2*q,1.1*q,.9,.9);return}
    const o=Math.min(1,k*6)*(1-ss(.85,1,k));r.mid.rotation.set(1.15*o,0,.55*Math.sin(k*17+1)*o);S(r.torso,-.1);S(r.head,-.75*o);S(r.armL,-2.7*o,0,-.3);S(r.armR,-2.9*o,0,.3);S(r.legL,.3+j*3,0,-.18);S(r.legR,.25-j*3,0,.18);S(r.cape,.2);bend(r,.4+j*4,.35-j*4,.15,.1)}};
export const LAND={ // touching down
  knight:(f,p)=>{f.wave({at:p,s:2.3,c:'#ffd75a',d:.6,k:2.2});f.wave({at:p,s:1.3,c:'#fff3c0',d:.4});f.add({n:12,kind:'rock',t:0,pw:.8,sz:.7},p);f.add({n:16,kind:'gold',t:0,pw:.8,sz:.9},p)},
  wizard:(f,p)=>f.add({n:26,kind:'blue',t:0,pw:.6,sz:1},p),barb:(f,p)=>{f.wave({at:p,s:1.6,c:'#ffb45a',d:.5});f.add({n:18,kind:'ember',t:0,pw:.6,sz:1.1},p);f.add({n:7,kind:'dust',t:0,pw:.9,sz:.9},p)},
  elf:(f,p)=>f.add({n:26,kind:'leaf',t:0,pw:1,sz:1},p),dwarf:(f,p)=>{f.wave({at:p,s:1.8,c:'#ffb45a',d:.45});f.add({n:12,kind:'smoke',t:0,pw:.8,sz:.8},p);f.add({n:12,kind:'ember',t:0,pw:.7,sz:.9},p)},
  rider:(f,p)=>{f.wave({at:p,s:1.7,c:'#ffd75a',d:.5});f.add({n:12,kind:'dust',t:0,pw:1,sz:1},p)}};
const OFF={knight:'gold',wizard:'blue',barb:'ember',elf:'leaf',dwarf:'smoke',rider:'gold'};
export function trailOf(type,fx,p,k,x,dt){ // sparks, leaves and smoke along the way
  x.w=(x.w||0)-dt;if(k<0){if(x.w<0){x.w=.05;const a=Math.random()*6.283;fx.add({n:1,kind:OFF[type],t:0,pw:.3,sz:.8},p.clone().add(V(Math.cos(a)*.5,.1+Math.random()*.5,Math.sin(a)*.5)))}return}
  if(!x.go){x.go=true;fx.add({n:16,kind:type==='dwarf'?'smoke':'dust',t:0,pw:1,sz:1},p);fx.add({n:12,kind:OFF[type],t:0,pw:.9,sz:1},p);if(type==='knight')fx.wave({at:p.clone().add(V(0,.1,0)),s:2,c:'#ffd75a',d:.5,k:2})}
  if(x.w<0){x.w=type==='rider'?.17:.035;const q=p.clone().add(V(0,.35,0));if(type==='rider')fx.add({n:3,kind:'gold',t:0,pw:.35,sz:.7},p.clone());else if(type==='dwarf'){fx.add({n:1,kind:'smoke',t:0,pw:.25,sz:.5},q);fx.add({n:1,kind:'ember',t:0,pw:.4,sz:.9},q)}else fx.add({n:1,kind:OFF[type],t:0,pw:.3,sz:type==='wizard'?.55:.75},q)}}
