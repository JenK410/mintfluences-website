import {db,base,owner,reply,uuid} from '../_lib/purchases.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin||!await owner(request,e))return reply({error:'Owner access required.'},401);
 try{
  const d=await request.json(),h=db(e),b=base(e);
  if(d.action==='summary'){
   const paths=['inquiries?select=status','discovery_bookings?select=status,starts_at','development_quotes?select=status,total_cents,tier','development_payments?select=status,amount_cents','delivery_history?select=status','development_referrals?select=approved'];
   const [leads,bookings,quotes,payments,mail,refs]=await Promise.all(paths.map(async p=>{const r=await fetch(b+p,{headers:h});if(!r.ok)throw Error();return r.json()}));
   return reply({newInquiries:leads.filter(x=>x.status==='New').length,upcomingConsultations:bookings.filter(x=>x.status==='Confirmed'&&Date.parse(x.starts_at)>Date.now()).length,quotesAwaiting:quotes.filter(x=>x.status==='Sent').length,signaturesAwaiting:quotes.filter(x=>x.status==='Approved').length,depositPending:quotes.filter(x=>x.status==='Signed').length,paidCents:payments.filter(x=>x.status==='Paid').reduce((a,x)=>a+Number(x.amount_cents),0),failedNotifications:mail.filter(x=>x.status==='Failed').length,qualifiedReferrals:refs.filter(x=>x.approved).length});
  }
  if(d.action==='history'&&uuid.test(d.quoteId||'')){const r=await fetch(b+'development_quote_versions?quote_id=eq.'+d.quoteId+'&order=created_at.desc',{headers:h});if(!r.ok)throw Error();return reply({versions:await r.json()})}
  return reply({error:'Unknown action.'},400);
 }catch{return reply({error:'Unable to load owner information.'},503)}
}
