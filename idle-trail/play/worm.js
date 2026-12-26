// A long body that follows a curve: the great worm of the canyon and the river dragon. One mesh for all its rings, and one for the head.
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
import {solidGeo} from './actors.js';
import {aim} from './route.js';
const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),sc=new THREE.Vector3(),b4=new THREE.Matrix4(),p0=V(),f0=V(),x0=V(),u0=V(),UP=V(0,1,0);
// n rings, gap apart along the curve (as a part of its length); r(k): how thick at k (0 head, 1 tail)
export function longBody({n,ring,head,mats,mk,grp,gap,r}){const M=new THREE.InstancedMesh(solidGeo(ring,11),mats.actor.solid,n);M.frustumCulled=false;for(let i=0;i<n;i++)M.setColorAt(i,new THREE.Color(1,1,1));M.count=0;M.castShadow=true;grp.add(M);const H=mk(head,12);H.visible=false;grp.add(H);
  return{H,M,hide(){M.count=0;H.visible=false},
    // h: where the head is on the curve. It may run past the end: what is beyond 0 and 1 is under the ground
    set(c,h,wob=0,rh=1){let k=0;for(let i=0;i<n;i++){const u=h-(i+1)*gap;if(u<=.002||u>=.998)continue;c.getPointAt(u,p0);c.getTangentAt(u,f0);x0.copy(UP).cross(f0).normalize();u0.copy(f0).cross(x0);if(wob)p0.addScaledVector(x0,wob*Math.sin(i*.7+h*20));const s=r(i/n)*rh;q4.setFromRotationMatrix(b4.makeBasis(x0,u0,f0));M.setMatrixAt(k++,m4.compose(p0,q4,sc.setScalar(s)))}M.count=k;if(k)M.instanceMatrix.needsUpdate=true;
      H.visible=h>.002&&h<.998;if(H.visible){c.getPointAt(h,p0);c.getTangentAt(h,f0);aim(H,p0,f0);H.scale.setScalar(rh)}}}}
