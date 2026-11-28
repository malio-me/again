// Candidate public utilities: finite prepaid service capacity and conserved linked-core distribution.
import {hasCredential} from './professions.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const only=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const MAX=Number.MAX_SAFE_INTEGER;
const live=(s,a)=>!!s.actors[a]?.living&&s.actors[a].living.health.hp>0&&!s.lifecycles?.[a]?.death;
const publicApps=['warm','cool','illuminate','ventilate','circulate','draw','drain','filter','purify','irrigate','preserve'];
const supports=(l,p,app)=>publicApps.includes(app)&&p.glyphs.some(k=>l.glyphs[k].kind==='root'&&l.glyphs[k].application===app);
const siteDef=(s,k)=>{const site=s.runicSites?.[k],p=site&&s.runicPatterns?.[site.pattern],l=p&&s.runicLaws?.[p.law];return site&&!site.portable&&p?.core&&l?.infrastructure?{site,p,l}:null;};
const facility=(s,k)=>{const z=siteDef(s,k),v=s.runicArtifacts?.[k];return z&&v?.proven&&v.apex?.construct&&v.enterprise?.accepted===true&&s.runic?.[v.creator]?.order>=13?{...z,v,key:k,org:v.enterprise.organisation}:null;};
const membership=(s,z,a)=>{const o=s.organisations?.[z.org],role=o?.members?.[a]?.role,r=o?.roles?.[role];return live(s,a)&&r&&(!r.credential||hasCredential(s.actors[a],r.credential))?{role,r}:null;};
const manager=(s,z,a)=>membership(s,z,a)?.r.permissions.includes('treasury')===true;
const operator=(s,z,a)=>manager(s,z,a)||membership(s,z,a)?.role===z.v.enterprise.role;
const validPrice=n=>int(n,0,1000000);
const active=(s,z)=>!!z?.v.utility&&z.v.integrity>0&&z.v.utility.remaining>0&&z.v.utility.until>s.time;
export function withRunicInfrastructure(l){if(l.enterprise!==true||l.maxOrder!==16||own(l,'infrastructure'))throw Error('invalid Runic infrastructure builder');return {...structuredClone(l),infrastructure:true};}
export const infrastructureKinds=['open-utility','replenish-utility','close-utility','distribute-energy'];
export function validUtilityArtifact(s,l,key,v){if(!own(v,'utility'))return true;const z=facility(s,key),u=v.utility;
 return !!z&&z.l===l&&only(u,['application','price','remaining','until'])&&supports(l,z.p,u.application)&&validPrice(u.price)&&int(u.remaining,0,4)&&int(u.until,1,MAX)&&u.until-s.time<=60;}
export function validateInfrastructureTarget(s,l,t){const p=t.runic,z=siteDef(s,p.subject),k=p.kind,base=['law','kind','seconds','dc','subject'],fields=xs=>only(p,[...base,...xs]);let ok=false;
 if(!z||z.l!==l||z.site.location!==t.location)throw Error('invalid infrastructure site');
 if(k==='open-utility'||k==='replenish-utility')ok=fields(['application','price','amount'])&&supports(l,z.p,p.application)&&validPrice(p.price)&&int(p.amount,1,4)&&p.seconds>=2*p.amount;
 else if(k==='close-utility')ok=fields([]);
 else if(k==='distribute-energy'){const d=siteDef(s,p.other);ok=fields(['other','amount'])&&!!d&&d.l===l&&p.subject!==p.other&&int(p.amount,1,10000)&&p.seconds>=2;}
 if(!ok)throw Error('invalid infrastructure target');}
export function prepareInfrastructure(s,q,t,l,metrics,capacity){const a=q.actorId,p=t.runic,k=p.kind,z=facility(s,p.subject),bad={reason:'infrastructure-access'};
 if(!z||z.l!==l||!live(s,a)||s.actors[a].location!==t.location||z.site.location!==t.location)return bad;
 const v=z.v,u=v.utility,plan={p,consume:[],modifier:0,action:{cost:0,seconds:p.seconds,dc:p.dc}};
 if(k==='close-utility')return manager(s,z,a)&&u?{...plan,action:{...plan.action,dc:0}}:bad;
 if(k==='distribute-energy'){
  if(!operator(s,z,a))return bad;const dest=facility(s,p.other);if(!dest||dest.l!==l||dest.org!==z.org||!v.integrity||!dest.v.integrity||p.subject===p.other)return bad;
  const remote=z.site.location!==dest.site.location,link=v.apex?.realm;
  if(remote?(!v.apex?.realmUsed||link?.site!==p.other||!s.actors[a].knowledge.includes(link.fact)||!own(s.world?.facts,link.fact)):dest.v.donor!==p.subject)return {reason:'energy-link'};
  const loss=Math.ceil(p.amount/(remote?4:10)),sent=p.amount+loss;
  if(v.charge<sent||dest.v.charge>capacity(l,dest.p)-p.amount||sent>l.cores[z.p.core].throughput||p.amount>l.cores[dest.p.core].throughput)return {reason:'energy-capacity'};
  return {...plan,source:p.subject,destination:p.other,sent,delivered:p.amount,loss};
 }
 if(k==='open-utility'?!manager(s,z,a)||!!u:!operator(s,z,a)||!u||u.application!==p.application||u.price!==p.price)return bad;
 if(!v.integrity||s.time>MAX-p.seconds-60)return bad;
 const remaining=u&&u.until>s.time?u.remaining:0,metric=metrics(l,z.p),charge=metric.mu*p.amount,wear=metric.wear*p.amount;
 if(remaining+p.amount>4||v.charge<charge||v.integrity<=wear||metric.mu>l.cores[z.p.core].throughput)return {reason:'energy-capacity'};
 return {...plan,charge,wear,remaining:remaining+p.amount,modifier:metric.bonus};}
export function applyInfrastructure(s,q,plan,success){const p=plan.p,k=p.kind,v=s.runicArtifacts[p.subject],result={kind:k,success,site:p.subject,order:s.runic?.[q.actorId]?.order??0,consumed:[]};
 if(k==='close-utility'){if(success)delete v.utility;return result;}
 if(k==='distribute-energy'){const d=s.runicArtifacts[plan.destination];v.integrity--;d.integrity--;v.charge-=success?plan.sent:plan.loss;if(success)d.charge+=plan.delivered;return {...result,destination:plan.destination,chargeDelta:-(success?plan.sent:plan.loss),delivered:success?plan.delivered:0,lost:plan.loss,integrityDelta:-1,destinationIntegrityDelta:-1};}
 v.charge-=plan.charge;v.integrity-=plan.wear;
 if(success)v.utility={application:p.application,price:p.price,remaining:plan.remaining,until:s.time+60};
 return {...result,chargeDelta:-plan.charge,integrityDelta:-plan.wear,remaining:v.utility?.remaining??0};}
// Only ordinary crafting or a contextual attempt may consume utility capacity; never a second magic action.
export function validateUtilityAccess(s,t){if(!own(t,'utilityAccess'))return;const u=t.utilityAccess,z=siteDef(s,u?.site);
 if(!z||z.site.location!==t.location||!only(u,['site','application','units','price'])||!supports(z.l,z.p,u.application)||!int(u.units,1,4)||!validPrice(u.price)||!(!!t.context!==!!(t.goods?.kind==='craft'))||['runic','runicUse','arcane','arcaneUse','martial','martialUse','martialIntentUse','martialAccess','soul','soulAccess','nativePractice','nativeChallenge','healthCare','social','travel','profession','organisation','political','estate','ascension'].some(k=>own(t,k)))throw Error('invalid utility access');}
export function prepareUtilityAccess(s,q,t,seconds){if(!own(t,'utilityAccess'))return null;const u=t.utilityAccess,z=facility(s,u.site),a=q.actorId;
 if(!active(s,z)||!live(s,a)||s.actors[a].location!==t.location||z.site.location!==t.location||z.v.utility.application!==u.application||z.v.utility.price!==u.price||z.v.utility.remaining<u.units||seconds>z.v.utility.until-s.time)return {reason:'utility-unavailable'};
 const fee=u.units*u.price,b=s.economy?.balances;if(fee&&(!own(b,a)||!own(b,z.org)||a===z.org||b[a]<fee||b[z.org]>MAX-fee))return {reason:'funds'};
 return {site:u.site,application:u.application,units:u.units,fee,organisation:z.org};}
export function applyUtilityAccess(s,q,p){const v=s.runicArtifacts[p.site];v.utility.remaining-=p.units;if(p.fee){s.economy.balances[q.actorId]-=p.fee;s.economy.balances[p.organisation]+=p.fee;}return {...p,remaining:v.utility.remaining,coinDelta:-p.fee};}
export function infrastructureView(s,a){const location=s.actors[a]?.location;const utilities=Object.keys(s.runicArtifacts??{}).map(k=>facility(s,k)).filter(z=>z?.v.utility&&z.site.location===location).map(z=>({site:z.key,organisation:z.org,...z.v.utility,available:active(s,z)}));return utilities.length?{publicUtilities:utilities}:{};}
