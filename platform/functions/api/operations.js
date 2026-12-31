import {developmentPlans,priceFor,installments} from '../../operations.js';
import {db,base,owner,email,uuid,token,reply,origin} from '../_lib/purchases.js';
import {policyAgreement,audit,brandedMail,quoteTotal} from '../_lib/operations.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Unavailable.'},403);
 if(Number(request.headers.get('Content-Length')||0)>40000)return reply({error:'Request too large.'},413);
 const b=base(e),h=db(e);
 const get=async path=>{const r=await fetch(b+path,{headers:h});if(!r.ok)throw Error('Database unavailable.');return r.json()};
 const save=async(path,data,method='POST')=>{const r=await fetch(b+path,{method,headers:h,body:JSON.stringify(data)});if(!r.ok)throw Error('Unable to save.');return r.json()};
 try{
  const d=await request.json(),action=d.action;
  if(['view','approve','sign'].includes(action)){
   if(!token.test(d.token||''))return reply({error:'Invalid link.'},404);
   const [q]=await get('development_quotes?token=eq.'+d.token);
   if(!q||['Draft','Withdrawn'].includes(q.status))return reply({error:'Quote unavailable.'},404);
   if(action==='view')return reply({quote:{name:q.client_name,business:q.business,scope:q.scope,exclusions:q.exclusions,items:q.items,base_cents:q.base_cents,total_cents:q.total_cents,credit_cents:q.credit_cents,schedule:q.schedule,revisions:q.revisions,completion_date:q.completion_date,expires_at:q.expires_at,status:q.status,agreement:q.agreement_text}});
   if(Date.parse(q.expires_at)<Date.now())return reply({error:'Quote expired.'},409);
   if(action==='approve'&&q.status==='Sent'&&d.accept===true){
    const [updated]=await save('development_quotes?id=eq.'+q.id+'&status=eq.Sent',{status:'Approved',approved_at:new Date().toISOString(),agreement_text:policyAgreement(q)},'PATCH');
    if(!updated)return reply({error:'Quote changed.'},409);
    await audit(e,'Quote approved',q.id);await brandedMail(e,q.email,'Agreement ready for review','Review and sign your agreement: '+origin+'/quote/?token='+q.token,'agreement-'+q.id);
    return reply({success:true});
   }
   if(action==='sign'&&q.status==='Approved'&&d.accept===true&&typeof d.name==='string'&&d.name.trim().length>=2&&d.name.length<=120){
    const [updated]=await save('development_quotes?id=eq.'+q.id+'&status=eq.Approved',{status:'Signed',signed_name:d.name.trim(),signed_at:new Date().toISOString()},'PATCH');
    if(!updated)return reply({error:'Agreement changed.'},409);
    await audit(e,'Agreement signed',q.id);await brandedMail(e,q.email,'Agreement signed','Your signed agreement is available at '+origin+'/quote/?token='+q.token,'signed-'+q.id);
    return reply({success:true});
   }
   return reply({error:'This action is unavailable.'},409);
  }
  if(!await owner(request,e))return reply({error:'Owner access required.'},401);
  if(action==='list'){
   const [quotes,bookings,eligibility,payments,delivery,auditLog]=await Promise.all(['development_quotes?order=created_at.desc','discovery_bookings?order=starts_at.desc','development_eligibility','development_payments?order=created_at.desc','delivery_history?select=id,recipient,subject,status,error,created_at&order=created_at.desc&limit=100','development_audit?order=created_at.desc&limit=100'].map(get));
   return reply({quotes,bookings,eligibility,payments,delivery,audit: auditLog});
  }
  if(action==='withdraw'&&uuid.test(d.id||'')){const rows=await save('development_quotes?id=eq.'+d.id+'&status=in.(Draft,Sent)',{status:'Withdrawn',withdrawn_at:new Date().toISOString()},'PATCH');if(!rows.length)return reply({error:'Only unsigned quotes may be withdrawn.'},409);await audit(e,'Quote withdrawn',d.id);return reply({success:true})}
  if(action==='referral'){if(!email(d.email)||typeof d.referrer!=='string'||!d.referrer.trim()||!Number.isInteger(d.bps)||d.bps<0||d.bps>10000)return reply({error:'Invalid referral.'},400);const r=await fetch(b+'development_referrals?on_conflict=email',{method:'POST',headers:{...h,Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({email:d.email.toLowerCase(),referrer:d.referrer.slice(0,160),approved:d.approved===true,discount_bps:d.bps,expires_at:d.expires||null})});if(!r.ok)throw Error('Referral save failed.');await audit(e,'Referral updated',d.email);return reply({success:true})}
  if(action==='eligibility'){
   if(!email(d.email))return reply({error:'Invalid email.'},400);
   const r=await fetch(b+'development_eligibility?on_conflict=email',{method:'POST',headers:{...h,Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({email:d.email.trim().toLowerCase(),referral:d.referral===true,loyalty:d.loyalty===true,strategy_credit:d.strategyCredit===true,updated_at:new Date().toISOString()})});
   if(!r.ok)throw Error('Unable to save eligibility.');await audit(e,'Eligibility updated',d.email);return reply({success:true});
  }
  if(action==='draft'||action==='send'){
   if(!email(d.email)||typeof d.name!=='string'||!d.name.trim()||typeof d.business!=='string'||!d.business.trim()||typeof d.scope!=='string'||!d.scope.trim()||!Number.isFinite(Date.parse(d.expires))||Date.parse(d.expires)<=Date.now())return reply({error:'Complete client, scope and expiration details.'},400);
   const [booking]=await get('discovery_bookings?email=eq.'+encodeURIComponent(d.email.toLowerCase())+'&status=eq.Completed&limit=1');
   if(!booking&&action==='send')return reply({error:'Complete the client’s discovery consultation first.'},409);
   const [elig]=await get('development_eligibility?email=eq.'+encodeURIComponent(d.email.toLowerCase()));
   const [ref]=await get('development_referrals?email=eq.'+encodeURIComponent(d.email.toLowerCase())+'&approved=eq.true&limit=1');
   const eligibility={...elig,referral:!!ref&&(!ref.expires_at||Date.parse(ref.expires_at)>Date.now()),discount_bps:ref?.discount_bps||0};
   const count=await get('rpc/launch_count');
   const [strategy]=await get('discovery_bookings?email=eq.'+encodeURIComponent(d.email.toLowerCase())+'&kind=eq.strategy&status=eq.Completed&paid_at=not.is.null&limit=1');
   const used=await get('development_quotes?email=eq.'+encodeURIComponent(d.email.toLowerCase())+'&credit_cents=gt.0&status=in.(Signed,Deposit%20Paid)&limit=1');
   const computed=quoteTotal({packageId:d.packageId,items:d.items||[],schedule:d.schedule,complexity:d.complexity||0,rush:d.rush||0,capacityConfirmed:d.capacityConfirmed===true,hours:d.hours||0,laborCents:d.laborCents||0,feeBps:d.feeBps||0,marginBps:d.marginBps||0,strategyEligible:!!strategy&&!used.length},{...eligibility,launch:true},Number(count));
   if(action==='send'&&computed.belowMinimum&&d.overrideMinimum!==true)return reply({error:'Below the configured minimum. Reduce scope or explicitly approve the exception.'},409);
   let inquiryId=null;
   if(d.inquiryId){if(!uuid.test(d.inquiryId))return reply({error:'Invalid inquiry.'},400);const [lead]=await get('inquiries?id=eq.'+d.inquiryId);if(!lead||lead.email.trim().toLowerCase()!==d.email.trim().toLowerCase())return reply({error:'Inquiry does not match client.'},400);inquiryId=lead.id}
   const row={inquiry_id:inquiryId,quote_reference:'MF-Q-'+crypto.randomUUID().slice(0,8).toUpperCase(),agreement_version:'2026-12',email:d.email.toLowerCase(),client_name:d.name.trim().slice(0,120),business:d.business.trim().slice(0,160),package_id:d.packageId,tier:computed.price.tier,base_cents:computed.price.cents,items:[...(d.items||[]),...(computed.adjusted.complexityCents?[{name:'Complexity adjustment',cents:computed.adjusted.complexityCents,quantity:1}]:[]),...(computed.adjusted.rushCents?[{name:'Delivery adjustment',cents:computed.adjusted.rushCents,quantity:1}]:[])],scope:d.scope.slice(0,5000),exclusions:String(d.exclusions||'').slice(0,3000),revisions:Math.max(0,Math.min(20,Math.trunc(Number(d.revisions ?? 2)))),completion_date:d.completion||null,expires_at:d.expires,schedule:computed.schedule,credit_cents:computed.credit,total_cents:computed.total,status:action==='send'?'Sent':'Draft'};
   let q;
   if(d.id&&uuid.test(d.id)){const [prior]=await get('development_quotes?id=eq.'+d.id);if(!prior||!['Draft','Sent'].includes(prior.status))return reply({error:'Accepted quotes cannot be edited.'},409);await save('development_quote_versions',{quote_id:prior.id,snapshot:prior});row.inquiry_id=inquiryId||prior.inquiry_id;row.quote_reference=prior.quote_reference;row.version=prior.version+1;const rows=await save('development_quotes?id=eq.'+d.id+'&status=in.(Draft,Sent)',row,'PATCH');q=rows[0];if(!q)return reply({error:'Accepted quotes cannot be edited.'},409)}
   else [q]=await save('development_quotes',row);
   await audit(e,action==='send'?'Quote sent':'Quote drafted',q.id);
   const url=origin+'/quote/?token='+q.token;
   const sent=action==='send'?await brandedMail(e,q.email,'Your Mintfluences quote','Review your personalized quote: '+url,'quote-'+q.id+'-'+q.version):false;
   return reply({success:true,id:q.id,url,emailSent:sent,belowMinimum:computed.belowMinimum,minimum:computed.minimum});
  }
  return reply({error:'Unknown action.'},400);
 }catch(err){return reply({error:err.message||'Request failed.'},400)}
}

