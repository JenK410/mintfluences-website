import {db,base,reply} from '../_lib/purchases.js';
import {stripeConfig} from '../_lib/stripe-config.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||!e.SUPABASE_ANON_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},401);
 const auth=request.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return reply({error:'Sign in required.'},401);
 try{
  const a=await fetch(e.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:e.SUPABASE_ANON_KEY,Authorization:auth}});if(!a.ok)throw Error();const user=await a.json(),d=await request.json();
  if(!user.email_confirmed_at||!/^([a-f0-9]{8}-){1}[a-f0-9-]{27}$/i.test(d.id||'')||d.accept!==true||typeof d.name!=='string'||d.name.trim().length<2||d.name.length>120)return reply({error:'Consent and signature required.'},400);
  const h=db(e),b=base(e),r=await fetch(b+'development_maintenance?id=eq.'+d.id,{headers:h});if(!r.ok)throw Error();const [m]=await r.json();if(!m||m.status!=='Awaiting consent')return reply({error:'Offer unavailable.'},409);
  const p=await fetch(b+'client_projects?id=eq.'+m.project_id,{headers:h});const [project]=p.ok?await p.json():[];if(!project||project.client_user_id!==user.id)return reply({error:'Access denied.'},403);
  const stripe=stripeConfig(e);if(!stripe)return reply({error:'Billing is unavailable.'},503);
  const form=new URLSearchParams({mode:'subscription',customer_email:user.email,success_url:'https://www.mintfluences.com/payment-return/',cancel_url:'https://www.mintfluences.com/login/','metadata[maintenance_id]':m.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(m.monthly_cents),'line_items[0][price_data][product_data][name]':'Mintfluences '+m.plan+' Care','line_items[0][price_data][recurring][interval]':'month','line_items[0][quantity]':'1'});
  const checkout=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+stripe.key,'Idempotency-Key':'maintenance-'+m.id},body:form});if(!checkout.ok)return reply({error:'Checkout unavailable.'},503);const session=await checkout.json();
  const save=await fetch(b+'development_maintenance?id=eq.'+m.id+'&status=eq.Awaiting%20consent',{method:'PATCH',headers:h,body:JSON.stringify({status:'Checkout pending',consent_at:new Date().toISOString(),consent_name:d.name.trim(),stripe_session:session.id})});if(!save.ok||!(await save.json()).length)throw Error();
  return reply({url:session.url});
 }catch{return reply({error:'Unable to prepare maintenance billing.'},503)}
}
