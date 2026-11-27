import {createHash} from 'node:crypto';
import {validate,resolve} from './engine.mjs';
export function decode(text,id){const s=JSON.parse(text.replace(/^\uFEFF/,''));validate(s);if(s.campaignId!==id)throw Error('campaign mismatch');return s;}
export const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
// Provider read must return text and revision from the same snapshot.
// Provider replace must enforce requiredRevisionId and exactly one replacement.
export async function execute(provider,q,principal){
 const snap=await provider.read();const s=decode(snap.text,q.campaignId);if(!snap.revision)throw Error('missing provider revision');
 const out=resolve(s,q,principal);if(out.state===s)return out.result;
 try{await provider.replace(snap.revision,JSON.stringify(s),JSON.stringify(out.state));}catch{/* uncertain acknowledgment: reconcile, never reroll */}
 const latest=decode((await provider.read()).text,q.campaignId);
 if(!Object.hasOwn(latest.history,q.requestId))throw Error('commit unconfirmed; retain request and reconcile');
 const replay=resolve(latest,q,principal);
 if(replay.state===latest&&replay.result.status==='committed')return replay.result;
 throw Error('commit unconfirmed; retain request and reconcile');
}
