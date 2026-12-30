export const validEmail=s=>typeof s==='string'&&/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(s.trim())&&s.length<=254;
export function emailPayload(env,to,subject,text,reply){
 const from=String(env.FROM_EMAIL||'').trim(),recipient=String(to||'').trim();
 const address=from.match(/<([^<>]+)>$/)?.[1]||from;
 if(!validEmail(address)||!validEmail(recipient))throw Error('Check the configured sender and recipient email addresses.');
 return {from,to:[recipient],subject,text,...(validEmail(reply)?{reply_to:reply.trim()}:{})};
}
export async function sendEmail(env,to,subject,text,reply,key){
 if(!env.RESEND_API_KEY)throw Error('Email provider is not configured.');
 const body=emailPayload(env,to,subject,text,reply);
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(body)});
 if(!r.ok){
  let detail='';try{const j=await r.json();detail=String(j.message||j.name||'').slice(0,240)}catch{}
  throw Error('Email provider returned '+r.status+(detail?' · '+detail:'')+'. Check the verified sender and API key.');
 }
 return true;
}
