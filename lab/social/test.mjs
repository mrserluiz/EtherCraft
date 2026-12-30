import assert from 'node:assert/strict';
import worker,{simulation} from './worker.mjs';
const events=[], used=new Set();
const grant={admin:true,read:true,publish:true};
const run=simulation({
  verify:async id=>['editor','player'].includes(id)?id:null,
  access:async uid=>uid==='editor'?grant:{admin:false,read:true,publish:true},
  reserveApproved:async (uid,id)=>{
    if(id!=='demo-v1'||used.has(id))return false;
    used.add(id);return true;
  },
  audit:async event=>events.push(event)
});
async function check(user,read=false,id='demo-v1'){
  return (await run(new Request('https://local.invalid/'+(read?'account':'simulate'),{
    method:read?'GET':'POST',headers:{Authorization:'Bearer '+user,'X-Draft-Revision':id}
  }))).status;
}
assert.equal(worker.fetch().status,503);
assert.equal(await check('invalid'),401);
assert.equal(await check('player',true),403);
assert.equal(await check('player'),403);
assert.equal(await check('editor',true),200);
grant.publish=false;
assert.equal(await check('editor'),403);
grant.publish=true;
assert.equal(await check('editor',false,'other'),409);
assert.deepEqual((await Promise.all([check('editor'),check('editor')])).sort(),[200,409]);
assert.equal(used.size,1);
assert.equal(events.length,8);
console.log('OK • 8 requisições simuladas, 1 reserva, 8 registros');
