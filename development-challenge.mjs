// Provisional native challenge law. Trusted targets define evidence, costs and
// prerequisites; no universal rank ladder, player-supplied rewards or timers.
const law='guided-practice-v1';
const label=x=>typeof x==='string'&&x.trim().length>0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const key=e=>JSON.stringify([e.law,e.discipline,e.capability]);
export function validateChallenge(t){
 const p=t.nativeChallenge;
 if(!record(p)||p.law!==law||!['demonstrate','awaken'].includes(p.kind)||!label(p.discipline)||!label(p.capability)||!uint(p.minimumCP)||!uint(p.cost)||!uint(p.seconds)||p.seconds===0||!uint(p.dc)||p.dc===0)throw Error('invalid native challenge');
 if(p.prerequisites!==undefined&&(!Array.isArray(p.prerequisites)||!p.prerequisites.every(label)||new Set(p.prerequisites).size!==p.prerequisites.length))throw Error('invalid challenge prerequisites');
 if(p.kind==='demonstrate'&&p.prerequisites?.includes(p.capability))throw Error('self-dependent challenge');
 if(p.kind==='awaken'?!label(p.constitution):Object.hasOwn(p,'constitution'))throw Error('invalid awakening target');
 if(p.requiredConstitution!==undefined&&(!label(p.requiredConstitution)||(p.kind==='awaken'&&p.requiredConstitution===p.constitution)))throw Error('invalid challenge constitution');
}
export function validateEvidence(l){
 if(!Array.isArray(l.evidence))throw Error('invalid developmental evidence');
 const seen=new Set();
 for(const e of l.evidence){
  if(!record(e)||e.law!==law||!['demonstrate','awaken'].includes(e.kind)||!label(e.discipline)||!label(e.capability)||!id(e.targetId)||!uint(e.revision)||e.revision===0)throw Error('invalid developmental evidence');
  if(e.kind==='awaken'?(!label(e.constitution)||!l.development?.constitutions.some(c=>c.id===e.constitution&&c.nativeLaw===e.law&&c.expression==='expressed')):Object.hasOwn(e,'constitution'))throw Error('invalid awakening evidence');
  const k=e.kind==='awaken'?JSON.stringify([e.kind,e.constitution]):JSON.stringify([e.kind,key(e)]);
  if(seen.has(k))throw Error('duplicate developmental evidence');seen.add(k);
 }
}
export function demonstrated(l,p,capability=p.capability){
 return l.evidence?.some(e=>e.kind==='demonstrate'&&e.law===p.law&&e.discipline===p.discipline&&e.capability===capability)??false;
}
export function prepareChallenge(a,t,intent){
 const p=t.nativeChallenge,l=a.living;
 if(!p||p.kind!==intent)return {reason:'unsupported'};
 if(!l||l.health.hp===0)return {reason:'incapacitated'};
 const cp=l.competence?.find(c=>c.discipline===p.discipline&&c.capability===p.capability)?.cp??0;
 if(cp<p.minimumCP||(p.prerequisites??[]).some(c=>!demonstrated(l,p,c)))return {reason:'capability'};
 const traits=l.development?.constitutions??[];
 if(p.requiredConstitution&&!traits.some(c=>c.id===p.requiredConstitution&&c.nativeLaw===p.law&&c.expression==='expressed'))return {reason:'capability'};
 if(intent==='demonstrate'&&demonstrated(l,p))return {reason:'already-demonstrated'};
 if(intent==='awaken'&&(!demonstrated(l,p)||!traits.some(c=>c.id===p.constitution&&c.nativeLaw===p.law&&c.expression==='dormant')))return {reason:'capability'};
 return {action:{cost:p.cost,seconds:p.seconds,dc:p.dc},effect:{kind:intent,law:p.law,discipline:p.discipline,capability:p.capability,...(intent==='awaken'?{constitution:p.constitution}:{})}};
}
export function applyChallenge(a,plan,targetId,revision){
 const e={...plan.effect,targetId,revision};
 if(e.kind==='awaken')a.living.development.constitutions.find(c=>c.id===e.constitution).expression='expressed';
 (a.living.evidence??=[]).push(e);
 return {...e};
}
