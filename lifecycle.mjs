import {inheritableRunes,inheritRunes} from './runic-industry.mjs';
// Life history is separate from HP and from any future divine identity.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const count=(o,k)=>own(o,k)?o[k]:0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const actor=(s,a)=>typeof a==='string'&&own(s.actors,a)&&!!s.actors[a].living;
export const deceased=(s,a)=>!!s.lifecycles?.[a]?.death;
export const estateIntents=['bequeath','inherit'];
export function validateLifecycles(s){
 if(s.lifecycles!==undefined&&!rec(s.lifecycles))throw Error('invalid lifecycle registry');
 for(const [a,l] of Object.entries(s.lifecycles??{})){
  if(!actor(s,a)||!only(l,['ageSeconds','registeredAt','will','death','settlement'])||!uint(l.ageSeconds)||!uint(l.registeredAt)||l.registeredAt>s.time)throw Error('invalid lifecycle');
  if(l.will!==undefined&&(!only(l.will,['beneficiary','revision'])||!actor(s,l.will.beneficiary)||l.will.beneficiary===a||!uint(l.will.revision)||!l.will.revision||l.will.revision>s.revision))throw Error('invalid will');
  if(l.death!==undefined&&(!only(l.death,['time','revision','targetId'])||!uint(l.death.time)||l.death.time<l.registeredAt||l.death.time>s.time||!uint(l.death.revision)||!l.death.revision||l.death.revision>s.revision||!own(s.targets,l.death.targetId)||![s.targets[l.death.targetId].physical?.onSuccess,s.targets[l.death.targetId].physical?.onFailure].some(e=>e?.fatal)||s.actors[a].living.health.hp!==0||l.will?.revision>l.death.revision))throw Error('invalid death');
  if(l.settlement!==undefined&&(!l.death||!l.will||!only(l.settlement,['beneficiary','revision'])||l.settlement.beneficiary!==l.will.beneficiary||!uint(l.settlement.revision)||l.settlement.revision<=l.death.revision||l.settlement.revision>s.revision||count(s.economy?.balances,a)!==0||Object.keys(s.goods?.stocks[a]??{}).length))throw Error('invalid estate settlement');
 }
 for(const t of Object.values(s.targets))if(own(t,'estate')){
  const p=t.estate;if(!only(p,['kind','owner','beneficiary','seconds','cost','uses'])||!estateIntents.includes(p.kind)||!actor(s,p.owner)||!own(s.lifecycles,p.owner)||!actor(s,p.beneficiary)||p.owner===p.beneficiary||!uint(p.seconds)||!p.seconds||!uint(p.cost)||!uint(p.uses)||['physical','travel','social','healthCare','nativePractice','nativeChallenge','profession','context','goods','organisation','political','affiliation'].some(k=>own(t,k)))throw Error('invalid estate target');
 }
}
export function registerLifecycles(s,inputs){
 if(!own(inputs,'lifecycles'))return;
 const ls=s.lifecycles??={};for(const [a,l] of Object.entries(inputs.lifecycles)){
  if(!actor(s,a)||own(ls,a)||!only(l,['ageSeconds'])||!uint(l.ageSeconds))throw Error('invalid new lifecycle');
  ls[a]={ageSeconds:l.ageSeconds,registeredAt:s.time};
 }
}
export function recordDeath(s,a,targetId,health){
 if(!health?.fatal||health.hp!==0)return null;
 const l=s.lifecycles[a];l.death={time:s.time,revision:s.revision,targetId};
 return {...l.death};
}
export function prepareEstate(s,q,t){
 const p=t.estate;if(!p||p.kind!==q.intent)return {reason:'unsupported'};
 const l=s.lifecycles[p.owner];if(!p.uses)return {reason:'estate-unavailable'};
 if(p.kind==='bequeath'){
  if(q.actorId!==p.owner||l.death||deceased(s,p.beneficiary)||l.will?.beneficiary===p.beneficiary)return {reason:'estate-authority'};
 }else{
  if(q.actorId!==p.beneficiary||!l.death||l.settlement||l.will?.beneficiary!==q.actorId)return {reason:'estate-authority'};
  const b=s.economy?.balances,m=s.goods?.stocks,coins=count(b,p.owner),items=own(m,p.owner)?m[p.owner]:{};
  if(coins&&(!own(b,q.actorId)||b[q.actorId]>Number.MAX_SAFE_INTEGER-coins))return {reason:'estate-capacity'};
  if(Object.keys(items).length&&(!own(m,q.actorId)||Object.entries(items).some(([k,v])=>count(m[q.actorId],k)>Number.MAX_SAFE_INTEGER-v)))return {reason:'estate-capacity'};
  return {p,coins,items,runes:inheritableRunes(s,p.owner),action:{cost:p.cost,seconds:p.seconds,dc:0}};
 }
 return {p,action:{cost:p.cost,seconds:p.seconds,dc:0}};
}
export function applyEstate(s,q,{p,coins=0,items={},runes=[]}){
 const l=s.lifecycles[p.owner];s.targets[q.targetId].estate.uses--;
 if(p.kind==='bequeath')l.will={beneficiary:p.beneficiary,revision:s.revision};
 else{
  if(coins){s.economy.balances[p.owner]=0;s.economy.balances[q.actorId]+=coins;}
  if(Object.keys(items).length){const m=s.goods.stocks[q.actorId];for(const [k,v] of Object.entries(items))m[k]=count(m,k)+v;s.goods.stocks[p.owner]={};}
  inheritRunes(s,q.actorId,runes);
  l.settlement={beneficiary:q.actorId,revision:s.revision};
 }
 return {kind:p.kind,owner:p.owner,beneficiary:p.beneficiary,coins,items:{...items},...(runes.length?{runes:[...runes]}:{})};
}
export function lifecycleView(s,a){
 const l=s.lifecycles?.[a];if(!l)return {};
 const age=BigInt(l.ageSeconds)+BigInt((l.death?.time??s.time)-l.registeredAt);
 return {lifecycle:{ageSeconds:age<=BigInt(Number.MAX_SAFE_INTEGER)?Number(age):age.toString(),status:l.death?'deceased':s.actors[a].living.health.hp===0?'incapacitated':'living',...(l.death?{death:{...l.death}}:{}),...(l.will?{will:{...l.will}}:{}),...(l.settlement?{settlement:{...l.settlement}}:{})}};
}
