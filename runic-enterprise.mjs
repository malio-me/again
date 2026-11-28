import {formationOccupant} from './runic-grand.mjs';
// Institutional operating agreements, local warehouse stock and paid logistics.
import {prepareRecipeBatch,applyRecipeBatch} from './goods.mjs';
import {hasCredential} from './professions.mjs';
import {prepareTravel} from './travel-law.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const only=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const MAX=Number.MAX_SAFE_INTEGER;
const live=(s,a)=>!!s.actors[a]?.living&&s.actors[a].living.health.hp>0&&!s.lifecycles?.[a]?.death;
const count=(o,k)=>own(o,k)?o[k]:0;
const facility=(s,k)=>{const site=s.runicSites?.[k],v=s.runicArtifacts?.[k],p=site&&s.runicPatterns?.[site.pattern],l=p&&s.runicLaws?.[p.law];return site&&v&&p&&l?.enterprise&&!site.portable&&p.core&&v.proven&&v.apex?.construct&&s.runic?.[v.creator]?.order>=13?{site,v,p,l,key:k}:null;};
const role=(s,org,a)=>{const o=s.organisations?.[org],r=o?.members?.[a]?.role;return own(o?.roles,r)?{id:r,...o.roles[r]}:null;};
const eligible=(s,org,a)=>{const r=role(s,org,a);return live(s,a)&&r&&(!r.credential||hasCredential(s.actors[a],r.credential))?r:null;};
const manager=(s,org,a)=>eligible(s,org,a)?.permissions.includes('treasury')===true;
const worker=(s,d,a)=>eligible(s,d.organisation,a)?.id===d.role;
const terms=(s,p)=>own(s.organisations,p.organisation)&&own(s.organisations[p.organisation].roles,p.role)&&own(s.economy?.balances,p.organisation)&&int(p.wage,0,MAX);
const sameTerms=(d,p)=>d?.organisation===p.organisation&&d.role===p.role&&d.wage===p.wage;
const active=z=>z?.v.enterprise?.accepted===true;
const stock=(s,k)=>s.goods?.stocks[k];
const fits=(s,from,to,item,n)=>from!==to&&own(s.goods?.stocks,from)&&own(s.goods?.stocks,to)&&count(stock(s,from),item)>=n&&count(stock(s,to),item)<=MAX-n;
const money=(s,from,to,n)=>n===0||from!==to&&own(s.economy?.balances,from)&&own(s.economy?.balances,to)&&s.economy.balances[from]>=n&&s.economy.balances[to]<=MAX-n;
function moveStock(s,from,to,item,n){const a=stock(s,from),b=stock(s,to);a[item]-=n;if(!a[item])delete a[item];b[item]=count(b,item)+n;}
function moveMoney(s,from,to,n){if(n){s.economy.balances[from]-=n;s.economy.balances[to]+=n;}}
const apps=(l,p)=>p.glyphs.filter(k=>l.glyphs[k].kind==='root').map(k=>l.glyphs[k].application);
const vendor=(s,id,loc)=>own(s.world?.entities,id)&&!own(s.actors,id)&&!own(s.organisations,id)&&!own(s.runicSites,id)&&own(s.goods?.stocks,id)&&own(s.economy?.balances,id)&&s.world.entities[id].links.some(x=>x.kind==='entity'&&x.id===loc);
export function withRunicEnterprise(l){if(l.maxOrder!==16||l.industry!==true||own(l,'enterprise'))throw Error('invalid Runic enterprise builder');return {...structuredClone(l),enterprise:true};}
export const enterpriseKinds=['offer-enterprise','accept-enterprise','close-enterprise','enterprise-produce','enterprise-deposit','enterprise-withdraw','enterprise-buy','enterprise-sell','enterprise-freight','enterprise-charge','enterprise-maintain'];
export function validEnterpriseArtifact(s,l,key,v){if(!own(v,'enterprise'))return true;const z=facility(s,key),d=v.enterprise;return !!z&&l.enterprise===true&&!!v.production&&only(d,['organisation','role','wage','accepted'])&&terms(s,d)&&typeof d.accepted==='boolean'&&own(s.goods?.stocks,key)&&!own(s.actors,key)&&!own(s.organisations,key)&&(d.accepted||!Object.keys(stock(s,key)).length);}
export function validateEnterpriseTarget(s,l,t){const p=t.runic,k=p.kind,site=s.runicSites?.[p.subject],sp=site&&s.runicPatterns?.[site.pattern],base=['law','kind','seconds','dc','subject'];
 if(!l.enterprise||!site||site.portable||!sp?.core||sp.law!==p.law||site.location!==t.location)throw Error('invalid enterprise site');
 let ok=false;const fields=xs=>only(p,[...base,...xs]),quantity=()=>own(s.goods?.items,p.item)&&int(p.amount,1,10000);
 if(k==='offer-enterprise'||k==='accept-enterprise')ok=fields(['organisation','role','wage'])&&terms(s,p)&&own(s.goods?.stocks,p.subject)&&!own(s.actors,p.subject)&&!own(s.organisations,p.subject);
 else if(k==='close-enterprise'||k==='enterprise-maintain')ok=fields([]);
 else if(k==='enterprise-charge')ok=fields(['amount'])&&int(p.amount,1,10000);
 else if(k==='enterprise-produce')ok=fields(['other','application','amount'])&&own(s.goods?.recipes,p.other)&&apps(l,sp).includes(p.application)&&int(p.amount,1,4)&&p.seconds>=2*p.amount;
 else if(k==='enterprise-deposit'||k==='enterprise-withdraw')ok=fields(['item','amount'])&&quantity();
 else if(k==='enterprise-buy'||k==='enterprise-sell')ok=fields(['item','amount','other','price'])&&quantity()&&int(p.price,1,MAX)&&vendor(s,p.other,t.location);
 else if(k==='enterprise-freight'){const dest=s.runicSites?.[p.other],dp=dest&&s.runicPatterns?.[dest.pattern],route=s.targets[p.route];ok=fields(['item','amount','other','route'])&&quantity()&&p.other!==p.subject&&!!dest&&!dest.portable&&!!dp?.core&&s.runicLaws?.[dp.law]?.enterprise&&(dest.location===site.location?!own(p,'route')&&p.seconds>=2:!!route&&only(route,['location','progress','travel','secret'])&&route.location===site.location&&route.travel?.to===dest.location&&p.seconds===route.travel.seconds+2);}
 if(!ok)throw Error('invalid enterprise target');}
export function prepareEnterprise(s,q,t,l,metrics,capacity){const a=q.actorId,p=t.runic,k=p.kind,z=facility(s,p.subject),bad={reason:'enterprise-access'};
 if(!z||z.l!==l||!live(s,a)||s.actors[a].location!==t.location||z.site.location!==t.location)return bad;
 const v=z.v,d=v.enterprise,org=d?.organisation,plan={p,consume:[],action:{cost:0,seconds:p.seconds,dc:0},modifier:0};
 if(k==='offer-enterprise')return a===v.owner&&!d&&!!v.production&&terms(s,p)&&own(s.goods?.stocks,p.subject)&&!Object.keys(stock(s,p.subject)).length?plan:bad;
 if(k==='accept-enterprise')return d&&!d.accepted&&sameTerms(d,p)&&a!==v.owner&&live(s,v.owner)&&manager(s,org,a)?plan:bad;
 if(k==='close-enterprise')return d&&!v.utility&&!formationOccupant(s,p.subject)&&(a===v.owner||manager(s,org,a))&&!Object.keys(stock(s,p.subject)).length?plan:bad;
 if(!active(z)||!worker(s,d,a)&&!manager(s,org,a))return bad;
 if(k==='enterprise-produce'){if(!worker(s,d,a))return bad;const r=v.production,n=p.amount,metric=metrics(l,z.p),charge=metric.mu*n,wear=metric.wear*n,wage=d.wage*n;
 if(!r||r.recipe!==p.other||r.application!==p.application||n>r.maxBatch||p.seconds<2*n||v.charge<charge||v.integrity<wear||metric.mu>l.cores[z.p.core].throughput)return {reason:'runic-capability'};
 if(!int(wage,0,MAX)||!money(s,org,a,wage))return {reason:'funds'};const batch=prepareRecipeBatch(s,a,p.other,n,p.subject);if(batch.reason)return batch;return {...plan,batch,charge,wear,wage,org,modifier:metric.bonus,action:{...plan.action,dc:p.dc}};}
 if(k==='enterprise-charge')return v.integrity>0&&p.amount<=capacity(l,z.p)-v.charge?{...plan,action:{...plan.action,cost:p.amount,dc:p.dc}}:{reason:'runic-capability'};
 if(k==='enterprise-maintain'){const m=s.runic?.[a];if(m?.law!==z.p.law||m.order<5||m.patterns[z.site.pattern]!==l.mastery||v.integrity>=l.materials[z.p.material].durability)return {reason:'runic-capability'};if(count(stock(s,p.subject),z.p.material)<1)return {reason:'materials-or-tools'};return {...plan,material:z.p.material,restore:Math.min(5,l.materials[z.p.material].durability-v.integrity),action:{...plan.action,cost:2,dc:p.dc}};}
 if(k==='enterprise-deposit')return fits(s,a,p.subject,p.item,p.amount)?{...plan,from:a,to:p.subject}:{reason:'stock'};
 if(!manager(s,org,a))return bad;
 if(k==='enterprise-withdraw')return fits(s,p.subject,a,p.item,p.amount)?{...plan,from:p.subject,to:a}:{reason:'stock'};
 if(k==='enterprise-buy'||k==='enterprise-sell'){if(!vendor(s,p.other,t.location))return bad;const buy=k==='enterprise-buy',from=buy?p.other:p.subject,to=buy?p.subject:p.other,payer=buy?org:p.other,payee=buy?p.other:org;if(!fits(s,from,to,p.item,p.amount))return {reason:'stock'};if(!money(s,payer,payee,p.price))return {reason:'funds'};return {...plan,from,to,payer,payee,price:p.price};}
 if(k==='enterprise-freight'){const dest=facility(s,p.other);if(!active(dest)||dest.v.enterprise.organisation!==org||!fits(s,p.subject,p.other,p.item,p.amount))return {reason:'stock'};if(dest.site.location===z.site.location)return {...plan,from:p.subject,to:p.other};const route=s.targets[p.route];if(!route||!only(route,['location','progress','travel','secret'])||route.location!==z.site.location||route.travel?.to!==dest.site.location||p.seconds!==route.travel.seconds+2)return {reason:'route-unknown'};const leg=prepareTravel(s.actors[a],route);if(leg.reason)return leg;return {...plan,from:p.subject,to:p.other,travel:{to:leg.to},action:{...plan.action,cost:leg.action.cost}};}
 return bad;}
export function applyEnterprise(s,q,plan,success){const a=q.actorId,p=plan.p,k=p.kind,v=facility(s,p.subject).v,result={kind:k,success,order:s.runic?.[a]?.order??0,consumed:[],site:p.subject};
 if(k==='enterprise-produce'){v.charge-=plan.charge;v.integrity-=plan.wear;const items=applyRecipeBatch(s,a,plan.batch,success,p.subject);if(success)moveMoney(s,plan.org,a,plan.wage);return {...result,organisation:plan.org,recipe:p.other,units:p.amount,items,chargeDelta:-plan.charge,integrityDelta:-plan.wear,coinDelta:success?plan.wage:0};}
 if(k==='enterprise-maintain'){const m=stock(s,p.subject);if(--m[plan.material]===0)delete m[plan.material];if(success)v.integrity+=plan.restore;return {...result,consumed:[plan.material],integrityDelta:success?plan.restore:0};}
 if(!success)return result;
 if(k==='offer-enterprise')v.enterprise={organisation:p.organisation,role:p.role,wage:p.wage,accepted:false};
 else if(k==='accept-enterprise')v.enterprise.accepted=true;
 else if(k==='close-enterprise')delete v.enterprise;
 else if(k==='enterprise-charge'){v.charge+=p.amount;return {...result,chargeDelta:p.amount};}
 else if(plan.from){moveStock(s,plan.from,plan.to,p.item,p.amount);if(plan.price)moveMoney(s,plan.payer,plan.payee,plan.price);return {...result,from:plan.from,to:plan.to,item:p.item,quantity:p.amount,...(plan.price?{price:plan.price,payer:plan.payer,payee:plan.payee}:{})};}
 return result;}
export function enterpriseView(s,a){const entries=Object.keys(s.runicArtifacts??{}).map(k=>facility(s,k)).filter(z=>z?.v.enterprise).filter(z=>z.v.owner===a||manager(s,z.v.enterprise.organisation,a)||active(z)&&worker(s,z.v.enterprise,a)).map(z=>({site:z.key,location:z.site.location,owner:z.v.owner,...z.v.enterprise,recipe:z.v.production.recipe,maxBatch:z.v.production.maxBatch,charge:z.v.charge,integrity:z.v.integrity,...(active(z)&&(manager(s,z.v.enterprise.organisation,a)||worker(s,z.v.enterprise,a))?{stock:{...stock(s,z.key)}}:{})}));return entries.length?{runicEnterprises:entries}:{};}
