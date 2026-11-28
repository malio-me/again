// Genealogy is independent of institutional membership. Only explicit hereditary
// law definitions may transmit traits to newly introduced descendants.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const list=(xs,check=id)=>Array.isArray(xs)&&xs.every(check)&&new Set(xs).size===xs.length;
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const label=x=>typeof x==='string'&&x.trim().length>0;
const known=(s,k)=>own(s.world?.facts,k);
const houses=(s,a)=>s.kinship?.[a]?.houses??[];
function ancestry(s,a,ancestor){const todo=[...(s.kinship?.[a]?.parents??[])],seen=new Set();while(todo.length){const p=todo.pop();if(p===ancestor)return true;if(!seen.has(p)){seen.add(p);todo.push(...(s.kinship?.[p]?.parents??[]));}}return false;}
function actor(s,a){return id(a)&&own(s.actors,a)&&!!s.actors[a].living;}
export function validateFamilies(s){
 const f=s.families,k=s.kinship;
 if(f!==undefined&&!rec(f)||k!==undefined&&!rec(k))throw Error('invalid family registry');
 const organisations=new Set();
 for(const [key,v] of Object.entries(f??{})){
  if(!id(key)||!own(s.world?.entities,key)||!only(v,['law','organisation','succession'])||!Array.isArray(v.law))throw Error('invalid family');
  const traits=new Set();for(const r of v.law){if(!only(r,['constitution','lineage','nativeLaw','parentExpression','transmission','chance'])||!label(r.constitution)||!label(r.lineage)||!label(r.nativeLaw)||!['any','expressed'].includes(r.parentExpression)||!(r.transmission==='certain'&&r.chance===undefined||r.transmission==='chance'&&uint(r.chance)&&r.chance>=1&&r.chance<=9999)||traits.has(r.constitution))throw Error('invalid hereditary law');traits.add(r.constitution);}
  if(v.organisation!==undefined){if(!own(s.organisations,v.organisation)||organisations.has(v.organisation))throw Error('invalid family institution');organisations.add(v.organisation);}
  if(v.succession!==undefined){const p=v.succession;if(!v.organisation||!only(p,['legitimacy','descendantOf'])||p.legitimacy!==undefined&&!list(p.legitimacy,label)||p.descendantOf!==undefined&&!actor(s,p.descendantOf))throw Error('invalid family succession');}
 }
 for(const [a,v] of Object.entries(k??{})){
  if(!actor(s,a)||!only(v,['houses','parents','birthOrder','legitimacy','fact','revision'])||!list(v.houses,h=>own(f,h))||!list(v.parents,p=>actor(s,p)&&p!==a&&own(k,p))||!uint(v.birthOrder)||v.birthOrder===0||!label(v.legitimacy)||!known(s,v.fact)||s.world.facts[v.fact].kind!=='fact'||!uint(v.revision)||v.revision>s.revision)throw Error('invalid kinship');
  if(ancestry(s,a,a))throw Error('cyclic genealogy');
 }
 for(const t of Object.values(s.targets))if(own(t,'kinshipAccess')){const r=t.kinshipAccess;if(!only(r,['family'])||!own(f,r.family))throw Error('invalid kinship access');}
}
// Existing actors may receive additive biographical records, never new power or
// assets through registration. New NPCs inherit only explicitly configured laws.
export function registerFamilies(s,inputs){
 if(!own(inputs,'families')&&!own(inputs,'kinship'))return;
 const f=s.families??={},k=s.kinship??={};
 for(const [key,v] of Object.entries(inputs.families??{})){if(!id(key)||own(f,key)||!own(inputs.entities,key))throw Error('invalid new family');f[key]=structuredClone(v);}
 for(const [a,v] of Object.entries(inputs.kinship??{})){if(!actor(s,a)||own(k,a)||!rec(v)||own(v,'revision'))throw Error('invalid new kinship');k[a]={...structuredClone(v),revision:s.revision};}
 validateFamilies(s);
 // Parent-first ordering also permits several new generations in one atomic batch.
 const pending=new Set(Object.keys(inputs.kinship??{}).filter(a=>own(inputs.actors,a)));
 while(pending.size){let advanced=false;for(const a of [...pending]){
  const v=k[a];if(v.parents.some(p=>pending.has(p)))continue;
  const l=s.actors[a].living,grants=new Map(),governed=new Set();
  if(v.parents.length)for(const h of v.houses)for(const r of f[h].law)governed.add(r.constitution);
  for(const p of v.parents)for(const h of houses(s,p))for(const r of f[h].law){
   governed.add(r.constitution);
   const c=s.actors[p].living.development?.constitutions.find(c=>c.id===r.constitution&&c.origin==='inherited'&&c.lineage===r.lineage&&c.nativeLaw===r.nativeLaw&&(r.parentExpression==='any'||c.expression==='expressed'));
   if(c){const grant={id:r.constitution,nativeLaw:r.nativeLaw,origin:'inherited',lineage:r.lineage,expression:'dormant'};const candidate={grant,chance:r.transmission==='certain'?10000:r.chance};if(grants.has(grant.id)&&JSON.stringify(grants.get(grant.id))!==JSON.stringify(candidate))throw Error('conflicting hereditary laws');grants.set(grant.id,candidate);}
  }
  if(l.development?.constitutions.some(c=>governed.has(c.id)))throw Error('governed trait must be transmitted by law');
  for(const [,{grant:c,chance}] of [...grants].sort(([a],[b])=>a<b?-1:a>b?1:0)){if(chance<10000){let x;do{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;x=s.rng;}while(x>=4294960000);if(x%10000>=chance)continue;}const d=l.development??={ancestry:{lineages:[]},constitutions:[],potential:[]};if(!d.ancestry.lineages.includes(c.lineage))d.ancestry.lineages.push(c.lineage);d.constitutions.push(c);}
  pending.delete(a);advanced=true;
 }if(!advanced)throw Error('cyclic genealogy');}
}
export function prepareKinship(s,t,a){return t.kinshipAccess&&!houses(s,a).includes(t.kinshipAccess.family)?{reason:'family-access'}:null;}
export function familyEligible(s,org,a){
 const entry=Object.entries(s.families??{}).find(([,f])=>f.organisation===org&&f.succession!==undefined);
 if(!entry)return true;
 const [family,f]=entry,k=s.kinship?.[a],p=f.succession;
 return !!k&&k.houses.includes(family)&&(!p.legitimacy||p.legitimacy.includes(k.legitimacy))&&(!p.descendantOf||ancestry(s,a,p.descendantOf));
}
// The GM sees the genealogy; an actor sees only biographical facts they know.
// Neither projection discloses hidden constitutions through kinship.
export function familyView(s,a){
 if(!s.kinship)return {};
 const knowledge=s.actors[a].knowledge,visible=(x)=>!!s.kinship[x]&&knowledge.includes(s.kinship[x].fact);
 const ownRecord=visible(a)?s.kinship[a]:null;
 const families=ownRecord?ownRecord.houses.map(id=>({id,name:s.world.entities[id].name})):[];
 const relatives=ownRecord?Object.entries(s.kinship).filter(([x,k])=>x!==a&&visible(x)&&(k.houses.some(h=>ownRecord.houses.includes(h))||ancestry(s,a,x)||ancestry(s,x,a))).map(([id,k])=>({id,name:s.actors[id].living.name,parents:k.parents.filter(visible),birthOrder:k.birthOrder,legitimacy:k.legitimacy})):[];
 return {families,relatives,...(ownRecord?{kinship:{parents:ownRecord.parents.filter(visible),birthOrder:ownRecord.birthOrder,legitimacy:ownRecord.legitimacy}}:{})};
}
