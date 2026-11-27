// Narrative identity and civil calendars share the engine's existing state and clock.
const own=(o,k)=>!!o&&Object.hasOwn(o,k);
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,ks)=>rec(o)&&Object.keys(o).every(k=>ks.includes(k));
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const label=x=>typeof x==='string'&&x.trim().length>0&&x.length<=500;
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const names=x=>Array.isArray(x)&&x.length>0&&x.every(label)&&new Set(x).size===x.length;
const player=(s,a)=>own(s.actors,a)&&s.actors[a].living&&!s.actors[a].agency;
const known=(s,a,f)=>own(s.world?.facts,f)&&s.actors[a].knowledge.includes(f);
const profile=p=>only(p,['traits','speech','autonomy'])&&names(p.traits)&&label(p.speech)&&['manual','mundane'].includes(p.autonomy);
const daySeconds=86400;
function validCalendar(c){return only(c,['name','era','year','day','second','weekday','weekdays','months'])&&label(c.name)&&label(c.era)&&uint(c.year)&&uint(c.day)&&uint(c.second)&&c.second<daySeconds&&names(c.weekdays)&&uint(c.weekday)&&c.weekday<c.weekdays.length&&Array.isArray(c.months)&&c.months.length>0&&c.months.every(m=>only(m,['name','days','season'])&&label(m.name)&&uint(m.days)&&m.days>0&&m.days<=366&&label(m.season))&&new Set(c.months.map(m=>m.name)).size===c.months.length&&c.day<c.months.reduce((n,m)=>n+m.days,0);}
export function calendarDate(s,key='common',time=s.time){
 const c=own(s.calendars,key)?s.calendars[key]:null;if(!c)return null;
 const elapsed=BigInt(time)+BigInt(c.second),days=elapsed/86400n,second=Number(elapsed%86400n),yearDays=c.months.reduce((n,m)=>n+m.days,0),absolute=BigInt(c.day)+days;
 const y=BigInt(c.year)+absolute/BigInt(yearDays);let d=Number(absolute%BigInt(yearDays)),i=0;while(d>=c.months[i].days)d-=c.months[i++].days;
 return {calendar:key,name:c.name,era:c.era,year:y<=BigInt(Number.MAX_SAFE_INTEGER)?Number(y):y.toString(),month:c.months[i].name,day:d+1,weekday:c.weekdays[Number((BigInt(c.weekday)+days)%BigInt(c.weekdays.length))],season:c.months[i].season,hour:Math.floor(second/3600),minute:Math.floor(second/60)%60,second:second%60};
}
export function validateImmersion(s){
 if(s.calendars!==undefined&&(!rec(s.calendars)||!own(s.calendars,'common')))throw Error('invalid calendar registry');
 for(const [k,c] of Object.entries(s.calendars??{}))if(!id(k)||!validCalendar(c))throw Error('invalid calendar');
 for(const t of Object.values(s.targets))if(own(t,'calendarWindow')){const w=t.calendarWindow,c=own(s.calendars,w?.calendar)?s.calendars[w.calendar]:null;if(!only(w,['calendar','weekdays','months','start','end'])||!c||!uint(w.start)||!uint(w.end)||w.start>=w.end||w.end>daySeconds||w.weekdays!==undefined&&(!names(w.weekdays)||!w.weekdays.every(x=>c.weekdays.includes(x)))||w.months!==undefined&&(!names(w.months)||!w.months.every(x=>c.months.some(m=>m.name===x))))throw Error('invalid calendar window');}
 if(s.personas!==undefined&&!rec(s.personas))throw Error('invalid personas');
 for(const [a,p] of Object.entries(s.personas??{})){
  if(!player(s,a)||!only(p,['initial','current','historyFacts','reflections','revision'])||!profile(p.initial)||!profile(p.current)||!Array.isArray(p.historyFacts)||!p.historyFacts.every(f=>own(s.world?.facts,f))||new Set(p.historyFacts).size!==p.historyFacts.length||!uint(p.revision)||p.revision>s.revision||!Array.isArray(p.reflections))throw Error('invalid player persona');
  let prev=p.initial,r=p.revision;for(const e of p.reflections){if(!only(e,['fact','profile','revision'])||!known(s,a,e.fact)||!profile(e.profile)||!uint(e.revision)||e.revision<=r||e.revision>s.revision)throw Error('invalid reflection');prev=e.profile;r=e.revision;}
  if(JSON.stringify(prev)!==JSON.stringify(p.current))throw Error('invalid persona continuity');
 }
}
export function registerImmersion(s,inputs){
 if(own(inputs,'calendars')){const cs=s.calendars??={};for(const [k,c] of Object.entries(inputs.calendars)){if(!id(k)||own(cs,k)||!validCalendar(c))throw Error('invalid new calendar');cs[k]=structuredClone(c);}}
 if(own(inputs,'personas')){const ps=s.personas??={};for(const [a,p] of Object.entries(inputs.personas)){if(!player(s,a)||own(ps,a)||!only(p,['profile','historyFacts'])||!profile(p.profile)||!Array.isArray(p.historyFacts)||!p.historyFacts.every(f=>own(s.world?.facts,f)))throw Error('invalid new persona');ps[a]={initial:structuredClone(p.profile),current:structuredClone(p.profile),historyFacts:[...p.historyFacts],reflections:[],revision:s.revision};}}
}
export function calendarAllows(s,t,seconds){const w=t.calendarWindow;if(!w)return true;const d=calendarDate(s,w.calendar),now=d.hour*3600+d.minute*60+d.second;return (!w.weekdays||w.weekdays.includes(d.weekday))&&(!w.months||w.months.includes(d.month))&&now>=w.start&&now<w.end&&seconds<=w.end-now;}
// Reflection is a player-authorized narrative change, never a mechanical reward.
export function reflect(s,a,inputs){const p=s.personas?.[a];if(!p||!only(inputs,['fact','profile'])||!known(s,a,inputs.fact)||!profile(inputs.profile)||JSON.stringify(p.current)===JSON.stringify(inputs.profile))throw Error('invalid player reflection');p.current=structuredClone(inputs.profile);p.reflections.push({fact:inputs.fact,profile:structuredClone(p.current),revision:s.revision});return {persona:structuredClone(p.current)};}
export function immersionView(s,a){const date=calendarDate(s),p=s.personas?.[a];return {...(date?{date}:{}),...(p?{persona:{...structuredClone(p.current),history:p.historyFacts.filter(f=>known(s,a,f)).map(f=>({fact:f,text:s.world.facts[f].text})),reflections:structuredClone(p.reflections)}}:{})};}
