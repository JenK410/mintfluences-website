import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {onRequestPost as inquiry} from '../functions/api/inquiry.js';
import {onRequestPost as session} from '../functions/api/session.js';
import {onRequestPost as leads} from '../functions/api/leads.js';
import {onRequestPost as deposit} from '../functions/api/deposit.js';
import {onRequestPost as webhook} from '../functions/api/stripe-webhook.js';
const request=()=>new Request('https://example.com/api/test',{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json'},body:'{}'});
test('unconfigured endpoints fail closed',async()=>{
 for(const fn of [inquiry,session,leads,deposit,webhook])assert.ok((await fn({request:request(),env:{}})).status>=400);
});
test('build contains public pages and restricted schema',()=>{
 for(const f of ['index.html','start/index.html','pricing/index.html','owner/index.html','services/custom-website-design/index.html','portfolio/index.html','sitemap.xml'])assert.ok(fs.existsSync('dist/'+f),f);
 const sql=fs.readFileSync('db/001_phase1.sql','utf8');assert.match(sql,/enable row level security/);assert.match(sql,/revoke all on public.inquiries from anon, authenticated/);
});
test('private endpoints reject missing credentials',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'anon',SUPABASE_SERVICE_KEY:'secret',OWNER_USER_ID:'owner',STRIPE_TEST_SECRET:'sk_test_example'};
 for(const fn of [leads,deposit])assert.equal((await fn({request:request(),env})).status,401);
});
