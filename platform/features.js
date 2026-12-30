export const features=[
 ['single','Landing Page',49900,'One responsive page, contact form, basic SEO and social links.'],
 ['standard','Essential Business Website',99900,'Up to 5 pages, custom branding, contact forms, domain connection and deployment.'],
 ['professional','Professional Business Website',149900,'Up to 8 pages, advanced visual design, animations, lead capture and analytics integration.'],
 ['premium','Premium Business Website',249900,'Up to 12 pages, database integration, advanced forms and custom interactive functionality.'],
 ['luxury','Luxury Custom Website',349900,'Bespoke interfaces, advanced animations and custom business functionality. Final scope quoted.'],
 ['store','Essential E-commerce',199900,'Up to 15 products, storefront, cart, payments and standard shipping setup.'],
 ['advanced-store','Professional E-commerce',349900,'Up to 50 products, variations, inventory, customer accounts and owner dashboard.'],
 ['commerce','Advanced E-commerce',499900,'Custom product configurations, dynamic pricing, shipping API, order tracking and advanced administration.'],
 ['bespoke-commerce','Bespoke E-commerce Platform',699900,'Custom shopping experiences, complex product logic, workflows and integrations. Final scope quoted.'],
 ['booking-site','Third-party booking website',149900,'Website connected to an approved scheduling provider.'],
 ['custom-booking','Custom booking website',249900,'Custom scheduling scoped to business requirements.'],
 ['admin-site','Advanced booking & owner portal',399900,'Scheduling, approvals, availability and owner management.'],
 ['management','Complete business management system',599900,'Integrated scheduling, services, notifications and administration.'],
 ['interactive','Interactive web experience',149900,'Scoped interactive experience.'],
 ['calculator','Custom calculator or quiz platform',149900,'Interactive calculation or quiz workflows.'],
 ['portal','Custom client portal',249900,'Authenticated client workspace.'],
 ['dashboard','Administrative dashboard',249900,'Custom management interface.'],
 ['event','Interactive event platform',399900,'Interactive event workflows.'],
 ['app','Custom business application',499900,'Custom business application.'],
 ['membership','Membership platform',599900,'Membership access and management.'],
 ['saas','SaaS MVP development',749900,'Initial scoped SaaS product.'],
 ['software','Advanced custom software',999900,'Advanced software. Final scope quoted.'],
 ['page','Additional website page',15000,'One additional page.'],
 ['animation','Custom animations',25000,'Scoped custom animations.'],
 ['forms','Advanced contact forms',20000,'Advanced form workflows.'],
 ['dns','Domain and DNS configuration',15000,'Configure domain records.'],
 ['cloudflare','Cloudflare configuration',20000,'Configure Cloudflare services.'],
 ['business-email','Business email configuration',15000,'Configure business email.'],
 ['email-delivery','Email delivery integration',25000,'Connect transactional email delivery.'],
 ['database','Database configuration',50000,'Configure database services.'],
 ['auth','User authentication',50000,'Account access and authentication.'],
 ['stripe','Stripe payment integration',40000,'Connect Stripe payments.'],
 ['subscriptions','Subscription payment system',75000,'Recurring payment workflows.'],
 ['shipping','Shipping API integration',65000,'Connect a shipping provider.'],
 ['accounts','Customer account system',75000,'Customer account functionality.'],
 ['inventory','Inventory management system',75000,'Inventory workflows.'],
 ['tracking','Order tracking system',50000,'Order tracking workflows.'],
 ['quiz','Custom interactive quiz',50000,'Interactive quiz functionality.'],
 ['push','Push notification system',50000,'Browser or device notification integration.'],
 ['booking','Custom booking engine',125000,'Custom scheduling engine.'],
 ['owner','Owner administration portal',150000,'Private owner administration.'],
 ['api','Third-party API integration',40000,'Starting price per integration; scope confirmed in proposal.'],
 ['migration','Website migration',35000,'Starting price; scope confirmed in proposal.'],
 ['advanced-seo','Advanced SEO setup',50000,'Technical SEO setup.'],
 ['seasonal','Automated seasonal website themes',40000,'Scheduled theme changes.'],
 ['copy','Copywriting per page',7500,'One page of copy.'],
 ['revision','Additional revision round',5000,'One additional revision round.'],
 ['rush','Rush delivery',0,'Adds 30% to scoped work, subject to availability. Owner quote required.']
];
export const carePlans=[
 ['Essential',7900,'Basic websites','Uptime monitoring, routine maintenance, minor content updates and up to 30 minutes of support.'],
 ['Professional',14900,'Business websites and booking platforms','Essential features, database and integration monitoring, up to 2 hours of support and minor functionality updates.'],
 ['Advanced',29900,'E-commerce and custom applications','Professional features, payment and API monitoring, priority support and up to 4 hours of support.'],
 ['Dedicated',59900,'Complex platforms','Advanced features, ongoing development, performance optimization and up to 8 hours of support.']
];
export const estimate=ids=>{
 const base=ids.find(id=>basePackages.has(id));
 return ids.reduce((n,id)=>n+((included[base]||[]).includes(id)&&id!==base?0:features.find(f=>f[0]===id)?.[2]||0),0);
};
export const basePackages=new Set(features.slice(0,22).map(f=>f[0]));
export const included={
 single:[],standard:['dns'],professional:['animation','forms'],premium:['animation','forms','database'],
 luxury:['animation','forms'],store:['stripe'], 'advanced-store':['stripe','accounts','inventory'],
 commerce:['stripe','shipping','tracking','inventory','accounts'],'bespoke-commerce':['stripe','shipping','tracking','inventory','accounts'],
 'booking-site':[], 'custom-booking':['booking'],'admin-site':['booking','owner'],management:['booking','owner','auth','push'],
 portal:['auth'],dashboard:['auth'],saas:['auth','database'],membership:['auth','accounts']
};
export const customThreshold=2;
export const fixedBases=new Set(['single','standard','professional','store','booking-site']);
export const fixedExtras=new Set(['copy','revision','page','dns','cloudflare','business-email','forms','animation','advanced-seo','stripe']);
export const detailPrompts={
 quiz:'What kind of quiz? Describe questions, answer options, scoring and results.',
 calculator:'What inputs, formulas and results should the calculator support?',
 booking:'Describe availability, booking rules, approvals and reminders.',
 owner:'Describe dashboard users, permissions and management tasks.',
 auth:'Which sign-in methods and user roles are needed?',
 api:'Which provider or API should connect, and what data should move?',
 app:'Describe the main user workflows and business rules.',
 portal:'Who signs in and what should each user be able to access?',
 dashboard:'Which data, actions and reports should the dashboard include?',
 software:'Describe the core workflows, users and integrations.',
 event:'Describe games or event activities, host controls and audience views.',
 membership:'Describe membership levels, access and billing rules.',
 saas:'Describe the first release, users and essential features.',
 migration:'What platform is the current site on and what needs to move?',
 rush:'What is the required launch date and what drives it?',
 subscriptions:'Describe plans, billing intervals and cancellation rules.',
 shipping:'Which carriers and shipping rules are needed?',
 seasonal:'Describe the themes and when they should change.'
};
export function scopeSelection(ids,requested=false){
 const bases=ids.filter(id=>basePackages.has(id)),base=bases[0];
 const extras=ids.filter(id=>!basePackages.has(id)&&!(included[base]||[]).includes(id));
 const custom=requested||bases.length!==1||!fixedBases.has(base)||extras.length>customThreshold||extras.some(id=>!fixedExtras.has(id));
 return {base,bases,extras,custom};
}
export const reviewOnly=new Set(features.filter(f=>basePackages.has(f[0])&&!fixedBases.has(f[0])).map(f=>f[0]).concat(['rush','api','migration']));
export const packages={
 'single-page':{title:'Landing Page',cents:49900,scope:'One responsive page with up to five sections, one contact form, basic SEO and social links. Client supplies approved copy and imagery. Two revision rounds. Hosting, domain and third-party fees excluded.',addons:{copy:{title:'Page copywriting',cents:7500},extra:{title:'Additional revision round',cents:5000}}}
};
