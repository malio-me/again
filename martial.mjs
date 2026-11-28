import {architectureKinds,validateArchitectureLaw,validateArchitectureActor,validateArchitectureTarget,prepareArchitecture,applyArchitecture,architecturePathAllowed,architectureReserve,architectureView} from './martial-architecture.mjs';
import {validateHeritageTrait} from './martial-heritage.mjs';
import {validateSupremeAccess,supremeAccess,consumeTransfer} from './martial-supreme.mjs';
import {validateIdentityLaw,validateIdentityActor,enrollAptitudes,aptitudeGrade,activeFunctions,circulationBonus,validateGiftTarget,prepareGift,applyGift,giftReserve,identityView} from './martial-identity.mjs';
import {validateApexTechniques,validateApexWorld} from './martial-apex.mjs';
import {validateEmbodimentTechniques} from './martial-embodiment.mjs';
import {mcKinds,newMC01,mcRealm,validateMC01Law,validateMC01Actor,validateMC01Target,prepareMC01,applyMC01,mcReserve,mcView} from './martial-mc01.mjs';
import {highKinds,validateHigh,validateHighTarget,prepareHigh,applyHigh,highReserve,highView} from './martial-high.mjs';
import {deepKinds,validateDepthLaw,validateTechniques,validateDepth,seaReserve,validateDepthTarget,prepareDepth,applyDepth} from './martial-depth.mjs';
import {advanceHealth} from './living-actor.mjs';
// Martial anatomy is a native law, not a general CP or character-level ladder.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const ids=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const tissues=['flesh','tendon','bone','marrow','organ'];
// One correlated profile per talent group. No grade imposes a realm ceiling.
const profiles={F:[1,0,400],E:[2,0,250],D:[3,1,150],C:[5,2,100],B:[8,3,60],A:[12,5,30],S:[20,8,9],SS:[32,12,1]};
const grade=(s,a)=>s.actors[a].living.development?.potential.find(g=>g.disciplines.includes('martial'))?.profile;
const profile=(s,a)=>profiles[grade(s,a)]??profiles.F;
const trait=(s,a,k)=>s.actors[a].living.development?.constitutions.find(c=>c.id===k&&c.nativeLaw==='martial-v1');
const lawFor=(s,a)=>s.martialLaws[s.martial[a].law];
const bonuses=(s,a,law,p)=>Object.entries(law.traits).filter(([k])=>trait(s,a,k)?.expression==='expressed').reduce((b,[,v])=>({learning:b.learning+v.learning+(v.specialties?.[p?.kind]?.learning??0),control:b.control+v.control+(v.specialties?.[p?.kind]?.control??0),reserve:b.reserve+v.reserve}),{learning:0,control:0,reserve:0});
export const martialCapacity=(s,a,m=s.martial[a])=>m.awake?lawFor(s,a).baseReserve+m.open.reduce((n,k)=>n+lawFor(s,a).pathways[k].capacity,0)+bonuses(s,a,lawFor(s,a)).reserve+seaReserve(lawFor(s,a),m)+highReserve(s,m)+mcReserve(lawFor(s,a),m)+giftReserve(lawFor(s,a),m)+architectureReserve(lawFor(s,a),m):0;
const kinds=['condition','prove','awaken-vital','open-pathway','circulate','reinforce','awaken-trait','assess','express-gift',...architectureKinds,...deepKinds,...highKinds,...mcKinds];
export const martialIntent='cultivate-martial';
function validateLaw(l){
 if(!only(l,['name','benchmarks','healthGains','baseReserve','pathways','traits','depth','mc01','aptitudes','anatomyFunctions'])||typeof l.name!=='string'||!l.name.trim()||!only(l.benchmarks,tissues)||!tissues.every(k=>int(l.benchmarks[k],1))||!only(l.healthGains,tissues)||!tissues.every(k=>int(l.healthGains[k]))||!int(l.baseReserve,1)||!rec(l.pathways)||!rec(l.traits)||Object.keys(l.pathways).length>1000||Object.keys(l.traits).length>4096)throw Error('invalid martial law');
 for(const [k,r] of Object.entries(l.traits))if(!id(k)||!only(r,['learning','control','reserve','requires','gift','specialties','resistance','architecture'])||!int(r.learning,0,100)||!int(r.control,0,100)||!int(r.reserve)||!ids(r.requires)||!r.requires.every(x=>tissues.includes(x)))throw Error('invalid martial trait');
 for(const r of Object.values(l.traits))validateHeritageTrait(r);
 for(const [k,p] of Object.entries(l.pathways))if(!id(k)||!only(p,['requires','capacity','trait','architecture'])||!ids(p.requires)||!p.requires.every(x=>own(l.pathways,x))||!int(p.capacity,1)||p.trait!==undefined&&!own(l.traits,p.trait))throw Error('invalid martial pathway');
 validateDepthLaw(l);validateMC01Law(l);validateIdentityLaw(l);validateArchitectureLaw(l);
 const pending=new Set(Object.keys(l.pathways)),done=new Set();while(pending.size){let moved=false;for(const k of pending)if(l.pathways[k].requires.every(x=>done.has(x))){pending.delete(k);done.add(k);moved=true;}if(!moved)throw Error('cyclic martial anatomy');}
}
export function validateMartial(s){
 if(s.martialLaws!==undefined&&!rec(s.martialLaws)||s.martial!==undefined&&!rec(s.martial))throw Error('invalid martial registry');
 for(const [k,l] of Object.entries(s.martialLaws??{})){if(!id(k))throw Error('invalid martial law identity');validateLaw(l);}
 for(const [a,m] of Object.entries(s.martial??{})){
  if(!own(s.actors,a)||!s.actors[a].living||!only(m,['law','training','proofs','awake','open','vital','assessed','depth','high','mc01','gifts','architecture'])||!own(s.martialLaws,m.law)||!own(profiles,grade(s,a))||!only(m.training,tissues)||!ids(m.proofs)||!ids(m.open)||typeof m.awake!=='boolean'||typeof m.assessed!=='boolean')throw Error('invalid martial actor');
  const l=lawFor(s,a);if(!tissues.every(k=>int(m.training[k],0,l.benchmarks[k]))||!m.proofs.every(k=>tissues.includes(k)&&m.training[k]>=l.benchmarks[k])||m.awake&&m.proofs.length!==tissues.length||!m.awake&&m.open.length||!int(m.vital,0,martialCapacity(s,a,m)))throw Error('invalid martial development');
  validateDepth(s,m);validateMC01Actor(l,m);validateIdentityActor(s,a,l,m,m.mc01?mcRealm(m):0);validateArchitectureActor(s,a,l,m,m.mc01?mcRealm(m):0);
  const seen=new Set();for(const k of m.open){const p=own(l.pathways,k)?l.pathways[k]:null;if(!p||!architecturePathAllowed(m,p)||!p.requires.every(x=>seen.has(x))||p.trait&&trait(s,a,p.trait)?.expression!=='expressed')throw Error('invalid opened pathway');seen.add(k);}
 }
 validateTechniques(s);validateHigh(s);validateEmbodimentTechniques(s);validateApexTechniques(s);validateApexWorld(s);
 for(const t of Object.values(s.targets))if(own(t,'martialAccess')){const r=t.martialAccess,l=s.martialLaws?.[r?.law];if(!only(r,['law','proofs','pathways','awake','realm','functions','supreme'])||!own(s.martialLaws,r.law)||!ids(r.proofs)||!r.proofs.every(k=>tissues.includes(k))||!ids(r.pathways)||!r.pathways.every(k=>own(l.pathways,k))||typeof r.awake!=='boolean'||r.functions!==undefined&&(!ids(r.functions)||!r.functions.every(k=>own(l.anatomyFunctions,k)))||r.realm!==undefined&&(!l.mc01||!int(r.realm,1,24)))throw Error('invalid martial access');validateSupremeAccess(s,t,l,r);}
 for(const t of Object.values(s.targets))if(own(t,'martial')){
  const p=t.martial,l=s.martialLaws?.[p?.law];if(!only(p,['law','kind','seconds','cost','dc','vitalCost','effort','subject','step','injury'])||!own(s.martialLaws,p.law)||!kinds.includes(p.kind)||!int(p.seconds,1)||!int(p.cost)||!int(p.dc,1,1000)||!int(p.vitalCost)||['nativePractice','nativeChallenge','travel','healthCare','social','context','profession','goods','organisation','political','estate','ascension'].some(k=>own(t,k)))throw Error('invalid martial target');
  if(architectureKinds.includes(p.kind)){validateArchitectureTarget(l,p);continue;}if(own(p,'step')||own(p,'injury'))throw Error('invalid martial target fields');
  validateMC01Target(l,p);if(mcKinds.includes(p.kind))continue;
  if(p.kind==='express-gift'){validateGiftTarget(l,p);continue;}
  if(highKinds.includes(p.kind)){validateHighTarget(s,p);continue;}
  if(deepKinds.includes(p.kind)){validateDepthTarget(s,p,l);continue;}
  if(['condition','prove'].includes(p.kind)?!tissues.includes(p.subject):p.kind==='open-pathway'?!own(l.pathways,p.subject):p.kind==='awaken-trait'?!own(l.traits,p.subject):own(p,'subject'))throw Error('invalid martial subject');
  if(['condition','circulate'].includes(p.kind)?!int(p.effort,1,100):own(p,'effort'))throw Error('invalid martial effort');
  if(['open-pathway','reinforce'].includes(p.kind)?p.vitalCost<1:p.vitalCost!==0)throw Error('invalid martial resource cost');
 }
}
function draw(s){let x;do{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;x=s.rng;}while(x>=4294967000);let n=x%1000;for(const [k,p] of Object.entries(profiles)){if(n<p[2])return k;n-=p[2];}throw Error('invalid talent draw');}
export function registerMartial(s,inputs){
 if(own(inputs,'martialLaws')){const ls=s.martialLaws??={};for(const [k,l] of Object.entries(inputs.martialLaws)){if(!id(k)||own(ls,k))throw Error('duplicate martial law');validateLaw(l);ls[k]=structuredClone(l);}}
 if(own(inputs,'martialEnroll')){const ms=s.martial??={};for(const [a,p] of Object.entries(inputs.martialEnroll)){
  const l=own(s.actors,a)?s.actors[a].living:null;if(!l||own(ms,a)||!only(p,['law','talent','focus'])||!own(s.martialLaws,p.law))throw Error('invalid martial enrollment');
  const existing=grade(s,a);if(existing!==undefined){if(own(p,'talent')||!own(profiles,existing))throw Error('existing martial potential');}
  else{const t=p.talent;if(!only(t,['group','disciplines','profile'])||!id(t.group)||!ids(t.disciplines)||!t.disciplines.includes('martial')||t.profile!==undefined&&!own(profiles,t.profile))throw Error('invalid martial talent group');const d=l.development??={ancestry:{lineages:[]},constitutions:[],potential:[]};if(d.potential.some(g=>g.group===t.group||g.disciplines.some(x=>t.disciplines.includes(x))))throw Error('overlapping talent group');d.potential.push({group:t.group,disciplines:[...t.disciplines],profile:t.profile??draw(s)});}
  enrollAptitudes(s,a,s.martialLaws[p.law],p.focus);
  ms[a]={law:p.law,training:Object.fromEntries(tissues.map(k=>[k,0])),proofs:[],awake:false,open:[],vital:0,assessed:false,...(s.martialLaws[p.law].mc01?{mc01:newMC01()}:{})};
 }}
}
export function prepareMartial(s,q,t){
 const p=t.martial,m=s.martial?.[q.actorId],a=q.actorId;if(!m||m.law!==p.law)return {reason:'martial-law'};
 const l=lawFor(s,a),b=bonuses(s,a,l,p),[learning,control]=profiles[aptitudeGrade(s,a,p)]??profile(s,a);let gain=0,transfer=null;
 if(architectureKinds.includes(p.kind)){const r=prepareArchitecture(s,a,l,m,p,mcRealm(m));if(r?.reason)return r;}
 if(p.kind==='express-gift'){const g=prepareGift(s,a,l,m,p,mcRealm(m));if(g?.reason)return g;}
 const mc=prepareMC01(s,a,l,m,p);if(mc?.reason)return mc;
 if(deepKinds.includes(p.kind)){const d=prepareDepth(s,m,p,learning+b.learning,a);if(d.reason)return d;gain=d.gain;transfer=d.transfer;}
 if(highKinds.includes(p.kind)){const h=prepareHigh(s,a,m,p);if(h.reason)return h;}
 switch(p.kind){
 case 'condition':gain=Math.min(l.benchmarks[p.subject]-m.training[p.subject],p.effort*(learning+b.learning));if(!gain)return {reason:'benchmark-ready'};break;
 case 'prove':if(m.proofs.includes(p.subject)||m.training[p.subject]<l.benchmarks[p.subject])return {reason:'martial-capability'};if(s.actors[a].living.health.maxHp>Number.MAX_SAFE_INTEGER-l.healthGains[p.subject])return {reason:'overflow'};break;
 case 'awaken-vital':if(m.awake||m.proofs.length!==tissues.length)return {reason:'martial-capability'};break;
 case 'open-pathway':{const r=l.pathways[p.subject];if(!m.awake||m.open.includes(p.subject)||!architecturePathAllowed(m,r)||!r.requires.every(k=>m.open.includes(k))||r.trait&&trait(s,a,r.trait)?.expression!=='expressed')return {reason:'martial-capability'};break;}
 case 'circulate':gain=Math.min(martialCapacity(s,a)-m.vital,p.effort*(learning+b.learning)+circulationBonus(l,m));if(!m.awake||!gain)return {reason:'martial-capability'};break;
 case 'reinforce':if(!m.awake||!m.open.length)return {reason:'martial-capability'};break;
 case 'awaken-trait':if(!m.awake||trait(s,a,p.subject)?.expression!=='dormant'||!l.traits[p.subject].requires.every(k=>m.proofs.includes(k)))return {reason:'martial-capability'};break;
 case 'assess':if(m.assessed)return {reason:'already-assessed'};break;
 }
 if(m.vital<p.vitalCost)return {reason:'vital-force'};
 return {p,gain,transfer,modifier:control+b.control,action:{cost:p.cost,seconds:p.seconds,dc:p.dc}};
}
export function applyMartial(s,q,{p,gain,transfer},success){
 const a=q.actorId,m=s.martial[a],before=m.vital;m.vital-=p.vitalCost;
 consumeTransfer(s,a,transfer);
 const architecture=success&&architectureKinds.includes(p.kind)?applyArchitecture(s,a,lawFor(s,a),m,p):null;
 const gift=success&&p.kind==='express-gift'?applyGift(s,a,lawFor(s,a),m,p):null;
 if(success&&mcKinds.includes(p.kind))applyMC01(s,a,lawFor(s,a),m,p);
 if(success&&highKinds.includes(p.kind))applyHigh(s,a,m,p);
 if(success&&deepKinds.includes(p.kind))applyDepth(m,p,gain);
 if(success)switch(p.kind){case 'condition':m.training[p.subject]+=gain;break;case 'prove':m.proofs.push(p.subject);s.actors[a].living=advanceHealth(s.actors[a].living,s.actors[a].living.health.maxHp+lawFor(s,a).healthGains[p.subject]);break;case 'awaken-vital':m.awake=true;break;case 'open-pathway':m.open.push(p.subject);break;case 'circulate':m.vital+=gain;break;case 'awaken-trait':trait(s,a,p.subject).expression='expressed';break;case 'assess':m.assessed=true;break;}
 return {kind:p.kind,success,...(gift?{gift}:{}),...(architecture?{architecture}:{}),...(transfer?{transfer}:{}),...(p.subject?{subject:p.subject}:{}),...(success&&p.kind==='condition'?{trainingDelta:gain}:{}),...(success&&p.kind==='prove'?{maxHpGain:lawFor(s,a).healthGains[p.subject]}:{}),vitalDelta:m.vital-before,vital:m.vital,capacity:martialCapacity(s,a),...mcView(lawFor(s,a),m),...identityView(s,a,lawFor(s,a),m),...architectureView(s,a,lawFor(s,a),m),...(success&&p.kind==='assess'?{potential:grade(s,a)}:{})};
}
export function martialView(s,a){const m=s.martial?.[a];return m?{martial:{...structuredClone(m),capacity:martialCapacity(s,a),...highView(s,m),...mcView(lawFor(s,a),m),...identityView(s,a,lawFor(s,a),m),...architectureView(s,a,lawFor(s,a),m),...(m.assessed?{potential:grade(s,a)}:{})}}:{};}
export function prepareMartialAccess(s,t,a){const r=t.martialAccess;if(!r)return null;const m=s.martial?.[a];return !m||m.law!==r.law||r.awake&&!m.awake||r.proofs.some(k=>!m.proofs.includes(k))||r.pathways.some(k=>!m.open.includes(k))||r.functions?.some(k=>!activeFunctions(s.martialLaws[m.law],m).includes(k))||r.realm!==undefined&&(!m.mc01||mcRealm(m)<r.realm)||!supremeAccess(s,t,a)?{reason:'martial-capability'}:null;}
