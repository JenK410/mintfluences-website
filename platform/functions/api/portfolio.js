const projects=['cr-candles','remnant-cutz','wallflower-garden'];
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers=e=>({apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY});
const ready=e=>e.SUPABASE_URL&&e.SUPABASE_SERVICE_KEY;
async function known(project,env){if(projects.includes(project))return true;if(typeof project!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project)||project.length>80)return false;try{const r=await fetch(env.SUPABASE_URL+'/rest/v1/portfolio_projects?select=slug&slug=eq.'+project,{headers:headers(env)});return r.ok&&(await r.json()).length>0}catch{return false}}
export async function onRequestGet({request,env}) {
 if(!ready(env))return reply({media:[]});
 const u=new URL(request.url), project=u.searchParams.get('project'), id=u.searchParams.get('id');
 if(u.searchParams.get('featured')==='true'){
  try{const r=await fetch(env.SUPABASE_URL+'/rest/v1/featured_projects?select=project,enabled,sort_order&order=sort_order.asc',{headers:headers(env)});return r.ok?reply({featured:await r.json()}):reply({error:'Featured projects unavailable.'},503)}catch{return reply({error:'Featured projects unavailable.'},503)}
 }
 if(!await known(project,env)||(id&&!uuid.test(id)))return reply({error:'Invalid request.'},400);
 try {
  const r=await fetch(env.SUPABASE_URL+'/rest/v1/portfolio_media?select=id,object_key,media_type,caption,sort_order&published=eq.true&project=eq.'+project+(id?'&id=eq.'+id:'&order=sort_order.asc'),{headers:headers(env)});
  if(!r.ok)return reply({media:[]});
  const rows=await r.json();
  if(!id)return reply({media:rows.map(({id,media_type,caption,sort_order})=>({id,media_type,caption,sort_order}))});
  if(!rows.length)return reply({error:'Not found.'},404);
  const file=await fetch(env.SUPABASE_URL+'/storage/v1/object/authenticated/portfolio-media/'+rows[0].object_key,{headers:headers(env)});
  if(!file.ok)return reply({error:'Not found.'},404);
  return new Response(file.body,{headers:{'Content-Type':file.headers.get('Content-Type')||'application/octet-stream','Cache-Control':'private, max-age=60','X-Content-Type-Options':'nosniff'}});
 }catch{return reply({error:'Media unavailable.'},503)}
}
export async function onRequestPost({request,env}) {
 if(!ready(env)||!env.SUPABASE_ANON_KEY||!env.OWNER_USER_ID||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},401);
 const token=request.headers.get('Authorization')?.replace(/^Bearer /,'');
 if(!token)return reply({error:'Access denied.'},401);
 try{
  const user=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+token}});
  if(!user.ok||(await user.json()).id!==env.OWNER_USER_ID)return reply({error:'Access denied.'},401);
  const base=env.SUPABASE_URL+'/rest/v1/portfolio_media', h={...headers(env),'Content-Type':'application/json',Prefer:'return=representation'};
  if(request.headers.get('Content-Type')?.includes('multipart/form-data')){
   if(Number(request.headers.get('Content-Length')||0)>25000000)return reply({error:'File too large.'},413);
   const f=await request.formData(), project=f.get('project'), file=f.get('file'), caption=String(f.get('caption')||'').slice(0,300);
   const ext={'image/webp':'webp','image/png':'png','image/jpeg':'jpg','video/mp4':'mp4','video/webm':'webm'}[file?.type];
   if(!await known(project,env)||!ext||!file.size||file.size>24000000)return reply({error:'Choose a supported image or video under 24 MB.'},400);
   const key=project+'/'+crypto.randomUUID()+'.'+ext;
   const upload=await fetch(env.SUPABASE_URL+'/storage/v1/object/portfolio-media/'+key,{method:'POST',headers:{...headers(env),'Content-Type':file.type},body:file});
   if(!upload.ok)return reply({error:'Upload failed.'},503);
   const save=await fetch(base,{method:'POST',headers:h,body:JSON.stringify({project,object_key:key,media_type:file.type.startsWith('video/')?'video':'image',caption,published:true})});
   if(!save.ok){await fetch(env.SUPABASE_URL+'/storage/v1/object/portfolio-media',{method:'DELETE',headers:headers(env),body:JSON.stringify({prefixes:[key]})});return reply({error:'Could not save media.'},503)}
   return reply({success:true});
  }
  const d=await request.json();
  if(d.action==='featuredList'){
   const r=await fetch(env.SUPABASE_URL+'/rest/v1/featured_projects?order=sort_order.asc',{headers:h});
   return r.ok?reply({featured:await r.json()}):reply({error:'Unable to load featured settings.'},503);
  }
  if(d.action==='featuredUpdate'){
   if(!projects.includes(d.project)||typeof d.enabled!=='boolean'||!Number.isInteger(d.sort_order)||d.sort_order<0||d.sort_order>9999)return reply({error:'Invalid featured settings.'},400);
   const r=await fetch(env.SUPABASE_URL+'/rest/v1/featured_projects?project=eq.'+d.project,{method:'PATCH',headers:h,body:JSON.stringify({enabled:d.enabled,sort_order:d.sort_order})});
   return r.ok?reply({success:true}):reply({error:'Unable to save featured settings.'},503);
  }
  if(!await known(d.project,env))return reply({error:'Invalid project.'},400);
  if(d.action==='list'){
   const r=await fetch(base+'?project=eq.'+d.project+'&order=sort_order.asc,created_at.asc',{headers:headers(env)});
   if(!r.ok)return reply({error:'Media database unavailable.'},503);
   return reply({media:await r.json()});
  }
  if(!uuid.test(d.id||''))return reply({error:'Invalid media ID.'},400);
  const patch=d.action==='remove'?{published:false}:d.action==='update'?{caption:String(d.caption||'').slice(0,300),sort_order:Math.max(0,Math.min(9999,Math.trunc(Number(d.sort_order)||0))),published:d.published===true}:null;
  if(!patch)return reply({error:'Invalid action.'},400);
  const r=await fetch(base+'?id=eq.'+d.id+'&project=eq.'+d.project,{method:'PATCH',headers:h,body:JSON.stringify(patch)});
  if(!r.ok)return reply({error:'Update failed.'},503);
  return reply({success:true});
 }catch{return reply({error:'Media request failed.'},400)}
}

