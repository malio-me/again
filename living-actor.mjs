import {validateInjuryEffects} from './physical-health.mjs';
import {validateCompetence,validatePracticeRewards} from './native-development.mjs';
import {validateEvidence} from './development-challenge.mjs';
// C-01: optional native actor extension. Legacy actors remain unchanged.
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const label=x=>typeof x==='string'&&x.trim().length>0;
export function ordinaryHuman(name){
 if(!label(name))throw Error('invalid name');
 return {name,origin:'mortal',health:{hp:100,maxHp:100,injuries:[]}};
}
export function validateLiving(l){
 if(!record(l)||!label(l.name)||!label(l.origin)||!record(l.health))throw Error('invalid living actor');
 if(Object.hasOwn(l,"development"))validateDevelopment(l.development);
 if(Object.hasOwn(l,"competence"))validateCompetence(l);
 if(Object.hasOwn(l,"evidence"))validateEvidence(l);
 if(Object.hasOwn(l,"practiceRewards"))validatePracticeRewards(l);
 const h=l.health;
 if(!uint(h.hp)||!uint(h.maxHp)||h.maxHp===0||h.hp>h.maxHp||!Array.isArray(h.injuries))throw Error('invalid health');
 const ids=new Set();
 for(const i of h.injuries){if(!record(i)||!label(i.id)||!label(i.site)||!label(i.description)||ids.has(i.id))throw Error('invalid injury');validateInjuryEffects(i);ids.add(i.id);}
}
// Pure owner operation for future authorized advancement; no action or migration here.
export function advanceHealth(l,maxHp){
 validateLiving(l);if(!uint(maxHp)||maxHp<l.health.maxHp)throw Error('invalid advancement');
 const n=structuredClone(l);n.health.hp=maxHp-(l.health.maxHp-l.health.hp);n.health.maxHp=maxHp;return n;
}
export function livingView(l){validateLiving(l);return {name:l.name,origin:l.origin,health:{hp:l.health.hp,maxHp:l.health.maxHp,injuries:l.health.injuries.map(({id,site,description,blocks})=>({id,site,description,...(blocks?{blocks:[...blocks]}:{})}))},...(l.competence?{competence:l.competence.map(({discipline,capability,cp})=>({discipline,capability,cp}))}:{}),...(l.evidence?{evidence:l.evidence.map(({kind,law,discipline,capability,targetId,revision,constitution,historicalFact})=>({kind,law,discipline,capability,targetId,revision,...(historicalFact?{historicalFact}:{}),...(kind==='awaken'?{constitution}:{})}))}:{})};}

// Optional private developmental record. Native disciplines own expression and effects.
function uniqueLabels(xs){return Array.isArray(xs)&&xs.every(label)&&new Set(xs).size===xs.length;}
export function validateDevelopment(d){
 if(!record(d)||!record(d.ancestry)||!uniqueLabels(d.ancestry.lineages)||!Array.isArray(d.constitutions)||!Array.isArray(d.potential))throw Error('invalid development');
 const ids=new Set();
 for(const c of d.constitutions){
  if(!record(c)||!label(c.id)||ids.has(c.id)||!label(c.nativeLaw)||!['inherited','acquired'].includes(c.origin)||!['dormant','expressed'].includes(c.expression))throw Error('invalid constitution');
  if(c.origin==='inherited'&&!d.ancestry.lineages.includes(c.lineage))throw Error('invalid inherited lineage');
  if(c.origin==='acquired'&&Object.hasOwn(c,'lineage'))throw Error('acquired constitution cannot imply inheritance');
  ids.add(c.id);
 }
 const groups=new Set(), disciplines=new Set();
 for(const p of d.potential){
  if(!record(p)||!label(p.group)||groups.has(p.group)||!uniqueLabels(p.disciplines)||!p.disciplines.length||!label(p.profile))throw Error('invalid potential group');
  groups.add(p.group);
  for(const k of p.disciplines){if(disciplines.has(k))throw Error('overlapping potential groups');disciplines.add(k);}
 }
}
