import {stripeConfig} from '../_lib/stripe-config.js';
import {db,base,reply,origin} from '../_lib/purchases.js';
import {brandedMail} from '../_lib/operations.js';
export async function onRequestPost({request,env:e}){
 const stripe=stripeConfig(e);if(!stripe||!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY)return new Response('Unavailable',{status:503});
 const sig=(request.headers.get('Stripe-Signature')||'').split(',').map(x=>x.split('=')),t=sig.find(x=>x[0]==='t')?.[1];
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return new Response('Invalid signature',{status:400});
 const raw=await request.text(),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(stripe.webhook),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const hash=[...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(t+'.'+raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const equal=a=>{if(!a||a.length!==hash.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^hash.charCodeAt(i);return n===0};
 if(!sig.some(([k,v])=>k==='v1'&&equal(v)))return new Response('Invalid signature',{status:400});
 try{
  const event=JSON.parse(raw);if(Boolean(event.livemode)!==stripe.live)return new Response('Ignored');
  if(['customer.subscription.updated','customer.subscription.deleted','invoice.payment_failed','invoice.paid'].includes(event.type)){
   const obj=event.data.object,h=db(e),b=base(e),sub=event.type.startsWith('customer.')?obj.id:obj.subscription||obj.parent?.subscription_details?.subscription;
   if(typeof sub!=='string')return new Response('Ignored');const rows=await fetch(b+'development_maintenance?stripe_subscription=eq.'+encodeURIComponent(sub),{headers:h});if(!rows.ok)throw Error();const [m]=await rows.json();if(!m)return new Response('Ignored');
   const status=event.type==='customer.subscription.deleted'?'Cancelled':event.type==='invoice.payment_failed'?'Payment failed':event.type==='customer.subscription.updated'?(obj.status==='active'?'Active':obj.status):'Active';
   const renewal=obj.current_period_end||obj.lines?.data?.[0]?.period?.end;const r=await fetch(b+'development_maintenance?id=eq.'+m.id,{method:'PATCH',headers:h,body:JSON.stringify({status,...(renewal?{renewal_at:new Date(renewal*1000).toISOString()}:{})})});if(!r.ok)throw Error();
   if(event.type==='invoice.payment_failed'){const q=await fetch(b+'client_projects?id=eq.'+m.project_id+'&select=client_user_id',{headers:h});const [p]=q.ok?await q.json():[];if(p)await brandedMail(e,e.NOTIFY_EMAIL,'Maintenance payment failed','Project '+m.project_id+' requires billing review.','maintenance-failure-'+obj.id)}return new Response('OK');
  }
  if(['charge.refunded','charge.dispute.created','charge.dispute.closed'].includes(event.type)){
   const obj=event.data.object,h=db(e),b=base(e);let intent=obj.payment_intent;
   if(!intent&&obj.charge&&typeof obj.charge==='string'){const charge=await fetch('https://api.stripe.com/v1/charges/'+encodeURIComponent(obj.charge),{headers:{Authorization:'Bearer '+stripe.key}});if(!charge.ok)throw Error();intent=(await charge.json()).payment_intent}
   if(typeof intent!=='string')return new Response('Ignored');
   const rows=await getPayments(b,h,intent);if(!rows.length)return new Response('Ignored');
   for(const p of rows){const update=event.type==='charge.refunded'?{refund_cents:Number(obj.amount_refunded)||0}:{dispute_status:obj.status||'open'};
    const r=await fetch(b+'development_payments?id=eq.'+p.id,{method:'PATCH',headers:h,body:JSON.stringify(update)});if(!r.ok)throw Error()}
   return new Response('OK');
  }
  if(event.type==='checkout.session.expired'){
   const session=event.data.object,h=db(e),b=base(e);
   if(session.metadata?.discovery_id){await fetch(b+'discovery_bookings?id=eq.'+encodeURIComponent(session.metadata.discovery_id)+'&status=eq.Pending&stripe_session=eq.'+encodeURIComponent(session.id),{method:'PATCH',headers:h,body:JSON.stringify({status:'Expired'})})}
   if(session.metadata?.development_payment_id){await fetch(b+'development_payments?id=eq.'+encodeURIComponent(session.metadata.development_payment_id)+'&status=eq.Requested&stripe_session=eq.'+encodeURIComponent(session.id),{method:'PATCH',headers:h,body:JSON.stringify({status:'Expired'})})}
   return new Response('OK');
  }
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return new Response('Ignored');
  const s=event.data.object;if(s.payment_status!=='paid'||s.currency!=='usd')return new Response('Ignored');
  const h=db(e),b=base(e),get=async p=>{const r=await fetch(b+p,{headers:h});if(!r.ok)throw Error();return r.json()};
  if(s.metadata?.maintenance_id&&s.mode==='subscription'){
   const id=s.metadata.maintenance_id,[m]=await get('development_maintenance?id=eq.'+encodeURIComponent(id));
   if(!m||m.stripe_session!==s.id||Number(m.monthly_cents)!==s.amount_total||!m.consent_at)return new Response('Mismatch',{status:400});
   const r=await fetch(b+'development_maintenance?id=eq.'+m.id,{method:'PATCH',headers:h,body:JSON.stringify({status:'Active',stripe_subscription:s.subscription})});if(!r.ok)throw Error();return new Response('OK');
  }
  if(s.metadata?.discovery_id&&s.amount_total===2500){
   const [booking]=await get('discovery_bookings?id=eq.'+encodeURIComponent(s.metadata.discovery_id));
   if(!booking||booking.stripe_session!==s.id||!['Pending','Confirmed'].includes(booking.status))return new Response('Mismatch',{status:400});
   const r=await fetch(b+'discovery_bookings?id=eq.'+booking.id,{method:'PATCH',headers:h,body:JSON.stringify({status:'Confirmed',paid_at:new Date().toISOString()})});if(!r.ok)throw Error();
   await brandedMail(e,e.NOTIFY_EMAIL,'Paid consultation confirmed','Booking '+booking.id,'owner-strategy-'+booking.id);
   if(!await brandedMail(e,booking.email,'Extended discovery consultation confirmed','Payment received. Scheduled for '+booking.starts_at+'. Manage: '+origin+'/booking/?token='+booking.token,'strategy-confirm-'+booking.id))throw Error();
   return new Response('OK');
  }
  if(s.metadata?.development_payment_id){
   const [p]=await get('development_payments?id=eq.'+encodeURIComponent(s.metadata.development_payment_id));
   if(!p||p.stripe_session!==s.id||Number(p.amount_cents)!==s.amount_total)return new Response('Mismatch',{status:400});
   const r=await fetch(b+'rpc/confirm_development_payment',{method:'POST',headers:h,body:JSON.stringify({p_id:p.id,p_session:s.id,p_amount:s.amount_total,p_ref:typeof s.payment_intent==='string'?s.payment_intent:s.id})});
   if(!r.ok||!(await r.json()))throw Error();
   const [q]=await get('development_quotes?id=eq.'+p.quote_id);
   const body=['Paid invoice '+p.invoice_number,'Mintfluences · CustomerService@mintfluences.com','Client: '+q.client_name+' / '+q.business,'Project: '+q.scope,'Amount paid: $'+(p.amount_cents/100).toFixed(2),'Project total: $'+(q.total_cents/100).toFixed(2),'Credit: $'+(q.credit_cents/100).toFixed(2),'Payment date: '+new Date().toISOString().slice(0,10),'Transaction: '+(s.payment_intent||s.id),'Status: Paid','Download invoice: '+origin+'/api/development-invoice?token='+q.token+'&payment='+p.id].join('\n');
   if(!await brandedMail(e,q.email,'Paid invoice and receipt '+p.invoice_number,body,'paid-invoice-'+p.id))throw Error();
   return new Response('OK');
  }
  return new Response('Ignored');
 }catch{return new Response('Processing unavailable',{status:503})}
}

async function getPayments(b,h,intent){const r=await fetch(b+'development_payments?transaction_ref=eq.'+encodeURIComponent(intent),{headers:h});if(!r.ok)throw Error();return r.json()}
