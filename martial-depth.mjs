import {architectureTechniqueCost} from './martial-architecture.mjs';
import {weaponTransfer} from './martial-supreme.mjs';
import {apexStudyAllowed,apexUse} from './martial-apex.mjs';
import {embodimentStudyAllowed,embodimentUseAllowed} from './martial-embodiment.mjs';
// Advanced martial anatomy and techniques build on the existing Vital Force owner.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const ids=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const empty=()=>({refined:{},sea:false,techniques:{}});
export const deepKinds=['refine-pathway','form-dantian','study-technique','prove-technique'];
export function validateDepthLaw(l){
 if(l.depth===undefined)return;const d=l.depth;
 if(!only(d,['refinement','dantian'])||!rec(d.refinement)||!only(d.dantian,['requires','reserve','cost'])||!ids(d.dantian.requires)||!d.dantian.requires.length||!int(d.dantian.reserve,1)||!int(d.dantian.cost,1))throw Error('invalid dantian law');
 for(const [k,v] of Object.entries(d.refinement))if(!own(l.pathways,k)||!int(v,1))throw Error('invalid refinement benchmark');
 if(!d.dantian.requires.every(k=>own(d.refinement,k)))throw Error('invalid dantian prerequisites');
}
export function registerTechniques(s,inputs){
 if(!own(inputs,'martialTechniques'))return;const ts=s.martialTechniques??={};
 for(const [k,t] of Object.entries(inputs.martialTechniques)){if(!id(k)||own(ts,k))throw Error('duplicate martial technique');ts[k]=structuredClone(t);}
}
function tech(s,k,l){const t=own(s.martialTechniques,k)?s.martialTechniques[k]:null;return t?.law===l?t:null;}
function eligible(m,t){return m.awake&&(!t.sea||m.depth?.sea)&&t.pathways.every(k=>m.open.includes(k));}
export function validateTechniques(s){
 if(s.martialTechniques!==undefined&&!rec(s.martialTechniques))throw Error('invalid martial techniques');
 for(const [k,t] of Object.entries(s.martialTechniques??{}))if(!id(k)||!only(t,['law','name','pathways','sea','benchmark','vitalCost','modifier','applications','knowledge'])||!own(s.martialLaws,t.law)||typeof t.name!=='string'||!t.name.trim()||!ids(t.pathways)||!t.pathways.length||!t.pathways.every(p=>own(s.martialLaws[t.law].pathways,p))||typeof t.sea!=='boolean'||t.sea&&!s.martialLaws[t.law].depth||!int(t.benchmark,1)||!int(t.vitalCost,1)||!int(t.modifier,1,100)||!ids(t.applications)||!t.applications.length||t.knowledge!==undefined&&(!id(t.knowledge)||!own(s.world?.facts,t.knowledge)))throw Error('invalid martial technique');
 for(const t of Object.values(s.targets))if(own(t,'martialUse')){const u=t.martialUse,x=tech(s,u?.technique,u?.law);if(!only(u,['law','technique','application'])||!x||!x.applications.includes(u.application)||!t.context||t.martial)throw Error('invalid martial application');}
}
export function validateDepth(s,m){
 if(m.depth===undefined)return;const d=m.depth,l=s.martialLaws[m.law];
 if(!only(d,['refined','sea','techniques'])||!rec(d.refined)||typeof d.sea!=='boolean'||!rec(d.techniques)||!m.awake)throw Error('invalid martial depth');
 for(const [k,v] of Object.entries(d.refined))if(!m.open.includes(k)||!own(l.depth?.refinement,k)||!int(v,1,l.depth.refinement[k]))throw Error('invalid pathway refinement');
 if(d.sea&&(!l.depth||!l.depth.dantian.requires.every(k=>d.refined[k]===l.depth.refinement[k])))throw Error('invalid dantian state');
 for(const [k,v] of Object.entries(d.techniques)){const t=tech(s,k,m.law);if(!t||!eligible(m,t)||!embodimentStudyAllowed(l,m,k)||!apexStudyAllowed(l,m,k)||!only(v,['practice','proven'])||!int(v.practice,1,t.benchmark)||typeof v.proven!=='boolean'||v.proven&&v.practice!==t.benchmark)throw Error('invalid technique mastery');}
}
export const seaReserve=(l,m)=>m.depth?.sea?l.depth.dantian.reserve:0;
export function validateDepthTarget(s,p,l){
 if(p.kind==='refine-pathway'){if(!own(l.depth?.refinement,p.subject)||!int(p.effort,1,100)||!int(p.vitalCost,1))throw Error('invalid refinement target');}
 else if(p.kind==='form-dantian'){if(!l.depth||own(p,'subject')||own(p,'effort')||p.vitalCost!==l.depth.dantian.cost)throw Error('invalid dantian target');}
 else{const t=tech(s,p.subject,p.law);if(!t||p.vitalCost!==t.vitalCost||(p.kind==='study-technique'?!int(p.effort,1,100):own(p,'effort')))throw Error('invalid technique target');}
}
export function prepareDepth(s,m,p,learning,a){
 const d=m.depth??empty(),l=s.martialLaws[m.law];let gain=0,transfer=null;
 if(!m.awake)return {reason:'martial-capability'};
 if(p.kind==='refine-pathway'){if(!m.open.includes(p.subject))return {reason:'martial-capability'};gain=Math.min(l.depth.refinement[p.subject]-(d.refined[p.subject]??0),p.effort*learning);if(!gain)return {reason:'benchmark-ready'};}
 else if(p.kind==='form-dantian'){if(d.sea||!l.depth.dantian.requires.every(k=>d.refined[k]===l.depth.refinement[k]))return {reason:'martial-capability'};}
 else{const t=tech(s,p.subject,m.law),v=d.techniques[p.subject];if(!eligible(m,t)||!embodimentStudyAllowed(l,m,p.subject)||!apexStudyAllowed(l,m,p.subject)||t.knowledge&&!s.actors[a].knowledge.includes(t.knowledge))return {reason:'martial-capability'};
  if(p.kind==='study-technique'){transfer=weaponTransfer(s,a,p.subject,p.seconds);gain=Math.min(t.benchmark-(v?.practice??0),p.effort*learning+(transfer?.practice??0));if(!gain)return {reason:'benchmark-ready'};}
  if(p.kind==='prove-technique'&&(v?.practice!==t.benchmark||v.proven))return {reason:'martial-capability'};
 }
 return {gain,transfer};
}
export function applyDepth(m,p,gain){const d=m.depth??=empty();if(p.kind==='refine-pathway')d.refined[p.subject]=(d.refined[p.subject]??0)+gain;else if(p.kind==='form-dantian')d.sea=true;else if(p.kind==='study-technique'){const v=d.techniques[p.subject]??={practice:0,proven:false};v.practice+=gain;}else if(p.kind==='prove-technique')d.techniques[p.subject].proven=true;}
export function prepareTechniqueUse(s,q,t){
 const u=t.martialUse;if(!u)return null;const m=s.martial?.[q.actorId],x=tech(s,u.technique,u.law);
 if(!m||m.law!==u.law||!m.depth?.techniques[u.technique]?.proven||!eligible(m,x)||!embodimentUseAllowed(s.martialLaws[m.law],m,u.technique,u.application))return {reason:'technique-capability'};
 const apex=apexUse(s,q.actorId,s.martialLaws[m.law],m,u,t.context.seconds);if(apex.reason)return apex;
 const cost=architectureTechniqueCost(s.martialLaws[m.law],m,u.application,x.vitalCost);if(m.vital<cost)return {reason:'vital-force'};return {technique:u.technique,cost,modifier:x.modifier+apex.modifier};
}
export function applyTechniqueUse(s,q,p){s.martial[q.actorId].vital-=p.cost;return {...(p.intent?{intent:p.intent}:{technique:p.technique}),vitalDelta:-p.cost,modifier:p.modifier};}
