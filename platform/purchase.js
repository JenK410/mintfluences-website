const root=document.querySelector('#purchase'),state=document.querySelector('#purchase-status');
const call=async data=>{const r=await fetch('/api/purchases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
const money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const field=(form,label,name,required=true,area=false)=>{const l=el('label',label),i=document.createElement(area?'textarea':'input');i.name=name;i.required=required;i.maxLength=2000;l.append(i);form.append(l);return i};
import {agreement,version} from './agreement.js';
import {signatureFields} from './agreement-dialog.js';
import {carePlans,packages} from './features.js';
const consent=f=>{const l=el('label',' I have reviewed and accept the project agreement.');l.className='check';const i=document.createElement('input');i.type='checkbox';i.required=true;l.prepend(i);f.append(l)};
const submit=(f,label)=>{const b=el('button',label);b.type='submit';f.append(b);return b};
const key=crypto.randomUUID();
async function start(){
 const accessToken=new URLSearchParams(location.search).get('token');
 if(accessToken){
  const o=await call({action:'review',accessToken});root.append(el('h2',o.title),el('p',o.scope),el('p','Total '+money(o.total)+( ['Package','Proposal'].includes(o.kind)?' · Deposit '+money(Math.ceil(o.total/2)):o.kind==='Maintenance'?' / month':'')));
  if(o.status==='Paid'){
   root.append(el('h3','Payment confirmed'),el('p','Your project is in planning. Please complete the business questionnaire. Keep this private link for your records.'));
   if(o.booking){const fmt=s=>new Date(s).toLocaleString('en-US',{timeZone:'America/Chicago'});root.append(el('p','Confirmed work window: '+fmt(o.booking.starts_at)+' to '+fmt(o.booking.ends_at)+' Central'+(o.due?' · Due '+fmt(o.due):'')))}
   if(!['Package','Proposal'].includes(o.kind))return;
   const f=el('form','');for(const [n,l] of Object.entries({business:'Business name',contact:'Primary contact',goals:'Project goals',audience:'Target audience',content:'Available content and brand assets',domain:'Domain and hosting details (no passwords)',timeline:'Preferred timeline'}))field(f,l,n,['business','contact','goals'].includes(n),true);
   const palette=el('fieldset','');palette.append(el('legend','Brand palette — choose up to 3 colors'));
   const colors=['#253A35','#A8BDB0','#F5F4F0'];const inputs=colors.map((color,i)=>{const l=el('label','Color '+(i+1)),input=document.createElement('input');input.type='color';input.value=color;l.append(input);palette.append(l);return input});
   const useThird=document.createElement('input');useThird.type='checkbox';useThird.checked=true;const third=el('label',' Include third color');third.prepend(useThird);palette.append(third);f.append(palette);
   submit(f,'Save onboarding questionnaire');root.append(f);f.onsubmit=async e=>{e.preventDefault();try{const chosen=inputs.slice(0,useThird.checked?3:2).map(i=>i.value);if(new Set(chosen).size!==chosen.length)throw Error('Choose distinct colors.');await call({action:'intake',accessToken,intake:Object.fromEntries(new FormData(f))});await call({action:'clientPalette',accessToken,colors:chosen});state.textContent='Questionnaire and palette saved.'}catch(err){state.textContent=err.message}};
   const care=el('form','');care.append(el('h3','Optional monthly maintenance'),el('p','Select a care plan to start a recurring monthly subscription. Cancel before the next renewal by contacting customerservice@mintfluences.com.'));
   const cl=el('label','Care plan'),cs=document.createElement('select');cs.required=true;cs.add(new Option('Choose a plan',''));for(const [n,p] of carePlans)cs.add(new Option(n+' Care · '+money(p)+'/month',n));cl.append(cs);care.append(cl);
   const ca=el('label',' I accept the recurring monthly charge and cancellation terms.');ca.className='check';const cb=document.createElement('input');cb.type='checkbox';cb.required=true;ca.prepend(cb);care.append(ca);const sig=field(care,'Type your full legal name to sign','signer');submit(care,'Sign and continue to maintenance checkout');root.append(care);
   const careKey=crypto.randomUUID();care.onsubmit=async e=>{e.preventDefault();try{const r=await call({action:'maintenance',accessToken,requestKey:careKey,plan:cs.value,signer:sig.value,accept:true,version});location.assign(r.url)}catch(err){state.textContent=err.message}};
   const comm=el('form','');comm.append(el('h3','Communication preference'));
   const lab=el('label','How would you like to work together?'),sel=document.createElement('select');sel.name='preference';sel.add(new Option('Ongoing written communications and updates','Updates'));sel.add(new Option('Request a consultation','Consultation'));lab.append(sel);comm.append(lab);submit(comm,'Save preference');root.append(comm);
   comm.onsubmit=async e=>{e.preventDefault();try{await call({action:'communication',accessToken,preference:sel.value});state.textContent=sel.value==='Consultation'?'Consultation preference saved. ':'Written updates selected.';if(sel.value==='Consultation'){const a=el('a','Choose a consultation time');a.href='/contact/#consultation';comm.append(a)}}catch(err){state.textContent=err.message}};
   root.append(el('h3','Launch scheduling'),el('p','Mintfluences will review your requested timeline and confirm an available project window by email. Project windows cannot overlap.'));return;
  }
  const f=el('form',''),sig=signatureFields();f.append(el('h3','Project agreement'),sig.box);const pay=submit(f,'Accept contract and continue to Stripe');pay.disabled=true;f.oninput=()=>pay.disabled=!sig.check.checked||sig.sign.value.trim().length<2;root.append(f);f.onsubmit=async e=>{e.preventDefault();if(pay.disabled)return;pay.disabled=true;try{const r=await call({action:'accept',accessToken,accept:true,signer:sig.sign.value,version:o.version});location.assign(r.url)}catch(err){state.textContent=err.message;pay.disabled=false}};return;
 }
 const f=el('form','');f.append(el('h2',packages['single-page'].title),el('p',money(packages['single-page'].cents)+' fixed scope · '+packages['single-page'].scope));
 field(f,'Full name','name').autocomplete='name';field(f,'Business name','business');const em=field(f,'Email address','email');em.type='email';em.maxLength=254;em.autocomplete='email';const ph=field(f,'Phone number','phone');ph.type='tel';ph.autocomplete='tel';ph.pattern='[+0-9(). \\-]{7,26}';
 const addon=Object.fromEntries(Object.entries(packages['single-page'].addons).map(([k,v])=>[k,v.cents]));for(const [n,v] of Object.entries(packages['single-page'].addons)){const lab=el('label',' '+v.title+' · '+money(v.cents));lab.className='check';const i=document.createElement('input');i.type='checkbox';i.name='addon';i.value=n;lab.prepend(i);f.append(lab)}
 const total=el('p','');f.append(total);const update=()=>{const c=packages['single-page'].cents+[...f.querySelectorAll('[name=addon]:checked')].reduce((a,i)=>a+addon[i.value],0);total.textContent='Total '+money(c)+' · 50% deposit '+money(c/2)+' · Balance '+money(c/2)};f.onchange=update;update();
 const sig=signatureFields();f.append(el('h3','Project agreement'),sig.box);const widget=el('div','');f.append(widget);const b=submit(f,'Accept contract and pay 50% deposit');b.disabled=true;const signer=sig.sign;f.oninput=()=>b.disabled=!sig.check.checked||signer.value.trim().length<2||!turnstileToken;root.append(f);
 let turnstileToken='';const cfg=await (await fetch('/api/config')).json();if(!cfg.turnstileSiteKey){state.textContent='Checkout verification unavailable. Please request a proposal.';b.disabled=true;return}
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=()=>window.turnstile.render(widget,{sitekey:cfg.turnstileSiteKey,action:'purchase',callback:t=>{turnstileToken=t;f.oninput()},'expired-callback':()=>{turnstileToken='';f.oninput()}});document.head.append(script);
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const d=new FormData(f);const r=await call({action:'package',package:'single-page',requestKey:key,name:d.get('name'),phone:d.get('phone'),business:d.get('business'),email:d.get('email'),addons:d.getAll('addon'),accept:true,signer:signer.value,version,token:turnstileToken});location.assign(r.url)}catch(err){state.textContent=err.message;b.disabled=false;window.turnstile?.reset();turnstileToken=''}};
}
start().catch(e=>state.textContent=e.message);
