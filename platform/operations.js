export const developmentPlans=[
 ['landing','Landing Page',399,499],['essential','Essential Business',749,999],['professional','Professional Website',1199,1499],['premium','Premium Website',1999,2499],['luxury','Luxury Website',2999,3499,true],
 ['ecommerce','Essential E-commerce',1499,1999],['professional-commerce','Professional E-commerce',2799,3499],['advanced-commerce','Advanced E-commerce',3999,4999],['bespoke','Bespoke E-commerce',5499,6999,true],
 ['custom-booking','Custom Booking',1999,2499],['advanced-booking','Advanced Booking',2999,3999],['management','Business Management System',4999,5999,true]
].map(([id,name,launch,standard,plus=false])=>({id,name,launch:launch*100,standard:standard*100,plus}));
export function priceFor(id,eligibility={},launchCount=5){
 const p=developmentPlans.find(x=>x.id===id);if(!p)throw Error('Unknown package');
 const choices=[{tier:'standard',cents:p.standard}];
 if(eligibility.launch&&launchCount<5)choices.push({tier:'launch',cents:p.launch});
 if(eligibility.referral)choices.push({tier:'referral',cents:Math.round(p.standard*.9)});
 if(eligibility.loyalty)choices.push({tier:'loyalty',cents:Math.round(p.standard*.85)});
 return choices.reduce((a,b)=>b.cents<a.cents?b:a);
}
export const schedules={standard:[50,50],large:[40,30,30]};
export function installments(total,credit=0,percent=schedules.standard){
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(credit)||total<0||credit<0||credit>total||!Array.isArray(percent)||percent.some(p=>!Number.isInteger(p)||p<=0)||percent.reduce((a,b)=>a+b,0)!==100)throw Error('Invalid schedule');
 const net=total-credit;let remaining=net;
 return percent.map((p,i)=>{const amount=i===percent.length-1?remaining:Math.round(net*p/100);remaining-=amount;return amount});
}
