import {registerRunic} from './runic.mjs';
import {registerArcane} from './arcane.mjs';
import {registerSoul} from './soul.mjs';
import {registerInheritance,validateInheritance} from './inheritance.mjs';
import {registerSupremeBirths,validateSupremeBirths} from './supreme-birth.mjs';
import {registerHigh} from './martial-high.mjs';
import {registerTechniques} from './martial-depth.mjs';
import {registerMartial} from './martial.mjs';
import {registerImmersion,calendarDate} from './immersion.mjs';
import {registerBackgrounds} from './character-history.mjs';
import {registerDivinities} from './divine-identity.mjs';
import {registerLifecycles,deceased} from './lifecycle.mjs';
import {registerFamilies} from './families.mjs';
import {registerOrganisations} from './organisations.mjs';
import {registerGoods} from './goods.mjs';
// GM authors world definitions; only the shared resolver commits consequential actions.
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const factId=x=>id(x)&&x.startsWith('fact-')&&x.length>5;
const text=x=>typeof x==='string'&&x.trim().length>0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const only=(o,keys)=>rec(o)&&Object.keys(o).every(k=>keys.includes(k));
const list=(xs,check)=>Array.isArray(xs)&&xs.every(check)&&new Set(xs).size===xs.length;
const json=(x,d=0)=>d<=30&&(x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||Array.isArray(x)&&x.every(v=>json(v,d+1))||rec(x)&&Object.entries(x).every(([k,v])=>!['__proto__','constructor','prototype'].includes(k)&&json(v,d+1)));
export const emptyWorld=gm=>({gm,entities:{},facts:{}});
export const gmAuthorized=(s,principal)=>id(principal)&&s.world?.gm===principal;
const catalog=(s,kind)=>({entity:s.world?.entities,actor:s.actors,target:s.targets,profession:s.economy?.professions})[kind];
function linkExists(s,l){return only(l,['kind','id'])&&['entity','actor','target','profession'].includes(l.kind)&&id(l.id)&&own(catalog(s,l.kind),l.id);}
export function validateRegistry(s){
 validateSupremeBirths(s);validateInheritance(s);
 if(!own(s,'world')){if(Object.values(s.targets).some(t=>own(t,'context')))throw Error('context requires GM world');return;}
 const w=s.world;
 if(!only(w,['gm','entities','facts'])||!id(w.gm)||!rec(w.entities)||!rec(w.facts)||Object.values(s.actors).some(a=>a.controller===w.gm))throw Error('invalid GM world authority');
 for(const [k,e] of Object.entries(w.entities)){
  if(!id(k)||!only(e,['kind','name','summary','links','revision'])||!id(e.kind)||!text(e.name)||!text(e.summary)||!uint(e.revision)||e.revision>s.revision||!Array.isArray(e.links)||!e.links.every(l=>linkExists(s,l))||new Set(e.links.map(l=>JSON.stringify([l.kind,l.id]))).size!==e.links.length)throw Error('invalid world entity');
 }
 for(const [k,f] of Object.entries(w.facts))if(!factId(k)||!only(f,['entityId','text','kind','discovery','revision'])||!id(f.entityId)||!own(w.entities,f.entityId)||!text(f.text)||!['fact','rumour','belief'].includes(f.kind)||!['narrative','resolved'].includes(f.discovery)||!uint(f.revision)||f.revision>s.revision)throw Error('invalid world fact');
 for(const t of Object.values(s.targets))if(own(t,'context'))validateContext(s,t);
}
// Additive, atomic registration. Existing mechanical values are never patched here.
export function applyRegistration(s,inputs){
 if(!only(inputs,['entities','facts','actors','targets','professions','accounts','items','recipes','stocks','organisations','families','kinship','lifecycles','divinities','backgrounds','calendars','personas','martialLaws','martialEnroll','martialTechniques','martialHigh','supremeInheritances','birthRegions','inheritanceCatalog','inheritancePools','inheritanceGenerate','soulLaws','soulEnroll','arcaneLaws','arcaneSpells','arcaneEnroll','runicLaws','runicPatterns','runicSites','runicEnroll'])||!json(inputs))throw Error('invalid registration');
 const maps=['entities','facts','actors','targets','professions','items','recipes','stocks','organisations','families','kinship','lifecycles','divinities','backgrounds','calendars','personas','martialLaws','martialEnroll','martialTechniques','martialHigh','supremeInheritances','birthRegions','inheritanceCatalog','inheritancePools','inheritanceGenerate','soulLaws','soulEnroll','arcaneLaws','arcaneSpells','arcaneEnroll','runicLaws','runicPatterns','runicSites','runicEnroll'];
 let count=0;
 for(const k of maps)if(own(inputs,k)){if(!rec(inputs[k]))throw Error('invalid registration map');count+=Object.keys(inputs[k]).length;}
 if(own(inputs,'accounts')){if(!list(inputs.accounts,id))throw Error('invalid accounts');count+=inputs.accounts.length;}
 if(!count||count>100)throw Error('invalid registration size');
 const add=(dest,entries,transform)=>{for(const [k,v] of Object.entries(entries??{})){if(!id(k)||own(dest,k))throw Error('duplicate or invalid identity');dest[k]=transform(v,k);}};
 const copy=v=>structuredClone(v);
 add(s.world.entities,inputs.entities,(v)=>{if(!rec(v)||own(v,'revision'))throw Error('invalid new entity');return {...copy(v),revision:s.revision};});
 add(s.world.facts,inputs.facts,(v,k)=>{if(!factId(k)||!rec(v)||own(v,'revision')||Object.values(s.actors).some(a=>a.knowledge.includes(k)))throw Error('invalid new fact');return {...copy(v),revision:s.revision};});
 if(own(inputs,'professions')||own(inputs,'accounts'))s.economy??={balances:{},professions:{}};
 if(inputs.professions)add(s.economy.professions,inputs.professions,copy);
 add(s.actors,inputs.actors,v=>{
  if(!rec(v)||!v.agency||!v.living||own(v,'career')||v.living.evidence?.length||v.living.practiceRewards?.length||v.agency.memory?.length||v.agency.consents?.length||v.agency.goals?.some(g=>g.done)||v.knowledge?.some(k=>factId(k)&&!own(s.world.facts,k)))throw Error('invalid new NPC');
  return copy(v);
 });
 add(s.targets,inputs.targets,v=>{if(!rec(v)||v.progress!==0||v.context&&v.context.uses!==1||v.healthCare?.patient!==undefined&&!own(s.actors,v.healthCare.patient))throw Error('invalid new target');return copy(v);});
 for(const k of inputs.accounts??[]){if(own(s.economy.balances,k)||!own(s.actors,k)&&!own(s.world.entities,k))throw Error('invalid new account');s.economy.balances[k]=0;}
 registerGoods(s,inputs);registerOrganisations(s,inputs);registerFamilies(s,inputs);registerInheritance(s,inputs);registerLifecycles(s,inputs);registerDivinities(s,inputs);registerBackgrounds(s,inputs);registerImmersion(s,inputs);registerMartial(s,inputs);registerTechniques(s,inputs);registerHigh(s,inputs);registerSoul(s,inputs);registerArcane(s,inputs);registerRunic(s,inputs);
 const births=registerSupremeBirths(s,inputs);
 return {...(births.length?{births}:{}),registered:Object.fromEntries(maps.map(k=>[k,Object.keys(inputs[k]??{})])),accounts:[...(inputs.accounts??[])]};
}
// Narratively established observations only; not an alternative to resolving uncertainty.
export function applyReveal(s,inputs){
 if(deceased(s,inputs.actorId)||!only(inputs,['actorId','facts'])||!id(inputs.actorId)||!own(s.actors,inputs.actorId)||!list(inputs.facts,factId)||!inputs.facts.length||inputs.facts.some(k=>!own(s.world.facts,k)||s.world.facts[k].discovery!=='narrative'))throw Error('invalid revelation');
 const a=s.actors[inputs.actorId],learned=inputs.facts.filter(k=>!a.knowledge.includes(k));
 if(!learned.length)throw Error('already known');a.knowledge.push(...learned);return {actorId:inputs.actorId,learned};
}
export function registryView(s,principal,actorId){
 if(gmAuthorized(s,principal)&&actorId===undefined)return structuredClone({revision:s.revision,time:s.time,world:s.world,actors:s.actors,targets:s.targets,economy:s.economy,goods:s.goods,organisations:s.organisations,politics:s.politics,families:s.families,kinship:s.kinship,lifecycles:s.lifecycles,divinities:s.divinities,backgrounds:s.backgrounds,calendars:s.calendars,personas:s.personas,martialLaws:s.martialLaws,martial:s.martial,martialTechniques:s.martialTechniques,martialHigh:s.martialHigh,supremeInheritances:s.supremeInheritances,birthRegions:s.birthRegions,supremeBirths:s.supremeBirths,inheritanceCatalog:s.inheritanceCatalog,inheritancePools:s.inheritancePools,inheritanceDraws:s.inheritanceDraws,soulLaws:s.soulLaws,souls:s.souls,arcaneLaws:s.arcaneLaws,arcaneSpells:s.arcaneSpells,arcane:s.arcane,runicLaws:s.runicLaws,runicPatterns:s.runicPatterns,runicSites:s.runicSites,runic:s.runic,runicArtifacts:s.runicArtifacts});
 if(!id(actorId)||!own(s.actors,actorId)||s.actors[actorId].controller!==principal)throw Error('unauthorized');
 const facts=s.actors[actorId].knowledge.filter(k=>own(s.world?.facts,k)).map(k=>({id:k,...s.world.facts[k]}));
 return structuredClone({revision:s.revision,time:s.time,facts,...(s.calendars?{date:calendarDate(s)}:{})});
}
// Context-specific attempts use the original hybrid d20 owner, not a generic power law.
export function validateContext(s,t){
 const c=t.context;
 if(!only(c,['actorId','description','dc','cost','seconds','uses','requiresKnowledge','minimumAttribute','successFacts'])||!id(c.actorId)||!own(s.actors,c.actorId)||!text(c.description)||!uint(c.dc)||!c.dc||!uint(c.cost)||!uint(c.seconds)||!c.seconds||![0,1].includes(c.uses)||!list(c.requiresKnowledge,factId)||!list(c.successFacts,factId)||[...c.requiresKnowledge,...c.successFacts].some(k=>!own(s.world.facts,k))||c.minimumAttribute!==undefined&&!uint(c.minimumAttribute)||['profession','travel','social','healthCare','nativePractice','nativeChallenge','opportunity','goods','organisation','political'].some(k=>own(t,k)))throw Error('invalid contextual attempt');
}
export function prepareContext(a,t,q){
 const c=t.context;if(!c||c.actorId!==q.actorId)return {reason:'unsupported'};
 if(!c.uses)return {reason:'attempt-exhausted'};
 if(c.requiresKnowledge.some(k=>!a.knowledge.includes(k))||a.attribute<(c.minimumAttribute??0))return {reason:'capability'};
 return {action:{cost:c.cost,seconds:c.seconds,dc:c.dc},successFacts:c.successFacts};
}
export function applyContext(s,q,plan,success){
 s.targets[q.targetId].context.uses--;
 const a=s.actors[q.actorId],learned=success?plan.successFacts.filter(k=>!a.knowledge.includes(k)):[];
 a.knowledge.push(...learned);return {learned};
}
