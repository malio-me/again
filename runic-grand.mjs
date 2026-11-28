// Coordinated territorial engineering, using real institutional nodes and the shared action owner.
import {hasCredential} from './professions.mjs';
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const only=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>ks.includes(k));
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const MAX=Number.MAX_SAFE_INTEGER;
const live=(s,a)=>!!s.actors[a]?.living&&s.actors[a].living.health.hp>0&&!s.lifecycles?.[a]?.death;
const roots={ward:['brace','reinforce','anchor','ground','boundary'],engineering:['align','measure','regulate-energy','balance','shape']};
const supports=(l,p,mode)=>own(roots,mode)&&p.glyphs.some(k=>l.glyphs[k].kind==='root'&&roots[mode].includes(l.glyphs[k].application));
const definition=(s,k)=>{const site=s.runicSites?.[k],p=site&&s.runicPatterns?.[site.pattern],l=p&&s.runicLaws?.[p.law];return site&&!site.portable&&p?.core&&l?.grandFormations?{key:k,site,p,l}:null;};
const node=(s,k)=>{const z=definition(s,k),v=s.runicArtifacts?.[k];return z&&v?.proven&&v.apex?.construct&&v.enterprise?.accepted===true&&s.runic?.[v.creator]?.order>=13?{...z,v,org:v.enterprise.organisation}:null;};
const role=(s,z,a)=>{const o=s.organisations?.[z.org],k=o?.members?.[a]?.role,r=o?.roles?.[k];return live(s,a)&&r&&(!r.credential||hasCredential(s.actors[a],r.credential))?{k,r}:null;};
const manager=(s,z,a)=>role(s,z,a)?.r.permissions.includes('treasury')===true;
const operator=(s,z,a)=>manager(s,z,a)||role(s,z,a)?.k===z.v.enterprise.role;
const ids=(anchor,nodes)=>[anchor,...nodes];
const unique=xs=>Array.isArray(xs)&&new Set(xs).size===xs.length;
const contains=(anchor,f,k)=>anchor===k||f?.nodes?.includes(k);
export function formationOccupant(s,k){return Object.entries(s.runicArtifacts??{}).find(([anchor,v])=>v.formation&&contains(anchor,v.formation,k))?.[0];}
const shape=(s,anchor,nodes,mode)=>{const z=definition(s,anchor);return !!z&&unique(nodes)&&int(nodes.length,2,4)&&!nodes.includes(anchor)&&ids(anchor,nodes).every(k=>{const d=definition(s,k);return d&&d.l===z.l&&d.site.location===z.site.location&&supports(d.l,d.p,mode);});};
function network(s,anchor,nodes,mode){if(!shape(s,anchor,nodes,mode))return null;const keys=ids(anchor,nodes),zs=keys.map(k=>node(s,k)),z=zs[0];if(!z||zs.some(n=>!n||n.org!==z.org))return null;
 for(const n of zs.slice(1)){const seen=new Set();let k=n.key;while(k!==anchor){if(seen.has(k)||!keys.includes(k))return null;seen.add(k);const v=s.runicArtifacts[k];if(!v?.networked||!v.donor)return null;k=v.donor;}}
 return zs;
}
const qualified=(s,a,z,min)=>{const m=s.runic?.[a];return m?.law===z.p.law&&m.order>=min&&m.patterns[z.site.pattern]===z.l.mastery;};
const material=(s,z)=>s.goods?.stocks[z.key]?.[z.p.material]??0;
const consume=(s,z)=>{const m=s.goods.stocks[z.key],k=z.p.material;if(--m[k]===0)delete m[k];};
const online=(s,zs,f,seconds=0)=>!!zs&&f.until>s.time&&seconds<=f.until-s.time&&zs.every(z=>z.v.integrity>0);
export function withGrandFormations(l){if(l.infrastructure!==true||l.maxOrder!==16||own(l,'grandFormations'))throw Error('invalid grand formation builder');return {...structuredClone(l),grandFormations:true};}
export function withFormationWarfare(l){if(l.grandFormations!==true||l.maxOrder!==16||own(l,'formationWarfare'))throw Error('invalid formation warfare builder');return {...structuredClone(l),formationWarfare:true};}
export const warfareKinds=['fortify-formation','suppress-formation','disrupt-formation','counter-inscription'];
export const grandKinds=['establish-formation','activate-formation','suspend-formation','maintain-formation','dismantle-formation',...warfareKinds];
const hostile=k=>k==='suppress-formation'||k==='disrupt-formation';
const suppressed=(s,f)=>f.suppressedUntil>s.time;
const counterRoots=['ground','boundary','regulate-energy','align','brace','reinforce'];
const activeAuthority=(s,z,seconds)=>{const x=z.v.apex?.authority;return !!x&&x.until>s.time&&seconds<=x.until-s.time&&supports(z.l,z.p,z.v.formation.mode)&&roots[z.v.formation.mode].includes(x.application);};
const ready=(s,zs,f,seconds,metrics)=>online(s,zs,f,seconds)&&canPay(s,zs,costs(zs,metrics));
function validWarfare(s,l,f){if(!own(f,'guard')&&!own(f,'suppressedUntil'))return true;return l.formationWarfare===true&&f.until>0&&(!own(f,'guard')||f.guard===true)&&(!own(f,'suppressedUntil')||int(f.suppressedUntil,1,f.until)&&f.suppressedUntil-s.time<=30);}
function clearWarfare(f){delete f.guard;delete f.suppressedUntil;}
export function validFormationArtifact(s,l,k,v){if(!own(v,'formation'))return true;const f=v.formation,zs=f&&network(s,k,f.nodes,f.mode);
 return l.grandFormations===true&&only(f,['nodes','mode','until','guard','suppressedUntil'])&&validWarfare(s,l,f)&&!!zs&&int(f.until,0,MAX)&&f.until-s.time<=120&&ids(k,f.nodes).every(id=>Object.entries(s.runicArtifacts).filter(([anchor,a])=>a.formation&&contains(anchor,a.formation,id)).length===1);}
export function validateGrandTarget(s,l,t){const p=t.runic,z=definition(s,p.subject),k=p.kind,base=['law','kind','seconds','dc','subject'];
 if(!z||z.l!==l||z.site.location!==t.location)throw Error('invalid grand formation site');
 if(warfareKinds.includes(k)){const d=definition(s,p.other);const ok=l.formationWarfare===true&&p.seconds>=2&&(hostile(k)?only(p,[...base,'other'])&&!!d&&d.l===l&&d.site.location===z.site.location&&p.subject!==p.other:only(p,base));if(!ok)throw Error('invalid formation warfare target');return;}
 const ok=k==='establish-formation'?only(p,[...base,'nodes','application'])&&shape(s,p.subject,p.nodes,p.application)&&p.seconds>=2*(p.nodes.length+1):only(p,base)&&grandKinds.includes(k)&&p.seconds>=2;
 if(!ok)throw Error('invalid grand formation target');}
function costs(zs,metrics){return zs.map(z=>{const d=metrics(z.l,z.p);return {site:z.key,charge:d.mu,wear:d.wear,bonus:d.bonus};});}
const canPay=(s,zs,cs,keepAlive=false)=>cs.every((c,i)=>{const z=zs[i];return z.v.charge>=c.charge&&z.v.integrity>=c.wear+(keepAlive?1:0)&&c.charge<=z.l.cores[z.p.core].throughput;});
function debit(s,cs){for(const c of cs){const v=s.runicArtifacts[c.site];v.charge-=c.charge;v.integrity-=c.wear;}return cs.map(c=>({site:c.site,chargeDelta:-c.charge,integrityDelta:-c.wear}));}
export function prepareGrand(s,q,t,l,metrics){const a=q.actorId,p=t.runic,k=p.kind,z=node(s,p.subject),bad={reason:'formation-access'};
 if(!z||z.l!==l||!live(s,a)||s.actors[a].location!==t.location||z.site.location!==t.location)return bad;
 const f=z.v.formation,plan={p,consume:[],modifier:0,action:{cost:0,seconds:p.seconds,dc:p.dc}};
 if(k==='establish-formation'){
  const zs=network(s,p.subject,p.nodes,p.application);
  if(!manager(s,z,a)||!qualified(s,a,z,14)||!zs||zs.some(n=>formationOccupant(s,n.key)||!n.v.integrity))return bad;
  if(zs.some(n=>material(s,n)<1))return {reason:'materials-or-tools'};
  return {...plan,materials:zs.map(n=>({site:n.key,item:n.p.material})),action:{...plan.action,cost:8}};
 }
 if(!f)return bad;const zs=network(s,p.subject,f.nodes,f.mode);if(!zs)return bad;
 if(k==='suspend-formation')return manager(s,z,a)&&f.until!==0?{...plan,action:{...plan.action,dc:0}}:bad;
 if(k==='dismantle-formation')return manager(s,z,a)&&f.until<=s.time?{...plan,action:{...plan.action,dc:0}}:bad;
 if(warfareKinds.includes(k))return prepareWarfare(s,q,p,z,zs,f,plan,metrics);
 if(!operator(s,z,a))return bad;
 if(k==='activate-formation'){
  if(!qualified(s,a,z,13)||f.until>s.time||s.time>MAX-p.seconds-120)return bad;
  const cs=costs(zs,metrics);if(!canPay(s,zs,cs,true))return {reason:'formation-energy'};
  return {...plan,costs:cs,modifier:Math.min(6,cs.reduce((n,c)=>n+c.bonus,0)),action:{...plan.action,cost:4}};
 }
 if(k==='maintain-formation'){
  if(f.until>s.time||zs.some(n=>!qualified(s,a,n,5)))return bad;
  const damaged=zs.filter(n=>n.v.integrity<n.l.materials[n.p.material].durability);if(!damaged.length)return bad;
  if(damaged.some(n=>material(s,n)<1))return {reason:'materials-or-tools'};
  return {...plan,materials:damaged.map(n=>({site:n.key,item:n.p.material,restore:Math.min(5,n.l.materials[n.p.material].durability-n.v.integrity)})),action:{...plan.action,cost:2*damaged.length}};
 }
 return bad;
}
export function applyGrand(s,q,plan,success){const p=plan.p,k=p.kind,v=s.runicArtifacts[p.subject],result={kind:k,success,site:p.subject,order:s.runic?.[q.actorId]?.order??0,consumed:[]};
 if(plan.materials)for(const m of plan.materials){consume(s,node(s,m.site));if(success&&m.restore)s.runicArtifacts[m.site].integrity+=m.restore;}
 if(plan.costs)result.nodes=debit(s,plan.costs);
 if(plan.materials)result.materials=plan.materials.map(m=>({site:m.site,item:m.item,...(m.restore?{integrityDelta:success?m.restore:0}:{})}));
 if(warfareKinds.includes(k)){const f=v.formation;if(plan.opponent){const target=s.runicArtifacts[plan.opponent],df=target.formation;if(plan.guardSpent)delete df.guard;result.opponent=plan.opponent;result.defense=plan.defense;result.guardSpent=plan.guardSpent;if(success){if(k==='suppress-formation')df.suppressedUntil=Math.min(df.until,s.time+30);else {const loss=Math.min(target.charge,8),wear=Math.min(target.integrity,3);target.charge-=loss;target.integrity-=wear;result.opponentChargeDelta=-loss;result.opponentIntegrityDelta=-wear;}}result.opponentSuppressedUntil=df.suppressedUntil??0;}else if(success){if(k==='fortify-formation')f.guard=true;else delete f.suppressedUntil;}return {...result,formation:{...f,nodes:[...f.nodes]}};}
 if(success){if(k==='establish-formation')v.formation={nodes:[...p.nodes],mode:p.application,until:0};else if(k==='activate-formation'){clearWarfare(v.formation);v.formation.until=s.time+120;}else if(k==='suspend-formation'){clearWarfare(v.formation);v.formation.until=0;}else if(k==='dismantle-formation')delete v.formation;}
 return {...result,...(v.formation?{formation:{...v.formation,nodes:[...v.formation.nodes]}}:{})};
}
// Explicitly registered local hazards and engineering tasks; no ambient damage simulation.
export function validateGrandAccess(s,t){if(!own(t,'formationAccess'))return;const f=t.formationAccess,z=definition(s,f?.site);
 if(!z||z.site.location!==t.location||!only(f,['site','mode'])||!supports(z.l,z.p,f.mode)||['utilityAccess','runic','runicUse','arcane','arcaneUse','martial','martialUse','martialIntentUse','martialAccess','soul','soulAccess','nativePractice','nativeChallenge','healthCare','social','travel','profession','organisation','political','estate','ascension'].some(k=>own(t,k)))throw Error('invalid formation access');
 const ok=f.mode==='ward'?!!t.physical&&!t.goods:f.mode==='engineering'?!t.physical&&(!!t.context!==!!(t.goods?.kind==='craft')):false;
 if(!ok)throw Error('invalid formation access');}
export function prepareGrandAccess(s,q,t,seconds,metrics){if(!own(t,'formationAccess'))return null;const f=t.formationAccess,z=node(s,f.site),d=z?.v.formation,ward=f.mode==='ward',bad=ward?null:{reason:'formation-unavailable'};
 if(!d||d.mode!==f.mode||!live(s,q.actorId)||s.actors[q.actorId].location!==t.location||z.site.location!==t.location)return bad;
 const zs=network(s,f.site,d.nodes,d.mode);if(!online(s,zs,d,seconds)||suppressed(s,d))return bad;
 const cs=costs(zs,metrics);if(!canPay(s,zs,cs))return bad;
 return {site:f.site,mode:f.mode,costs:cs,modifier:ward?0:Math.min(6,zs.length+cs.reduce((n,c)=>n+c.bonus,0)),absorb:Math.min(12,2*zs.length+cs.reduce((n,c)=>n+c.bonus,0))};}
export function applyGrandAccess(s,p,physical,success){if(p.mode==='ward'){const key=success?'onSuccess':'onFailure',e=physical?.[key];if(!e?.damage||!['kinetic','environment','magical'].includes(e.damageKind))return null;
 const absorbed=Math.min(e.damage,p.absorb),report={site:p.site,mode:p.mode,absorbed,nodes:debit(s,p.costs)};
 return {plan:{...physical,[key]:{...e,damage:e.damage-absorbed}},report};}
 return {report:{site:p.site,mode:p.mode,modifier:p.modifier,nodes:debit(s,p.costs)}};}
export function grandView(s,a,metrics){const entries=Object.keys(s.runicArtifacts??{}).map(k=>node(s,k)).filter(z=>z?.v.formation&&z.site.location===s.actors[a]?.location).map(z=>{const f=z.v.formation,zs=network(s,z.key,f.nodes,f.mode);return {site:z.key,organisation:z.org,mode:f.mode,nodes:ids(z.key,f.nodes),until:f.until,active:!suppressed(s,f)&&online(s,zs,f)&&canPay(s,zs,costs(zs,metrics)),...(z.l.formationWarfare?{suppressedUntil:f.suppressedUntil??0,fortified:f.guard===true&&f.until>s.time}:{}),...(manager(s,z,a)||operator(s,z,a)?{installations:zs?.map(n=>({site:n.key,charge:n.v.charge,integrity:n.v.integrity}))??[]}:{})};});return entries.length?{grandFormations:entries}:{};}

function prepareWarfare(s,q,p,z,zs,f,plan,metrics){
 const a=q.actorId,k=p.kind,bad={reason:'formation-access'},m=s.runic?.[a];
 if(!z.l.formationWarfare||!operator(s,z,a)||!qualified(s,a,z,k==='disrupt-formation'?15:14)||!online(s,zs,f,p.seconds))return bad;
 if(k==='counter-inscription'){
  if(!suppressed(s,f)||p.seconds>=f.suppressedUntil-s.time||!z.p.glyphs.some(id=>z.l.glyphs[id].kind==='root'&&counterRoots.includes(z.l.glyphs[id].application)))return bad;
  if(material(s,z)<1)return {reason:'materials-or-tools'};
  const cs=costs(zs,metrics);if(!canPay(s,zs,cs,true))return {reason:'formation-energy'};
  return {...plan,costs:cs,materials:[{site:z.key,item:z.p.material}],modifier:Math.min(6,cs.reduce((n,c)=>n+c.bonus,0)),action:{...plan.action,cost:6,dc:Math.max(p.dc,10+zs.length)}};
 }
 if(suppressed(s,f))return {reason:'formation-suppressed'};
 const cs=costs(zs,metrics);
 if(k==='fortify-formation'){
  if(f.guard)return bad;
  if(!canPay(s,zs,cs,true))return {reason:'formation-energy'};
  return {...plan,costs:cs,modifier:Math.min(6,cs.reduce((n,c)=>n+c.bonus,0)),action:{...plan.action,cost:4}};
 }
 if(!hostile(k)||z.v.creator!==a||!activeAuthority(s,z,p.seconds)||k==='disrupt-formation'&&!z.v.apex.authorityUsed)return bad;
 const d=node(s,p.other),df=d?.v.formation,ds=df&&network(s,p.other,df.nodes,df.mode);
 if(!d||d.org===z.org||d.l!==z.l||d.site.location!==z.site.location||!df||!ready(s,ds,df,p.seconds,metrics)||k==='suppress-formation'&&suppressed(s,df))return bad;
 // Authority draws extra energy from the anchor, never from the target or another actor.
 cs[0].charge+=4;if(!canPay(s,zs,cs,true))return {reason:'formation-energy'};
 const defense=10+ds.length+Math.min(6,costs(ds,metrics).reduce((n,c)=>n+c.bonus,0))+(df.guard?4:0)+(activeAuthority(s,d,p.seconds)?4:0)+Math.max(0,(s.runic[d.v.creator]?.order??13)-13);
 const modifier=4+Math.max(0,m.order-14)+Math.min(6,cs.reduce((n,c)=>n+c.bonus,0));
 return {...plan,costs:cs,opponent:p.other,guardSpent:df.guard===true,modifier,action:{...plan.action,cost:k==='disrupt-formation'?10:8,dc:Math.max(p.dc,defense)},defense};
}
