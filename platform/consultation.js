(() => {
 const root=document.querySelector('#consultation');
 if(!root)return;
 const status=root.querySelector('[role=status]'), select=root.querySelector('select'), form=root.querySelector('form');
 let widget;
 async function load(){
  try{
   const [r,c]=await Promise.all([fetch('/api/consultations'),fetch('/api/config')]);
   const data=await r.json(),config=await c.json();
   if(!r.ok||!config.turnstileSiteKey)throw Error();
   for(const s of data.slots)select.add(new Option(new Date(s.starts_at).toLocaleString(undefined,{dateStyle:'full',timeStyle:'short'}),s.id));
   if(!data.slots.length){status.textContent='No consultation times are currently available. Please use the project inquiry form.';return}
   const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.onload=()=>{widget=turnstile.render(root.querySelector('[data-widget]'),{sitekey:config.turnstileSiteKey,action:'consultation'});form.hidden=false};
   script.onerror=()=>{status.textContent='Scheduling is unavailable. Please use the project inquiry form.'};
   document.head.append(script);
  }catch{status.textContent='Scheduling is currently unavailable. Please use the project inquiry form.'}
 }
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
