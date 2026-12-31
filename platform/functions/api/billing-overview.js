import {db,base,owner,reply} from '../_lib/purchases.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},403);
 if(!await owner(request,e))return reply({error:'Owner access required.'},401);
 try{
  const get=async path=>{const r=await fetch(base(e)+path,{headers:db(e)});if(!r.ok)throw Error();return r.json()};
  const [inquiries,bookings,quotes,payments]=await Promise.all([
   get('inquiries?select=id,business,name,email,created_at&order=created_at.desc'),
   get('discovery_bookings?select=id,inquiry_id,name,kind,status,starts_at,paid_at&order=starts_at.desc'),
   get('development_quotes?select=id,inquiry_id,business,client_name,status,total_cents&order=created_at.desc'),
   get('development_payments?select=id,quote_id,invoice_number,installment,amount_cents,status,paid_at,email_status&order=created_at.desc')
  ]);
  const group=(rows,key,id)=>rows.filter(r=>r[key]===id);
  const linked=inquiries.map(i=>({...i,bookings:group(bookings,'inquiry_id',i.id),quotes:group(quotes,'inquiry_id',i.id).map(q=>({...q,payments:group(payments,'quote_id',q.id)}))}));
  const unlinkedBookings=bookings.filter(b=>!inquiries.some(i=>i.id===b.inquiry_id));
  const unlinkedQuotes=quotes.filter(q=>!inquiries.some(i=>i.id===q.inquiry_id)).map(q=>({...q,payments:group(payments,'quote_id',q.id)}));
  return reply({inquiries:linked,unlinkedBookings,unlinkedQuotes});
 }catch{return reply({error:'Unable to load linked records.'},503)}
}

