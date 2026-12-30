import test from 'node:test';
import assert from 'node:assert/strict';
import {inquiryPreview} from '../functions/_lib/inquiry-preview.js';
test('owner email includes inquiry details and dashboard link',()=>{
 const text=inquiryPreview({id:'abc',business:'Example',name:'Alex',email:'alex@example.com',projects:['New website'],objectives:'Launch'});
 for(const value of ['Business: Example','Contact: Alex','Project type: New website','Goals: Launch','/owner/#inquiry-abc'])assert.ok(text.includes(value));
});
