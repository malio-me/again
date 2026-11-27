import {deceased} from './lifecycle.mjs';
import {familyEligible} from './families.mjs';
// Political actions use existing institutional authority, actor decisions and chronology.
import {hasCredential} from './professions.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>uint(x)&&x>0;
const text=x=>typeof x==='string'&&x.trim().length>0;
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
export const politicalIntents=['propose-treaty','ratify-treaty','reject-treaty','end-treaty','declare-rivalry','end-rivalry','set-objective','nominate-successor','accept-succession','cancel-succession'];
const treatyKinds=['alliance','trade','truce'];
const role=(o,a)=>o.roles[o.members[a]?.role];
const authority=(o,a)=>role(o,a)?.permissions.includes('appoint')??false;
const org=(s,k)=>id(k)&&own(s.organisations,k);
const pair=(a,b)=>JSON.stringify([a,b]);
const parties=(r,a,b)=>r.from===a&&r.to===b||r.from===b&&r.to===a;
const empty=()=>({treaties:{},rivalries:[],nominations:{}});
const stamp=(s,r)=>uint(r)&&r>0&&r<=s.revision;
const credential=(s,a,r)=>!r.credential||hasCredential(s.actors[a],r.credential);
function validTreaty(s,r){return rec(r)&&org(s,r.from)&&org(s,r.to)&&r.from!==r.to&&treatyKinds.includes(r.kind)&&text(r.terms);}
export function validatePolitics(s){
 const d=s.politics;
 if(d!==undefined){
  if(!only(d,['treaties','rivalries','nominations'])||!rec(d.treaties)||!Array.isArray(d.rivalries)||!rec(d.nominations))throw Error('invalid politics');
  for(const [k,r] of Object.entries(d.treaties))if(!id(k)||!validTreaty(s,r)||!only(r,['from','to','kind','terms','status','revision','changed','proposedBy'])||!own(s.actors,r.proposedBy)||!['offered','active','rejected','ended'].includes(r.status)||!stamp(s,r.revision)||!stamp(s,r.changed)||r.changed<r.revision)throw Error('invalid treaty');
  const seen=new Set();for(const r of d.rivalries){if(!only(r,['from','to','revision'])||!org(s,r.from)||!org(s,r.to)||r.from===r.to||!stamp(s,r.revision)||seen.has(pair(r.from,r.to)))throw Error('invalid rivalry');seen.add(pair(r.from,r.to));}
  for(const [k,n] of Object.entries(d.nominations)){const o=s.organisations?.[k];if(!org(s,k)||!only(n,['outgoing','incoming','leadRole','oldRole','fallback','revision'])||!own(s.actors,n.outgoing)||!own(s.actors,n.incoming)||n.outgoing===n.incoming||![n.leadRole,n.oldRole,n.fallback].every(r=>own(o.roles,r))||!stamp(s,n.revision))throw Error('invalid nomination');}
 }
 for(const t of Object.values(s.targets)){
  if(own(t,'political')){
   const p=t.political;if(!rec(p)||!org(s,p.org)||!politicalIntents.includes(p.kind)||!positive(p.seconds)||!uint(p.cost)||!uint(p.uses)||['organisation','goods','context','profession','travel','social','healthCare','nativePractice','nativeChallenge','affiliation','treatyAccess'].some(k=>own(t,k)))throw Error('invalid political target');
   let fields=[];
   if(p.kind==='propose-treaty'){fields=['treaty','other','type','terms'];if(!id(p.treaty)||!validTreaty(s,{from:p.org,to:p.other,kind:p.type,terms:p.terms}))throw Error('invalid treaty proposal');}
   else if(['ratify-treaty','reject-treaty','end-treaty'].includes(p.kind)){fields=['treaty'];if(!id(p.treaty))throw Error('invalid treaty reference');}
   else if(['declare-rivalry','end-rivalry'].includes(p.kind)){fields=['other'];if(!org(s,p.other)||p.org===p.other)throw Error('invalid rivalry target');}
   else if(p.kind==='set-objective'){fields=['objective','description','required'];if(!id(p.objective)||!text(p.description)||!positive(p.required))throw Error('invalid objective proposal');}
   else if(p.kind==='nominate-successor'){fields=['incoming','fallback'];if(!own(s.actors,p.incoming)||!own(s.organisations[p.org].roles,p.fallback))throw Error('invalid succession target');}
   if(!only(p,['org','kind','seconds','cost','uses',...fields]))throw Error('unexpected political fields');
  }
  if(own(t,'treatyAccess')){const a=t.treatyAccess;if(!only(a,['treaty','org'])||!id(a.treaty)||!org(s,a.org))throw Error('invalid treaty access');}
 }
}
export function prepareTreatyAccess(s,t,a){
 if(!t.treatyAccess)return null;
 const {treaty,org}=t.treatyAccess,r=s.politics?.treaties[treaty];
 if(r?.status!=='active'||![r.from,r.to].includes(org)||!own(s.organisations[org].members,a))return {reason:'treaty-access'};
 return null;
}
function successionValid(s,o,n){const lead=role(o,n.outgoing),old=role(o,n.incoming),fallback=o.roles[n.fallback];return lead&&old&&o.members[n.outgoing].role===n.leadRole&&o.members[n.incoming].role===n.oldRole&&authority(o,n.outgoing)&&lead.rank>old.rank&&lead.rank>fallback.rank&&credential(s,n.incoming,lead)&&credential(s,n.outgoing,fallback);}
export function preparePolitics(s,a,t,q){
 const p=t.political;if(!p||p.kind!==q.intent)return {reason:'unsupported'};
 const o=s.organisations[p.org],d=s.politics??empty(),actor=q.actorId,r=own(d.treaties,p.treaty)?d.treaties[p.treaty]:null,n=d.nominations[p.org];
 if(!a.living||!p.uses)return {reason:'political-unavailable'};
 if(p.kind==='accept-succession'){
  if(!n||n.incoming!==actor||!successionValid(s,o,n)||!familyEligible(s,p.org,actor))return {reason:'succession-unavailable'};
 }else if(!authority(o,actor))return {reason:'organisation-authority'};
 const rival=(x,y)=>d.rivalries.some(v=>parties(v,x,y));
 const active=(x,y)=>Object.values(d.treaties).some(v=>v.status==='active'&&parties(v,x,y));
 switch(p.kind){
 case 'propose-treaty':
  if(r||p.type!=='truce'&&rival(p.org,p.other)||Object.values(d.treaties).some(v=>['offered','active'].includes(v.status)&&v.kind===p.type&&parties(v,p.org,p.other)))return {reason:'treaty-unavailable'};break;
 case 'ratify-treaty':case 'reject-treaty':
  if(!r||r.status!=='offered'||r.to!==p.org||r.proposedBy===actor||own(s.organisations[r.from].members,actor))return {reason:'treaty-unavailable'};
  if(p.kind==='ratify-treaty'&&r.kind!=='truce'&&rival(r.from,r.to))return {reason:'treaty-unavailable'};break;
 case 'end-treaty':if(!r||!['offered','active'].includes(r.status)||r.status==='offered'&&r.from!==p.org||![r.from,r.to].includes(p.org))return {reason:'treaty-unavailable'};break;
 case 'declare-rivalry':if(active(p.org,p.other)||d.rivalries.some(v=>v.from===p.org&&v.to===p.other))return {reason:'rivalry-unavailable'};break;
 case 'end-rivalry':if(!d.rivalries.some(v=>v.from===p.org&&v.to===p.other))return {reason:'rivalry-unavailable'};break;
 case 'set-objective':if(own(o.objectives,p.objective))return {reason:'objective-exists'};break;
 case 'nominate-successor':{
  const lead=role(o,actor),old=role(o,p.incoming),fallback=o.roles[p.fallback];if(n||!old||deceased(s,p.incoming)||!familyEligible(s,p.org,p.incoming)||actor===p.incoming||lead.rank<=Math.max(old.rank,fallback.rank)||!credential(s,p.incoming,lead)||!credential(s,actor,fallback))return {reason:'succession-unavailable'};break;
 }
 case 'cancel-succession':if(!n||n.outgoing!==actor&&successionValid(s,o,n))return {reason:'succession-unavailable'};break;
 }
 return {p,action:{cost:p.cost,seconds:p.seconds,dc:0}};
}
export function applyPolitics(s,q,{p}){
 const d=s.politics??=empty(),o=s.organisations[p.org],actor=q.actorId;
 s.targets[q.targetId].political.uses--;
 const result={kind:p.kind,org:p.org};
 if(p.kind==='propose-treaty')d.treaties[p.treaty]={from:p.org,to:p.other,kind:p.type,terms:p.terms,proposedBy:actor,status:'offered',revision:s.revision,changed:s.revision};
 else if(['ratify-treaty','reject-treaty','end-treaty'].includes(p.kind)){
  const r=d.treaties[p.treaty];r.status=p.kind==='ratify-treaty'?'active':p.kind==='reject-treaty'?'rejected':'ended';r.changed=s.revision;
  if(r.status==='active'&&r.kind==='truce')d.rivalries=d.rivalries.filter(v=>!parties(v,r.from,r.to));
 }else if(p.kind==='declare-rivalry')d.rivalries.push({from:p.org,to:p.other,revision:s.revision});
 else if(p.kind==='end-rivalry')d.rivalries=d.rivalries.filter(v=>v.from!==p.org||v.to!==p.other);
 else if(p.kind==='set-objective'){o.objectives[p.objective]={description:p.description,required:p.required,progress:0};result.objective=p.objective;}
 else if(p.kind==='nominate-successor'){d.nominations[p.org]={outgoing:actor,incoming:p.incoming,leadRole:o.members[actor].role,oldRole:o.members[p.incoming].role,fallback:p.fallback,revision:s.revision};result.incoming=p.incoming;}
 else if(p.kind==='accept-succession'){const n=d.nominations[p.org];o.members[n.outgoing].role=n.fallback;o.members[actor].role=n.leadRole;delete d.nominations[p.org];result.successor=actor;}
 else delete d.nominations[p.org];
 if(p.treaty){result.treaty=p.treaty;result.status=d.treaties[p.treaty].status;}if(p.other)result.other=p.other;
 return result;
}
// Treaties remain private to their parties unless the GM reveals a world fact.
export function politicsView(s,a){if(!s.politics)return {};const belongs=o=>own(s.organisations[o].members,a);return {treaties:Object.entries(s.politics.treaties).filter(([,r])=>belongs(r.from)||belongs(r.to)).map(([id,r])=>({id,...r})),rivalries:s.politics.rivalries.filter(r=>belongs(r.from)||belongs(r.to)).map(r=>({...r})),nominations:Object.entries(s.politics.nominations).filter(([,n])=>[n.outgoing,n.incoming].includes(a)).map(([org,n])=>({org,...n}))};}
