import {retainOrigin,remoteOrigin,survivingOrigin} from './soul-origin.mjs';
// SC-01 candidate apex mechanics. One identity, one chronology; body death remains final.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
export const apexStages=['true-soul','undying-soul','sovereign-soul','world-soul','astral-soul','primordial-soul'];
export const apexKinds=['integrate-identity','anchor-existence','prove-sovereignty','bind-world','trace-astral','unify-origin','mend-identity'];
export const apexConfig=()=>({costs:[12,15,18,20,22,30,10],repairEssence:5,repair:10,survivalCost:20,authority:12,resistance:8});
export const soulLimit=l=>l.apex?18:l.manifestation?12:8;
const rank=m=>m.proofs.length;
const realm=(s,k)=>s.world?.entities[k]?.kind==='realm';
const linked=(s,a)=>Object.values(s.divinities??{}).some(d=>d.mortal===a);
const field=(s,a,m,p)=>m.manifestations?.domain?.location===s.actors[a].location&&m.manifestations.domain.until>s.time&&m.manifestations.domain.until-s.time>=p.seconds;
export function apexAuthority(l,m){return rank(m)>=15?l.apex.authority:rank(m)>=12?l.manifestation.authority:0;}
export function validateApexLaw(l){const d=l.apex;if(d===undefined)return;if(!l.manifestation||!only(d,['costs','repairEssence','repair','survivalCost','authority','resistance'])||!Array.isArray(d.costs)||d.costs.length!==7||!d.costs.every(x=>int(x,1))||!['repairEssence','repair','survivalCost','authority','resistance'].every(k=>int(d[k],1))||d.authority<=l.manifestation.authority||d.authority>100)throw Error('invalid soul apex law');}
function structural(m,i){return i===0?m.open.includes('veil-2'):i===1?m.open.includes('veil-3'):i===5?m.open.length===268:true;}
export function apexEvidence(m,i){return structural(m,i)&&m.apex?.trials.includes(apexStages[i])===true;}
export function validateApexState(s,a,l,m){const d=m.apex,r=rank(m);if(d===undefined){if(r>12)throw Error('missing soul apex');return;}if(!l.apex||!only(d,['trials','anchor','world','astral','survival'])||!Array.isArray(d.trials)||!d.trials.length||d.trials.length>6||!d.trials.every((k,i)=>k===apexStages[i]&&r>=12+i&&structural(m,i))||((d.trials.length>=2)!==own(d,'anchor'))||d.anchor!==undefined&&!id(d.anchor)||((d.trials.length>=4)!==own(d,'world'))||d.world!==undefined&&!realm(s,d.world)||((d.trials.length>=5)!==own(d,'astral'))||d.astral!==undefined&&(!only(d.astral,['origin','fact'])||!realm(s,d.astral.origin)||d.astral.origin===d.world||s.world.facts[d.astral.fact]?.entityId!==d.world||!s.actors[a].knowledge.includes(d.astral.fact)))throw Error('invalid soul apex state');
 if(d.survival!==undefined){const death=s.lifecycles?.[a]?.death;if(r<14||!death||!only(d.survival,['revision','location'])||d.survival.revision!==death.revision||d.survival.location!==d.anchor||d.anchor!==s.actors[a].location)throw Error('invalid surviving soul');}}
export function validateApexTarget(s,l,p){const i=apexKinds.indexOf(p.kind);if(!l.apex||p.su!==l.apex.costs[i]||own(p,'stock')||own(p,'effort')||(i===4?!id(p.subject)||!own(s.world?.facts,p.subject):own(p,'subject')))throw Error('invalid soul apex target');}
export function prepareApex(s,a,l,m,p){const i=apexKinds.indexOf(p.kind),r=rank(m),d=m.apex,fail={reason:'soul-capability'},location=s.actors[a].location;
 if(i===6){if(r<13||m.integrity===100&&m.consciousness===100)return fail;if(m.essence<l.apex.repairEssence)return {reason:'soul-essence'};return null;}
 if(r!==12+i||d?.trials.length===i+1||!structural(m,i))return fail;
 if(i===0&&(m.integrity!==100||m.consciousness!==100||!field(s,a,m,p)))return fail;
 if(i===1&&!own(s.lifecycles,a))return {reason:'lifecycle-required'};
 if(i===2&&!field(s,a,m,p))return fail;
 if(i===3&&!realm(s,location))return fail;
 if(i===4&&(!realm(s,location)||location===d.world||s.world.facts[p.subject]?.entityId!==d.world||!s.actors[a].knowledge.includes(p.subject)))return fail;
 if(i===5&&(m.integrity!==100||m.consciousness!==100||location!==d.astral.origin))return fail;
 return null;}
export function applyApex(s,a,l,m,p,success){const i=apexKinds.indexOf(p.kind);if(i===6){m.essence-=l.apex.repairEssence;if(success){m.integrity=Math.min(100,m.integrity+l.apex.repair);m.consciousness=Math.min(m.integrity,m.consciousness+l.apex.repair);}return;}if(!success)return;const d=m.apex??={trials:[]};d.trials.push(apexStages[i]);if(i===1)d.anchor=s.actors[a].location;if(i===3)d.world=s.actors[a].location;if(i===4)d.astral={origin:s.actors[a].location,fact:p.subject};}
// Death is recorded first. Survival does not alter HP, inheritance, or mortal identity.
export function retainSoul(s,a,death){const m=s.souls?.[a],l=s.soulLaws?.[m?.law];if(!death||!l?.apex||rank(m)<14||m.apex.anchor!==s.actors[a].location||m.su<l.apex.survivalCost||!m.coherence||!m.integrity||!m.consciousness||linked(s,a))return retainOrigin(s,a,death);m.su-=l.apex.survivalCost;m.apex.survival={revision:death.revision,location:m.apex.anchor};return {location:m.apex.anchor,suDelta:-l.apex.survivalCost};}
const surviving=(s,a,m)=>!!m?.apex?.survival&&!!s.lifecycles?.[a]?.death&&!linked(s,a)&&m.coherence>0&&m.integrity>0&&m.consciousness>0;
const pure=t=>only(t,['location','progress','context','soulAccess'])&&t.context?.cost===0&&t.context.requiresKnowledge?.length>0&&t.context.successFacts?.length>0;
export function validateApexAccess(l,r,t){const mins={disembodied:14,world:16,astral:17,primordial:18};if(!own(mins,r.form))return false;const min=mins[r.form];if(!l.apex||r.minimum<min||(['disembodied','astral'].includes(r.form)&&!pure(t)))throw Error('invalid apex soul access');return true;}
export function disembodiedAction(s,q,t){return survivingOrigin(s,q,t)||q.intent==='attempt'&&t.soulAccess?.form==='disembodied'&&pure(t)&&surviving(s,q.actorId,s.souls?.[q.actorId]);}
export function remoteSoulAction(s,q,t){const m=s.souls?.[q.actorId];return remoteOrigin(s,q,t)||q.intent==='attempt'&&t.soulAccess?.form==='astral'&&pure(t)&&m?.apex?.astral?.origin===s.actors[q.actorId].location&&m.apex.world===t.location&&rank(m)>=17&&!s.lifecycles?.[q.actorId]?.death;}
export function apexAccess(s,a,m,r,t){const d=m.apex;switch(r.form){case 'disembodied':return surviving(s,a,m)?{modifier:0}:{reason:'soul-capability'};case 'world':return d?.world===s.actors[a].location?{modifier:m.authority}:{reason:'soul-capability'};case 'astral':return remoteSoulAction(s,{intent:'attempt',actorId:a},t)?{modifier:0}:{reason:'soul-capability'};case 'primordial':return {modifier:m.authority};default:return null;}}
export function resistSoulLoss(l,m,damage){if(!l.apex||rank(m)<18)return 0;const n=Math.min(damage,m.su,l.apex.resistance);m.su-=n;return n;}
export function apexView(s,a,m){const d=m.apex;if(!d)return {};return {apex:{...(d.anchor?{existenceAnchor:d.anchor}:{}),...(d.world?{world:d.world}:{}),...(d.astral?{astral:{...d.astral}}:{}),...(d.survival?{surviving:surviving(s,a,m)}:{})}};}
