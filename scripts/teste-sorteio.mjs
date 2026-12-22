import assert from 'node:assert/strict';
import {plan} from './sorteio-natal.mjs';
const rows=new Map(), event={ativo:true,fase:'inscricoes'};
const close=Date.parse('2026-12-25T02:00:00Z');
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

assert.equal(close, Date.parse('2026-12-24T23:00:00-03:00'));
const live={ativo:true,fase:'inscricoes',total:7};
const seven=new Map(Array.from({length:7},(_,i)=>[String(i),{nick:'nick'+i}]));
const first=plan(live,seven,close-1);
assert.equal(first.updates.size,6);
for(const [id,p] of first.updates)Object.assign(seven.get(id),p,{escolha:'PÁ',mensagem:'Feliz Natal',item:'Minha pá'});
Object.assign(live,first.event);
const before=structuredClone(seven);
for(const delay of [0,300000]){
  const final=plan(live,seven,close+delay);
  assert.equal(final.event.paresNatal,'7');
  assert.equal(final.event.sorteado,true);
  assert.equal(final.updates.size,1);
  const [[id,p]]=final.updates;
  assert(!seven.get(id).sorteadoUid);
  assert.equal(p.parNatal,'zio');
  assert.equal(p.sorteadoUid,id);
  assert.equal(new Set([p.reservaNatal,p.reservaNatal2,p.reservaNatal3].filter(Boolean)).size,3);
  assert.deepEqual(seven,before);
}
seven.set('8',{nick:'ultimo'});
const even=plan({...live,total:8},seven,close+300000);
assert.equal(even.updates.size,2);
assert.equal(even.updates.get(even.updates.get('8').sorteadoUid).sorteadoUid,'8');
assert.equal(even.event.fase,'presentes');
