import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resolve,validate,view} from './engine.mjs';
import {ordinaryHuman,advanceHealth} from './living-actor.mjs';
import {decode} from './cloud-adapter.mjs';
import {prepare,reconcile} from './bridge.mjs';
const setup=()=>{const s=fixture();s.actors.a.living=ordinaryHuman('A');return s;};
const req=(s,intent,targetId,actorId='a')=>({requestId:`${actorId}-${s.revision}-${intent}`,campaignId:s.campaignId,expectedRevision:s.revision,actorId,intent,targetId,rulesVersion:s.rulesVersion});
const act=(s,intent,target,actor='a',principal='player')=>resolve(s,req(s,intent,target,actor),principal);
const reject=(s,intent,target,reason,actor='a',principal='player')=>{const old=JSON.stringify(s),o=act(s,intent,target,actor,principal);assert.equal(o.result.reason,reason);assert.equal(o.state,s);assert.equal(JSON.stringify(s),old);};
const target=(s,id,fields)=>s.targets[id]={location:'yard',progress:0,...fields};
const wound={site:'arm',description:'fracture',blocks:['grip']};
const hazard=(s,damage=30)=>{s.targets.stone.physical={onSuccess:{damage,injury:wound},onFailure:{damage,injury:wound}};return s;};
const hurt=()=>act(hazard(setup()),'practice','stone').state;
const care=(s,id,fields)=>target(s,id,{healthCare:{kind:'rest',hp:20,cost:0,seconds:30,uses:1,...fields}});
test('physical consequences share health, resource and time ownership and replay exactly once',()=>{
 const s=hazard(setup()),q=req(s,'practice','stone'),o=resolve(s,q,'player');assert.equal(o.result.status,'committed');assert.equal(o.result.health.hpDelta,-30);assert.equal(o.state.actors.a.living.health.hp,70);assert.equal(o.state.actors.a.living.health.injuries[0].description,'fracture');assert.equal(o.state.actors.a.mana,90);assert.equal(o.state.time,6);assert.equal(s.actors.a.living.health.hp,100);
 const n=decode(JSON.stringify(o.state),'disposable');assert.deepEqual(resolve(n,q,'player'),{state:n,result:o.result});const v=view(n,'a','player');v.living.health.injuries[0].blocks.push('walk');assert.deepEqual(n.actors.a.living.health.injuries[0].blocks,['grip']);
});
test('localized injury denies required functions but permits unaffected activities',()=>{
 const s=hurt();target(s,'grip',{physical:{requires:['grip']}});target(s,'study',{physical:{requires:['focus']}});reject(s,'practice','grip','physical-capability');assert.equal(act(s,'practice','study').result.status,'committed');
});
test('HP recovery does not repair structural injury; treatment separately restores function',()=>{
 let s=hurt();const id=s.actors.a.living.health.injuries[0].id;care(s,'bed',{hp:100});const r=act(s,'rest','bed');assert.equal(r.result.roll,null);assert.equal(r.state.rng,s.rng);assert.equal(r.result.health.hpDelta,30);s=r.state;assert.equal(s.actors.a.living.health.injuries.length,1);target(s,'grip',{physical:{requires:['grip']}});reject(s,'practice','grip','physical-capability');care(s,'splint',{kind:'treat',hp:0,injuryId:id,cost:3});const t=act(s,'treat','splint');assert.equal(t.result.health.treatedInjury,id);assert.equal(t.state.actors.a.living.health.injuries.length,0);assert.equal(t.state.actors.a.mana,s.actors.a.mana-3);assert.equal(act(t.state,'practice','grip').result.status,'committed');
});
test('zero HP prevents actions, trusted co-controlled treatment can restore HP without erasing wounds',()=>{
 let s=act(hazard(setup(),999),'practice','stone').state;assert.equal(s.actors.a.living.health.hp,0);care(s,'bed',{});reject(s,'rest','bed','incapacitated');reject(s,'practice','stone','incapacitated');s.actors.b={...structuredClone(setup().actors.a),controller:'player'};care(s,'aid',{kind:'treat',patient:'a',hp:10});const o=act(s,'treat','aid','b');assert.equal(o.result.health.patientId,'a');assert.equal(o.state.actors.a.living.health.hp,10);assert.equal(o.state.actors.a.living.health.injuries.length,1);assert.equal(o.state.actors.b.living.health.hp,100);
});
test('treatment cannot act on independent actors or remotely located patients',()=>{
 const s=hurt();s.actors.b={...structuredClone(s.actors.a),controller:'other'};care(s,'aid',{kind:'treat',patient:'b'});reject(s,'treat','aid','patient-unauthorized');s.actors.b.controller='player';s.actors.b.location='elsewhere';reject(s,'treat','aid','access');
});
test('finite care uses, no-op and missing injury prevent payment and time loss',()=>{
 let s=setup();care(s,'bed',{});reject(s,'rest','bed','no-recovery-needed');s.actors.a.living.health.hp=30;const o=act(s,'rest','bed');assert.equal(o.state.targets.bed.healthCare.uses,0);s=o.state;reject(s,'rest','bed','supplies');care(s,'aid',{kind:'treat',injuryId:'missing'});reject(s,'treat','aid','injury-absent');reject(s,'practice','aid','unsupported');reject(s,'treat','bed','unsupported');
});
test('treatment consumes supplies and time only once through cloud bridge',()=>{
 const s=hurt();care(s,'aid',{kind:'treat',hp:10,cost:2,injuryId:s.actors.a.living.health.injuries[0].id});const q=req(s,'treat','aid'),p=prepare({revision:'one',text:JSON.stringify(s)},q,'player');assert.equal(p.kind,'write');const n=decode(p.after,'disposable');assert.equal(n.targets.aid.healthCare.uses,0);assert.equal(n.time,s.time+30);assert.deepEqual(reconcile({text:p.after},q,'player'),resolve(s,q,'player').result);assert.equal(prepare({revision:'two',text:p.after},q,'player').kind,'result');
});
test('health advancement retains injury functions and HP deficit',()=>{const s=hurt(),l=s.actors.a.living,n=advanceHealth(l,150);assert.equal(n.health.hp,120);assert.deepEqual(n.health.injuries,l.health.injuries);});
test('malformed injury effects, health care and physical consequences are rejected',()=>{
 const s=hazard(setup());s.targets.stone.physical.onSuccess.damage=-1;assert.throws(()=>validate(s),/physical damage/);s.targets.stone.physical.onSuccess.damage=0;care(s,'bed',{uses:-1});assert.throws(()=>validate(s),/health care/);delete s.targets.bed;s.actors.a.living.health.injuries=[{id:'i',site:'arm',description:'x',blocks:['grip','grip']}];assert.throws(()=>validate(s),/injury functions/);
});
test('failure consequences are distinct from success and cannot be supplied by the requester',()=>{
 const s=setup();s.targets.stone.physical={onFailure:{damage:12}};s.actors.a.attribute=0;s.actors.a.proficiency=0;const q=req(s,'practice','stone');assert.equal(resolve(s,{...q,inputs:{damage:0}},'player').result.reason,'request');const o=resolve(s,q,'player');assert.equal(o.result.success,false);assert.equal(o.result.health.hpDelta,-12);assert.equal(o.state.actors.a.living.health.injuries.length,0);
});
