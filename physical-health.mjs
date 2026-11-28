import {deceased} from './lifecycle.mjs';
import {hasCredential} from './professions.mjs';
import {hasCareConsent,completeCare} from './npc-agency.mjs';
// Trusted scenario definitions supply consequences; players cannot choose damage or recovery.
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const label=x=>typeof x==='string'&&x.trim().length>0;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const tags=x=>Array.isArray(x)&&x.every(label)&&new Set(x).size===x.length;
const optionalTags=x=>x===undefined||tags(x);
export function validateInjuryEffects(i){
 if(!optionalTags(i.blocks))throw Error('invalid injury functions');
}
export function validatePhysical(t){
 const p=t.physical;
 if(!record(p)||!optionalTags(p.requires))throw Error('invalid physical action');
 for(const effect of [p.onSuccess,p.onFailure]){
  if(effect===undefined)continue;
  if(!record(effect)||!uint(effect.damage)||effect.damageKind!==undefined&&!['kinetic','environment','magical','spiritual','backlash'].includes(effect.damageKind)||effect.fatal!==undefined&&(typeof effect.fatal!=='boolean'||effect.fatal&&!effect.damage))throw Error('invalid physical damage');
  if(effect.injury!==undefined){const i=effect.injury;if(!record(i)||!label(i.site)||!label(i.description))throw Error('invalid physical injury');validateInjuryEffects(i);}
 }
}
export function validateCare(t){
 const c=t.healthCare;
 if(!record(c)||!['rest','treat'].includes(c.kind)||!uint(c.hp)||!uint(c.cost)||!uint(c.seconds)||!c.seconds||!uint(c.uses)||!optionalTags(c.requires))throw Error('invalid health care');
 if(c.kind==='rest'&&(Object.hasOwn(c,'patient')||Object.hasOwn(c,'injuryId')))throw Error('rest is self-only HP recovery');
 if(c.patient!==undefined&&!label(c.patient)||c.injuryId!==undefined&&!label(c.injuryId)||!c.hp&&!c.injuryId)throw Error('invalid treatment');
 if(Object.hasOwn(c,'consentWindow')||Object.hasOwn(c,'consentSeconds'))if(c.kind!=='treat'||!label(c.patient)||!uint(c.consentWindow)||!c.consentWindow||!uint(c.consentSeconds)||!c.consentSeconds)throw Error('invalid consent conditions');
 if(t.physical||t.nativePractice||t.nativeChallenge)throw Error('care target cannot be a training target');
}
function blocked(l,requires=[]){return l.health.injuries.some(i=>i.blocks?.some(k=>requires.includes(k)));}
export function preparePhysical(a,t,revision,targetId){
 const p=t.physical;if(!p)return null;
 if(!a.living||blocked(a.living,p.requires))return {reason:'physical-capability'};
 const id=`wound-${revision+1}-${targetId}`;
 if([p.onSuccess,p.onFailure].some(e=>e?.injury)&&a.living.health.injuries.some(i=>i.id===id))return {reason:'injury-conflict'};
 return {id,onSuccess:p.onSuccess,onFailure:p.onFailure};
}
export function applyPhysical(a,plan,success){
 const e=success?plan.onSuccess:plan.onFailure;if(!e)return null;
 const h=a.living.health,before=h.hp;h.hp=Math.max(0,h.hp-e.damage);
 if(e.injury)h.injuries.push({id:plan.id,site:e.injury.site,description:e.injury.description,...(e.injury.blocks?{blocks:[...e.injury.blocks]}:{})});
 return {hpDelta:h.hp-before,hp:h.hp,...(e.injury?{injuryId:plan.id}:{}),incapacitated:h.hp===0,...(e.fatal&&h.hp===0?{fatal:true}:{})};
}
export function prepareCare(s,a,t,q,principal){
 const c=t.healthCare;if(!c||c.kind!==q.intent)return {reason:'unsupported'};
 const patientId=c.patient??q.actorId;
 if(!Object.hasOwn(s.actors,patientId))return {reason:'patient-unauthorized'};
 const patient=s.actors[patientId];
 if(deceased(s,patientId))return {reason:'patient-deceased'};
 if(patientId!==q.actorId&&(patient.agency?!hasCareConsent(s,patientId,q.actorId,q.targetId):patient.controller!==principal))return {reason:patient.agency?'patient-consent-required':'patient-unauthorized'};
 if(patient.location!==a.location)return {reason:'access'};
 if(!a.living||!patient.living||blocked(a.living,c.requires))return {reason:'physical-capability'};
 if(c.credential&&!hasCredential(a,c.credential))return {reason:'professional-capability'};
 if(!c.uses)return {reason:'supplies'};
 const h=patient.living.health;
 if(c.injuryId&&!h.injuries.some(i=>i.id===c.injuryId))return {reason:'injury-absent'};
 const hp=Math.min(c.hp,h.maxHp-h.hp);if(!hp&&!c.injuryId)return {reason:'no-recovery-needed'};
 return {patientId,actorId:q.actorId,hp,injuryId:c.injuryId,action:{cost:c.cost,seconds:c.seconds,dc:0}};
}
export function applyCare(s,targetId,p){
 const h=s.actors[p.patientId].living.health;h.hp+=p.hp;
 if(p.injuryId)h.injuries=h.injuries.filter(i=>i.id!==p.injuryId);
 s.targets[targetId].healthCare.uses--;
 completeCare(s,p.patientId,p.actorId,targetId);
 return {patientId:p.patientId,hpDelta:p.hp,hp:h.hp,...(p.injuryId?{treatedInjury:p.injuryId}:{}),incapacitated:h.hp===0};
}
