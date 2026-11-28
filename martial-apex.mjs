// MC-01 realms 19–24: recovered realm order; provisional capability reconstruction.
import {advanceHealth} from './living-actor.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const pos=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
export const apexStages=Object.freeze(['domain','soul','heavenly','sovereignty','worldborne','primordial']);
const minima=[[198,312],[204,324],[210,336],[216,348],[216,360],[216,360]];
const earned=(m,k)=>m?.mc01?.apex?.completed.includes(k)===true;
const config=(l)=>l.mc01?.apex;
const proof=(m,k)=>m.depth?.techniques[k]?.proven===true;
export function validateApexLaw(l){const d=config(l);if(d===undefined)return;
 if(!l.mc01.embodiment||!only(d,apexStages)||!apexStages.every(k=>own(d,k)))throw Error('invalid MC-01 apex law');
 const extras={domain:['activationCost','duration'],soul:['resistance'],heavenly:['hp','reserve'],sovereignty:['modifier'],worldborne:['resistance'],primordial:['hp','reserve']};
 for(const k of apexStages){const v=d[k];if(!only(v,['cost','technique',...extras[k]])||!id(v.technique)||!pos(v.cost)||!extras[k].every(x=>pos(v[x]))||k==='sovereignty'&&v.modifier>100)throw Error('invalid MC-01 apex capability');}
 if(new Set([...apexStages.map(k=>d[k].technique),...['external','intent','manifestation'].map(k=>l.mc01.embodiment[k].technique)]).size!==9)throw Error('distinct apex techniques required');
 if(Object.keys(l.depth.refinement).filter(k=>k.startsWith('meridian-')&&!l.pathways[k].trait).length!==216)throw Error('apex law requires full conventional refinement');
}
export function validateApexTechniques(s){for(const [k,l] of Object.entries(s.martialLaws??{})){const d=config(l);if(!d)continue;for(const stage of apexStages){const t=s.martialTechniques?.[d[stage].technique];if(!t||t.law!==k||!t.sea||!t.applications.includes(stage))throw Error('invalid MC-01 apex technique');}}}
function evidence(l,m,c,i){return c.meridians>=minima[i][0]&&c.gates>=minima[i][1]&&proof(m,config(l)[apexStages[i]].technique)&&(i!==5||c.refined===216);}
export function validateApexState(l,m,c){const a=m.mc01.apex;if(a===undefined)return;
 if(!config(l)||m.mc01.embodiment?.length!==5||!only(a,['completed','adaptedRealm','field'])||!Array.isArray(a.completed)||!a.completed.length||a.completed.length>6||!a.completed.every((k,i)=>k===apexStages[i]&&evidence(l,m,c,i))||earned(m,'worldborne')!==own(a,'adaptedRealm')||a.adaptedRealm!==undefined&&!id(a.adaptedRealm))throw Error('invalid MC-01 apex state');
 if(a.field!==undefined&&(!only(a.field,['location','until'])||!id(a.field.location)||!Number.isSafeInteger(a.field.until)||a.field.until<1))throw Error('invalid martial domain');
}
export function validateApexWorld(s){for(const m of Object.values(s.martial??{})){const a=m.mc01?.apex;if(!a)continue;if(a.adaptedRealm&&!realmLocation(s,a.adaptedRealm)||a.field&&a.field.until-s.time>config(s.martialLaws[m.law]).domain.duration)throw Error('invalid martial apex world state');}}
const realmLocation=(s,k)=>own(s.world?.entities,k)&&s.world.entities[k].kind==='realm';
export function validateApexTarget(l,p){const d=config(l);if(!d)throw Error('invalid MC-01 apex target');if(p.kind==='raise-domain'){if(own(p,'subject')||p.vitalCost!==d.domain.activationCost)throw Error('invalid domain activation');}else if(!apexStages.includes(p.subject)||p.vitalCost!==d[p.subject].cost)throw Error('invalid MC-01 apex target');}
const active=(s,a,m,seconds=0)=>{const f=m.mc01?.apex?.field;return !!f&&f.location===s.actors[a].location&&f.until>s.time&&seconds<=f.until-s.time;};
export function prepareApex(s,a,l,m,p,c,rank){const d=config(l),fail={reason:'martial-capability'};
 if(p.kind==='raise-domain'){if(!earned(m,'domain'))return fail;if(active(s,a,m))return {reason:'domain-active'};if(s.time>Number.MAX_SAFE_INTEGER-p.seconds-d.domain.duration)return {reason:'overflow'};return null;}
 const i=apexStages.indexOf(p.subject),b=d[p.subject];if(rank!==18+i||!evidence(l,m,c,i)||p.subject==='worldborne'&&!realmLocation(s,s.actors[a].location))return fail;
 if(b.hp&&s.actors[a].living.health.maxHp>Number.MAX_SAFE_INTEGER-b.hp)return {reason:'overflow'};return null;
}
export function applyApex(s,a,l,m,p){const d=config(l);if(p.kind==='raise-domain'){m.mc01.apex.field={location:s.actors[a].location,until:s.time+d.domain.duration};return;}
 const b=d[p.subject],v=m.mc01.apex??={completed:[]};v.completed.push(p.subject);if(b.hp)s.actors[a].living=advanceHealth(s.actors[a].living,s.actors[a].living.health.maxHp+b.hp);if(p.subject==='worldborne')v.adaptedRealm=s.actors[a].location;
}
export const apexReserve=(l,m)=>['heavenly','primordial'].reduce((n,k)=>n+(earned(m,k)?config(l)[k].reserve:0),0);
export function apexStudyAllowed(l,m,k){const d=config(l);if(!d)return true;const i=apexStages.findIndex(x=>d[x].technique===k);return i<0|| (i===0?m.mc01?.embodiment?.length===5:earned(m,apexStages[i-1]));}
export function apexUse(s,a,l,m,u,seconds){const d=config(l);if(!d)return {modifier:0};const k=apexStages.find(k=>d[k].technique===u.technique),required=apexStages.includes(u.application)?u.application:null;if(k&&!earned(m,k)||required&&!earned(m,required))return {reason:'technique-capability'};if([k,required].some(x=>x==='domain'||x==='sovereignty')&&!active(s,a,m,seconds))return {reason:'domain-inactive'};if([k,required].includes('worldborne')&&m.mc01.apex.adaptedRealm!==s.actors[a].location)return {reason:'realm-incompatible'};return {modifier:required==='sovereignty'?d.sovereignty.modifier:0};}
export function apexProtection(s,a,t,plan,success){const m=s.martial?.[a],e=success?plan.onSuccess:plan.onFailure;if(t.martial||!e?.damage)return {plan,absorbed:0};const d=config(s.martialLaws?.[m?.law]??{});if(!d)return {plan,absorbed:0};const resistance=e.damageKind==='spiritual'&&earned(m,'soul')?d.soul.resistance:e.damageKind==='environment'&&earned(m,'worldborne')&&m.mc01.apex.adaptedRealm===s.actors[a].location?d.worldborne.resistance:0;const absorbed=Math.min(e.damage,resistance);if(!absorbed)return {plan,absorbed};const damage=e.damage-absorbed;return {absorbed,plan:{...plan,[success?'onSuccess':'onFailure']:{...e,damage,...(!damage?{injury:undefined,fatal:false}:{})}}};}
