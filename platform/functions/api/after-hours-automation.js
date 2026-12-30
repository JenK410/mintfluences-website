// Invoked by a scheduled job. Never expose this endpoint without CRON_SECRET.
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
function equal(a,b){if(!a||!b||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
export async function onRequestPost({request,env:e}){
 if(!equal(request.headers.get('Authorization'),'Bearer '+(e.CRON_SECRET||''))||!e.CRON_SECRET)return reply({error:'Unauthorized'},401);
 if(e.STRIPE_LIVE_ENABLED!=='true'||!/^(sk|rk)_live_/.test(e.STRIPE_LIVE_SECRET||'')||!e.STRIPE_WEBHOOK_SECRET||!e.RESEND_API_KEY||!e.FROM_EMAIL||!e.SUPABASE_SERVICE_KEY||!e.SUPABASE_URL)return reply({error:'Automation is not configured.'},503);
 const base=e.SUPABASE_URL+'/rest/v1/after_hours_requests';
 const headers={apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'};
 try{
  const due=new Date(Date.now()-86400000).toISOString(),future=new Date().toISOString();
  const r=await fetch(base+'?status=eq.Pending&created_at=lte.'+due+'&preferred_at=gt.'+future+'&email_sent_at=is.null&limit=100',{headers});
  if(!r.ok)throw Error();
  let sent=0;
  for(const item of await r.json()){
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id))continue;
   const target=base+'?id=eq.'+item.id+'&status=eq.Pending';
   const body=new URLSearchParams({mode:'payment',customer_email:item.email,success_url:'https://www.mintfluences.com/payment-return/',cancel_url:'https://www.mintfluences.com/contact/','metadata[after_hours_id]':item.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':'10000','line_items[0][price_data][product_data][name]':'Mintfluences after-hours consultation','line_items[0][quantity]':'1'});
   let url=item.checkout_url;
   if(!url){
    const checkout=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+e.STRIPE_LIVE_SECRET,'Idempotency-Key':'after-hours-'+item.id},body});
    if(!checkout.ok)continue;
    const session=await checkout.json();url=session.url;
    const save=await fetch(target+'&stripe_session_id=is.null',{method:'PATCH',headers,body:JSON.stringify({stripe_session_id:session.id,checkout_url:url})});
    if(!save.ok||!(await save.json()).length)continue;
   }
   if(!/^https:\/\/checkout\.stripe\.com\//.test(url||''))continue;
   const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'after-hours-email-'+item.id},body:JSON.stringify({from:e.FROM_EMAIL,to:[item.email],subject:'Mintfluences consultation checkout',text:'Your after-hours consultation request for '+new Date(item.preferred_at).toLocaleString('en-US',{timeZone:'America/Chicago'})+' Central is ready for payment. Pay $100 to confirm your appointment: '+url+'\nYour appointment is confirmed after payment.'})});
   if(!mail.ok)continue;
   const marked=await fetch(target+'&email_sent_at=is.null',{method:'PATCH',headers,body:JSON.stringify({email_sent_at:new Date().toISOString()})});
   if(marked.ok)sent++;
  }
  return reply({sent});
 }catch{return reply({error:'Automation failed; retry on next run.'},503)}
}
