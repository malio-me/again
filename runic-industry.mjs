// Opt-in industrial operation and portable artifact commerce. Shared recipes, stocks and coins.
import {prepareRecipeBatch,applyRecipeBatch} from './goods.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const only=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const live=(s,a)=>!!s.actors[a]?.living&&s.actors[a].living.health.hp>0&&!s.lifecycles?.[a]?.death;
const local=(s,k)=>{const site=s.runicSites?.[k],v=s.runicArtifacts?.[k],p=site&&s.runicPatterns?.[site.pattern];return site&&p?{site,v,p}:null;};
export function withRunicIndustry(l){if(l.maxOrder!==16||own(l,'industry'))throw Error('invalid runic industry builder');return {...structuredClone(l),industry:true};}
export const industryKinds=['authorize-production','revoke-production','operate-production','offer-artifact-sale','accept-artifact-sale','cancel-artifact-offer'];
const productionKinds=['authorize-production','revoke-production','operate-production'];
const applications=(l,p)=>p.glyphs.filter(k=>l.glyphs[k].kind==='root').map(k=>l.glyphs[k].application);
export function validIndustryArtifact(s,l,site,v,m,p){
 if(own(v,'salePrice')&&(!l.industry||!site.portable||!v.proven||!own(v,'offer')||!int(v.salePrice,1,Number.MAX_SAFE_INTEGER)||!own(s.economy?.balances,v.owner)||!own(s.economy?.balances,v.offer)))return false;
 if(own(v,'production')){const d=v.production;if(!l.industry||site.portable||!p.core||!v.proven||!v.apex?.construct||m.order<13||!only(d,['recipe','application','maxBatch'])||!own(s.goods?.recipes,d.recipe)||!applications(l,p).includes(d.application)||!int(d.maxBatch,1,4))return false;}
 return true;
}
export function validateIndustryTarget(s,l,t){
 const p=t.runic,z=local(s,p.subject),k=p.kind;
 if(!l.industry||!z||z.p.law!==p.law||own(p,'fact'))throw Error('invalid industrial target');
 let ok=false;
 if(productionKinds.includes(k)){
  if(z.site.portable||!z.p.core||z.site.location!==t.location)throw Error('invalid industrial site');
  if(k==='revoke-production')ok=!own(p,'other')&&!own(p,'amount')&&!own(p,'application');
  else ok=own(s.goods?.recipes,p.other)&&applications(l,z.p).includes(p.application)&&int(p.amount,1,4)&&(k!=='operate-production'||p.seconds>=2*p.amount);
 }else if(z.site.portable&&!own(p,'application')){
  if(k==='offer-artifact-sale')ok=!!s.actors[p.other]?.living&&int(p.amount,1,Number.MAX_SAFE_INTEGER);
  else if(k==='accept-artifact-sale')ok=!own(p,'other')&&int(p.amount,1,Number.MAX_SAFE_INTEGER);
  else ok=!own(p,'other')&&!own(p,'amount');
 }
 if(!ok)throw Error('invalid industrial target');
}
export function prepareIndustry(s,q,t,l,metrics){
 const a=q.actorId,p=t.runic,k=p.kind,z=local(s,p.subject),v=z?.v,bad={reason:'runic-capability'},m=s.runic?.[a];
 if(!l.industry||!v||!live(s,a)||z.p.law!==p.law||s.actors[a].location!==t.location)return bad;
 const plan={p,consume:[],action:{cost:0,seconds:p.seconds,dc:p.dc},modifier:0};
 const owner=v.owner,master=s.runic?.[v.creator],here=s.actors[owner]?.location===t.location;
 if(productionKinds.includes(k)){
  if(v.enterprise)return {reason:'enterprise-access'};
  if(z.site.portable||z.site.location!==t.location||!v.proven||!v.apex?.construct||master?.law!==p.law||master.order<13)return bad;
  if(k==='revoke-production')return a===owner&&v.production?{...plan,action:{...plan.action,dc:0}}:bad;
  if(!live(s,owner)||!v.integrity)return bad;
  if(k==='authorize-production'){
   if(a!==owner||v.production?.recipe===p.other&&v.production.application===p.application&&v.production.maxBatch===p.amount)return bad;
   return {...plan,action:{...plan.action,cost:4}};
  }
  const d=v.production,units=p.amount,metric=metrics(l,z.p),charge=metric.mu*units,wear=metric.wear*units;
  if(!d||d.recipe!==p.other||d.application!==p.application||units>d.maxBatch||p.seconds<2*units||
    a!==owner&&(v.apex.operator!==a||s.actors[a].controller!=='world')||v.charge<charge||v.integrity<wear||metric.mu>l.cores[z.p.core].throughput)return bad;
  const batch=prepareRecipeBatch(s,a,p.other,units);
  if(batch.reason)return batch;
  return {...plan,batch,charge,wear,modifier:metric.bonus};
 }
 if(!z.site.portable||!v.proven)return bad;
 if(k==='cancel-artifact-offer')return a===owner&&v.offer&&here?{...plan,action:{...plan.action,dc:0}}:bad;
 if(!live(s,owner)||!here)return bad;
 const b=s.economy?.balances;
 if(k==='offer-artifact-sale'){
  if(a!==owner||v.offer||a===p.other||!live(s,p.other)||s.actors[p.other].location!==t.location||!own(b,a)||!own(b,p.other))return bad;
  return {...plan,action:{...plan.action,dc:0}};
 }
 if(k==='accept-artifact-sale'){
  if(v.offer!==a||a===owner||v.salePrice!==p.amount)return bad;
  if(!own(b,a)||!own(b,owner)||b[a]<p.amount||b[owner]>Number.MAX_SAFE_INTEGER-p.amount)return {reason:'funds'};
  return {...plan,seller:owner,price:p.amount,action:{...plan.action,dc:0}};
 }
 return bad;
}
export function applyIndustry(s,q,plan,success){
 const a=q.actorId,p=plan.p,k=p.kind,v=s.runicArtifacts[p.subject];
 const result={kind:k,success,order:s.runic?.[a]?.order??0,consumed:[]};
 if(k==='operate-production'){
  v.charge-=plan.charge;v.integrity-=plan.wear;
  const items=applyRecipeBatch(s,a,plan.batch,success);
  return {...result,recipe:p.other,units:p.amount,items,site:p.subject,chargeDelta:-plan.charge,integrityDelta:-plan.wear};
 }
 if(!success)return result;
 switch(k){
  case 'authorize-production':v.production={recipe:p.other,application:p.application,maxBatch:p.amount};break;
  case 'revoke-production':delete v.production;break;
  case 'offer-artifact-sale':v.offer=p.other;v.salePrice=p.amount;break;
  case 'cancel-artifact-offer':delete v.offer;delete v.salePrice;break;
  case 'accept-artifact-sale':s.economy.balances[a]-=plan.price;s.economy.balances[plan.seller]+=plan.price;v.owner=a;v.transferred=true;delete v.offer;delete v.salePrice;return {...result,site:p.subject,coinDelta:-plan.price,seller:plan.seller,sellerCoinDelta:plan.price};
 }
 return result;
}
// Portable property only. Historical maker, inscriptions, stored energy and proof are retained.
export function inheritableRunes(s,owner){return Object.entries(s.runicArtifacts??{}).filter(([k,v])=>{const z=local(s,k);return v.owner===owner&&z?.site.portable&&s.runicLaws?.[z.p.law]?.industry;}).map(([k])=>k);}
export function inheritRunes(s,beneficiary,sites){for(const k of sites){const v=s.runicArtifacts[k];v.owner=beneficiary;delete v.offer;delete v.salePrice;}}
export function industryView(s,a){const facilities=Object.entries(s.runicArtifacts??{}).filter(([k,v])=>{const z=local(s,k);return v.production&&v.apex?.operator===a&&s.runicLaws?.[z?.p.law]?.industry;}).map(([site,v])=>({site,location:s.runicSites[site].location,owner:v.owner,...v.production,charge:v.charge,integrity:v.integrity}));return facilities.length?{runicFacilities:facilities}:{};}
