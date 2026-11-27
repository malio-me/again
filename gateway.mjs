// Trusted local CLI; never expose directly as a public endpoint.
import {readFileSync, realpathSync, lstatSync} from 'node:fs';
import {join} from 'node:path';
import {transact,view,validate,nextNpcTurn,worldView} from './engine.mjs';
const [root,principal]=process.argv.slice(2);
const q=JSON.parse(readFileSync(0,'utf8'));
if(!root||!principal||!q||typeof q.campaignId!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(q.campaignId)) throw Error('invalid gateway scope');
const path=join(realpathSync(root),q.campaignId+'.json');
if(!lstatSync(path).isFile()) throw Error('not a regular save');
const s=JSON.parse(readFileSync(path,'utf8'));validate(s);
if(s.campaignId!==q.campaignId) throw Error('campaign mismatch');
const result=q.intent==='world-view'?worldView(s,principal,q.actorId):q.intent==='next-npc'?nextNpcTurn(s,principal):q.intent==='view'?view(s,q.actorId,principal):transact(path,q,principal);
console.log(JSON.stringify(result));
