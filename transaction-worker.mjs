import {readFileSync} from 'node:fs';
import {lockedTransaction} from './engine.mjs';
const {q,principal}=JSON.parse(readFileSync(0,'utf8'));
console.log(JSON.stringify(lockedTransaction(process.argv[2],q,principal)));
