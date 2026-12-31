export const developmentPlans=[
 ['landing','Landing Page',399,499],['essential','Essential Business',749,999],['professional','Professional Website',1199,1499],['premium','Premium Website',1999,2499],['luxury','Luxury Website',2999,3499,true],
 ['ecommerce','Essential E-commerce',1499,1999],['professional-commerce','Professional E-commerce',2799,3499],['advanced-commerce','Advanced E-commerce',3999,4999],['bespoke','Bespoke E-commerce',5499,6999,true],
 ['third-party-booking','Third-Party Booking Integration',1499,1499],['custom-booking','Custom Booking',1999,2499],['advanced-booking','Advanced Booking + Owner Portal',2999,3999],['management','Complete Business Management',4999,5999,true],['custom-app','Custom Web Applications',1499,1499,true]
].map(([id,name,launch,standard,plus=false])=>({id,name,launch:launch*100,standard:standard*100,plus,range:id==='custom-app'?'$1,499–$9,999+':null,fixed:['third-party-booking','custom-app'].includes(id)}));
export function priceFor(id,eligibility={},launchCount=5){
 const p=developmentPlans.find(x=>x.id===id);if(!p)throw Error('Unknown package');
 const choices=[{tier:'standard',cents:p.standard}];
 if(!p.fixed&&eligibility.launch&&launchCount<5)choices.push({tier:'launch',cents:p.launch});
 if(!p.fixed&&eligibility.referral&&Number.isInteger(eligibility.discount_bps)&&eligibility.discount_bps>0&&eligibility.discount_bps<=10000)choices.push({tier:'referral',cents:Math.round(p.standard*(10000-eligibility.discount_bps)/10000)});
 if(!p.fixed&&eligibility.loyalty)choices.push({tier:'loyalty',cents:Math.round(p.standard*.85)});
 return choices.reduce((a,b)=>b.cents<a.cents?b:a);
}
export const schedules={standard:[50,50],large:[40,30,30]};
export function installments(total,credit=0,percent=schedules.standard){
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(credit)||total<0||credit<0||credit>total||!Array.isArray(percent)||percent.some(p=>!Number.isInteger(p)||p<=0)||percent.reduce((a,b)=>a+b,0)!==100)throw Error('Invalid schedule');
 const net=total-credit;let remaining=net;
 return percent.map((p,i)=>{const amount=i===percent.length-1?remaining:Math.round(net*p/100);remaining-=amount;return amount});
}
