(() => {
 const root=document.querySelector('[data-custom-projects]');if(!root)return;
 fetch('/api/portfolio-projects').then(r=>r.json()).then(({projects})=>{for(const p of projects||[]){
  const card=document.createElement('article'),a=document.createElement('a'),body=document.createElement('div'),type=document.createElement('p'),h=document.createElement('h3'),summary=document.createElement('p');
  card.className='project-card';a.href='/portfolio/project/?slug='+encodeURIComponent(p.slug);type.className='eyebrow';type.textContent=p.project_type;h.textContent=p.name;summary.textContent=p.summary;
  body.append(type,h,summary);a.append(body);card.append(a);root.append(card);
 }}).catch(()=>{});
})();
