import {db,base,owner,reply} from '../_lib/purchases.js';
import {stripeConfig} from '../_lib/stripe-config.js';
export async function onRequestPost({request,env:e}){
 if(request.headers.get('Origin')!==new URL(request.url).origin||!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||!await owner(request,e))return reply({error:'Owner access required.'},401);
 const stripe=stripeConfig(e);let stripeVerified=false;
 if(stripe){try{const r=await fetch('https://api.stripe.com/v1/account',{headers:{Authorization:'Bearer '+stripe.key}});stripeVerified=r.ok}catch{}}
 return reply({stripeConfigured:!!stripe,stripeMode:stripe?(stripe.live?'live':'test'):'unconfigured',stripeAccountReachable:stripeVerified,webhookConfigured:!!stripe?.webhook,emailConfigured:!!(e.RESEND_API_KEY&&e.FROM_EMAIL),ownerEmailConfigured:!!e.NOTIFY_EMAIL,turnstileConfigured:!!(e.TURNSTILE_SECRET&&e.TURNSTILE_SITE_KEY)});
}
