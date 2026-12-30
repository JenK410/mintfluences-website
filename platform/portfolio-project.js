(() => {
 const root=document.querySelector('[data-project-detail]');if(!root)return;
 const slug=new URLSearchParams(location.search).get('slug');
 const status=root.querySelector('[role=status]');
 if(!slug){status.textContent='Project not found.';return}
 const add=(tag,text,parent=root)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el};
 fetch('/api/portfolio-projects?slug='+encodeURIComponent(slug)).then(r=>r.json()).then(({projects})=>{
  const p=projects?.[0];if(!p)throw Error('Project not found.');
  status.remove();document.title=p.name+' | Mintfluences';add('p',p.project_type).className='eyebrow';add('h1',p.name);add('p',p.summary).className='lede';
  for(const [title,body] of [['Requirements',p.requirements],['Development approach',p.approach],['Technology',p.technology]])if(body){add('h2',title);add('p',body)}
  if(/^https?:\/\//i.test(p.website_url)){const a=add('a','Visit live website');a.href=p.website_url;a.rel='noopener noreferrer';a.target='_blank'}
  const media=document.createElement('div');media.className='gallery';root.append(media);
  fetch('/api/portfolio?project='+encodeURIComponent(slug)).then(r=>r.json()).then(({media:items})=>{for(const m of items||[]){
   const fig=document.createElement('figure'),el=document.createElement(m.media_type==='video'?'video':'img');el.src='/api/portfolio?project='+encodeURIComponent(slug)+'&id='+encodeURIComponent(m.id);
   if(el.tagName==='VIDEO'){el.controls=true;el.preload='none'}else{el.alt=m.caption;el.loading='lazy';el.onclick=()=>{const d=document.createElement('dialog');d.className='lightbox';const close=add('button','Close',d),image=document.createElement('img');image.src=el.src;image.alt=el.alt;d.append(image);document.body.append(d);close.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}}
   fig.append(el);add('figcaption',m.caption,fig);media.append(fig)
  }}).catch(()=>{});
 }).catch(e=>status.textContent=e.message);
})();
