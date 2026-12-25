// Small targets with a gold reward, three at a time (s.goal is the one on show, s.wait the others). Pure functions, so they can be tested.
import {SITE,OPEN,MAX_TIER,MAX_THRILL,canThrill} from './economy.js';
const DO=[['See {n} running leaps','Splash {n} adventurers','Outrun the collapse {n} times','Fly {n} heroes by eagle','Launch {n} heroes off the geyser','Ride the serpent {n} times','Scale the gate {n} times','Send {n} heroes down the zip line','Beat Old Fathom {n} times'],
  ['Leap the fire {n} times','Dodge the arrows {n} times','Slide under the beast {n} times','Bounce off goblins {n} times','Catapult {n} heroes','Get tossed by the troll {n} times','Outrun the explosions {n} times','Dodge the green fire {n} times','Beat Grumgar {n} times'],
  ['Swing {n} heroes on the vine','Bounce off the toadstools {n} times','Race up the stair {n} times','Leap through the treehouses {n} times','Send {n} heroes up with the fireflies','Dive into the pool {n} times','Blow {n} heroes sky high','Hop the floating islands {n} times','Beat Umbra {n} times']];
const PLACE=['gorge','stronghold','giant tree'],FULL=['','goblin stronghold','giant tree'],hash=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
export const best=s=>Math.max(...s.o.map((o,i)=>o.tier?SITE[i].moments(o.tier,o.thrill):0));
// Everything that can be asked for right now
export function choices(s,n){const c=[],k=2+n%3;if(s.o.some(o=>o.tier===MAX_TIER)){const i=s.o.map(o=>o.tier).lastIndexOf(MAX_TIER),L=s.o[i].lv;c.push({k:'legend',i,need:(Math.floor(L/10)+1)*10,t:`Reach legend level {n} at the ${PLACE[i]}`})}
  s.o.forEach((o,i)=>{if(!o.tier)return;if(o.tier<MAX_TIER)c.push({k:'tier',i,need:Math.min(MAX_TIER,o.tier+(o.tier<8?2:1)),t:`Grow the ${PLACE[i]} to tier {n}`});for(let h=0;h<o.thrill;h++)c.push({k:'do',i,h,need:k,t:DO[i][h]});if(o.thrill<MAX_THRILL&&canThrill(o))c.push({k:'thrill',i,need:o.thrill+1,t:`Own {n} thrills at the ${PLACE[i]}`})});
  const b=best(s);if(b<8&&s.o.some(o=>o.tier&&canThrill(o)))c.push({k:'chain',need:b+1,t:'Reach a x{n} chain'});
  c.push({k:'cheer',need:4+n%4,t:'Tap {n} adventurers to cheer them on'});if(n>1)c.push({k:'ride',need:1+n%2,t:n%2?'Ride along for {n} crossings':'Ride along for a crossing'});if(n>3)c.push({k:'gold',need:1,t:'Catch a golden adventurer'});if(n>3)c.push({k:'perfect',need:1+n%3,t:n%3?'Land {n} perfect taps on a ride':'Land a perfect tap on a ride'});if(n>5&&(s.o[2]?.tier||s.o[0].thrill>3))c.push({k:'grip',need:1+n%2,t:n%2?'Hold on to the end of {n} swings or glides':'Hold on to the end of a swing or a glide'});c.push({k:'chest',need:k,t:'Send {n} heroes to the treasure'});return c}
const FIRST=[{k:'tier',i:0,need:2,t:'Grow the gorge to tier {n}'},{k:'cheer',need:3,t:'Tap {n} adventurers to cheer them on'},{k:'thrill',i:0,need:1,t:'Buy your first thrill'},{k:'ride',need:1,t:'Ride along with an adventurer'}];
export const all=s=>[s.goal,...(s.wait||[])].filter(Boolean);
// old: the goal just finished, so the same kind does not come straight back
export function next(s,n,old=null){const g=FIRST[n];if(g&&!done(s,{...g,have:0})&&!all(s).some(q=>q.k===g.k))return{...g,n,have:0};const c0=s.o.findIndex(o=>!o.tier);if(c0>0&&s.o[c0-1].tier>=OPEN[c0].tier-2&&!all(s).some(g=>g.k==='open'))return{k:'open',i:c0,need:1,t:'Open the '+FULL[c0],n,have:0};const id=q=>q.k==='ride'||q.k==='perfect'||q.k==='grip'||q.k==='chest'?'r':q.k+':'+(q.h??''),held=[old,...all(s)].filter(Boolean).map(id),c=choices(s,n).filter(q=>!held.includes(id(q)));return{...c[Math.floor(hash(n)*c.length)],n,have:0}}
export const have=(s,g)=>g.k==='tier'?s.o[g.i].tier:g.k==='thrill'?s.o[g.i].thrill:g.k==='open'?+(s.o[g.i||1].tier>0):g.k==='legend'?s.o[g.i].lv:g.have;
export const done=(s,g)=>have(s,g)>=g.need;
export const text=g=>g.t.replace('{n}',g.need);
// something happened: counts it if the goal asks for it
export const hit=(s,k,o)=>all(s).map(g=>one(s,g,k,o)).some(Boolean);
// the three goals are kept filled, and a finished one comes to the front
export function fill(s){if(!s.goal)s.goal=s.wait?.shift()||next(s,s.goals||0);s.wait??=[];while(s.wait.length<2)s.wait.push(next(s,(s.goals||0)+1+s.wait.length));if(!done(s,s.goal)){const i=s.wait.findIndex(g=>done(s,g));if(i>=0)[s.goal,s.wait[i]]=[s.wait[i],s.goal]}}
export const turn=s=>{s.wait.push(s.goal);s.goal=s.wait.shift()};
function one(s,g,k,o={}){if(g.k!==k||g.i!==undefined&&g.i!==o.i||g.h!==undefined&&!(s.o[g.i].thrill>g.h))return false;g.have=k==='chain'?Math.max(g.have,o.n):Math.min(g.need,g.have+1);return true}
export const big=g=>g?.n>5&&g.n%5===4; // every fifth goal is a treasure goal: four times the gold
const GIFT=[80,150,300,500];export const reward=(rate,g)=>GIFT[g?.n]??Math.max(400,Math.round(rate*(big(g)?60:15)*(g?.n<16?.55:1)));
export const okGoal=g=>!!g&&typeof g.t==='string'&&Number.isFinite(g.need)&&Number.isFinite(g.have)&&(g.i===undefined||[0,1,2].includes(g.i));
