export function stripeConfig(e){
 if(e.DEVELOPMENT_STRIPE_MODE==='test'&&e.STRIPE_TEST_ENABLED==='true'&&/^sk_test_/.test(e.STRIPE_TEST_SECRET||'')&&e.STRIPE_TEST_WEBHOOK_SECRET)return {key:e.STRIPE_TEST_SECRET,webhook:e.STRIPE_TEST_WEBHOOK_SECRET,live:false};
 const liveWebhook=e.DEVELOPMENT_STRIPE_WEBHOOK_SECRET||e.STRIPE_WEBHOOK_SECRET;
 if(e.DEVELOPMENT_STRIPE_MODE!=='test'&&e.STRIPE_LIVE_ENABLED==='true'&&/^(sk|rk)_live_/.test(e.STRIPE_LIVE_SECRET||'')&&liveWebhook)return {key:e.STRIPE_LIVE_SECRET,webhook:liveWebhook,live:true};
 return null;
}

