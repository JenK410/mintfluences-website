const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function equal(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
export async function onRequestPost({request,env}){
 if(!env.STRIPE_WEBHOOK_SECRET||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_KEY)return new Response('Unavailable',{status:503});
 const sig=request.headers.get('Stripe-Signature')||'',parts=sig.split(',').map(x=>x.split('=')),t=parts.find(x=>x[0]==='t')?.[1];
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return new Response('Invalid signature',{status:400});
 const raw=await request.text(),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(t+'.'+raw)));
 if(!parts.some(([k,v])=>k==='v1'&&v&&equal(v,expected)))return new Response('Invalid signature',{status:400});
 try{
  const event=JSON.parse(raw);if(Boolean(event.livemode)!==Boolean(env.STRIPE_LIVE_ENABLED==='true')||!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return new Response('Ignored');
  const s=event.data.object,after=s.metadata?.after_hours_id;
  if(after){
   if(s.payment_status!=='paid'||s.currency!=='usd'||s.amount_total!==10000||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(after))return new Response('Ignored');
   const headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'};
   const r=await fetch(env.SUPABASE_URL+'/rest/v1/after_hours_requests?id=eq.'+after+'&stripe_session_id=eq.'+encodeURIComponent(s.id)+'&fee_cents=eq.10000',{method:'PATCH',headers,body:JSON.stringify({payment_status:'Paid',status:'Confirmed'})});
   return new Response(r.ok?'OK':'Database unavailable',{status:r.ok?200:503});
  }
  const id=s.metadata?.request_id;if(s.payment_status!=='paid'||s.currency!=='usd'||!Number.isSafeInteger(s.amount_total)||!/^[0-9a-f-]{36}$/i.test(id))return new Response('Ignored');
  const headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json'};
  // Conditional update makes retries safe; amount and currency must match the stored quote.
  const r=await fetch(env.SUPABASE_URL+'/rest/v1/payment_requests?id=eq.'+id+'&amount_cents=eq.'+Number(s.amount_total)+'&status=eq.Pending',{method:'PATCH',headers,body:JSON.stringify({status:'Paid',stripe_session_id:s.id})});
  return new Response(r.ok?'OK':'Database unavailable',{status:r.ok?200:503});
 }catch{return new Response('Invalid event',{status:400})}
}
