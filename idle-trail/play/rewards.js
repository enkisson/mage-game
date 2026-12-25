// At tiers 5, 10, 15, 20 and 25 of every obstacle the player chooses one of two lasting rewards. A flag for each goes up beside the trail.
// k: what it changes (v: by how much). gold: all gold; tap: gold from taps on rides; slip: missed rings a trip that cost no streak; aim: wider perfect window; star: golden heroes come sooner; night: gold earned while away; cheer: gold for cheering
const K={gold:['#ffcf4d','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4l1.500 3.200 3.500.5-2.500 2.400.6 3.400L12 14.900 8.900 16.500l.6-3.400L7 10.700l3.500-.5z'],tap:['#d8503c','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'],slip:['#4fae6a','M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z'],aim:['#4f8fe0','M11 2h2v4h-2zM11 18h2v4h-2zM2 11h4v2H2zM18 11h4v2h-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],star:['#f08a2c','M3 18l-1-11 5.500 4L12 4l4.500 7L22 7l-1 11z'],night:['#7a6ad8','M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z'],cheer:['#e07ab8','M3 10v4h4l8 5V5L7 10zM18 8a5 5 0 0 1 0 8z']};
const r=(k,v,name,text)=>({k,v,name,text,color:K[k][0],icon:K[k][1]});
export const EVERY=5,PICKS=[
  [[r('gold',.04,'Toll booth','All gold +4%'),r('tap',.15,'Rope makers','Taps on rides pay +15%')],
   [r('slip',1,'Lucky horseshoe','One missed ring each trip keeps your streak'),r('star',.25,'Golden beacon','Golden heroes come 25% sooner')],
   [r('gold',.05,'Market day','All gold +5%'),r('tap',.2,'Royal banners','Taps on rides pay +20%')],
   [r('night',.25,'Night ferry','+25% gold while you are away'),r('aim',.12,'Castle archers','Perfect is 12% easier to hit')],
   [r('gold',.08,'Blessing of the giants','All gold +8%'),r('tap',.3,'Serpent scales','Taps on rides pay +30%')]],
  [[r('gold',.05,'Goblin smugglers','All gold +5%'),r('cheer',2,'War drums','Cheering pays three times as much')],
   [r('tap',.2,'Spiked boots','Taps on rides pay +20%'),r('night',.25,'Torch patrol','+25% gold while you are away')],
   [r('gold',.06,'Plundered wagons','All gold +6%'),r('slip',1,'Troll friend','One more missed ring each trip keeps your streak')],
   [r('aim',.12,'Goblin spyglass','Perfect is 12% easier to hit'),r('star',.25,'Golden bait','Golden heroes come 25% sooner')],
   [r('gold',.08,'Dungeon vault','All gold +8%'),r('tap',.3,'Dragon powder','Taps on rides pay +30%')]],
  [[r('gold',.05,'Honey trade','All gold +5%'),r('tap',.2,'Springy moss','Taps on rides pay +20%')],
   [r('night',.25,'Firefly lamps','+25% gold while you are away'),r('cheer',2,'Songbirds','Cheering pays three times as much')],
   [r('slip',1,'Falling feather','One more missed ring each trip keeps your streak'),r('gold',.06,'Amber hoard','All gold +6%')],
   [r('star',.25,'Golden acorns','Golden heroes come 25% sooner'),r('aim',.12,'Elven sight','Perfect is 12% easier to hit')],
   [r('gold',.1,'Starlight harvest','All gold +10%'),r('tap',.3,'Wind of the elder tree','Taps on rides pay +30%')]]];
const got=o=>Array.isArray(o?.pk)?o.pk:[];
export const due=s=>s.o.findIndex(o=>o.tier&&got(o).length<Math.min(5,Math.floor(o.tier/EVERY))); // the first obstacle that still has a choice to make
export const dueAt=(o,i)=>got(o).length<Math.min(5,Math.floor(o.tier/EVERY))?PICKS[i][got(o).length]:null;
export const taken=(o,i)=>got(o).map((c,n)=>PICKS[i][n][c]);
export const sum=(s,k)=>s.o.reduce((a,o,i)=>a+(o.tier?taken(o,i).reduce((b,q)=>b+(q.k===k?q.v:0),0):0),0);
export const tidy=s=>{for(const o of s.o)o.pk=got(o).slice(0,Math.min(5,Math.floor(o.tier/EVERY))).map(c=>c===1?1:0);return s};
export const totals=s=>Object.fromEntries(Object.keys(K).map(k=>[k,sum(s,k)]));
