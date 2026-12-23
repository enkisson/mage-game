import {build,backdrop,sea} from './land.js';
import {pack,buffers} from './pack.js';
self.onmessage=({data:{id,t}})=>{const l=t==='far'?pack(backdrop(),{sky:false,chunk:false}):t==='sea'?pack(sea(),{sky:false,chunk:false}):pack(build(t));const occ=l.occ;delete l.occ;self.postMessage({id,l,occ},[...buffers(l),...(occ?[occ.d.buffer]:[])])};
