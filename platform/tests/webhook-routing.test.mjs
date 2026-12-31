import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {onRequestPost} from '../functions/api/stripe-webhook.js';
import {stripeConfig} from '../functions/_lib/stripe-config.js';

const env={STRIPE_LIVE_ENABLED:'true',STRIPE_LIVE_SECRET:'sk_live_example',STRIPE_WEBHOOK_SECRET:'whsec_example',SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_KEY:'example'};
function request(event,secret='whsec_example'){
 const body=JSON.stringify(event),t=String(Math.floor(Date.now()/1000));
 const v=createHmac('sha256',secret).update(t+'.'+body).digest('hex');
 return new Request('https://www.mintfluences.com/api/stripe-webhook',{method:'POST',headers:{'Stripe-Signature':`t=${t},v1=${v}`},body});
}
test('shared live endpoint rejects forged development events',async()=>{
 const event={type:'checkout.session.completed',livemode:true,data:{object:{metadata:{discovery_id:'example'}}}};
 assert.equal((await onRequestPost({env,request:request(event,'wrong')})).status,400);
});
test('shared live endpoint routes development events to their verifier',async()=>{
 const event={type:'checkout.session.completed',livemode:false,data:{object:{metadata:{discovery_id:'example'}}}};
 assert.equal((await onRequestPost({env,request:request(event)})).status,200);
});
test('live configuration accepts the endpoint signing secret binding',()=>{
 assert.equal(stripeConfig(env).webhook,'whsec_example');
 assert.equal(stripeConfig({...env,STRIPE_WEBHOOK_SECRET:''}),null);
});

