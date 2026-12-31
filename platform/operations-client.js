const root=document.querySelector('#operations');
const status=document.querySelector('#operations-status');
const call=async(path,data)=>{const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
if(root&&location.pathname.startsWith('/quote/')){
 const token=new URLSearchParams(location.search).get('token');
 async function load(){try{
  const {quote:q}=await call('operations',{action:'view',token});root.replaceChildren();
  const add=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;root.append(el);return el};
  add('h2',q.business+' · Personalized quote');add('p',q.scope);add('p','Exclusions: '+(q.exclusions||'None specified'));add('p','Base: $'+(q.base_cents/100).toFixed(2));
  for(const i of q.items||[])add('p',i.name+' × '+i.quantity+' · $'+(i.cents*i.quantity/100).toFixed(2));
  add('p','Credit: $'+(q.credit_cents/100).toFixed(2));add('h3','Total: $'+(q.total_cents/100).toFixed(2));add('p','Schedule: '+q.schedule.join('/')+'%');add('p','Expires: '+new Date(q.expires_at).toLocaleString());add('p','Status: '+q.status);
  if(q.agreement){add('h3','Project agreement');add('pre',q.agreement)}
  if(['Sent','Approved'].includes(q.status)){
   const form=document.createElement('form');form.innerHTML=q.status==='Sent'?'<label class="check"><input type="checkbox" name="accept" required> I approve this quote.</label><button>Approve quote</button>':'<label>Full legal name<input name="name" required minlength="2" maxlength="120"></label><label class="check"><input type="checkbox" name="accept" required> I accept and electronically sign this agreement.</label><button>Sign agreement</button>';
   form.onsubmit=async e=>{e.preventDefault();try{await call('operations',{action:q.status==='Sent'?'approve':'sign',token,accept:true,name:form.elements.name?.value});await load()}catch(err){status.textContent=err.message}};root.append(form);
  }
 }catch(e){status.textContent=e.message}}load();
}
if(root&&location.pathname.startsWith('/booking/')){
 const token=new URLSearchParams(location.search).get('token');const b=document.createElement('button');b.textContent='Cancel consultation';root.append(b);
 const select=document.createElement('select'),move=document.createElement('button');move.textContent='Reschedule consultation';root.append(select,move);
 for(const kind of ['discovery','strategy']){fetch('/api/discovery?kind='+kind).then(r=>r.json()).then(j=>{for(const t of j.slots||[])select.add(new Option(new Date(t).toLocaleString()+' · '+kind,t))}).catch(()=>{})}
 move.onclick=async()=>{try{await call('discovery',{action:'manage',operation:'reschedule',token,start:select.value});status.textContent='Consultation rescheduled.'}catch(e){status.textContent=e.message}};
 b.onclick=async()=>{try{await call('discovery',{action:'manage',operation:'cancel',token});status.textContent='Consultation cancelled.';b.disabled=true}catch(e){status.textContent=e.message}};
}
