import {validateApexLaw,validateApexState,validateApexTarget,prepareApex,applyApex,apexReserve} from './martial-apex.mjs';
import {validateEmbodimentLaw,validateEmbodimentState,validateEmbodimentTarget,prepareEmbodiment,applyEmbodiment,embodimentReserve} from './martial-embodiment.mjs';
// MC-01 recovered anatomy and realm names. Connectivity and thresholds are configured, not recovered.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const tissues=['flesh','tendon','bone','marrow','organ'];
export const realms=Object.freeze(['Flesh Tempering','Tendon Refinement','Bone Forging','Marrow Purification','Organ Refinement','Vital Awakening','Meridian Opening','Meridian Expansion','Meridian Unification','Dantian Formation','Vital Sea','Vital Condensation','Vital Core','Physique Integration','Golden Body','External Force','Martial Intent','Intent Manifestation','Martial Domain','Martial Soul','Heavenly Physique','Martial Sovereignty','Worldborne Body','Primordial Physique']);
export const meridianGroups=Object.freeze({primary:12,extraordinary:8,organ:24,skeletal:24,muscular:48,peripheral:72,integration:28});
export const gateGroups=Object.freeze({foundation:48,distribution:72,organ:48,skeletal:48,peripheral:72,integration:48,sovereign:24});
const slots=(type,groups)=>Object.keys(groups).flatMap(g=>Array.from({length:groups[g]},(_,i)=>`${type}-${g}-${i+1}`));
export const meridians=Object.freeze(slots('meridian',meridianGroups)),gates=Object.freeze(slots('gate',gateGroups));
const chambers=Object.freeze({lower:'Sea of Vitality',middle:'Furnace of Life',upper:'Palace of Intent'});
const network=['opening','expansion','unification'];
export const mcKinds=['open-gate','prove-network','form-chamber','condense-vital','form-vital-core','advance-embodiment','advance-apex','raise-domain'];
export const newMC01=()=>({network:0,chambers:[],condensed:false,core:false});
export function mcRealm(m){let n=0;for(const k of tissues){if(!m.proofs.includes(k))return n;n++;}if(!m.awake)return n;n=6+m.mc01.network;if(n<9)return n;if(!m.mc01.chambers.includes('lower'))return n;n=10;if(!m.depth?.sea)return n;n=11;if(!m.mc01.condensed)return n;return m.mc01.core?13+(m.mc01.embodiment?.length??0)+(m.mc01.apex?.completed.length??0):12;}
function counts(l,m){return {meridians:meridians.filter(k=>m.open.includes(k)).length,gates:gates.filter(k=>m.open.includes(k)).length,refined:meridians.filter(k=>own(l.depth.refinement,k)&&m.depth?.refined[k]===l.depth.refinement[k]).length};}
const satisfies=(l,m,b)=>{const c=counts(l,m);return c.meridians>=b.meridians&&c.gates>=b.gates&&c.refined>=b.refined;};
const upgrade=b=>only(b,['cost','reserve'])&&int(b.cost,1)&&int(b.reserve,1);
export function validateMC01Law(l){if(l.mc01===undefined)return;const d=l.mc01;
 if(!l.depth||!only(d,['network','chambers','condensation','core','embodiment','apex'])||!Array.isArray(d.network)||d.network.length!==3||!only(d.chambers,Object.keys(chambers))||!upgrade(d.condensation)||!upgrade(d.core))throw Error('invalid MC-01 law');
 validateEmbodimentLaw(l);validateApexLaw(l);
 for(const k of meridians.concat(gates))if(!own(l.pathways,k)||l.pathways[k].trait)throw Error('missing conventional MC-01 anatomy');
 for(const [k,p] of Object.entries(l.pathways))if(!meridians.includes(k)&&!gates.includes(k)&&!p.trait)throw Error('extra MC-01 anatomy requires trait');
 for(const k of gates)if(!l.pathways[k].requires.some(x=>meridians.includes(x)))throw Error('MC-01 gate requires a meridian');
 for(const [i,b] of d.network.entries()){if(!only(b,['meridians','gates','refined','cost'])||!int(b.meridians,1,216)||!int(b.gates,1,360)||!int(b.refined,0,b.meridians)||!int(b.cost,1)||b.refined>Object.keys(l.depth.refinement).filter(k=>meridians.includes(k)).length||i>0&&(!['meridians','gates','refined'].every(k=>b[k]>=d.network[i-1][k])||!['meridians','gates','refined'].some(k=>b[k]>d.network[i-1][k])))throw Error('invalid MC-01 network benchmark');}
 for(const k of Object.keys(chambers)){const c=d.chambers[k];if(!only(c,['requires','cost','reserve','minimumRealm'])||!Array.isArray(c.requires)||!c.requires.length||new Set(c.requires).size!==c.requires.length||!c.requires.every(x=>own(l.depth.refinement,x))||!int(c.cost,1)||!int(c.reserve,1)||!int(c.minimumRealm,9,13)||k==='lower'&&c.minimumRealm!==9)throw Error('invalid MC-01 chamber');}
}
export function validateMC01Actor(l,m){if(!l.mc01){if(own(m,'mc01'))throw Error('unexpected MC-01 state');return;}const d=m.mc01;
 if(!only(d,['network','chambers','condensed','core','embodiment','apex'])||!int(d.network,0,3)||!Array.isArray(d.chambers)||new Set(d.chambers).size!==d.chambers.length||!d.chambers.every(k=>own(chambers,k))||typeof d.condensed!=='boolean'||typeof d.core!=='boolean'||m.proofs.some((k,i)=>k!==tissues[i])||d.network>0&&!m.awake||d.network>0&&!satisfies(l,m,l.mc01.network[d.network-1])||d.chambers.length>0&&d.network!==3||m.depth?.sea&&!d.chambers.includes('lower')||d.condensed&&!m.depth?.sea||d.core&&!d.condensed)throw Error('invalid MC-01 development');
 for(const k of d.chambers){const c=l.mc01.chambers[k];if(mcRealm(m)<c.minimumRealm||!c.requires.every(x=>m.depth?.refined[x]===l.depth.refinement[x]))throw Error('invalid MC-01 chamber state');}
 validateEmbodimentState(l,m,counts(l,m));validateApexState(l,m,counts(l,m));
 if(m.high&&mcRealm(m)<13)throw Error('MC-01 manifestation requires core');
}
export function validateMC01Target(l,p){if(mcKinds.includes(p.kind)){const d=l.mc01;if(!d||own(p,'effort'))throw Error('invalid MC-01 action');let cost;
  if(['advance-apex','raise-domain'].includes(p.kind)){validateApexTarget(l,p);return;}
  if(p.kind==='advance-embodiment'){validateEmbodimentTarget(l,p);return;}
  if(p.kind==='open-gate'){if(!gates.includes(p.subject)||p.vitalCost<1)throw Error('invalid MC-01 gate');return;}
  if(p.kind==='prove-network')cost=d.network[network.indexOf(p.subject)]?.cost;
  else if(p.kind==='form-chamber')cost=own(chambers,p.subject)?d.chambers[p.subject].cost:undefined;
  else if(!own(p,'subject'))cost=p.kind==='condense-vital'?d.condensation.cost:d.core.cost;
  if(cost!==p.vitalCost)throw Error('invalid MC-01 action cost');return;
 }if(l.mc01&&p.kind==='open-pathway'&&gates.includes(p.subject))throw Error('MC-01 gates require gate opening');}
export function prepareMC01(s,a,l,m,p){if(!l.mc01)return null;const d=m.mc01,rank=mcRealm(m),cfg=l.mc01;const fail={reason:'martial-capability'};
 if(['advance-apex','raise-domain'].includes(p.kind))return prepareApex(s,a,l,m,p,counts(l,m),rank);
 if(p.kind==='advance-embodiment')return prepareEmbodiment(s,a,l,m,p,counts(l,m),rank);
 if(p.kind==='prove'&&p.subject!==tissues[m.proofs.length])return fail;
 if(p.kind==='open-gate'){const g=l.pathways[p.subject];if(!m.awake||m.open.includes(p.subject)||!g.requires.every(x=>m.open.includes(x)))return fail;}
 if(p.kind==='prove-network'){if(!m.awake||p.subject!==network[d.network]||!satisfies(l,m,cfg.network[d.network]))return fail;}
 if(p.kind==='form-chamber'){const c=cfg.chambers[p.subject];if(rank<c.minimumRealm||d.chambers.includes(p.subject)||!c.requires.every(x=>m.depth?.refined[x]===l.depth.refinement[x]))return fail;}
 if(p.kind==='form-dantian'&&rank!==10)return fail;
 if(p.kind==='condense-vital'&&rank!==11)return fail;
 if(p.kind==='form-vital-core'&&rank!==12)return fail;
 if(['prove-aura','raise-aura','manifest-intent','integrate-physique'].includes(p.kind)&&rank<13)return fail;
 return null;
}
export function applyMC01(s,a,l,m,p){const d=m.mc01;if(['advance-apex','raise-domain'].includes(p.kind))applyApex(s,a,l,m,p);if(p.kind==='advance-embodiment')applyEmbodiment(s,a,l,m,p);if(p.kind==='open-gate')m.open.push(p.subject);if(p.kind==='prove-network')d.network++;if(p.kind==='form-chamber')d.chambers.push(p.subject);if(p.kind==='condense-vital')d.condensed=true;if(p.kind==='form-vital-core')d.core=true;}
export function mcReserve(l,m){if(!l.mc01)return 0;const d=m.mc01;return d.chambers.reduce((n,k)=>n+l.mc01.chambers[k].reserve,0)+(d.condensed?l.mc01.condensation.reserve:0)+(d.core?l.mc01.core.reserve:0)+embodimentReserve(l,m)+apexReserve(l,m);}
export function mcView(l,m){if(!l.mc01)return {};const rank=mcRealm(m);return {realm:{number:rank,name:realms[rank-1]??'Uncultivated',next:realms[rank]??null},anatomy:{...counts(l,m),totalMeridians:216,totalGates:360,dantians:Object.entries(chambers).map(([id,name])=>({id,name,formed:m.mc01.chambers.includes(id)}))}};}
