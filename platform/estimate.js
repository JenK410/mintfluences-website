import {features,estimate,reviewOnly,scopeSelection,detailPrompts,fixedExtras} from './features.js';
import {agreement,version} from './agreement.js';
import {signatureFields} from './agreement-dialog.js';
const f=document.querySelector('#estimate'),list=f.querySelector('[data-features]'),total=f.querySelector('[data-total]'),status=f.querySelector('[data-status]'),button=f.querySelector('button');
const selected=()=>[...f.querySelectorAll('[name=feature]:checked')].map(i=>i.value);
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
const presets={
 'Custom Website Design':['standard'],
 'Website Development':['single'],
 'Website Redesign':['premium'],
 'E-commerce Development':['store'],
 'Booking Systems':['booking-site'],
 'Client Portals':['portal'],
 'Business Automation':['automation'],
 'Website Maintenance':[],
 'Technical Integrations':[],
 'SEO Foundations':['advanced-seo']
};
const service=new URLSearchParams(location.search).get('service');
const preset=Object.hasOwn(presets,service)?presets[service]:[];
if(Object.hasOwn(presets,service)){
 const heading=document.createElement('p');heading.textContent='Starting scope: '+service+'. Adjust the selections to match your project.';list.before(heading);
}
const consult=document.createElement('a');consult.className='btn outline';consult.textContent='Send a consultation inquiry';consult.href='/contact/'+(Object.hasOwn(presets,service)?'?service='+encodeURIComponent(service):'')+'#consultation';f.before(consult);
const detailFields=new Map();
for(const [id,name,cents,description] of features){
 const label=document.createElement('label'),input=document.createElement('input'),detail=document.createElement('small');
 label.className='check';input.type='checkbox';input.name='feature';input.value=id;input.checked=preset.includes(id);label.append(input,document.createTextNode(name+' · '+(id==='rush'?'Quoted +30%':money(cents))+' '));detail.textContent=description;label.append(detail);list.append(label);
 if(detailPrompts[id]||(!fixedExtras.has(id)&&!['single','standard','professional','store','booking-site'].includes(id))){
  const wrap=document.createElement('label'),area=document.createElement('textarea');wrap.textContent=name+' details';area.name='detail_'+id;area.maxLength=750;area.placeholder=detailPrompts[id]||'Describe the specific features, users and workflows needed.';wrap.append(area);label.after(wrap);detailFields.set(id,{wrap,area});
 }
}
function update(){const amount=estimate(selected());total.textContent='Scope value '+money(amount)+' · 50% deposit '+money(Math.ceil(amount/2))+' · Balance '+money(Math.floor(amount/2))+'. Complex scopes require final proposal approval.'}
function refreshActions(){
 update();const ids=selected(),scope=scopeSelection(ids,customChoice.checked);
 const eligible=!scope.custom;
 for(const [id,{wrap,area}] of detailFields){wrap.hidden=!ids.includes(id);area.disabled=wrap.hidden;area.required=!wrap.hidden}
 button.hidden=!scope.custom;button.disabled=!verified||!selected().length;
 direct.hidden=false;
 inquiryDetails.hidden=!scope.custom;for(const field of inquiryDetails.querySelectorAll('textarea,input,select'))field.disabled=!scope.custom;
 sig.box.hidden=!eligible;
 direct.disabled=!eligible||!sig.check.checked||sig.sign.value.trim().length<2||!verified;
 explanation.textContent=eligible?'Review and sign to pay the 50% deposit. You may also request a custom proposal.':'Custom features or a complex scope require an inquiry before payment.';
}
let verified=false;
const inquiryDetails=document.createElement('fieldset');inquiryDetails.innerHTML='<legend>Custom project inquiry</legend><p>Share the details below so Mintfluences can prepare a tailored proposal. No payment is collected now.</p>';
for(const [name,label,placeholder] of [
 ['goals','Business goals','What should this project accomplish?'],
 ['audience','Target audience','Who will use the site or application?'],
 ['requirements','Functional requirements','Describe workflows, integrations, user roles and must-have features.'],
 ['aesthetics','Visual direction','Share brand colors, style preferences and reference sites.'],
 ['content','Content and assets','What copy, images, logos and product data are ready?'],
 ['existing','Existing website and tools','Share URLs, platforms and integrations. Do not include passwords.'],
 ['constraints','Constraints and priorities','What is essential, optional or dependent on another launch?']
]){
 const l=document.createElement('label'),i=document.createElement('textarea');l.textContent=label;i.name=name;i.placeholder=placeholder;i.maxLength=1000;i.required=['goals','requirements'].includes(name);l.append(i);inquiryDetails.append(l);
}
list.after(inquiryDetails);
f.onchange=refreshActions;
let token='';
const requestKey=crypto.randomUUID();
try{
 const config=await (await fetch('/api/config')).json();
 if(!config.turnstileSiteKey)throw Error();
 const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 s.onload=()=>window.turnstile.render(f.querySelector('[data-widget]'),{sitekey:config.turnstileSiteKey,action:'estimate',callback:t=>{token=t;verified=true;refreshActions()},'expired-callback':()=>{token='';verified=false;refreshActions()}});document.head.append(s);
}catch{button.disabled=true;status.textContent='Verification unavailable. Please use the inquiry form.'}
f.onsubmit=async e=>{e.preventDefault();if(!selected().length){status.textContent='Select at least one feature.';return}button.disabled=true;
 try{const d=Object.fromEntries(new FormData(f));const direct=e.submitter?.value==='direct';const r=await fetch('/api/purchases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...d,action:'estimate',features:selected(),token,requestKey,direct,version,accept:d.contract==='on'})});const j=await r.json();if(!r.ok)throw Error(j.error);if(j.url){location.assign(j.url);return}f.reset();status.textContent='Request received. Mintfluences will review your scope and email a proposal.'}
 catch(err){status.textContent=err.message}finally{window.turnstile?.reset();token='';verified=false;refreshActions()}
};
const sig=signatureFields();
const customLabel=document.createElement('label'),customChoice=document.createElement('input');customChoice.type='checkbox';customChoice.name='custom';customLabel.className='check';customLabel.append(customChoice,document.createTextNode(' Request a custom proposal instead'));list.before(customLabel);
const direct=document.createElement('button');direct.type='submit';direct.value='direct';direct.textContent='Accept contract and pay 50% deposit';
const explanation=document.createElement('p');explanation.setAttribute('aria-live','polite');
button.textContent='Send custom project inquiry';button.before(sig.box,explanation);button.after(direct);f.addEventListener('input',refreshActions);refreshActions();
