import {demonstrated} from './development-challenge.mjs';
// Candidate native practice law. Numerical calibration is provisional, not canon.
// Only explicitly configured native targets activate this law; legacy practice is unchanged.
const grades=Object.freeze({F:1,E:1,D:2,C:2,B:3,A:3,S:4,SS:5});
const label=x=>typeof x==='string'&&x.trim().length>0;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
export function validateNativeTarget(t){
 const p=t.nativePractice;
 if(!p||p.law!=='guided-practice-v1'||!label(p.discipline)||!label(p.capability)||!uint(p.minimumCP)||!uint(p.baseCP)||p.baseCP===0||p.baseCP>100|| (p.requiredConstitution!==undefined&&!label(p.requiredConstitution)))throw Error('invalid native practice');
 if(p.requiredCapability!==undefined&&!label(p.requiredCapability))throw Error('invalid practice prerequisite');
 if(p.rewardLimit!==undefined&&(!uint(p.rewardLimit)||p.rewardLimit===0))throw Error('invalid practice reward limit');
}
export function validateCompetence(l){
 if(!Array.isArray(l.competence))throw Error('invalid competence');
 const seen=new Set();for(const c of l.competence){if(!c||!label(c.discipline)||!label(c.capability)||!uint(c.cp))throw Error('invalid competence');const k=JSON.stringify([c.discipline,c.capability]);if(seen.has(k))throw Error('duplicate competence');seen.add(k);}
}
const rewardKey=r=>JSON.stringify([r.targetId,r.law,r.discipline,r.capability]);
export function validatePracticeRewards(l){
 if(!Array.isArray(l.practiceRewards))throw Error('invalid practice rewards');
 const seen=new Set();for(const r of l.practiceRewards){if(!r||!label(r.targetId)||r.law!=='guided-practice-v1'||!label(r.discipline)||!label(r.capability)||!uint(r.count)||r.count===0)throw Error('invalid practice reward');const k=rewardKey(r);if(seen.has(k))throw Error('duplicate practice reward');seen.add(k);}
}
export function prepareNative(a,t,targetId){
 const p=t.nativePractice;if(!p)return null;
 const l=a.living;if(!l||l.health.hp===0)return {reason:'incapacitated'};
 const d=l.development;
 const current=l.competence?.find(c=>c.discipline===p.discipline&&c.capability===p.capability)?.cp??0;
 if(current<p.minimumCP||p.requiredCapability&&!demonstrated(l,p,p.requiredCapability))return {reason:'capability'};
 const reward=p.rewardLimit===undefined?null:{targetId,law:p.law,discipline:p.discipline,capability:p.capability};
 const count=reward?(l.practiceRewards?.find(r=>rewardKey(r)===rewardKey(reward))?.count??0):0;
 if(reward&&count>=p.rewardLimit)return {reason:'practice-exhausted'};
 if(p.requiredConstitution&&!d?.constitutions.some(c=>c.id===p.requiredConstitution&&c.nativeLaw===p.law&&c.expression==='expressed'))return {reason:'capability'};
 const profile=d?.potential.find(g=>g.disciplines.includes(p.discipline))?.profile;
 const gain=p.baseCP*(Object.hasOwn(grades,profile)?grades[profile]:1);
 if(current>Number.MAX_SAFE_INTEGER-gain)return {reason:'overflow'};
 return {discipline:p.discipline,capability:p.capability,gain,reward};
}
export function applyNative(a,plan){
 const cs=a.living.competence??=[];
 let c=cs.find(c=>c.discipline===plan.discipline&&c.capability===plan.capability);
 if(!c){c={discipline:plan.discipline,capability:plan.capability,cp:0};cs.push(c);}
 c.cp+=plan.gain;
 if(plan.reward){const rs=a.living.practiceRewards??=[];let r=rs.find(r=>rewardKey(r)===rewardKey(plan.reward));if(!r){r={...plan.reward,count:0};rs.push(r);}r.count++;}
 return {kind:'practice',discipline:plan.discipline,capability:plan.capability,cpDelta:plan.gain};
}
