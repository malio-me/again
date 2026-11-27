import {decode,digest} from './cloud-adapter.mjs';
import {resolve,nextNpcTurn,worldView} from './engine.mjs';
// Stateless transport boundary. Only the trusted orchestrator supplies snapshots.
export function prepare(snapshot,q,principal){
 if(typeof snapshot.revision!=='string'||!snapshot.revision)throw Error('missing provider revision');
 const s=decode(snapshot.text,q.campaignId),out=resolve(s,q,principal);
 if(out.state===s)return {kind:'result',result:out.result};
 return {kind:'write',revision:snapshot.revision,before:snapshot.text.replace(/^\uFEFF/,'').trimEnd(),after:JSON.stringify(out.state),digest:digest(out.state)};
}
export function reconcile(snapshot,q,principal){
 const s=decode(snapshot.text,q.campaignId);
 // Never call resolver for an absent request: no speculative second roll.
 if(!Object.hasOwn(s.history,q.requestId))throw Error('commit unconfirmed');
 const out=resolve(s,q,principal);
 if(out.state!==s||out.result.status!=='committed')throw Error('commit unconfirmed');
 return out.result;
}

// Read-only scheduling query; callers submit the returned request via prepare.
export function schedule(snapshot,campaignId,principal){return nextNpcTurn(decode(snapshot.text,campaignId),principal);}

export function inspectWorld(snapshot,campaignId,principal,actorId){return worldView(decode(snapshot.text,campaignId),principal,actorId);}
