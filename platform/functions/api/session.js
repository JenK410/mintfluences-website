export async function onRequestPost({request,env}){
 const fail=()=>Response.json({error:'Sign in failed.'},{status:401,headers:{'Cache-Control':'no-store'}});
 if(!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY||!env.OWNER_USER_ID)return fail();
 if(request.headers.get('Origin')!==new URL(request.url).origin)return fail();
 if(!env.LOGIN_RATE_LIMIT)return fail();
 const rate=await env.LOGIN_RATE_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
 if(!rate.success)return fail();
 try{const {email,password}=await request.json();if(typeof email!=='string'||typeof password!=='string'||email.length>254||password.length>256)return fail();
 const r=await fetch(env.SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:env.SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 if(!r.ok)return fail();const j=await r.json();if(j.user?.id!==env.OWNER_USER_ID)return fail();
 return Response.json({token:j.access_token},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail()}
}
