// Small targets with a gold reward, three at a time (s.goal is the one on show, s.wait the others). Pure functions, so they can be tested.
import {OPEN,MAX_TIER,canThrill,canOpen,tiers} from './economy.js';
import {WORLDS,PATHS,partOf,thrillsOf,nameOf} from './worlds.js';
const PLACE=['gorge','badlands','forest'],hash=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
const the=(w,id)=>id==='land'?PLACE[w]:nameOf(w,id).replace(/^The /,'');
// Everything that can be asked for right now, in the world on show
export function choices(s,n){const c=[],k=2+n%2,i=s.w,o=s.o[i];if(o.tier===MAX_TIER)c.push({k:'legend',i,need:(Math.floor(o.lv/10)+1)*10,t:`Reach legend level {n} at the ${the(i,WORLDS[i].mark)}`});
  let all=0;for(const id of PATHS[i]){const q=partOf(o,i,id),T=thrillsOf(i,id);if(!q.tier){if(canOpen(o,i,id))c.push({k:'place',i,id,need:1,t:`Open the ${the(i,id)}`});continue}if(q.tier<MAX_TIER)c.push({k:'tier',i,id,need:Math.min(MAX_TIER,q.tier+(q.tier<8?2:1)),t:`Grow the ${the(i,id)} to tier {n}`});for(let h=0;h<q.thrill;h++,all++)c.push({k:'do',i,id,h,need:k,t:T[h].does});if(canThrill(o,i,id))c.push({k:'thrill',i,id,need:q.thrill+1,t:`Add a thrill to the ${the(i,id)}`})}
  c.push({k:'chain',need:Math.min(24,Math.max(3,all+1)),t:'See {n} stunts in a row'});
  c.push({k:'cheer',need:4+n%4,t:'Tap {n} adventurers to cheer them on'});if(n>1)c.push({k:'ride',need:1+n%2,t:n%2?'Ride along through {n} obstacles':'Ride along through an obstacle'});if(n>2)c.push({k:'thief',need:1+n%2,t:n%2?'Catch {n} goblin thieves':'Catch a goblin thief'});if(n>3)c.push({k:'gold',need:1,t:'Catch a golden adventurer'});if(n>3)c.push({k:'perfect',need:1+n%3,t:n%3?'Land {n} perfect taps on a ride':'Land a perfect tap on a ride'});if(n>5&&(s.o[1].tier||all>4))c.push({k:'grip',need:1+n%2,t:n%2?'Hold on to the end of {n} swings or glides':'Hold on to the end of a swing or a glide'});if(n>4&&all>3)c.push({k:'quest',need:1,t:'Ride one whole quest, ship to eagle'});c.push({k:'chest',need:k,t:'Send {n} heroes to the treasure'});return c}
const FIRST=[{k:'tier',i:0,id:'gorge',need:2,t:'Grow the bridge to tier {n}'},{k:'cheer',need:3,t:'Tap {n} adventurers to cheer them on'},{k:'thrill',i:0,id:'gorge',need:1,t:'Buy your first thrill'},{k:'ride',need:1,t:'Ride along with an adventurer'}];
const BUILD=['tier','thrill','place','open','legend'];
export const all=s=>[s.goal,...(s.wait||[])].filter(Boolean);
// old: the goal just finished, so the same kind does not come straight back
export function next(s,n,old=null){const g=FIRST[n];if(g&&!done(s,{...g,have:0})&&!all(s).some(q=>q.k===g.k))return{...g,n,have:0};const c0=s.o.findIndex(o=>!o.tier);if(c0>0&&tiers(s.o[c0-1],c0-1)>=OPEN[c0].tiers-6&&!all(s).some(g=>g.k==='open'))return{k:'open',i:c0,need:1,t:'Discover the '+WORLDS[c0].name,n,have:0};const id=q=>q.k==='ride'||q.k==='perfect'||q.k==='grip'||q.k==='chest'||q.k==='quest'?'r':q.k+':'+(q.id??'')+(q.h??''),held=[old,...all(s)].filter(Boolean).map(id),c1=choices(s,n).filter(q=>!held.includes(id(q))),made=c1.filter(q=>BUILD.includes(q.k)),c=made.length&&!all(s).some(q=>BUILD.includes(q.k))?made:c1; /* one of the three is always something to build */return{...c[Math.floor(hash(n)*c.length)],n,have:0}}
export const have=(s,g)=>g.k==='tier'?partOf(s.o[g.i],g.i,g.id).tier:g.k==='thrill'?partOf(s.o[g.i],g.i,g.id).thrill:g.k==='place'?+(partOf(s.o[g.i],g.i,g.id).tier>0):g.k==='open'?+(s.o[g.i||1].tier>0):g.k==='legend'?s.o[g.i].lv:g.have;
export const done=(s,g)=>have(s,g)>=g.need;
export const text=g=>g.t.replace('{n}',g.need);
// something happened: counts it if the goal asks for it
export const hit=(s,k,o)=>all(s).map(g=>one(s,g,k,o)).some(Boolean);
// the three goals are kept filled, and a finished one comes to the front
export function fill(s){if(!s.goal)s.goal=s.wait?.shift()||next(s,s.goals||0);s.wait??=[];while(s.wait.length<2)s.wait.push(next(s,(s.goals||0)+1+s.wait.length));if(!done(s,s.goal)){const i=s.wait.findIndex(g=>done(s,g));if(i>=0)[s.goal,s.wait[i]]=[s.wait[i],s.goal]}}
export const turn=s=>{s.wait.push(s.goal);s.goal=s.wait.shift()};
function one(s,g,k,o={}){if(g.k!==k||g.id!==undefined&&g.id!==o.leg||g.i!==undefined&&g.i!==o.i||g.h!==undefined&&!(partOf(s.o[g.i],g.i,g.id).thrill>g.h))return false;g.have=k==='chain'?Math.max(g.have,o.n):Math.min(g.need,g.have+1);return true}
export const big=g=>g?.n>5&&g.n%5===4; // every fifth goal is a treasure goal: four times the gold
const GIFT=[40,70,120,160];export const reward=(rate,g)=>GIFT[g?.n]??Math.max(200,Math.round(rate*(big(g)?60:15)*(g?.n<16?.55:1)));
export const okGoal=g=>!!g&&typeof g.t==='string'&&Number.isFinite(g.need)&&Number.isFinite(g.have)&&(g.i===undefined||[0,1,2].includes(g.i))&&(g.k==='open'||g.k==='legend'||g.i===undefined||PATHS[g.i].includes(g.id));
