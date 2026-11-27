// Historical initialization of NEW actors is not a replay of their past actions.
// The live competence, career and evidence owners remain authoritative.
import {hasCredential} from './professions.mjs';
import {demonstrated} from './development-challenge.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const uint=x=>Number.isSafeInteger(x)&&x>=0;
function validFact(s,a,f){
 const fact=typeof f==='string'&&own(s.world?.facts,f)?s.world.facts[f]:null;
 return fact?.kind==='fact'&&s.world.entities[fact.entityId]?.links.some(l=>l.kind==='actor'&&l.id===a);
}
function eventsValid(s,a,events){
 const l=s.lifecycles?.[a];
 return !!l&&Array.isArray(events)&&events.length>0&&events.every((e,i)=>only(e,['fact','ageSeconds'])&&validFact(s,a,e.fact)&&uint(e.ageSeconds)&&e.ageSeconds<=l.ageSeconds&&(i===0||events[i-1].ageSeconds<=e.ageSeconds))&&new Set(events.map(e=>e.fact)).size===events.length;
}
function proofMatches(e,p){return p?.kind==='demonstrate'&&e.kind==='demonstrate'&&e.law===p.law&&e.discipline===p.discipline&&e.capability===p.capability;}
export function registerBackgrounds(s,inputs){
 if(!own(inputs,'backgrounds'))return;
 const bs=s.backgrounds??={};
 for(const [a,b] of Object.entries(inputs.backgrounds)){
  if(!own(inputs.actors,a)||own(bs,a)||!only(b,['events','careers','proofs','memberships'])||!eventsValid(s,a,b.events)||!rec(b.careers)||!Array.isArray(b.proofs)||b.memberships!==undefined&&!rec(b.memberships))throw Error('invalid historical background');
  const actor=s.actors[a],l=actor.living,event=f=>b.events.find(e=>e.fact===f),known=f=>!!event(f)&&actor.knowledge.includes(f),careers={},memberships={};
  for(const [k,c] of Object.entries(b.careers)){
   if(!only(c,['fact','record'])||!known(c.fact)||!own(s.economy?.professions,k)||!only(c.record,['cp','skills','qualifications','reputation']))throw Error('invalid historical career');
   (actor.career??={})[k]=structuredClone(c.record);careers[k]=c.fact;
  }
  let last=0;
  for(const e of b.proofs){
   const p=own(s.targets,e?.targetId)?s.targets[e.targetId].nativeChallenge:null;
   if(!only(e,['fact','targetId'])||!known(e.fact)||event(e.fact).ageSeconds<last||p?.kind!=='demonstrate'||demonstrated(l,p)||(l.competence?.find(c=>c.discipline===p.discipline&&c.capability===p.capability)?.cp??0)<p.minimumCP||(p.prerequisites??[]).some(c=>!demonstrated(l,p,c))||p.requiredConstitution&&!l.development?.constitutions.some(c=>c.id===p.requiredConstitution&&c.nativeLaw===p.law&&c.expression==='expressed'))throw Error('invalid historical capability');
   last=event(e.fact).ageSeconds;
   (l.evidence??=[]).push({kind:'demonstrate',law:p.law,discipline:p.discipline,capability:p.capability,targetId:e.targetId,revision:s.revision,historicalFact:e.fact});
  }
  // A newly introduced NPC may already be an ordinary member of an existing
  // institution. Privileged roles still require appointment/succession.
  for(const [k,m] of Object.entries(b.memberships??{})){
   const o=own(s.organisations,k)?s.organisations[k]:null,r=o&&own(o.roles,m?.role)?o.roles[m.role]:null;
   if(!only(m,['fact','role','standing'])||!known(m.fact)||!r||r.permissions.length||own(o.members,a)||r.credential&&!hasCredential(actor,r.credential)||!Number.isSafeInteger(m.standing)||Math.abs(m.standing)>100)throw Error('invalid historical membership');
   o.members[a]={role:m.role,joinedAt:s.revision,standing:m.standing};memberships[k]=m.fact;
  }
  bs[a]={events:structuredClone(b.events),careers,memberships,revision:s.revision};
 }
}
export function validateBackgrounds(s){
 if(s.backgrounds!==undefined&&!rec(s.backgrounds))throw Error('invalid backgrounds');
 for(const [a,b] of Object.entries(s.backgrounds??{})){
  if(!own(s.actors,a)||!only(b,['events','careers','memberships','revision'])||!eventsValid(s,a,b.events)||!rec(b.careers)||!rec(b.memberships)||!uint(b.revision)||!b.revision||b.revision>s.revision)throw Error('invalid background');
  for(const [k,f] of Object.entries(b.memberships))if(!own(s.organisations,k)||!b.events.some(e=>e.fact===f))throw Error('invalid historical membership source');
  for(const [k,f] of Object.entries(b.careers))if(!own(s.actors[a].career,k)||!b.events.some(e=>e.fact===f))throw Error('invalid historical career source');
 }
 for(const [a,v] of Object.entries(s.actors))for(const e of v.living?.evidence??[])if(own(e,'historicalFact')){
  const b=s.backgrounds?.[a];if(!b||e.revision!==b.revision||!b.events.some(x=>x.fact===e.historicalFact)||!proofMatches(e,s.targets[e.targetId]?.nativeChallenge))throw Error('invalid historical evidence source');
 }
}
export function backgroundView(s,a){
 const b=s.backgrounds?.[a];if(!b)return {};
 const knows=f=>s.actors[a].knowledge.includes(f);
 return {background:{events:b.events.filter(e=>knows(e.fact)).map(e=>({...e,text:s.world.facts[e.fact].text})),careers:Object.fromEntries(Object.entries(b.careers).filter(([,f])=>knows(f))),memberships:Object.fromEntries(Object.entries(b.memberships).filter(([,f])=>knows(f)))}};
}
