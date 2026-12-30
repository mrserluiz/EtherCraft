// Contrato de laboratório. Sem rota ativa, sem adaptador Meta ou segredos.
export default { fetch: () => new Response(null,{status:503}) };

export function simulation({verify, access, reserveApproved, audit}) {
  return async request => {
    const path=new URL(request.url).pathname;
    const action=path==='/account' && request.method==='GET'?'read':
      path==='/simulate' && request.method==='POST'?'publish':null;
    if (!action) return new Response(null,{status:404});
    let uid=null, status=503;
    try {
      const bearer=/^Bearer ([^\s]+)$/.exec(request.headers.get('Authorization')||'');
      uid=bearer ? await verify(bearer[1]) : null;
      if(!uid) status=401;
      else {
        const grant=await access(uid);
        if(grant?.admin!==true || grant[action]!==true) status=403;
        else if(action==='read') status=200;
        else {
          const id=request.headers.get('X-Draft-Revision');
          status=!id || !/^[a-z0-9_-]{1,80}$/i.test(id)?400:
            await reserveApproved(uid,id)?200:409;
        }
      }
    } catch { status=503; }
    try { await audit({uid,action,status,at:new Date().toISOString()}); }
    catch { status=503; }
    return Response.json(status===200?{demo:true,username:'ethercraft.oficial'}:{status},
      {status,headers:{'Cache-Control':'no-store'}});
  };
}
