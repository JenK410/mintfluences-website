import {db,base,owner,reply,uuid} from '../_lib/purchases.js';
import {brandedMail} from '../_lib/operations.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin||!await owner(request,e))return reply({error:'Owner access required.'},401);
 try{
  const d=await request.json(),h=db(e),b=base(e);
  if(!uuid.test(d.id||''))return reply({error:'Invalid message.'},400);
  const r=await fetch(b+'delivery_history?id=eq.'+d.id,{headers:h});if(!r.ok)throw Error();const [m]=await r.json();
  if(!m||m.status!=='Failed'||!m.message_body)return reply({error:'No recoverable message body. Resend from the originating record.'},409);
  const sent=await brandedMail(e,m.recipient,m.subject,m.message_body,m.idempotency_key||'retry-'+m.id);
  return sent?reply({accepted:true}):reply({error:'Provider did not accept the message.'},503);
 }catch{return reply({error:'Retry unavailable.'},503)}
}
