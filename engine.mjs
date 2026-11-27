import {validatePhysical,validateCare,preparePhysical,applyPhysical,prepareCare,applyCare} from './physical-health.mjs';
import {validateChallenge,prepareChallenge,applyChallenge} from './development-challenge.mjs';
import {validateNativeTarget,prepareNative,applyNative} from './native-development.mjs';
import {validateLiving,livingView} from './living-actor.mjs';
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync, fsyncSync } from 'node:fs';
const validId = x => typeof x==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(x) && !['__proto__','constructor','prototype'].includes(x);
const record = x => x !== null && typeof x === "object" && !Array.isArray(x);
const uint = x => Number.isSafeInteger(x) && x>=0;
const actions = Object.freeze({practice:{cost:10,seconds:6,dc:12}});
export function validate(s) {
 if(!s || s.schema!==2 || s.rulesVersion!=='b02b' || !validId(s.campaignId) || !uint(s.revision) || !uint(s.time) || !uint(s.rng) || s.rng>4294967295 || !record(s.actors) || !record(s.targets) || !record(s.history)) throw Error('invalid save');
 for(const [id,a] of Object.entries(s.actors)) if(!record(a)||!validId(id)||!validId(a.controller)||!validId(a.location)||!uint(a.mana)||!uint(a.attribute)||!uint(a.proficiency)||!Array.isArray(a.knowledge)||!a.knowledge.every(x=>typeof x==='string')) throw Error('invalid actor');
 for(const a of Object.values(s.actors)) if(Object.hasOwn(a,"living")){validateLiving(a.living);if(a.living.evidence?.some(e=>e.revision>s.revision))throw Error('future developmental evidence');}
 for(const [id,t] of Object.entries(s.targets)) if(!record(t)||!validId(id)||!validId(t.location)||!uint(t.progress)) throw Error('invalid target');
 for(const t of Object.values(s.targets)){if(Object.hasOwn(t,"nativePractice"))validateNativeTarget(t);if(Object.hasOwn(t,"nativeChallenge"))validateChallenge(t);if(Object.hasOwn(t,"physical"))validatePhysical(t);if(Object.hasOwn(t,"healthCare"))validateCare(t);}
 for(const [id,h] of Object.entries(s.history)) if(!record(h)||!validId(id)||typeof h.fingerprint!=='string'||! /^[a-f0-9]{64}$/.test(h.fingerprint)||!h.result||h.result.status!=='committed'||!uint(h.result.revision)||h.result.revision>s.revision) throw Error('invalid history');
}
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function fixture(id='disposable') {
 return {schema:2,rulesVersion:'b02b',campaignId:id,revision:0,time:0,rng:123456789,actors:{a:{controller:'player',location:'yard',mana:100,attribute:14,proficiency:2,knowledge:[]}},targets:{stone:{location:'yard',progress:0,secret:'hidden'}},history:{}};
}
export function resolve(s,q,principal) {
 validate(s);
 const reject=reason=>({state:s,result:{status:'rejected',reason}});
 if (!record(q) || typeof q.requestId!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(q.requestId) || ['__proto__','constructor','prototype'].includes(q.requestId)) return reject('request');
 if(Object.keys(q).some(k=>!["requestId","campaignId","expectedRevision","actorId","intent","targetId","rulesVersion","inputs"].includes(k))) return reject("request");
 if(!uint(q.expectedRevision)||!validId(q.actorId)||!validId(q.targetId)||!validId(q.intent)||q.inputs!=null) return reject('request');
 if(q.campaignId!==s.campaignId || q.rulesVersion!==s.rulesVersion) return reject('scope');
 if(!authorized(s,principal,q.actorId)) return reject('unauthorized');
 const fingerprint=hash([principal,q.campaignId,q.expectedRevision,q.actorId,q.intent,q.targetId,q.rulesVersion,q.inputs??null]);
 const old=Object.hasOwn(s.history,q.requestId)?s.history[q.requestId]:null;
 if(old) return old.fingerprint===fingerprint?{state:s,result:old.result}:reject('conflict');
 if(q.expectedRevision!==s.revision) return reject('revision');
 const challengeIntent=['demonstrate','awaken'].includes(q.intent),careIntent=['rest','treat'].includes(q.intent);
 if(!Object.hasOwn(s.actors,q.actorId)||!Object.hasOwn(s.targets,q.targetId)||(!Object.hasOwn(actions,q.intent)&&!challengeIntent&&!careIntent)) return reject('unsupported');
 const a=s.actors[q.actorId],t=s.targets[q.targetId];
 if(a.location!==t.location) return reject('access');
 if(a.living?.health.hp===0)return reject('incapacitated');
 if(!careIntent&&(t.healthCare||!challengeIntent&&t.nativeChallenge&&!t.nativePractice))return reject('unsupported');
 const care=careIntent?prepareCare(s,a,t,q,principal):null;
 if(care?.reason)return reject(care.reason);
 const physical=careIntent?null:preparePhysical(a,t,s.revision,q.targetId);
 if(physical?.reason)return reject(physical.reason);
 const native=careIntent?null:challengeIntent?prepareChallenge(a,t,q.intent):prepareNative(a,t,q.targetId);
 if(native?.reason)return reject(native.reason);
 const action=careIntent?care.action:challengeIntent?native.action:actions[q.intent];
 if(a.mana<action.cost) return reject('resource');
 if(s.revision===Number.MAX_SAFE_INTEGER || s.time>Number.MAX_SAFE_INTEGER-action.seconds || t.progress===Number.MAX_SAFE_INTEGER || a.proficiency>Number.MAX_SAFE_INTEGER-Math.floor(a.attribute/2)-20) return reject("overflow");
 const modifier=Math.floor((a.attribute-10)/2)+a.proficiency;
 if(challengeIntent&&modifier+20<action.dc)return reject('capability');
 const certain=careIntent||challengeIntent&&modifier+1>=action.dc;
 const n=structuredClone(s);
 let roll=null,total=null;
 if(!certain){
  // Rejection sampling avoids modulo bias over the uint32 generator output.
  let x; do { n.rng=(Math.imul(n.rng,1664525)+1013904223)>>>0; x=n.rng; } while(x>=4294967280);
  roll=x%20+1;total=roll+modifier;
 }
 const success=certain||total>=action.dc;
 n.actors[q.actorId].mana-=action.cost; n.time+=action.seconds; n.revision++;
 if(success){n.targets[q.targetId].progress++; if(!challengeIntent&&!careIntent&&!n.actors[q.actorId].knowledge.includes('practice-success')) n.actors[q.actorId].knowledge.push('practice-success');}
 const development=success&&native?(challengeIntent?applyChallenge(n.actors[q.actorId],native,q.targetId,n.revision):applyNative(n.actors[q.actorId],native)):null;
 const health=care?applyCare(n,q.targetId,care):physical?applyPhysical(n.actors[q.actorId],physical,success):null;
 const result={status:'committed',revision:n.revision,roll,total,dc:action.dc,success,manaDelta:action.cost?-action.cost:0,elapsed:action.seconds,observedProgress:success?1:0,...(certain?{resolution:'certain'}:{}),...(development?{development}:{}),...(health?{health}:{})};
 n.history[q.requestId]={fingerprint,result};
 return {state:n,result};
}
// Linux local-filesystem lock: kernel releases it when the worker exits.
export function transact(path,q,principal) {
 const worker=new URL('./transaction-worker.mjs',import.meta.url);
 const r=spawnSync('flock',['-n',path+'.guard',process.execPath,worker.pathname,path],{input:JSON.stringify({q,principal}),encoding:'utf8'});
 if(r.error) throw r.error;
 if(r.status!==0) throw Object.assign(Error(r.stderr||'transaction busy or interrupted'),{code:r.status===1?'EEXIST':'TRANSACTION_FAILED'});
 return JSON.parse(r.stdout);
}
export function lockedTransaction(path,q,principal,checkpoint=()=>{}) {
 const tmp=path+'.tmp';
 {
  const s=JSON.parse(readFileSync(path,'utf8')),out=resolve(s,q,principal);
  if(out.state!==s){
   const f=openSync(tmp,'w',0o600);
   try{writeFileSync(f,JSON.stringify(out.state));fsyncSync(f);}finally{closeSync(f);}
   checkpoint("before-rename");
   renameSync(tmp,path);
   const dir=openSync(dirname(path),'r');try{fsyncSync(dir);}finally{closeSync(dir);}
   checkpoint("after-sync");
  }
  return out.result;
 }
}
function authorized(s,principal,actorId) {
 return validId(principal) && Object.hasOwn(s.actors,actorId) && s.actors[actorId].controller===principal;
}
export function view(s,actorId,principal) {
 validate(s);
 if(!authorized(s,principal,actorId)) throw Error('unauthorized');
 const a=s.actors[actorId];
 return {revision:s.revision,time:s.time,mana:a.mana,knowledge:[...a.knowledge],...(Object.hasOwn(a,"living")?{living:livingView(a.living)}:{})};
}
