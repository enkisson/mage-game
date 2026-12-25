// Bundles the game into one page: node build.mjs [output file]
import {build} from 'esbuild';import {readFileSync,writeFileSync,mkdirSync} from 'fs';import {dirname} from 'path';import {fileURLToPath} from 'url';
const D=dirname(fileURLToPath(import.meta.url)),out=process.argv[2]||D+'/../out/gorge.html',o={bundle:true,minify:true,write:false,format:'esm',target:'es2022',logLevel:'warning'};
const w=(await build({...o,format:'iife',entryPoints:[D+'/worker.js']})).outputFiles[0].text;
const plug={name:'worker',setup(b){b.onResolve({filter:/^worker:/},()=>({path:'w',namespace:'w'}));b.onLoad({filter:/.*/,namespace:'w'},()=>({contents:'export default '+JSON.stringify(w)}))}};
const js=(await build({...o,entryPoints:[D+'/main.js'],plugins:[plug]})).outputFiles[0].text.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
const font=(n,f)=>`@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${readFileSync(D+'/../node_modules/@fontsource/'+f).toString('base64')}) format("woff2")}`;
const css=font('GZ','grenze/files/grenze-latin-600-normal.woff2')+font('AS','alegreya-sans/files/alegreya-sans-latin-800-normal.woff2');
const h=readFileSync(D+'/index.html','utf8').replace('<!--ICON-->',()=>{const u='data:image/png;base64,'+readFileSync(D+'/icon.png','base64');return`<link rel="apple-touch-icon" href="${u}"><link rel="icon" href="${u}">`}).replace('url(TITLE)',()=>'url(data:image/jpeg;base64,'+readFileSync(D+'/title.jpg','base64')+')').replace('url(LOOKS)',()=>'url(data:image/jpeg;base64,'+readFileSync(D+'/looks.jpg','base64')+')').replace('/*FONTS*/',()=>css).replace('/*JS*/',()=>js);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,h);console.log(out,(h.length/1e6).toFixed(2)+' MB');
