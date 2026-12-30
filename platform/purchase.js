const root=document.querySelector('#purchase'),state=document.querySelector('#purchase-status');
const call=async data=>{const r=await fetch('/api/purchases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
const money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const field=(form,label,name,required=true,area=false)=>{const l=el('label',label),i=document.createElement(area?'textarea':'input');i.name=name;i.required=required;i.maxLength=2000;l.append(i);form.append(l);return i};
import {agreement,version} from './agreement.js';
const consent=f=>{const l=el('label',' I have reviewed and accept the project agreement.');l.className='check';const i=document.createElement('input');i.type='checkbox';i.required=true;l.prepend(i);f.append(l)};
const submit=(f,label)=>{const b=el('button',label);b.type='submit';f.append(b);return b};
const key=crypto.randomUUID();
async function start(){
 const accessToken=new URLSearchParams(location.search).get('token');
 if(accessToken){
  const o=await call({action:'review',accessToken});root.append(el('h2',o.title),el('p',o.scope),el('p','Total '+money(o.total)+( ['Package','Proposal'].includes(o.kind)?' · Deposit '+money(Math.ceil(o.total/2)):o.kind==='Maintenance'?' / month':'')));
  if(o.status==='Paid'){
   root.append(el('h3','Payment confirmed'),el('p','Your project is in planning. Please complete the business questionnaire. Keep this private link for your records.'));
   if(!['Package','Proposal'].includes(o.kind))return;
   const f=el('form','');for(const [n,l] of Object.entries({business:'Business name',contact:'Primary contact',goals:'Project goals',audience:'Target audience',content:'Available content and brand assets',domain:'Domain and hosting details (no passwords)',timeline:'Preferred timeline'}))field(f,l,n,['business','contact','goals'].includes(n),true);
   submit(f,'Save onboarding questionnaire');root.append(f);f.onsubmit=async e=>{e.preventDefault();try{await call({action:'intake',accessToken,intake:Object.fromEntries(new FormData(f))});state.textContent='Questionnaire saved.'}catch(err){state.textContent=err.message}};
   const care=el('form','');care.append(el('h3','Optional monthly maintenance'),el('p','Select a care plan to start a recurring monthly subscription. Cancel before the next renewal by contacting customerservice@mintfluences.com.'));
   const cl=el('label','Care plan'),cs=document.createElement('select');cs.required=true;cs.add(new Option('Choose a plan',''));for(const [n,p] of [['Essential',49],['Growth',99],['Premium',199]])cs.add(new Option(n+' Care · $'+p+'/month',n));cl.append(cs);care.append(cl);
   const ca=el('label',' I accept the recurring monthly charge and cancellation terms.');ca.className='check';const cb=document.createElement('input');cb.type='checkbox';cb.required=true;ca.prepend(cb);care.append(ca);const sig=field(care,'Type your full legal name to sign','signer');submit(care,'Sign and continue to maintenance checkout');root.append(care);
   const careKey=crypto.randomUUID();care.onsubmit=async e=>{e.preventDefault();try{const r=await call({action:'maintenance',accessToken,requestKey:careKey,plan:cs.value,signer:sig.value,accept:true,version});location.assign(r.url)}catch(err){state.textContent=err.message}};
   const comm=el('form','');comm.append(el('h3','Communication preference'));
   const lab=el('label','How would you like to work together?'),sel=document.createElement('select');sel.name='preference';sel.add(new Option('Ongoing written communications and updates','Updates'));sel.add(new Option('Request a consultation','Consultation'));lab.append(sel);comm.append(lab);submit(comm,'Save preference');root.append(comm);
   comm.onsubmit=async e=>{e.preventDefault();try{await call({action:'communication',accessToken,preference:sel.value});state.textContent=sel.value==='Consultation'?'Consultation preference saved. ':'Written updates selected.';if(sel.value==='Consultation'){const a=el('a','Choose a consultation time');a.href='/contact/#consultation';comm.append(a)}}catch(err){state.textContent=err.message}};
   const scheduling=await call({action:'availability',accessToken});root.append(el('h3','Two-day project window'),el('p','Choose a start time in Central Time. Windows are reserved after your deposit and cannot overlap.'));
   if(scheduling.booked){root.append(el('p','Reserved: '+new Date(scheduling.booked).toLocaleString('en-US',{timeZone:'America/Chicago'})+' Central'));return}
   const book=el('form',''),bl=el('label','Available start'),slots=document.createElement('select');slots.required=true;slots.add(new Option('Choose a time',''));
   for(const s of scheduling.slots)slots.add(new Option(new Date(s).toLocaleString('en-US',{timeZone:'America/Chicago'})+' Central',s));bl.append(slots);book.append(bl);submit(book,'Reserve project window');root.append(book);
   book.onsubmit=async e=>{e.preventDefault();try{await call({action:'book',accessToken,start:slots.value});state.textContent='Project window reserved.';book.hidden=true}catch(err){state.textContent=err.message}};return;
  }
  const f=el('form','');f.append(el('h3','Project agreement'),el('p',o.agreement));consent(f);const signer=field(f,'Type your full legal name to sign','signer');signer.minLength=2;signer.maxLength=120;submit(f,'Sign and continue to Stripe');root.append(f);f.onsubmit=async e=>{e.preventDefault();try{const r=await call({action:'accept',accessToken,accept:true,signer:signer.value,version:o.version});location.assign(r.url)}catch(err){state.textContent=err.message}};return;
 }
 const f=el('form','');f.append(el('h2','Single-page website'),el('p','$399 fixed scope · One responsive page with up to five sections, one contact form, basic metadata, launch handover and two revisions. Client supplies approved copy and imagery. Hosting, domain and third-party fees are separate.'));
 field(f,'Full name','name').autocomplete='name';field(f,'Business name','business');const em=field(f,'Email address','email');em.type='email';em.maxLength=254;em.autocomplete='email';const ph=field(f,'Phone number','phone');ph.type='tel';ph.autocomplete='tel';ph.pattern='[+0-9(). \\-]{7,26}';
 const addon={copy:7500,extra:5000};for(const [n,l] of [['copy','Page copywriting · $75'],['extra','Additional revision round · $50']]){const lab=el('label',' '+l);lab.className='check';const i=document.createElement('input');i.type='checkbox';i.name='addon';i.value=n;lab.prepend(i);f.append(lab)}
 const total=el('p','');f.append(total);const update=()=>{const c=39900+[...f.querySelectorAll('[name=addon]:checked')].reduce((a,i)=>a+addon[i.value],0);total.textContent='Total '+money(c)+' · 50% deposit '+money(c/2)+' · Balance '+money(c/2)};f.onchange=update;update();
 f.append(el('h3','Project agreement'),el('p',agreement));consent(f);const signer=field(f,'Type your full legal name to sign','signer');signer.minLength=2;signer.maxLength=120;const widget=el('div','');f.append(widget);const b=submit(f,'Sign and pay deposit');root.append(f);
 let turnstileToken='';const cfg=await (await fetch('/api/config')).json();if(!cfg.turnstileSiteKey){state.textContent='Checkout verification unavailable. Please request a proposal.';b.disabled=true;return}
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=()=>window.turnstile.render(widget,{sitekey:cfg.turnstileSiteKey,action:'purchase',callback:t=>turnstileToken=t,'expired-callback':()=>turnstileToken=''});document.head.append(script);
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const d=new FormData(f);const r=await call({action:'package',package:'single-page',requestKey:key,name:d.get('name'),phone:d.get('phone'),business:d.get('business'),email:d.get('email'),addons:d.getAll('addon'),accept:true,signer:signer.value,version,token:turnstileToken});location.assign(r.url)}catch(err){state.textContent=err.message;b.disabled=false;window.turnstile?.reset();turnstileToken=''}};
}
start().catch(e=>state.textContent=e.message);
