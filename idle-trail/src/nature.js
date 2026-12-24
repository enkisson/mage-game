import {CylinderGeometry} from 'three';
import {V,lerp,ss,noise,hash} from './kit.js';
export const C={grass:['#5f9149','#6d9c50','#518247'],path:'#c8a474',rock:'#737985',rockD:'#565c6b',wood:'#8a5d38',woodD:'#5e3f29',plank:'#a9774a',stone:'#a3a4a8',stoneD:'#7d808a',gold:'#f0b93c'};
export function pine(B,x,y,z,s=1){const h=B.r(3.6,5.4)*s,c=B.pick(['#2c6350','#34705a','#25594c','#3f7d58','#2f6a49']);B.trunk(.13*s,.2*s,h*.3,5,'#5b3f2c',x,y,z);
  const n=B.lite?3:4,ry=B.r(0,6);if(B.lite){for(let i=0;i<n;i++){const t=i/n;B.add(new CylinderGeometry(0,lerp(1.35,.62,t)*s,h*.46,6,1,true).translate(0,h*.23,0),c,{p:[x,y+h*(.15+t*.58),z],r:[0,ry+i*.5,0],mul:.82+t*.35,jit:.07,layer:'leaf'});for(let k=0;k<6;k++)B.R()}return}for(let i=0;i<n;i++){const t=i/n;B.cone(lerp(1.3,.5,t)*s,h*.42,7,c,x,y+h*(.16+t*.6),z,{ry:ry+i*.5,mul:.82+t*.35,jit:.07,rz:B.r(-.03,.03),layer:'leaf'})}}
export function oak(B,x,y,z,s=1,cols=['#5d9144','#6fa24a','#4f8440']){const h=B.r(1.5,2.1)*s,c=B.pick(cols),lo=B.lite||!!B.far?.(x,z);B.trunk(.14*s,.24*s,h,B.lite?4:6,'#6b4a31',x,y,z);
  B.ball(1.15*s,c,x,y+h+.5*s,z,{jit:.08,lo:B.lite&&!!B.far?.(x,z),layer:'leaf'});B.ball(.8*s,c,x+.75*s,y+h+.2*s,z+.25*s,{mul:.94,lo,layer:'leaf'});B.ball(.75*s,c,x-.65*s,y+h+.25*s,z-.3*s,{mul:.9,lo,layer:'leaf'});B.ball(.7*s,c,x+.1*s,y+h+1.25*s,z,{mul:1.12,lo,layer:'leaf'})}
export function bush(B,x,y,z,s=1){B.ball(.5*s,B.pick(['#5d9144','#4b7f42','#72a34a']),x,y+.2*s,z,{sq:[1,.75,1],layer:'leaf',lo:B.lite||!!B.far?.(x,z)})}
export function tuft(B,x,y,z){for(let i=0;i<3;i++)B.cone(.06,B.r(.25,.45),3,'#8dbb55',x+B.r(-.15,.15),y,z+B.r(-.15,.15),{rx:B.r(-.3,.3),rz:B.r(-.3,.3),layer:'leaf'})}
export function flower(B,x,y,z){B.trunk(.02,.02,.25,3,'#4b7f42',x,y,z);B.ball(.1,B.pick(['#ffe07a','#f5f2ff','#e88bb0','#9db4ff']),x,y+.28,z,{d:0})}
export function mushroom(B,x,y,z,s=1,col='#4fe0d0'){B.cyl(.09*s,.14*s,.5*s,6,'#e9e2cf',x,y,z);B.cyl(.08*s,.42*s,.28*s,7,col,x,y+.45*s,z,{layer:'glow',mul:1.5});B.light(x,y+.4*s,z,col,.8*s,3.2*s)}
export function fall(B,x,z,yT,yB,w,dir=[0,1],o={}){ // waterfall dropping from (x,yT,z), facing dir in xz
  const[dx,dz]=dir,sx=-dz,sz=dx,n=Math.max(3,Math.round(w/.4));
  for(let i=0;i<n;i++){const u=(i+.5)/n-.5,a=B.r(-.15,.25),c=B.pick(['#a4d6e6','#b2dfeb','#98cfe2']),q=w/n*.55,out=k=>.15+.8*k+a*.4/(o.out||1);
    const S=4;for(let k=0;k<S;k++){const f0=k/S,f1=(k+1)/S,p=(f,s)=>V(x+sx*(u*w+s*q)+dx*(o.out||1)*out(Math.sqrt(f)*.6),lerp(yT,yB,f),z+sz*(u*w+s*q)+dz*(o.out||1)*out(Math.sqrt(f)*.6));
      const P=[p(f0,-1),p(f1,-1),p(f1,1),p(f0,1)];const L={layer:'water',jit:.015,mul:1.05};B.tri(P[0],P[2],P[1],c,L);B.tri(P[0],P[3],P[2],c,L);B.tri(P[0],P[1],P[2],c,L);B.tri(P[0],P[2],P[3],c,L)}}
  if(!o.nofoam)for(let i=0;i<w*3;i++)B.ball(B.r(.18,.45),'#eefafc',x+sx*B.r(-w/2,w/2)+dx*(B.r(.2,1.2)+(o.out||1)*.6-.6),yB+B.r(-.1,.25),z+sz*B.r(-w/2,w/2)+dz*(B.r(.2,1.2)+(o.out||1)*.6-.6),{layer:'soft',d:B.lite?undefined:1});if(!o.nofoam)for(let i=0;i<Math.min(6,w*.9);i++){const a=(i+.5)/Math.min(6,Math.ceil(w*.9))-.5,h=hash(i,x+z,4);B.ball(.55+h*.5,'#e6f4f8',x+sx*a*w+dx*.7*(o.out||1),yB+.25+h*.7,z+sz*a*w+dz*.7*(o.out||1),{layer:'cloud',d:1,ry:i,rough:0,jit:0,sq:[1.2,.8,1]})}}
export function cloud(B,x,y,z,s=1,col='#f4f1f2'){for(let i=0;i<7;i++){const u=(i-3)/3;B.ball(s*B.r(.6,1)*(1.25-Math.abs(u)*.7),col,x+u*s*2,y+B.r(-.1,.25)*s,z+B.r(-.6,.6)*s,{layer:'cloud',sq:[1,.62,1],d:B.lite?1:2,rough:.05,jit:.02})}}
export function groundCol(x,y,z,ny,path){const p=path?path(x,z):0;
  if(ny<.62)return y<-1&&ny<.35?C.rockD:C.rock;if(ny<.8)return '#8a8068';
  if(p>.5)return hash(Math.floor(x*2),Math.floor(z*2))>.5?C.path:'#bb9566';if(p>.28)return '#97a052';
  const n=noise(x*.22,z*.22);return n>.25?C.grass[1]:n<-.3?C.grass[2]:C.grass[0]}
