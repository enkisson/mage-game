const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const jobs=process.argv.slice(2);const js=fs.readFileSync(path.join(__dirname,'out/b.js'),'utf8');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const j of jobs){const[out,qs]=j.split('::');const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
 await p.route('http://x.test/**',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><script>'+js.replace(/<\/script/g,'<\\/script')+'</script>'}));
 const t0=Date.now();await p.goto('http://x.test/?'+encodeURI(qs));await p.waitForFunction(()=>window.__done||window.__err,null,{timeout:1500000,polling:500});
 const e=await p.evaluate(()=>window.__err);if(e){console.log(out,e);continue}
 const d=await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'));fs.writeFileSync(path.join(__dirname,'out',out),Buffer.from(d.split(',')[1],'base64'));console.log(out,await p.evaluate(()=>window.__t),((Date.now()-t0)/1000).toFixed(1)+'s');await p.close()}
await b.close()})()
