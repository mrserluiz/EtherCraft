// Worker de homologação. Não existe rota para publicação na Meta.
const project='ethercraft-378c3';
const base='projects/'+project+'/databases/(default)/documents';
const api='https://firestore.googleapis.com/v1/';
const str=stringValue=>({stringValue});
const encode=value=>Object.fromEntries(Object.entries(value).map(([k,v])=>[k,str(v)]));
const read=(doc,key)=>doc?.fields?.[key]?.stringValue;
const fail=status=>{throw Object.assign(new Error(),{status})};

async function json(url,init){
  const response=await fetch(url,{...init,redirect:'error',cache:'no-store'});
  if(!response.ok)fail(503);
  return response.json();
}
async function identity(token,env){
  const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.FIREBASE_KEY),{
    method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})
  });
  if(!res.ok)fail(res.status===400?401:503);
  const user=(await res.json()).users?.[0];
  // O Google já verificou o token. O Firestore também o verifica ao ler o perfil.
  const part=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const claims=JSON.parse(atob(part));
  if(!user || user.disabled || !/^[a-zA-Z0-9_-]{1,128}$/.test(user.localId) ||
    claims.sub!==user.localId || claims.aud!==project || claims.iss!=='https://securetoken.google.com/'+project ||
    !(claims.exp>Date.now()/1000) || !Number.isInteger(claims.auth_time) ||
    !user.validSince || !(claims.auth_time>=Number(user.validSince)))fail(401);
  return user.localId;
}
function b64(bytes){
  return btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
async function service(env){
  const now=Math.floor(Date.now()/1000), endpoint='https://oauth2.googleapis.com/token';
  const bytes=s=>new TextEncoder().encode(s);
  const pack=x=>b64(bytes(JSON.stringify(x)));
  const data=pack({alg:'RS256',typ:'JWT'})+'.'+pack({iss:env.SERVICE_EMAIL,
    scope:'https://www.googleapis.com/auth/datastore',aud:endpoint,iat:now,exp:now+600});
  const pem=env.SERVICE_KEY.replace(/-----[^-]+-----|\s/g,'');
  const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),
    {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,bytes(data));
  const result=await json(endpoint,{method:'POST',body:new URLSearchParams({
    grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:data+'.'+b64(new Uint8Array(sig))
  })});
  if(!result.access_token)fail(503);
  return result.access_token;
}
function database(token,admin){
  let transaction;
  const headers=t=>({Authorization:'Bearer '+t,'Content-Type':'application/json'});
  return {
    async begin(){
      const r=await json(api+base+':beginTransaction',{method:'POST',headers:headers(admin),body:'{}'});
      transaction=r.transaction;
      if(!transaction)fail(503);
    },
    async rollback(){
      if(!transaction)return;
      const body=JSON.stringify({transaction});
      transaction=null;
      await fetch(api+base+':rollback',{method:'POST',headers:headers(admin),body,redirect:'error'});
    },
    async get(path,asUser=false){
      const r=await fetch(api+base+'/'+path+(transaction?'?transaction='+encodeURIComponent(transaction):''),{headers:headers(asUser?token:admin),redirect:'error',cache:'no-store'});
      if(r.status===404)return null;
      if(asUser && [401,403].includes(r.status))fail(r.status);
      if(!r.ok)fail(503);
      return r.json();
    },
    async commit(writes){
      const r=await fetch(api+base+':commit',{method:'POST',headers:headers(admin),redirect:'error',body:JSON.stringify({writes,transaction})});
      if(!r.ok){
        const code=(await r.json()).error?.status;
        fail(['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(code)?409:503);
      }
    }
  };
}

const create=(path,data)=>({update:{name:base+'/'+path,fields:encode(data)},currentDocument:{exists:false}});
const audit=(uid,action,id,result)=>({
  ...create('socialLabAudit/'+crypto.randomUUID(),{uid,action,id,result:String(result)}),
  updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]
});

async function account(env){
  if(env.ALLOW_ACCOUNT_READ!=='yes' || !env.IG_TOKEN || !/^[0-9]+$/.test(env.IG_USER_ID||''))fail(503);
  const data=await json('https://graph.facebook.com/v27.0/'+env.IG_USER_ID+'?fields=id,username,media_count',{
    headers:{Authorization:'Bearer '+env.IG_TOKEN}
  });
  if(String(data.id)!==env.IG_USER_ID || data.username!=='ethercraft.oficial')fail(403);
  return {username:data.username,mediaCount:Number.isSafeInteger(data.media_count)?data.media_count:null};
}
export async function operation(db,uid,action,input,env){
  let id='';
  try{
    const self=await db.get('usuarios/'+uid,true);
    if(read(self,'role')!=='admin')fail(403);
    await db.begin();
    const profile=await db.get('usuarios/'+uid);
    const grant=await db.get('socialLabAccess/'+uid);
    const manager=env.SOCIAL_OWNER_UID===uid && grant?.fields?.manage?.booleanValue===true;
    const managing=['inspect','grant','revoke'].includes(action);
    if(read(profile,'role')!=='admin' || grant?.fields?.active?.booleanValue!==true ||
      grant.fields.read?.booleanValue!==true || (managing?!manager:grant.fields[action]?.booleanValue!==true))fail(403);
    const rights=['save','approve','simulate','account'].filter(k=>grant.fields[k]?.booleanValue===true);
    if(env.ALLOW_ACCOUNT_READ!=='yes' && rights.includes('account'))rights.splice(rights.indexOf('account'),1);
    const writes=[];
    if(manager)rights.push('manage');
    let access;
    if(managing){
      const target=input?.uid;
      if(typeof target!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(target)||target===uid)fail(400);
      id=target;
      const path='socialLabAccess/'+target;
      const old=await db.get(path);
      const flags=['read','account','save','approve','simulate'];
      const values=old?.fields||{};
      access=flags.filter(k=>values.active?.booleanValue===true && values[k]?.booleanValue===true);
      if(action!=='inspect'){
        const allow=action==='grant';
        if(allow && read(await db.get('usuarios/'+target),'role')!=='admin')fail(403);
        if(allow && (!Array.isArray(input.rights)||!input.rights.includes('read')||
            input.rights.some(k=>!flags.includes(k))))fail(400);
        access=allow?flags.filter(k=>input.rights.includes(k)):[];
        const fields={active:{booleanValue:allow}};
        for(const k of flags)fields[k]={booleanValue:access.includes(k)};
        writes.push({update:{name:base+'/'+path,fields},currentDocument:old?{updateTime:old.updateTime}:{exists:false}});
        id+=':'+access.join(',');
      }
    }
    let phase='';
    if(action==='read' && typeof input?.revision==='string' && /^[a-f0-9]{64}$/.test(input.revision)){
      id=input.revision;
      phase=read(await db.get('socialLabDrafts/'+id),'phase')||'';
    }
    const accountInfo=action==='account' ? await account(env) : false;
    if(!managing && action!=='read' && action!=='account'){
      if(!/^[a-f0-9]{64}$/.test(input?.revision||'') || typeof input.revision!=='string')fail(400);
      id=input.revision;
      const path='socialLabDrafts/'+id;
      if(action==='save'){
        if(typeof input.caption!=='string'||input.caption.length>2200||!/^([a-f0-9]{64})$/.test(input.photo)||typeof input.photo!=='string')fail(400);
        if(await revision(input.photo,input.caption)!==id)fail(400);
        writes.push(create(path,{author:uid,phase:'draft',caption:input.caption,photo:input.photo}));
      }else{
        const doc=await db.get(path);
        if(!doc || read(doc,'phase')!==(action==='approve'?'draft':'approved'))fail(409);
        if(await revision(read(doc,'photo'),read(doc,'caption'))!==id)fail(409);
        const change=action==='approve'?{phase:'approved',reviewer:uid}:{phase:'simulated',publisher:uid};
        writes.push({update:{name:doc.name,fields:{...doc.fields,...encode(change)}},currentDocument:{updateTime:doc.updateTime}});
        if(action==='simulate')writes.push(create('socialLabReservations/'+id,{uid}));
      }
    }
    await db.commit([...writes,audit(uid,action,id,200)]);
    return {demo:true,username:'ethercraft.oficial',rights,id,phase,verified:!!accountInfo,accountInfo,access};
  }catch(error){
    await db.rollback();
    await db.commit([audit(uid,action,id,error.status||503)]);
    throw error;
  }
}
export async function revision(photo,caption){
  const bytes=new TextEncoder().encode(JSON.stringify([photo,caption]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin');
  if(!env.SITE_ORIGIN || origin!==env.SITE_ORIGIN || !origin.startsWith('https://'))return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store','Vary':'Origin',
    'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'};
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  try{
    const action=new URL(request.url).pathname.slice(1);
    if(request.method!=='POST'||!['read','save','approve','simulate','account','inspect','grant','revoke'].includes(action))fail(404);
    if(env.MODE!=='lab'||!env.FIREBASE_KEY||!env.SERVICE_EMAIL||!env.SERVICE_KEY)fail(503);
    const token=/^Bearer ([\w.-]+)$/.exec(request.headers.get('Authorization')||'')?.[1];
    if(!token)fail(401);
    if(!/^application\/json\b/i.test(request.headers.get('Content-Type')||''))fail(415);
    const length=Number(request.headers.get('Content-Length')||Infinity);
    if(!(length>0 && length<=16384))fail(413);
    const input=await request.json().catch(()=>fail(400));
    const uid=await identity(token,env);
    const db=database(token,await service(env));
    return Response.json(await operation(db,uid,action,input,env),{headers});
  }catch(e){
    const status=[400,401,403,404,409,413,415].includes(e.status)?e.status:503;
    return Response.json({status},{headers,status});
  }
 }
};
