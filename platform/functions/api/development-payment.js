import {stripeConfig} from '../_lib/stripe-config.js';
import {db,base,owner,email,uuid,token,reply,origin} from '../_lib/purchases.js';
import {audit,brandedMail} from '../_lib/operations.js';
import {installments} from '../../operations.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},403);
 const b=base(e),h=db(e);
 const get=async path=>{const r=await fetch(b+path,{headers:h});if(!r.ok)throw Error('Database unavailable.');return r.json()};
 const save=async(path,data,method='POST')=>{const r=await fetch(b+path,{method,headers:h,body:JSON.stringify(data)});if(!r.ok)throw Error('Unable to save payment request.');return r.json()};
 try{
  const d=await request.json();if(!await owner(request,e))return reply({error:'Owner access required.'},401);
  if(!uuid.test(d.quoteId||''))return reply({error:'Invalid quote.'},400);
  const [q]=await get('development_quotes?id=eq.'+d.quoteId);
  if(!q||q.status!=='Signed'||!q.signed_at||!q.approved_at||Date.parse(q.expires_at)<Date.now())return reply({error:'A signed, approved quote is required.'},409);
  if(!Number.isInteger(d.installment)||d.installment<0||d.installment>=q.schedule.length)return reply({error:'Invalid installment.'},400);
  const amounts=installments(Number(q.total_cents),0,q.schedule);
  const previous=await get('development_payments?quote_id=eq.'+q.id+'&order=installment.asc');
  if(previous.some(p=>p.installment<d.installment&&p.status!=='Paid')||Array.from({length:d.installment},(_,i)=>i).some(i=>!previous.some(p=>p.installment===i&&p.status==='Paid')))return reply({error:'Complete earlier installments first.'},409);
  let p=previous.find(x=>x.installment===d.installment);
  if(p?.status==='Paid')return reply({error:'This installment is already paid.'},409);
  if(d.action==='send'&&p?.checkout_url){
   const sent=await brandedMail(e,q.email,'Mintfluences payment request',p.invoice_number+' · '+p.checkout_url,'resend-'+p.id+'-'+crypto.randomUUID());
   await save('development_payments?id=eq.'+p.id,{email_status:sent?'Accepted':'Failed'},'PATCH');
   return reply({url:p.checkout_url,emailSent:sent});
  }
  if(d.action!=='create')return reply({error:'Create or resend a payment request.'},400);
  const stripe=stripeConfig(e);if(!stripe)return reply({error:'Stripe is not configured.'},503);
  if(!p){[p]=await save('development_payments',{quote_id:q.id,installment:d.installment,amount_cents:amounts[d.installment]})}
  if(p.checkout_url&&p.status==='Requested'&&(!p.expires_at||Date.parse(p.expires_at)>Date.now()))return reply({url:p.checkout_url,emailSent:false});
  if(p.checkout_url)return reply({error:'This payment link expired. Contact the administrator to renew it safely.'},409);
  const reserve=await fetch(b+'rpc/reserve_development_launch',{method:'POST',headers:h,body:JSON.stringify({p_id:p.id})});
  if(!reserve.ok||!(await reserve.json()))return reply({error:'Launch places are unavailable. Prepare a revised quote before requesting payment.'},409);
  const body=new URLSearchParams({expires_at:String(Math.floor(Date.now()/1000)+1860),mode:'payment',customer_email:q.email,success_url:origin+'/payment-return/',cancel_url:origin+'/quote/?token='+q.token,'metadata[development_payment_id]':p.id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(p.amount_cents),'line_items[0][price_data][product_data][name]':q.business+' · '+p.invoice_number,'line_items[0][quantity]':'1'});
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+stripe.key,'Idempotency-Key':'development-'+p.id},body});
  if(!r.ok)return reply({error:'Stripe rejected the checkout request.'},503);
  const session=await r.json();await save('development_payments?id=eq.'+p.id,{stripe_session:session.id,checkout_url:session.url,expires_at:new Date(Number(session.expires_at)*1000).toISOString()},'PATCH');
  const sent=await brandedMail(e,q.email,'Mintfluences payment request',p.invoice_number+' · '+session.url,'development-request-'+p.id);
  await save('development_payments?id=eq.'+p.id,{email_status:sent?'Accepted':'Failed'},'PATCH');
  await audit(e,'Payment requested',p.id);return reply({url:session.url,emailSent:sent});
 }catch(err){return reply({error:err.message||'Payment request failed.'},400)}
}
