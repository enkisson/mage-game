import {build,backdrop} from './land.js';
import {pack,packTier,buffers} from './pack.js';
self.onmessage=({data:{id,t}})=>{const l=t==='far'?pack(backdrop(),{sky:false,chunk:false}):packTier(build(t)),occ=l.occ;delete l.occ;self.postMessage({id,l,occ},[...buffers(l),...(occ?[occ.d.buffer]:[])])};
