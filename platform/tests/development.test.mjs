import test from 'node:test';import assert from 'node:assert/strict';
import {developmentPlans,priceFor,installments} from '../operations.js';
import {quoteTotal} from '../functions/_lib/operations.js';
import {stripeConfig} from '../functions/_lib/stripe-config.js';
test('launch, standard and nonstacking eligibility',()=>{
 assert.equal(developmentPlans.length,14);
 assert.equal(priceFor('landing',{launch:true},4).cents,39900);
 assert.equal(priceFor('landing',{launch:true},5).cents,49900);
 assert.equal(priceFor('essential',{launch:true,referral:true,discount_bps:1000,loyalty:true},0).cents,74900);
 assert.equal(priceFor('premium',{referral:true,loyalty:true},5).cents,212415);
});
test('credits and installment rounding',()=>{
 const q=quoteTotal({packageId:'landing',items:[{name:'Page',cents:7500,quantity:2}],strategyEligible:true,schedule:[40,30,30]},{launch:true,strategy_credit:true},0);
 assert.equal(q.total,52400);assert.equal(q.credit,2500);
 assert.equal(installments(q.total,0,q.schedule).reduce((a,b)=>a+b),q.total);
 assert.throws(()=>installments(100,0,[50,40]));
 assert.throws(()=>quoteTotal({packageId:'landing',items:[{name:'X',cents:-1,quantity:1}]},{},0));
});
test('Stripe mode requires matching keys and webhook',()=>{
 assert.equal(stripeConfig({}),null);
 assert.equal(stripeConfig({DEVELOPMENT_STRIPE_MODE:'test',STRIPE_TEST_ENABLED:'true',STRIPE_TEST_SECRET:'sk_test_example',STRIPE_TEST_WEBHOOK_SECRET:'whsec_example'}).live,false);
});

