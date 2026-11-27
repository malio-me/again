import {test} from 'node:test';import assert from 'node:assert/strict';import {fixture} from './engine.mjs';import {execute,decode,digest} from './cloud-adapter.mjs';
const q={requestId:'one',campaignId:'alpha',expectedRevision:0,actorId:'a',intent:'practice',targetId:'stone',rulesVersion:'b02b'};
function provider(mode){let s=fixture('alpha'),rev=0;return {read:async()=>({text:JSON.stringify(s),revision:String(rev)}),replace:async(r,b,a)=>{if(r!==String(rev)||b!==JSON.stringify(s)||mode==='before')throw Error('conflict');s=JSON.parse(a);rev++;if(mode==='after')throw Error('lost acknowledgment');}}}
test('commit and replay',async()=>{const p=provider();const a=await execute(p,q,'player');const h=digest(decode((await p.read()).text,'alpha'));assert.deepEqual(await execute(p,q,'player'),a);assert.equal(digest(decode((await p.read()).text,'alpha')),h);});
test('lost acknowledgment after commit',async()=>{const p=provider('after');assert.equal((await execute(p,q,'player')).status,'committed');assert.equal(decode((await p.read()).text,'alpha').actors.a.mana,90);});
test('failed write before commit',async()=>{const p=provider('before');await assert.rejects(execute(p,q,'player'),/unconfirmed/);assert.equal(decode((await p.read()).text,'alpha').revision,0);});
test('scope mismatch',()=>assert.throws(()=>decode(JSON.stringify(fixture('beta')),'alpha')));
