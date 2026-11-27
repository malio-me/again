import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resolve as rawResolve,transact as rawTransact,view as rawView} from './engine.mjs';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const resolve=(s,q)=>rawResolve(s,q,'player'),transact=(p,q)=>rawTransact(p,q,'player'),view=(s,a)=>rawView(s,a,'player');
const q={requestId:'one',campaignId:'disposable',expectedRevision:0,actorId:'a',intent:'practice',targetId:'stone',rulesVersion:'b02b'};
test('commit costs time and mana once',()=>{const s=fixture(),o=resolve(s,q);assert.equal(o.result.status,'committed');assert.equal(o.state.revision,1);assert.equal(o.state.time,6);assert.equal(o.state.actors.a.mana,90);assert.equal(s.revision,0);assert.equal(o.state.targets.stone.progress,Number(o.result.success));});
test('replay and conflict',()=>{const o=resolve(fixture(),q);assert.deepEqual(resolve(o.state,q),o);assert.equal(resolve(o.state,{...q,targetId:'other'}).result.reason,'conflict');});
test('stale revision',()=>{const o=resolve(fixture(),q);assert.equal(resolve(o.state,{...q,requestId:'two'}).result.reason,'revision');});
test('infeasible and insufficient resource do not mutate',()=>{for(const [key,value,reason] of [['location','elsewhere','access'],['mana',0,'resource']]){const s=fixture();s.actors.a[key]=value;const before=JSON.stringify(s);const o=resolve(s,q);assert.equal(o.result.reason,reason);assert.equal(JSON.stringify(s),before);assert.equal(o.state,s);}});
test('campaign isolation',()=>assert.equal(resolve(fixture('other'),q).result.reason,'scope'));
test('knowledge safe read and RNG unchanged',()=>{const s=fixture(),before=JSON.stringify(s);assert.equal(JSON.stringify(view(s,'a')).includes('hidden'),false);assert.equal(JSON.stringify(s),before);assert.throws(()=>view(s,'other'));});
test('persist reload replay with abandoned temporary file',()=>{const d=mkdtempSync(join(tmpdir(),'elyndra-'));try{const p=join(d,'save.json');writeFileSync(p,JSON.stringify(fixture()));const r=transact(p,q),before=readFileSync(p,'utf8');assert.deepEqual(transact(p,q),r);assert.equal(readFileSync(p,'utf8'),before);writeFileSync(p+'.tmp','interrupted');assert.deepEqual(transact(p,q),r);assert.equal(readFileSync(p,'utf8'),before);}finally{rmSync(d,{recursive:true,force:true});}});
test('registered second actor and target',()=>{const s=fixture();s.actors.b=structuredClone(s.actors.a);s.targets.other=structuredClone(s.targets.stone);const o=resolve(s,{...q,actorId:'b',targetId:'other'});assert.equal(o.result.status,'committed');assert.equal(o.state.actors.a.mana,100);assert.equal(o.state.actors.b.mana,90);});
test('invalid save and request',()=>{const s=fixture();s.actors.a.mana=-1;assert.throws(()=>resolve(s,q),/invalid actor/);assert.equal(resolve(fixture(),{...q,expectedRevision:-1}).result.reason,'request');});
test('failed uncertain action still spends once',()=>{const s=fixture();s.actors.a.attribute=0;s.actors.a.proficiency=0;const o=resolve(s,q);assert.equal(o.result.success,false);assert.equal(o.state.actors.a.mana,90);assert.deepEqual(resolve(o.state,q),o);});

test('authorization before replay and private projection',()=>{const s=fixture();s.actors.b={...structuredClone(s.actors.a),controller:'other',knowledge:['private']};assert.equal(rawResolve(s,{...q,actorId:'b'},'player').result.reason,'unauthorized');assert.equal(rawResolve(s,q).result.reason,'unauthorized');const o=resolve(s,q);assert.equal(rawResolve(o.state,q,'other').result.reason,'unauthorized');assert.throws(()=>rawView(s,'b','player'));assert.deepEqual(rawView(s,'b','other').knowledge,['private']);});
test('old schema rejected without migration',()=>{const s=fixture();s.schema=1;assert.throws(()=>resolve(s,q),/invalid save/);});

import {spawn} from 'node:child_process';
import {once} from 'node:events';
test('concurrent workers commit at most once',async()=>{const d=mkdtempSync(join(tmpdir(),'elyndra-'));try{const p=join(d,'save.json');writeFileSync(p,JSON.stringify(fixture()));const jobs=Array.from({length:8},()=>spawn('flock',['-n',p+'.guard',process.execPath,new URL('./transaction-worker.mjs',import.meta.url).pathname,p],{stdio:['pipe','ignore','ignore']}));const waits=jobs.map(j=>once(j,'exit'));jobs.forEach(j=>{j.stdin.on('error',e=>{if(e.code!=='EPIPE')throw e});j.stdin.end(JSON.stringify({q,principal:'player'}))});const results=await Promise.all(waits);assert.ok(results.some(([code])=>code===0));const s=JSON.parse(readFileSync(p));assert.equal(s.revision,1);assert.equal(s.actors.a.mana,90);assert.equal(s.time,6);}finally{rmSync(d,{recursive:true,force:true});}});
test('kernel lock released after killed holder',async()=>{const d=mkdtempSync(join(tmpdir(),'elyndra-'));try{const p=join(d,'save.json');writeFileSync(p,JSON.stringify(fixture()));const j=spawn('flock',['-F',p+'.guard','node','-e',"console.log('ready');setInterval(()=>{},1000)"]);await once(j.stdout,'data');assert.throws(()=>transact(p,q),{code:'EEXIST'});const done=once(j,'exit');j.kill('SIGKILL');await done;assert.equal(transact(p,q).status,'committed');}finally{rmSync(d,{recursive:true,force:true});}});
