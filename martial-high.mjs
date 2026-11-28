// Native manifestations extend the same martial reserve and shared health owner.
import {advanceHealth} from './living-actor.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const label=x=>typeof x==='string'&&x.trim().length>0;
const proven=(m,k)=>m.depth?.techniques[k]?.proven===true;
const expressed=(s,a,k)=>s.actors[a].living.development?.constitutions.some(c=>c.id===k&&c.nativeLaw==='martial-v1'&&c.expression==='expressed');
const empty=()=>({aura:false,intent:false,physique:false});
export const highKinds=['prove-aura','raise-aura','manifest-intent','integrate-physique'];
export const highReserve=(s,m)=>m.high?.physique?(s.martialHigh?.[m.law]?.physique.reserve??0):0;
export function registerHigh(s,inputs){if(!own(inputs,'martialHigh'))return;const h=s.martialHigh??={};for(const [k,v] of Object.entries(inputs.martialHigh)){if(!own(s.martialLaws,k)||own(h,k))throw Error('duplicate or unknown martial manifestation law');h[k]=structuredClone(v);}}
export function validateHigh(s){
 if(s.martialHigh!==undefined&&!rec(s.martialHigh))throw Error('invalid martial manifestation registry');
 for(const [k,h] of Object.entries(s.martialHigh??{})){
  const l=s.martialLaws?.[k],tech=x=>own(s.martialTechniques,x)&&s.martialTechniques[x].law===k;
  if(!l?.depth||l.mc01?.embodiment||!only(h,['aura','intent','physique'])||!only(h.aura,['technique','proofCost','cost','shield','seconds'])||!tech(h.aura.technique)||!int(h.aura.proofCost,1)||!int(h.aura.cost,1)||!int(h.aura.shield,1)||!int(h.aura.seconds,1)||!only(h.intent,['technique','domain','proofCost','cost','modifier'])||!tech(h.intent.technique)||h.intent.technique===h.aura.technique||!label(h.intent.domain)||!int(h.intent.proofCost,1)||!int(h.intent.cost,1)||!int(h.intent.modifier,1,100)||!only(h.physique,['name','trait','cost','hp','reserve'])||!label(h.physique.name)||h.physique.trait!==undefined&&!own(l.traits,h.physique.trait)||!int(h.physique.cost,1)||!int(h.physique.hp,1)||!int(h.physique.reserve,1))throw Error('invalid martial manifestation law');
 }
 for(const [a,m] of Object.entries(s.martial??{}))if(own(m,'high')){
  const d=m.high,h=s.martialHigh?.[m.law];if(!h||!m.depth?.sea||!only(d,['aura','intent','physique','shield'])||!['aura','intent','physique'].every(k=>typeof d[k]==='boolean')||d.aura&&!proven(m,h.aura.technique)||d.intent&&(!d.aura||!proven(m,h.intent.technique))||d.physique&&(!d.intent||h.physique.trait&&!expressed(s,a,h.physique.trait)))throw Error('invalid martial manifestation state');
  if(d.shield!==undefined&&(!d.aura||!only(d.shield,['remaining','until'])||!int(d.shield.remaining,0,h.aura.shield)||!int(d.shield.until,1,Number.MAX_SAFE_INTEGER)||d.shield.until>s.time+h.aura.seconds))throw Error('invalid qi shield');
 }
 for(const t of Object.values(s.targets))if(own(t,'martialIntentUse')){const u=t.martialIntentUse,h=s.martialHigh?.[u?.law];if(!only(u,['law','domain'])||!h||u.domain!==h.intent.domain||!t.context||t.martialUse||t.martial)throw Error('invalid martial intent use');}
}
export function validateHighTarget(s,p){const h=s.martialHigh?.[p.law];if(!h||own(p,'subject')||own(p,'effort')||p.vitalCost!==({'prove-aura':h.aura.proofCost,'raise-aura':h.aura.cost,'manifest-intent':h.intent.proofCost,'integrate-physique':h.physique.cost})[p.kind])throw Error('invalid martial manifestation target');}
export function prepareHigh(s,a,m,p){const h=s.martialHigh[p.law],d=m.high??empty();if(!m.depth?.sea)return {reason:'martial-capability'};
 switch(p.kind){case 'prove-aura':if(d.aura||!proven(m,h.aura.technique))return {reason:'martial-capability'};break;case 'raise-aura':if(!d.aura)return {reason:'martial-capability'};if(d.shield?.remaining>0&&d.shield.until>=s.time)return {reason:'aura-active'};if(s.time>Number.MAX_SAFE_INTEGER-p.seconds-h.aura.seconds)return {reason:'overflow'};break;case 'manifest-intent':if(!d.aura||d.intent||!proven(m,h.intent.technique))return {reason:'martial-capability'};break;case 'integrate-physique':if(!d.intent||d.physique||h.physique.trait&&!expressed(s,a,h.physique.trait))return {reason:'martial-capability'};if(s.actors[a].living.health.maxHp>Number.MAX_SAFE_INTEGER-h.physique.hp)return {reason:'overflow'};break;}
 return {};
}
export function applyHigh(s,a,m,p){const h=s.martialHigh[p.law],d=m.high??=empty();switch(p.kind){case 'prove-aura':d.aura=true;break;case 'raise-aura':d.shield={remaining:h.aura.shield,until:s.time+h.aura.seconds};break;case 'manifest-intent':d.intent=true;break;case 'integrate-physique':d.physique=true;s.actors[a].living=advanceHealth(s.actors[a].living,s.actors[a].living.health.maxHp+h.physique.hp);break;}}
// Explicitly classified ordinary hazards can be absorbed; unclassified or supernatural damage cannot.
export function shieldPhysical(s,a,t,plan,success){const shield=s.martial?.[a]?.high?.shield,e=success?plan.onSuccess:plan.onFailure;if(t.martial||!shield||!shield.remaining||s.time>shield.until||!e||!['kinetic','environment'].includes(e.damageKind)||!e.damage)return {plan,absorbed:0};const absorbed=Math.min(shield.remaining,e.damage);shield.remaining-=absorbed;const damage=e.damage-absorbed,adjusted={...e,damage,...(!damage?{injury:undefined,fatal:false}:{})};return {plan:{...plan,[success?'onSuccess':'onFailure']:adjusted},absorbed};}
export function prepareHighUse(s,q,t){const u=t.martialIntentUse;if(!u)return null;const m=s.martial?.[q.actorId],h=s.martialHigh[u.law];if(!m||m.law!==u.law||!m.high?.intent)return {reason:'intent-capability'};if(m.vital<h.intent.cost)return {reason:'vital-force'};return {intent:u.domain,cost:h.intent.cost,modifier:h.intent.modifier};}
export function highView(s,m){if(!m.high)return {};const h=s.martialHigh[m.law],d=m.high;return {manifestations:{aura:d.aura,intent:d.intent?h.intent.domain:null,physique:d.physique?h.physique.name:null,shield:d.shield&&d.shield.until>=s.time?{...d.shield}:null}};}
