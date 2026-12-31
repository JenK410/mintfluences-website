const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const db=e=>({apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'});
async function owner(request,e){
 const token=request.headers.get('Authorization');
 if(!token||!e.OWNER_USER_ID||!e.SUPABASE_ANON_KEY)return false;
 const r=await fetch(e.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:e.SUPABASE_ANON_KEY,Authorization:token}});
 return r.ok&&(await r.json()).id===e.OWNER_USER_ID;
}
async function notify(e,to,subject,body){
 if(!e.RESEND_API_KEY||!e.FROM_EMAIL||!to)return false;
 try{
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:e.FROM_EMAIL,to:[to],subject,text:body})});
  return r.ok;
 }catch{return false}
}
export async function onRequestGet({env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY)return reply({error:'Scheduling unavailable.'},503);
 const base=e.SUPABASE_URL+'/rest/v1/';
 try{
  const [s,c]=await Promise.all([
   fetch(base+'consultation_slots?select=id,starts_at,ends_at&enabled=eq.true&starts_at=gt.'+encodeURIComponent(new Date().toISOString())+'&order=starts_at.asc&limit=100',{headers:db(e)}),
   fetch(base+'consultations?select=slot_id&status=in.(Pending,Confirmed)',{headers:db(e)})
  ]);
  if(!s.ok||!c.ok)throw Error();
  const taken=new Set((await c.json()).map(x=>x.slot_id));
  return reply({slots:(await s.json()).filter(x=>!taken.has(x.id))});
 }catch{return reply({error:'Scheduling unavailable.'},503)}
}
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Unavailable.'},503);
 if(Number(request.headers.get('Content-Length')||0)>5000)return reply({error:'Request too large.'},413);
 try{
  const d=await request.json(),base=e.SUPABASE_URL+'/rest/v1/',headers=db(e);
  if(d.action){
   if(!await owner(request,e))return reply({error:'Access denied.'},401);
   if(d.action==='list'){
    const [a,b,c]=await Promise.all([fetch(base+'consultation_slots?order=starts_at.asc',{headers}),fetch(base+'consultations?order=created_at.desc&limit=200',{headers}),fetch(base+'after_hours_requests?order=created_at.desc&limit=200',{headers})]);
    if(!a.ok||!b.ok||!c.ok)throw Error();return reply({slots:await a.json(),requests:await b.json(),afterHours:await c.json()});
   }
   if(d.action==='resendCheckout'&&uuid.test(d.id||'')){
    const r=await fetch(base+'after_hours_requests?id=eq.'+d.id+'&status=eq.Pending',{headers});
    if(!r.ok)return reply({error:'Unable to load request.'},503);
    const [item]=await r.json();
    if(!item||!/^https:\/\/checkout\.stripe\.com\//.test(item.checkout_url||''))return reply({error:'No pending checkout found.'},404);
    const sent=await notify(e,item.email,'Your Mintfluences consultation checkout','Complete the $100 payment to confirm your after-hours appointment: '+item.checkout_url);
    return sent?reply({success:true}):reply({error:'Email could not be sent. Please retry.'},503);
   }
   if(d.action==='afterHoursStatus'&&uuid.test(d.id||'')&&['Confirmed','Declined'].includes(d.status)){
    const target=base+'after_hours_requests?id=eq.'+d.id;
    if(d.status==='Declined'){
     const r=await fetch(target+'&status=eq.Pending',{method:'PATCH',headers,body:JSON.stringify({status:'Declined'})});
     return reply({success:r.ok},r.ok?200:503);
    }
    if(e.STRIPE_LIVE_ENABLED!=='true'||! /^(sk|rk)_live_/.test(e.STRIPE_LIVE_SECRET||'')||!e.STRIPE_WEBHOOK_SECRET)
     return reply({error:'Live payments are not configured. Request remains pending.'},503);
    const lookup=await fetch(target+'&status=eq.Pending',{headers});
    if(!lookup.ok)return reply({error:'Unable to load request.'},503);
    const [item]=await lookup.json();
    if(!item)return reply({error:'Request already reviewed.'},409);
    const origin=new URL(request.url).origin;
    const body=new URLSearchParams({mode:'payment',customer_email:item.email,success_url:origin+'/payment-return/',cancel_url:origin+'/contact/','metadata[after_hours_id]':item.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':'10000','line_items[0][price_data][product_data][name]':'Mintfluences after-hours consultation','line_items[0][quantity]':'1'});
    const checkout=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+e.STRIPE_LIVE_SECRET,'Idempotency-Key':'after-hours-'+item.id},body});
    if(!checkout.ok)return reply({error:'Unable to create Stripe checkout. Request remains pending.'},503);
    const session=await checkout.json();
    const saved=await fetch(target+'&status=eq.Pending',{method:'PATCH',headers,body:JSON.stringify({stripe_session_id:session.id,checkout_url:session.url})});
    if(!saved.ok)return reply({error:'Unable to save checkout. Retry to recover it.'},503);
    const emailSent=await notify(e,item.email,'Your Mintfluences consultation checkout','Your after-hours consultation request has been approved. Complete the $100 payment to confirm your appointment: '+session.url);
    return reply({success:true,checkoutUrl:session.url,emailSent});
   }
   if(d.action==='slot'){
    const start=Date.parse(d.start),end=Date.parse(d.end);
    if(!Number.isFinite(start)||!Number.isFinite(end)||start<Date.now()||end<=start||end-start>7200000)return reply({error:'Invalid time window.'},400);
    const r=await fetch(base+'consultation_slots',{method:'POST',headers,body:JSON.stringify({starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString()})});
    return r.ok?reply({success:true}):reply({error:'That time overlaps an existing slot.'},409);
   }
   if(d.action==='disable'&&uuid.test(d.id||'')){
    const r=await fetch(base+'consultation_slots?id=eq.'+d.id,{method:'PATCH',headers,body:JSON.stringify({enabled:false})});
    return reply({success:r.ok},r.ok?200:503);
   }
   if(d.action==='status'&&uuid.test(d.id||'')&&['Confirmed','Declined','Cancelled'].includes(d.status)){
    const r=await fetch(base+'consultations?id=eq.'+d.id+'&status=eq.Pending',{method:'PATCH',headers,body:JSON.stringify({status:d.status})});
    if(!r.ok)return reply({error:'Update failed.'},409);
    const [row]=await r.json();if(!row)return reply({error:'Request already reviewed.'},409);
    await notify(e,row.email,'Mintfluences consultation update','Your consultation request has been '+d.status.toLowerCase()+'. Contact CustomerService@mintfluences.com for details.');
    return reply({success:true});
   }
   return reply({error:'Invalid action.'},400);
  }
  return reply({error:'Please use the discovery consultation scheduler.'},403);
  if(!e.TURNSTILE_SECRET)return reply({error:'Scheduling unavailable.'},503);
  if(!await allowed(request,e,'consultation',5))return reply({error:'Please try again later.'},429);
  if((!d.afterHours&&!uuid.test(d.slot||''))||typeof d.name!=='string'||!d.name.trim()||d.name.length>120||typeof d.phone!=='string'||!/^\+?[\d\s().-]{7,25}$/.test(d.phone)||typeof d.email!=='string'||d.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)||typeof d.token!=='string')return reply({error:'Check your details.'},400);
  const v=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:e.TURNSTILE_SECRET,response:d.token})});
  const check=await v.json();if(!check.success||check.hostname!==new URL(request.url).hostname||check.action!=='consultation')return reply({error:'Verification failed.'},400);
  if(d.afterHours===true){
   const at=Date.parse(d.preferredAt);
   if(!Number.isFinite(at)||at<Date.now()+3600000||at>Date.now()+90*86400000||d.feeConsent!==true)return reply({error:'Select a future time and acknowledge the $100 fee.'},400);
   const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at)).map(x=>[x.type,x.value]));
   if(!['Sat','Sun'].includes(parts.weekday)&&Number(parts.hour)>=10&&Number(parts.hour)<18)return reply({error:'Choose a time outside regular hours.'},400);
    const r=await fetch(base+'after_hours_requests',{method:'POST',headers,body:JSON.stringify({name:d.name.trim(),email:d.email.trim(),phone:d.phone,preferred_at:new Date(at).toISOString(),service:String(d.service||'').slice(0,120)})});
   return reply({success:r.ok},r.ok?201:503);
  }
  const slot=await fetch(base+'consultation_slots?id=eq.'+d.slot+'&enabled=eq.true&starts_at=gt.'+encodeURIComponent(new Date().toISOString()),{headers});
  if(!slot.ok||!(await slot.json()).length)return reply({error:'Time unavailable.'},409);
   const r=await fetch(base+'consultations',{method:'POST',headers,body:JSON.stringify({slot_id:d.slot,name:d.name.trim(),email:d.email.trim(),phone:d.phone,service:String(d.service||'').slice(0,120)})});
  if(!r.ok)return reply({error:'Time already requested. Choose another.'},409);
   await Promise.all([notify(e,e.NOTIFY_EMAIL,'New consultation request','A new consultation request is ready for review. Topic: '+String(d.service||'General').slice(0,120)),notify(e,d.email,'Consultation request received','Your request is pending confirmation from Mintfluences.')]);
  return reply({success:true},201);
 }catch{return reply({error:'Scheduling unavailable.'},503)}
}
import {allowed} from '../_lib/rate.js';

