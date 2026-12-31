import test from 'node:test';import assert from 'node:assert/strict';
import {onRequestPost as webhook} from '../functions/api/development-webhook.js';
import {onRequestPost as payment} from '../functions/api/development-payment.js';
import {onRequestPost as discovery} from '../functions/api/discovery.js';
test('webhook rejects unsigned and stale events',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_KEY:'test',DEVELOPMENT_STRIPE_MODE:'test',STRIPE_TEST_ENABLED:'true',STRIPE_TEST_SECRET:'sk_test_example',STRIPE_TEST_WEBHOOK_SECRET:'whsec_example'};
 for(const sig of ['', 't=1,v1=bad']){const r=await webhook({env,request:new Request('https://www.mintfluences.com/api/development-webhook',{method:'POST',headers:{'Stripe-Signature':sig},body:'{}'})});assert.equal(r.status,400)}
});
test('payment and booking reject cross-origin requests',async()=>{
 for(const fn of [payment,discovery]){const r=await fn({env:{SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_KEY:'test'},request:new Request('https://www.mintfluences.com/api/test',{method:'POST',headers:{Origin:'https://attacker.example'},body:'{}'})});assert.equal(r.status,403)}
});
