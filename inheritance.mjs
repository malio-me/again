// Shared inheritance catalogue and population generation. Grades describe innate architecture, not talent or rank.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const label=x=>typeof x==='string'&&x.trim().length>0;
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export const inheritanceGrades=Object.freeze(['common','uncommon','rare','exceptional','legendary','heavenly','divine','supreme']);
const bands=['ordinary',...inheritanceGrades];
export const populationWeights=Object.freeze(Object.fromEntries(bands.map((k,i)=>[k,[900000,70000,20000,8000,1500,400,90,9,1][i]])));
function draw(s,total){const bound=Math.floor(4294967296/total)*total;let x;do{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;x=s.rng;}while(x>=bound);return x%total;}
function pick(s,entries,weight){let n=draw(s,entries.reduce((sum,k)=>sum+weight(k),0));for(const k of entries){if(n<weight(k))return k;n-=weight(k);}throw Error('invalid inheritance draw');}
function definitions(s,checkSupreme){
 for(const k of ['inheritanceCatalog','inheritancePools','inheritanceDraws'])if(own(s,k)&&!rec(s[k]))throw Error('invalid inheritance registry');
 for(const [k,d] of Object.entries(s.inheritanceCatalog??{})){
  if(!id(k)||!only(d,['name','nativeLaw','grade','lineage','weight'])||!label(d.name)||!id(d.nativeLaw)||!inheritanceGrades.includes(d.grade)||!id(d.lineage)||!int(d.weight,1,1000000))throw Error('invalid inheritance definition');
  const supreme=s.supremeInheritances?.[k];if(checkSupreme&&(d.grade==='supreme'?!supreme||supreme.nativeLaw!==d.nativeLaw:!!supreme))throw Error('inconsistent Supreme classification');
 }
 for(const [k,p] of Object.entries(s.inheritancePools??{})){
  if(!id(k)||!only(p,['nativeLaw','traits','weights'])||!id(p.nativeLaw)||!Array.isArray(p.traits)||!p.traits.length||new Set(p.traits).size!==p.traits.length||!p.traits.every(x=>id(x)&&s.inheritanceCatalog?.[x]?.nativeLaw===p.nativeLaw)||!only(p.weights,bands)||!bands.every((g,i)=>int(p.weights[g],0,1000000)&&(!i||p.weights[g]<=p.weights[bands[i-1]]))||bands.reduce((n,g)=>n+p.weights[g],0)!==1000000||p.weights.ordinary<500000||p.weights.supreme>1)throw Error('invalid inheritance population pool');
  for(const g of inheritanceGrades){const ts=p.traits.filter(k=>s.inheritanceCatalog[k].grade===g);if(p.weights[g]>0&&(!ts.length||ts.reduce((n,k)=>n+s.inheritanceCatalog[k].weight,0)>4294967296))throw Error('unrepresented inheritance grade');}
 }
}
export function validateInheritance(s){definitions(s,true);for(const [a,v] of Object.entries(s.inheritanceDraws??{})){
 const cs=s.actors[a]?.living?.development?.constitutions??[];if(!s.actors[a]?.living||!Array.isArray(v)||!v.length)throw Error('invalid inheritance history');const seen=new Set();
 for(const e of v){const p=s.inheritancePools?.[e?.pool],d=s.inheritanceCatalog?.[e?.trait];if(!p||!only(e,['pool','trait','revision'])||!int(e.revision,1,s.revision)||seen.has(p.nativeLaw)||e.trait!==null&&(!p.traits.includes(e.trait)||!d||!cs.some(c=>c.id===e.trait&&c.nativeLaw===p.nativeLaw&&c.origin==='inherited'&&c.lineage===d.lineage)))throw Error('invalid inheritance history');seen.add(p.nativeLaw);}
 }
 for(const [a,actor] of Object.entries(s.actors))for(const c of actor.living?.development?.constitutions??[]){const d=s.inheritanceCatalog?.[c.id],m=s.martial?.[a],soul=s.souls?.[a],arcane=s.arcane?.[a],runic=s.runic?.[a];if(d&&(c.nativeLaw!==d.nativeLaw||c.origin==='inherited'&&c.lineage!==d.lineage||c.nativeLaw==='martial-v1'&&m&&!own(s.martialLaws[m.law].traits,c.id)||c.nativeLaw==='soul-v1'&&soul&&!own(s.soulLaws[soul.law].traits,c.id)||c.nativeLaw==='arcane-v1'&&arcane&&!own(s.arcaneLaws[arcane.law].identity?.traits,c.id)||c.nativeLaw==='runic-v1'&&runic&&!own(s.runicLaws[runic.law].identity?.traits,c.id)))throw Error('inconsistent constitution catalogue');}
}
export function registerInheritance(s,inputs){
 for(const k of ['inheritanceCatalog','inheritancePools'])if(own(inputs,k)){const dest=s[k]??={};for(const [id,v] of Object.entries(inputs[k])){if(own(dest,id))throw Error('duplicate inheritance definition');dest[id]=structuredClone(v);}}
 definitions(s,false);
 for(const a of Object.keys(inputs.inheritanceGenerate??{}).sort()){
  const pools=inputs.inheritanceGenerate[a],l=s.actors[a]?.living;if(!own(inputs.actors,a)||!l||Object.values(inputs.kinship??{}).some(k=>k.parents?.includes(a))||!Array.isArray(pools)||!pools.length||new Set(pools).size!==pools.length||!pools.every(k=>own(s.inheritancePools,k)))throw Error('inheritance generation requires a new actor');
  const seen=new Set();for(const k of [...pools].sort()){
   const p=s.inheritancePools[k],d=l.development; if(seen.has(p.nativeLaw))throw Error('duplicate native inheritance draw');seen.add(p.nativeLaw);
   // A family transmission takes precedence; random generation cannot bypass a failed governed grant.
   const kin=s.kinship?.[a],houses=new Set([...(kin?.houses??[]),...(kin?.parents??[]).flatMap(x=>s.kinship[x]?.houses??[])]);
   const governed=new Set([...houses].flatMap(h=>s.families[h].law.map(r=>r.constitution)));
   let trait=null;
   if(!d?.constitutions.some(c=>c.nativeLaw===p.nativeLaw)){
    const grade=pick(s,bands,g=>p.weights[g]);const eligible=p.traits.filter(k=>!governed.has(k)&&s.inheritanceCatalog[k].grade===grade).sort();
    if(eligible.length){trait=pick(s,eligible,k=>s.inheritanceCatalog[k].weight);const def=s.inheritanceCatalog[trait],dev=l.development??={ancestry:{lineages:[]},constitutions:[],potential:[]};if(dev.constitutions.some(c=>c.id===trait))throw Error('duplicate generated constitution');if(!dev.ancestry.lineages.includes(def.lineage))dev.ancestry.lineages.push(def.lineage);dev.constitutions.push({id:trait,nativeLaw:p.nativeLaw,origin:'inherited',lineage:def.lineage,expression:'dormant'});}
   }
   ((s.inheritanceDraws??={})[a]??=[]).push({pool:k,trait,revision:s.revision});
  }
 }
}
export function inheritanceView(s,a){const traits=(s.actors[a].living?.development?.constitutions??[]).filter(c=>c.expression==='expressed'&&own(s.inheritanceCatalog,c.id));return traits.length?{inheritances:traits.map(c=>({id:c.id,name:s.inheritanceCatalog[c.id].name,grade:s.inheritanceCatalog[c.id].grade,nativeLaw:c.nativeLaw,origin:c.origin}))}:{};}
