// Shared Supreme birth law: observable phenomena, private origins, one chronology.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const label=x=>typeof x==='string'&&x.trim().length>0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const ids=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const traits=(s,a)=>s.actors[a]?.living?.development?.constitutions??[];
const genuine=(s,a)=>traits(s,a).filter(c=>c.origin==='inherited'&&own(s.supremeInheritances,c.id)&&s.supremeInheritances[c.id].nativeLaw===c.nativeLaw);
const regionOf=(s,location)=>Object.keys(s.birthRegions??{}).find(k=>s.birthRegions[k].includes(location));
function validateDefinitions(s){
 if(s.supremeInheritances!==undefined&&!rec(s.supremeInheritances)||s.birthRegions!==undefined&&!rec(s.birthRegions))throw Error('invalid Supreme registry');
 for(const [k,d] of Object.entries(s.supremeInheritances??{}))if(!id(k)||!only(d,['nativeLaw','apparition'])||!label(d.nativeLaw)||!label(d.apparition))throw Error('invalid Supreme inheritance');
 const locations=new Set();for(const [k,v] of Object.entries(s.birthRegions??{})){if(!id(k)||s.world?.entities[k]?.kind!=='region'||!ids(v)||!v.length)throw Error('invalid birth region');for(const x of v){if(locations.has(x))throw Error('overlapping birth regions');locations.add(x);}}
}
export function validateSupremeBirths(s){validateDefinitions(s);
 if(s.supremeBirths!==undefined&&!rec(s.supremeBirths))throw Error('invalid Supreme birth registry');
 const seen=new Set();for(const [k,e] of Object.entries(s.supremeBirths??{})){
  const l=s.lifecycles?.[e?.child],d=s.supremeInheritances?.[e?.constitution],f=s.world?.facts[k],pair=JSON.stringify([e?.child,e?.constitution]);
  if(!only(e,['child','constitution','region','time','revision','witnesses'])||!id(e.child)||!d||!l||l.ageSeconds!==0||l.registeredAt!==e.time||!genuine(s,e.child).some(c=>c.id===e.constitution)||!own(s.birthRegions,e.region)||!uint(e.time)||e.time>s.time||!uint(e.revision)||!e.revision||e.revision>s.revision||!ids(e.witnesses)||e.witnesses.includes(e.child)||e.witnesses.some(a=>!s.actors[a]?.knowledge.includes(k))||!f||f.entityId!==e.region||f.text!==d.apparition||f.kind!=='fact'||f.discovery!=='narrative'||f.revision!==e.revision||seen.has(pair))throw Error('invalid Supreme birth event');
  seen.add(pair);
 }
}
export function registerSupremeBirths(s,inputs){
 for(const k of ['supremeInheritances','birthRegions'])if(own(inputs,k)){const dest=s[k]??={};for(const [id,v] of Object.entries(inputs[k])){if(own(dest,id))throw Error('duplicate Supreme definition');dest[id]=structuredClone(v);}}
 validateDefinitions(s);const births=[];
 for(const a of Object.keys(inputs.actors??{}).sort()){
  const ts=genuine(s,a);if(!ts.length)continue;
  const life=s.lifecycles?.[a];if(!life)throw Error('Supreme actor requires life history');if(life.ageSeconds!==0)continue;
  const region=regionOf(s,s.actors[a].location);if(!region)throw Error('Supreme birth requires regional visibility');
  for(const c of ts.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
   const k=`fact-birth-${s.revision}-${births.length+1}`;if(own(s.world.facts,k))throw Error('birth fact collision');const witnesses=Object.keys(s.actors).filter(x=>x!==a&&!s.lifecycles?.[x]?.death&&regionOf(s,s.actors[x].location)===region&&!(own(inputs.actors,x)&&s.lifecycles?.[x]?.ageSeconds===0)).sort();
   s.world.facts[k]={entityId:region,text:s.supremeInheritances[c.id].apparition,kind:'fact',discovery:'narrative',revision:s.revision};
   for(const x of witnesses)s.actors[x].knowledge.push(k);
   (s.supremeBirths??={})[k]={child:a,constitution:c.id,region,time:s.time,revision:s.revision,witnesses};births.push(k);
  }
 }
 return births;
}
