import {developmentPlans,priceFor,installments} from '../../operations.js';
import {db,base,owner,email,uuid,token,reply,origin,mail,version,agreement} from './purchases.js';
export const policyAgreement=(q)=>agreement+'\nScope: '+q.scope+'\nExclusions: '+q.exclusions+'\nRevisions: '+q.revisions+'\nCompletion: '+(q.completion_date||'As agreed')+'\nPayment schedule: '+q.schedule.join('/')+'%\nTotal after credits: $'+(q.total_cents/100).toFixed(2);
export async function audit(e,action,entity,details={}){await fetch(base(e)+'development_audit',{method:'POST',headers:db(e),body:JSON.stringify({action,entity,details})})}
export async function brandedMail(e,to,subject,body,key){
 if(!email(to))return false;
 const ok=await mail(e,to,subject,'MINTFLUENCES | Digital Solutions Agency\n\n'+body+'\n\nCustomerService@mintfluences.com',key);
 try{await fetch(base(e)+'delivery_history',{method:'POST',headers:db(e),body:JSON.stringify({recipient:to,subject,status:ok?'Accepted':'Failed',error:ok?null:'Provider rejected or unavailable'})})}catch{}
 return ok;
}
export function quoteTotal(d,elig,count){
 const price=priceFor(d.packageId,elig,count);
 if(!Array.isArray(d.items)||d.items.length>60)throw Error('Invalid items');
 let total=price.cents;
 for(const x of d.items){if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>160||!Number.isSafeInteger(x.cents)||x.cents<0||!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>100)throw Error('Invalid item');total+=x.cents*x.quantity}
 const credit=elig.strategy_credit===true&&d.strategyEligible===true?Math.min(2500,total):0;
 if(total>100000000)throw Error('Total too large');
 const schedule=d.schedule||[50,50];if(!Array.isArray(schedule)||schedule.length<2||schedule.length>8)throw Error('Invalid schedule');
 installments(total,credit,schedule);
 return {price,total:total-credit,credit,schedule};
}
