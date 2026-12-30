import {features,estimate,reviewOnly} from './features.js';
import {agreement,version} from './agreement.js';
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
for(const [id,name,cents,description] of features){
 const label=document.createElement('label'),input=document.createElement('input'),detail=document.createElement('small');
 label.className='check';input.type='checkbox';input.name='feature';input.value=id;input.checked=preset.includes(id);label.append(input,document.createTextNode(name+' · '+(id==='rush'?'Quoted +30%':money(cents))+' '));detail.textContent=description;label.append(detail);list.append(label);
}
function update(){const amount=estimate(selected());total.textContent='Scope value '+money(amount)+' · 50% deposit '+money(Math.ceil(amount/2))+' · Balance '+money(Math.floor(amount/2))+'. Complex scopes require final proposal approval.'}
f.onchange=()=>{update();direct.disabled=selected().some(id=>reviewOnly.has(id))||!selected().some(id=>id==='single')};update();
let token='';
const requestKey=crypto.randomUUID();
try{
 const config=await (await fetch('/api/config')).json();
 if(!config.turnstileSiteKey)throw Error();
 const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 s.onload=()=>window.turnstile.render(f.querySelector('[data-widget]'),{sitekey:config.turnstileSiteKey,action:'estimate',callback:t=>token=t,'expired-callback':()=>token=''});document.head.append(s);
}catch{button.disabled=true;status.textContent='Verification unavailable. Please use the inquiry form.'}
f.onsubmit=async e=>{e.preventDefault();if(!selected().length){status.textContent='Select at least one feature.';return}button.disabled=true;
 try{const d=Object.fromEntries(new FormData(f));const direct=e.submitter?.value==='direct';const r=await fetch('/api/purchases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...d,action:'estimate',features:selected(),token,requestKey,direct,version,accept:d.contract==='on'})});const j=await r.json();if(!r.ok)throw Error(j.error);if(j.url){location.assign(j.url);return}f.reset();update();status.textContent='Request received. Mintfluences will review your scope and email a proposal.'}
 catch(err){status.textContent=err.message}finally{button.disabled=false;window.turnstile?.reset();token=''}
};
const contract=document.createElement('label');contract.className='check';contract.innerHTML='<input type="checkbox" name="contract"> I accept the project agreement for direct checkout.';
const terms=document.createElement('p');terms.textContent=agreement;terms.style.whiteSpace='pre-line';
const direct=document.createElement('button');direct.type='submit';direct.value='direct';direct.textContent='Accept contract and pay 50% deposit';
const signLabel=document.createElement('label'),sign=document.createElement('input');sign.name='signer';sign.placeholder='Full legal name';sign.maxLength=120;sign.minLength=2;signLabel.append(document.createTextNode('Electronic signature for direct checkout'),sign);
button.before(terms,contract,signLabel);button.after(direct);f.onchange();
