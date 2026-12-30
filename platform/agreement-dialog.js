import {agreement,version} from './agreement.js';
export function agreementDialog(){
 const d=document.createElement('dialog');d.className='agreement-dialog';d.setAttribute('aria-label','Mintfluences project services agreement');
 const h=document.createElement('h2');h.textContent='Project Services Agreement';
 const p=document.createElement('div');p.className='agreement-copy';p.textContent=agreement;
 const close=document.createElement('button');close.type='button';close.textContent='Close agreement';close.onclick=()=>d.close();
 d.append(h,p,close);document.body.append(d);
 const link=document.createElement('button');link.type='button';link.className='outline';link.textContent='Review project agreement';link.onclick=()=>d.showModal();
 return link;
}
export function signatureFields(){
 const box=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input');
 label.className='check';check.type='checkbox';check.name='contract';label.append(check,document.createTextNode(' I have reviewed and accept the project agreement and consent to electronic signing.'));
 const sl=document.createElement('label'),sign=document.createElement('input');sign.name='signer';sign.placeholder='Full legal name';sign.autocomplete='name';sign.minLength=2;sign.maxLength=120;sl.append(document.createTextNode('Electronic signature'),sign);
 const dl=document.createElement('label'),date=document.createElement('input');date.type='date';date.name='signedDate';const now=new Date();date.value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);date.readOnly=true;dl.append(document.createTextNode('Date signed'),date);
 box.append(agreementDialog(),label,sl,dl);return {box,check,sign,date};
}
