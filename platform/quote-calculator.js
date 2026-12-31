export const featureDrafts=[
 ['Additional pages','Content',7500],['Custom page layouts','Content',0],['CMS collections','Content',0],['Blog setup','Content',0],['Content migration','Content',0],['Copywriting','Content',7500],['SEO','Marketing',0],['Analytics','Marketing',0],['Advanced intake forms','Forms',0],['Animation','Design',0],['Multilingual support','Content',0],['Additional products','Commerce',0],['Variants and filtering','Commerce',0],['Payment gateway','Commerce',29900],['Subscriptions','Commerce',0],['Advanced shipping','Commerce',0],['Loyalty programs','Commerce',0],['Booking calendars','Booking',15000],['Additional staff or locations','Booking',0],['Booking deposits and cancellations','Booking',0],['Authentication','Systems',39900],['User permissions','Systems',0],['Database','Systems',49900],['Customer portal','Systems',149900],['Owner dashboard','Systems',99900],['Administration modules','Systems',0],['Automation','Systems',29900],['API integration','Integrations',39900],['Webhooks','Integrations',0],['Email or SMS','Integrations',0],['Data imports or exports','Systems',0],['Advanced reporting','Systems',0],['Training','Support',0],['Additional revisions','Support',5000],['Additional approved work per hour','Support',10000]
].map(([name,category,cents],i)=>({id:'draft-'+i,name,category,cents,active:false}));
export const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
export const adjustments={complexity:[0,15,30,50],delivery:[0,25,50]};
export function calculateEstimate(base,items=[],complexity=0,rush=0){
 if(!Number.isSafeInteger(base)||base<0||!adjustments.complexity.includes(complexity)||!adjustments.delivery.includes(rush))throw Error('Invalid estimate');
 let features=0,expenses=0;
 for(const i of items){if(!Number.isSafeInteger(i.cents)||i.cents<0||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>100)throw Error('Invalid item');if(i.expense)expenses+=i.cents*i.quantity;else features+=i.cents*i.quantity}
 const complexityCents=Math.round((base+features)*complexity/100),rushCents=Math.round((base+features+complexityCents)*rush/100);
 return {base,features,expenses,complexityCents,rushCents,total:base+features+expenses+complexityCents+rushCents};
}
