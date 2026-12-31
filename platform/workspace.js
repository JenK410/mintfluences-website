(() => {
 const root=document.querySelector('#workspace');if(!root)return;
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),panel=root.querySelector('[data-panel]');
 let token;
 const fragment=new URLSearchParams(location.hash.slice(1));
 if(fragment.get('type')==='invite'&&fragment.get('access_token')){
  location.replace('/owner/'+location.hash);return;
 }
 if(fragment.get('access_token')&&['invite','recovery'].includes(fragment.get('type'))){
  token=fragment.get('access_token');history.replaceState(null,'',location.pathname);
  const setup=document.createElement('form');
  setup.innerHTML='<label>New password<input name="password" type="password" autocomplete="new-password" minlength="12" required></label><button>Set password</button>';
  form.hidden=true;panel.append(setup);status.textContent='Set your password to activate your workspace.';
  setup.onsubmit=async e=>{
   e.preventDefault();
   try{
    const c=await (await fetch('/api/config')).json();
    const r=await fetch(c.supabaseUrl+'/auth/v1/user',{method:'PUT',headers:{apikey:c.supabaseAnonKey,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({password:new FormData(setup).get('password')})});
    if(!r.ok)throw Error('Password setup failed. Request a new invitation if this link expired.');
    token=undefined;panel.replaceChildren();form.hidden=false;status.textContent='Password set. Please sign in.';
   }catch(err){status.textContent=err.message}
  };
 }
 async function api(data){
  const r=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
  const j=await r.json();if(!r.ok)throw Error(j.error);return j;
 }
 async function clientApi(data){const r=await fetch('/api/client-operations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j}
 function element(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
 async function load(){
  await clientApi({action:'claim'});const data=await api({action:'list'});panel.replaceChildren();panel.append(element('h2','Projects'));
  for(const p of data.projects){
   const box=element('article','');box.append(element('h3',p.title),element('p',p.status+' · '+p.summary));
   const stages=['Planning','In progress','Review','Complete','Maintenance'];
   const progress=element('ol','');progress.setAttribute('aria-label','Project checkpoints');
   for(const stage of stages){const item=element('li',stage);if(stage===p.status)item.setAttribute('aria-current','step');progress.append(item)}box.append(progress);
   for(const item of data.items.filter(x=>x.project_id===p.id)){
    const line=element('p',item.kind+' · '+item.body);
    if(item.kind==='File'){
     const b=element('button','Download');b.onclick=async()=>{try{const j=await api({action:'download',itemId:item.id});const url=URL.createObjectURL(new Blob([new Uint8Array(j.data)]));const a=document.createElement('a');a.href=url;a.download=item.body;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){status.textContent=e.message}};line.append(b);
    }
    box.append(line);
   }
   const upload=document.createElement('form');upload.innerHTML='<label>Project file<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" required></label><button>Upload file</button>';
   upload.onsubmit=async e=>{e.preventDefault();const f=new FormData(upload);f.set('projectId',p.id);try{const r=await fetch('/api/workspace',{method:'POST',headers:{Authorization:'Bearer '+token},body:f});const j=await r.json();if(!r.ok)throw Error(j.error);await load();status.textContent='File uploaded.'}catch(err){status.textContent=err.message}};
   box.append(upload);
   const requests=element('section','');box.append(requests);
   clientApi({action:'list',projectId:p.id}).then(({changes,maintenance})=>{
    requests.append(element('h4','Project requests'));
    for(const c of changes){requests.append(element('p',c.kind+' · '+c.status+' · '+c.description));
     if(data.owner){const b=element('button','Review request');b.onclick=async()=>{const choice=prompt('Approved, Declined, or Needs scope review','Needs scope review');if(!choice)return;try{await clientApi({action:'review',projectId:p.id,id:c.id,status:choice,cents:0});await load()}catch(e){status.textContent=e.message}};requests.append(b)}}
    for(const m of maintenance){requests.append(element('p',m.plan+' · '+m.status+' · $'+(m.monthly_cents/100)+'/month'));
     if(!data.owner&&m.status==='Awaiting consent'){const f=element('form','');f.innerHTML='<label>Full legal name<input name="name" required></label><label><input type="checkbox" name="accept" required> I agree to monthly recurring billing until cancelled. Contact Mintfluences to cancel before renewal.</label><button>Continue to Stripe</button>';f.onsubmit=async e=>{e.preventDefault();try{const r=await fetch('/api/maintenance-checkout',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:m.id,name:f.elements.name.value,accept:f.elements.accept.checked})});const j=await r.json();if(!r.ok)throw Error(j.error);location.assign(j.url)}catch(err){status.textContent=err.message}};requests.append(f)}
    }
   }).catch(()=>{});
   const req=element('form','');req.innerHTML='<label>Request type<select name="kind"><option>Onboarding</option><option>Revision</option><option>Defect</option><option>Change order</option></select></label><label>Details<textarea name="description" required maxlength="5000"></textarea></label><button>Submit request</button>';req.onsubmit=async e=>{e.preventDefault();try{await clientApi({action:'request',projectId:p.id,...Object.fromEntries(new FormData(req))});await load();status.textContent='Request submitted.'}catch(err){status.textContent=err.message}};box.append(req);
   if(data.owner&&['Complete','Delivered','Maintenance'].includes(p.status)){const care=element('form','');care.innerHTML='<label>Maintenance plan<select name="plan"><option>Basic</option><option>Standard</option><option>Growth</option><option>Premium</option></select></label><button>Prepare maintenance offer</button>';care.onsubmit=async e=>{e.preventDefault();try{await clientApi({action:'maintenance-request',projectId:p.id,plan:care.elements.plan.value});await load();status.textContent='Maintenance offer prepared. Recurring billing requires client consent and Stripe configuration.'}catch(err){status.textContent=err.message}};box.append(care)}
   if(data.owner&&['Complete','Delivered','Maintenance'].includes(p.status)){const care=element('form','');care.innerHTML='<label>Maintenance plan<select name="plan"><option>Basic</option><option>Standard</option><option>Growth</option><option>Premium</option></select></label><button>Prepare maintenance offer</button>';care.onsubmit=async e=>{e.preventDefault();try{await clientApi({action:'maintenance-request',projectId:p.id,plan:care.elements.plan.value});await load();status.textContent='Maintenance offer prepared.'}catch(err){status.textContent=err.message}};box.append(care)}
   if(data.owner){
    const select=document.createElement('select');select.setAttribute('aria-label','Project status');
    for(const s of ['Planning','In progress','Review','Complete','Maintenance'])select.add(new Option(s,s));
    select.value=p.status;select.onchange=async()=>{try{await api({action:'update-project',projectId:p.id,status:select.value});await load()}catch(e){status.textContent=e.message}};box.append(select);
   }
   const f=document.createElement('form'),kind=document.createElement('select'),body=document.createElement('textarea');
   for(const k of data.owner?['Update','Proposal','Invoice','Revision','Support']:['Revision','Support'])kind.add(new Option(k,k));
   kind.setAttribute('aria-label','Message type');body.required=true;body.maxLength=5000;body.placeholder='Message';body.setAttribute('aria-label','Message');
   const b=element('button','Save message');f.append(kind,body,b);
   f.onsubmit=async e=>{e.preventDefault();try{await api({action:'item',projectId:p.id,kind:kind.value,body:body.value});await load();status.textContent='Message saved.'}catch(err){status.textContent=err.message}};
   box.append(f);panel.append(box);
  }
  if(!data.projects.length)panel.append(element('p','No projects assigned yet.'));
  if(data.owner){
   const f=document.createElement('form');f.innerHTML='<h3>Create project</h3><label>Client user ID<input name="client" required></label><label>Title<input name="title" required maxlength="160"></label><label>Summary<textarea name="summary"></textarea></label><button>Create project</button>';
   f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));try{await api({action:'create-project',clientUserId:d.client,title:d.title,summary:d.summary});await load()}catch(err){status.textContent=err.message}};
   panel.append(f);
   const o=document.createElement('form');o.innerHTML='<h3>Outreach tracker</h3><label>Business<input name="business" required></label><label>Contact<input name="contact"></label><label>Notes<textarea name="notes"></textarea></label><button>Save outreach</button>';
   const entries=document.createElement('div');
   const show=async()=>{const j=await api({action:'outreach-list'});entries.replaceChildren(...j.outreach.map(x=>element('p',x.business+' · '+x.contact+' · '+x.notes)))};
   o.onsubmit=async e=>{e.preventDefault();try{await api({action:'outreach',...Object.fromEntries(new FormData(o))});o.reset();await show()}catch(err){status.textContent=err.message}};
   panel.append(o,entries);await show();
  }
  const out=element('button','Sign out');out.onclick=()=>{token=undefined;panel.replaceChildren();form.hidden=false;status.textContent='Signed out.'};panel.append(out);
 }
 form.onsubmit=async e=>{
  e.preventDefault();status.textContent='Signing in…';
  try{const r=await fetch('/api/config');const c=await r.json();if(!c.supabaseUrl||!c.supabaseAnonKey)throw Error('Sign-in is unavailable.');
   const auth=await fetch(c.supabaseUrl+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:c.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
   const j=await auth.json();if(!auth.ok)throw Error('Sign in failed.');token=j.access_token;await load();form.reset();form.hidden=true;status.textContent='Signed in.';
  }catch(err){status.textContent=err.message}
 };
})();

