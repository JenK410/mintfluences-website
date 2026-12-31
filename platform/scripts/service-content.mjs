import {projects} from './portfolio-content.mjs';
export const details = {
 'Custom Website Design':['Business owners planning a distinct, responsive presence','Discovery, page structure, visual design and responsive layouts','Design reviews clarify the direction before development.','Essential Business Website from $999 or Premium Business Website from $2,499','Remnant Cutz'],
 'Website Development':['Businesses launching a new digital presence','Responsive implementation, navigation, forms, testing and deployment','We review the approved design, build the site and test it across screen sizes.','Single-page website or Standard business website','Remnant Cutz'],
 'Website Redesign':['Businesses with an outdated or difficult-to-use website','Content review, revised structure, visual refresh and responsive implementation','We audit the current experience and agree what to retain before redesign.','Premium custom business website','Remnant Cutz'],
 'E-commerce Development':['Retailers managing online product sales','Catalog, product discovery, cart, checkout and shipping workflows','We define catalog and checkout requirements, integrate services and test the purchase flow.','Standard e-commerce storefront, Advanced e-commerce storefront or Complete E-commerce Infrastructure','CR Candles'],
 'Booking Systems':['Appointment-based service businesses','Service selection, availability and appointment request integration','We map scheduling rules and review the booking experience with you.','Appointment and booking website','Remnant Cutz'],
 'Client Portals':['Businesses sharing project information with clients','Authenticated access, scoped documents and project updates','We define roles and permissions before implementing and testing access.','Website with custom administrative dashboard or Custom Web Applications','Wallflower Garden'],
 'Business Automation':['Teams managing repetitive digital workflows','Workflow mapping, form routing, notifications and integration planning','We identify manual steps, agree on review points and test the connected workflow.','Custom Web Applications','Wallflower Garden'],
 'Website Maintenance':['Businesses that need ongoing website support','Site health reviews, minor content updates and support within an agreed allowance','We review the existing site and agree on a care plan and support scope.','Essential Care $79/month, Professional Care $149/month, Advanced Care $299/month, Dedicated Care $599/month','Remnant Cutz'],
 'Technical Integrations':['Businesses connecting websites to third-party tools','Domain and DNS setup, payment, shipping and database integrations as scoped','We review accounts and permissions, configure the connection and test the agreed flows.','Complete E-commerce Infrastructure or Custom Web Applications','CR Candles'],
 'SEO Foundations':['Businesses preparing a new or revised site for discovery','Semantic headings, page titles, descriptions and sitemap setup','We review page structure, implement metadata and check the generated sitemap.','Included as scoped in website proposals','Remnant Cutz']
};
export function serviceBody(n,t,d,section,link,cta) {
 const [audience,includes,process,price,project]=details[n];
 const example=projects.find(p=>p.name===project);
 const slug=example?.slug||'';
 const infra=n==='Technical Integrations'||n==='E-commerce Development'||n==='Website Development'||n==='Business Automation'
 ? section('Infrastructure','Connected services','<p>IONOS can manage domain registration while Cloudflare provides DNS and hosting services. GitHub supports version control and deployment workflows. Supabase can provide database and authentication services. Stripe handles payments and EasyPost can connect shipping carriers such as UPS. Availability and external fees depend on the agreed scope.</p>'):'';
 const design=['Custom Website Design','Website Development','Website Redesign','E-commerce Development','Booking Systems','Client Portals'].includes(n);
 const deliverables={
  'Custom Website Design':['Discovery and audience review','Sitemap and page structure','Visual direction and responsive layouts','Design review and revisions as scoped','Developer handoff or implementation as quoted'],
  'Website Development':['Responsive page implementation','Navigation and contact forms','Semantic headings and metadata','Mobile and keyboard testing','Deployment and handover'],
  'Website Redesign':['Existing site and content review','Navigation and content planning','Updated visual design','Responsive implementation','Redirect planning and launch checks'],
  'E-commerce Development':['Product catalog and collection structure','Product detail layouts','Cart and checkout integration','Shipping and payment configuration as scoped','Order management and handover'],
  'Booking Systems':['Service and availability planning','Appointment request interface','Scheduling integration as scoped','Confirmation workflow and testing'],
  'Client Portals':['Access and role planning','Authenticated workspace design','Project updates and document access as scoped','Permission testing and handover']
 };
 return section('Service overview',t,'<p>'+d+'</p>'+'<h3>Who benefits</h3><p>'+audience+'.</p><h3>What is included</h3><p>'+includes+'.</p>')
 +(design?section('Deliverables','What we can build together','<ul>'+deliverables[n].map(x=>'<li>'+x+'</li>').join('')+'</ul><h3>Available to include</h3><p>Copywriting, additional pages, booking, e-commerce, custom dashboards, analytics, automation, integrations and ongoing maintenance can be scoped in your proposal. Third-party fees and advanced functionality are quoted separately.</p>'):'')
 +section('Delivery','How the work progresses','<p>'+process+'</p><p>We confirm responsibilities, deliverables and review milestones in your proposal.</p>')
 +infra+section('Investment','Applicable packages','<p>'+price+'. Final pricing depends on scope and integrations.</p>'+link('/pricing/','View pricing →'))
 +section('Related work','Project example',`<a class="service-example" href="/portfolio/${slug}/"><img src="/media/${example.dir}/hero.webp" alt="${project} website preview" loading="lazy" width="480" height="270"><span><small>${example.type}</small><strong>${project}</strong><span class="text-link">View case study →</span></span></a>`)
 +section('Questions','Frequently asked questions','<details class="faq"><summary>Are third-party fees included?</summary><p>External subscriptions, hosting and processing fees are separate unless included in your proposal.</p></details><details class="faq"><summary>How do we begin?</summary><p>Share your requirements in the project inquiry. We will review the scope before proposing deliverables and timing.</p></details>')
 +section('Next steps','Start your project',`<p>Share your requirements or book a discovery consultation. Your personalized quote and agreement follow the consultation.</p><div class="actions">`+link('/start/?service='+encodeURIComponent(n),'Submit an inquiry','btn')+link('/contact/?service='+encodeURIComponent(n)+'#discovery','Schedule a consultation','btn outline')+'</div>');
}



