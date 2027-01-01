import {projects as original,caseBody as originalCase} from './portfolio-content.mjs';
import {ninja,editorial} from './portfolio-enhancements.mjs';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const projects=[...original,ninja].map(p=>({...p,...editorial[p.slug]}));
const value=p=>p.hours.reduce((n,[,h])=>n+h*100,0);
const money=n=>'$'+n.toLocaleString('en-US');
const image=(p,i)=>'/media/'+p.dir+'/'+p.images[i][0]+'.webp';
export function cards(){
 return '<div class="project-grid">'+projects.map(p=>`<article class="project-card portfolio-card"><a class="card-image" href="/portfolio/${p.slug}/"><img loading="lazy" src="${image(p,0)}" alt="${esc(p.name)} homepage"></a><div class="card-content"><p class="eyebrow">${esc(p.industry)} · ${esc(p.type)}</p><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p><p><strong>Capabilities</strong> · ${p.features.slice(0,3).map(esc).join(' · ')}</p><p><strong>Estimated Professional Development Value</strong><br>${money(value(p))}</p><div class="actions"><a class="btn" href="/portfolio/${p.slug}/">View Case Study</a><a class="btn outline" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit Live Website ↗</a></div></div></article>`).join('')+'</div>';
}
export {preview} from './portfolio-content.mjs';
const section=(label,title,body)=>`<section class="section wrap"><p class="eyebrow">${label}</p><h2>${title}</h2>${body}</section>`;
export function caseBody(p){
 return `<section class="intro wrap"><p class="eyebrow">${esc(p.industry)} · ${esc(p.type)}</p><h1>${esc(p.name)}</h1><p class="lede">${esc(p.summary)}</p><div class="actions"><a class="btn" href="/start/?package=Custom%20project">Start a Similar Project</a><a class="btn outline" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit Live Website ↗</a></div></section>`
 +section('Project overview','Purpose and audience','<p>'+esc(p.summary)+'</p>')
 +section('Project objectives','The brief','<p>'+esc(p.requirements)+'</p>')
 +section('The solution','Development approach','<p>'+esc(p.approach)+'</p>')
 +section('Design & brand identity','Visual direction','<p>'+esc(p.design)+'</p>')
 +section('Features & functionality','Delivered capabilities','<ul class="detail-list">'+p.features.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>')
 +section('Technical architecture','Technology and integrations','<p>'+esc(p.tech)+'</p>')
 +section('Project gallery','Actual project captures',`<div class="gallery">${p.images.map(([,label],i)=>`<a class="gallery-item" href="${image(p,i)}" target="_blank" rel="noopener"><img loading="lazy" src="${image(p,i)}" alt="${esc(p.name+' — '+label)}"><span>${esc(label)} · Open image ↗</span></a>`).join('')}</div>`+(p.video?`<video controls playsinline preload="none" poster="${image(p,0)}"><source src="/media/${p.dir}/walkthrough.mp4" type="video/mp4"></video>`:''))
 +`<div class="section wrap" data-public-media="${p.slug}"></div>`
 +section('Development valuation','Estimated Professional Development Value',`<p>Planning estimate using an assumed $100/hour replacement rate. Hours are estimates, not recorded client charges or business value.</p><ul class="detail-list">${p.hours.map(([label,h])=>'<li>'+esc(label)+' · '+h+' hours · '+money(h*100)+'</li>').join('')}</ul><p><strong>Estimated total · ${money(value(p))}</strong></p>`)
 +section('Business benefits','Practical value','<p>'+esc(p.benefit)+'</p><a class="btn outline" href="'+p.url+'" target="_blank" rel="noopener noreferrer">Visit Live Website ↗</a>')
 +section('Start your project','Build your digital solution','<a class="btn" href="/start/?package=Custom%20project">Start a Similar Project</a>')
 +'<script src="/portfolio.js?v=12" defer></script>';
}
