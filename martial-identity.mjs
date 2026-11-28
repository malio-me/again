import {architectureLawActive} from './martial-architecture.mjs';
import {supremeKind,validSupremeGift,validSupremeState,prepareSupreme,applySupreme,supremeView} from './martial-supreme.mjs';
// MC-01 aptitude families, functional anatomy and distinct constitution gifts.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=(x,min=1,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const ids=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const grades=['F','E','D','C','B','A','S','SS'];
export const aptitudeFamilies=Object.freeze(['physical-architecture','vital-architecture','vital-regulation','physiological-adaptation','motor-coordination']);
const key=k=>'martial-'+k;
const potential=(s,a)=>s.actors[a].living.development.potential;
const find=(s,a,k)=>potential(s,a).find(g=>g.disciplines.includes(key(k)));
const base=(s,a)=>grades.indexOf(potential(s,a).find(g=>g.disciplines.includes('martial'))?.profile);
const expressed=(s,a,k)=>s.actors[a].living.development?.constitutions.some(c=>c.id===k&&c.nativeLaw==='martial-v1'&&c.expression==='expressed');
export function validateIdentityLaw(l){
 if(l.aptitudes!==undefined&&(l.aptitudes!==true||!l.mc01))throw Error('invalid martial aptitude law');
 if(l.anatomyFunctions!==undefined&&(!l.mc01||!rec(l.anatomyFunctions)||Object.keys(l.anatomyFunctions).length>100))throw Error('invalid functional anatomy');
 for(const [k,f] of Object.entries(l.anatomyFunctions??{}))if(!id(k)||!only(f,['pathways','refined','circulation'])||!ids(f.pathways)||!f.pathways.length||!f.pathways.every(x=>own(l.pathways,x))||!ids(f.refined)||!f.refined.every(x=>f.pathways.includes(x)&&own(l.depth?.refinement,x))||!int(f.circulation,0,100))throw Error('invalid anatomical function');
 for(const t of Object.values(l.traits))if(t.gift!==undefined){const g=t.gift;if(!l.mc01||!rec(g)||!int(g.cost)||!int(g.realm,6,24)||!(supremeKind(g)?validSupremeGift(g):g.kind==='chambers'?only(g,['kind','cost','realm','count','reserve'])&&int(g.count,1,12)&&int(g.reserve):g.kind==='renewal'?only(g,['kind','cost','realm','hp','cooldown'])&&int(g.hp)&&int(g.cooldown):g.kind==='integrity'&&only(g,['kind','cost','realm','duration','limit'])&&int(g.duration)&&int(g.limit)))throw Error('invalid constitution gift');}
}
function focusedGrade(b,i,j){return grades[Math.max(0,Math.min(7,b+(i===j?1:i===(j+1)%5?-1:0)))];}
function validateAptitudes(s,a){const b=base(s,a),values=aptitudeFamilies.map(k=>find(s,a,k));if(b<0||values.some((g,i)=>!g||g.group!==key(aptitudeFamilies[i])||g.disciplines.length!==1)||!aptitudeFamilies.some((_,j)=>values.every((g,i)=>g.profile===focusedGrade(b,i,j))))throw Error('invalid correlated martial aptitude');}
export function enrollAptitudes(s,a,l,focus){if(!l.aptitudes){if(focus!==undefined)throw Error('aptitude law required');return;}
 if(aptitudeFamilies.some(k=>find(s,a,k))){if(focus!==undefined)throw Error('existing martial aptitude');validateAptitudes(s,a);return;}
 if(focus!==undefined&&!aptitudeFamilies.includes(focus))throw Error('invalid aptitude focus');
 if(focus===undefined){let x;do{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;x=s.rng;}while(x>=4294967295);focus=aptitudeFamilies[x%5];}
 const b=base(s,a),j=aptitudeFamilies.indexOf(focus);
 for(const [i,k] of aptitudeFamilies.entries())potential(s,a).push({group:key(k),disciplines:[key(k)],profile:focusedGrade(b,i,j)});
 validateAptitudes(s,a);
}
export function aptitudeGrade(s,a,p){const l=s.martialLaws[s.martial[a].law];if(!l.aptitudes)return undefined;const k=['condition','prove'].includes(p.kind)?'physical-architecture':['open-pathway','open-gate','prove-network','form-chamber','form-dantian','form-vital-core','awaken-vital'].includes(p.kind)?'vital-architecture':['circulate','refine-pathway','condense-vital','raise-domain'].includes(p.kind)?'vital-regulation':['study-technique','prove-technique','reinforce'].includes(p.kind)?'motor-coordination':'physiological-adaptation';return find(s,a,k).profile;}
export function activeFunctions(l,m){return Object.entries(l.anatomyFunctions??{}).filter(([,f])=>f.pathways.every(k=>m.open.includes(k))&&f.refined.every(k=>m.depth?.refined[k]===l.depth.refinement[k])).map(([k])=>k);}
export const circulationBonus=(l,m)=>activeFunctions(l,m).reduce((n,k)=>n+l.anatomyFunctions[k].circulation,0);
export function validateIdentityActor(s,a,l,m,rank){if(l.aptitudes)validateAptitudes(s,a);if(m.gifts!==undefined&&!rec(m.gifts))throw Error('invalid constitution gift state');
 for(const [k,v] of Object.entries(m.gifts??{})){const g=l.traits[k]?.gift;if(!g||!expressed(s,a,k)||rank<g.realm||!(supremeKind(g)?validSupremeState(s,g,v):g.kind==='chambers'?only(v,['formed'])&&int(v.formed,1,g.count):g.kind==='renewal'?only(v,['readyAt'])&&int(v.readyAt,1,Number.MAX_SAFE_INTEGER)&&v.readyAt-s.time<=g.cooldown:only(v,['until','remaining'])&&int(v.until,1,Number.MAX_SAFE_INTEGER)&&v.until-s.time<=g.duration&&int(v.remaining,0,1)))throw Error('invalid constitution gift state');}
}
export function validateGiftTarget(l,p){const g=l.traits[p.subject]?.gift;if(!g||p.vitalCost!==g.cost||own(p,'effort'))throw Error('invalid constitution gift target');}
export function prepareGift(s,a,l,m,p,rank){const g=l.traits[p.subject].gift,v=m.gifts?.[p.subject];if(!expressed(s,a,p.subject)||rank<g.realm)return {reason:'martial-capability'};
 if(supremeKind(g))return prepareSupreme(s,g,v,p);
 if(g.kind==='chambers'){if((v?.formed??0)>=g.count)return {reason:'gift-complete'};}else if(g.kind==='integrity'){if(v?.remaining&&v.until>s.time)return {reason:'gift-active'};if(s.time>Number.MAX_SAFE_INTEGER-p.seconds-g.duration)return {reason:'overflow'};}else{if(v?.readyAt>s.time)return {reason:'gift-recovering'};const h=s.actors[a].living.health;if(h.hp===0||h.hp===h.maxHp)return {reason:'no-recovery-needed'};if(s.time>Number.MAX_SAFE_INTEGER-p.seconds-g.cooldown)return {reason:'overflow'};}return null;}
export function applyGift(s,a,l,m,p){const g=l.traits[p.subject].gift,vs=m.gifts??={};if(supremeKind(g)){const adapted=vs[p.subject]?.adapted;vs[p.subject]=applySupreme(s,g);if(g.kind==='adaptive-body'&&adapted&&architectureLawActive(l,m,p.subject))vs[p.subject].adapted=adapted;return {constitution:p.subject,...vs[p.subject]};}if(g.kind==='chambers'){const v=vs[p.subject]??={formed:0};v.formed++;return {constitution:p.subject,formed:v.formed,total:g.count};}if(g.kind==='integrity'){vs[p.subject]={until:s.time+g.duration,remaining:1};return {constitution:p.subject,...vs[p.subject]};}const h=s.actors[a].living.health,hpDelta=Math.min(g.hp,h.maxHp-h.hp);h.hp+=hpDelta;vs[p.subject]={readyAt:s.time+g.cooldown};return {constitution:p.subject,hpDelta,hp:h.hp,readyAt:vs[p.subject].readyAt};}
export const giftReserve=(l,m)=>Object.entries(m.gifts??{}).reduce((n,[k,v])=>n+(l.traits[k]?.gift?.kind==='chambers'?v.formed*l.traits[k].gift.reserve:0),0);
export function identityView(s,a,l,m){return {...(l.aptitudes&&m.assessed?{aptitudes:Object.fromEntries(aptitudeFamilies.map(k=>[k,find(s,a,k).profile]))}:{}),...(l.anatomyFunctions?{functions:activeFunctions(l,m)}:{}),...(Object.values(l.traits).some(t=>t.gift)?{constitutionGifts:Object.entries(l.traits).filter(([k,t])=>t.gift&&expressed(s,a,k)).map(([k,t])=>({id:k,kind:t.gift.kind,...(supremeKind(t.gift)?supremeView(s,t.gift,m.gifts?.[k]):t.gift.kind==='chambers'?{formed:m.gifts?.[k]?.formed??0,total:t.gift.count}:t.gift.kind==='integrity'?{until:m.gifts?.[k]?.until??0,remaining:m.gifts?.[k]?.until>s.time?m.gifts[k].remaining:0}:{readyAt:m.gifts?.[k]?.readyAt??0})}))}:{})};}

// A deliberately activated structural ward prevents one bounded kinetic injury, not HP loss.
export function integrityProtection(s,a,t,plan,success){const m=s.martial?.[a],e=success?plan.onSuccess:plan.onFailure;if(t.martial||!e?.injury||e.damageKind!=='kinetic')return {plan};const l=s.martialLaws?.[m?.law];for(const [k,t] of Object.entries(l?.traits??{})){const g=t.gift;if(g?.kind==='integrity'&&architectureLawActive(l,m,k)&&e.damage<=g.limit&&m.vital>=g.cost){m.vital-=g.cost;return {plan:{...plan,[success?'onSuccess':'onFailure']:{...e,injury:undefined}},constitution:k,vitalDelta:-g.cost};}}for(const [k,v] of Object.entries(m?.gifts??{}).sort(([a],[b])=>a<b?-1:a>b?1:0)){const g=l.traits[k]?.gift;if(g?.kind!=='integrity'||!v.remaining||v.until<s.time||e.damage>g.limit)continue;v.remaining=0;return {plan:{...plan,[success?'onSuccess':'onFailure']:{...e,injury:undefined}},constitution:k};}return {plan};}
