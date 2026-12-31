import {inquiryPreview} from '../_lib/inquiry-preview.js';
import {recurringWindows} from '../../scheduling-rules.js';
import {stripeConfig} from '../_lib/stripe-config.js';
import {db,base,owner,email,uuid,token,reply,origin} from '../_lib/purchases.js';
import {audit,brandedMail} from '../_lib/operations.js';
import {allowed} from '../_lib/rate.js';
const duration={discovery:30,strategy:60};
export async function onRequestGet({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY)return reply({error:'Scheduling unavailable.'},503);
 const b=base(e),h=db(e),kind=new URL(request.url).searchParams.get('kind')||'discovery';
 if(!duration[kind])return reply({error:'Invalid type.'},400);
 try{
  await fetch(b+'rpc/release_expired_discovery_holds',{method:'POST',headers:h,body:'{}'});
  const [s,p,a]=await Promise.all(['consultation_slots?enabled=eq.true&order=starts_at.asc','booking_policy?id=eq.1','discovery_bookings?status=in.(Pending,Confirmed)&select=starts_at,blocked_until'].map(async x=>{const r=await fetch(b+x,{headers:h});if(!r.ok)throw Error();return r.json()}));
  const buffer=Math.max(30,p[0]?.buffer_minutes||30),len=duration[kind]*60000;
  const slots=[];
  for(const window of s){for(let t=Date.parse(window.starts_at);t+len<=Date.parse(window.ends_at);t+=30*60000){
   if(t<Date.now()||a.some(x=>t<Date.parse(x.blocked_until)&&t+len+buffer*60000>Date.parse(x.starts_at)))continue;
   slots.push(new Date(t).toISOString());if(slots.length>=100)break;
  }if(slots.length>=100)break}
  return reply({slots,timezone:p[0]?.timezone||'America/Chicago',duration:duration[kind]});
 }catch{return reply({error:'Scheduling unavailable.'},503)}
}
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},403);
 const b=base(e),h=db(e);
 const get=async x=>{const r=await fetch(b+x,{headers:h});if(!r.ok)throw Error('Database unavailable.');return r.json()};
 const save=async(x,d,method='POST')=>{const r=await fetch(b+x,{method,headers:h,body:JSON.stringify(d)});if(!r.ok)throw Error('Time unavailable or update failed.');return r.json()};
 try{
  await fetch(b+'rpc/release_expired_discovery_holds',{method:'POST',headers:h,body:'{}'});
  const d=await request.json();
  if(d.action==='manage'){
   if(!token.test(d.token||''))return reply({error:'Invalid link.'},404);
   const [booking]=await get('discovery_bookings?token=eq.'+d.token);
   const [policy]=await get('booking_policy?id=eq.1');
   if(!booking||!['Confirmed','Pending'].includes(booking.status)||Date.parse(booking.starts_at)-Date.now()<(policy.cancellation_hours??24)*3600000)return reply({error:'Booking changes are outside the permitted window.'},409);
   if(d.operation==='cancel'){await save('discovery_bookings?id=eq.'+booking.id,{status:'Cancelled'},'PATCH');await brandedMail(e,booking.email,'Consultation cancelled','Your consultation was cancelled.','cancel-'+booking.id);await brandedMail(e,e.NOTIFY_EMAIL,'Consultation cancelled',booking.email,'owner-cancel-'+booking.id);return reply({success:true})}
   if(d.operation==='reschedule'){
    const t=Date.parse(d.start),len=duration[booking.kind]*60000,end=t+len,blocked=end+Math.max(30,policy.buffer_minutes)*60000;
    if(!Number.isFinite(t)||t<Date.now())return reply({error:'Invalid time.'},400);
    const windows=await get('consultation_slots?enabled=eq.true');
    if(!windows.some(w=>t>=Date.parse(w.starts_at)&&end<=Date.parse(w.ends_at)&&(t-Date.parse(w.starts_at))%1800000===0))return reply({error:'Time unavailable.'},409);
    await save('discovery_bookings?id=eq.'+booking.id,{starts_at:new Date(t).toISOString(),ends_at:new Date(end).toISOString(),blocked_until:new Date(blocked).toISOString(),reminded_at:null},'PATCH');
    await brandedMail(e,booking.email,'Consultation rescheduled','New time: '+new Date(t).toISOString(),'reschedule-'+crypto.randomUUID());
    await brandedMail(e,e.NOTIFY_EMAIL,'Consultation rescheduled',booking.email+' · '+new Date(t).toISOString(),'owner-reschedule-'+crypto.randomUUID());
    return reply({success:true});
   }
   return reply({error:'Use the booking reschedule form.'},400);
  }
  if(d.action){if(!await owner(request,e))return reply({error:'Owner access required.'},401);
   if(d.action==='archive-qa'&&uuid.test(d.id||'')){const [old]=await get('discovery_bookings?id=eq.'+d.id);if(!old||!old.name.toLowerCase().includes('qa')||old.status!=='Completed'||d.confirm!==true)return reply({error:'Only explicitly confirmed completed QA bookings can be archived.'},403);await save('discovery_bookings?id=eq.'+old.id,{archived_at:new Date().toISOString()},'PATCH');await audit(e,'QA booking archived',old.id);return reply({success:true})}
   if(d.action==='status'&&uuid.test(d.id||'')&&['Completed','Cancelled','No-show'].includes(d.status)){const [old]=await get('discovery_bookings?id=eq.'+d.id);if(!old||old.status!=='Confirmed')return reply({error:'Only confirmed bookings can be updated.'},409);await save('discovery_bookings?id=eq.'+d.id,{status:d.status},'PATCH');await audit(e,'Booking '+d.status,d.id);if(d.status==='Cancelled')await brandedMail(e,old.email,'Consultation cancelled','Your consultation was cancelled.','owner-cancel-'+old.id);return reply({success:true})}
   if(d.action==='recurring'){const windows=recurringWindows(d.start,d.days,d.weekdays,d.from,d.to,Array.isArray(d.excluded)?d.excluded:[]);if(!windows.length)return reply({error:'No matching days.'},400);await save('consultation_slots',windows);await audit(e,'Recurring availability added','calendar',{count:windows.length});return reply({count:windows.length})}
   if(d.action==='policy'&&Number.isInteger(d.hours)&&d.hours>=0&&d.hours<=168){await save('booking_policy?id=eq.1',{cancellation_hours:d.hours,buffer_minutes:30,...(Number.isInteger(d.reminder)&&d.reminder>=15&&d.reminder<=10080?{reminder_minutes:d.reminder}:{})},'PATCH');return reply({success:true})}
   if(d.action==='window'&&Number.isFinite(Date.parse(d.start))&&Date.parse(d.end)>Date.parse(d.start)&&Date.parse(d.end)-Date.parse(d.start)<=86400000){await save('consultation_slots',{starts_at:d.start,ends_at:d.end});return reply({success:true})}
   if(d.action==='disable'&&uuid.test(d.id||'')){await save('consultation_slots?id=eq.'+d.id,{enabled:false},'PATCH');return reply({success:true})}
   return reply({error:'Invalid action.'},400)
  }
  if(!await allowed(request,e,'discovery',5)||!e.TURNSTILE_SECRET)return reply({error:'Try again later.'},429);
  const kind=d.kind,t=Date.parse(d.start);
  if(!duration[kind]||!Number.isFinite(t)||t<Date.now()||!email(d.email)||typeof d.name!=='string'||!d.name.trim()||d.name.length>120||typeof d.token!=='string')return reply({error:'Check booking details.'},400);
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:e.TURNSTILE_SECRET,response:d.token})});
  const v=await verify.json();if(!v.success||v.hostname!==new URL(request.url).hostname||v.action!=='discovery')return reply({error:'Verification failed.'},400);
  const [policy]=await get('booking_policy?id=eq.1'),end=t+duration[kind]*60000,blocked=end+Math.max(30,policy.buffer_minutes)*60000;
  const windows=await get('consultation_slots?enabled=eq.true');
  if(!windows.some(w=>t>=Date.parse(w.starts_at)&&end<=Date.parse(w.ends_at)&&(t-Date.parse(w.starts_at))%1800000===0))return reply({error:'Time unavailable.'},409);
  if(d.inquiryId&&!uuid.test(d.inquiryId))return reply({error:'Invalid inquiry.'},400);
  let lead=null;
  if(d.inquiryId){
   if(!uuid.test(d.inquiryId)||!uuid.test(d.submissionId||''))return reply({error:'Invalid application.'},400);
   const [candidate]=await get('inquiries?id=eq.'+d.inquiryId+'&submission_id=eq.'+d.submissionId+'&email=eq.'+encodeURIComponent(d.email.trim().toLowerCase()));
   if(!candidate)return reply({error:'Application details do not match.'},400);
   lead=candidate;
  }
  if(kind==='strategy'&&(!stripeConfig(e)))return reply({error:'Paid scheduling is not configured.'},503);
  const [booking]=await save('discovery_bookings',{email:d.email.trim().toLowerCase(),name:d.name.trim(),kind,hold_expires_at:kind==='strategy'?new Date(Date.now()+32*60000).toISOString():null,inquiry_id:lead?.id||null,starts_at:new Date(t).toISOString(),ends_at:new Date(end).toISOString(),blocked_until:new Date(blocked).toISOString(),status:kind==='discovery'?'Confirmed':'Pending'});
  if(kind==='strategy'){
   if(!stripeConfig(e))return reply({error:'Paid scheduling is not configured. Contact the owner.'},503);
   const form=new URLSearchParams({expires_at:String(Math.floor(Date.now()/1000)+1860),mode:'payment',customer_email:booking.email,success_url:origin+'/payment-return/',cancel_url:origin+'/contact/','metadata[discovery_id]':booking.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':'2500','line_items[0][price_data][product_data][name]':'Extended strategy consultation','line_items[0][quantity]':'1'});
   const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+stripeConfig(e).key,'Idempotency-Key':'strategy-'+booking.id},body:form});
   if(!r.ok){await save('discovery_bookings?id=eq.'+booking.id,{status:'Cancelled'},'PATCH');return reply({error:'Checkout unavailable. Contact the owner.'},503)}
   const session=await r.json();await save('discovery_bookings?id=eq.'+booking.id,{stripe_session:session.id},'PATCH');return reply({url:session.url})
  }
  await sendBookingApplication(e,booking,lead);
  return reply({success:true});
 }catch(err){return reply({error:err.message||'Booking failed.'},409)}
}

export async function sendBookingApplication(e,booking,lead){
 const when=new Intl.DateTimeFormat('en-US',{dateStyle:'full',timeStyle:'short',timeZone:'America/Chicago'}).format(new Date(booking.starts_at))+' Central Time';
 const manage=origin+'/booking/?token='+booking.token;
 const ownerText='Consultation: '+when+'\nType: '+booking.kind+'\nClient: '+booking.email+'\nBooking: '+booking.id+(lead?'\n\n'+inquiryPreview(lead):'');
 const clientText='Your discovery consultation is confirmed for '+when+'.'+(lead?' Your project inquiry for '+lead.business+' has also been received.':'')+'\nManage your booking: '+manage;
 const results=await Promise.all([
  brandedMail(e,e.NOTIFY_EMAIL||'customerservice@mintfluences.com','Mintfluences inquiry and consultation',ownerText,'owner-booking-'+booking.id),
  brandedMail(e,booking.email,'Mintfluences application and consultation confirmation',clientText,'booking-'+booking.id)
 ]);
 return results;
}

