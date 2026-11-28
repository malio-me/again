// Starter lower-grade lineages. Each branch specialises in native action families; higher grades broaden or deepen them.
const grades=['common','uncommon','rare','exceptional','legendary','heavenly','divine'];
const branches=[
 ['bone','Dense Bone','Iron Skeleton','Mountain Skeleton','Jade Bone','Titan Skeleton','Celestial Pillar','Divine Mountain Frame','bone',['prove','advance-embodiment'],'kinetic'],
 ['marrow','Warm Marrow','Red Marrow','Crimson Marrow','Golden Dragon Marrow','Undying Blood','Celestial Blood','Divine Solar Marrow','marrow',['circulate','condense-vital']],
 ['breath','Deep Breath','River Breath','Storm Breath','Ocean Breath','Thousand Breath','Heavenly Breath','Divine Origin Breath','organ',['circulate','refine-pathway']],
 ['tendon','Supple Tendon','Silk Tendon','Steel Tendon','Dragon Tendon','Thunder Sinew','Heavenly Sinew',null,'tendon',['study-technique','prove-technique']],
 ['skin','Thick Skin','Iron Skin','Stone Hide','Jade Hide','Ancient Iron Body',null,null,'flesh',['advance-embodiment'],'kinetic'],
 ['channels','Clear Channels','Wide Channels','Silver Channels','River Meridian',null,null,null,'marrow',['open-pathway','open-gate','prove-network']],
 ['core','Warm Core','Deep Core','Jade Core',null,null,null,null,'organ',['form-chamber','form-dantian','form-vital-core']],
 ['focus','Steady Focus','Clear Intent','Iron Intent',null,null,null,null,'organ',['study-technique','prove-technique','advance-apex']],
 ['balance','Balanced Frame','Rooted Frame',null,null,null,null,null,'bone',['prove','reinforce']],
 ['recovery','Quick Recovery','Verdant Flesh',null,null,null,null,null,'flesh',['condition','circulate']],
 ['heat','Warm Blood',null,null,null,null,null,null,'organ',['circulate'],'environment'],
 ['sense','Keen Pulse',null,null,null,null,null,null,'tendon',['assess','refine-pathway']]
];
// Explicit builder for authoring new laws, not a global automatic rewrite of existing campaigns.
export function martialHeritage(){const traits={},inheritanceCatalog={};for(const [branch,...row] of branches){const [ ...names ]=row.slice(0,7),[tissue,actions,damageKind]=row.slice(7);for(const [i,name] of names.entries()){if(!name)continue;const k='heritage-'+branch+'-'+grades[i];const strength=[1,2,3,5,8,12,18][i];traits[k]={learning:0,control:0,reserve:['marrow','breath','channels','core'].includes(branch)?strength*3:0,requires:[tissue],specialties:Object.fromEntries(actions.map(a=>[a,{learning:strength,control:Math.ceil(strength/3)}])),...(damageKind?{resistance:{kind:damageKind,amount:strength}}:{})};inheritanceCatalog[k]={name:name+' Constitution',nativeLaw:'martial-v1',grade:grades[i],lineage:'heritage-'+branch,weight:1};}}return {traits,inheritanceCatalog};}
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const bounded=x=>Number.isSafeInteger(x)&&x>=0&&x<=100;
const specialtyKinds=['condition','prove','circulate','condense-vital','refine-pathway','study-technique','prove-technique','advance-embodiment','open-pathway','open-gate','prove-network','form-chamber','form-dantian','form-vital-core','advance-apex','reinforce','assess'];
export function validateHeritageTrait(t){if(t.specialties!==undefined&&(!only(t.specialties,specialtyKinds)||!Object.values(t.specialties).every(b=>only(b,['learning','control'])&&bounded(b.learning)&&bounded(b.control))))throw Error('invalid hereditary specialty');if(t.resistance!==undefined&&(!only(t.resistance,['kind','amount'])||!['kinetic','environment','magical','spiritual'].includes(t.resistance.kind)||!bounded(t.resistance.amount)||!t.resistance.amount))throw Error('invalid hereditary resistance');}
export function heritageProtection(s,a,t,plan,success){const m=s.martial?.[a],e=success?plan.onSuccess:plan.onFailure;if(!m||t.martial||!e?.damage)return {plan,absorbed:0};const traits=s.martialLaws[m.law].traits,cs=s.actors[a].living.development?.constitutions??[];let best=0;for(const c of cs){const r=own(traits,c.id)?traits[c.id].resistance:null;if(c.nativeLaw==='martial-v1'&&c.expression==='expressed'&&r?.kind===e.damageKind)best=Math.max(best,r.amount);}const absorbed=Math.min(best,e.damage);if(!absorbed)return {plan,absorbed};const damage=e.damage-absorbed;return {absorbed,plan:{...plan,[success?'onSuccess':'onFailure']:{...e,damage,...(!damage?{injury:undefined,fatal:false}:{})}}};}
