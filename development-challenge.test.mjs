import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resolve,validate,view} from './engine.mjs';
import {ordinaryHuman} from './living-actor.mjs';
import {decode} from './cloud-adapter.mjs';
import {prepare,reconcile} from './bridge.mjs';
const law='guided-practice-v1',discipline='craft',capability='precision';
function setup(profile='A'){
 const s=fixture();s.actors.a.living={...ordinaryHuman('Test'),development:{ancestry:{lineages:['line']},constitutions:[{id:'trait',nativeLaw:law,origin:'inherited',lineage:'line',expression:'dormant'}],potential:[{group:'g',disciplines:[discipline],profile}]}};
 s.targets.stone.nativePractice={law,discipline,capability,minimumCP:0,baseCP:2,rewardLimit:3};
 const challenge={law,discipline,capability,minimumCP:6,cost:3,seconds:10,dc:5};
 s.targets.exam={location:'yard',progress:0,nativeChallenge:{...challenge,kind:'demonstrate'}};
 s.targets.altar={location:'yard',progress:0,nativeChallenge:{...challenge,kind:'awaken',constitution:'trait'}};
 s.targets.advanced={location:'yard',progress:0,nativePractice:{law,discipline,capability:'refinement',minimumCP:0,baseCP:2,requiredCapability:capability,requiredConstitution:'trait'}};
 return s;
}
const request=(s,intent,targetId,actorId='a')=>({requestId:`${actorId}-${s.revision}-${intent}`,campaignId:s.campaignId,expectedRevision:s.revision,actorId,intent,targetId,rulesVersion:s.rulesVersion});
const act=(s,intent,target,actor='a',principal='player')=>resolve(s,request(s,intent,target,actor),principal);
function trained(s=setup()){const o=act(s,'practice','stone');assert.equal(o.result.development.cpDelta,6);return o.state;}
function proven(s=trained()){return act(s,'demonstrate','exam').state;}
function rejection(s,intent,target,reason){const before=JSON.stringify(s),o=act(s,intent,target);assert.equal(o.result.reason,reason);assert.equal(o.state,s);assert.equal(JSON.stringify(s),before);}
test('CP, demonstration and constitution awakening form a persistent capability trajectory',()=>{
 const s=setup();rejection(s,'demonstrate','exam','capability');rejection(s,'awaken','altar','capability');rejection(s,'practice','advanced','capability');
 const p=trained(s);rejection(p,'awaken','altar','capability');rejection(p,'practice','advanced','capability');
 const d=act(p,'demonstrate','exam');assert.equal(d.result.resolution,'certain');assert.equal(d.result.roll,null);assert.equal(d.state.rng,p.rng);assert.equal(d.state.time,p.time+10);assert.equal(d.state.actors.a.mana,p.actors.a.mana-3);
 rejection(d.state,'demonstrate','exam','already-demonstrated');rejection(d.state,'practice','advanced','capability');
 const q=request(d.state,'awaken','altar'),a=resolve(d.state,q,'player');assert.equal(a.result.development.constitution,'trait');assert.equal(a.state.actors.a.living.development.constitutions[0].expression,'expressed');
 const n=decode(JSON.stringify(a.state),'disposable');assert.deepEqual(resolve(n,q,'player'),{state:n,result:a.result});rejection(n,'awaken','altar','capability');
 const v=view(n,'a','player').living;assert.equal(v.development,undefined);assert.equal(v.practiceRewards,undefined);assert.equal(v.evidence.length,2);assert.equal(v.competence[0].cp,6);v.evidence[0].capability='fake';assert.equal(n.actors.a.living.evidence[0].capability,capability);
 const advanced=act(n,'practice','advanced');assert.equal(advanced.result.status,'committed');validate(advanced.state);
});
test('actor-specific evidence and potential yield independent feasible paths',()=>{
 let s=setup();const b=setup('F').actors.a;s.actors.b={...b,controller:'other'};
 s=act(s,'practice','stone').state;s=act(s,'demonstrate','exam').state;s=act(s,'awaken','altar').state;
 assert.equal(act(s,'practice','stone','b','player').result.reason,'unauthorized');
 const low=act(s,'practice','stone','b','other');assert.equal(low.result.development.cpDelta,2);assert.equal(low.state.actors.b.living.development.constitutions[0].expression,'dormant');assert.equal(act(low.state,'demonstrate','exam','b','other').result.reason,'capability');
});
test('same-name capability in an unrelated discipline is not native proof',()=>{
 const s=proven();s.targets.altar.nativeChallenge.discipline='other';s.actors.a.living.competence.push({discipline:'other',capability,cp:100});rejection(s,'awaken','altar','capability');
});
test('practice rewards are actor-specific and bounded, with exact replay',()=>{
 let s=setup();s.targets.stone.nativePractice.rewardLimit=1;const q=request(s,'practice','stone'),p=resolve(s,q,'player');s=decode(JSON.stringify(p.state),'disposable');assert.deepEqual(resolve(s,q,'player').result,p.result);rejection(s,'practice','stone','practice-exhausted');
 s.targets.other=structuredClone(s.targets.stone);assert.equal(act(s,'practice','other').result.status,'committed');
});
test('failed uncertain proof consumes configured cost and time, without granting evidence',()=>{
 const s=trained();s.actors.a.attribute=10;s.actors.a.proficiency=0;s.targets.exam.nativeChallenge.dc=20;const q=request(s,'demonstrate','exam'),o=resolve(s,q,'player');assert.equal(o.result.status,'committed');assert.equal(o.result.success,false);assert.notEqual(o.state.rng,s.rng);assert.equal(o.state.actors.a.mana,s.actors.a.mana-3);assert.equal(o.state.time,s.time+10);assert.equal(o.state.actors.a.living.evidence,undefined);assert.deepEqual(resolve(o.state,q,'player'),o);
});
test('impossible challenge and incapable or exhausted actors do not spend time or RNG',()=>{
 const s=trained();s.targets.exam.nativeChallenge.dc=100;rejection(s,'demonstrate','exam','capability');s.actors.a.mana=0;rejection(s,'demonstrate','exam','resource');s.actors.a.living.health.hp=0;rejection(s,'practice','stone','incapacitated');delete s.targets.stone.nativePractice;rejection(s,'practice','stone','incapacitated');
});
test('wrong target action and invalid challenge definitions are rejected',()=>{
 const s=trained();rejection(s,'awaken','exam','unsupported');rejection(s,'practice','exam','unsupported');s.targets.exam.nativeChallenge.prerequisites=[capability];assert.throws(()=>validate(s),/self-dependent/);delete s.targets.exam.nativeChallenge.prerequisites;s.targets.altar.nativeChallenge.requiredConstitution='trait';assert.throws(()=>validate(s),/constitution/);
});
test('prerequisite evidence, not arbitrary CP, gates related demonstrations',()=>{
 const s=trained();s.targets.exam.nativeChallenge.prerequisites=['fundamentals'];s.actors.a.living.competence.push({discipline,capability:'fundamentals',cp:100});rejection(s,'demonstrate','exam','capability');s.targets.basics={location:'yard',progress:0,nativeChallenge:{...s.targets.exam.nativeChallenge,capability:'fundamentals',prerequisites:[]}};const p=act(s,'demonstrate','basics').state;assert.equal(act(p,'demonstrate','exam').result.status,'committed');
});
test('zero-cost certain challenge persists through cloud bridge and reconciles exactly once',()=>{
 const s=proven();s.targets.altar.nativeChallenge.cost=0;const q=request(s,'awaken','altar'),p=prepare({revision:'provider-1',text:JSON.stringify(s)},q,'player');assert.equal(p.kind,'write');const n=decode(p.after,'disposable');assert.equal(n.actors.a.mana,s.actors.a.mana);assert.equal(n.rng,s.rng);assert.deepEqual(reconcile({text:p.after},q,'player'),resolve(s,q,'player').result);assert.equal(prepare({revision:'provider-2',text:p.after},q,'player').kind,'result');
});
test('duplicate or future evidence fails save validation',()=>{
 const s=proven(),e=s.actors.a.living.evidence[0];s.actors.a.living.evidence.push({...e});assert.throws(()=>validate(s),/duplicate developmental evidence/);s.actors.a.living.evidence.pop();e.revision=s.revision+1;assert.throws(()=>validate(s),/future developmental evidence/);
});
