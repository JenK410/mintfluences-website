import test from 'node:test';import assert from 'node:assert/strict';
import {minimumPrice,remainingRevisions} from '../launch-rules.js';
test('profit floor accounts for costs and processing margin',()=>{
 assert.equal(minimumPrice({base:39900,hours:10,laborCents:3000,expenses:10000,feeBps:300,marginBps:2000}),51949);
 assert.throws(()=>minimumPrice({base:100,marginBps:10000}));
 assert.equal(remainingRevisions(2,3),0);
});
