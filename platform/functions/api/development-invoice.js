import {db,base,reply} from '../_lib/purchases.js';
import {installments} from '../../operations.js';
const escape=s=>String(s||'').replace(/[\r\n]/g,' ').replace(/[^\x20-\x7e]/g,'?').replace(/[()\\]/g,'\\$&');
function pdf(lines){
 const stream='BT /F1 11 Tf 50 790 Td '+lines.slice(0,45).map((l,i)=>(i?'0 -16 Td ':'')+'('+escape(l).slice(0,95)+') Tj').join(' ')+' ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let out='%PDF-1.4\n',offset=[0];objs.forEach((o,i)=>{offset.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const x=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+offset.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF';return out;
}
export async function onRequestGet({request,env:e}){
 const u=new URL(request.url),token=u.searchParams.get('token')||'',id=u.searchParams.get('payment')||'';
 if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-f0-9-]{36}$/.test(id)||!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY)return reply({error:'Invalid link.'},404);
 try{
  const b=base(e),h=db(e),q=await fetch(b+'development_quotes?token=eq.'+token,{headers:h});const [quote]=await q.json();
  if(!quote)return reply({error:'Not found.'},404);
  const r=await fetch(b+'development_payments?id=eq.'+id+'&quote_id=eq.'+quote.id+'&status=eq.Paid',{headers:h});const [p]=await r.json();if(!p)return reply({error:'Not found.'},404);
  const amounts=installments(Number(quote.total_cents),0,quote.schedule),money=n=>'$'+(Number(n)/100).toFixed(2);
  const lines=['MINTFLUENCES | Paid invoice '+p.invoice_number,'CustomerService@mintfluences.com','Client: '+quote.client_name+' / '+quote.business,'Email: '+quote.email,'Project: '+quote.scope,'Base: '+money(quote.base_cents),...(quote.items||[]).map(i=>i.name+' x '+i.quantity+' '+money(i.cents*i.quantity)),'Discount tier: '+quote.tier,'Credit: '+money(quote.credit_cents),'Total project: '+money(quote.total_cents),'Payment: '+money(p.amount_cents),'Date: '+p.paid_at,'Reference: '+p.transaction_ref,'Status: Paid','Installment '+(p.installment+1)+' of '+amounts.length];
  return new Response(pdf(lines),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+p.invoice_number+'.pdf"','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 }catch{return reply({error:'Invoice unavailable.'},503)}
}
