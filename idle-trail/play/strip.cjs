// Contact sheet of a ride: node play/strip.cjs name tier:thrills[:obstacle[:hero type[:version[:clock]]]] second-of-the-crossing step count ride|view   → out/strip_<name>.jpg (run from idle-trail)
const {chromium}=require('playwright');(async()=>{const[name,th,from,step,count,mode]=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:300,height:640},deviceScaleFactor:1});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
await p.goto('file://'+(process.env.PAGE||require('path').join(__dirname,'../out/gorge.html'))+'#test');await p.waitForFunction(()=>window.__g&&!document.getElementById('load'),null,{timeout:60000});const fs=require('fs'),L=[];
await p.evaluate(async([t,h,o,ty,v,ck,m,f])=>{const g=__g,R=Math.random;await g.jump(t,h,0,o||0);g.weather.clock=ck?+ck:20;const S=g.sites[o||0];if(v!==''&&v!==undefined)Math.random=()=>(+v+.5)/3;for(let i=0;i<9000&&!(S.line[0]&&!S.cross&&(!ty||S.line[0].h.type===ty));i++)g.tick(1/30);if(m==='ride'){g.star=S.line[0];g.rideOn(true);g.star=S.line[0]}const who=S.line[0];for(let i=0;i<9000&&!(S.cross&&S.cross.a===who&&S.cross.show.t>=f);i++){g.tick(1/60);if(m==='ride')g.star=who}Math.random=R},[...(a=>[+a[0],+a[1],+(a[2]||0),a[3]||'',a[4]??'',a[5]||''])(th.split(':')),mode,+from]);
for(let i=0;i<+count;i++){await p.evaluate(s=>{for(let i=0;i<s*60;i++)__g.tick(1/60);__g.draw()},i?+step:0);const f=`out/_s_${name}_${i}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:88});L.push(f)}await b.close();
require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys
L=sys.argv[2:];I=[Image.open(f) for f in L];w,h=I[0].size;c=min(8,len(I));r=-(-len(I)//c);S=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(I):S.paste(m,(i%c*w,i//c*h))
S.save(sys.argv[1],quality=88)`,`out/strip_${name}.jpg`,...L]);L.forEach(f=>fs.unlinkSync(f))})()
