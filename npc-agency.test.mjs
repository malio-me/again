import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resolve,validate,view} from './engine.mjs';
import {ordinaryHuman} from './living-actor.mjs';
import {decode} from './cloud-adapter.mjs';
import {prepare,reconcile} from './bridge.mjs';
const relation=(trust=0)=>({trust,respect:0,affection:0,fear:0,resentment:0,loyalty:0,dependence:0,compatibility:0});
const goal=(id,intent,targetId,motive,extra={})=>({id,intent,targetId,motive,priority:0,repeat:false,done:false,...extra});
function setup(){
 const s=fixture();s.actors.a.living=ordinaryHuman('Player');s.actors.b={...structuredClone(s.actors.a),controller:'world',knowledge:['public-fact','private-fact'],living:ordinaryHuman('NPC'),agency:{personality:{ambition:90,diligence:30,caution:10,compassion:20,sociability:60},relationships:{a:relation(50)},goals:[goal('train','practice','stone','growth'),goal('recover','rest','bed','survival',{repeat:true})],memory:[],consents:[],shareable:['public-fact','unlearned'],carePolicy:'trusted'}};
 s.actors.b.living.health.hp=50;
 const target=(id,fields)=>s.targets[id]={location:'yard',progress:0,...fields};
 target('bed',{healthCare:{kind:'rest',hp:30,cost:0,seconds:10,uses:3}});
 target('clinic',{healthCare:{kind:'treat',patient:'b',hp:20,cost:2,seconds:5,uses:3,consentWindow:12,consentSeconds:2}});
 target('greet',{social:{npc:'b',kind:'greet',seconds:2}});
 for(const topic of ['public-fact','private-fact','unlearned'])target(topic,{social:{npc:'b',kind:'request-knowledge',topic,seconds:3}});
 return s;
}
const q=(s,intent,targetId,actorId='a')=>({requestId:`${actorId}-${s.revision}-${intent}`,campaignId:s.campaignId,expectedRevision:s.revision,actorId,intent,targetId,rulesVersion:s.rulesVersion});
const act=(s,intent,targetId,actor='a',principal='player')=>resolve(s,q(s,intent,targetId,actor),principal);
const turn=s=>act(s,'npc-turn','b','b','world');
const reject=(s,intent,target,reason,actor='a',principal='player')=>{const before=JSON.stringify(s),o=act(s,intent,target,actor,principal);assert.equal(o.result.reason,reason);assert.equal(o.state,s);assert.equal(JSON.stringify(s),before);};
test('independent priorities select different feasible actions in the same situation',()=>{
 const a=setup(),b=setup();b.actors.b.agency.personality.ambition=0;b.actors.b.agency.personality.caution=100;
 const x=turn(a),y=turn(b);assert.equal(x.result.npcAction.intent,'practice');assert.equal(y.result.npcAction.intent,'rest');assert.equal(x.state.time,6);assert.equal(y.state.time,10);assert.equal(x.state.actors.b.mana,90);assert.equal(y.state.actors.b.living.health.hp,80);assert.deepEqual(x.state.actors.a,a.actors.a);
});
test('NPC skips infeasible goals, remembers and completes feasible goals using native resolution',()=>{
 let s=setup();s.actors.b.mana=0;const a=turn(s);assert.equal(a.result.npcAction.intent,'rest');assert.equal(a.state.actors.b.agency.goals[0].done,false);s=a.state;s.actors.b.mana=100;s.actors.b.attribute=50;const b=turn(s);assert.equal(b.result.npcAction.intent,'practice');assert.equal(b.state.actors.b.agency.goals[0].done,true);assert.equal(b.state.actors.b.agency.memory.length,2);assert.equal(turn(b.state).result.npcAction.intent,'rest');
});
test('NPC cannot pursue knowledge-gated goals until it actually knows the prerequisite',()=>{
 let s=setup();s.actors.b.agency.goals[0].requiresKnowledge='invitation';assert.equal(turn(s).result.npcAction.intent,'rest');s.actors.b.knowledge.push('invitation');assert.equal(turn(s).result.npcAction.intent,'practice');
});
test('player and NPC controllers cannot prescribe autonomous actions or see private NPC state',()=>{
 const s=setup();reject(s,'npc-turn','b','unauthorized','b');reject(s,'practice','stone','npc-autonomous','b','world');reject(s,'npc-turn','stone','unsupported','b','world');assert.throws(()=>view(s,'b','player'),/unauthorized/);assert.equal(view(s,'a','player').agency,undefined);assert.equal(view(s,'b','world').agency,undefined);
});
test('no feasible goal means no time, RNG, resource or memory changes',()=>{const s=setup();s.actors.b.mana=0;s.targets.bed.healthCare.uses=0;reject(s,'npc-turn','b','no-feasible-goal','b','world');});
test('NPC turn survives cloud persistence and replays exactly once',()=>{
 const s=setup(),request=q(s,'npc-turn','b','b'),p=prepare({revision:'one',text:JSON.stringify(s)},request,'world');assert.equal(p.kind,'write');const n=decode(p.after,'disposable'),r=reconcile({text:p.after},request,'world');assert.deepEqual(r.npcAction,{intent:'practice',targetId:'stone'});assert.deepEqual(resolve(n,request,'world'),{state:n,result:r});assert.equal(n.actors.b.agency.memory.length,1);assert.equal(prepare({revision:'two',text:p.after},request,'world').kind,'result');assert.equal(resolve(n,{...request,targetId:'stone'},'world').result.reason,'conflict');
});
test('independent relationships produce different observable greetings without exposing scores',()=>{
 const s=setup(),cold=setup();cold.actors.b.agency.relationships.a.trust=-90;const a=act(s,'interact','greet'),b=act(cold,'interact','greet');assert.equal(a.result.social.outcome,'welcomed');assert.equal(b.result.social.outcome,'reserved');assert.equal(a.state.actors.b.agency.relationships.a.trust,51);assert.equal(b.state.actors.b.agency.relationships.a.trust,-90);assert.deepEqual(a.result.social,{npcId:'b',outcome:'welcomed'});assert.equal(act(a.state,'interact','greet').state.actors.b.agency.relationships.a.trust,51);assert.equal(a.state.rng,s.rng);
});
test('knowledge transfer requires actual known and shareable facts and willingness',()=>{
 let s=setup();for(const target of ['private-fact','unlearned']){const o=act(s,'interact',target);assert.equal(o.result.social.outcome,'declined');assert.equal(o.result.social.topic,undefined);assert.deepEqual(o.state.actors.a.knowledge,[]);s=o.state;}
 const o=act(s,'interact','public-fact');assert.equal(o.result.social.outcome,'shared');assert.deepEqual(o.state.actors.a.knowledge,['public-fact']);assert.deepEqual(o.state.actors.b.knowledge,s.actors.b.knowledge);s.actors.b.agency.relationships.a.trust=-50;assert.equal(act(s,'interact','public-fact').result.social.outcome,'declined');
});
test('NPC treatment requires explicit independently accepted consent and consumes it once',()=>{
 let s=setup();reject(s,'treat','clinic','patient-consent-required');const request=q(s,'request-care','clinic'),a=resolve(s,request,'player');assert.equal(a.result.social.outcome,'accepted');assert.equal(a.state.actors.b.living.health.hp,50);assert.equal(a.state.targets.clinic.healthCare.uses,3);assert.equal(a.state.actors.a.mana,100);s=decode(JSON.stringify(a.state),'disposable');assert.deepEqual(resolve(s,request,'player'),{state:s,result:a.result});const t=act(s,'treat','clinic');assert.equal(t.state.actors.b.living.health.hp,70);assert.equal(t.state.actors.a.mana,98);assert.equal(t.state.actors.b.agency.consents.length,0);assert.equal(t.state.actors.b.agency.relationships.a.trust,53);assert.equal(t.state.targets.clinic.healthCare.uses,2);assert.equal(t.state.time,7);reject(t.state,'treat','clinic','patient-consent-required');
});
test('NPC refusal persists without resources, health changes or forced consent',()=>{
 const s=setup();s.actors.b.agency.carePolicy='never';const o=act(s,'request-care','clinic');assert.equal(o.result.social.outcome,'declined');assert.equal(o.state.actors.b.agency.memory[0].outcome,'declined');assert.equal(o.state.actors.b.agency.consents.length,0);assert.equal(o.state.actors.a.mana,100);assert.equal(o.state.actors.b.living.health.hp,50);reject(o.state,'treat','clinic','patient-consent-required');
});
test('consent expires, is target/provider-specific and rechecks changed willingness',()=>{
 const s=act(setup(),'request-care','clinic').state;s.targets.second=structuredClone(s.targets.clinic);reject(s,'treat','second','patient-consent-required');s.actors.c=structuredClone(s.actors.a);reject(s,'treat','clinic','patient-consent-required','c');const withdrawn=structuredClone(s);withdrawn.actors.b.agency.carePolicy='never';reject(withdrawn,'treat','clinic','patient-consent-required');let later=s;for(let i=0;i<3;i++)later=act(later,'practice','stone').state;reject(later,'treat','clinic','patient-consent-required');
});
test('unresponsive or remote NPC cannot be made to consent or speak',()=>{const s=setup();s.actors.b.living.health.hp=0;reject(s,'request-care','clinic','patient-unresponsive');reject(s,'interact','greet','patient-unresponsive');s.actors.b.living.health.hp=50;s.actors.b.location='elsewhere';reject(s,'request-care','clinic','access');reject(s,'interact','greet','access');});
test('agency, social target and chronology validation reject inconsistent state',()=>{
 const s=setup();s.actors.b.controller='player';assert.throws(()=>validate(s),/NPC controller/);s.actors.b.controller='world';s.actors.b.agency.goals[0].targetId='missing';assert.throws(()=>validate(s),/NPC goal/);s.actors.b.agency.goals[0].targetId='stone';s.actors.b.agency.relationships.a.trust=101;assert.throws(()=>validate(s),/NPC relationship/);s.actors.b.agency.relationships.a.trust=50;s.targets.greet.social.npc='a';assert.throws(()=>validate(s),/social target/);s.targets.greet.social.npc='b';s.actors.b.agency.memory.push({revision:1,time:0,actorId:'a',targetId:'greet',intent:'interact',outcome:'welcomed'});assert.throws(()=>validate(s),/NPC memory/);
});
