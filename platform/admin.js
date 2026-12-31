const form=document.querySelector('#login'),status=document.querySelector('#auth-status'),panel=document.querySelector('#dashboard');
let token;
if(form){
 const reset=document.createElement('button');reset.type='button';reset.textContent='Forgot password?';form.querySelector('button').after(reset);
 reset.onclick=async()=>{
  const email=form.elements.email;if(!email.reportValidity())return;
  reset.disabled=true;
  try{
   const c=await (await fetch('/api/config')).json();
   if(!c.supabaseUrl||!c.supabaseAnonKey)throw Error('Password reset is unavailable.');
   const r=await fetch(c.supabaseUrl+'/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+'/owner/'),{method:'POST',headers:{apikey:c.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify({email:email.value.trim()})});
   if(!r.ok)throw Error('Unable to request a reset right now. Please try again later.');
   status.textContent='If this account exists, a password reset link will be emailed to you.';
  }catch(err){status.textContent=err.message}finally{reset.disabled=false}
 };

}
if(form)form.onsubmit=async e=>{e.preventDefault();status.textContent='Signing in…';try{const r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});const j=await r.json();if(!r.ok)throw Error(j.error);token=j.token;form.hidden=true;status.textContent='Signed in as owner.';await refresh()}catch(err){status.textContent=err.message||'Sign in failed.'}};
async function api(data){const r=await fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j}
async function mountEmailStatus(){
 const box=document.createElement('p');sections.overview.prepend(box);
 try{const s=await api({action:'emailStatus'});box.textContent=s.configured?'Inquiry email configured · '+s.recipient:'Inquiry email sending is not configured.'}catch{box.textContent='Email status unavailable.'}
}
let sections;
async function refresh(){try{const {leads}=await api({action:'list'});panel.replaceChildren();sections=mountOwnerNavigation(leads.length);const h=document.createElement('h2');h.textContent='Lead inbox · '+leads.length;sections.inquiries.append(h);mountEmailStatus();mountPortfolio();mountProjectLibrary();mountConsultations();
import('/operations-owner.js?v=1').then(m=>m.mountOperations(sections.projects,token));mountHomepageVisual();const logout=document.createElement('button');logout.textContent='Sign out';logout.onclick=()=>{token=undefined;panel.replaceChildren();form.hidden=false;status.textContent='Signed out.'};sections.overview.append(logout);
for(const lead of leads){const row=document.createElement('article');row.className='admin-row';row.id='inquiry-'+lead.id;const h=document.createElement('h3');h.textContent=lead.business+' · '+lead.name;row.append(h);const p=document.createElement('p');p.textContent=[lead.email,lead.projects.join(', '),lead.budget,new Date(lead.created_at).toLocaleDateString(),lead.objectives].join(' | ');row.append(p);const select=document.createElement('select');select.setAttribute('aria-label','Lead status');for(const s of ['New','Contacted','Qualified','Consultation scheduled','Proposal sent','Negotiation','Won','Lost','Follow-up required']){const o=new Option(s,s);select.add(o)}select.value=lead.status;select.onchange=async()=>{try{await api({action:'update',id:lead.id,status:select.value});status.textContent='Lead updated.'}catch{status.textContent='Update failed.';select.value=lead.status}};row.append(select);const delivery=document.createElement('p');delivery.textContent='Owner notification: '+(lead.notification_status||'Unknown');const resend=document.createElement('button');resend.textContent='Resend owner notification';resend.onclick=async()=>{resend.disabled=true;try{await api({action:'resend',id:lead.id});delivery.textContent='Owner notification: Sent'}catch(err){delivery.textContent=err.message}finally{resend.disabled=false}};row.append(delivery,resend);sections.inquiries.append(row);if(location.hash==='#'+row.id)requestAnimationFrame(()=>row.scrollIntoView({block:'start'}))}}catch(err){status.textContent=err.message}}

function mountPortfolio(){
 const area=document.createElement('section'), title=document.createElement('h2'), project=document.createElement('select'), body=document.createElement('div'), upload=document.createElement('form');
  title.textContent='Portfolio media';project.setAttribute('aria-label','Portfolio project');
  const featured=document.createElement('section'),fh=document.createElement('h2');fh.textContent='Homepage featured projects';featured.append(fh);
  const explanation=document.createElement('p');explanation.textContent='Enable or disable homepage features and change their order. All case studies remain in the portfolio.';featured.append(explanation);
  async function featuredCall(data){const r=await fetch('/api/portfolio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j}
  featuredCall({action:'featuredList'}).then(({featured:rows})=>{for(const row of rows){
   const f=document.createElement('form'),label=document.createElement('label'),toggle=document.createElement('input'),order=document.createElement('input'),save=document.createElement('button');
   toggle.type='checkbox';toggle.checked=row.enabled;label.className='check';label.append(toggle,document.createTextNode(' Feature '+row.project.replaceAll('-',' ')));
   const ol=document.createElement('label');ol.textContent='Display order';order.type='number';order.min=0;order.max=9999;order.required=true;order.value=row.sort_order;ol.append(order);save.textContent='Save feature settings';f.append(label,ol,save);
   f.onsubmit=async e=>{e.preventDefault();try{await featuredCall({action:'featuredUpdate',project:row.project,enabled:toggle.checked,sort_order:Number(order.value)});status.textContent='Featured settings saved.'}catch(err){status.textContent=err.message}};featured.append(f);
  }}).catch(err=>{explanation.textContent=err.message});
  sections.portfolio.append(featured);
 for(const [label,value] of [['CR Candles','cr-candles'],['Remnant Cutz','remnant-cutz'],['Wallflower Garden','wallflower-garden']])project.add(new Option(label,value));
 fetch('/api/portfolio-projects',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'list'})}).then(r=>r.json()).then(({projects})=>{
  for(const p of projects||[]){project.add(new Option(p.name,p.slug));const f=document.createElement('form');f.innerHTML='<label>Published<input name="published" type="checkbox"></label><label>Status<select name="status"><option>Launched</option><option>In development</option><option>Maintenance</option></select></label><label>Order<input name="order" type="number" min="0"></label><button>Save publication</button>';f.prepend(document.createTextNode(p.name));f.elements.published.checked=p.published;f.elements.status.value=p.project_status;f.elements.order.value=p.sort_order;f.onsubmit=async e=>{e.preventDefault();try{await fetch('/api/portfolio-projects',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'publication',slug:p.slug,published:f.elements.published.checked,project_status:f.elements.status.value,sort_order:f.elements.order.value})}).then(r=>{if(!r.ok)throw Error('Save failed')});status.textContent='Publication saved.'}catch(err){status.textContent=err.message}};sections.portfolio.append(f)}
 }).catch(()=>{});upload.innerHTML='<label>Image or video<input type="file" name="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required></label><label>Caption<input name="caption" maxlength="300" required></label><button>Upload and publish</button>';
 const call=async payload=>{
  const multipart=payload instanceof FormData;
  const r=await fetch('/api/portfolio',{method:'POST',headers:{Authorization:'Bearer '+token,...(multipart?{}:{'Content-Type':'application/json'})},body:multipart?payload:JSON.stringify(payload)});
  const j=await r.json();if(!r.ok)throw Error(j.error);return j;
 };
 async function load(){
  body.replaceChildren();
  try{
   const {media}=await call({action:'list',project:project.value});
   for(const m of media){
    const row=document.createElement('article');row.className='admin-row';
    const caption=document.createElement('input');caption.value=m.caption;caption.setAttribute('aria-label','Caption');
    const order=document.createElement('input');order.type='number';order.min=0;order.value=m.sort_order;order.setAttribute('aria-label','Display order');
    const save=document.createElement('button');save.textContent='Save';save.onclick=async()=>{try{await call({action:'update',project:project.value,id:m.id,caption:caption.value,sort_order:order.value,published:m.published});await load()}catch(e){status.textContent=e.message}};
    const remove=document.createElement('button');remove.textContent='Remove from public portfolio';remove.onclick=async()=>{if(!confirm('Remove this item from the public portfolio?'))return;try{await call({action:'remove',project:project.value,id:m.id});await load()}catch(e){status.textContent=e.message}};
    const label=document.createElement('p');label.textContent=m.media_type+' · '+(m.published?'Published':'Unpublished');row.append(label,caption,order,save,remove);body.append(row);
   }
  }catch(e){body.textContent=e.message}
 }
 upload.onsubmit=async e=>{e.preventDefault();const data=new FormData(upload);data.set('project',project.value);try{await call(data);upload.reset();status.textContent='Media published.';await load()}catch(err){status.textContent=err.message}};
 project.onchange=load;area.append(title,project,upload,body);sections.portfolio.append(area);load();
}

function mountConsultations(){
 const area=document.createElement('section'),title=document.createElement('h2'),form=document.createElement('form'),list=document.createElement('div');
 title.textContent='Consultations';
 form.innerHTML='<label>Start (local time)<input type="datetime-local" name="start" required></label><label>End (local time)<input type="datetime-local" name="end" required></label><button>Add availability</button>';
 async function call(data){
  const r=await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
  const j=await r.json();if(!r.ok)throw Error(j.error);return j;
 }
 async function load(){
  try{
   const data=await call({action:'list'});list.replaceChildren();
   for(const slot of data.slots.filter(s=>s.enabled&&Date.parse(s.starts_at)>Date.now())){
    const row=document.createElement('p');row.textContent=new Date(slot.starts_at).toLocaleString()+' ';
    const b=document.createElement('button');b.textContent='Disable time';b.onclick=async()=>{try{await call({action:'disable',id:slot.id});await load()}catch(e){status.textContent=e.message}};row.append(b);list.append(row);
   }
   for(const req of (data.afterHours||[])){
    const row=document.createElement('p');row.textContent='After-hours · '+req.name+' · '+req.email+' · '+new Date(req.preferred_at).toLocaleString()+' · $100 · '+req.status+' · '+req.payment_status+' ';
    if(req.status==='Pending')for(const decision of ['Confirmed','Declined']){
     const b=document.createElement('button');b.textContent=decision==='Confirmed'?'Confirm and create checkout':'Decline';
     b.onclick=async()=>{b.disabled=true;try{const result=await call({action:'afterHoursStatus',id:req.id,status:decision});if(result.checkoutUrl)status.textContent=result.emailSent?'Checkout email sent.':'Checkout created. Email failed; use Resend checkout.';await load()}catch(e){status.textContent=e.message;b.disabled=false}};row.append(b)
    }
    if(req.checkout_url&&req.payment_status==='Unpaid'){const a=document.createElement('a');a.href=req.checkout_url;a.textContent='Checkout link';row.append(a);const resend=document.createElement('button');resend.textContent='Resend checkout';resend.onclick=async()=>{resend.disabled=true;try{await call({action:'resendCheckout',id:req.id});status.textContent='Checkout email sent.'}catch(e){status.textContent=e.message}finally{resend.disabled=false}};row.append(resend)}
    list.append(row)
   }
   for(const req of data.requests){
    const row=document.createElement('p'),slot=data.slots.find(s=>s.id===req.slot_id);
    row.textContent=[req.name,req.email,req.status,slot?new Date(slot.starts_at).toLocaleString():''].join(' · ')+' ';
    if(req.status==='Pending')for(const decision of ['Confirmed','Declined']){
     const b=document.createElement('button');b.textContent=decision==='Confirmed'?'Confirm':'Decline';
     b.onclick=async()=>{try{await call({action:'status',id:req.id,status:decision});await load()}catch(e){status.textContent=e.message}};row.append(b);
    }
    list.append(row);
   }
  }catch(e){list.textContent=e.message}
 }
 form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);try{await call({action:'slot',start:new Date(f.get('start')).toISOString(),end:new Date(f.get('end')).toISOString()});form.reset();await load()}catch(err){status.textContent=err.message}};
 area.append(title,form,list);sections.schedule.append(area);load();
}

function mountPurchases(){
 const area=document.createElement('section'),h=document.createElement('h2'),f=document.createElement('form'),list=document.createElement('div');
 h.textContent='Proposals and payments';
 f.innerHTML='<label>Payment type<select name="kind"><option value="Proposal">Custom proposal</option><option value="Balance">Remaining balance</option><option value="Invoice">Custom invoice</option><option value="Maintenance">Monthly maintenance</option></select></label><label>Client email<input name="email" type="email" required></label><label>Business name<input name="business" required maxlength="160"></label><label>Project title<input name="title" required maxlength="160"></label><label>Scope and payment terms<textarea name="scope" required maxlength="5000"></textarea></label><label>Agreed amount in USD (monthly for maintenance)<input name="amount" type="number" min="1" step=".01" required></label><label>Paid project order ID (required for balance)<input name="parentId"></label><button>Send approval link</button>';
 const call=async d=>{const r=await fetch('/api/purchases',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(d)});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
  async function load(){try{const {orders,bookings}=await call({action:'list'});list.replaceChildren();for(const o of orders){const p=document.createElement('article');const heading=document.createElement('p');heading.textContent=[o.id,o.business,o.title,o.kind,'$'+(o.total_cents/100).toFixed(2),o.status].join(' · ');p.append(heading);
   if(o.status==='Paid'&&['Package','Proposal'].includes(o.kind)){
    const booking=bookings.find(b=>b.order_id===o.id);
    const schedule=document.createElement('form');schedule.innerHTML='<h3>Project schedule</h3><label>Work starts (your local time)<input name="start" type="datetime-local" required></label><label>Due date<input name="due" type="datetime-local" required></label><label>Planned launch (your local time)<input name="end" type="datetime-local" required></label><button>Confirm non-overlapping window</button>';
    if(booking){const local=s=>{const d=new Date(s);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};schedule.elements.start.value=local(booking.starts_at);schedule.elements.end.value=local(booking.ends_at);schedule.elements.due.value=local(o.due_at||booking.ends_at)}
    if(o.intake?.timeline){const t=document.createElement('p');t.textContent='Client requested timeline: '+o.intake.timeline;p.append(t)}
    schedule.onsubmit=async e=>{e.preventDefault();try{const r=await call({action:'ownerSchedule',id:o.id,start:new Date(schedule.elements.start.value).toISOString(),due:new Date(schedule.elements.due.value).toISOString(),end:new Date(schedule.elements.end.value).toISOString()});status.textContent=r.emailSent?'Schedule confirmed and emailed.':'Schedule saved. Email could not be sent.';await load()}catch(err){status.textContent=err.message}};p.append(schedule);
    const details=document.createElement('details'),summary=document.createElement('summary'),edit=document.createElement('form');summary.textContent='Project information and notes';details.append(summary);
    edit.innerHTML='<h3>Agreed scope</h3><p data-scope></p><label>Requirements<textarea name="requirements"></textarea></label><label>Visual direction and aesthetics<textarea name="aesthetics"></textarea></label><label>Included deliverables<textarea name="deliverables"></textarea></label><label>Private owner notes<textarea name="notes"></textarea></label><button>Save project information</button>';
    edit.querySelector('[data-scope]').textContent=o.scope;for(const k of ['requirements','aesthetics','deliverables'])edit.elements[k].value=o.project_details?.[k]||'';edit.elements.notes.value=o.owner_notes||'';
    if(o.intake?.palette){const palette=document.createElement('p');palette.textContent='Client palette: '+o.intake.palette.join(', ');edit.prepend(palette)}
    edit.onsubmit=async e=>{e.preventDefault();try{await call({action:'ownerDetails',id:o.id,...Object.fromEntries(new FormData(edit))});status.textContent='Project information saved.'}catch(err){status.textContent=err.message}};details.append(edit);p.append(details);
   }
   if(o.status==='Draft'&&o.kind==='Proposal'){const b=document.createElement('button');b.textContent='Review and send proposal';b.onclick=async()=>{const title=prompt('Project title',o.title);if(!title)return;const scope=prompt('Final agreed scope and timeline');if(!scope)return;const amount=prompt('Final project total in USD',(o.total_cents/100).toFixed(2));if(!amount)return;try{const r=await call({action:'approveEstimate',id:o.id,title,scope,total:Math.round(Number(amount)*100)});status.textContent=r.emailSent?'Proposal sent.':'Copy the approval link.';const a=document.createElement('a');a.href=r.url;a.textContent='Private approval link';p.append(a);await load()}catch(e){status.textContent=e.message}};p.append(b)}list.append(p)}}catch(e){status.textContent=e.message}}
 let key=crypto.randomUUID();
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{const d=Object.fromEntries(new FormData(f));const r=await call({...d,action:d.kind==='Proposal'?'proposal':'charge',total:Math.round(Number(d.amount)*100),requestKey:key});status.textContent=r.emailSent?'Approval email sent.':'Email failed. Copy the approval link shown below.';const a=document.createElement('a');a.href=r.url;a.textContent='Private approval link';area.append(a);key=crypto.randomUUID();f.reset();await load()}catch(e){status.textContent=e.message}finally{b.disabled=false}};
  const order=document.createElement('form');order.innerHTML='<h3>Enter an accepted consultation project</h3><label>Client full name<input name="contactName" required maxlength="120"></label><label>Business<input name="business" required maxlength="160"></label><label>Email<input name="email" type="email" required></label><label>Phone<input name="phone" type="tel" required></label><label>Project title<input name="title" required maxlength="160"></label><label>Agreed deliverables and requirements<textarea name="scope" required maxlength="4500"></textarea></label><label>Agreed timeline and launch date<input name="timeline" required maxlength="500"></label><label>Project total in USD<input name="amount" type="number" min="1" step=".01" required></label><label class="check"><input name="confirmed" type="checkbox" required> I confirm the client accepted the proposed scope in consultation.</label><button>Send agreement and 50% deposit link</button>';
  let orderKey=crypto.randomUUID();
  order.onsubmit=async e=>{e.preventDefault();const b=order.querySelector('button');b.disabled=true;try{const d=Object.fromEntries(new FormData(order));const r=await call({...d,action:'consultationOrder',confirmed:true,total:Math.round(Number(d.amount)*100),requestKey:orderKey});status.textContent=r.emailSent?'Agreement and deposit link emailed.':'Email failed. Copy the private link.';const a=document.createElement('a');a.href=r.url;a.textContent='Private agreement and deposit link';area.append(a);orderKey=crypto.randomUUID();order.reset();await load()}catch(err){status.textContent=err.message}finally{b.disabled=false}};
  area.append(h,order,f,list);sections.projects.append(area);load();
}



function mountOwnerNavigation(count){
 const definitions=[['overview','Overview'],['inquiries','Inquiries ('+count+')'],['projects','Projects & payments'],['schedule','Consultations'],['portfolio','Portfolio']];
 const nav=document.createElement('div'),views={};nav.className='owner-nav';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Owner dashboard sections');panel.append(nav);
 const tabs=[];
 function select(index,focus=false){
  definitions.forEach(([key],i)=>{tabs[i].setAttribute('aria-selected',String(i===index));tabs[i].tabIndex=i===index?0:-1;views[key].hidden=i!==index});
  if(focus)tabs[index].focus();
 }
 definitions.forEach(([key,label],i)=>{
  const tab=document.createElement('button'),view=document.createElement('section');
  tab.type='button';tab.id='owner-tab-'+key;tab.textContent=label;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','owner-view-'+key);
  view.id='owner-view-'+key;view.className='owner-view';view.setAttribute('role','tabpanel');view.setAttribute('aria-labelledby',tab.id);view.tabIndex=0;
  tab.onclick=()=>select(i);tab.onkeydown=e=>{let n;if(e.key==='ArrowRight')n=(i+1)%definitions.length;else if(e.key==='ArrowLeft')n=(i+definitions.length-1)%definitions.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=definitions.length-1;else return;e.preventDefault();select(n,true)};
  tabs.push(tab);views[key]=view;nav.append(tab);panel.append(view);
 });
 views.overview.innerHTML='<h2>Owner overview</h2><p>Manage incoming inquiries, project agreements and payments, consultation requests, and featured work using the sections above.</p>';
 select(/^#inquiry-[0-9a-f-]{36}$/i.test(location.hash)?1:0);return views;
}

function mountProjectLibrary(){
 const area=document.createElement('section'),h=document.createElement('h2'),select=document.createElement('select'),form=document.createElement('form'),message=document.createElement('p'),list=document.createElement('div');
 h.textContent='Project library';message.setAttribute('role','status');select.setAttribute('aria-label','Project choices');
 area.append(h,document.createTextNode('Select a project to manage its featured status.'),select,message,list,form);
 form.innerHTML='<h3>Add portfolio project</h3><label>Project name<input name="name" maxlength="120" required></label><label>Project type<input name="project_type" placeholder="E-commerce storefront" required maxlength="100"></label><label>Website URL<input name="website" type="url" placeholder="https://"></label><label>Project summary<textarea name="summary" required maxlength="1500"></textarea></label><label>Requirements<textarea name="requirements" maxlength="4000"></textarea></label><label>Development approach<textarea name="approach" maxlength="4000"></textarea></label><label>Technology and integrations<textarea name="technology" maxlength="1000"></textarea></label><label class="check"><input type="checkbox" name="enabled"> Feature on homepage</label><button>Add project</button>';
 async function call(d){const r=await fetch('/api/portfolio-projects',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json();if(!r.ok)throw Error(j.error);return j}
 async function load(selected){
  const {projects}=await call({action:'list'});select.replaceChildren(new Option('Choose a project',''));
  for(const [name,slug] of [['CR Candles','cr-candles'],['Remnant Cutz','remnant-cutz'],['Wallflower Garden','wallflower-garden']])select.add(new Option(name,slug));
  for(const p of projects)select.add(new Option(p.name,p.slug));
  if(selected)select.value=selected;
  function render(){list.replaceChildren();const p=projects.find(p=>p.slug===select.value);if(!p){if(select.value)list.textContent='Manage this project in the homepage featured settings below.';return}
   const label=document.createElement('label'),check=document.createElement('input'),save=document.createElement('button');label.className='check';check.type='checkbox';check.checked=p.enabled;label.append(check,document.createTextNode(' Feature on homepage'));save.textContent='Save featured setting';save.onclick=async()=>{try{await call({action:'feature',slug:p.slug,enabled:check.checked});message.textContent='Feature setting saved.';await load(p.slug)}catch(e){message.textContent=e.message}};list.append(label,save);
   const a=document.createElement('a');a.href='/portfolio/project/?slug='+encodeURIComponent(p.slug);a.textContent='View project';list.append(a);
  }select.onchange=render;render();
 }
 form.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));d.slug=String(d.name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'');d.enabled=form.elements.enabled.checked;try{await call({...d,action:'create'});form.reset();message.textContent='Project added to the portfolio.';await load(d.slug)}catch(err){message.textContent=err.message}};
 sections.portfolio.prepend(area);load().catch(e=>message.textContent=e.message);
}






function mountHomepageVisual(){
 const area=document.createElement('section'),h=document.createElement('h2'),form=document.createElement('form'),msg=document.createElement('p');
 h.textContent='Homepage fallback portrait';msg.setAttribute('role','status');
 form.innerHTML='<p>Upload a founder headshot to show when no projects are featured. The branded illustration remains available until you upload a photo.</p><label>Portrait image<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label><label>Image description<input name="alt" maxlength="200" value="Mintfluences founder portrait" required></label><button>Publish portrait</button>';
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');b.disabled=true;try{
  const r=await fetch('/api/homepage-visual',{method:'POST',headers:{Authorization:'Bearer '+token},body:new FormData(form)});const j=await r.json();if(!r.ok)throw Error(j.error);msg.textContent='Homepage portrait published.';form.reset();
 }catch(err){msg.textContent=err.message}finally{b.disabled=false}};
 area.append(h,form,msg);sections.portfolio.prepend(area);
}

