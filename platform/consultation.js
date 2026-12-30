(() => {
 const root=document.querySelector('#consultation');
 if(!root)return;
 const status=root.querySelector('[role=status]'), select=root.querySelector('select'), form=root.querySelector('form');
 const service=new URLSearchParams(location.search).get('service');
 const allowed=['Custom Website Design','Website Development','Website Redesign','E-commerce Development','Booking Systems','Client Portals','Business Automation','Website Maintenance','Technical Integrations','SEO Foundations'];
 if(allowed.includes(service)){
  const context=document.createElement('p');context.textContent='Consultation topic: '+service;root.prepend(context);
  for(const f of [form]){const input=document.createElement('input');input.type='hidden';input.name='service';input.value=service;f.append(input)}
 }
 const phone=document.createElement('label');phone.textContent='Phone number';const input=document.createElement('input');input.name='phone';input.type='tel';input.required=true;input.maxLength=26;input.autocomplete='tel';phone.append(input);form.querySelector('select').closest('label').before(phone);
 let widget;
 async function load(){
  try{
   const [r,c]=await Promise.all([fetch('/api/consultations'),fetch('/api/config')]);
   const data=await r.json(),config=await c.json();siteKey=config.turnstileSiteKey;
   if(!r.ok||!config.turnstileSiteKey)throw Error();
   for(const s of data.slots)select.add(new Option(new Date(s.starts_at).toLocaleString(undefined,{dateStyle:'full',timeStyle:'short'}),s.id));
   
   const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.onload=()=>{widget=turnstile.render(root.querySelector('[data-widget]'),{sitekey:config.turnstileSiteKey,action:'consultation'});form.hidden=!data.slots.length;if(!data.slots.length)status.textContent='No regular times available. You may request an after-hours consultation.'};
   script.onerror=()=>{status.textContent='Scheduling is unavailable. Please use the project inquiry form.'};
   document.head.append(script);
  }catch{status.textContent='Scheduling is currently unavailable. Please use the project inquiry form.'}
 }
 const after=document.createElement('form');
 after.hidden=true;
 after.innerHTML='<h3>Request an after-hours consultation</h3><p>Outside Monday–Friday, 10 AM–6 PM Central. A $100 consultation fee applies. Requests require confirmation.</p><label>Full name<input name="name" required maxlength="120"></label><label>Email<input name="email" type="email" required maxlength="254"></label><label>Preferred date and time (your local time)<input name="preferredAt" type="datetime-local" required></label><label class="check"><input name="feeConsent" type="checkbox" required> I understand the $100 fee applies if confirmed.</label><div data-after-widget></div><button>Request after-hours consultation</button>';
 root.append(after);
 if(allowed.includes(service)){const i=document.createElement('input');i.type='hidden';i.name='service';i.value=service;after.append(i)}
 const afterPhone=phone.cloneNode(true);after.querySelector('[name=email]').closest('label').after(afterPhone);
 let afterWidget;
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent='Request after-hours · $100';root.append(toggle);
 toggle.onclick=()=>{after.hidden=!after.hidden;if(!after.hidden&&afterWidget===undefined&&window.turnstile)afterWidget=turnstile.render(after.querySelector('[data-after-widget]'),{sitekey:siteKey,action:'consultation'})};
 let siteKey;
 after.onsubmit=async e=>{
  e.preventDefault();const button=after.querySelector('button');button.disabled=true;
  try{
   const d=Object.fromEntries(new FormData(after));d.preferredAt=new Date(d.preferredAt).toISOString();d.afterHours=true;d.feeConsent=true;d.token=turnstile.getResponse(afterWidget);
   const r=await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json();if(!r.ok)throw Error(j.error);
   after.hidden=true;status.textContent='After-hours request received. The $100 fee applies upon confirmation.';
  }catch(err){status.textContent=err.message; if(afterWidget!==undefined)turnstile.reset(afterWidget)}finally{button.disabled=false}
 };
 form.onsubmit=async e=>{
  e.preventDefault();const button=form.querySelector('button');button.disabled=true;
  try{
   const d=Object.fromEntries(new FormData(form));d.token=turnstile.getResponse(widget);
   const r=await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
   const j=await r.json();if(!r.ok)throw Error(j.error);form.hidden=true;status.textContent='Request received. Your time is pending confirmation.';
  }catch(err){status.textContent=err.message;button.disabled=false;turnstile.reset(widget)}
 };
 load();
})();

