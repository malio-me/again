// Identity links do not merge actors, knowledge, health, resources or estates.
import {deceased} from './lifecycle.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const label=x=>typeof x==='string'&&x.trim().length>0;
const actor=(s,a)=>id(a)&&own(s.actors,a)&&!!s.actors[a].living;
const linked=(s,a)=>Object.entries(s.divinities??{}).find(([,d])=>d.mortal===a);
export const divineIntents=['ascend'];
export function validateDivinities(s){
 if(s.divinities!==undefined&&!rec(s.divinities))throw Error('invalid divinities');
 for(const [a,v] of Object.entries(s.actors))if(v.living?.origin==='divine'&&!own(s.divinities,a))throw Error('unregistered divine identity');
 const mortals=new Set();
 for(const [a,d] of Object.entries(s.divinities??{})){
  if(!actor(s,a)||!only(d,['origin','mortal','revision','targetId','dp'])||!['traditional','living','postmortem'].includes(d.origin)||!uint(d.dp)||!uint(d.revision)||!d.revision||d.revision>s.revision||s.actors[a].living.origin!=='divine')throw Error('invalid divine identity');
  if(d.origin==='traditional'){if(own(d,'mortal')||own(d,'targetId'))throw Error('traditional origin has no mortal link');}
  else{const p=s.targets[d.targetId]?.ascension;if(!actor(s,d.mortal)||d.mortal===a||own(s.divinities,d.mortal)||mortals.has(d.mortal)||!p||p.mortal!==d.mortal||p.divineId!==a||p.mode!==d.origin||!own(s.lifecycles,d.mortal)||s.actors[a].controller!==s.actors[d.mortal].controller||d.origin==='postmortem'&&(!deceased(s,d.mortal)||s.lifecycles[d.mortal].death.revision>=d.revision))throw Error('invalid mortal link');mortals.add(d.mortal);}
 }
 for(const t of Object.values(s.targets))if(own(t,'ascension')){
  const p=t.ascension;
  if(!only(p,['mortal','divineId','mode','name','realm','maxHp','seconds','cost','proof'])||!actor(s,p.mortal)||!own(s.lifecycles,p.mortal)||own(s.divinities,p.mortal)||!id(p.divineId)||p.divineId===p.mortal||own(s.actors,p.divineId)&&s.divinities?.[p.divineId]?.mortal!==p.mortal||!['living','postmortem'].includes(p.mode)||!label(p.name)||!id(p.realm)||p.realm===t.location||!uint(p.maxHp)||!p.maxHp||!uint(p.seconds)||!p.seconds||!uint(p.cost)||p.mode==='postmortem'&&p.cost!==0||!only(p.proof,['law','discipline','capability'])||!Object.values(p.proof).every(label)||!['law','discipline','capability'].every(k=>label(p.proof[k]))||['physical','travel','social','healthCare','nativePractice','nativeChallenge','profession','context','goods','organisation','political','estate','affiliation','opportunity'].some(k=>own(t,k)))throw Error('invalid ascension target');
 }
}
export function registerDivinities(s,inputs){
 if(!own(inputs,'divinities'))return;
 const ds=s.divinities??={};
 for(const [a,d] of Object.entries(inputs.divinities)){
  if(!own(inputs.actors,a)||own(ds,a)||!only(d,['origin'])||d.origin!=='traditional'||s.actors[a].living.origin!=='divine')throw Error('invalid traditional divine origin');
  ds[a]={origin:'traditional',revision:s.revision,dp:0};
 }
}
export function prepareAscension(s,q,t){
 const p=t.ascension;if(!p||q.intent!=='ascend'||q.actorId!==p.mortal)return {reason:'unsupported'};
 const a=s.actors[q.actorId];
 if(linked(s,q.actorId)||own(s.actors,p.divineId))return {reason:'already-ascended'};
 if(deceased(s,q.actorId)!==(p.mode==='postmortem'))return {reason:'ascension-state'};
 if(!a.living.evidence?.some(e=>e.kind==='demonstrate'&&e.law===p.proof.law&&e.discipline===p.proof.discipline&&e.capability===p.proof.capability))return {reason:'ascension-capability'};
 return {p,action:{cost:p.cost,seconds:p.seconds,dc:0}};
}
export function applyAscension(s,q,{p}){
 const a=s.actors[q.actorId],b={controller:a.controller,location:p.realm,mana:0,attribute:10,proficiency:0,knowledge:[],living:{name:p.name,origin:'divine',health:{hp:p.maxHp,maxHp:p.maxHp,injuries:[]}}};
 if(a.agency)b.agency={personality:{...a.agency.personality},relationships:{},goals:[],memory:[],consents:[],shareable:[],carePolicy:a.agency.carePolicy,...(a.agency.routine?{routine:{interval:a.agency.routine.interval,nextAt:s.time}}:{})};
 s.actors[p.divineId]=b;
 (s.divinities??={})[p.divineId]={origin:p.mode,mortal:q.actorId,revision:s.revision,targetId:q.targetId,dp:0};
 return {divineId:p.divineId,origin:p.mode};
}
export function divineView(s,a){
 const d=s.divinities?.[a],l=linked(s,a);
 if(d)return {divine:{origin:d.origin,dp:d.dp,...(d.mortal?{mortal:d.mortal}:{})}};
 return l?{divineLink:{actorId:l[0],origin:l[1].origin}}:{};
}
