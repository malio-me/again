import {divineIntents} from './divine-identity.mjs';
import {estateIntents} from './lifecycle.mjs';
import {politicalIntents} from './politics.mjs';
import {hasCredential} from './professions.mjs';
import {validateRoutine,opportunityGoals,achieved,advanceRoutine} from './world-routines.mjs';
// Private NPC state. Trusted campaign setup defines motives, goals and boundaries.
// Scoring and thresholds are provisional; they are not setting-wide personality laws.
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const label=x=>typeof x==='string'&&x.trim().length>0;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const bounded=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const unique=xs=>Array.isArray(xs)&&xs.every(label)&&new Set(xs).size===xs.length;
const traits=['ambition','diligence','caution','compassion','sociability'];
const dimensions=['trust','respect','affection','fear','resentment','loyalty','dependence','compatibility'];
const motives=['growth','survival','duty','aid','social'];
const intents=['practice','demonstrate','awaken','rest','treat','interact','request-care','move','work','qualify','apprentice','attempt','craft','buy','sell','gather','join','leave','appoint','contribute','withdraw',...politicalIntents,...estateIntents,...divineIntents,'cultivate-martial','cultivate-soul','cultivate-arcane','cultivate-runic'];
const pair=(actorId,targetId)=>JSON.stringify([actorId,targetId]);
export function validateAgency(s,actorId){
 const a=s.actors[actorId],n=a.agency;
 if(!a.living||!rec(n)||!rec(n.personality)||!traits.every(k=>bounded(n.personality[k],0,100))||!rec(n.relationships)||!Array.isArray(n.goals)||!Array.isArray(n.memory)||!Array.isArray(n.consents)||!unique(n.shareable)||!['never','trusted','open'].includes(n.carePolicy))throw Error('invalid NPC agency');
 if(Object.values(s.actors).some(b=>b.controller===a.controller&&!Object.hasOwn(b,'agency')))throw Error('NPC controller shared with non-NPC');
 for(const [other,r] of Object.entries(n.relationships))if(!id(other)||other===actorId||!Object.hasOwn(s.actors,other)||!rec(r)||!dimensions.every(k=>bounded(r[k],-100,100)))throw Error('invalid NPC relationship');
 validateRoutine(n);
 const goals=new Set();
 for(const g of n.goals){if(!rec(g)||!id(g.id)||goals.has(g.id)||!intents.includes(g.intent)||!id(g.targetId)||!Object.hasOwn(s.targets,g.targetId)||!motives.includes(g.motive)||!bounded(g.priority,0,100)||typeof g.repeat!=='boolean'||typeof g.done!=='boolean'||g.repeat&&g.done||g.requiresKnowledge!==undefined&&!label(g.requiresKnowledge))throw Error('invalid NPC goal');goals.add(g.id);}
 for(const e of n.memory)if(!rec(e)||!uint(e.revision)||e.revision===0||e.revision>s.revision||!uint(e.time)||e.time>s.time||!id(e.actorId)||!Object.hasOwn(s.actors,e.actorId)||!id(e.targetId)||!intents.includes(e.intent)||!label(e.outcome))throw Error('invalid NPC memory');
 const grants=new Set();
 for(const c of n.consents){if(!rec(c)||!id(c.actorId)||c.actorId===actorId||!Object.hasOwn(s.actors,c.actorId)||!id(c.targetId)||s.targets[c.targetId]?.healthCare?.patient!==actorId||!uint(c.expiresAt)||!uint(c.revision)||c.revision===0||c.revision>s.revision||grants.has(pair(c.actorId,c.targetId)))throw Error('invalid NPC consent');grants.add(pair(c.actorId,c.targetId));}
}
export function validateSocial(s,t){
 const p=t.social;
 if(!rec(p)||!id(p.npc)||!s.actors[p.npc]?.agency||!['greet','request-knowledge'].includes(p.kind)||!uint(p.seconds)||p.seconds===0||p.kind==='request-knowledge'&&!label(p.topic)||p.kind==='greet'&&Object.hasOwn(p,'topic')||t.healthCare||t.nativePractice||t.nativeChallenge||t.physical)throw Error('invalid social target');
}
function relation(n,other){return n.relationships[other]??Object.fromEntries(dimensions.map(k=>[k,0]));}
function adjust(n,other,delta){const r=n.relationships[other]??=relation(n,other);for(const [k,v] of Object.entries(delta))r[k]=Math.max(-100,Math.min(100,r[k]+v));}
function remember(s,n,actorId,targetId,intent,outcome){n.memory.push({revision:s.revision,time:s.time,actorId,targetId,intent,outcome});}
export function rankedGoals(s,actorId){
 const a=s.actors[actorId],n=a.agency,p=n.personality,h=a.living.health;
 const score={growth:p.ambition+p.diligence,survival:p.caution+Math.floor(100*(h.maxHp-h.hp)/h.maxHp),duty:p.diligence,aid:p.compassion,social:p.sociability};
 return [...n.goals.filter(g=>!g.done&&(g.nextAt??0)<=s.time&&(!g.requiresKnowledge||a.knowledge.includes(g.requiresKnowledge))),...opportunityGoals(s,a)].map(g=>({g,score:g.priority+score[g.motive]})).sort((a,b)=>b.score-a.score||(a.g.id<b.g.id?-1:a.g.id>b.g.id?1:0)).map(x=>x.g);
}
export function finishGoal(s,actorId,goal,targetId,intent,result,traveling=false){
 const a=s.actors[actorId],n=a.agency,g=goal.source==='opportunity'?goal:n.goals.find(g=>g.id===goal.id);
 if(!traveling&&achieved(result)&&!g.repeat)g.done=true;
 advanceRoutine(a,g,s.time,traveling);
 remember(s,n,actorId,targetId,intent,result.social?.outcome??(result.success?'success':'failure'));
}
function willingCare(patient,actorId){
 const n=patient.agency,h=patient.living.health,r=relation(n,actorId);
 if(h.hp===0||n.carePolicy==='never'||h.hp===h.maxHp&&!h.injuries.length)return false;
 const disposition=r.trust-r.resentment;
 return disposition>=(n.carePolicy==='trusted'?20+Math.floor(n.personality.caution/4):-20);
}
export function hasCareConsent(s,patientId,actorId,targetId){
 const p=s.actors[patientId];return willingCare(p,actorId)&&p.agency.consents.some(c=>c.actorId===actorId&&c.targetId===targetId&&c.expiresAt>=s.time);
}
export function completeCare(s,patientId,actorId,targetId){
 if(patientId===actorId)return;
 const n=s.actors[patientId].agency;if(!n)return;
 n.consents=n.consents.filter(c=>c.actorId!==actorId||c.targetId!==targetId);
 adjust(n,actorId,{trust:3,respect:1});remember(s,n,actorId,targetId,'treat','treated');
}
export function prepareInteraction(s,a,t,q){
 const consent=q.intent==='request-care',p=consent?t.healthCare:t.social;
 if(!p||consent&&(p.kind!=='treat'||!p.consentWindow))return {reason:'unsupported'};
 if(consent&&p.credential&&!hasCredential(a,p.credential))return {reason:'professional-capability'};
 const npcId=consent?p.patient:p.npc,npc=s.actors[npcId];
 if(!npc?.agency||npcId===q.actorId)return {reason:'unsupported'};
 if(npc.location!==a.location)return {reason:'access'};
 if(npc.living.health.hp===0)return {reason:'patient-unresponsive'};
 const seconds=consent?p.consentSeconds:p.seconds;
 if(consent&&(!p.uses||s.time>Number.MAX_SAFE_INTEGER-seconds-p.consentWindow))return {reason:!p.uses?'supplies':'overflow'};
 const n=npc.agency,r=relation(n,q.actorId),disposition=r.trust-r.resentment;
 let outcome,topic;
 if(consent)outcome=willingCare(npc,q.actorId)?'accepted':'declined';
 else if(p.kind==='greet')outcome=disposition+n.personality.sociability>=25?'welcomed':'reserved';
 else {outcome=n.shareable.includes(p.topic)&&npc.knowledge.includes(p.topic)&&disposition>=20+Math.floor(n.personality.caution/4)?'shared':'declined';if(outcome==='shared')topic=p.topic;}
 return {npcId,outcome,topic,window:consent?p.consentWindow:0,action:{cost:0,seconds,dc:0}};
}
export function applyInteraction(s,q,p){
 const n=s.actors[p.npcId].agency;
 if(q.intent==='request-care'){
  n.consents=n.consents.filter(c=>c.actorId!==q.actorId||c.targetId!==q.targetId);
  if(p.outcome==='accepted')n.consents.push({actorId:q.actorId,targetId:q.targetId,expiresAt:s.time+p.window,revision:s.revision});
 }else if(p.outcome==='welcomed'&&!n.memory.some(e=>e.actorId===q.actorId&&e.intent==='interact'&&e.outcome==='welcomed'))adjust(n,q.actorId,{trust:1});
 else if(p.outcome==='shared'&&!s.actors[q.actorId].knowledge.includes(p.topic))s.actors[q.actorId].knowledge.push(p.topic);
 remember(s,n,q.actorId,q.targetId,q.intent,p.outcome);
 return {npcId:p.npcId,outcome:p.outcome,...(p.topic?{topic:p.topic}:{})};
}
