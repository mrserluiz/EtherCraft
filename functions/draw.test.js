import {test} from 'node:test'; import assert from 'node:assert/strict'; import {draw} from './draw.js';
test('bijeção sem autoatribuição',()=>{for(let n=2;n<=100;n++){const ids=Array.from({length:n},(_,i)=>String(i));const pairs=draw(ids);assert.equal(new Set(pairs.map(p=>p.recipientUid)).size,n);assert.ok(pairs.every(p=>p.uid!==p.recipientUid));}});
test('rejeita duplicados e lista insuficiente',()=>{assert.throws(()=>draw(['a']));assert.throws(()=>draw(['a','a']));});
