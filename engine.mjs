import {applyGrandAccess} from './runic-grand.mjs';
import {prepareUtilityAccess,applyUtilityAccess} from './runic-infrastructure.mjs';
import {runicIntent,validateRunic,prepareRunic,applyRunic,prepareRunicUse,applyRunicUse,runicView,prepareRunicFormationAccess} from './runic.mjs';
import {remoteArcaneAction} from './arcane-apex.mjs';
import {arcaneIntent,validateArcane,prepareArcane,applyArcane,prepareArcaneUse,applyArcaneUse,arcaneView} from './arcane.mjs';
import {cycleRenewalAllowed} from './soul-origin.mjs';
import {engraveDiscovery} from './soul-architecture.mjs';
import {retainSoul,disembodiedAction,remoteSoulAction} from './soul-apex.mjs';
import {soulIntent,validateSoul,prepareSoul,applySoul,prepareSoulAccess,applySoulAccess,soulAfter,soulView} from './soul.mjs';
import {inheritanceView} from './inheritance.mjs';
import {heritageProtection} from './martial-heritage.mjs';
import {supremeProtection,supremeAfter,prepareSupremeUse} from './martial-supreme.mjs';
import {integrityProtection} from './martial-identity.mjs';
import {apexProtection} from './martial-apex.mjs';
import {bodyProtection} from './martial-embodiment.mjs';
import {prepareHighUse,shieldPhysical} from './martial-high.mjs';
import {prepareTechniqueUse,applyTechniqueUse} from './martial-depth.mjs';
import {martialCapacity,martialIntent,validateMartial,prepareMartial,applyMartial,martialView,prepareMartialAccess} from './martial.mjs';
import {validateImmersion,calendarAllows,reflect,immersionView} from './immersion.mjs';
import {validateBackgrounds,backgroundView} from './character-history.mjs';
import {divineIntents,validateDivinities,prepareAscension,applyAscension,divineView} from './divine-identity.mjs';
import {deceased,estateIntents,validateLifecycles,prepareEstate,applyEstate,recordDeath,lifecycleView} from './lifecycle.mjs';
import {validateFamilies,prepareKinship,familyView} from './families.mjs';
import {politicalIntents,validatePolitics,preparePolitics,applyPolitics,prepareTreatyAccess,politicsView} from './politics.mjs';
import {validateOrganisations,prepareOrganisation,applyOrganisation,prepareAffiliation,applyAffiliation,organisationView} from './organisations.mjs';
import {validateGoods,prepareGoods,applyGoods,goodsView} from './goods.mjs';
import {validateRegistry,gmAuthorized,applyRegistration,applyReveal,registryView,prepareContext,applyContext} from './world-registry.mjs';
import {validateProfessions,prepareProfession,applyProfession,careerView,validateCredential} from './professions.mjs';
import {validateWorldTarget,targetLocation,opportunityIntent,opportunityAvailable,prepareTravel,routeToward,achieved,due,routineFits} from './world-routines.mjs';
import {validateAgency,validateSocial,rankedGoals,finishGoal,prepareInteraction,applyInteraction} from './npc-agency.mjs';
import {validatePhysical,validateCare,preparePhysical,applyPhysical,prepareCare,applyCare} from './physical-health.mjs';
import {validateChallenge,prepareChallenge,applyChallenge} from './development-challenge.mjs';
import {validateNativeTarget,prepareNative,applyNative} from './native-development.mjs';
import {validateLiving,livingView} from './living-actor.mjs';
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, openSync, closeSync, unlinkSync, fsyncSync } from 'node:fs';
const validId = x => typeof x==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(x) && !['__proto__','constructor','prototype'].includes(x);
const record = x => x !== null && typeof x === "object" && !Array.isArray(x);
const uint = x => Number.isSafeInteger(x) && x>=0;
const actions = Object.freeze({practice:{cost:10,seconds:6,dc:12}});
export function validate(s) {
 if(!s || s.schema!==2 || s.rulesVersion!=='b02b' || !validId(s.campaignId) || !uint(s.revision) || !uint(s.time) || !uint(s.rng) || s.rng>4294967295 || !record(s.actors) || !record(s.targets) || !record(s.history)) throw Error('invalid save');
 for(const [id,a] of Object.entries(s.actors)) if(!record(a)||!validId(id)||!validId(a.controller)||!validId(a.location)||!uint(a.mana)||!uint(a.attribute)||!uint(a.proficiency)||!Array.isArray(a.knowledge)||!a.knowledge.every(x=>typeof x==='string')) throw Error('invalid actor');
 for(const a of Object.values(s.actors)) if(Object.hasOwn(a,"living")){validateLiving(a.living);if(a.living.evidence?.some(e=>e.revision>s.revision))throw Error('future developmental evidence');}
 for(const [id,t] of Object.entries(s.targets)) if(!record(t)||!validId(id)||!validId(t.location)||!uint(t.progress)) throw Error('invalid target');
 for(const t of Object.values(s.targets)){if(Object.hasOwn(t,"nativePractice"))validateNativeTarget(t);if(Object.hasOwn(t,"nativeChallenge"))validateChallenge(t);if(Object.hasOwn(t,"physical"))validatePhysical(t);if(Object.hasOwn(t,"healthCare"))validateCare(t);validateWorldTarget(t);}
 validateProfessions(s);validateGoods(s);validateOrganisations(s);validatePolitics(s);validateFamilies(s);validateLifecycles(s);validateDivinities(s);validateBackgrounds(s);validateImmersion(s);validateMartial(s);validateSoul(s);validateArcane(s);validateRunic(s);
 for(const t of Object.values(s.targets))if(t.healthCare&&Object.hasOwn(t.healthCare,'credential')){if(t.healthCare.kind!=='treat')throw Error('invalid credential requirement');validateCredential(s,t.healthCare.credential);}
 for(const [id,a] of Object.entries(s.actors))if(Object.hasOwn(a,"agency"))validateAgency(s,id);
 for(const t of Object.values(s.targets))if(Object.hasOwn(t,"social"))validateSocial(s,t);
 validateRegistry(s);
 for(const [id,h] of Object.entries(s.history)) if(!record(h)||!validId(id)||typeof h.fingerprint!=='string'||! /^[a-f0-9]{64}$/.test(h.fingerprint)||!h.result||h.result.status!=='committed'||!uint(h.result.revision)||h.result.revision>s.revision) throw Error('invalid history');
}
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function fixture(id='disposable') {
 return {schema:2,rulesVersion:'b02b',campaignId:id,revision:0,time:0,rng:123456789,actors:{a:{controller:'player',location:'yard',mana:100,attribute:14,proficiency:2,knowledge:[]}},targets:{stone:{location:'yard',progress:0,secret:'hidden'}},history:{}};
}
export function resolve(s,q,principal) {
 validate(s);
 const reject=reason=>({state:s,result:{status:'rejected',reason}});
 if (!record(q) || typeof q.requestId!=='string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(q.requestId) || ['__proto__','constructor','prototype'].includes(q.requestId)) return reject('request');
 if(['gm-register','gm-reveal','persona-reflect'].includes(q.intent))return resolveGM(s,q,principal,reject);
 if(Object.keys(q).some(k=>!["requestId","campaignId","expectedRevision","actorId","intent","targetId","rulesVersion","inputs"].includes(k))) return reject("request");
 if(!uint(q.expectedRevision)||!validId(q.actorId)||!validId(q.targetId)||!validId(q.intent)||q.inputs!=null) return reject('request');
 if(q.campaignId!==s.campaignId || q.rulesVersion!==s.rulesVersion) return reject('scope');
 if(!authorized(s,principal,q.actorId)) return reject('unauthorized');
 const fingerprint=hash([principal,q.campaignId,q.expectedRevision,q.actorId,q.intent,q.targetId,q.rulesVersion,q.inputs??null]);
 const old=Object.hasOwn(s.history,q.requestId)?s.history[q.requestId]:null;
 if(old) return old.fingerprint===fingerprint?{state:s,result:old.result}:reject('conflict');
 if(q.expectedRevision!==s.revision) return reject('revision');
 const npc=s.actors[q.actorId].agency;
 let goal,planned,traveling=false;
 if(q.intent==='npc-turn'){
  if(!npc||q.targetId!==q.actorId)return reject('unsupported');
  if(!due(s.actors[q.actorId],s.time))return reject('routine-not-due');
  const selected=selectNpc(s,q,principal);
  if(!selected)return reject('no-feasible-goal');
  ({goal,planned,traveling,q}=selected);
 }else{
  if(npc)return reject('npc-autonomous');
  planned=planAction(s,q,principal);if(planned.reason)return reject(planned.reason);
 }
 const {a,t,action,care,physical,native,social,travel,profession,goods,goodsIntent,organisation,organisationIntent,politics,politicsIntent,estate,estateIntent,ascension,ascensionIntent,martial,martialAction,soul,soulAction,soulAccess,arcane,arcaneAction,arcaneUse,runic,runicAction,runicUse,technique,affiliation,context,contextIntent,professionIntent,challengeIntent,careIntent,socialIntent,moveIntent,modifier,certain,utility,grand}=planned;
 const n=structuredClone(s);
 let roll=null,total=null;
 if(!certain){
  // Rejection sampling avoids modulo bias over the uint32 generator output.
  let x; do { n.rng=(Math.imul(n.rng,1664525)+1013904223)>>>0; x=n.rng; } while(x>=4294967280);
  roll=x%20+1;total=roll+modifier;
 }
 const success=certain||total>=action.dc;
 n.actors[q.actorId].mana-=action.cost; n.time+=action.seconds; n.revision++;
 if(success){n.targets[q.targetId].progress++; if(!challengeIntent&&!careIntent&&!socialIntent&&!moveIntent&&!professionIntent&&!goodsIntent&&!organisationIntent&&!politicsIntent&&!estateIntent&&!ascensionIntent&&!martialAction&&!soulAction&&!arcaneAction&&!runicAction&&!contextIntent&&!n.actors[q.actorId].knowledge.includes('practice-success')) n.actors[q.actorId].knowledge.push('practice-success');}
 const development=success&&native?(challengeIntent?applyChallenge(n.actors[q.actorId],native,q.targetId,n.revision):applyNative(n.actors[q.actorId],native)):null;
 const arcaneCultivation=arcane?applyArcane(n,q,arcane,success):null;
 const runicCultivation=runic?applyRunic(n,q,runic,success):null;
 const runeUse=runicUse?applyRunicUse(n,runicUse,success):null;
 const spellUse=arcaneUse?applyArcaneUse(n,q,arcaneUse,success):null;
 const soulCultivation=soul?applySoul(n,q,soul,success):null;
 const soulUse=soulAccess?applySoulAccess(n,q,soulAccess):null;
 const cultivation=martial?applyMartial(n,q,martial,success):null;
 const techniqueUse=technique?applyTechniqueUse(n,q,technique):null;
 const body=physical?bodyProtection(n,q.actorId,t,physical,success):null;
 const apex=physical?apexProtection(n,q.actorId,t,body.plan,success):null;
 const heritage=physical?heritageProtection(n,q.actorId,t,apex.plan,success):null;
 const shielding=physical?shieldPhysical(n,q.actorId,t,heritage.plan,success):null;
 const supreme=physical?supremeProtection(n,q.actorId,t,shielding.plan,success):null;
 const integrity=physical?integrityProtection(n,q.actorId,t,supreme.plan,success):null;
 const formationEffect=grand?applyGrandAccess(n,grand,integrity?.plan,success):null;
 const effectivePhysical=formationEffect?.plan??integrity?.plan;
 const health=care?applyCare(n,q.targetId,care):physical?applyPhysical(n.actors[q.actorId],effectivePhysical,success):null;
 const soulDamage=soulAfter(n,q.actorId,t,effectivePhysical,success,health);if(soulDamage)health.soulDamage=soulDamage;
 if(health&&supreme?.absorbed)health.supremeProtection=supreme.effects;
 if(physical&&n.martial?.[q.actorId]){const reactions=supremeAfter(n,q.actorId,t,effectivePhysical,success,health,martialCapacity(n,q.actorId));if(reactions.length)health.supremeReactions=reactions;}
 if(health&&integrity?.constitution){health.injuryPreventedBy=integrity.constitution;if(integrity.vitalDelta)health.integrityVitalDelta=integrity.vitalDelta;}
 if(health&&apex?.absorbed)health.apexAbsorbed=apex.absorbed;
 if(health&&heritage?.absorbed)health.heritageAbsorbed=heritage.absorbed;
 if(health&&body?.absorbed)health.bodyAbsorbed=body.absorbed;
 if(health&&shielding?.absorbed)health.qiAbsorbed=shielding.absorbed;
 const interaction=social?applyInteraction(n,q,social):null;
 const movement=travel?{from:a.location,to:travel.to}:null;
 if(movement)n.actors[q.actorId].location=movement.to;
 const occupation=profession?applyProfession(n,q,profession,success):null;
 const discovery=context?applyContext(n,q,context,success):null;
 if(soulUse&&discovery?.learned.length){const imprint=engraveDiscovery(n,q.actorId,discovery.learned);if(imprint){soulUse.imprint=imprint;soulUse.suDelta+=imprint.suDelta;}}
 const publicService=utility?applyUtilityAccess(n,q,utility):null;
 const inventory=goods?applyGoods(n,q,goods,success):null;
 const institution=organisation?applyOrganisation(n,q,organisation):null;
 const political=politics?applyPolitics(n,q,politics):null;
 const legacy=estate?applyEstate(n,q,estate):null;
 const divine=ascension?applyAscension(n,q,ascension):null;
 const death=recordDeath(n,q.actorId,q.targetId,health);
 const survivingSoul=retainSoul(n,q.actorId,death);
 const result={status:'committed',revision:n.revision,roll,total,dc:action.dc,success,manaDelta:n.actors[q.actorId].mana-a.mana,elapsed:action.seconds,observedProgress:success?1:0,...(certain?{resolution:'certain'}:{}),...(development?{development}:{}),...(health?{health}:{}),...(interaction?{social:interaction}:{}),...(movement?{movement}:{}),...(occupation?{occupation}:{}),...(discovery?{discovery}:{}),...(inventory?{inventory}:{}),...(publicService?{publicService}:{}),...(formationEffect?.report?{formation:formationEffect.report}:{}),...(institution?{institution}:{}),...(political?{political}:{}),...(legacy?{legacy}:{}),...(death?{death}:{}),...(survivingSoul?{survivingSoul}:{}),...(divine?{divine}:{}),...(cultivation?{cultivation}:{}),...(arcaneCultivation?{arcaneCultivation}:{}),...(spellUse?{spellUse}:{}),...(runicCultivation?{runicCultivation}:{}),...(runeUse?{runeUse}:{}),...(soulCultivation?{soulCultivation}:{}),...(soulUse?{soulUse}:{}),...(techniqueUse?{techniqueUse}:{}),...(goal?{npcAction:{intent:q.intent,targetId:q.targetId}}:{})};
 if(affiliation&&q.intent!=='request-care'&&achieved(result))result.affiliation=applyAffiliation(n,q.actorId,affiliation);
 if(t.opportunity&&q.intent===t.opportunity.intent&&achieved(result))n.targets[q.targetId].opportunity.uses--;
 if(goal)finishGoal(n,q.actorId,goal,q.targetId,q.intent,result,traveling);
 n.history[q.requestId]={fingerprint,result};
 return {state:n,result};
}
// Trusted authoring uses the same revision, journal and persistence boundary.
function resolveGM(s,q,principal,reject){
 const reflection=q.intent==='persona-reflect';
 if(reflection?(!authorized(s,principal,q.actorId)||s.actors[q.actorId].agency):!gmAuthorized(s,principal))return reject('unauthorized');
 if(Object.keys(q).some(k=>!['requestId','campaignId','expectedRevision','rulesVersion','intent','inputs',...(reflection?['actorId']:[])].includes(k))||!uint(q.expectedRevision)||!record(q.inputs))return reject('request');
 if(q.campaignId!==s.campaignId||q.rulesVersion!==s.rulesVersion)return reject('scope');
 let fingerprint;try{fingerprint=hash([principal,reflection?q.actorId:'gm',q.campaignId,q.expectedRevision,q.intent,q.rulesVersion,q.inputs]);}catch{return reject('request');}
 const old=Object.hasOwn(s.history,q.requestId)?s.history[q.requestId]:null;
 if(old)return old.fingerprint===fingerprint?{state:s,result:old.result}:reject('conflict');
 if(q.expectedRevision!==s.revision)return reject('revision');
 if(reflection&&deceased(s,q.actorId))return reject('deceased');
 if(s.revision===Number.MAX_SAFE_INTEGER)return reject('overflow');
 try{
  const n=structuredClone(s);n.revision++;
  const world=reflection?reflect(n,q.actorId,q.inputs):q.intent==='gm-register'?applyRegistration(n,q.inputs):applyReveal(n,q.inputs);
  const result={status:'committed',revision:n.revision,elapsed:0,world};
  n.history[q.requestId]={fingerprint,result};validate(n);return {state:n,result};
 }catch(e){return {state:s,result:{status:'rejected',reason:'world-definition',detail:e.message}};}
}
export function worldView(s,principal,actorId){validate(s);return registryView(s,principal,actorId);}
// A pure feasibility planner shared by player actions and independent NPC selection.
function planAction(s,q,principal){
 const fail=reason=>({reason});
 const challengeIntent=['demonstrate','awaken'].includes(q.intent),careIntent=['rest','treat'].includes(q.intent),socialIntent=['interact','request-care'].includes(q.intent),moveIntent=q.intent==='move',professionIntent=['work','qualify','apprentice'].includes(q.intent),contextIntent=q.intent==='attempt',goodsIntent=['craft','buy','sell','gather'].includes(q.intent),organisationIntent=['join','leave','appoint','contribute','withdraw'].includes(q.intent),politicsIntent=politicalIntents.includes(q.intent),estateIntent=estateIntents.includes(q.intent),ascensionIntent=divineIntents.includes(q.intent),martialAction=q.intent===martialIntent,soulAction=q.intent===soulIntent,arcaneAction=q.intent===arcaneIntent,runicAction=q.intent===runicIntent;
 if(!Object.hasOwn(s.actors,q.actorId)||!Object.hasOwn(s.targets,q.targetId)||(!Object.hasOwn(actions,q.intent)&&!challengeIntent&&!careIntent&&!socialIntent&&!moveIntent&&!professionIntent&&!contextIntent&&!goodsIntent&&!organisationIntent&&!politicsIntent&&!estateIntent&&!ascensionIntent&&!martialAction&&!soulAction&&!arcaneAction&&!runicAction)) return fail('unsupported');
 const a=s.actors[q.actorId],t=s.targets[q.targetId];
 const remoteSoul=remoteSoulAction(s,q,t),disembodied=disembodiedAction(s,q,t)||cycleRenewalAllowed(s,q,t);
 if(a.location!==targetLocation(s,t)&&!remoteSoul&&!remoteArcaneAction(s,q,t)) return fail('access');
 if(deceased(s,q.actorId)&&!ascensionIntent&&!disembodied)return fail('deceased');
 if(a.living?.health.hp===0&&!(ascensionIntent&&deceased(s,q.actorId))&&!disembodied)return fail('incapacitated');
 if(!!t.ascension!==ascensionIntent)return fail('unsupported');
 const ascension=ascensionIntent?prepareAscension(s,q,t):null;if(ascension?.reason)return fail(ascension.reason);
 if(!!t.estate!==estateIntent)return fail('unsupported');
 const estate=estateIntent?prepareEstate(s,q,t):null;if(estate?.reason)return fail(estate.reason);
 if([t.physical?.onSuccess,t.physical?.onFailure].some(e=>e?.fatal)&&!Object.hasOwn(s.lifecycles??{},q.actorId))return fail('lifecycle-required');
 if(!!t.martial!==martialAction)return fail('unsupported');
 if(!!t.soul!==soulAction)return fail('unsupported');
 if(!!t.arcane!==arcaneAction)return fail('unsupported');
 if(!!t.runic!==runicAction)return fail('unsupported');
 const runic=runicAction?prepareRunic(s,q,t):null;if(runic?.reason)return fail(runic.reason);
 const runicUse=prepareRunicUse(s,q,t);if(runicUse?.reason)return fail(runicUse.reason);
 const arcane=arcaneAction?prepareArcane(s,q,t):null;if(arcane?.reason)return fail(arcane.reason);
 const arcaneUse=prepareArcaneUse(s,q,t);if(arcaneUse?.reason)return fail(arcaneUse.reason);
 const soul=soulAction?prepareSoul(s,q,t):null;if(soul?.reason)return fail(soul.reason);
 const soulAccess=prepareSoulAccess(s,q,t);if(soulAccess?.reason)return fail(soulAccess.reason);
 const martial=martialAction?prepareMartial(s,q,t):null;if(martial?.reason)return fail(martial.reason);
 const technique=prepareTechniqueUse(s,q,t)??prepareHighUse(s,q,t)??prepareSupremeUse(s,q,t);if(technique?.reason)return fail(technique.reason);
 const martialAccess=prepareMartialAccess(s,t,q.actorId);if(martialAccess?.reason)return fail(martialAccess.reason);
 const kinship=prepareKinship(s,t,q.actorId);if(kinship?.reason)return fail(kinship.reason);
 const access=prepareTreatyAccess(s,t,q.actorId);if(access?.reason)return fail(access.reason);
 if(!!t.political!==politicsIntent)return fail('unsupported');
 const politics=politicsIntent?preparePolitics(s,a,t,q):null;if(politics?.reason)return fail(politics.reason);
 const affiliation=prepareAffiliation(s,t,q.actorId);if(affiliation?.reason)return fail(affiliation.reason);
 if(!!t.organisation!==organisationIntent)return fail('unsupported');
 const organisation=organisationIntent?prepareOrganisation(s,a,t,q):null;if(organisation?.reason)return fail(organisation.reason);
 if(!!t.goods!==goodsIntent)return fail('unsupported');
 const goods=goodsIntent?prepareGoods(s,a,t,q):null;
 if(goods?.reason)return fail(goods.reason);
 if(!!t.context!==contextIntent)return fail('unsupported');
 const context=contextIntent?prepareContext(a,t,q):null;
 if(context?.reason)return fail(context.reason);
 if(!!t.profession!==professionIntent)return fail('unsupported');
 const profession=professionIntent?prepareProfession(s,a,t,q):null;
 if(profession?.reason)return fail(profession.reason);
 if(t.travel&&!moveIntent||moveIntent&&!t.travel)return fail('unsupported');
 if(t.opportunity&&(!opportunityAvailable(s,a,t)||!opportunityIntent(t,q.intent)))return fail('opportunity-unavailable');
 const travel=moveIntent?prepareTravel(a,t):runic?.travel??null;
 if(travel?.reason)return fail(travel.reason);
 if(!socialIntent&&t.social||!careIntent&&!socialIntent&&(t.healthCare||!challengeIntent&&t.nativeChallenge&&!t.nativePractice))return fail('unsupported');
 const care=careIntent?prepareCare(s,a,t,q,principal):null;
 if(care?.reason)return fail(care.reason);
 const social=socialIntent?prepareInteraction(s,a,t,q):null;
 if(social?.reason)return fail(social.reason);
 const physical=careIntent||socialIntent||moveIntent?null:preparePhysical(a,t,s.revision,q.targetId);
 if(physical?.reason)return fail(physical.reason);
 const native=careIntent||socialIntent||moveIntent?null:challengeIntent?prepareChallenge(a,t,q.intent):prepareNative(a,t,q.targetId);
 if(native?.reason)return fail(native.reason);
 let action=runicAction?runic.action:arcaneAction?arcane.action:soulAction?soul.action:martialAction?martial.action:ascensionIntent?ascension.action:estateIntent?estate.action:politicsIntent?politics.action:organisationIntent?organisation.action:goodsIntent?goods.action:contextIntent?context.action:professionIntent?profession.action:moveIntent?travel.action:socialIntent?social.action:careIntent?care.action:challengeIntent?native.action:actions[q.intent];
 if(runicUse)action={...action,cost:runicUse.cost};
 if(arcaneUse)action={...action,cost:arcaneUse.cost};
 const utility=prepareUtilityAccess(s,q,t,action.seconds);if(utility?.reason)return fail(utility.reason);
 const grand=prepareRunicFormationAccess(s,q,t,action.seconds);if(grand?.reason)return fail(grand.reason);
 if(!calendarAllows(s,t,action.seconds))return fail('calendar-closed');
 if(a.mana<action.cost) return fail('resource');
 if(t.opportunity&&action.seconds>t.opportunity.closesAt-s.time)return fail('opportunity-unavailable');
 if(s.revision===Number.MAX_SAFE_INTEGER || s.time>Number.MAX_SAFE_INTEGER-action.seconds || t.progress===Number.MAX_SAFE_INTEGER || a.proficiency>Number.MAX_SAFE_INTEGER-Math.floor(a.attribute/2)-20) return fail("overflow");
 const modifier=Math.floor((a.attribute-10)/2)+a.proficiency+(martial?.modifier??0)+(soul?.modifier??0)+(arcane?.modifier??0)+(arcaneUse?.modifier??0)+(runic?.modifier??0)+(runicUse?.modifier??0)+(soulAccess?.modifier??0)+(technique?.modifier??0)+(grand?.modifier??0);
 if(!Number.isSafeInteger(modifier+20))return fail('overflow');
 if((challengeIntent||professionIntent||contextIntent||goodsIntent||martialAction||soulAction||arcaneAction||runicAction)&&action.dc!==0&&modifier+20<action.dc)return fail('capability');
 const certain=ascensionIntent||estateIntent||politicsIntent||organisationIntent||runicAction&&action.dc===0||goodsIntent&&action.dc===0||moveIntent||socialIntent||careIntent||(challengeIntent||professionIntent||contextIntent||goodsIntent||martialAction||soulAction||arcaneAction||runicAction)&&modifier+1>=action.dc;
 return {a,t,action,care,physical,native,social,travel,profession,goods,goodsIntent,organisation,organisationIntent,politics,politicsIntent,estate,estateIntent,ascension,ascensionIntent,martial,martialAction,soul,soulAction,soulAccess,arcane,arcaneAction,arcaneUse,runic,runicAction,runicUse,technique,affiliation,context,contextIntent,professionIntent,challengeIntent,careIntent,socialIntent,moveIntent,modifier,certain,utility,grand};
}
// Shared selection for explicit turns and the trusted scheduling query.
function selectNpc(s,q,principal){
 const a=s.actors[q.actorId];
 for(const goal of rankedGoals(s,q.actorId)){
  const t=s.targets[goal.targetId],destination=targetLocation(s,t);
  if(t.opportunity&&(!opportunityAvailable(s,a,t)||!opportunityIntent(t,goal.intent)))continue;
  const remote=destination!==a.location&&!remoteSoulAction(s,{...q,intent:goal.intent},t)&&!remoteArcaneAction(s,{...q,intent:goal.intent},t);
  const hypothetical=remote?{...s,actors:{...s.actors,[q.actorId]:{...a,location:destination}}}:s;
  let intent=goal.intent,selected={...q,intent,targetId:goal.targetId},planned=planAction(hypothetical,selected,principal);
  if(intent==='treat'&&planned.reason==='patient-consent-required'){
   intent='request-care';selected={...selected,intent};planned=planAction(hypothetical,selected,principal);
  }
  if(planned.reason)continue;
  if(!remote){const traveling=intent!==goal.intent;if(routineFits(a,goal,s.time+planned.action.seconds,traveling))return {goal,planned,traveling,q:selected};continue;}
  for(const targetId of routeToward(s,a,destination)){
   const step={...q,intent:'move',targetId},leg=planAction(s,step,principal);
   if(!leg.reason&&routineFits(a,goal,s.time+leg.action.seconds,true)&&a.mana-leg.action.cost>=planned.action.cost&&(!t.opportunity||leg.action.seconds+planned.action.seconds<=t.opportunity.closesAt-s.time))return {goal,planned:leg,traveling:true,q:step};
  }
 }
 return null;
}
// Scheduler only proposes a revision-bound request for an owned, due NPC.
// No clock jump, mutation, hidden RNG use or authority over player actors.
export function nextNpcTurn(s,principal){
 validate(s);
 const ids=Object.keys(s.actors).filter(id=>authorized(s,principal,id)&&s.actors[id].agency?.routine&&due(s.actors[id],s.time)).sort((a,b)=>s.actors[a].agency.routine.nextAt-s.actors[b].agency.routine.nextAt||(a<b?-1:a>b?1:0));
 for(const actorId of ids){
  let requestId=`routine-${s.revision}`,i=0;
  while(Object.hasOwn(s.history,requestId))requestId=`routine-${s.revision}-${++i}`;
  const q={requestId,campaignId:s.campaignId,expectedRevision:s.revision,actorId,intent:'npc-turn',targetId:actorId,rulesVersion:s.rulesVersion};
  if(selectNpc(s,q,principal))return q;
 }
 return null;
}
// Linux local-filesystem lock: kernel releases it when the worker exits.
export function transact(path,q,principal) {
 const worker=new URL('./transaction-worker.mjs',import.meta.url);
 const r=spawnSync('flock',['-n','-E','75',path+'.guard',process.execPath,worker.pathname,path],{input:JSON.stringify({q,principal}),encoding:'utf8'});
 if(r.status===75)throw Object.assign(Error('transaction busy'),{code:'EEXIST'});
 if(r.error) throw r.error;
 if(r.status!==0) throw Object.assign(Error(r.stderr||'transaction interrupted'),{code:'TRANSACTION_FAILED'});
 return JSON.parse(r.stdout);
}
export function lockedTransaction(path,q,principal,checkpoint=()=>{}) {
 const tmp=path+'.tmp';
 {
  const s=JSON.parse(readFileSync(path,'utf8')),out=resolve(s,q,principal);
  if(out.state!==s){
   const f=openSync(tmp,'w',0o600);
   try{writeFileSync(f,JSON.stringify(out.state));fsyncSync(f);}finally{closeSync(f);}
   checkpoint("before-rename");
   renameSync(tmp,path);
   const dir=openSync(dirname(path),'r');try{fsyncSync(dir);}finally{closeSync(dir);}
   checkpoint("after-sync");
  }
  return out.result;
 }
}
function authorized(s,principal,actorId) {
 return validId(principal) && Object.hasOwn(s.actors,actorId) && s.actors[actorId].controller===principal;
}
export function view(s,actorId,principal) {
 validate(s);
 if(!authorized(s,principal,actorId)) throw Error('unauthorized');
 const a=s.actors[actorId];
 return {revision:s.revision,time:s.time,mana:a.mana,knowledge:[...a.knowledge],...(Object.hasOwn(a,"living")?{living:livingView(a.living),location:a.location,...careerView(s,actorId),...goodsView(s,actorId),...organisationView(s,actorId),...politicsView(s,actorId),...familyView(s,actorId),...lifecycleView(s,actorId),...divineView(s,actorId),...backgroundView(s,actorId),...immersionView(s,actorId),...martialView(s,actorId),...inheritanceView(s,actorId),...soulView(s,actorId),...arcaneView(s,actorId),...runicView(s,actorId)}:{})};
}
