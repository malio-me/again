import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync, fsyncSync } from 'node:fs';
const validId = x => typeof x==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(x) && !['__proto__','constructor','prototype'].includes(x);
const uint = x => Number.isSafeInteger(x) && x>=0;
const actions = Object.freeze({practice:{cost:10,seconds:6,dc:12}});
export function validate(s) {
 if(!s || s.schema!==1 || s.rulesVersion!=='b01' || !validId(s.campaignId) || !uint(s.revision) || !uint(s.time) || !uint(s.rng) || s.rng>4294967295 || !s.actors || !s.targets || !s.history) throw Error('invalid save');
 for(const [id,a] of Object.entries(s.actors)) if(!validId(id)||!validId(a.location)||!uint(a.mana)||!uint(a.attribute)||!uint(a.proficiency)||!Array.isArray(a.knowledge)||!a.knowledge.every(x=>typeof x==='string')) throw Error('invalid actor');
 for(const [id,t] of Object.entries(s.targets)) if(!validId(id)||!validId(t.location)||!uint(t.progress)) throw Error('invalid target');
 for(const [id,h] of Object.entries(s.history)) if(!validId(id)||typeof h.fingerprint!=='string'||!h.result||h.result.status!=='committed'||!uint(h.result.revision)||h.result.revision>s.revision) throw Error('invalid history');
}
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function fixture(id='disposable') {
 return {schema:1,rulesVersion:'b01',campaignId:id,revision:0,time:0,rng:123456789,actors:{a:{location:'yard',mana:100,attribute:14,proficiency:2,knowledge:[]}},targets:{stone:{location:'yard',progress:0,secret:'hidden'}},history:{}};
}
export function resolve(s,q) {
 validate(s);
 const reject=reason=>({state:s,result:{status:'rejected',reason}});
 if (!q || typeof q.requestId!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(q.requestId) || ['__proto__','constructor','prototype'].includes(q.requestId)) return reject('request');
 if(!uint(q.expectedRevision)||!validId(q.actorId)||!validId(q.targetId)||!validId(q.intent)||q.inputs!=null) return reject('request');
 if(q.campaignId!==s.campaignId || q.rulesVersion!==s.rulesVersion) return reject('scope');
 const fingerprint=hash([q.campaignId,q.expectedRevision,q.actorId,q.intent,q.targetId,q.rulesVersion,q.inputs??null]);
 const old=Object.hasOwn(s.history,q.requestId)?s.history[q.requestId]:null;
 if(old) return old.fingerprint===fingerprint?{state:s,result:old.result}:reject('conflict');
 if(q.expectedRevision!==s.revision) return reject('revision');
 if(!Object.hasOwn(s.actors,q.actorId)||!Object.hasOwn(s.targets,q.targetId)||!Object.hasOwn(actions,q.intent)) return reject('unsupported');
 const a=s.actors[q.actorId],t=s.targets[q.targetId],action=actions[q.intent];
 if(a.location!==t.location) return reject('access');
 if(a.mana<action.cost) return reject('resource');
 const n=structuredClone(s);
 // Rejection sampling avoids modulo bias over the uint32 generator output.
 let x; do { n.rng=(Math.imul(n.rng,1664525)+1013904223)>>>0; x=n.rng; } while(x>=4294967280);
 const roll=x%20+1,total=roll+Math.floor((a.attribute-10)/2)+a.proficiency;
 const success=total>=action.dc;
 n.actors[q.actorId].mana-=action.cost; n.time+=action.seconds; n.revision++;
 if(success){n.targets[q.targetId].progress++; if(!n.actors[q.actorId].knowledge.includes('practice-success')) n.actors[q.actorId].knowledge.push('practice-success');}
 const result={status:'committed',revision:n.revision,roll,total,dc:action.dc,success,manaDelta:-action.cost,elapsed:action.seconds,observedProgress:success?1:0};
 n.history[q.requestId]={fingerprint,result};
 return {state:n,result};
}
export function transact(path,q) {
 const lock=path+'.lock',tmp=path+'.tmp';
 const fd=openSync(lock,'wx');
 try {
  const s=JSON.parse(readFileSync(path,'utf8')),out=resolve(s,q);
  if(out.state!==s){
   const f=openSync(tmp,'w',0o600);
   try{writeFileSync(f,JSON.stringify(out.state));fsyncSync(f);}finally{closeSync(f);}
   renameSync(tmp,path);
   const dir=openSync(dirname(path),'r');try{fsyncSync(dir);}finally{closeSync(dir);}
  }
  return out.result;
 } finally {closeSync(fd);unlinkSync(lock);}
}
export function view(s,actorId) {
 if(actorId!=='a') throw Error('unauthorized');
 const a=s.actors.a;
 return {revision:s.revision,time:s.time,mana:a.mana,knowledge:[...a.knowledge]};
}
