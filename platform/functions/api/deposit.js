// Owner creates a test-mode checkout for a quoted amount; live mode is intentionally disabled.
export async function onRequestPost({request,env}){
 const fail=(error,status=400)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 const live=env.STRIPE_LIVE_ENABLED==='true';
 const secret=live?env.STRIPE_LIVE_SECRET:env.STRIPE_TEST_SECRET;
 if(!secret||!secret.startsWith(live?'sk_live_':'sk_test_')||!env.OWNER_USER_ID||!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY||!env.SUPABASE_SERVICE_KEY)return fail('Payments are not configured.',503);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return fail('Access denied.',403);
 try{
  const token=request.headers.get('Authorization')||'';
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(token))return fail('Access denied.',401);
  const auth=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:token}});
  if(!auth.ok||(await auth.json()).id!==env.OWNER_USER_ID)return fail('Access denied.',401);
  const {leadId,quoteCents,kind='Deposit',amountCents}=await request.json();
  if(!/^[0-9a-f-]{36}$/i.test(leadId)||!Number.isSafeInteger(quoteCents)||quoteCents<100||quoteCents>100000000||!['Deposit','Balance','Invoice','Milestone','Maintenance'].includes(kind))return fail('Invalid quote.');
  const amount=kind==='Deposit'?Math.round(quoteCents/2):kind==='Balance'?quoteCents-Math.round(quoteCents/2):amountCents;
  if(!Number.isSafeInteger(amount)||amount<100||amount>100000000)return fail('Invalid payment amount.');
  const headers={apikey:env.SUPABASE_SERVICE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=representation'};
  const lead=await fetch(env.SUPABASE_URL+'/rest/v1/inquiries?id=eq.'+leadId,{headers});
  if(!lead.ok||!(await lead.json()).length)return fail('Lead not found.',404);
  const id=crypto.randomUUID();
  const saved=await fetch(env.SUPABASE_URL+'/rest/v1/payment_requests',{method:'POST',headers,body:JSON.stringify({id,lead_id:leadId,quote_cents:quoteCents,amount_cents:amount,kind})});
  if(!saved.ok)return fail('Unable to prepare payment.',503);
  const origin=new URL(request.url).origin;
  const body=new URLSearchParams({mode:'payment',success_url:origin+'/payment-return/',cancel_url:origin+'/owner/',client_reference_id:id,'metadata[request_id]':id,'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(quoteCents/2),'line_items[0][price_data][product_data][name]':'Mintfluences project deposit (test)','line_items[0][quantity]':'1'});
  body.set('line_items[0][price_data][unit_amount]',String(amount));
  body.set('line_items[0][price_data][product_data][name]','Mintfluences '+kind+(live?'':' (test)'));
  if(kind==='Maintenance'){
   body.set('mode','subscription');
   body.set('line_items[0][price_data][recurring][interval]','month');
  }
  const checkout=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+secret,'Idempotency-Key':id},body});
  if(!checkout.ok)return fail('Checkout could not be created.',503);
  const session=await checkout.json();return Response.json({url:session.url},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail('Checkout could not be created.',503)}
}
