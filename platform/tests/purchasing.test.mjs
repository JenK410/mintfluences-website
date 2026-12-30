import test from 'node:test';
import assert from 'node:assert/strict';
import {features,estimate,reviewOnly,scopeSelection} from '../features.js';
import {agreement,version} from '../agreement.js';
import {onRequestPost} from '../functions/api/purchases.js';
test('master prices and deposits',()=>{
 const prices={single:49900,standard:99900,professional:149900,premium:249900,luxury:349900,'booking-site':149900,'admin-site':399900,store:199900,'advanced-store':349900,commerce:499900,'bespoke-commerce':699900,app:499900,saas:749900};
 for(const [id,cents] of Object.entries(prices)){assert.equal(estimate([id]),cents);assert.equal(Math.ceil(cents/2),cents/2)}
 assert.equal(estimate(['single','page','copy']),72400);
 assert.equal(new Set(features.map(f=>f[0])).size,features.length);
 assert.ok(reviewOnly.has('app'));
});
test('agreement includes signature and project terms',()=>{assert.ok(version);for(const s of ['Two consolidated revision','No portion is refundable','Optional monthly maintenance','Electronic signature'])assert.ok(agreement.includes(s))});
test('fixed scopes allow checkout and custom work requires inquiry',()=>{
 assert.equal(scopeSelection(['standard','copy']).custom,false);
 assert.equal(scopeSelection(['single'],true).custom,true);
 assert.equal(scopeSelection(['store','quiz']).custom,true);
 assert.equal(scopeSelection(['single','standard']).custom,true);
 assert.equal(estimate(['advanced-store','accounts','inventory']),349900);
});
test('unconfigured purchase endpoint rejects requests',async()=>{const r=await onRequestPost({request:new Request('https://www.mintfluences.com/api/purchases',{method:'POST'}),env:{}});assert.equal(r.status,403)});
