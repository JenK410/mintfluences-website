const form=document.querySelector('#inquiry');
if(form){
 const steps=[...form.querySelectorAll('fieldset')], back=form.querySelector('#back'), next=form.querySelector('#next'), submit=form.querySelector('#submit'), status=form.querySelector('#form-status');
 const launch=form.elements.launch;
 if(launch){launch.addEventListener('click',()=>{try{launch.showPicker?.()}catch{}})}
 let step=0,widget,submissionId=crypto.randomUUID();
 function show(){steps.forEach((s,i)=>s.hidden=i!==step);back.hidden=step===0;next.hidden=step===steps.length-1;submit.hidden=step!==steps.length-1}
 back.onclick=()=>{step=Math.max(0,step-1);show()};
 next.onclick=()=>{for(const el of steps[step].querySelectorAll('input,select,textarea'))if(!el.reportValidity())return;if(step===1&&!form.querySelector('[name=projects]:checked')){status.textContent='Select at least one project type.';return}status.textContent='';step++;show()};
 const params=new URLSearchParams(location.search),source=params.get('package')||params.get('service');if(source)form.elements.details.value='Interested in: '+source.slice(0,160);
 function emailFallback(){
  status.textContent='Online submission is currently unavailable. You can send your inquiry by email.';
  submit.type='button';submit.textContent='Open email inquiry';
  submit.onclick=()=>{
   for(const step of steps)for(const el of step.querySelectorAll('input,select,textarea'))if(!el.checkValidity()){step.hidden=false;step.scrollIntoView({block:'center'});el.reportValidity();return}
   const data=new FormData(form);
   if(!data.getAll('projects').length){status.textContent='Select at least one project type.';return}
   const body=[...data.entries()].map(([k,v])=>k+': '+v).join('\n');
   location.href='mailto:CustomerService@mintfluences.com?subject='+encodeURIComponent('Mintfluences project inquiry')+'&body='+encodeURIComponent(body);
  };
 }
 fetch('/api/config').then(r=>r.json()).then(c=>{if(!c.turnstileSiteKey){emailFallback();return}const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=()=>{widget=turnstile.render('#turnstile',{sitekey:c.turnstileSiteKey,action:'inquiry'})};s.onerror=emailFallback;document.head.append(s)}).catch(emailFallback);
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;status.textContent='Submitting…';const data=Object.fromEntries(new FormData(form));data.projects=new FormData(form).getAll('projects');data.submissionId=submissionId;data.combined=true;data.source=new URLSearchParams(location.search).get('utm_source')||document.referrer||'Direct';data.token=widget===undefined?'':turnstile.getResponse(widget);try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error||'Submission failed');form.hidden=true;status.textContent='Application received. Choose your consultation time below to finish scheduling.';const host=document.querySelector('#application-scheduling');host.hidden=false;host.dataset.inquiryId=j.inquiryId||'';host.dataset.submissionId=submissionId;host.querySelector('[name=name]').value=data.name;host.querySelector('[name=email]').value=data.email;window.initApplicationScheduling?.();host.scrollIntoView({block:'start'})}catch(err){status.textContent=err.message;submit.disabled=false;if(widget!==undefined)turnstile.reset(widget)}});
 show();
}
document.querySelectorAll('#devices button').forEach(b=>b.onclick=()=>{document.querySelector('.device').className='device '+b.dataset.size;document.querySelectorAll('#devices button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});

