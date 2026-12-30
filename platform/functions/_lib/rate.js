export async function allowed(request,env,scope,limit){
 if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY)return false;
 const ip=request.headers.get('CF-Connecting-IP');
 if(!ip)return false;
 try{
  const bytes=new TextEncoder().encode(env.SUPABASE_SERVICE_KEY+'|'+scope+'|'+ip);
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const r=await fetch(env.SUPABASE_URL+'/rest/v1/rpc/consume_request_limit',{method:'POST',headers:{apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_bucket:scope+':'+hash,p_limit:limit})});
  return r.ok&&(await r.json())===true;
 }catch{return false}
}
