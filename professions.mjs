// Trusted profession definitions and finite employer funds. No universal trade rank.
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const list=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const kinds=['work','qualify','apprentice'];
const empty=()=>({cp:0,skills:[],qualifications:[],reputation:0});
export function validateProfessions(s){
 const e=s.economy;
 if(e!==undefined){
  if(!rec(e)||!rec(e.balances)||!rec(e.professions))throw Error('invalid economy');
  for(const [k,v] of Object.entries(e.balances))if(!id(k)||!uint(v))throw Error('invalid balance');
  for(const [k,d] of Object.entries(e.professions)){
   if(!id(k)||!rec(d)||!list(d.skills)||!list(d.qualifications)||!Array.isArray(d.levels)||!d.levels.length||d.levels[0]?.cp!==0||d.levels.some((l,i)=>!rec(l)||!uint(l.cp)||typeof l.title!=='string'||!l.title.trim()||i>0&&l.cp<=d.levels[i-1].cp))throw Error('invalid profession definition');
  }
 }
 for(const [actorId,a] of Object.entries(s.actors))if(own(a,'career')){
  if(!a.living||!rec(a.career)||!own(e?.balances,actorId))throw Error('invalid career');
  for(const [k,c] of Object.entries(a.career)){
   const d=e.professions[k];if(!own(e.professions,k)||!rec(c)||!uint(c.cp)||!list(c.skills)||!list(c.qualifications)||!Number.isSafeInteger(c.reputation)||Math.abs(c.reputation)>100||c.skills.some(x=>!d.skills.includes(x))||c.qualifications.some(x=>!d.qualifications.includes(x)))throw Error('invalid career record');
  }
 }
 for(const t of Object.values(s.targets))if(own(t,'profession')){
  const p=t.profession,d=e?.professions?.[p?.profession];
  if(!rec(p)||!id(p.profession)||!own(e?.professions,p.profession)||!kinds.includes(p.kind)||!uint(p.minimumCP)||!uint(p.cost)||!uint(p.seconds)||!p.seconds||!uint(p.dc)||!uint(p.cp)||!uint(p.uses)||!list(p.requiresSkills)||!list(p.requiresQualifications)||p.requiresSkills.some(x=>!d.skills.includes(x))||p.requiresQualifications.some(x=>!d.qualifications.includes(x))||p.skill!==undefined&&!d.skills.includes(p.skill)||p.kind==='qualify'&&(!d.qualifications.includes(p.qualification)||p.requiresQualifications.includes(p.qualification)||p.cp!==0||p.skill!==undefined)||p.kind!=='qualify'&&own(p,'qualification')||!uint(p.wage)||!uint(p.fee)||!id(p.employer)||!own(e.balances,p.employer)||own(s.actors,p.employer)||!Number.isSafeInteger(p.reputation)||Math.abs(p.reputation)>100||['travel','social','healthCare','nativePractice','nativeChallenge'].some(k=>own(t,k)))throw Error('invalid professional target');
  if(p.minimumReputation!==undefined&&(!Number.isSafeInteger(p.minimumReputation)||Math.abs(p.minimumReputation)>100))throw Error('invalid reputation requirement');
  if(p.kind==='qualify'&&p.wage!==0)throw Error('invalid qualification wage');
 }
}
export function prepareProfession(s,a,t,q){
 const p=t.profession;if(!p||p.kind!==q.intent)return {reason:'unsupported'};
 if(!a.living||!own(s.economy.balances,q.actorId))return {reason:'career-unavailable'};
 const c=own(a.career,p.profession)?a.career[p.profession]:empty();
 if(!p.uses)return {reason:'job-unavailable'};
 if(c.cp<p.minimumCP||p.requiresSkills.some(x=>!c.skills.includes(x))||p.requiresQualifications.some(x=>!c.qualifications.includes(x)))return {reason:'professional-capability'};
 if(p.minimumReputation!==undefined&&c.reputation<p.minimumReputation)return {reason:'professional-reputation'};
 if(p.kind==='qualify'&&c.qualifications.includes(p.qualification))return {reason:'already-qualified'};
 const b=s.economy.balances,worker=b[q.actorId],employer=b[p.employer];
 if(worker<p.fee||employer<p.wage)return {reason:'funds'};
 if(worker-p.fee>Number.MAX_SAFE_INTEGER-p.wage||employer>Number.MAX_SAFE_INTEGER-p.fee||c.cp>Number.MAX_SAFE_INTEGER-p.cp)return {reason:'overflow'};
 return {p,action:{cost:p.cost,seconds:p.seconds,dc:p.dc}};
}
export function applyProfession(s,q,plan,success){
 const {p}=plan,a=s.actors[q.actorId],balances=s.economy.balances;
 const wage=success?p.wage:0;balances[q.actorId]+=wage-p.fee;balances[p.employer]+=p.fee-wage;
 s.targets[q.targetId].profession.uses--;
 const career=a.career??={},c=career[p.profession]??=empty();
 if(success){c.cp+=p.cp;if(p.skill&&!c.skills.includes(p.skill))c.skills.push(p.skill);if(p.qualification)c.qualifications.push(p.qualification);c.reputation=Math.max(-100,Math.min(100,c.reputation+p.reputation));}
 return {profession:p.profession,cpDelta:success?p.cp:0,coinDelta:wage-p.fee,...(success&&p.qualification?{qualification:p.qualification}:{}),...(success&&p.skill?{skill:p.skill}:{}),reputation:c.reputation};
}
// Other systems may require a named credential without owning professional advancement.
export function validateCredential(s,r){
 if(!rec(r)||!id(r.profession)||!id(r.qualification)||!own(s.economy?.professions,r.profession)||!s.economy.professions[r.profession].qualifications.includes(r.qualification))throw Error('invalid credential requirement');
}
export function hasCredential(a,r){return own(a.career,r.profession)&&a.career[r.profession].qualifications.includes(r.qualification);}
export function careerView(s,actorId){
 if(!own(s.economy?.balances,actorId))return {};
 const career=Object.entries(s.actors[actorId].career??{}).map(([profession,c])=>{const levels=s.economy.professions[profession].levels;const index=levels.findLastIndex(l=>l.cp<=c.cp);return {profession,cp:c.cp,level:index+1,title:levels[index].title,nextCP:levels[index+1]?.cp??null,skills:[...c.skills],qualifications:[...c.qualifications],reputation:c.reputation};});
 return {coins:s.economy.balances[actorId],career};
}
