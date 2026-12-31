import {developmentPlans} from './operations.js';
export function minimumPrice({base,features=0,hours=0,laborCents=0,expenses=0,feeBps=0,marginBps=0}){
 const vals=[base,features,hours,laborCents,expenses,feeBps,marginBps];
 if(vals.some(v=>!Number.isSafeInteger(v)||v<0)||feeBps+marginBps>=10000)throw Error('Invalid cost assumptions');
 const cost=hours*laborCents+expenses;
 return Math.max(base+features,Math.ceil(cost*10000/(10000-feeBps-marginBps)));
}
export function remainingRevisions(included,approved){return Math.max(0,Math.trunc(included)-Math.max(0,Math.trunc(approved)))}
