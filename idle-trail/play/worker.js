import {build,backdrop} from './land.js';
import {pack,packTier,buffers} from './pack.js';
self.onmessage=({data:{id,a}})=>{const l=a==='far'?pack(backdrop(),{sky:false,chunk:false}):packTier(build(...a),a[0]?-1:1),occ=l.occ,gobs=l.gobs;delete l.occ;delete l.gobs;self.postMessage({id,l,occ,gobs},[...buffers(l),...(occ?[occ.d.buffer]:[])])};
