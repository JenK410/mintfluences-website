import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projects} from '../scripts/portfolio-content.mjs';
import {onRequestPost} from '../functions/api/portfolio.js';

test('client case studies and approved media are built',()=>{
 for(const p of projects){
  const html=fs.readFileSync('dist/portfolio/'+p.slug+'/index.html','utf8');
  assert.ok(html.includes(p.name));
  assert.ok(html.includes(p.url));
  for(const [name] of p.images)assert.ok(fs.existsSync('dist/media/'+p.dir+'/'+name+'.webp'));
  if(p.video)assert.ok(fs.existsSync('dist/media/'+p.dir+'/walkthrough.mp4'));
 }
});
test('portfolio writes require owner configuration',async()=>{
 const r=await onRequestPost({request:new Request('https://www.mintfluences.com/api/portfolio',{method:'POST'}),env:{}});
 assert.equal(r.status,401);
});
