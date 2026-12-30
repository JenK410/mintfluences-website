const reply=(d,s=200)=>Response.json(d,{status:s,headers:{'Cache-Control':'no-store'}});
const headers=e=>({apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY});
export async function onRequestGet({request,env}){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY)return reply({available:false});
 try{
  const base=env.SUPABASE_URL, r=await fetch(base+'/rest/v1/homepage_visual?id=eq.1',{headers:headers(env)});
  if(!r.ok)return reply({available:false});const [v]=await r.json();if(!v)return reply({available:false});
  if(!new URL(request.url).searchParams.has('image'))return reply({available:true,alt:v.alt});
  const file=await fetch(base+'/storage/v1/object/authenticated/portfolio-media/'+v.object_key,{headers:headers(env)});
  return file.ok?new Response(file.body,{headers:{'Content-Type':file.headers.get('Content-Type')||'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}):reply({available:false},404);
 }catch{return reply({available:false})}
}
export async function onRequestPost({request,env}){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY||!env.SUPABASE_ANON_KEY||!env.OWNER_USER_ID||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},401);
 const token=request.headers.get('Authorization')?.replace(/^Bearer /,'');if(!token)return reply({error:'Access denied.'},401);
 try{
  const u=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+token}});
  if(!u.ok||(await u.json()).id!==env.OWNER_USER_ID)return reply({error:'Access denied.'},401);
  if(Number(request.headers.get('Content-Length')||0)>5000000)return reply({error:'Image too large.'},413);
  const f=await request.formData(),file=f.get('file'),alt=String(f.get('alt')||'Founder portrait').slice(0,200);
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file?.type];
  if(!ext||!file.size||file.size>4500000)return reply({error:'Choose a JPG, PNG or WebP under 4.5 MB.'},400);
  const key='homepage/'+crypto.randomUUID()+'.'+ext,base=env.SUPABASE_URL;
  const upload=await fetch(base+'/storage/v1/object/portfolio-media/'+key,{method:'POST',headers:{...headers(env),'Content-Type':file.type},body:file});
  if(!upload.ok)return reply({error:'Image upload failed.'},503);
  const save=await fetch(base+'/rest/v1/homepage_visual?on_conflict=id',{method:'POST',headers:{...headers(env),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:1,object_key:key,alt})});
  return save.ok?reply({success:true}):reply({error:'Image setting could not be saved.'},503);
 }catch{return reply({error:'Image request failed.'},400)}
}
