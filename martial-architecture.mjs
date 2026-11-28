// Permanent, constitution-exclusive anatomy. New laws opt in; no realm or aptitude is awarded.
import {advanceHealth} from './living-actor.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=(x,min=0,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const ids=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const expressed=(s,a,k)=>s.actors[a].living.development?.constitutions.some(c=>c.id===k&&c.nativeLaw==='martial-v1'&&c.expression==='expressed');
const level=(m,k)=>m.architecture?.[k]??0;
export const architectureKinds=['evolve-constitution','restore-structure'];
export function validateArchitectureLaw(l){for(const [k,t] of Object.entries(l.traits)){const d=t.architecture;if(d===undefined)continue;
 if(!l.mc01||!only(d,['stages','repair','economy','law'])||!Array.isArray(d.stages)||!d.stages.length||d.stages.length>12)throw Error('invalid constitution architecture');
 for(const [i,b] of d.stages.entries())if(!only(b,['name','realm','cost','refined','chambers','extraChambers','hp','reserve'])||typeof b.name!=='string'||!b.name.trim()||!int(b.realm,6,24)||i&&b.realm<d.stages[i-1].realm||!int(b.cost,1)||!ids(b.refined)||!b.refined.every(x=>own(l.depth.refinement,x)&&!l.pathways[x].architecture)||!ids(b.chambers)||!b.chambers.every(x=>['lower','middle','upper'].includes(x))||!int(b.extraChambers,0,t.gift?.kind==='chambers'?t.gift.count:0)||!int(b.hp)||!int(b.reserve))throw Error('invalid constitution architecture stage');
 if(d.law!==undefined&&(!own(supremeLaws,d.law)||supremeLaws[d.law]!==t.gift?.kind))throw Error('invalid constitutional law');
 if(d.repair!==undefined&&(!only(d.repair,['stage','cost','sites'])||!int(d.repair.stage,1,d.stages.length)||!int(d.repair.cost,1)||!ids(d.repair.sites)||!d.repair.sites.length))throw Error('invalid constitution reconstruction');
 if(d.economy!==undefined&&(!only(d.economy,['stage','discount','applications'])||!int(d.economy.stage,1,d.stages.length)||!int(d.economy.discount,1)||!ids(d.economy.applications)||!d.economy.applications.length))throw Error('invalid constitution circulation');
 }
 for(const p of Object.values(l.pathways))if(p.architecture!==undefined&&(!p.trait||!int(p.architecture,1,l.traits[p.trait]?.architecture?.stages.length??0)))throw Error('invalid architectural pathway');
}
function evidence(l,m,k,b,rank){return rank>=b.realm&&b.refined.every(x=>m.depth?.refined[x]===l.depth.refinement[x])&&b.chambers.every(x=>m.mc01.chambers.includes(x))&&(m.gifts?.[k]?.formed??0)>=b.extraChambers;}
export function validateArchitectureActor(s,a,l,m,rank){if(m.architecture===undefined)return;if(!rec(m.architecture))throw Error('invalid constitution architecture state');for(const [k,n] of Object.entries(m.architecture)){const d=l.traits[k]?.architecture;if(!d||!expressed(s,a,k)||!int(n,1,d.stages.length)||!d.stages.slice(0,n).every(b=>evidence(l,m,k,b,rank)))throw Error('invalid constitution architecture state');}}
export const architecturePathAllowed=(m,p)=>p.architecture===undefined||level(m,p.trait)>=p.architecture;
export function validateArchitectureTarget(l,p){const d=l.traits[p.subject]?.architecture;if(!d||own(p,'effort'))throw Error('invalid constitution architecture target');if(p.kind==='evolve-constitution'){if(!int(p.step,1,d.stages.length)||own(p,'injury')||p.vitalCost!==d.stages[p.step-1].cost)throw Error('invalid constitution evolution');}else if(!d.repair||own(p,'step')||!id(p.injury)||p.vitalCost!==d.repair.cost)throw Error('invalid structure restoration');}
export function prepareArchitecture(s,a,l,m,p,rank){const d=l.traits[p.subject].architecture,n=level(m,p.subject),h=s.actors[a].living.health;if(!expressed(s,a,p.subject))return {reason:'martial-capability'};
 if(p.kind==='evolve-constitution'){const b=d.stages[p.step-1];if(p.step!==n+1||!evidence(l,m,p.subject,b,rank))return {reason:'martial-capability'};if(h.maxHp>Number.MAX_SAFE_INTEGER-b.hp)return {reason:'overflow'};}
 else{if(n<d.repair.stage)return {reason:'martial-capability'};const i=h.injuries.find(i=>i.id===p.injury);if(!i)return {reason:'injury-absent'};if(!d.repair.sites.includes(i.site))return {reason:'martial-capability'};}
 return null;
}
export function applyArchitecture(s,a,l,m,p){const d=l.traits[p.subject].architecture;if(p.kind==='restore-structure'){const h=s.actors[a].living.health;h.injuries=h.injuries.filter(i=>i.id!==p.injury);return {constitution:p.subject,restoredInjury:p.injury};}const b=d.stages[p.step-1];(m.architecture??={})[p.subject]=p.step;s.actors[a].living=advanceHealth(s.actors[a].living,s.actors[a].living.health.maxHp+b.hp);return {constitution:p.subject,stage:p.step,name:b.name,maxHpGain:b.hp,reserveGain:b.reserve};}
export const architectureReserve=(l,m)=>Object.entries(m.architecture??{}).reduce((n,[k,v])=>n+l.traits[k].architecture.stages.slice(0,v).reduce((n,b)=>n+b.reserve,0),0);
export function architectureTechniqueCost(l,m,application,cost){let discount=0;for(const [k,n] of Object.entries(m.architecture??{})){const e=l.traits[k].architecture.economy;if(e&&n>=e.stage&&e.applications.includes(application))discount=Math.max(discount,e.discount);}return Math.max(1,cost-discount);}
export function architectureView(s,a,l,m){const entries=Object.entries(l.traits).filter(([k,t])=>t.architecture&&expressed(s,a,k));return entries.length?{constitutionArchitecture:entries.map(([k,t])=>({id:k,stage:level(m,k),total:t.architecture.stages.length,formed:t.architecture.stages.slice(0,level(m,k)).map(b=>b.name),next:t.architecture.stages[level(m,k)]?.name??null,...(architectureLawActive(l,m,k)?{law:t.architecture.law}:{})}))}:{};}
// Candidate configurations for a NEW MC-01 law. Bind to its existing Supreme IDs and a refined root.
export function deepenMartialLaw(l,{root,phoenix,nine,thousandfold}){const n=structuredClone(l);if(!n.mc01||!own(n.depth.refinement,root)||[phoenix,nine,thousandfold].some(k=>!own(n.traits,k))||new Set([phoenix,nine,thousandfold]).size!==3||n.traits[phoenix].gift?.kind!=='renewal'||n.traits[nine].gift?.kind!=='chambers'||n.traits[nine].gift.count!==6)throw Error('incompatible architecture bindings');
 const stage=(name,realm,cost,hp,reserve,chambers=[],extraChambers=0)=>({name,realm,cost,hp,reserve,refined:[root],chambers,extraChambers});
 const add=(k,d)=>{if(!own(n.traits,k)||n.traits[k].architecture)throw Error('architecture definition conflict');n.traits[k].architecture=d;};
 add('heritage-bone-divine',{stages:[stage('Mountain Load Lattice',10,15,40,0,['lower'])]});
 add('heritage-marrow-divine',{stages:[stage('Solar Marrow Furnace',11,20,0,60,['lower'])]});
 add('heritage-breath-heavenly',{stages:[stage('Heavenly Breath Loop',10,12,0,15,['lower'])],economy:{stage:1,discount:2,applications:['projection']}});
 add(phoenix,{stages:[stage('Rebirth Marrow',10,25,30,30,['lower']),stage('Eternal Regenerative Lattice',13,40,70,80,['lower','middle'])],repair:{stage:2,cost:25,sites:['arm','leg','hand','foot','torso','organ']}});
 add(nine,{stages:[stage('Nine-Sea Confluence',13,50,0,180,['lower','middle','upper'],6)],economy:{stage:1,discount:8,applications:['projection','external','intent','manifestation','domain','sovereignty']}});
 add(thousandfold,{stages:[stage('Heavenly Meridian Bud',10,20,0,30,['lower']),stage('Thousandfold Branching Network',13,40,0,90,['lower','middle'])]});
 for(let i=1;i<=12;i++){const k='thousandfold-branch-'+i;if(own(n.pathways,k))throw Error('architecture pathway conflict');n.pathways[k]={trait:thousandfold,architecture:i<=4?1:2,requires:[i===1||i===5?root:'thousandfold-branch-'+(i-1)],capacity:i<=4?5:10};}
 validateArchitectureLaw(n);return n;
}

// Permanent native law follows the completed architecture, never merely the trait name.
const supremeLaws=Object.freeze({'endless-furnace':'war-furnace','world-bearing-frame':'titan-load','origin-perception':'origin-sight','void-assimilation':'void-mantle','weapon-memory':'weapon-resonance','persistent-adaptation':'adaptive-body','unbroken-law':'integrity'});
export function architectureLawActive(l,m,k){const d=l?.traits[k]?.architecture;return !!d?.law&&level(m,k)===d.stages.length;}
export function deepenSupremeLaw(l,{root,bindings}){const n=structuredClone(l);if(!n.mc01||!own(n.depth.refinement,root)||!only(bindings,Object.keys(supremeLaws))||!Object.keys(supremeLaws).every(k=>own(bindings,k))||new Set(Object.values(bindings)).size!==7)throw Error('invalid Supreme architecture bindings');
 const names={'endless-furnace':['War Heart','Endless War Furnace'],'world-bearing-frame':['Titan Pillars','World-Bearing Frame'],'origin-perception':['Origin Lens','Origin Perception Lattice'],'void-assimilation':['Void Membrane','Void Assimilation Sea'],'weapon-memory':['Weapon Imprint','Myriad Weapon Memory'],'persistent-adaptation':['Adaptive Seed','Ever-Adapting Body'],'unbroken-law':['Indestructible Threads','Law of Unbroken Form']};
 for(const [law,kind] of Object.entries(supremeLaws)){const k=bindings[law],t=n.traits[k];if(!t||t.architecture||t.gift?.kind!==kind)throw Error('incompatible Supreme architecture');const perception=['origin-perception','weapon-memory'].includes(law);t.architecture={law,stages:names[law].map((name,i)=>({name,realm:i?13:10,cost:i?40:20,refined:[root],chambers:i?['lower',perception?'upper':'middle']:['lower'],extraChambers:0,hp:0,reserve:0}))};}
 validateArchitectureLaw(n);return n;
}
