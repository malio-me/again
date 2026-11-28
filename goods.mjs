import {validateCredential,hasCredential} from './professions.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>uint(x)&&x>0;
const kinds=['craft','buy','sell','gather'];
const count=(m,k)=>own(m,k)?m[k]:0;
const empty=()=>({items:{},recipes:{},stocks:{}});
function quantities(g,m){return rec(m)&&Object.entries(m).every(([k,v])=>own(g.items,k)&&positive(v));}
export function validateGoods(s){
 const g=s.goods;
 if(g!==undefined){
  if(!rec(g)||!rec(g.items)||!rec(g.recipes)||!rec(g.stocks))throw Error('invalid goods');
  for(const [k,v] of Object.entries(g.items))if(!id(k)||!rec(v)||typeof v.name!=='string'||!v.name.trim()||!id(v.kind))throw Error('invalid item');
  for(const [k,r] of Object.entries(g.recipes)){
   if(!id(k)||!rec(r)||!quantities(g,r.inputs)||!Object.keys(r.inputs).length||!quantities(g,r.outputs)||!Object.keys(r.outputs).length||!quantities(g,r.failure)||!quantities(g,r.tools))throw Error('invalid recipe');
   if(r.credential!==undefined)validateCredential(s,r.credential);
  }
  for(const [k,m] of Object.entries(g.stocks))if(!id(k)||!quantities(g,m)||!own(s.actors,k)&&!own(s.world?.entities,k))throw Error('invalid stock');
 }
 for(const t of Object.values(s.targets))if(own(t,'goods')){
  const p=t.goods;
  if(!rec(p)||!kinds.includes(p.kind)||!uint(p.cost)||!positive(p.seconds)||!uint(p.uses)||!uint(p.dc)||['travel','social','healthCare','nativePractice','nativeChallenge','profession','context'].some(k=>own(t,k)))throw Error('invalid goods target');
  if(p.kind==='craft'){if(!own(g?.recipes,p.recipe)||!positive(p.dc))throw Error('invalid craft target');}
  else if(!own(g?.items,p.item)||!positive(p.quantity)||!own(g?.stocks,p.vendor)||own(s.actors,p.vendor)||p.dc!==0||!uint(p.price)||p.kind==='gather'&&p.price!==0||p.kind!=='gather'&&(!positive(p.price)||!own(s.economy?.balances,p.vendor)))throw Error('invalid trade target');
 }
}
// Only new non-actor entities may introduce opening stock; existing stock changes by actions.
export function registerGoods(s,inputs){
 if(!['items','recipes','stocks'].some(k=>own(inputs,k)))return;
 const g=s.goods??=empty();
 for(const k of ['items','recipes','stocks'])for(const [key,v] of Object.entries(inputs[k]??{})){
  if(!id(key)||own(g[k],key))throw Error('duplicate goods identity');
  if(k==='stocks'&&(!rec(v)||Object.keys(v).length&&(!own(inputs.entities,key)||own(s.actors,key))))throw Error('opening stock requires new entity');
  g[k][key]=structuredClone(v);
 }
}
function fits(m,delta){return Object.entries(delta).every(([k,v])=>Number.isSafeInteger(v)&&Number.isSafeInteger(count(m,k)+v)&&count(m,k)+v>=0);}
function change(m,delta){for(const [k,v] of Object.entries(delta)){const n=count(m,k)+v;if(n)m[k]=n;else delete m[k];}}
function net(inputs,outputs){const d={};for(const [k,v] of Object.entries(inputs))d[k]=-v;for(const [k,v] of Object.entries(outputs))d[k]=count(d,k)+v;return d;}
// Shared recipe evaluation: each unit consumes inputs, reusable tools remain in stock.
export function prepareRecipeBatch(s,a,recipe,units=1,stockOwner=a){
 const g=s.goods,r=g?.recipes[recipe],actor=s.actors[a],m=g?.stocks[stockOwner];
 if(!actor?.living||!own(g?.stocks,stockOwner))return {reason:'inventory-unavailable'};
 if(!r||!positive(units)||units>4)return {reason:'unsupported'};
 if(r.credential&&!hasCredential(actor,r.credential))return {reason:'professional-capability'};
 const scale=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v*units]));
 const inputs=scale(r.inputs),outputs=scale(r.outputs),failure=scale(r.failure);
 if([inputs,outputs,failure].some(o=>Object.values(o).some(v=>!positive(v))))return {reason:'overflow'};
 for(const k of new Set([...Object.keys(inputs),...Object.keys(r.tools)]))if(count(m,k)-count(inputs,k)<count(r.tools,k))return {reason:'materials-or-tools'};
 const yes=net(inputs,outputs),no=net(inputs,failure);
 if(!fits(m,yes)||!fits(m,no))return {reason:'overflow'};
 return {success:yes,failure:no};
}
export function applyRecipeBatch(s,a,plan,success,stockOwner=a){const delta=success?plan.success:plan.failure;change(s.goods.stocks[stockOwner],delta);return {...delta};}
export function prepareGoods(s,a,t,q){
 const p=t.goods,g=s.goods;if(!p||p.kind!==q.intent)return {reason:'unsupported'};
 if(!a.living||!own(g.stocks,q.actorId))return {reason:'inventory-unavailable'};
 if(!p.uses)return {reason:'goods-unavailable'};
 const m=g.stocks[q.actorId],action={cost:p.cost,seconds:p.seconds,dc:p.dc};
 if(p.kind==='craft'){
  const batch=prepareRecipeBatch(s,q.actorId,p.recipe);return batch.reason?batch:{action,...batch};
 }
 if(s.runicArtifacts?.[p.vendor]?.enterprise)return {reason:'enterprise-access'};
 const v=g.stocks[p.vendor],d={[p.item]:p.kind==='sell'?-p.quantity:p.quantity},other={[p.item]:-d[p.item]};
 if(!fits(m,d)||!fits(v,other))return {reason:'stock'};
 const coin=p.kind==='sell'?p.price:-p.price;
 if(coin){const b=s.economy?.balances;if(!own(b,q.actorId)||!fits(b,{[q.actorId]:coin,[p.vendor]:-coin}))return {reason:'funds'};}
 return {action,success:d,failure:{},vendor:p.vendor,other,coin};
}
export function applyGoods(s,q,plan,success){
 const p=s.targets[q.targetId].goods,m=s.goods.stocks[q.actorId],delta=success?plan.success:plan.failure;
 change(m,delta);p.uses--;
 if(success&&plan.vendor){change(s.goods.stocks[plan.vendor],plan.other);if(plan.coin){s.economy.balances[q.actorId]+=plan.coin;s.economy.balances[plan.vendor]-=plan.coin;}}
 return {kind:p.kind,items:{...delta},coinDelta:success?(plan.coin??0):0};
}
export function goodsView(s,actorId){return own(s.goods?.stocks,actorId)?{inventory:Object.entries(s.goods.stocks[actorId]).map(([item,quantity])=>({item,name:s.goods.items[item].name,quantity}))}:{};}
