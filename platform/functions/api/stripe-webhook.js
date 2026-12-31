import {db,base,mail,origin,uuid} from '../_lib/purchases.js';
import {onRequestPost as developmentWebhook} from './development-webhook.js';
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function equal(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
export async function onRequestPost(context){
 const {request,env}=context;
 // Routing hints are untrusted. Each destination independently verifies the
 // original raw body and Stripe signature before performing any operation.
 let event;try{event=await request.clone().json()}catch{return new Response('Invalid payload',{status:400})}
 const object=event?.data?.object, metadata=object?.metadata||{};
 const development=Boolean(metadata.discovery_id||metadata.development_payment_id||metadata.maintenance_id)||
  ['customer.subscription.updated','customer.subscription.deleted','invoice.payment_failed','invoice.paid','charge.refunded','charge.dispute.created','charge.dispute.closed'].includes(event?.type);
 if(development){
  const signingSecret=env.STRIPE_WEBHOOK_SECRET;
  if(!signingSecret)return new Response('Unavailable',{status:503});
  return developmentWebhook({...context,env:{...env,DEVELOPMENT_STRIPE_WEBHOOK_SECRET:signingSecret}});
 }
 return purchaseWebhook(context);
}
async function purchaseWebhook({request,env}){
 if(!env.STRIPE_WEBHOOK_SECRET||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY)return new Response('Unavailable',{status:503});
 const sig=request.headers.get('Stripe-Signature')||'',parts=sig.split(',').map(x=>x.split('=')),t=parts.find(x=>x[0]==='t')?.[1];
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return new Response('Invalid signature',{status:400});
 const raw=await request.text(),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(t+'.'+raw)));
 if(!parts.some(([k,v])=>k==='v1'&&v&&equal(v,expected)))return new Response('Invalid signature',{status:400});
 try{
  const event=JSON.parse(raw);if(Boolean(event.livemode)!==Boolean(env.STRIPE_LIVE_ENABLED==='true')||!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return new Response('Ignored');
  const s=event.data.object,purchase=s.metadata?.purchase_id;
  if(purchase){
   if(!uuid.test(purchase)||s.payment_status!=='paid'||s.currency!=='usd'||!Number.isSafeInteger(s.amount_total))return new Response('Ignored');
   const h=db(env),b=base(env);
   const f=await fetch(b+'rpc/fulfill_purchase',{method:'POST',headers:h,body:JSON.stringify({p_id:purchase,p_session:s.id,p_amount:s.amount_total,p_subscription:typeof s.subscription==='string'?s.subscription:null})});
   if(!f.ok)return new Response('Database unavailable',{status:503});
   if(!(await f.json()))return new Response('Order mismatch',{status:400});
   const r=await fetch(b+'purchase_orders?id=eq.'+purchase,{headers:h});
   if(!r.ok)return new Response('Database unavailable',{status:503});
   const [o]=await r.json();if(!o)return new Response('Order missing',{status:503});
   if(!o.onboarding_sent_at){
    const initial=['Package','Proposal'].includes(o.kind);
    const message=initial?'Payment received. Your project has been created. Complete your business questionnaire and view onboarding instructions here: '+origin+'/purchase/?token='+o.access_token:'Payment received for '+o.title+'. Your Stripe receipt is available from your payment confirmation.';
    const sent=await mail(env,o.email,initial?'Mintfluences payment confirmed and onboarding':'Mintfluences payment confirmation',message,'purchase-paid-'+purchase);
    if(!sent)return new Response('Email unavailable',{status:503});
    const mark=await fetch(b+'purchase_orders?id=eq.'+purchase,{method:'PATCH',headers:h,body:JSON.stringify({onboarding_sent_at:new Date().toISOString()})});
    if(!mark.ok)return new Response('Database unavailable',{status:503});
   }
   return new Response('OK');
  }
  const after=s.metadata?.after_hours_id;
  if(after){
   if(s.payment_status!=='paid'||s.currency!=='usd'||s.amount_total!==10000||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(after))return new Response('Ignored');
   const headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'};
   const r=await fetch(env.SUPABASE_URL+'/rest/v1/after_hours_requests?id=eq.'+after+'&stripe_session_id=eq.'+encodeURIComponent(s.id)+'&fee_cents=eq.10000',{method:'PATCH',headers,body:JSON.stringify({payment_status:'Paid',status:'Confirmed'})});
   if(!r.ok)return new Response('Database unavailable',{status:503});
   const [item]=await r.json();if(!item)return new Response('Ignored');
   if(!env.RESEND_API_KEY||!env.FROM_EMAIL)return new Response('Email unavailable',{status:503});
   const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'consultation-confirmed-'+after},body:JSON.stringify({from:env.FROM_EMAIL,to:[item.email],subject:'Your Mintfluences appointment is confirmed',text:'Payment received. Your consultation is confirmed for '+new Date(item.preferred_at).toLocaleString('en-US',{timeZone:'America/Chicago'})+' Central.'})});
   return new Response(mail.ok?'OK':'Email unavailable',{status:mail.ok?200:503});
  }
  const id=s.metadata?.request_id;if(s.payment_status!=='paid'||s.currency!=='usd'||!Number.isSafeInteger(s.amount_total)||!/^[0-9a-f-]{36}$/i.test(id))return new Response('Ignored');
  const headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'};
  // Conditional update makes retries safe; amount and currency must match the stored quote.
  const r=await fetch(env.SUPABASE_URL+'/rest/v1/payment_requests?id=eq.'+id+'&amount_cents=eq.'+Number(s.amount_total)+'&status=eq.Pending',{method:'PATCH',headers,body:JSON.stringify({status:'Paid',stripe_session_id:s.id})});
  return new Response(r.ok?'OK':'Database unavailable',{status:r.ok?200:503});
 }catch{return new Response('Invalid event',{status:400})}
}

