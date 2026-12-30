export const packages={
 'single-page':{title:'Single-page website',cents:39900,scope:'One responsive page with up to five sections, one contact form, basic page metadata and launch handover. Client supplies approved copy and imagery. Two revision rounds. Hosting, domain and third-party fees excluded.',addons:{copy:{title:'Page copywriting',cents:7500},extra:{title:'Additional revision round',cents:5000}}}
};
import {version,agreement} from '../../agreement.js';
export {version,agreement};
export const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const token=/^[a-f0-9]{64}$/;
export const db=e=>({apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'});
export const base=e=>e.SUPABASE_URL+'/rest/v1/';
export const email=s=>typeof s==='string'&&s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export async function mail(e,to,subject,text,key){
 if(!e.RESEND_API_KEY||!e.FROM_EMAIL)return false;
 try{return (await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_API_KEY,'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify({from:e.FROM_EMAIL,to:[to],subject,text})})).ok}catch{return false}
}
export async function owner(req,e){
 const t=req.headers.get('Authorization')||'';
 if(!/^Bearer [A-Za-z0-9._-]+$/.test(t)||!e.OWNER_USER_ID)return false;
 const r=await fetch(e.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:e.SUPABASE_ANON_KEY,Authorization:t}});
 return r.ok&&(await r.json()).id===e.OWNER_USER_ID;
}
export const origin='https://www.mintfluences.com';
export async function checkout(e,o){
 if(e.STRIPE_LIVE_ENABLED!=='true'||!/^(rk|sk)_live_/.test(e.STRIPE_LIVE_SECRET||'')||!e.STRIPE_WEBHOOK_SECRET)throw Error('Live payments are unavailable.');
 if(o.checkout_url)return o.checkout_url;
 const deposit=['Package','Proposal'].includes(o.kind),amount=deposit?Math.ceil(o.total_cents/2):Number(o.total_cents);
 const b=new URLSearchParams({mode:o.kind==='Maintenance'?'subscription':'payment',customer_email:o.email,success_url:origin+'/payment-return/',cancel_url:origin+'/purchase/?token='+o.access_token,'metadata[purchase_id]':o.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(amount),'line_items[0][price_data][product_data][name]':o.title+(deposit?' — 50% deposit':''),'line_items[0][quantity]':'1'});
 if(o.kind==='Maintenance')b.set('line_items[0][price_data][recurring][interval]','month');
 const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+e.STRIPE_LIVE_SECRET,'Idempotency-Key':'purchase-'+o.id},body:b});
 if(!r.ok)throw Error('Checkout unavailable.');
 const s=await r.json();
 const saved=await fetch(base(e)+'purchase_orders?id=eq.'+o.id,{method:'PATCH',headers:db(e),body:JSON.stringify({stripe_session_id:s.id,checkout_url:s.url})});
 if(!saved.ok)throw Error('Checkout could not be saved. Retry.');
 return s.url;
}
