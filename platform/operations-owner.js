import {mountQuoteBuilder} from './quote-builder.js';
import {developmentPlans} from './operations.js';
export function mountOperations(panel,token){
 const area=document.createElement('section'),nav=document.createElement('div'),msg=document.createElement('p'),body=document.createElement('div');
 const h=document.createElement('h2');h.textContent='Development operations';msg.setAttribute('role','status');area.append(h,nav,msg,body);panel.prepend(area);
 const call=async(path,data)=>{const r=await fetch('/api/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
 const add=(tag,text,parent=body)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
 const button=(label,fn,parent=body)=>{const b=add('button',label,parent);b.type='button';b.onclick=async()=>{try{await fn()}catch(e){msg.textContent=e.message}};return b};
 const tabs=['Pipeline','Consultations','Availability','Quotes & agreements','Payments & invoices','Discounts','Email history','Launch readiness','Audit'];
 async function render(tab){
  const data=await call('operations',{action:'list'});body.replaceChildren();
  if(tab==='Pipeline'){const metrics=await call('launch-operations',{action:'summary'});for(const [k,v] of Object.entries(metrics))add('p',k+': '+v);for(const q of data.quotes){const row=add('article',q.business+' · '+q.client_name+' · '+q.status);if(q.project_id)button('Invite client to workspace',async()=>{if(confirm('Send a workspace invitation to the client on this paid project?')){await call('client-invite',{quoteId:q.id});msg.textContent='Invitation accepted by authentication provider.'}},row)}for(const b of data.bookings)add('p',b.name+' · '+b.kind+' · '+b.status)}
  if(tab==='Consultations')for(const b of data.bookings){const row=add('article',b.name+' · '+b.kind+' · '+new Date(b.starts_at).toLocaleString()+' · '+b.status);if(b.status==='Completed'&&b.name.toLowerCase().includes('qa'))button('Archive QA record',async()=>{if(confirm('Archive this QA booking and retain history?')){await call('discovery',{action:'archive-qa',id:b.id,confirm:true});await render(tab)}},row);if(b.status==='Confirmed')for(const s of ['Completed','Cancelled','No-show'])button(s,async()=>{await call('discovery',{action:'status',id:b.id,status:s});await render(tab)},row)}
  if(tab==='Availability'){const f=add('form','');f.innerHTML='<label>Start<input name="start" type="datetime-local" required></label><label>End<input name="end" type="datetime-local" required></label><button>Add working window</button>';f.onsubmit=async e=>{e.preventDefault();try{await call('discovery',{action:'window',start:new Date(f.elements.start.value).toISOString(),end:new Date(f.elements.end.value).toISOString()});msg.textContent='Window saved.'}catch(err){msg.textContent=err.message}};add('p','All recurring hours use America/Chicago. Add separate windows around breaks.');
   const rec=add('form','');rec.innerHTML='<h3>Recurring availability</h3><label>First date<input name="start" type="date" required></label><label>Days to generate<input name="days" type="number" min="1" max="90" value="30"></label><label>Weekdays (0 Sunday to 6 Saturday)<input name="weekdays" value="1,2,3,4,5" required></label><label>From<input name="from" type="time" value="10:00" required></label><label>To<input name="to" type="time" value="18:00" required></label><label>Holidays and time off (YYYY-MM-DD, comma separated)<input name="excluded"></label><button>Generate windows</button>';
   rec.onsubmit=async e=>{e.preventDefault();const f=rec.elements;try{const r=await call('discovery',{action:'recurring',start:f.start.value,days:Number(f.days.value),weekdays:f.weekdays.value.split(',').map(Number),from:f.from.value,to:f.to.value,excluded:f.excluded.value.split(',').map(x=>x.trim())});msg.textContent=r.count+' windows added.'}catch(err){msg.textContent=err.message}}}
  if(tab==='Quotes & agreements'){
   const f=add('form','');f.innerHTML='<label>Client name<input name="name" required></label><label>Business<input name="business" required></label><label>Email<input name="email" type="email" required></label><label>Package<select name="packageId"></select></label><label>Scope<textarea name="scope" required></textarea></label><label>Exclusions<textarea name="exclusions"></textarea></label><label>Completion date<input name="completion" type="date"></label><label>Revisions<input name="revisions" type="number" min="0" max="20" value="2"></label><label>Expiration<input name="expires" type="datetime-local" required></label><label>Schedule<select name="schedule"><option value="50,50">50 / 50</option><option value="40,30,30">40 / 30 / 30</option></select></label><label>Additional services<textarea name="items">[]</textarea></label><button name="draft">Save draft</button> <button name="send">Send quote</button>';
   for(const p of developmentPlans)f.elements.packageId.add(new Option(p.name,p.id));
   const linked=await call('billing-overview',{});
   const label=document.createElement('label');label.textContent='Link existing inquiry';const select=document.createElement('select');select.name='inquiryId';select.add(new Option('Select an inquiry (optional)',''));
   for(const i of linked.inquiries)select.add(new Option(i.business+' · '+i.email,i.id));
   label.append(select);f.prepend(label);
   select.onchange=()=>{const i=linked.inquiries.find(x=>x.id===select.value);if(i){f.elements.name.value=i.name;f.elements.business.value=i.business;f.elements.email.value=i.email}};
   const builder=mountQuoteBuilder(f);
   f.onsubmit=async e=>{e.preventDefault();try{const d=Object.fromEntries(new FormData(f));d.items=JSON.parse(f.elements.items.value);for(const k of ['complexity','rush','hours'])d[k]=Number(d[k]||0);d.laborCents=Math.round(Number(d.laborCents||0)*100);for(const k of ['feeBps','marginBps'])d[k]=Math.round(Number(d[k]||0)*100);d.capacityConfirmed=f.elements.capacityConfirmed.checked;d.overrideMinimum=f.elements.overrideMinimum.checked;d.schedule=f.elements.schedule.value.split(',').map(Number);d.expires=new Date(d.expires).toISOString();const r=await call('operations',{...d,id:f.dataset.id,action:e.submitter.name});msg.textContent=e.submitter.name==='send'?(r.emailSent?'Email accepted.':'Email failed. Copy '+r.url):'Draft saved.';await render(tab)}catch(err){msg.textContent=err.message}};
   for(const q of data.quotes){const row=add('article',q.business+' · '+q.status+' · $'+(q.total_cents/100).toFixed(2));
    button('Version history',async()=>{const r=await call('launch-operations',{action:'history',quoteId:q.id});for(const v of r.versions)add('pre',JSON.stringify(v.snapshot,null,2),row)},row);
    if(['Draft','Sent'].includes(q.status))button('Withdraw',async()=>{if(confirm('Withdraw this unsigned quote?')){await call('operations',{action:'withdraw',id:q.id});await render(tab)}},row);
    if(['Draft','Sent'].includes(q.status))button('Edit quote',async()=>{for(const k of ['name','business','email','scope','exclusions','completion','revisions']){const v={name:q.client_name,completion:q.completion_date}[k]??q[k];f.elements[k].value=v??''}f.elements.packageId.value=q.package_id;f.elements.schedule.value=q.schedule.join(',');builder.reset(q.items);f.elements.expires.value=new Date(new Date(q.expires_at).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);f.elements.inquiryId.value=q.inquiry_id||'';f.dataset.id=q.id;msg.textContent='Editing quote.'},row);
   }
  }
  if(tab==='Payments & invoices'){
   const linked=await call('billing-overview',{});
   const showBooking=(b,parent)=>add('p','Consultation · '+b.kind+' · '+new Date(b.starts_at).toLocaleString()+' · '+b.status,parent);
   const showQuote=(q,parent)=>{
    const row=add('article',q.business+' · Quote '+q.status+' · $'+(q.total_cents/100).toFixed(2),parent);
    for(const p of q.payments)add('p',p.invoice_number+' · Installment '+(p.installment+1)+' · $'+(p.amount_cents/100).toFixed(2)+' · '+p.status+(p.paid_at?' · Paid '+new Date(p.paid_at).toLocaleDateString():''),row);
    if(!q.payments.length)add('p','No invoice requests yet.',row);
   };
   add('h3','Linked inquiries');
   for(const i of linked.inquiries){const row=add('details','');add('summary',i.business+' · '+i.name+' · '+i.email,row);
    for(const b of i.bookings)showBooking(b,row);
    for(const q of i.quotes)showQuote(q,row);
    if(!i.bookings.length&&!i.quotes.length)add('p','No linked consultation or quote yet.',row);
   }
   if(linked.unlinkedBookings.length||linked.unlinkedQuotes.length){add('h3','Records without an inquiry link');
    for(const b of linked.unlinkedBookings)showBooking(b,body);
    for(const q of linked.unlinkedQuotes)showQuote(q,body);
   }
   add('h3','Request or resend installments');
  }
  if(tab==='Payments & invoices')for(const q of data.quotes.filter(q=>q.status==='Signed')){const row=add('article',q.business);q.schedule.forEach((_,i)=>{for(const [label,action] of [['Request','create'],['Resend','send']])button(label+' installment '+(i+1),async()=>{const r=await call('development-payment',{action,quoteId:q.id,installment:i});msg.textContent=(r.emailSent?'Email accepted. ':'Email not sent. ')+r.url},row)})}
  if(tab==='Discounts'){const referral=add('form','');referral.innerHTML='<label>Referred client email<input name="email" type="email" required></label><label>Referring client<input name="referrer" required></label><label>Approved discount percent<input name="percent" type="number" min="0" max="100" step=".01" required></label><label>Expiration<input name="expires" type="date"></label><label><input name="approved" type="checkbox"> Approved</label><button>Save referral</button>';referral.onsubmit=async e=>{e.preventDefault();try{const v=referral.elements;await call('operations',{action:'referral',email:v.email.value,referrer:v.referrer.value,bps:Math.round(Number(v.percent.value)*100),approved:v.approved.checked,expires:v.expires.value||null});msg.textContent='Referral saved.'}catch(err){msg.textContent=err.message}};const f=add('form','');f.innerHTML='<label>Email<input name="email" type="email" required></label><label><input type="checkbox" name="referral"> Referral</label><label><input type="checkbox" name="loyalty"> Loyalty</label><label><input type="checkbox" name="strategyCredit"> Eligible strategy credit</label><button>Save eligibility</button>';f.onsubmit=async e=>{e.preventDefault();try{await call('operations',{action:'eligibility',email:f.elements.email.value,referral:f.elements.referral.checked,loyalty:f.elements.loyalty.checked,strategyCredit:f.elements.strategyCredit.checked});msg.textContent='Eligibility saved.'}catch(err){msg.textContent=err.message}}}
  if(tab==='Email history')for(const x of data.delivery){const row=add('article',x.subject+' · '+x.recipient+' · '+x.status+' · '+new Date(x.created_at).toLocaleString());if(x.status==='Failed')button('Retry email',async()=>{await call('delivery-recovery',{id:x.id});msg.textContent='Provider accepted retry.';await render(tab)},row)}
  if(tab==='Launch readiness'){const r=await call('launch-readiness',{});for(const [k,v] of Object.entries(r))add('p',k+': '+String(v));add('p','Provider reachability does not verify webhook delivery or inbox delivery.')}
  if(tab==='Audit')for(const x of data.audit)add('p',x.created_at+' · '+x.action+' · '+x.entity);
 }
 for(const tab of tabs)button(tab,()=>render(tab),nav);render('Pipeline').catch(e=>msg.textContent=e.message);
}

