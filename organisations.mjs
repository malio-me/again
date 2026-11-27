import {deceased} from './lifecycle.mjs';
import {familyEligible} from './families.mjs';
// Organisations own membership and collective objectives; money stays in economy.
import {hasCredential,validateCredential} from './professions.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>uint(x)&&x>0;
const text=x=>typeof x==='string'&&x.trim().length>0;
const kinds=['join','leave','appoint','contribute','withdraw'];
const permissions=['appoint','treasury'];
const keys=(o,allowed)=>rec(o)&&Object.keys(o).every(k=>allowed.includes(k));
const member=(o,a)=>own(o.members,a)?o.members[a]:null;
const role=(o,a)=>o.roles[member(o,a)?.role];
const permits=(o,a,p)=>role(o,a)?.permissions.includes(p)??false;
const managers=o=>Object.keys(o.members).filter(a=>permits(o,a,'appoint'));
export function validateOrganisations(s){
 const orgs=s.organisations;
 if(orgs!==undefined){
  if(!rec(orgs))throw Error('invalid organisations');
  for(const [k,o] of Object.entries(orgs)){
   if(!id(k)||!own(s.world?.entities,k)||own(s.actors,k)||!own(s.economy?.balances,k)||!keys(o,['roles','members','entryRole','open','objectives'])||!rec(o.roles)||!rec(o.members)||!rec(o.objectives)||typeof o.open!=='boolean'||!own(o.roles,o.entryRole))throw Error('invalid organisation');
   for(const [r,d] of Object.entries(o.roles))if(!id(r)||!keys(d,['title','rank','permissions','credential'])||!text(d.title)||!uint(d.rank)||!Array.isArray(d.permissions)||!d.permissions.every(p=>permissions.includes(p))||new Set(d.permissions).size!==d.permissions.length)throw Error('invalid organisation role');else if(d.credential!==undefined)validateCredential(s,d.credential);
   if(o.roles[o.entryRole].permissions.length)throw Error('privileged entry role');
   for(const [a,m] of Object.entries(o.members))if(!own(s.actors,a)||!s.actors[a].living||!keys(m,['role','joinedAt','standing'])||!own(o.roles,m.role)||!uint(m.joinedAt)||m.joinedAt>s.revision||!Number.isSafeInteger(m.standing)||Math.abs(m.standing)>100)throw Error('invalid organisation member');
   if(!managers(o).length)throw Error('organisation requires manager');
   for(const [j,v] of Object.entries(o.objectives))if(!id(j)||!keys(v,['description','required','progress'])||!text(v.description)||!positive(v.required)||!uint(v.progress)||v.progress>v.required)throw Error('invalid organisation objective');
  }
 }
 for(const t of Object.values(s.targets)){
  if(own(t,'organisation')){
   const p=t.organisation,o=orgs?.[p?.id];
   if(!keys(p,['id','kind','seconds','cost','uses','subject','role','amount'])||!own(orgs,p.id)||!kinds.includes(p.kind)||!positive(p.seconds)||!uint(p.cost)||!uint(p.uses)||['travel','social','healthCare','nativePractice','nativeChallenge','profession','context','goods'].some(k=>own(t,k)))throw Error('invalid organisation target');
   if(p.kind==='appoint'?(!own(s.actors,p.subject)||!own(o.roles,p.role)||own(p,'amount')):own(p,'subject')||own(p,'role'))throw Error('invalid appointment target');
   if(['contribute','withdraw'].includes(p.kind)?!positive(p.amount):own(p,'amount'))throw Error('invalid organisation transfer');
  }
  if(own(t,'affiliation')){
   const f=t.affiliation,o=orgs?.[f?.id];
   if(!keys(f,['id','roles','objective','progress','standing'])||!own(orgs,f.id)||!Array.isArray(f.roles)||!f.roles.length||!f.roles.every(r=>own(o.roles,r))||new Set(f.roles).size!==f.roles.length||own(t,'organisation')||!Number.isSafeInteger(f.standing??0)||Math.abs(f.standing??0)>100)throw Error('invalid affiliation requirement');
   if(own(f,'objective')?(!own(o.objectives,f.objective)||!positive(f.progress)):own(f,'progress'))throw Error('invalid objective contribution');
  }
 }
}
export function registerOrganisations(s,inputs){
 if(!own(inputs,'organisations'))return;
 const orgs=s.organisations??={};
 for(const [k,o] of Object.entries(inputs.organisations)){
  if(!id(k)||own(orgs,k)||!own(inputs.entities,k)||!rec(o)||!rec(o.members)||!rec(o.objectives))throw Error('invalid new organisation');
  const n=structuredClone(o);
  for(const [a,m] of Object.entries(n.members)){if(!own(inputs.actors,a)||!keys(m,['role']))throw Error('founders must be new NPCs');n.members[a]={role:m.role,joinedAt:s.revision,standing:0};}
  if(Object.values(n.objectives).some(v=>v.progress!==0))throw Error('new objective must be uncompleted');
  orgs[k]=n;
 }
}
export function prepareAffiliation(s,t,actorId){
 const f=t.affiliation;if(!f)return null;const o=s.organisations[f.id],m=member(o,actorId);
 if(!m||!f.roles.includes(m.role))return {reason:'organisation-access'};
 if(f.objective&&o.objectives[f.objective].progress===o.objectives[f.objective].required)return {reason:'objective-complete'};
 return f;
}
export function applyAffiliation(s,actorId,f){
 const o=s.organisations[f.id],m=o.members[actorId];m.standing=Math.max(-100,Math.min(100,m.standing+(f.standing??0)));
 const v=f.objective?o.objectives[f.objective]:null;
 if(v)v.progress+=Math.min(f.progress,v.required-v.progress);
 return {id:f.id,standing:m.standing,...(v?{objective:f.objective,progress:v.progress,complete:v.progress===v.required}:{})};
}
export function prepareOrganisation(s,a,t,q){
 const p=t.organisation;if(!p||p.kind!==q.intent)return {reason:'unsupported'};
 const o=s.organisations[p.id],m=member(o,q.actorId);
 if(!a.living)return {reason:'organisation-access'};
 if(!p.uses)return {reason:'organisation-unavailable'};
 if(p.kind==='join'){
  if(m||!o.open)return {reason:'membership-unavailable'};
  const r=o.roles[o.entryRole];if(r.credential&&!hasCredential(a,r.credential))return {reason:'professional-capability'};
 }else{
  if(!m)return {reason:'organisation-access'};
  if(p.kind==='leave'&&permits(o,q.actorId,'appoint')&&managers(o).filter(a=>!deceased(s,a)).length===1)return {reason:'last-manager'};
  if(p.kind==='appoint'){
   const other=member(o,p.subject),r=o.roles[p.role];
   if(deceased(s,p.subject)||!permits(o,q.actorId,'appoint')||p.subject===q.actorId||!other||other.role===p.role||role(o,q.actorId).rank<=Math.max(o.roles[other.role].rank,r.rank))return {reason:'organisation-authority'};
   if(r.permissions.includes('appoint')&&!familyEligible(s,p.id,p.subject))return {reason:'succession-unavailable'};
   if(r.credential&&!hasCredential(s.actors[p.subject],r.credential))return {reason:'professional-capability'};
   if(permits(o,p.subject,'appoint')&&!r.permissions.includes('appoint')&&managers(o).filter(a=>!deceased(s,a)).length===1)return {reason:'last-manager'};
  }
  if(['contribute','withdraw'].includes(p.kind)){
   if(p.kind==='withdraw'&&!permits(o,q.actorId,'treasury'))return {reason:'organisation-authority'};
   const b=s.economy.balances,from=p.kind==='withdraw'?p.id:q.actorId,to=p.kind==='withdraw'?q.actorId:p.id;
   if(!own(b,from)||!own(b,to)||b[from]<p.amount||b[to]>Number.MAX_SAFE_INTEGER-p.amount)return {reason:'funds'};
  }
 }
 return {p,action:{cost:p.cost,seconds:p.seconds,dc:0}};
}
export function applyOrganisation(s,q,{p}){
 const o=s.organisations[p.id];s.targets[q.targetId].organisation.uses--;
 let coinDelta=0;
 if(p.kind==='join')o.members[q.actorId]={role:o.entryRole,joinedAt:s.revision,standing:0};
 else if(p.kind==='leave')delete o.members[q.actorId];
 else if(p.kind==='appoint')o.members[p.subject].role=p.role;
 else{coinDelta=p.kind==='withdraw'?p.amount:-p.amount;s.economy.balances[q.actorId]+=coinDelta;s.economy.balances[p.id]-=coinDelta;}
 return {id:p.id,kind:p.kind,role:member(o,q.actorId)?.role??null,coinDelta,...(p.kind==='appoint'?{subject:p.subject,appointedRole:p.role}:{})};
}
export function organisationView(s,actorId){
 if(!s.organisations)return {};
 return {memberships:Object.entries(s.organisations).filter(([,o])=>member(o,actorId)).map(([id,o])=>({id,name:s.world.entities[id].name,role:o.members[actorId].role,title:role(o,actorId).title,standing:o.members[actorId].standing}))};
}
