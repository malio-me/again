import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync, fsyncSync } from 'node:fs';
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function fixture(id='disposable') {
 return {schema:1,rulesVersion:'b01',campaignId:id,revision:0,time:0,rng:123456789,actors:{a:{location:'yard',mana:100,attribute:14,proficiency:2,knowledge:[]}},targets:{stone:{location:'yard',progress:0,secret:'hidden'}},history:{}};
}
export function resolve(s,q) {
 const reject=reason=>({state:s,result:{status:'rejected',reason}});
 if (!q || typeof q.requestId!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(q.requestId) || ['__proto__','constructor','prototype'].includes(q.requestId)) return reject('request');
 if(q.campaignId!==s.campaignId || q.rulesVersion!==s.rulesVersion) return reject('scope');
 const fingerprint=hash([q.campaignId,q.expectedRevision,q.actorId,q.intent,q.targetId,q.rulesVersion,q.inputs??null]);
 const old=Object.hasOwn(s.history,q.requestId)?s.history[q.requestId]:null;
 if(old) return old.fingerprint===fingerprint?{state:s,result:old.result}:reject('conflict');
 if(q.expectedRevision!==s.revision) return reject('revision');
 if(q.actorId!=='a'||q.intent!=='practice'||q.targetId!=='stone'||q.inputs!=null) return reject('unsupported');
 const a=s.actors.a,t=s.targets.stone;
 if(a.location!==t.location) return reject('access');
 if(a.mana<10) return reject('resource');
 const n=structuredClone(s);
 // Rejection sampling avoids modulo bias over the uint32 generator output.
 let x; do { n.rng=(Math.imul(n.rng,1664525)+1013904223)>>>0; x=n.rng; } while(x>=4294967280);
 const roll=x%20+1,total=roll+Math.floor((a.attribute-10)/2)+a.proficiency;
 const success=total>=12;
 n.actors.a.mana-=10; n.time+=6; n.revision++;
 if(success){n.targets.stone.progress++; if(!n.actors.a.knowledge.includes('practice-success')) n.actors.a.knowledge.push('practice-success');}
 const result={status:'committed',revision:n.revision,roll,total,dc:12,success,manaDelta:-10,elapsed:6,observedProgress:success?1:0};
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
  }
  return out.result;
 } finally {closeSync(fd);unlinkSync(lock);}
}
export function view(s,actorId) {
 if(actorId!=='a') throw Error('unauthorized');
 const a=s.actors.a;
 return {revision:s.revision,time:s.time,mana:a.mana,knowledge:[...a.knowledge]};
}
