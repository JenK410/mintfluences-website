window.initApplicationScheduling=()=>{
 const host=document.querySelector('#application-scheduling');if(!host||host.dataset.ready)return;
 host.dataset.ready='true';
 const root=host.querySelector('form'),status=host.querySelector('[role=status]');
 fetch('/api/config').then(r=>r.json()).then(c=>{
  if(!c.turnstileSiteKey)throw Error();
  const render=()=>{window.applicationWidget=turnstile.render('#application-turnstile',{sitekey:c.turnstileSiteKey,action:'discovery',callback:t=>window.applicationDiscoveryToken=t})};
  if(window.turnstile)render();else{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=render;script.onerror=()=>status.textContent='Verification unavailable. Please reload and try again.';document.head.append(script)}
 }).catch(()=>status.textContent='Verification unavailable. Please reload and try again.');
 initDiscovery(root,status,true);
};
function initDiscovery(root,status,application=false){
 if(!root)return;
 const params=new URLSearchParams(location.search);
 if(params.get('inquiry')==='received'){
  const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='notice';
  notice.textContent='Your inquiry was received. Choose an available time below to schedule your discovery consultation.';root.before(notice);
 }
 const kind=root.elements.kind,slots=root.elements.start;
 const dateLabel=document.createElement('label');dateLabel.textContent='Consultation date';
 const date=document.createElement('input');date.type='date';date.required=true;dateLabel.append(date);
 slots.closest('label').before(dateLabel);
 let available=[],request=0;
 const dayKey=s=>{const d=new Date(s);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function times(){
  slots.replaceChildren(new Option('Choose a time',''));
  for(const s of available.filter(s=>dayKey(s)===date.value)){
   slots.add(new Option(new Date(s).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',timeZoneName:'short'}),s));
  }
  slots.disabled=!date.value||slots.options.length<2;
 }
 date.addEventListener('click',()=>{try{date.showPicker?.()}catch{}});
 function validateDate(){date.setCustomValidity(date.value&&!available.some(s=>dayKey(s)===date.value)?'No consultations are available on this date. Choose another date.':'');times()}
 date.oninput=validateDate;date.onchange=validateDate;
 async function load(){const current=++request;available=[];date.value='';date.setCustomValidity('');date.disabled=true;times();try{
  const r=await fetch('/api/discovery?kind='+kind.value);const j=await r.json();if(!r.ok)throw Error(j.error);
  if(current!==request)return;
  available=j.slots;
  const days=[...new Set(available.map(dayKey))].sort();
  if(days.length){date.min=days[0];date.max=days[days.length-1]}else{date.removeAttribute('min');date.removeAttribute('max')}
  date.disabled=!available.length;
  status.textContent=available.length?'Choose a date on the calendar, then select an available time. Times are shown in your local timezone.':'No available times. Please check again later.';
 }catch(e){if(current===request)status.textContent=e.message}}
 kind.onchange=load;load();
 root.onsubmit=async e=>{e.preventDefault();const b=root.querySelector('button');b.disabled=true;try{
  const data=Object.fromEntries(new FormData(root));if(application){const host=document.querySelector('#application-scheduling');data.inquiryId=host.dataset.inquiryId;data.submissionId=host.dataset.submissionId}data.token=application?window.applicationDiscoveryToken:window.discoveryToken;
  const r=await fetch('/api/discovery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);
  if(j.url){location.assign(j.url);return}status.textContent='Consultation confirmed. Check your email for details.';if(application){root.hidden=true;return}root.reset();await load();
 }catch(err){status.textContent=err.message}finally{b.disabled=false;window.turnstile?.reset(application?window.applicationWidget:undefined)}};
}
initDiscovery(document.querySelector('#discovery-form'),document.querySelector('#discovery-status'));

