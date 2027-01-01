import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projects,cards,caseBody} from '../scripts/portfolio-render.mjs';
test('portfolio case studies have assets, valuation and live links',()=>{
 for(const p of projects){
  const html=caseBody(p);
  assert.ok(html.includes('Estimated Professional Development Value'));
  assert.ok(html.includes(p.url));
  for(const [name] of p.images)assert.ok(fs.existsSync('dist/media/'+p.dir+'/'+name+'.webp'));
  assert.ok(fs.existsSync('dist/portfolio/'+p.slug+'/index.html'));
 }
 assert.ok(cards().includes('Ninja Transformation Challenge'));
});
