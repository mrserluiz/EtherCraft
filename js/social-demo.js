// Apenas dados locais descartáveis. Nenhuma chamada de rede ou credencial.
export function mount(root, author) {
  root.innerHTML = `
    <small>INSTAGRAM · SIMULAÇÃO LOCAL</small>
    <h2>@ethercraft.oficial</h2>
    <p>Conta desconectada. Use apenas exemplos. Ao recarregar, os dados serão descartados.</p>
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
    <details><summary>Testar permissões fictícias</summary>
      <label>Perfil <select><option>Administrador</option><option>Redator</option><option>Jogador</option></select></label>
      <label><input type="checkbox"> Revogar acesso neste teste</label>
    </details>
    <h3>Histórico da simulação</h3><ol></ol>`;
  const find = selector => root.querySelector(selector);
  const image=find('img'), file=find('[type=file]'), caption=find('textarea');
  const role=find('select'), revoked=find('[type=checkbox]'), notice=find('[role=status]');
  const buttons=[...root.querySelectorAll('button')];
  const phases=['Em edição','Rascunho','Aprovada','Publicação simulada'];
  let phase=0, revision=0, generation=0, ready=false;
  function record(action,result){
    const item=document.createElement('li');
    item.textContent=[new Date().toLocaleString('pt-BR'), author, role.value, action, result].join(' · ');
    find('ol').prepend(item);
  }
  function refresh(){
    const denied=revoked.checked || role.selectedIndex===2;
    file.disabled=caption.disabled=denied;
    find('span').textContent=phases[phase];
    find('output').textContent=caption.value;
    buttons.forEach((button,i)=>{
      button.disabled=denied || !ready || i!==phase || (i>0 && role.selectedIndex!==0);
    });
    notice.textContent=denied?'Acesso negado na simulação.':phase===3?'Simulação concluída. Nada enviado ao Instagram.':ready?phases[phase]:'Aguardando uma imagem JPEG.';
  }
  caption.oninput=()=>{phase=0;refresh()};
  file.onchange=async ()=>{
    const current=++generation, photo=file.files[0];
    phase=0; ready=false; image.hidden=true; image.removeAttribute('src');
    find('[data-empty]').hidden=false; refresh();
    if(!photo)return;
    try {
      if(photo.type!=='image/jpeg'||photo.size>5*1024*1024)throw Error();
      const bytes=new Uint8Array(await photo.slice(0,3).arrayBuffer());
      if(bytes.join()!=='255,216,255')throw Error();
      const reader=new FileReader();
      const url=await new Promise((resolve,reject)=>{
        reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(photo);
      });
      if(current!==generation)return;
      image.src=url;
      await image.decode();
      if(current!==generation)return;
      image.hidden=false; find('[data-empty]').hidden=true; ready=true; refresh();
    } catch {
      if(current===generation)notice.textContent='Escolha um JPEG válido de até 5 MiB.';
    }
  };
  role.onchange=revoked.onchange=()=>{
    refresh();record('Permissões',revoked.checked?'Revogado':'Perfil atualizado');
  };
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(button.disabled || phase!==i)return;
    if(!i)revision++;
    phase++;
    record(button.textContent+' · v'+revision,'Concluído');
    refresh();
  });
  refresh();
}
