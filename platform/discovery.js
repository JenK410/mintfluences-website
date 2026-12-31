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
 async function load(){slots.replaceChildren(new Option('Choose available time',''));try{
  const r=await fetch('/api/discovery?kind='+kind.value);const j=await r.json();if(!r.ok)throw Error(j.error);
  for(const s of j.slots)slots.add(new Option(new Date(s).toLocaleString()+' · your local time',s));
  status.textContent=j.slots.length?'':'No available times. Please check again later.';
 }catch(e){status.textContent=e.message}}
 kind.onchange=load;load();
 root.onsubmit=async e=>{e.preventDefault();const b=root.querySelector('button');b.disabled=true;try{
  const data=Object.fromEntries(new FormData(root));data.token=application?window.applicationDiscoveryToken:window.discoveryToken;
  const r=await fetch('/api/discovery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);
  if(j.url){location.assign(j.url);return}status.textContent='Consultation confirmed. Check your email for details.';if(application){root.hidden=true;return}root.reset();await load();
 }catch(err){status.textContent=err.message}finally{b.disabled=false;window.turnstile?.reset(application?window.applicationWidget:undefined)}};
}
initDiscovery(document.querySelector('#discovery-form'),document.querySelector('#discovery-status'));

