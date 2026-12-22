import assert from 'node:assert/strict';
import {plan} from './sorteio-natal.mjs';
const rows=new Map(), event={ativo:true,fase:'inscricoes'};
const close=Date.parse('2026-12-25T02:55:00Z');
for(let i=1;i<=499;i++){
  rows.set(String(i),{nick:'p'+i});
  event.total=i;
  const job=plan(event,rows,close-1);
  if(i<4 || i%2){assert.equal(job,undefined);continue;}
  assert.equal(job.updates.size,i===4?4:2);
  for(const [id,p] of job.updates){
    assert(!rows.get(id).sorteadoUid);
    assert.notEqual(id,p.sorteadoUid);
    assert.equal(job.updates.get(p.sorteadoUid).sorteadoUid,id);
    assert.equal(new Set([p.reservaNatal,p.reservaNatal2,p.reservaNatal3]).size,3);
    Object.assign(rows.get(id),p);
  }
  Object.assign(event,job.event);
  assert.equal(plan(event,rows,close-1),undefined);
}
const last=plan(event,rows,close);
assert.equal(last.updates.size,1);
assert.equal(last.updates.get('499').parNatal,'zio');
assert.equal(last.event.fase,'presentes');
assert.equal(plan({...event,...last.event},rows,close),undefined);
assert.throws(()=>plan({...event,total:498},rows,close));
assert.equal(plan({...event,ativo:false},rows,close),undefined);
