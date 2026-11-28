import {architectureLawActive} from './martial-architecture.mjs';
// Reconstructed Supreme capabilities, not recovered numerical specifications.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const pos=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000;
const kinds=['war-furnace','titan-load','origin-sight','void-mantle','weapon-resonance','adaptive-body'];
const extra={'war-furnace':'limit','titan-load':'load','origin-sight':null,'void-mantle':'capacity','weapon-resonance':'practice','adaptive-body':'resistance'};
export const supremeKind=g=>kinds.includes(g?.kind);
export function validSupremeGift(g){const k=extra[g.kind];return supremeKind(g)&&only(g,['kind','cost','realm','duration',...(k?[k]:[])])&&pos(g.duration)&&(!k||pos(g[k]));}
export function validSupremeState(s,g,v){const k=g.kind,fields=k==='void-mantle'?['remaining']:k==='adaptive-body'?['adapted']:['war-furnace','weapon-resonance'].includes(k)?['spent']:[];
 return only(v,['until',...fields])&&Number.isSafeInteger(v.until)&&v.until>0&&v.until-s.time<=g.duration&&(k==='void-mantle'?Number.isSafeInteger(v.remaining)&&v.remaining>=0&&v.remaining<=g.capacity:k==='adaptive-body'?[null,'environment','spiritual'].includes(v.adapted):fields.length?typeof v.spent==='boolean':true);}
const active=(v,time,seconds=0)=>v&&v.until>time&&v.until-time>=seconds;
export function prepareSupreme(s,g,v,p){if(active(v,s.time))return {reason:'gift-active'};if(s.time>Number.MAX_SAFE_INTEGER-p.seconds-g.duration)return {reason:'overflow'};return null;}
export function applySupreme(s,g){return {until:s.time+g.duration,...(g.kind==='void-mantle'?{remaining:g.capacity}:g.kind==='adaptive-body'?{adapted:null}:['war-furnace','weapon-resonance'].includes(g.kind)?{spent:false}:{})};}
export function supremeView(s,g,v){return {until:v?.until??0,active:!!active(v,s.time),...(v??{})};}
function gifts(s,a,kind){const m=s.martial?.[a];if(!m)return [];const l=s.martialLaws[m.law];return Object.entries(m.gifts??{}).filter(([k])=>l.traits[k]?.gift?.kind===kind).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>({id:k,v,g:l.traits[k].gift,m}));}
// Load and analytical capabilities never override location, knowledge, injury or ordinary feasibility.
export function validateSupremeAccess(s,t,l,r){const u=r.supreme;if(u===undefined)return;if(!only(u,['trait','load','evolved'])||!own(l.traits,u.trait)||!t.context)throw Error('invalid Supreme access');const g=l.traits[u.trait].gift;if(own(u,'evolved')&&(u.evolved!==true||!l.traits[u.trait].architecture?.law||t.martialUse||t.martialIntentUse))throw Error('invalid evolved Supreme access');
 if(g?.kind==='titan-load'){if(!pos(u.load)||u.load>g.load)throw Error('invalid Supreme load');}
 else if(g?.kind!=='origin-sight'||own(u,'load')||!t.context.requiresKnowledge?.length||!t.context.successFacts?.length)throw Error('invalid Supreme insight');}
export function supremeAccess(s,t,a){const u=t.martialAccess?.supreme;if(!u)return true;const m=s.martial?.[a],v=m?.gifts?.[u.trait];return u.evolved?architectureLawActive(s.martialLaws[m?.law],m,u.trait):!!active(v,s.time,t.context.seconds);}
export function prepareSupremeUse(s,q,t){const u=t.martialAccess?.supreme;if(!u?.evolved)return null;const m=s.martial?.[q.actorId],l=s.martialLaws?.[m?.law];if(!m||m.law!==t.martialAccess.law||!architectureLawActive(l,m,u.trait))return {reason:'martial-capability'};const cost=l.traits[u.trait].gift.cost;return m.vital<cost?{reason:'vital-force'}:{intent:'constitution-'+u.trait,cost,modifier:0};}
// Transfer practice only between compatible already-mastered techniques; no proof or knowledge bypass.
export function weaponTransfer(s,a,technique,seconds){const t=s.martialTechniques[technique],m=s.martial[a],l=s.martialLaws[m.law];for(const [id,trait] of Object.entries(l.traits)){if(trait.gift?.kind!=='weapon-resonance'||!architectureLawActive(l,m,id)||m.depth?.techniques[technique]?.practice)continue;const from=Object.keys(m.depth?.techniques??{}).sort().find(k=>k!==technique&&m.depth.techniques[k].proven&&s.martialTechniques[k].applications.some(x=>t.applications.includes(x)));if(from)return {id,from,practice:trait.gift.practice,permanent:true};}for(const {id,v,g,m} of gifts(s,a,'weapon-resonance')){if(v.spent||!active(v,s.time,seconds))continue;const from=Object.keys(m.depth?.techniques??{}).sort().find(k=>k!==technique&&m.depth.techniques[k].proven&&s.martialTechniques[k].applications.some(x=>t.applications.includes(x)));if(from)return {id,from,practice:g.practice};}return null;}
export function consumeTransfer(s,a,p){if(p&&!p.permanent)s.martial[a].gifts[p.id].spent=true;}
export function supremeProtection(s,a,t,plan,success){const e=success?plan.onSuccess:plan.onFailure;if(t.martial||!e?.damage)return {plan,absorbed:0};let damage=e.damage;const effects=[];
 for(const {id,v} of gifts(s,a,'void-mantle'))if(e.damageKind==='magical'&&v.until>=s.time&&v.remaining&&damage){const n=Math.min(damage,v.remaining);damage-=n;v.remaining-=n;effects.push({constitution:id,absorbed:n});}
 for(const {id,v,g,m} of gifts(s,a,'adaptive-body'))if(v.adapted===e.damageKind&&damage){const permanent=architectureLawActive(s.martialLaws[m.law],m,id);if(!permanent&&v.until<s.time)continue;const n=Math.min(damage,g.resistance,permanent?m.vital:damage);if(!n)continue;if(permanent)m.vital-=n;damage-=n;effects.push({constitution:id,absorbed:n,...(permanent?{vitalDelta:-n}:{})});}
 const absorbed=e.damage-damage;return absorbed?{absorbed,effects,plan:{...plan,[success?'onSuccess':'onFailure']:{...e,damage,...(!damage?{injury:undefined,fatal:false}:{})}}}:{plan,absorbed:0};}
// Actual surviving damage, not hypothetical or absorbed harm, drives these reactions.
export function supremeAfter(s,a,t,plan,success,health,capacity){if(t.martial||!health||health.hp<=0)return [];const e=success?plan.onSuccess:plan.onFailure,events=[],m=s.martial[a],l=s.martialLaws[m.law];
 for(const x of health.supremeProtection??[]){const g=l.traits[x.constitution]?.gift;if(g?.kind!=='void-mantle'||!architectureLawActive(l,m,x.constitution))continue;const n=Math.min(x.absorbed,capacity-m.vital);if(n>0){m.vital+=n;events.push({constitution:x.constitution,vitalDelta:n,source:'absorbed-magic'});}}
 if(health.hpDelta>=0)return events;
 if(['kinetic','magical'].includes(e.damageKind)){for(const [id,t] of Object.entries(l.traits)){const g=t.gift;if(g?.kind!=='war-furnace'||!architectureLawActive(l,m,id))continue;const n=Math.min(-health.hpDelta,g.limit,capacity-m.vital);if(n>0){m.vital+=n;events.push({constitution:id,vitalDelta:n});}}}
 if(e.damageKind==='kinetic')for(const {id,v,g} of gifts(s,a,'war-furnace'))if(!architectureLawActive(l,m,id)&&!v.spent&&v.until>=s.time){const n=Math.min(-health.hpDelta,g.limit,capacity-m.vital);if(n>0){m.vital+=n;v.spent=true;events.push({constitution:id,vitalDelta:n});}}
 if(['environment','spiritual'].includes(e.damageKind))for(const {id,v} of gifts(s,a,'adaptive-body'))if(v.until>=s.time&&v.adapted===null){v.adapted=e.damageKind;events.push({constitution:id,adapted:v.adapted});}
 return events;}
