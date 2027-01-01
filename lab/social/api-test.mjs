import assert from 'node:assert/strict';
import worker,{revision} from './api.mjs';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../../js/social-demo.js',import.meta.url),'utf8');
const {mount}=await import('data:text/javascript;base64,'+Buffer.from(source.replace('https://ethercraft-social-lab.mrserluiz.workers.dev','https://lab.invalid')).toString('base64'));
const origin='https://test.invalid',project='ethercraft-378c3';
const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,
  publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const env={SITE_ORIGIN:origin,MODE:'lab',SERVICE_EMAIL:'test@example.invalid',FIREBASE_KEY:'mock',
  SERVICE_KEY:Buffer.from(await crypto.subtle.exportKey('pkcs8',keys.privateKey)).toString('base64')};
const claims={aud:project,iss:'https://securetoken.google.com/'+project,sub:'editor',auth_time:100,exp:4102444800};
const token='mock.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.mock';
const base='projects/'+project+'/databases/(default)/documents/';
let seq=0,validSince='90',race=false;
const docs=new Map(),transactions=new Map();
function put(path,fields){
  docs.set(base+path,{name:base+path,fields,updateTime:String(++seq)});
}
const role=stringValue=>put('usuarios/editor',{role:{stringValue}});
const grant=booleanValue=>put('socialLabAccess/editor',Object.fromEntries(
  ['active','read','save','approve','simulate','account'].map(k=>[k,{booleanValue}])));
role('admin');grant(true);
globalThis.fetch=async(url,init)=>{
  const data=typeof init.body==='string'?JSON.parse(init.body):{};
  if(url.startsWith('https://graph.facebook.com/v27.0/')){
    assert.equal(init.headers.Authorization,'Bearer mock-only');
    return Response.json({username:'ethercraft.oficial',id:'123',media_count:12});
  }
  if(url.startsWith('https://identitytoolkit.googleapis.com/')){
    assert.equal(data.idToken,token);
    return Response.json({users:[{localId:'editor',validSince}]});
  }
  if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'mock-service'});
  assert.ok(url.startsWith('https://firestore.googleapis.com/v1/'+base.slice(0,-1)));
  const u=new URL(url),name=u.pathname.slice(4);
  if(name.endsWith(':beginTransaction')){
    const transaction=String(++seq);
    transactions.set(transaction,new Map());return Response.json({transaction});
  }
  if(name.endsWith(':rollback')){transactions.delete(data.transaction);return Response.json({})}
  if(name.endsWith(':commit')){
    const reads=transactions.get(data.transaction);
    if(race && reads){race=false;grant(false)}
    const conflict=()=>Response.json({error:{status:'ABORTED'}},{status:409});
    for(const [key,time] of reads||[])if(docs.get(key)?.updateTime!==time)return conflict();
    for(const w of data.writes){
      const old=docs.get(w.update.name);
      if(w.currentDocument.exists===false?old:old?.updateTime!==w.currentDocument.updateTime)return conflict();
    }
    for(const w of data.writes)put(w.update.name.slice(base.length),w.update.fields);
    transactions.delete(data.transaction);
    return Response.json({});
  }
  const item=docs.get(name);
  transactions.get(u.searchParams.get('transaction'))?.set(name,item?.updateTime);
  return item?Response.json(item):new Response(null,{status:404});
};
async function send(op,input={},from=origin,bearer=token){
  const body=JSON.stringify(input);
  return worker.fetch(new Request('https://lab.invalid/'+op,{method:'POST',body,headers:{
    Origin:from,Authorization:'Bearer '+bearer,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))
  }}),env);
}
assert.equal((await send('read',{},'https://other.invalid')).status,403);
assert.equal((await send('publish')).status,404);
assert.equal((await send('read',{},origin,'')).status,401);
validSince='110';assert.equal((await send('read')).status,401);validSince='90';
role('player');assert.equal((await send('read')).status,403);role('admin');
assert.equal((await send('account')).status,503);
Object.assign(env,{ALLOW_ACCOUNT_READ:'yes',IG_TOKEN:'mock-only',IG_USER_ID:'999'});
assert.equal((await send('account')).status,403);
env.IG_USER_ID='123';
const account=await (await send('account')).json();
assert.equal(account.verified,true);
assert.ok(!JSON.stringify(account).includes('mock-only'));
assert.equal(account.accountInfo.mediaCount,12);
const target={uid:'second',rights:['read','account']};
assert.equal((await send('grant',target)).status,403);
env.SOCIAL_OWNER_UID='editor';
docs.get(base+'socialLabAccess/editor').fields.manage={booleanValue:true};
assert.equal((await send('grant',target)).status,403);
put('usuarios/second',{role:{stringValue:'admin'}});
assert.equal((await send('grant',{...target,rights:['read','manage']})).status,400);
assert.equal((await send('grant',target)).status,200);
assert.deepEqual((await (await send('inspect',target)).json()).access,target.rights);
assert.equal((await send('revoke',target)).status,200);
assert.deepEqual((await (await send('inspect',target)).json()).access,[]);
const photo='a'.repeat(64),caption='Frost',id=await revision(photo,caption),body={revision:id};
assert.equal((await send('save',{...body,photo,caption:'changed'})).status,400);
assert.equal((await send('save',{...body,photo,caption})).status,200);
assert.equal((await send('simulate',body)).status,409);
assert.equal((await send('approve',body)).status,200);
race=true;assert.equal((await send('simulate',body)).status,409);
assert.equal((await send('simulate',body)).status,403);
grant(true);
assert.deepEqual((await Promise.all([send('simulate',body),send('simulate',body)])).map(r=>r.status).sort(),[200,409]);
assert.equal((await (await send('read',body)).json()).phase,'simulated');
const fields={},buttons=[{},{},{}];
globalThis.document={createElement:()=>({})};
globalThis.FileReader=class{readAsDataURL(){this.result='data:image/jpeg;base64,/9j/';this.onload()}};
const root={querySelector:key=>fields[key]??={},querySelectorAll:key=>key==='[data-action]'?buttons:[],contains:()=>true};
root.querySelector('ol').prepend=()=>{};
const google=globalThis.fetch;
globalThis.fetch=(url,init)=>{
  if(!url.startsWith('https://lab.invalid/'))return google(url,init);
  assert.equal(init.headers.Authorization,'Bearer '+token);
  assert.equal(init.credentials,'omit');
  assert.equal(init.redirect,'error');
  return send(url.split('/').pop(),JSON.parse(init.body));
};
await mount(root,{uid:'editor',getIdToken:async()=>token});
await fields['[data-account]'].onclick();
assert.match(fields['[role=status]'].textContent,/confirmada/);
fields.img.removeAttribute=()=>{};fields.img.decode=async()=>{};
fields.textarea.value='Aventura';
const file=fields['[type=file]'];
file.files=[new Blob([Uint8Array.of(255,216,255)],{type:'image/jpeg'})];
await file.onchange();
for(const b of buttons){assert.equal(b.disabled,false);await b.onclick()}
assert.equal(fields.span.textContent,'Publicação simulada');
assert.equal([...docs.keys()].filter(k=>k.includes('/socialLabReservations/')).length,2);
assert.ok([...docs.keys()].filter(k=>k.includes('/socialLabAudit/')).length>=14);
assert.equal(JSON.stringify([...docs.values()]).includes(token),false);
console.log('OK • painel + Worker, API Google simulada, revogação, conflitos, 2 revisões distintas, auditoria');
