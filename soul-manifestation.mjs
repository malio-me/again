import {apexAuthority} from './soul-apex.mjs';
// SC-01 candidate manifestations: local presences share one actor, resource pool and clock.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const pos=x=>Number.isSafeInteger(x)&&x>0&&x<=1000000;
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
export const manifestationStages=['projection','incarnation','multiplicity','dominion'];
export const manifestationKinds=['project-soul','incarnate-soul','split-soul','raise-soul-domain'];
export const manifestationConfig=()=>({costs:[6,8,10,12],duration:30,authority:4});
export function validateManifestationLaw(l){const d=l.manifestation;if(d===undefined)return;if(!only(d,['costs','duration','authority'])||!Array.isArray(d.costs)||d.costs.length!==4||!d.costs.every(pos)||!pos(d.duration)||!pos(d.authority)||d.authority>100)throw Error('invalid soul manifestation law');}
const active=(s,a,p,seconds=0)=>!!p&&p.location===s.actors[a].location&&p.until>s.time&&p.until-s.time>=seconds;
const anchor=(m,k)=>typeof k==='string'&&k.startsWith('anchor-')&&m.open.includes(k);
export function manifestationEvidence(m,i){return m.manifestations?.trials.includes(manifestationStages[i])===true;}
export function validateManifestationState(s,a,l,m){const d=m.manifestations,r=m.proofs.length;if(d===undefined){if(r>8||m.authority!==0)throw Error('missing soul manifestation');return;}if(!l.manifestation||!m.open.includes('veil-1')||!only(d,['trials','projection','incarnation','split','domain'])||!Array.isArray(d.trials)||!d.trials.length||d.trials.length>4||!d.trials.every((k,i)=>k===manifestationStages[i]&&r>=8+i)||m.authority!==apexAuthority(l,m))throw Error('invalid soul manifestation state');
 for(const [i,k] of ['projection','incarnation','split','domain'].entries()){const p=d[k];if(p===undefined){if(d.trials.length>i)throw Error('missing soul presence');continue;}if(d.trials.length<=i||!only(p,i===3?['location','until']:['location','until','anchor'])||!id(p.location)||!Number.isSafeInteger(p.until)||p.until<1||p.until-s.time>l.manifestation.duration||i<3&&!anchor(m,p.anchor))throw Error('invalid soul presence');}}
export function validateManifestationTarget(l,p){const i=manifestationKinds.indexOf(p.kind);if(!l.manifestation||p.su!==l.manifestation.costs[i]||(i===3?own(p,'subject'):typeof p.subject!=='string'||!/^anchor-(?:[1-9]|[1-9][0-9]|1[0-3][0-9]|14[0-4])$/.test(p.subject)))throw Error('invalid soul manifestation target');}
export function prepareManifestation(s,a,l,m,p){const i=manifestationKinds.indexOf(p.kind),d=m.manifestations??{},k=['projection','incarnation','split','domain'][i],bad={reason:'soul-capability'},r=m.proofs.length;
 if(r<8+i||i<3&&!anchor(m,p.subject)||s.time>Number.MAX_SAFE_INTEGER-p.seconds-l.manifestation.duration)return bad;
 if(active(s,a,d[k]))return {reason:'soul-presence-active'};
 if(i<3&&['projection','incarnation','split'].some(x=>x!==k&&active(s,a,d[x],p.seconds)&&d[x].anchor===p.subject))return bad;
 if(i===0&&!m.open.includes('veil-1'))return bad;
 if(i===1&&(!active(s,a,d.projection,p.seconds)||d.projection.anchor===p.subject))return bad;
 if(i===2&&(!active(s,a,d.projection,p.seconds)||!active(s,a,d.incarnation,p.seconds)||[d.projection.anchor,d.incarnation.anchor].includes(p.subject)))return bad;
 if(i===3&&(!active(s,a,d.incarnation,p.seconds)||!active(s,a,d.split,p.seconds)||d.incarnation.anchor===d.split.anchor))return bad;
 return null;
}
export function applyManifestation(s,a,l,m,p){const i=manifestationKinds.indexOf(p.kind),d=m.manifestations??={trials:[]};if(d.trials.length===i)d.trials.push(manifestationStages[i]);d[['projection','incarnation','split','domain'][i]]={location:s.actors[a].location,until:s.time+l.manifestation.duration,...(i<3?{anchor:p.subject}:{})};}
export function manifestationAccess(s,a,m,r,seconds){if(!r.form)return {modifier:0};const d=m.manifestations??{},p=d[r.form];if(!active(s,a,p,seconds))return {reason:'soul-presence-inactive'};return {modifier:r.form==='domain'?m.authority:0};}
export function validateManifestationAccess(l,r){const i=['projection','incarnation','split','domain'].indexOf(r.form);if(r.form!==undefined&&(!l.manifestation||i<0||r.minimum<9+i))throw Error('invalid soul manifestation access');}
export function manifestationView(s,a,m){const d=m.manifestations;if(!d)return {};return {manifestations:Object.fromEntries(['projection','incarnation','split','domain'].filter(k=>d[k]).map(k=>[k,{...d[k],active:active(s,a,d[k])}]))};}
