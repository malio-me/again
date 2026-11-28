// MC-01 realms 14–18: recovered anatomy ranges, reconstructed capability rules.
import {advanceHealth} from './living-actor.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(x,min=1,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
export const embodimentStages=Object.freeze(['physique','golden','external','intent','manifestation']);
// Recovered reference bands are not maximum caps; minima are used for this candidate.
export const anatomyBands=Object.freeze([[144,168,240,276],[156,180,264,300],[168,192,276,312],[180,204,288,324],[192,210,300,336],[198,216,312,348],[204,216,324,354],[210,216,336,360],[216,216,348,360],[216,null,360,null]].map(Object.freeze));
const earned=(m,k)=>m?.mc01?.embodiment?.includes(k)===true;
const adequate=(c,i)=>c.meridians>=anatomyBands[i][0]&&c.gates>=anatomyBands[i][2];
const proven=(m,k)=>m.depth?.techniques[k]?.proven===true;
export function validateEmbodimentLaw(l){const d=l.mc01.embodiment;if(d===undefined)return;
 if(!only(d,embodimentStages)||!embodimentStages.every(k=>own(d,k)))throw Error('invalid MC-01 embodiment law');
 for(const [i,k] of embodimentStages.entries()){const b=d[k],keys=i===0?['cost','hp','reserve']:i===1?['cost','resistance']:['cost','technique'];if(!only(b,keys)||!int(b.cost)||(i===0?(!int(b.hp)||!int(b.reserve)):i===1?!int(b.resistance):!id(b.technique)))throw Error('invalid MC-01 embodiment capability');}
 if(new Set(embodimentStages.slice(2).map(k=>d[k].technique)).size!==3)throw Error('distinct embodiment techniques required');
}
export function validateEmbodimentTechniques(s){for(const [k,l] of Object.entries(s.martialLaws??{})){const d=l.mc01?.embodiment;if(!d)continue;
 for(const stage of embodimentStages.slice(2)){const t=s.martialTechniques?.[d[stage].technique];if(!t||t.law!==k||!t.sea||!t.applications.includes(stage))throw Error('invalid MC-01 embodiment technique');}
}}
function evidence(l,m,c,i){const d=l.mc01.embodiment,k=embodimentStages[i];return adequate(c,i)&&m.mc01.chambers.includes('middle')&&(i<3||m.mc01.chambers.includes('upper'))&&(i<2||proven(m,d[k].technique));}
export function validateEmbodimentState(l,m,c){const list=m.mc01.embodiment;if(list===undefined)return;
 if(!l.mc01.embodiment||!m.mc01.core||!Array.isArray(list)||list.length>5||!list.every((k,i)=>k===embodimentStages[i]&&evidence(l,m,c,i)))throw Error('invalid MC-01 embodiment state');
}
export function validateEmbodimentTarget(l,p){const d=l.mc01?.embodiment;if(!d||!embodimentStages.includes(p.subject)||p.vitalCost!==d[p.subject].cost)throw Error('invalid MC-01 embodiment target');}
export function prepareEmbodiment(s,a,l,m,p,c,rank){const i=embodimentStages.indexOf(p.subject),b=l.mc01.embodiment[p.subject];if(rank!==13+i||!evidence(l,m,c,i))return {reason:'martial-capability'};if(i===0&&s.actors[a].living.health.maxHp>Number.MAX_SAFE_INTEGER-b.hp)return {reason:'overflow'};return null;}
export function applyEmbodiment(s,a,l,m,p){(m.mc01.embodiment??=[]).push(p.subject);if(p.subject==='physique')s.actors[a].living=advanceHealth(s.actors[a].living,s.actors[a].living.health.maxHp+l.mc01.embodiment.physique.hp);}
export const embodimentReserve=(l,m)=>earned(m,'physique')?l.mc01.embodiment.physique.reserve:0;
export function embodimentUseAllowed(l,m,technique,application){const d=l.mc01?.embodiment;if(!d)return true;const k=embodimentStages.slice(2).find(k=>d[k].technique===technique);const required=application==='projection'?'external':embodimentStages.slice(2).includes(application)?application:null;return (!k||earned(m,k))&&(!required||earned(m,required));}
export function embodimentStudyAllowed(l,m,technique){const d=l.mc01?.embodiment;if(!d)return true;const i=embodimentStages.findIndex((k,i)=>i>=2&&d[k].technique===technique);return i<0||earned(m,embodimentStages[i-1]);}
export function bodyProtection(s,a,t,plan,success){const m=s.martial?.[a],e=success?plan.onSuccess:plan.onFailure;if(t.martial||!earned(m,'golden')||e?.damageKind!=='kinetic'||!e.damage)return {plan,absorbed:0};const absorbed=Math.min(e.damage,s.martialLaws[m.law].mc01.embodiment.golden.resistance),damage=e.damage-absorbed;return {absorbed,plan:{...plan,[success?'onSuccess':'onFailure']:{...e,damage,...(!damage?{injury:undefined,fatal:false}:{})}}};}
