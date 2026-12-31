import {db,base,reply,origin} from '../_lib/purchases.js';
import {brandedMail} from '../_lib/operations.js';
export async function onRequestPost({request,env:e}){
 if(!e.CRON_SECRET||request.headers.get('Authorization')!=='Bearer '+e.CRON_SECRET||!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY)return reply({error:'Unauthorized.'},401);
 const h=db(e),b=base(e),now=new Date().toISOString(),until=new Date(Date.now()+86400000).toISOString();
 try{
  const policy=await fetch(b+'booking_policy?id=eq.1',{headers:h});if(!policy.ok)throw Error();const minutes=(await policy.json())[0]?.reminder_minutes??1440;
  const r=await fetch(b+'discovery_bookings?status=eq.Confirmed&reminded_at=is.null&starts_at=gt.'+now+'&starts_at=lte.'+new Date(Date.now()+minutes*60000).toISOString()+'&limit=100',{headers:h});
  if(!r.ok)throw Error();let sent=0;
  for(const x of await r.json()){
   if(await brandedMail(e,x.email,'Consultation reminder','Scheduled for '+x.starts_at+'. Manage: '+origin+'/booking/?token='+x.token,'reminder-'+x.id)){
    const u=await fetch(b+'discovery_bookings?id=eq.'+x.id,{method:'PATCH',headers:h,body:JSON.stringify({reminded_at:new Date().toISOString()})});if(u.ok)sent++;
   }
  }
  return reply({sent});
 }catch{return reply({error:'Reminder processing failed.'},503)}
}
