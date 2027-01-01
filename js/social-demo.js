const WORKER = 'https://ethercraft-social-lab.mrserluiz.workers.dev';
export async function requestLab(user,action,input){
  if(!WORKER || new URL(WORKER).protocol!=='https:' || new URL(WORKER).origin!==WORKER)throw Error('Indisponível');
  const response=await fetch(WORKER+'/'+action,{
    method:'POST',redirect:'error',cache:'no-store',credentials:'omit',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
    body:JSON.stringify(input)
  });
  if(!response.ok)throw Object.assign(Error(),{status:response.status});
  const data=await response.json();
  if(data.demo!==true||data.username!=='ethercraft.oficial')throw Error();
  return data;
}
async function digest(buffer){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function mount(root, user, call=user?.getIdToken ? (op,data)=>requestLab(user,op,data) : null) {
  root.innerHTML = `
    <small>INSTAGRAM · ${call?'HOMOLOGAÇÃO · ENVIO SIMULADO':'SIMULAÇÃO LOCAL'}</small>
    <h2>@ethercraft.oficial</h2>
    <p>Nenhuma publicação será enviada. ${call?'O laboratório guarda a legenda e a identificação da imagem. A foto permanece neste dispositivo.':'Dados descartados ao recarregar. Worker desconectado.'}</p>
    <button data-account hidden>Verificar perfil no Instagram</button>
    <p data-profile aria-live="polite">Perfil ainda não verificado.</p>
    <fieldset data-admin hidden>
      <legend>Acesso individual ao laboratório</legend>
      <label>UID Firebase de outro administrador <input data-uid maxlength="128" autocomplete="off"></label>
      <p>A leitura de rascunhos é incluída ao salvar. Salvar substitui as permissões anteriores.</p>
      <label><input type="checkbox" data-right="account"> Consultar Instagram</label>
      <label><input type="checkbox" data-right="save"> Salvar rascunhos</label>
      <label><input type="checkbox" data-right="approve"> Aprovar</label>
      <label><input type="checkbox" data-right="simulate"> Simular publicação</label>
      <button data-op="inspect">Consultar acesso</button>
      <button data-op="grant">Salvar permissões</button>
      <button data-op="revoke">Revogar acesso</button>
      <p data-result aria-live="polite"></p>
    </fieldset>
    <div class="rs-grid">
      <article>
        <h3>Nova imagem</h3>
        <label>Foto JPEG · até 5 MiB<input type="file" accept="image/jpeg"></label>
        <label>Legenda<textarea rows="4" maxlength="2200">Qual foi sua primeira aventura em EtherCraft?</textarea></label>
        <button data-action="save">Salvar rascunho</button>
        <button data-action="approve">Aprovar</button>
        <button data-action="send">Simular publicação</button>
        <p role="status"></p>
      </article>
      <article>
        <small>PRÉVIA · <span></span></small>
        <img hidden alt="Prévia da foto escolhida">
        <p data-empty>Escolha uma foto para visualizar a publicação.</p>
        <output></output>
      </article>
    </div>

    <button data-resume hidden>Consultar revisão</button>
    <details><summary>Testar permissões fictícias</summary>
      <label>Perfil <select><option>Administrador</option><option>Redator</option><option>Jogador</option></select></label>
      <label><input type="checkbox"> Revogar acesso neste teste</label>
    </details>
    <h3>Histórico da simulação</h3><ol></ol>`;
  const find = selector => root.querySelector(selector);
  const image=find('img'), file=find('[type=file]'), caption=find('textarea');
  const role=find('select'), revoked=find('details [type=checkbox]'), notice=find('[role=status]');
  const buttons=[...root.querySelectorAll('[data-action]')];
  const phases=['Em edição','Rascunho','Aprovada','Publicação simulada'];
  const account=find('[data-account]');
  const resume=find('[data-resume]');
  const author=user.displayName || user.uid || String(user);
  const ops=['save','approve','simulate'];
  let loading=false;
  let rights=[],busy=false,photoHash='',connected=!call;
  if(call){find('details').hidden=true;resume.hidden=false;}
  let phase=0, generation=0, ready=false;
  function record(action,result){
    const item=document.createElement('li');
    item.textContent=[new Date().toLocaleString('pt-BR'), author, call?'Laboratório':role.value, action, result].join(' · ');
    find('ol').prepend(item);
  }
  function refresh(){
    const denied=busy || !connected || (!call && (revoked.checked || role.selectedIndex===2));
    find('[data-admin]').hidden=!call || !connected || !rights.includes('manage');
    find('[data-admin]').disabled=busy;
    account.hidden=!call || !rights.includes('account');
    account.disabled=busy || loading || !connected;
    resume.disabled=loading || busy || (!ready && connected);
    file.disabled=caption.disabled=denied;
    find('span').textContent=phases[phase];
    find('output').textContent=caption.value;
    buttons.forEach((button,i)=>{
      button.disabled=denied || !ready || i!==phase || (call ? !rights.includes(ops[i]) : i>0 && role.selectedIndex!==0);
    });
    notice.textContent=busy?'Consultando laboratório…':denied?'Acesso negado na simulação.':phase===3?'Simulação concluída. Nada enviado ao Instagram.':ready?phases[phase]:'Aguardando uma imagem JPEG.';
  }
  caption.oninput=()=>{phase=0;refresh()};
  file.onchange=async ()=>{
    const current=++generation, photo=file.files[0];
    loading=false; phase=0; ready=false; image.hidden=true; image.removeAttribute('src');
    find('[data-empty]').hidden=false; refresh();
    if(!photo)return;
    loading=true;refresh();
    try {
      if(photo.type!=='image/jpeg'||photo.size>5*1024*1024)throw Error();
      const bytes=new Uint8Array(await photo.slice(0,3).arrayBuffer());
      if(bytes.join()!=='255,216,255')throw Error();
      if(call){
        const hash=await digest(await photo.arrayBuffer());
        if(current!==generation)return;
        photoHash=hash;
      }
      const reader=new FileReader();
      const url=await new Promise((resolve,reject)=>{
        reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(photo);
      });
      if(current!==generation)return;
      image.src=url;
      await image.decode();
      if(current!==generation)return;
      image.hidden=false; find('[data-empty]').hidden=true; loading=false; ready=true; refresh();
    } catch {
      if(current===generation){loading=false;refresh();notice.textContent='Escolha um JPEG válido de até 5 MiB.';}
    }
  };
  role.onchange=revoked.onchange=()=>{
    refresh();record('Permissões',revoked.checked?'Revogado':'Perfil atualizado');
  };
  async function run(index){
    if(busy || (index>=0 && (buttons[index].disabled || phase!==index)))return;
    const label=index===-2?'Conferir conta':index<0?'Consulta':buttons[index].textContent;
    let message='';
    busy=true;refresh();
    try{
      if(call){
        const data={};
        if(ready){
          data.revision=await digest(new TextEncoder().encode(JSON.stringify([photoHash,caption.value])));
          if(index===0)Object.assign(data,{photo:photoHash,caption:caption.value});
        }
        const result=await call(index===-2?'account':ops[index]||'read',index===-2?{}:data);
        if(!root.contains(image))return;
        rights=result.rights;
        connected=true;
        if(index===-2 && result.verified===true){
          message='Conta confirmada pela Meta · @ethercraft.oficial';
          find('[data-profile]').textContent=message+' · '+new Date().toLocaleString('pt-BR')+
            (result.accountInfo.mediaCount==null?'':' · '+result.accountInfo.mediaCount+' publicações');
        }
        if(index===-1)phase=({draft:1,approved:2,simulated:3})[result.phase]||0;
      }
      if(index>=0){
        phase++;
      }
      record(label,'Concluído');
    }catch(error){
      if(!root.contains(image))return;
      find('[data-profile]').textContent='Verificação indisponível.';
      connected=error.status===409;
      message=connected?'Revisão já registrada ou alterada. Consulte a revisão antes de continuar.':
        [401,403].includes(error.status)?'Acesso negado.':'Laboratório indisponível. Nenhum reenvio automático.';
      record(label,message);
    }finally{
      busy=false;
      if(!call || root.contains(image)){refresh();if(message)notice.textContent=message;}
    }
  }
  buttons.forEach((b,i)=>b.onclick=()=>run(i));
  if(call){
    const target=find('[data-uid]'), result=find('[data-result]');
    const checks=()=>[...root.querySelectorAll('[data-right]')];
    target.oninput=()=>{result.textContent='';for(const c of checks())c.checked=false};
    for(const b of root.querySelectorAll('[data-op]'))b.onclick=async()=>{
      if(busy||!connected||!rights.includes('manage'))return;
      const uid=target.value.trim(), op=b.dataset.op;
      if(!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)||uid===user.uid){
        result.textContent='Informe o UID de outro administrador.';return;
      }
      const selected=['read',...checks().filter(c=>c.checked).map(c=>c.dataset.right)];
      busy=true;refresh();
      try{
        const data=await call(op,{uid,rights:selected});
        if(!root.contains(image))return;
        for(const c of checks())c.checked=data.access.includes(c.dataset.right);
        result.textContent=data.access.includes('read')?'Leitura ativa. Confira as opções marcadas.':'Sem acesso ativo.';
        record(b.textContent+' · '+uid,'Concluído');
      }catch(e){
        result.textContent='Operação não confirmada. Consulte o acesso novamente.';
        record(b.textContent,'Falha');
      }finally{busy=false;refresh()}
    };
  }
  account.onclick=()=>run(-2);
  resume.onclick=()=>run(-1);
  refresh();
  if(call)return run(-1);
}
