const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||!e.SUPABASE_ANON_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},401);
 const token=request.headers.get('Authorization');
 if(!token?.startsWith('Bearer '))return reply({error:'Sign in required.'},401);
 try{
  const auth=await fetch(e.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:e.SUPABASE_ANON_KEY,Authorization:token}});
  if(!auth.ok)return reply({error:'Sign in required.'},401);
  const user=await auth.json(),isOwner=Boolean(e.OWNER_USER_ID&&user.id===e.OWNER_USER_ID);
  const h={apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'};
  const base=e.SUPABASE_URL+'/rest/v1/';
  if(request.headers.get('Content-Type')?.includes('multipart/form-data')){
   if(Number(request.headers.get('Content-Length')||0)>20000000)return reply({error:'File too large.'},413);
   const form=await request.formData(),id=form.get('projectId'),file=form.get('file');
   if(!uuid.test(id||'')||!file?.size||file.size>19000000||!['application/pdf','image/png','image/jpeg','image/webp','text/plain'].includes(file.type))return reply({error:'Choose a PDF, image or text file under 19 MB.'},400);
   const p=await fetch(base+'client_projects?id=eq.'+id,{headers:h});
   const [project]=p.ok?await p.json():[];
   if(!project||(!isOwner&&project.client_user_id!==user.id))return reply({error:'Access denied.'},403);
   const key=id+'/'+crypto.randomUUID(),storage=e.SUPABASE_URL+'/storage/v1/object/';
   const put=await fetch(storage+'client-files/'+key,{method:'POST',headers:{apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY,'Content-Type':file.type},body:file});
   if(!put.ok)return reply({error:'Upload failed.'},503);
   const save=await fetch(base+'project_items',{method:'POST',headers:h,body:JSON.stringify({project_id:id,kind:'File',body:String(file.name).slice(0,200),object_key:key})});
   if(!save.ok){await fetch(storage+'client-files',{method:'DELETE',headers:h,body:JSON.stringify({prefixes:[key]})});return reply({error:'Could not save file.'},503)}
   return reply({success:true});
  }
  const d=await request.json();
  if(d.action==='download'&&uuid.test(d.itemId||'')){
   const item=await fetch(base+'project_items?id=eq.'+d.itemId+'&kind=eq.File',{headers:h});
   const [file]=item.ok?await item.json():[];
   if(!file?.object_key)return reply({error:'File not found.'},404);
   const p=await fetch(base+'client_projects?id=eq.'+file.project_id,{headers:h});
   const [project]=p.ok?await p.json():[];
   if(!project||(!isOwner&&project.client_user_id!==user.id))return reply({error:'Access denied.'},403);
   const r=await fetch(e.SUPABASE_URL+'/storage/v1/object/authenticated/client-files/'+file.object_key,{headers:{apikey:e.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+e.SUPABASE_SERVICE_KEY}});
   if(!r.ok)return reply({error:'File unavailable.'},503);
   return reply({data:Array.from(new Uint8Array(await r.arrayBuffer()))});
  }
  if(d.action==='update-project'&&isOwner&&uuid.test(d.projectId||'')){
   if(!['Planning','In progress','Review','Complete','Maintenance'].includes(d.status))return reply({error:'Invalid status.'},400);
   const r=await fetch(base+'client_projects?id=eq.'+d.projectId,{method:'PATCH',headers:h,body:JSON.stringify({status:d.status})});
   return r.ok?reply({success:true}):reply({error:'Update failed.'},503);
  }
  if(d.action==='list'){
   const p=await fetch(base+'client_projects?order=created_at.desc'+(isOwner?'':'&client_user_id=eq.'+user.id),{headers:h});
   if(!p.ok)throw Error();const projects=await p.json();
   let items=[];
   if(projects.length){const r=await fetch(base+'project_items?project_id=in.('+projects.map(x=>x.id).join(',')+')&order=created_at.desc',{headers:h});if(!r.ok)throw Error();items=await r.json()}
   return reply({projects,items,owner:isOwner});
  }
  if(d.action==='create-project'&&isOwner){
   if(!uuid.test(d.clientUserId||'')||typeof d.title!=='string'||!d.title.trim()||d.title.length>160)return reply({error:'Invalid project.'},400);
   const r=await fetch(base+'client_projects',{method:'POST',headers:h,body:JSON.stringify({client_user_id:d.clientUserId,title:d.title.trim(),summary:String(d.summary||'').slice(0,3000)})});
   return r.ok?reply({success:true}):reply({error:'Project could not be saved.'},400);
  }
  if(d.action==='item'&&uuid.test(d.projectId||'')){
   const p=await fetch(base+'client_projects?id=eq.'+d.projectId,{headers:h});
   const [project]=p.ok?await p.json():[];
   if(!project||(!isOwner&&project.client_user_id!==user.id))return reply({error:'Access denied.'},403);
   const kinds=isOwner?['Update','Proposal','Invoice','Revision','Support']:['Revision','Support'];
   if(!kinds.includes(d.kind)||typeof d.body!=='string'||!d.body.trim()||d.body.length>5000)return reply({error:'Invalid message.'},400);
   const r=await fetch(base+'project_items',{method:'POST',headers:h,body:JSON.stringify({project_id:d.projectId,kind:d.kind,body:d.body.trim()})});
   return r.ok?reply({success:true}):reply({error:'Could not save message.'},503);
  }
  if(d.action==='outreach'&&isOwner){
   if(typeof d.business!=='string'||!d.business.trim()||d.business.length>160)return reply({error:'Invalid business.'},400);
   const r=await fetch(base+'outreach',{method:'POST',headers:h,body:JSON.stringify({business:d.business,contact:String(d.contact||'').slice(0,254),notes:String(d.notes||'').slice(0,3000)})});
   return r.ok?reply({success:true}):reply({error:'Could not save outreach.'},503);
  }
  if(d.action==='outreach-list'&&isOwner){
   const r=await fetch(base+'outreach?order=created_at.desc&limit=200',{headers:h});
   return r.ok?reply({outreach:await r.json()}):reply({error:'Unavailable.'},503);
  }
  return reply({error:'Access denied.'},403);
 }catch{return reply({error:'Workspace unavailable.'},503)}
}
