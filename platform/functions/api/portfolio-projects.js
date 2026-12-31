const baseProjects=['cr-candles','remnant-cutz','wallflower-garden'];
const valid=s=>typeof s==='string'&&s.length<=80&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&!baseProjects.includes(s);
const reply=(d,s=200)=>Response.json(d,{status:s,headers:{'Cache-Control':'no-store'}});
const h=e=>({apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'});
export async function onRequestGet({request,env}){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY)return reply({projects:[]});
 const slug=new URL(request.url).searchParams.get('slug');
 if(slug&&!valid(slug))return reply({error:'Invalid project.'},400);
 try{const r=await fetch(env.SUPABASE_URL+'/rest/v1/portfolio_projects?order=sort_order.asc&published=eq.true'+(slug?'&slug=eq.'+slug:''),{headers:h(env)});return r.ok?reply({projects:await r.json()}):reply({projects:[]},503)}catch{return reply({projects:[]},503)}
}
export async function onRequestPost({request,env}){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY||!env.SUPABASE_ANON_KEY||!env.OWNER_USER_ID||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},401);
 const token=request.headers.get('Authorization')?.replace(/^Bearer /,'');if(!token)return reply({error:'Access denied.'},401);
 try{
  const u=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+token}});
  if(!u.ok||(await u.json()).id!==env.OWNER_USER_ID)return reply({error:'Access denied.'},401);
  const d=await request.json(),url=env.SUPABASE_URL+'/rest/v1/portfolio_projects';
  if(d.action==='list'){const r=await fetch(url+'?order=created_at.desc',{headers:h(env)});return r.ok?reply({projects:await r.json()}):reply({error:'Project database unavailable.'},503)}
  if(!valid(d.slug))return reply({error:'Invalid project identifier.'},400);
  if(d.action==='publication'){const r=await fetch(url+'?slug=eq.'+d.slug,{method:'PATCH',headers:h(env),body:JSON.stringify({published:d.published===true,project_status:['Launched','In development','Maintenance'].includes(d.project_status)?d.project_status:'In development',sort_order:Math.max(0,Math.min(9999,Number(d.sort_order)||0))})});return r.ok?reply({success:true}):reply({error:'Update failed.'},503)}
  if(d.action==='feature'){
   const r=await fetch(url+'?slug=eq.'+d.slug,{method:'PATCH',headers:h(env),body:JSON.stringify({enabled:d.enabled===true})});return r.ok?reply({success:true}):reply({error:'Update failed.'},503)
  }
  if(d.action==='update'){const row={name:String(d.name||'').slice(0,120),project_type:String(d.project_type||'').slice(0,100),summary:String(d.summary||'').slice(0,1500),website_url:String(d.website||'').slice(0,500),requirements:String(d.requirements||'').slice(0,4000),approach:String(d.approach||'').slice(0,4000),technology:String(d.technology||'').slice(0,1000),enabled:d.enabled===true,published:d.published===true,project_status:['Launched','In development','Maintenance'].includes(d.project_status)?d.project_status:'In development'};if(!row.name||!row.summary||row.website_url&&!/^https:\/\/[^\s]+$/i.test(row.website_url))return reply({error:'Check project details.'},400);const r=await fetch(url+'?slug=eq.'+d.slug,{method:'PATCH',headers:h(env),body:JSON.stringify(row)});return r.ok?reply({success:true}):reply({error:'Update failed.'},503)}
  if(d.action!=='create')return reply({error:'Invalid action.'},400);
  const clean=(v,n)=>String(v||'').trim().slice(0,n);
  const website=clean(d.website,500);if(website&&!/^https?:\/\/[^\s]+$/i.test(website))return reply({error:'Use a full https website URL.'},400);
  const row={slug:d.slug,name:clean(d.name,120),project_type:clean(d.project_type,100),summary:clean(d.summary,1500),website_url:website,requirements:clean(d.requirements,4000),approach:clean(d.approach,4000),technology:clean(d.technology,1000),enabled:d.enabled===true,published:d.published===true,project_status:['Launched','In development','Maintenance'].includes(d.project_status)?d.project_status:'In development'};
  if(!row.name||!row.project_type||!row.summary)return reply({error:'Name, type and summary are required.'},400);
  const r=await fetch(url,{method:'POST',headers:h(env),body:JSON.stringify(row)});
  return r.ok?reply({project:(await r.json())[0]}):reply({error:'Could not create project. The name may already exist.'},409);
 }catch{return reply({error:'Project request failed.'},400)}
}


