import {estateIntents} from './lifecycle.mjs';
import {politicalIntents} from './politics.mjs';
// Trusted world definitions. Movement, opportunity consumption and routine time
// are consequences of the existing transaction, not a second simulation.
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const label=x=>typeof x==='string'&&x.trim().length>0;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const tags=x=>Array.isArray(x)&&x.every(label)&&new Set(x).size===x.length;
const motives=['growth','survival','duty','aid','social'];
const intents=['practice','demonstrate','awaken','rest','treat','interact','work','qualify','apprentice','craft','buy','sell','gather','join','leave','appoint','contribute','withdraw',...politicalIntents,...estateIntents,'cultivate-martial','cultivate-soul','cultivate-arcane','cultivate-runic'];
export function validateWorldTarget(t){
 if(Object.hasOwn(t,'travel')){
  const r=t.travel;
  if(!rec(r)||!id(r.to)||r.to===t.location||!uint(r.cost)||!uint(r.seconds)||!r.seconds||r.knowledge!==undefined&&!label(r.knowledge)||r.requires!==undefined&&!tags(r.requires)||['physical','healthCare','nativePractice','nativeChallenge','social','opportunity','profession','goods','organisation','political'].some(k=>Object.hasOwn(t,k)))throw Error('invalid travel route');
 }
 if(Object.hasOwn(t,'opportunity')){
  const o=t.opportunity;
  if(!rec(o)||!intents.includes(o.intent)||!motives.includes(o.motive)||!uint(o.priority)||o.priority>100||!label(o.knowledge)||!uint(o.opensAt)||!uint(o.closesAt)||o.closesAt<=o.opensAt||!uint(o.uses))throw Error('invalid opportunity');
  const compatible=t.runic?o.intent==='cultivate-runic':t.arcane?o.intent==='cultivate-arcane':t.soul?o.intent==='cultivate-soul':t.martial?o.intent==='cultivate-martial':t.estate?t.estate.kind===o.intent:t.political?t.political.kind===o.intent:t.organisation?t.organisation.kind===o.intent:t.goods?t.goods.kind===o.intent:t.profession?t.profession.kind===o.intent:o.intent==='practice'?!t.healthCare&&!t.social&&(!t.nativeChallenge||!!t.nativePractice):['demonstrate','awaken'].includes(o.intent)?t.nativeChallenge?.kind===o.intent:['rest','treat'].includes(o.intent)?t.healthCare?.kind===o.intent:!!t.social;
  if(!compatible)throw Error('opportunity action mismatch');
 }
}
export function validateRoutine(n){
 if(Object.hasOwn(n,'routine')){const r=n.routine;if(!rec(r)||!uint(r.interval)||!r.interval||!uint(r.nextAt))throw Error('invalid NPC routine');}
 for(const g of n.goals){if(!rec(g)||Object.hasOwn(g,'source'))throw Error('invalid NPC goal');if(g.cooldown!==undefined&&(!uint(g.cooldown)||!g.cooldown)||g.nextAt!==undefined&&(!uint(g.nextAt)||!g.cooldown))throw Error('invalid goal cooldown');}
}
export function targetLocation(s,t){return t.social?s.actors[t.social.npc].location:t.location;}
export function opportunityIntent(t,intent){return t.opportunity.intent===intent||t.opportunity.intent==='treat'&&intent==='request-care';}
export function opportunityAvailable(s,a,t){const o=t.opportunity;return !!o&&o.uses>0&&s.time>=o.opensAt&&s.time<o.closesAt&&a.knowledge.includes(o.knowledge);}
export function opportunityGoals(s,a){return Object.entries(s.targets).filter(([id,t])=>opportunityAvailable(s,a,t)&&!a.agency.goals.some(g=>g.targetId===id&&g.intent===t.opportunity.intent)).map(([targetId,t])=>({id:targetId,source:'opportunity',targetId,intent:t.opportunity.intent,motive:t.opportunity.motive,priority:t.opportunity.priority,repeat:true,done:false}));}
export function prepareTravel(a,t){
 const r=t.travel;if(!r)return {reason:'unsupported'};
 if(r.knowledge&&!a.knowledge.includes(r.knowledge))return {reason:'route-unknown'};
 if(a.living?.health.hp===0||r.requires?.length&&(!a.living||a.living.health.injuries.some(i=>i.blocks?.some(k=>r.requires.includes(k)))))return {reason:'physical-capability'};
 return {to:r.to,action:{cost:r.cost,seconds:r.seconds,dc:0}};
}
// Reverse shortest-time distances over known, presently affordable routes.
// Every executed leg is independently checked again; no speculative movement.
export function routeToward(s,a,destination){
 if(a.location===destination)return [];
 const routes=Object.entries(s.targets).filter(([,t])=>t.travel&&t.travel.cost<=a.mana&&!prepareTravel(a,t).reason);
 const dist=new Map([[destination,0]]);
 for(let i=0;i<routes.length;i++){
  let changed=false;
  for(const [,t] of routes){const d=dist.get(t.travel.to);if(d===undefined||d>Number.MAX_SAFE_INTEGER-t.travel.seconds)continue;const v=d+t.travel.seconds;if(v<(dist.get(t.location)??Infinity)){dist.set(t.location,v);changed=true;}}
  if(!changed)break;
 }
 return routes.filter(([,t])=>t.location===a.location&&dist.has(t.travel.to)&&dist.get(t.travel.to)<dist.get(a.location)).sort(([i,x],[j,y])=>x.travel.seconds+dist.get(x.travel.to)-(y.travel.seconds+dist.get(y.travel.to))||(i<j?-1:i>j?1:0)).map(([id])=>id);
}
export function achieved(result){return result.success&&(!result.social||['welcomed','shared','accepted'].includes(result.social.outcome));}
export function due(a,time){return !a.agency.routine||a.agency.routine.nextAt<=time;}
export function routineFits(a,g,end,traveling){return end<=Number.MAX_SAFE_INTEGER-(a.agency.routine?.interval??0)&&end<=Number.MAX_SAFE_INTEGER-(traveling?0:g.cooldown??0);}
export function advanceRoutine(a,g,time,traveling){if(a.agency.routine)a.agency.routine.nextAt=time+a.agency.routine.interval;if(!traveling&&g.source!=='opportunity'&&g.cooldown)g.nextAt=time+g.cooldown;}
