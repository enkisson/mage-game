// The three worlds. Each has five paths to upgrade: the land itself (road, harbour, scenery, treasure) and four obstacles, each with tiers and thrills of its own.
// One obstacle is there from the start; the other three open for gold once it has reached a certain tier.
import {ACTS,actProps} from './acts.js';import {setActs} from './route.js';import {PLACES1} from './places1.js';import {PLACES2} from './places2.js';import {PLACES3} from './places3.js';
export const PLACE=Object.fromEntries([...PLACES1,...PLACES2,...PLACES3].map(p=>[p.id,p]));
setActs(ACTS);export {actProps};
export const MARK={gorge:0,hold:1,tree:2};
const T=(at,name,does)=>({at,name,does}),G=(leg,L)=>L.map(q=>({...q,leg}));
const world=(o,great,spots)=>({...o,thrills:G(o.mark,great),spots:Object.fromEntries(Object.entries(spots).map(([id,[at,thrills]])=>[id,{at,thrills:G(id,thrills)}]))});
// spots: the tier the first obstacle has to reach before this one can open, and its thrills
export const WORLDS=[
  world({name:'River Gorge',short:'Gorge',mark:'gorge',main:'Gorge Bridge',order:['shore','mill','tower','mine','gorge','end'],title:'The gorge',
    land:[[1,'Footpath'],[5,'Fishing village'],[10,'Paved road'],[15,'Market harbour'],[20,'Royal road'],[25,'Harbour city'],[30,'Golden coast']]},[
    T(1,'Running leap','See {n} running leaps'),T(3,'Big splash','Splash {n} adventurers'),T(5,'Outrun the collapse','Outrun the collapse {n} times'),T(8,'Eagle lift','Fly {n} heroes by eagle'),T(11,'Geyser launch','Launch {n} heroes off the geyser'),
    T(14,'Under the serpent','Ride the serpent {n} times'),T(17,'Scale the gate','Scale the gate {n} times'),T(20,'Leap of faith','Send {n} heroes down the zip line'),T(30,'Final boss: Old Fathom','Beat Old Fathom {n} times')],{
    mill:[2,[T(3,'Haystack launch','Launch {n} heroes off the haystack'),T(7,'Harvest fireworks','Send {n} heroes through the fireworks'),T(12,'Over the falls','Send {n} barrels over the falls'),T(16,'The great kite','Fly {n} heroes on the great kite'),T(21,'The scarecrow wakes','Beat the scarecrow {n} times'),T(24,'Dive from the clouds','Dive from the sky {n} times'),T(27,'Farmyard throw','Throw {n} heroes over the mill')]],
    tower:[5,[T(3,'Catapult start','Fire {n} heroes from the catapult'),T(7,'Signal rockets','Set off the signal rockets {n} times'),T(12,'The stone giant wakes','Have {n} heroes thrown by the giant'),T(16,'The winged horse','Fly {n} heroes on the winged horse'),T(21,'The empty armour','Beat the empty armour {n} times'),T(24,'Sky hammer','Dive from the sky {n} times'),T(27,'Shield launch','Launch {n} heroes off the shield')]],
    mine:[9,[T(3,'Rocket barrel','Fire off {n} heroes on the rocket barrel'),T(7,'Crystal burst','Burst the crystals {n} times'),T(12,'Troll on the tracks','Smash through the troll {n} times'),T(16,'Flight of the bat','Fly {n} heroes on the giant bat'),T(21,'The crystal golem','Beat the crystal golem {n} times'),T(24,'Meteor hero','Dive from the sky {n} times'),T(27,'Pickaxe partners','Watch {n} pickaxe partners')]]}),
  world({name:'Volcanic Badlands',short:'Badlands',mark:'hold',main:'Goblin Stronghold',order:['shore','bones','lava','wargs','hold','end'],title:'The badlands',
    land:[[1,'Dusty track'],[5,'Goblin trading post'],[10,'Obsidian road'],[15,'Iron harbour'],[20,'Road of fire'],[25,'Black port'],[30,'Dragon coast']]},[
    T(1,'Leap the campfire','Leap the fire {n} times'),T(3,'Storm of arrows','Dodge the arrows {n} times'),T(5,'Under the war beast','Slide under the beast {n} times'),T(8,'Goblin bounce','Bounce off goblins {n} times'),T(11,'Catapult launch','Catapult {n} heroes'),
    T(14,'Troll toss','Get tossed by the troll {n} times'),T(17,'Chased by explosions','Outrun the explosions {n} times'),T(20,'Dodge the green fire','Dodge the green fire {n} times'),T(30,'Final boss: Grumgar','Beat Grumgar {n} times')],{
    bones:[2,[T(3,'Slide down a rib','Slide {n} heroes down a rib'),T(6,'Swinging cages','Ride the swinging cages {n} times'),T(10,'The falling bridge','Cross the falling bridge {n} times'),T(14,'The great worm','Ride the great worm {n} times'),T(19,'Goblin rooftops','Run over the rooftops {n} times'),T(26,'The bones wake','Wake the giant’s bones {n} times')]],
    lava:[5,[T(3,'Steam vent','Blow {n} heroes sky high'),T(7,'Shower of sparks','Set off the shower of sparks {n} times'),T(12,'The fire giant','Escape the fire giant {n} times'),T(16,'Wings of fire','Fly {n} heroes on the firebird'),T(21,'The fire worm','Beat the fire worm {n} times'),T(24,'Comet dive','Dive from the sky {n} times'),T(27,'Leap of two','See {n} leaps of two')]],
    wargs:[9,[T(3,'War drum bounce','Bounce {n} heroes off the war drum'),T(7,'Stolen rockets','Set off the stolen rockets {n} times'),T(12,'Powder wagon','Blow up {n} powder wagons'),T(16,'The goblin flyer','Fly {n} heroes in the goblin flyer'),T(21,'The pack leader','Beat the pack leader {n} times'),T(24,'Thunder landing','Dive from the sky {n} times'),T(27,'Double trouble','Cause double trouble {n} times')]]}),
  world({name:'Glowing Forest',short:'Forest',mark:'tree',main:'Giant Tree',order:['shore','caps','moon','webs','tree','end'],title:'The forest',
    land:[[1,'Mossy path'],[5,'Lantern village'],[10,'Elven road'],[15,'Moonlit harbour'],[20,'Crystal road'],[25,'Elven haven'],[30,'Shore of stars']]},[
    T(1,'Vine swing','Swing {n} heroes on the vine'),T(3,'Mushroom bounce','Bounce off the toadstools {n} times'),T(5,'Race up the stair','Race up the stair {n} times'),T(8,'Treehouse leap','Leap through the treehouses {n} times'),T(11,'Carried by fireflies','Send {n} heroes up with the fireflies'),
    T(14,'Dive into the glowing pool','Dive into the pool {n} times'),T(17,'Blown sky high','Blow {n} heroes sky high'),T(20,'Floating islands','Hop the floating islands {n} times'),T(30,'Final boss: Umbra','Beat Umbra {n} times')],{
    caps:[2,[T(3,'Toadstool launch','Launch {n} heroes off the toadstool'),T(7,'Burst of spores','Set off the spores {n} times'),T(12,'Ride the great moth','Ride the great moth {n} times'),T(16,'The giant ladybird','Fly {n} heroes on the giant ladybird'),T(21,'The snapping flower','Beat the snapping flower {n} times'),T(24,'Falling star','Dive from the sky {n} times'),T(27,'Hand in hand','See {n} heroes fly hand in hand')]],
    moon:[5,[T(3,'Water jet','Send {n} heroes up the water jet'),T(7,'Dance of lights','Set off the lights {n} times'),T(12,'The river dragon','Ride the river dragon {n} times'),T(16,'The sky whale','Fly {n} heroes on the sky whale'),T(21,'The great crab','Beat the great crab {n} times'),T(24,'Moon dive','Dive from the sky {n} times'),T(27,'Twin splash','Make {n} twin splashes')]],
    webs:[9,[T(3,'Silk slingshot','Sling {n} heroes into the air'),T(7,'Firefly fireworks','Set off the fireflies {n} times'),T(12,'The spider queen','Slip past the spider queen {n} times'),T(16,'The great owl','Fly {n} heroes on the great owl'),T(21,'The stone guardian','Beat the stone guardian {n} times'),T(24,'Silver comet','Dive from the sky {n} times'),T(27,'Moonlit duet','See {n} moonlit duets')]]})];
export const BAND=[1,5,10,15,20,25,30],band=t=>BAND.filter(b=>b<=t).at(-1)||1;
// the five paths of a world in the order they lie along the trail, the land first
export const PATHS=WORLDS.map(W=>['land',...W.order.slice(1,-1)]);
export const thrillsOf=(w,id)=>id==='land'?[]:id===WORLDS[w].mark?WORLDS[w].thrills:WORLDS[w].spots[id].thrills;
export const nameOf=(w,id)=>id==='land'?WORLDS[w].name:id===WORLDS[w].mark?WORLDS[w].main:PLACE[id].name;
// how one path stands in a save. o: the save of its world. The first obstacle's own tier sits on o itself.
export const partOf=(o,w,id)=>id===WORLDS[w].mark?o:o.p[id];
// how far a place has grown at its tier t: a look from 1 to 5. The great obstacles go by the tier itself
export const levelOf=(id,t)=>PLACE[id]?Math.max(1,PLACE[id].levels.filter(b=>b<=t).length):t;
// what stands along the trail. l: how far that stretch has grown, g: how far the land around it has
export const legsOf=(w,o)=>{const L=o.p.land.tier,g=band(L);return WORLDS[w].order.map(id=>id==='shore'||id==='end'?{id,l:L,g:L}:{id,l:partOf(o,w,id).tier,g}).filter(q=>q.l>0)};
// the way through a place with n of its thrills. Those with no route of their own share one: a launch on the way in, fireworks on the way out, and then the big one
export const clipOf=(id,t,n,Y,v)=>{const p=PLACE[id],l=levelOf(id,t);if(p.own)return p.clip(t,n,Y,v);const N=thrillsOf(Y.w,id).map((q,i)=>n>i&&q.name);Y.ex={id,in:N[0],out:N[1],tour:N[3],beast:N[4],dive:N[5],duo:N[6]};// with all four of the big extras bought, each kind of hero leaves out one of the older three
 if(N[6])Y.ex[['tour','beast','dive'][(v||0)%3]]=null;const c=p.clip(l,n>2?2:1,Y,v);Y.ex=null;return c};
