import {db,base,reply} from '../_lib/purchases.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||!e.SUPABASE_ANON_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Sign in required.'},401);
 const auth=request.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return reply({error:'Sign in required.'},401);
 try{
  const a=await fetch(e.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:e.SUPABASE_ANON_KEY,Authorization:auth}});if(!a.ok)return reply({error:'Sign in required.'},401);
  const user=await a.json();if(!user.email||!user.email_confirmed_at)return reply({error:'Verify your email first.'},403);
  const h=db(e),b=base(e),d=await request.json();
  if(d.action==='claim'){
   const r=await fetch(b+'development_quotes?email=eq.'+encodeURIComponent(user.email.toLowerCase())+'&project_id=not.is.null',{headers:h});if(!r.ok)throw Error();
   let claimed=0;for(const q of await r.json()){
    const u=await fetch(b+'client_projects?id=eq.'+q.project_id+'&client_user_id=is.null',{method:'PATCH',headers:h,body:JSON.stringify({client_user_id:user.id,development_quote_id:q.id,status:'Planning'})});
    if(u.ok)claimed+=(await u.json()).length;
   }
   return reply({claimed});
  }
  if(!/^[a-f0-9-]{36}$/i.test(d.projectId||''))return reply({error:'Invalid project.'},400);
  const p=await fetch(b+'client_projects?id=eq.'+d.projectId,{headers:h});if(!p.ok)throw Error();const [project]=await p.json();
  const owner=Boolean(e.OWNER_USER_ID&&user.id===e.OWNER_USER_ID);
  if(!project||(!owner&&project.client_user_id!==user.id))return reply({error:'Access denied.'},403);
  if(d.action==='list'){
   const paths=['development_changes?project_id=eq.'+project.id,'development_maintenance?project_id=eq.'+project.id];
   const [changes,maintenance]=await Promise.all(paths.map(async path=>{const r=await fetch(b+path,{headers:h});if(!r.ok)throw Error();return r.json()}));
   return reply({changes,maintenance});
  }
  if(d.action==='maintenance-request'&&owner&&['Basic','Standard','Growth','Premium'].includes(d.plan)&&['Complete','Delivered','Maintenance'].includes(project.status)){const prices={Basic:7900,Standard:14900,Growth:29900,Premium:59900};const r=await fetch(b+'development_maintenance',{method:'POST',headers:h,body:JSON.stringify({project_id:project.id,plan:d.plan,monthly_cents:prices[d.plan]})});if(!r.ok)throw Error();return reply({success:true})}
  if(d.action==='request'&&['Revision','Defect','Onboarding','Change order'].includes(d.kind)&&typeof d.description==='string'&&d.description.trim()&&d.description.length<=5000){
   const r=await fetch(b+'development_changes',{method:'POST',headers:h,body:JSON.stringify({project_id:project.id,kind:d.kind,description:d.description.trim()})});if(!r.ok)throw Error();return reply({success:true});
  }
  if(d.action==='review'&&owner&&/^[a-f0-9-]{36}$/i.test(d.id||'')&&['Approved','Declined','Needs scope review'].includes(d.status)&&Number.isSafeInteger(d.cents)&&d.cents>=0){
   const rows=await fetch(b+'development_changes?id=eq.'+d.id+'&project_id=eq.'+project.id,{method:'PATCH',headers:h,body:JSON.stringify({status:d.status,approved_cents:d.cents})});if(!rows.ok||!(await rows.json()).length)throw Error();return reply({success:true});
  }
  return reply({error:'Invalid action.'},400);
 }catch{return reply({error:'Project workspace unavailable.'},503)}
}
