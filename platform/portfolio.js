(() => {
  const mediaRoot=document.querySelector('[data-public-media]');
  if(mediaRoot) fetch('/api/portfolio?project='+mediaRoot.dataset.publicMedia).then(r=>r.json()).then(({media})=>{
    if(!media?.length)return;
    for(const m of media){
      const figure=document.createElement('figure');
      const el=document.createElement(m.media_type==='video'?'video':'img');
      el.src='/api/portfolio?project='+mediaRoot.dataset.publicMedia+'&id='+m.id;
      if(el.tagName==='VIDEO'){el.controls=true;el.preload='none';el.playsInline=true}else{el.loading='lazy';el.alt=m.caption||'Project image'}
      const caption=document.createElement('figcaption');caption.textContent=m.caption;
      figure.append(el,caption);mediaRoot.append(figure);
    }
  }).catch(()=>{});
  const projects = [
    ['CR Candles','cr-candles','candles'],
    ['Remnant Cutz','remnant-cutz','remnant'],
    ['Wallflower Garden','wallflower-garden','wallflower']
  ];
  const preview = document.querySelector('[data-preview]');
  if (preview) {
    let project = 0, device = 'desktop';
    const update = () => {
      const [name,slug,dir] = projects[project];
      const image = preview.querySelector('[data-preview-image]');
      image.src = '/media/' + dir + '/hero.webp';
      image.alt = name + ' desktop screenshot';
      preview.querySelector('[data-frame]').dataset.frame = device;
      preview.querySelector('[data-preview-label]').textContent = 'Desktop capture · ' + name + ' · ' + device + ' frame';
      preview.querySelector('[data-preview-link]').href = '/portfolio/' + slug + '/';
      preview.querySelectorAll('[data-project]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.project) === project)));
      preview.querySelectorAll('[data-device]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.device === device)));
    };
    preview.querySelectorAll('[data-project]').forEach(b => b.addEventListener('click', () => { project = Number(b.dataset.project); update(); }));
    preview.querySelectorAll('[data-device]').forEach(b => b.addEventListener('click', () => { device = b.dataset.device; update(); }));
    fetch('/api/portfolio?featured=true').then(r=>r.ok?r.json():null).then(data=>{
      if(!data?.featured)return;
      const controls=preview.querySelector('.preview-controls');
      const buttons=[...controls.querySelectorAll('[data-project]')];
      const enabled=data.featured.filter(x=>x.enabled);
      for(const b of buttons)b.hidden=!enabled.some(x=>x.project===projects[Number(b.dataset.project)]?.[1]);
      for(const x of enabled){const b=buttons.find(b=>projects[Number(b.dataset.project)]?.[1]===x.project);if(b)controls.append(b)}
      if(!enabled.length){preview.hidden=true;return}
      project=projects.findIndex(p=>p[1]===enabled[0].project);if(project<0){preview.hidden=true;return}update();
    }).catch(()=>{});
  }
  const items = [...document.querySelectorAll('[data-lightbox]')];
  const dialog = document.querySelector('dialog.lightbox');
  if (!dialog || !items.length) return;
  let index = 0, opener;
  const show = i => {
    index = (i + items.length) % items.length;
    const item = items[index], image = dialog.querySelector('img');
    image.src = item.dataset.src;
    image.alt = item.dataset.caption;
    dialog.querySelector('[role=status]').textContent = item.dataset.caption + ' · ' + (index + 1) + ' of ' + items.length;
  };
  items.forEach((item,i) => item.addEventListener('click', () => { opener = item; show(i); dialog.showModal(); }));
  dialog.querySelector('[data-prev]').addEventListener('click', () => show(index-1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(index+1));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(index + (e.key === 'ArrowLeft' ? -1 : 1)); }
  });
  dialog.addEventListener('close', () => opener?.focus());
})();
