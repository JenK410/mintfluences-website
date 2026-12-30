const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const projects = [
  {
    slug:'cr-candles', name:'CR Candles', type:'E-commerce storefront', url:'https://crcandle.com',
    tags:['E-commerce','Payments','Shipping'], dir:'candles', video:true,
    summary:'A custom storefront for handcrafted candles, with product discovery, configurable purchases and checkout.',
    requirements:'Present a varied product catalog, help shoppers find fragrances and support customized orders from selection through shipping.',
    approach:'The storefront organizes products into searchable categories and guides shoppers through configuration, pricing and checkout. The project was completed in two days.',
    features:['Category filtering and live product and fragrance search','Product customization and dynamic pricing','Interactive fragrance recommendation quiz and product gallery','Shopping cart, order tracking and shipping calculations'],
    tech:'Stripe for payments, EasyPost and UPS for shipping calculations, Cloudflare hosting and deployment, and IONOS domain configuration. Third-party business accounts were also configured.',
    images:[['hero','Storefront homepage'],['shop','Product catalog and filters'],['quiz','Fragrance recommendation quiz']],
    services:['E-commerce Development','Website Development','Technical Integrations']
  },
  {
    slug:'remnant-cutz', name:'Remnant Cutz', type:'Service business website', url:'https://remnantcutz.com',
    tags:['Service business','Appointments','Administration'], dir:'remnant', video:true,
    summary:'A premium service-business website with a distinctive black-and-gold identity and appointment pathways.',
    requirements:'Present the barber’s services, pricing, business information and booking options in a cohesive experience.',
    approach:'An editorial layout pairs the client’s luxury visual identity with clear service descriptions and prominent appointment requests.',
    features:['Service and pricing presentation','Professional photography gallery','Appointment integration','Owner authentication and administrative tools','Business hours and contact information'],
    tech:'Custom responsive website with Booksy appointment integration and authenticated owner administration.',
    images:[['hero','Homepage'],['about','Founder introduction'],['services','Service menu'],['contact','Visit and contact information']],
    services:['Custom Website Design','Website Development','Booking Systems']
  },
  {
    slug:'wallflower-garden', name:'Wallflower Garden', type:'Interactive event application', url:'https://plantswallflowergarden.com',
    tags:['Web application','Event management','Interactive'], dir:'wallflower', video:false,
    summary:'A custom event application with distinct host and audience experiences for the Glasshouse Games.',
    requirements:'Coordinate eight games, scores, timing and audience displays during a live event.',
    approach:'Separate host controls from the audience display while keeping the event’s greenhouse-inspired visual identity consistent.',
    features:['Eight interactive game modules','Separate host and audience interfaces','Championship scoring and event countdown','Interactive questions and answers','Event pamphlet with PDF download'],
    tech:'Custom interactive web application with dedicated host controls, audience presentation and a downloadable event guide.',
    images:[['hero','Event homepage'],['host','Host entry screen'],['controls','Host control room'],['audience','Audience display']],
    services:['Website Development','Business Automation','Technical Integrations']
  }
];
const img = (p,i) => '/media/'+p.dir+'/'+p.images[i][0]+'.webp';
export function cards() {
  return '<div class="project-grid">'+projects.map(p=>`<article class="project-card" data-project-slug="${p.slug}"><a href="/portfolio/${p.slug}/"><img loading="lazy" src="${img(p,0)}" alt="${escape(p.name)} homepage"><div><p class="eyebrow">${p.type}</p><h3>${p.name}</h3><p>${p.summary}</p><span class="text-link">View case study →</span></div></a></article>`).join('')+'</div>';
}
export function preview() {
  return `<div class="project-preview" data-preview><div class="preview-head"><span>Featured projects</span><div class="preview-controls">${projects.map((p,i)=>`<button type="button" data-project="${i}" aria-pressed="${i===0}">${p.name}</button>`).join('')}</div></div><div class="preview-controls device-controls">${['Desktop','Tablet','Mobile'].map((n,i)=>`<button type="button" data-device="${n.toLowerCase()}" aria-pressed="${i===0}">${n}</button>`).join('')}</div><div class="preview-fallback" data-preview-fallback hidden><img src="/digital-foundation.svg" alt="Illustration of connected website, commerce and automation systems"><p class="eyebrow">Digital solutions</p><p>Websites, commerce and connected business systems.</p><a class="text-link" href="/services/">Explore our services →</a></div><div class="preview-stage" data-frame="desktop"><img data-preview-image src="${img(projects[0],0)}" alt="CR Candles desktop capture"></div><p class="muted" data-preview-label>Desktop capture · CR Candles</p><a class="text-link" data-preview-link href="/portfolio/cr-candles/">View case study →</a></div>`;
}
export function caseBody(p) {
  const section=(label,title,body)=>`<section class="section wrap"><p class="eyebrow">${label}</p><h2>${title}</h2>${body}</section>`;
  const list=a=>'<ul class="detail-list">'+a.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ul>';
  return `<section class="intro wrap"><p class="eyebrow">Client project · ${p.type}</p><h1>${p.name}</h1><p class="lede">${p.summary}</p><div class="actions"><a class="btn" href="/start/?package=Custom%20project">Start a Similar Project</a><a class="btn outline" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit live website ↗</a></div></section>`
  +section('Project overview','The brief',`<div class="split"><div><h3>Business requirements</h3><p>${p.requirements}</p></div><div><h3>Development approach</h3><p>${p.approach}</p></div></div>`)
  +section('Delivery','Implemented features',list(p.features)+`<h3>Technology and integrations</h3><p>${p.tech}</p>`)
  +section('Project media','Screenshots and walkthrough',`<div class="gallery" data-gallery>${p.images.map(([key,label],i)=>`<button type="button" class="gallery-item" data-lightbox="${i}" data-src="${img(p,i)}" data-caption="${escape(label)}"><img loading="lazy" src="${img(p,i)}" alt="${escape(p.name+' — '+label)}"><span>${label} · Enlarge</span></button>`).join('')}</div><dialog class="lightbox"><div class="lightbox-tools"><button type="button" data-prev>Previous</button><button type="button" data-next>Next</button><button type="button" data-close>Close</button></div><img alt=""><p role="status"></p></dialog>`
  +(p.video?`<h3>Video walkthrough</h3><video controls playsinline preload="none" poster="${img(p,0)}"><source src="/media/${p.dir}/walkthrough.mp4" type="video/mp4">Your browser does not support video playback.</video>`:''))
  +`<div class="section wrap" data-public-media="${p.slug}"></div>`
  +section('Related capabilities','Services used',p.services.map(s=>`<p><a class="text-link" href="/services/${s.toLowerCase().replaceAll(' ','-')}/">${s} →</a></p>`).join('')+`<a class="btn" href="/start/?package=Custom%20project">Start a Similar Project</a>`)
  +'<script src="/portfolio.js?v=ec57bdc" defer></script>';
}


