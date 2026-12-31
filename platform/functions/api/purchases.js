import {packages,version,agreement,reply,uuid,token,db,base,email,mail,owner,origin,checkout} from '../_lib/purchases.js';
import {allowed} from '../_lib/rate.js';
import {features,estimate,reviewOnly,basePackages,carePlans,scopeSelection,detailPrompts,fixedExtras,fixedBases} from '../../features.js';
export async function onRequestPost({request,env:e}){
 if(!e.SUPABASE_URL||!e.SUPABASE_SERVICE_KEY||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Access denied.'},403);
 if(Number(request.headers.get('Content-Length')||0)>12000)return reply({error:'Request too large.'},413);
 try{
  const d=await request.json(),b=base(e),h=db(e);
  const get=async filter=>{const r=await fetch(b+'purchase_orders?'+filter,{headers:h});if(!r.ok)throw Error('Unable to load order.');return (await r.json())[0]};
  const insert=async data=>{const r=await fetch(b+'purchase_orders',{method:'POST',headers:h,body:JSON.stringify(data)});if(!r.ok)throw Error('Unable to save order.');return (await r.json())[0]};
  if(d.action==='package')return reply({error:'Direct purchasing is closed. Request a consultation.'},403);
  if(d.action==='package-disabled-legacy'){
   if(!await allowed(request,e,'package',8))return reply({error:'Please try again later.'},429);
   if(!e.TURNSTILE_SECRET||typeof d.token!=='string')return reply({error:'Verification unavailable.'},503);
   const v=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:e.TURNSTILE_SECRET,response:d.token})});
   const check=await v.json();if(!check.success||check.hostname!==new URL(request.url).hostname||check.action!=='purchase')return reply({error:'Verification failed.'},400);
   const p=packages[d.package];
   if(d.accept!==true||d.version!==version||typeof d.signer!=='string'||d.signer.trim().length<2||d.signer.length>120)return reply({error:'A typed signature is required.'},400);
   if(!p||!email(d.email)||typeof d.name!=='string'||!d.name.trim()||d.name.length>120||typeof d.phone!=='string'||!/^\+?[\d\s().-]{7,25}$/.test(d.phone)||!uuid.test(d.requestKey||'')||typeof d.business!=='string'||!d.business.trim()||d.business.length>160||d.accept!==true||!Array.isArray(d.addons)||new Set(d.addons).size!==d.addons.length||d.addons.some(a=>!Object.hasOwn(p.addons,a)))return reply({error:'Check your contact details, package and agreement.'},400);
   const total=p.cents+d.addons.reduce((n,a)=>n+p.addons[a].cents,0);
   const scope=p.scope+' Add-ons: '+(d.addons.map(a=>p.addons[a].title).join(', ')||'None');
   let o=await get('request_key=eq.'+d.requestKey);
   if(!o){try{o=await insert({request_key:d.requestKey,email:d.email.trim(),contact_name:d.name.trim(),phone:d.phone,business:d.business.trim(),title:p.title,scope,total_cents:total,kind:'Package',status:'Accepted',agreement_version:version,accepted_at:new Date().toISOString(),signer_name:d.signer.trim(),signed_agreement:agreement+'\\nScope: '+scope+'\\nTotal USD cents: '+total})}catch{o=await get('request_key=eq.'+d.requestKey)}}
   if(!o||o.email!==d.email.trim()||o.business!==d.business.trim()||o.scope!==scope||Number(o.total_cents)!==total||o.status!=='Accepted')return reply({error:'Order already exists or changed. Start a new request.'},409);
   return reply({url:await checkout(e,o)});
  }
  if(d.action==='estimate'&&d.direct===true)return reply({error:'A consultation and approved quote are required.'},403);
  if(d.action==='estimate'){
   if(!await allowed(request,e,'estimate',8))return reply({error:'Please try again later.'},429);
   if(!e.TURNSTILE_SECRET||typeof d.token!=='string')return reply({error:'Verification unavailable.'},503);
   const v=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:e.TURNSTILE_SECRET,response:d.token})});
   const check=await v.json();if(!check.success||check.hostname!==new URL(request.url).hostname||check.action!=='estimate')return reply({error:'Verification failed.'},400);
   if(!email(d.email)||typeof d.name!=='string'||!d.name.trim()||d.name.length>120||typeof d.phone!=='string'||!/^\+?[\d\s().-]{7,25}$/.test(d.phone)||typeof d.business!=='string'||!d.business.trim()||d.business.length>160||typeof d.timeline!=='string'||!d.timeline.trim()||d.timeline.length>500||!Array.isArray(d.features)||!d.features.length||new Set(d.features).size!==d.features.length||d.features.some(id=>!features.some(f=>f[0]===id)))return reply({error:'Check contact details, features and timeline.'},400);
   const inquiryFields=['goals','audience','requirements','aesthetics','content','existing','constraints'];
   if(inquiryFields.some(k=>d[k]!==undefined&&(typeof d[k]!=='string'||d[k].length>1000)))return reply({error:'Check project details.'},400);
   if(d.direct!==true&&(!d.goals?.trim()||!d.requirements?.trim()))return reply({error:'Describe your goals and functional requirements.'},400);
   const featureDetails=[];
   for(const id of d.features){
    const value=d['detail_'+id];
    if(detailPrompts[id]||(!fixedExtras.has(id)&&!fixedBases.has(id))){
     if(typeof value!=='string'||!value.trim()||value.length>750)return reply({error:'Describe the selected '+features.find(f=>f[0]===id)[1]+' feature.'},400);
     featureDetails.push(features.find(f=>f[0]===id)[1]+': '+value.trim());
    }
   }
   const scope=d.features.map(id=>features.find(f=>f[0]===id)[1]).join(', ')+' | Timeline: '+d.timeline+inquiryFields.filter(k=>d[k]?.trim()).map(k=>'\n'+k+': '+d[k].trim()).join('')+featureDetails.map(v=>'\n'+v).join('');
   if(d.direct===true&&d.features.filter(id=>basePackages.has(id)).length!==1)return reply({error:'Choose one base package for direct checkout.'},400);
   const direct=d.direct===true;
   if(direct&&(typeof d.signer!=='string'||d.signer.trim().length<2||d.signer.length>120))return reply({error:'A typed signature is required.'},400);
   if(direct&&(d.accept!==true||d.version!==version||scopeSelection(d.features,d.custom===true||d.custom==='on').custom||d.features.some(id=>reviewOnly.has(id))))return reply({error:'This scope requires an owner-reviewed proposal.'},400);
   if(!uuid.test(d.requestKey||''))return reply({error:'Invalid request.'},400);
   let o=await get('request_key=eq.'+d.requestKey);
   if(!o){try{o=await insert({request_key:d.requestKey,email:d.email,contact_name:d.name,phone:d.phone,business:d.business,title:'Custom project estimate',scope,total_cents:estimate(d.features),kind:'Proposal',status:direct?'Accepted':'Draft',...(direct?{agreement_version:version,accepted_at:new Date().toISOString(),signer_name:d.signer.trim(),signed_agreement:agreement+'\\nScope: '+scope+'\\nTotal USD cents: '+estimate(d.features)}:{})})}catch{o=await get('request_key=eq.'+d.requestKey)}}
   if(!o||o.email!==d.email||o.scope!==scope||o.business!==d.business||o.status!==(direct?'Accepted':'Draft'))return reply({error:'Request changed. Start a new request.'},409);
   if(direct)return reply({url:await checkout(e,o)});
   await mail(e,e.NOTIFY_EMAIL||'customerservice@mintfluences.com','New custom project inquiry','Review the requested scope in the owner dashboard. Order '+o.id+' · '+scope,'custom-inquiry-'+o.id);
   return reply({success:true,total:estimate(d.features)},201);
  }
  if(['proposal','charge','consultationOrder'].includes(d.action))return reply({error:'Use the consultation-first development workspace.'},403);
  if(['proposal','charge','consultationOrder'].includes(d.action)){
   if(!await owner(request,e))return reply({error:'Owner access required.'},401);
   const kind=['proposal','consultationOrder'].includes(d.action)?'Proposal':d.kind;
   if(d.action==='consultationOrder'&&(d.confirmed!==true||typeof d.contactName!=='string'||!d.contactName.trim()||d.contactName.length>120||typeof d.phone!=='string'||!/^\+?[\d\s().-]{7,25}$/.test(d.phone)||typeof d.timeline!=='string'||!d.timeline.trim()||d.timeline.length>500))return reply({error:'Confirm acceptance and provide contact and timeline details.'},400);
   if(!['Proposal','Balance','Invoice','Maintenance'].includes(kind)||!email(d.email)||typeof d.title!=='string'||!d.title.trim()||d.title.length>160||typeof d.scope!=='string'||!d.scope.trim()||d.scope.length>5000||!Number.isSafeInteger(d.total)||d.total<100||d.total>100000000||!uuid.test(d.requestKey||''))return reply({error:'Invalid proposal or payment details.'},400);
   let parent=null;
   if(kind==='Balance'){
    if(!uuid.test(d.parentId||''))return reply({error:'Enter the paid project order ID.'},400);
    parent=await get('id=eq.'+d.parentId);
    if(!parent||parent.status!=='Paid'||!['Package','Proposal'].includes(parent.kind)||parent.email!==d.email)return reply({error:'Paid project order not found.'},400);
    const existing=await get('parent_id=eq.'+parent.id+'&kind=eq.Balance&status=neq.Cancelled');
    if(existing)return reply({error:'A balance already exists for this project.'},409);
   }
   const total=parent?Number(parent.total_cents)-Math.ceil(Number(parent.total_cents)/2):d.total;
   let o=await get('request_key=eq.'+d.requestKey);
   if(!o)o=await insert({request_key:d.requestKey,email:d.email,business:String(d.business||d.title).slice(0,160),title:d.title.trim(),scope:d.scope.trim()+(d.action==='consultationOrder'?' | Timeline: '+d.timeline:''),total_cents:total,kind,agreement_version:version,parent_id:parent?.id||null,project_id:parent?.project_id||null,...(d.action==='consultationOrder'?{contact_name:d.contactName.trim(),phone:d.phone}:{})});
   const url=origin+'/purchase/?token='+o.access_token;
   const sent=await mail(e,o.email,'Mintfluences proposal and payment approval','Review and approve your '+kind.toLowerCase()+': '+url,'purchase-link-'+o.id);
   return reply({success:true,url,emailSent:sent,id:o.id});
  }
  if(d.action==='list'){
   if(!await owner(request,e))return reply({error:'Owner access required.'},401);
   const r=await fetch(b+'purchase_orders?select=id,business,email,title,scope,kind,total_cents,status,project_id,created_at,intake,project_details,owner_notes,due_at&order=created_at.desc&limit=200',{headers:h});
   const q=await fetch(b+'project_bookings?select=order_id,starts_at,ends_at',{headers:h});
   return r.ok&&q.ok?reply({orders:await r.json(),bookings:await q.json()}):reply({error:'Unable to load orders.'},503);
  }
  if(d.action==='ownerSchedule'){
   if(!await owner(request,e)||!uuid.test(d.id||''))return reply({error:'Owner access required.'},403);
   const start=Date.parse(d.start),end=Date.parse(d.end),due=Date.parse(d.due||d.end);
   if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(due)||end<=start||due<start||due>end)return reply({error:'Invalid project window or due date.'},400);
   const r=await fetch(b+'rpc/owner_reserve_project',{method:'POST',headers:h,body:JSON.stringify({p_order:d.id,p_start:new Date(start).toISOString(),p_end:new Date(end).toISOString()})});
   if(!r.ok||!(await r.json()))return reply({error:'Window unavailable, overlapping, or project not paid.'},409);
   const saved=await fetch(b+'purchase_orders?id=eq.'+d.id,{method:'PATCH',headers:h,body:JSON.stringify({due_at:new Date(due).toISOString()})});
   if(!saved.ok)return reply({error:'Window reserved but due date could not be saved. Retry.'},503);
   const o=await get('id=eq.'+d.id);
   const sent=await mail(e,o.email,'Mintfluences project schedule confirmed','Your project window is '+new Date(start).toLocaleString('en-US',{timeZone:'America/Chicago'})+' to '+new Date(end).toLocaleString('en-US',{timeZone:'America/Chicago'})+' Central.','schedule-'+d.id+'-'+start+'-'+end);
   return reply({success:true,emailSent:sent});
  }
  if(d.action==='ownerDetails'){
   if(!await owner(request,e)||!uuid.test(d.id||''))return reply({error:'Owner access required.'},403);
   const details={};for(const k of ['requirements','aesthetics','deliverables'])details[k]=String(d[k]||'').slice(0,5000);
   const r=await fetch(b+'purchase_orders?id=eq.'+d.id,{method:'PATCH',headers:h,body:JSON.stringify({project_details:details,owner_notes:String(d.notes||'').slice(0,10000)})});
   return r.ok?reply({success:true}):reply({error:'Unable to save project details.'},503);
  }
  if(d.action==='clientPalette'){
   if(!token.test(d.accessToken||'')||!Array.isArray(d.colors)||d.colors.length<1||d.colors.length>3||d.colors.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))||new Set(d.colors.map(c=>c.toLowerCase())).size!==d.colors.length)return reply({error:'Choose one to three distinct colors.'},400);
   const o=await get('access_token=eq.'+d.accessToken);
   if(!o||o.status!=='Paid'||!['Package','Proposal'].includes(o.kind))return reply({error:'Paid project required.'},403);
   const r=await fetch(b+'purchase_orders?id=eq.'+o.id,{method:'PATCH',headers:h,body:JSON.stringify({intake:{...(o.intake||{}),palette:d.colors}})});
   return r.ok?reply({success:true}):reply({error:'Unable to save palette.'},503);
  }
  if(d.action==='approveEstimate'){
   if(!await owner(request,e)||!uuid.test(d.id||''))return reply({error:'Access denied.'},403);
   const o=await get('id=eq.'+d.id+'&status=eq.Draft');
   if(!o||o.kind!=='Proposal'||!Number.isSafeInteger(d.total)||d.total<100||d.total>100000000||typeof d.scope!=='string'||!d.scope.trim()||d.scope.length>5000)return reply({error:'Invalid proposal.'},400);
   const r=await fetch(b+'purchase_orders?id=eq.'+o.id+'&status=eq.Draft',{method:'PATCH',headers:h,body:JSON.stringify({total_cents:d.total,scope:d.scope,agreement_version:version,title:String(d.title||o.title).slice(0,160)})});
   if(!r.ok)return reply({error:'Unable to save proposal.'},503);
   const url=origin+'/purchase/?token='+o.access_token;
   const sent=await mail(e,o.email,'Your Mintfluences proposal','Review and approve your project proposal and pay the 50% deposit: '+url,'purchase-link-'+o.id);
   return reply({success:true,url,emailSent:sent});
  }
  if(['availability','book'].includes(d.action)){
   if(!token.test(d.accessToken||''))return reply({error:'Invalid link.'},404);
   const o=await get('access_token=eq.'+d.accessToken);
   if(!o||o.status!=='Paid'||!['Package','Proposal'].includes(o.kind))return reply({error:'Paid project required.'},403);
   if(d.action==='book'){
    return reply({error:'Launch windows are confirmed by the owner. Please share your preferred launch date in the questionnaire.'},403);
    if(typeof d.start!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(d.start))return reply({error:'Invalid time.'},400);
    const r=await fetch(b+'rpc/reserve_project_window',{method:'POST',headers:h,body:JSON.stringify({p_order:o.id,p_start:d.start})});
    if(!r.ok||!(await r.json()))return reply({error:'That window is unavailable. Choose another.'},409);
    await mail(e,e.NOTIFY_EMAIL,'Project scheduled',o.title+' · '+d.start);
    return reply({success:true});
   }
   const r=await fetch(b+'project_bookings?select=order_id,starts_at,ends_at&ends_at=gt.'+encodeURIComponent(new Date().toISOString()),{headers:h});
   if(!r.ok)throw Error('Availability unavailable.');
   const bookings=await r.json(),existing=bookings.find(x=>x.order_id===o.id);
   const slots=[];
   for(let i=2;i<=90;i++){
    const day=new Date(Date.now()+i*86400000);
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(day);
    const parts=Object.fromEntries(date.map(x=>[x.type,x.value]));
    const iso=parts.year+'-'+parts.month+'-'+parts.day;
    if([0,5,6].includes(new Date(iso+'T12:00:00Z').getUTCDay()))continue;
    const noon=new Date(iso+'T16:00:00Z');
    const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'2-digit',hourCycle:'h23'}).format(noon));
    const start=new Date(noon.getTime()+(10-hour)*3600000),end=new Date(start.getTime()+48*3600000);
    if(!bookings.some(x=>Date.parse(x.starts_at)<end&&Date.parse(x.ends_at)>start))slots.push(start.toISOString());
   }
   return reply({slots,booked:existing?.starts_at||null});
  }
  if(d.action==='communication'){
   if(!token.test(d.accessToken||'')||!['Consultation','Updates'].includes(d.preference))return reply({error:'Invalid preference.'},400);
   const o=await get('access_token=eq.'+d.accessToken);
   if(!o||o.status!=='Paid'||!['Package','Proposal'].includes(o.kind))return reply({error:'Paid project required.'},403);
   const r=await fetch(b+'purchase_orders?id=eq.'+o.id,{method:'PATCH',headers:h,body:JSON.stringify({communication:d.preference})});
   if(!r.ok)return reply({error:'Unable to save preference.'},503);
   return reply({success:true});
  }
  if(d.action==='maintenance'){
   if(!token.test(d.accessToken||'')||!uuid.test(d.requestKey||'')||d.accept!==true||d.version!==version||typeof d.signer!=='string'||d.signer.trim().length<2||d.signer.length>120)return reply({error:'Signed approval required.'},400);
   const parent=await get('access_token=eq.'+d.accessToken);
   if(!parent||parent.status!=='Paid'||!['Package','Proposal'].includes(parent.kind))return reply({error:'Paid project required.'},403);
   const plans=Object.fromEntries(carePlans.map(([name,cents])=>[name,cents])),amount=plans[d.plan];
   if(!Number.isSafeInteger(amount))return reply({error:'Invalid care plan.'},400);
   let o=await get('parent_id=eq.'+parent.id+'&kind=eq.Maintenance&status=neq.Cancelled');
   if(o&&o.title!==d.plan+' Care')return reply({error:'A care plan already exists. Contact Mintfluences to change it.'},409);
   if(!o){
    try{o=await insert({request_key:d.requestKey,email:parent.email,business:parent.business,title:d.plan+' Care',scope:'Monthly '+d.plan+' Care. Recurs monthly until cancelled before the next renewal. Contact customerservice@mintfluences.com to cancel.',total_cents:amount,kind:'Maintenance',parent_id:parent.id,project_id:parent.project_id,status:'Accepted',agreement_version:version,accepted_at:new Date().toISOString(),signer_name:d.signer.trim(),signed_agreement:'Monthly '+d.plan+' Care · $'+amount/100+'/month. Recurs monthly until cancelled before next renewal. Signed by '+d.signer.trim()})}catch{throw Error('Unable to create maintenance order. Contact Mintfluences if a plan already exists.')}
   }
   if(o.status==='Paid')return reply({error:'Maintenance is already active.'},409);
   return reply({url:await checkout(e,o)});
  }
  if(['review','accept','intake'].includes(d.action)){
   if(!token.test(d.accessToken||''))return reply({error:'Invalid link.'},404);
   const o=await get('access_token=eq.'+d.accessToken);
   if(!o||o.status==='Cancelled')return reply({error:'Link unavailable.'},404);
   if(d.action==='review'){
    const q=await fetch(b+'project_bookings?order_id=eq.'+o.id+'&select=starts_at,ends_at',{headers:h});
    const booking=q.ok?(await q.json())[0]:null;
    return reply({title:o.title,scope:o.scope,total:o.total_cents,kind:o.kind,status:o.status,version,agreement,booking,due:o.due_at});
   }
   if(d.action==='accept'){
    if(!o.accepted_at||!o.signed_agreement)return reply({error:'New projects require a completed consultation and approved quote.'},403);
    if(d.accept!==true||d.version!==version||typeof d.signer!=='string'||d.signer.trim().length<2||d.signer.length>120||o.status==='Paid'||o.kind==='Proposal'&&o.agreement_version!==version)return reply({error:'Agreement signature required or order unavailable.'},409);
    const r=await fetch(b+'purchase_orders?id=eq.'+o.id+'&status=in.(Draft,Accepted)',{method:'PATCH',headers:h,body:JSON.stringify({status:'Accepted',agreement_version:version,accepted_at:o.accepted_at||new Date().toISOString(),signer_name:d.signer.trim(),signed_agreement:agreement+'\\nScope: '+o.scope+'\\nTotal USD cents: '+o.total_cents})});
    if(!r.ok)return reply({error:'Unable to record approval.'},503);
    return reply({url:await checkout(e,o)});
   }
   if(o.status!=='Paid'||!o.project_id||!d.intake||typeof d.intake!=='object')return reply({error:'Payment required.'},403);
   const intake={...(o.intake||{})};for(const k of ['business','audience','goals','content','domain','contact','timeline'])intake[k]=String(d.intake[k]||'').slice(0,2000);
   if(!intake.business||!intake.contact||!intake.goals)return reply({error:'Complete required fields.'},400);
   const r=await fetch(b+'purchase_orders?id=eq.'+o.id,{method:'PATCH',headers:h,body:JSON.stringify({intake})});
   return r.ok?reply({success:true}):reply({error:'Unable to save intake.'},503);
  }
  return reply({error:'Unknown action.'},400);
 }catch(err){return reply({error:err.message||'Purchase unavailable.'},503)}
}


