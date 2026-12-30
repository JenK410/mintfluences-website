const form=document.querySelector('#inquiry');
if(form){
 const steps=[...form.querySelectorAll('fieldset')], back=form.querySelector('#back'), next=form.querySelector('#next'), submit=form.querySelector('#submit'), status=form.querySelector('#form-status');
 let step=0,widget;
 function show(){steps.forEach((s,i)=>s.hidden=i!==step);back.hidden=step===0;next.hidden=step===steps.length-1;submit.hidden=step!==steps.length-1}
 back.onclick=()=>{step=Math.max(0,step-1);show()};
 next.onclick=()=>{for(const el of steps[step].querySelectorAll('input,select,textarea'))if(!el.reportValidity())return;if(step===1&&!form.querySelector('[name=projects]:checked')){status.textContent='Select at least one project type.';return}status.textContent='';step++;show()};
 const source=new URLSearchParams(location.search).get('package');if(source)form.elements.details.value='Package requested: '+source;
 fetch('/api/config').then(r=>r.json()).then(c=>{if(!c.turnstileSiteKey){status.textContent='Online submission is not configured yet. Contact CustomerService@mintfluences.com.';submit.disabled=true;return}const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=()=>{widget=turnstile.render('#turnstile',{sitekey:c.turnstileSiteKey,action:'inquiry'})};document.head.append(s)}).catch(()=>{status.textContent='Online submission is currently unavailable.';submit.disabled=true});
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;status.textContent='Submitting…';const data=Object.fromEntries(new FormData(form));data.projects=new FormData(form).getAll('projects');data.source=new URLSearchParams(location.search).get('utm_source')||document.referrer||'Direct';data.token=widget===undefined?'':turnstile.getResponse(widget);try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error||'Submission failed');location.assign('/confirmation/')}catch(err){status.textContent=err.message;submit.disabled=false;if(widget!==undefined)turnstile.reset(widget)}});
 show();
}
document.querySelectorAll('#devices button').forEach(b=>b.onclick=()=>{document.querySelector('.device').className='device '+b.dataset.size;document.querySelectorAll('#devices button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
