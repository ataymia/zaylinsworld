import assert from 'node:assert/strict';
import {policyFor,newPursuit,stepPursuit,chooseDispatchPoint,recordCrime} from '../src/runtime/RegionalPursuit.js';
const at={x:0,z:0};
for(let stars=1;stars<=5;stars++){
 const cfg=policyFor(stars),p=newPursuit();
 const step=(o={})=>stepPursuit(p,{stars,dt:.1,position:at,...o});
 for(let i=0;i<Math.floor(cfg.delay*10);i++)assert(!step({seen:true,contact:true,stopped:true}).arrest,'dispatch delay');
 let arrested=false;for(let i=0;i<Math.ceil(cfg.contact*10)+3;i++)if(step({seen:true,contact:true,stopped:true}).arrest)arrested=true;
 assert(arrested,'sustained contact arrests');
 Object.assign(p,newPursuit());
 for(let i=0;i<250;i++)assert(!step({seen:true,contact:true,stopped:false}).arrest,'moving car not arrested');
 let cleared=false;for(let i=0;i<Math.ceil(cfg.search*10)+3;i++)if(step().clearStar)cleared=true;assert(cleared,'search cooldown');
 Object.assign(p,newPursuit());for(let i=0;i<100;i++)step({seen:true,contact:false});assert.equal(p.phase,'pursuit');assert.equal(p.unseen,0);
 step({seen:true,position:{x:100,z:200}});assert.deepEqual(p.lastKnown,{x:100,z:200});
 step({position:{x:300,z:400}});assert.deepEqual(p.lastKnown,{x:100,z:200},'police cannot track unseen player');
}
const candidate=[{x:30,z:0},{x:140,z:0},{x:145,z:0},{x:160,z:0}];
assert.equal(chooseDispatchPoint(candidate,at,{visible:p=>p.x===140,occupied:p=>p.x===145}).x,160);
assert.equal(chooseDispatchPoint(candidate,at,{visible:()=>true}),null);
const state={wanted:0,heat:0};recordCrime(state,'reported-theft',{stars:2,position:at});assert.equal(state.wanted,2);assert.equal(state.crimeRecord.official[0].type,'reported-theft');recordCrime(state,'officer-assault',{stars:4});assert.equal(state.wanted,5);assert.equal(state.crimeSequence,2);
console.log('Regional police policy: dispatch, all five severity tiers, arrest contact, sight loss, incident ledger passed');
