import test from 'node:test';import assert from 'node:assert/strict';
import {developmentPlans,priceFor,installments} from '../operations.js';
import {calculateEstimate} from '../quote-calculator.js';
test('approved catalog and schedules',()=>{
 assert.equal(developmentPlans.length,14);
 assert.equal(priceFor('third-party-booking',{referral:true},0).cents,149900);
 assert.equal(priceFor('custom-app',{loyalty:true},0).cents,149900);
 assert.deepEqual(installments(142400,0,[50,50]),[71200,71200]);
 assert.deepEqual(installments(142400,0,[40,30,30]),[56960,42720,42720]);
 assert.equal(installments(101,0,[40,30,30]).reduce((a,b)=>a+b),101);
});
test('internal adjustments exclude expenses',()=>{
 const q=calculateEstimate(10000,[{cents:1000,quantity:2},{cents:5000,quantity:1,expense:true}],15,25);
 assert.equal(q.complexityCents,1800);assert.equal(q.rushCents,3450);assert.equal(q.total,22250);
});
