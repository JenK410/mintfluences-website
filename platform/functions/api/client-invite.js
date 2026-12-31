import {db,base,owner,reply,email,uuid} from '../_lib/purchases.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin||!await owner(request,e))return reply({error:'Owner access required.'},401);
 try{
  const d=await request.json();if(!uuid.test(d.quoteId||''))return reply({error:'Invalid quote.'},400);
  const h=db(e),r=await fetch(base(e)+'development_quotes?id=eq.'+d.quoteId,{headers:h});if(!r.ok)throw Error();const [q]=await r.json();
  if(!q?.project_id||!email(q.email))return reply({error:'A paid project is required.'},409);
  const invite=await fetch(e.SUPABASE_URL+'/auth/v1/invite?redirect_to='+encodeURIComponent('https://www.mintfluences.com/login/'),{method:'POST',headers:h,body:JSON.stringify({email:q.email})});
  if(!invite.ok)return reply({error:'Invitation was not accepted. Existing users can sign in or reset their password.'},409);
  return reply({accepted:true});
 }catch{return reply({error:'Invitation unavailable.'},503)}
}
