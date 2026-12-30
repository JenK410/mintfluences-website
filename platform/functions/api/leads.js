import {sendEmail} from '../_lib/email.js';
export async function onRequestPost({request,env}){
 const fail=(status=401)=>Response.json({error:'Access denied.'},{status,headers:{'Cache-Control':'no-store'}});
 const token=request.headers.get('Authorization')?.replace(/^Bearer /,'');
 if(!token||!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY||!env.SUPABASE_SERVICE_KEY||!env.OWNER_USER_ID||request.headers.get('Origin')!==new URL(request.url).origin)return fail();
 try{const user=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+token}});if(!user.ok||(await user.json()).id!==env.OWNER_USER_ID)return fail();
 const d=await request.json(),headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'};
 if(d.action==='list'){const r=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?select=*&order=created_at.desc&limit=200',{headers});if(!r.ok)return fail(503);return Response.json({leads:await r.json()},{headers:{'Cache-Control':'no-store'}})}
 if(d.action==='emailStatus')return Response.json({configured:Boolean(env.RESEND_API_KEY&&env.FROM_EMAIL),recipient:env.NOTIFY_EMAIL||'customerservice@mintfluences.com'},{headers:{'Cache-Control':'no-store'}});
 if(d.action==='resend'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.id||'')){
  if(!env.RESEND_API_KEY||!env.FROM_EMAIL)return Response.json({error:'Email sending is not configured.'},{status:503});
  const q=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?id=eq.'+d.id+'&select=id,business,email',{headers});
  if(!q.ok)return fail(503);const [lead]=await q.json();if(!lead)return fail(404);
  let sent=false,deliveryError='';
  try{sent=await sendEmail(env,env.NOTIFY_EMAIL||'customerservice@mintfluences.com','Mintfluences inquiry notification','Inquiry '+lead.id+' from '+lead.business+'. Review it in the owner dashboard.',lead.email)}catch(e){deliveryError=e.message}
  const p=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?id=eq.'+d.id,{method:'PATCH',headers,body:JSON.stringify({notification_status:sent?'Sent':'Failed',notification_checked_at:new Date().toISOString()})});
  if(!p.ok)return Response.json({error:'Notification status could not be saved ('+p.status+').',emailSent:sent},{status:503});
  return sent?Response.json({success:true}):Response.json({error:deliveryError||'Email delivery failed.'},{status:503});
 }
 const statuses=['New','Contacted','Qualified','Consultation scheduled','Proposal sent','Negotiation','Won','Lost','Follow-up required'];
 if(d.action!=='update'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(d.id)||!statuses.includes(d.status))return fail(400);
 const r=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?id=eq.'+d.id,{method:'PATCH',headers,body:JSON.stringify({status:d.status})});if(!r.ok)return fail(503);return Response.json({success:true},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail(400)}
}
