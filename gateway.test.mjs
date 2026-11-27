import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fixture} from './engine.mjs';
test('gateway separate processes, campaign isolation and backup restoration',()=>{const d=mkdtempSync(join(tmpdir(),'elyndra-gateway-'));try{for(const id of ['alpha','beta'])writeFileSync(join(d,id+'.json'),JSON.stringify(fixture(id)),{mode:0o600});const call=(q,principal='player')=>spawnSync(process.execPath,[new URL('./gateway.mjs',import.meta.url).pathname,d,principal],{input:JSON.stringify(q),encoding:'utf8'});const q={requestId:'one',campaignId:'alpha',expectedRevision:0,actorId:'a',intent:'practice',targetId:'stone',rulesVersion:'b02b'};const b=readFileSync(join(d,'beta.json'),'utf8');const first=call(q);assert.equal(first.status,0,first.stderr);assert.equal(JSON.parse(first.stdout).status,'committed');assert.equal(readFileSync(join(d,'beta.json'),'utf8'),b);copyFileSync(join(d,'alpha.json'),join(d,'backup.json'));rmSync(join(d,'alpha.json'));copyFileSync(join(d,'backup.json'),join(d,'alpha.json'));assert.deepEqual(JSON.parse(call(q).stdout),JSON.parse(first.stdout));assert.equal(JSON.parse(call(q,'other').stdout).reason,'unauthorized');assert.notEqual(call({...q,campaignId:'../alpha'}).status,0);assert.equal(JSON.parse(call({campaignId:'alpha',actorId:'a',intent:'view'}).stdout).mana,90);}finally{rmSync(d,{recursive:true,force:true});}});
