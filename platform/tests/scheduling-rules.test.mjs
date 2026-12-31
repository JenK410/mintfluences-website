import test from 'node:test';import assert from 'node:assert/strict';import {chicagoInstant,recurringWindows} from '../scheduling-rules.js';
test('Chicago daylight saving and exclusions',()=>{
 assert.equal(new Date(chicagoInstant('2027-01-07','10:00')).toISOString(),'2027-01-07T16:00:00.000Z');
 assert.equal(new Date(chicagoInstant('2027-07-07','10:00')).toISOString(),'2027-07-07T15:00:00.000Z');
 assert.throws(()=>chicagoInstant('2027-03-14','02:30'));
 assert.throws(()=>chicagoInstant('2027-11-07','01:30'));
 assert.equal(recurringWindows('2027-01-04',5,[1,2,3,4,5],'10:00','18:00',['2027-01-05']).length,4);
});
