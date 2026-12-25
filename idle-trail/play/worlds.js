// The three worlds: which places lie along the trail, which thrills there are and at which tier each can be bought.
// A thrill belongs to a place (leg). A place that is not the great obstacle appears once its first thrill is owned.
import {PLACES1} from './places1.js';import {PLACES2} from './places2.js';import {PLACES3} from './places3.js';
export const PLACE=Object.fromEntries([...PLACES1,...PLACES2,...PLACES3].map(p=>[p.id,p]));
export const MARK={gorge:0,hold:1,tree:2};
const T=(at,leg,name,does,opens=0)=>({at,leg,name,does,opens});
export const WORLDS=[
  {name:'River Gorge',short:'Gorge',mark:'gorge',order:['shore','mill','tower','mine','gorge','end'],title:'The gorge',thrills:[
    T(1,'gorge','Running leap','See {n} running leaps'),T(2,'mill','The Old Mill','Send {n} heroes down the log flume',1),T(3,'gorge','Big splash','Splash {n} adventurers'),T(5,'gorge','Outrun the collapse','Outrun the collapse {n} times'),
    T(6,'tower','The Fallen Watchtower','Ride the falling tower {n} times',1),T(8,'gorge','Eagle lift','Fly {n} heroes by eagle'),T(9,'mine','The Crystal Mine','Send {n} runaway mine carts',1),T(11,'gorge','Geyser launch','Launch {n} heroes off the geyser'),
    T(12,'mill','Over the falls','Send {n} barrels over the falls'),T(14,'gorge','Under the serpent','Ride the serpent {n} times'),T(16,'tower','The stone giant wakes','Have {n} heroes thrown by the giant'),T(17,'gorge','Scale the gate','Scale the gate {n} times'),
    T(19,'mine','Troll on the tracks','Smash through the troll {n} times'),T(20,'gorge','Leap of faith','Send {n} heroes down the zip line'),T(30,'gorge','Final boss: Old Fathom','Beat Old Fathom {n} times')]},
  {name:'Volcanic Badlands',short:'Badlands',mark:'hold',order:['shore','bones','lava','wargs','hold','end'],title:'The badlands',thrills:[
    T(1,'hold','Leap the campfire','Leap the fire {n} times'),T(2,'bones','Bone Canyon','Send {n} heroes through Bone Canyon',1),T(3,'hold','Storm of arrows','Dodge the arrows {n} times'),T(5,'hold','Under the war beast','Slide under the beast {n} times'),
    T(6,'lava','The Lava River','Surf the lava {n} times',1),T(8,'hold','Goblin bounce','Bounce off goblins {n} times'),T(9,'wargs','The Warg Camp','Ride {n} wargs out of camp',1),T(11,'hold','Catapult launch','Catapult {n} heroes'),
    T(12,'bones','The great worm','Outrun the great worm {n} times'),T(14,'hold','Troll toss','Get tossed by the troll {n} times'),T(16,'lava','The fire giant','Escape the fire giant {n} times'),T(17,'hold','Chased by explosions','Outrun the explosions {n} times'),
    T(19,'wargs','Powder wagon','Blow up {n} powder wagons'),T(20,'hold','Dodge the green fire','Dodge the green fire {n} times'),T(30,'hold','Final boss: Grumgar','Beat Grumgar {n} times')]},
  {name:'Glowing Forest',short:'Forest',mark:'tree',order:['shore','caps','moon','webs','tree','end'],title:'The forest',thrills:[
    T(1,'tree','Vine swing','Swing {n} heroes on the vine'),T(2,'caps','Mushroom Heights','Send {n} heroes up the mushrooms',1),T(3,'tree','Mushroom bounce','Bounce off the toadstools {n} times'),T(5,'tree','Race up the stair','Race up the stair {n} times'),
    T(6,'moon','The Moonwater','Cross the Moonwater {n} times',1),T(8,'tree','Treehouse leap','Leap through the treehouses {n} times'),T(9,'webs','The Spider Ruins','Get {n} heroes past the spiders',1),T(11,'tree','Carried by fireflies','Send {n} heroes up with the fireflies'),
    T(12,'caps','Ride the great moth','Ride the great moth {n} times'),T(14,'tree','Dive into the glowing pool','Dive into the pool {n} times'),T(16,'moon','The river dragon','Ride the river dragon {n} times'),T(17,'tree','Blown sky high','Blow {n} heroes sky high'),
    T(19,'webs','The spider queen','Slip past the spider queen {n} times'),T(20,'tree','Floating islands','Hop the floating islands {n} times'),T(30,'tree','Final boss: Umbra','Beat Umbra {n} times')]}];
export const BAND=[1,5,10,15,20,25],band=t=>BAND.filter(b=>b<=t).at(-1)||1;
// how far a place has grown when its world stands at tier t: the tier itself for the great obstacle, a level from 1 to 5 for the others
export const levelOf=(id,t)=>id in MARK?t:PLACE[id]?Math.max(1,PLACE[id].levels.filter(b=>b<=t).length):band(t);
// how many of a place's own thrills are owned
export const ownOf=(w,id,n)=>{let c=0;for(const q of WORLDS[w].thrills.slice(0,n))if(q.leg===id)c++;return c};
export const legsOf=(w,t,n)=>WORLDS[w].order.filter(id=>!PLACE[id]||ownOf(w,id,n)>0).map(id=>({id,l:levelOf(id,t),n:ownOf(w,id,n)}));
export const NEEDS=WORLDS.map(w=>w.thrills.map(t=>t.at));
