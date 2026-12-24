// Does any hero's way go through something solid? No pictures, so it can cover a lot: node play/through.cjs obstacle tier tier ... ["all" thrills by default: every version]
const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:130,height:280},deviceScaleFactor:.5});
p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto('file://'+(process.env.PAGE||require('path').join(__dirname,'../out/gorge.html'))+'#test');await p.waitForFunction(()=>window.__g&&!document.getElementById('load'),null,{timeout:80000});
const[o,...T]=process.argv.slice(2).map(Number);for(const t of T){const R=await p.evaluate(async([o,t])=>{const g=__g,out=[];await g.jump(t,t>=25?9:9,0,o);const need=[1,3,5,8,11,14,17,20];let n=need.filter(a=>a<=t).length;if(t>=30)n=9;g.sites[o].s.thrill=n;
for(let v=0;v<3;v++){const ty=['knight','wizard','elf','dwarf','barb','rider'][(v*2+t)%6],s=g.show(o,v,ty),k=g.Y.s;let run=null;for(let q=0;q<s.ch.T;q+=.03){const p=s.ch.pos(q),c=s.ch.at(q);let hit=0;for(const y of[.6,1])if(g.solidAt(p.x*k,(p.y+y)*k,p.z*k+g.oz))hit++;if(hit===2&&!c.zone){if(!run)out.push(run=[q,q,(c.id||c.name||c.a)+' ',p.toArray().map(v=>+v.toFixed(1)).join(','),v+ty]);run[1]=q;run[5]=p.toArray().map(v=>+v.toFixed(1)).join(',')}else run=null}if(t>=25)break}
return out.filter(r=>r[1]-r[0]>.08).map(r=>`v${r[4]} ${r[2]}${r[0].toFixed(2)}-${r[1].toFixed(2)} @${r[3]} → ${r[5]}`)},[o,t]);console.log(o?'hold':'gorge',t,R.length?R.join(' | '):'clear')}
await b.close()})()
