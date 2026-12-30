const reply=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
export async function onRequestPost({request,env}){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY||!env.TURNSTILE_SECRET)return reply('Inquiry service is not configured.',503);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply('Invalid origin.',403);
 if(!await allowed(request,env,'inquiry',5))return reply('Too many requests or service unavailable. Please try again later.',429);
 if(Number(request.headers.get('Content-Length')||0)>20000)return reply('Request too large.',413);
 try{
  const reader=request.body.getReader();let size=0;const chunks=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>20000){await reader.cancel();return reply('Request too large.',413)}chunks.push(value)}
  const bytes=new Uint8Array(size);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length}
  const d=JSON.parse(new TextDecoder().decode(bytes));
  const str=(k,max,required=false)=>{const v=typeof d[k]==='string'?d[k].trim():'';if(v.length>max||(required&&!v))throw Error('Invalid fields');return v};
  const email=str('email',254,true);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||d.consent!=='on')return reply('Check your email and consent.',400);
  const allowedProjects=['New website','Website redesign','Web application','E-commerce','Booking system','Client portal','Business automation','Maintenance','Website assessment','Other'];
  if(!Array.isArray(d.projects)||!d.projects.length||d.projects.some(x=>!allowedProjects.includes(x)))return reply('Select a project type.',400);
  const budgets=['$350–$749','$750–$1,499','$1,500–$2,999','$3,000–$4,999','$5,000+','Not sure yet'];if(!budgets.includes(d.budget))return reply('Invalid budget.',400);
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.submissionId||''))return reply('Invalid submission.',400);
  const record={submission_id:d.submissionId,name:str('name',120,true),business:str('business',160,true),email,phone:str('phone',40),industry:str('industry',120,true),website:str('website',500),projects:d.projects,budget:d.budget,launch:str('launch',30),features:str('features',3000,true),objectives:str('objectives',3000,true),details:str('details',3000),source:str('source',500)||'Direct',consent:true};
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:str('token',2048,true),remoteip:request.headers.get('CF-Connecting-IP')||''})});
  const v=await verify.json();if(!v.success||v.hostname!==new URL(request.url).hostname||v.action!=='inquiry')return reply('Verification failed. Please try again.',400);
  const db=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries',{method:'POST',headers:{apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(record)});
  if(db.status===409)return Response.json({success:true},{status:200,headers:{'Cache-Control':'no-store'}});
  if(!db.ok)return reply('Unable to save inquiry. Please try again.',503);
  const [lead]=await db.json();
  if(env.RESEND_API_KEY&&env.FROM_EMAIL){
   const send=async(to,subject,body,key)=>{
    try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from:env.FROM_EMAIL,to:[to],reply_to:email,subject,text:body})});
     if(!r.ok)console.error('Inquiry email provider rejected',key,r.status);
     return r.ok;
    }catch{console.error('Inquiry email provider unavailable',key);return false}
   };
   const recipient=env.NOTIFY_EMAIL||'customerservice@mintfluences.com';
   const [ownerSent]=await Promise.all([
    send(recipient,'New Mintfluences inquiry','New inquiry '+lead.id+' from '+record.business+' ('+email+'). Review it in the owner dashboard.','inquiry-owner-'+lead.id),
    send(email,'Mintfluences received your inquiry','Thank you. We received your project inquiry and will review it.','inquiry-confirm-'+lead.id)
   ]);
   await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?id=eq.'+lead.id,{method:'PATCH',headers:{apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'},body:JSON.stringify({notification_status:ownerSent?'Sent':'Failed',notification_checked_at:new Date().toISOString()})}).catch(()=>null);
  }else console.error('Inquiry email configuration missing',lead.id);
  return Response.json({success:true},{status:201,headers:{'Cache-Control':'no-store'}});
 }catch{return reply('Check your details and try again.',400)}
}
import {allowed} from '../_lib/rate.js';
