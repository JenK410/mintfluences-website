(() => {
 const root=document.querySelector('#workspace');if(!root)return;
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),panel=root.querySelector('[data-panel]');
 let token;
 async function api(data){
  const r=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
  const j=await r.json();if(!r.ok)throw Error(j.error);return j;
 }
 function element(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
 async function load(){
  const data=await api({action:'list'});panel.replaceChildren();panel.append(element('h2','Projects'));
  for(const p of data.projects){
   const box=element('article','');box.append(element('h3',p.title),element('p',p.status+' · '+p.summary));
   for(const item of data.items.filter(x=>x.project_id===p.id))box.append(element('p',item.kind+' · '+item.body));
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
