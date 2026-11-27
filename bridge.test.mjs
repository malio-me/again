import {test} from 'node:test';import assert from 'node:assert/strict';import {fixture} from './engine.mjs';import {prepare,reconcile} from './bridge.mjs';
const q={requestId:'one',campaignId:'alpha',expectedRevision:0,actorId:'a',intent:'practice',targetId:'stone',rulesVersion:'b02b'};
const snap={revision:'provider0',text:JSON.stringify(fixture('alpha'))};
test('transport prepare and reconcile',()=>{const p=prepare(snap,q,'player');assert.equal(p.kind,'write');assert.equal(p.revision,'provider0');assert.equal(reconcile({text:p.after},q,'player').roll,13);assert.equal(prepare({revision:'provider1',text:p.after},q,'player').kind,'result');});
test('absent commit fails closed',()=>assert.throws(()=>reconcile(snap,q,'player'),/unconfirmed/));
test('wrong principal and conflicting replay fail closed',()=>{const p=prepare(snap,q,'player');assert.throws(()=>reconcile({text:p.after},q,'other'));assert.throws(()=>reconcile({text:p.after},{...q,targetId:'other'},'player'));});
