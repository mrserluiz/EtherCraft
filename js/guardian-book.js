import {auth,db} from './firebase.js';
import {doc,onSnapshot,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const unknown = 'Ainda não encontrei seu nome no Livro Guardião. Entre em EtherCraft e faça login com o nick do perfil. Assim que seu nome for registrado, o código aparecerá aqui.';
const phases = {
  RESERVED:'Reservado', TREE:'Na árvore', CARRIED:'Caixa retirada', HOME:'Caixa colocada',
  QUEUED:'Entrega pendente · libere espaço e abra um baú', DELIVERED:'Equipamento entregue',
  REVIEW:'Aguardando conferência', CLEANED:'Recolhido'
};
export function translateSummary(text='') {
  return text.replace(/\b[A-Z]+\b/g, word=>phases[word] || word);
}
export function watchIdentity(panel, uid, nick, lab=false, preview=null) {
  const base=lab?'minecraftIdentityLab':'minecraftIdentity';
  const requests=doc(db,base+'Requests',uid);
  let identity,request,ready=false,loaded=false,stopped=false,failed=false,sending=false,auto=!lab;
  function line(text) {
    const p=document.createElement('p');
    if(!lab && text===unknown){
      const note=document.createElement('aside');
      note.className='guardian-note';
      note.innerHTML='<div class="guardian-speaker"><span class="guardian-head" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>ZIO</strong></div>';
      p.className='guardian-talk';
      p.textContent=text;
      note.append(p);
      panel.append(note);
      return;
    }
    p.textContent=text;
    panel.append(p);
  }
  function button(label,action){
    if(preview)return;
    const b=document.createElement('button');
    b.type='button';
    b.className='profile-button profile-secondary';
    b.textContent=label;
    b.onclick=()=>send(action);
    panel.append(b);
  }
  async function send(action){
    if(sending||stopped||!nick||uid!==auth.currentUser?.uid)return;
    sending=true;
    render();
    let error=false;
    try{await setDoc(requests,{nick,action,requestedAt:serverTimestamp()});}
    catch{error=true;}
    finally{sending=false;render();if(error&&!stopped)line('Solicitação indisponível. Confira o nick salvo e tente novamente.');}
  }
  function render(){
    if(stopped)return;
    panel.replaceChildren();
    panel.classList.remove('is-verified');
    if(failed){line('Livro Guardião indisponível. Seu cadastro permanece salvo.');return;}
    if(!ready||!loaded){line('Consultando o Livro Guardião…');return;}
    if(sending){line('Enviando solicitação…');return;}
    if(request&&request.nick===nick){
      line(request.state==='waiting'?unknown:'Aguardando o servidor processar o pedido.');
      return;
    }
    if(identity?.state==='verified'){
      panel.classList.add('is-verified');
      line('Identidade verificada ✓');
      if(identity.nick!==nick)line('Vínculo preservado com '+identity.nick+'. Editar o nick não transfere recompensas.');
      if(lab&&nick)button('Remover vínculo de teste','reset');
      return;
    }
    if(!nick){line('Informe o nome do Minecraft no seu perfil.');return;}
    if(identity?.nick===nick&&identity.state==='pending'){
      line('Seu código precisa ser ativado em EtherCraft. Use no jogo');
      const command=document.createElement('code');
      command.className='guardian-code';
      command.textContent='/ativar '+identity.code;
      panel.append(command);
      if(!lab){
        const copy=document.createElement('button');
        copy.type='button';
        copy.className='profile-button guardian-copy';
        copy.textContent='Copiar comando';
        copy.onclick=async()=>{
          try{
            await navigator.clipboard.writeText(command.textContent);
            copy.textContent='Copiado ✓';
            setTimeout(()=>{copy.textContent='Copiar comando';},2500);
          }catch{
            const range=document.createRange();
            range.selectNodeContents(command);
            const selection=window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copy.textContent='Seleção pronta para copiar';
          }
        };
        panel.append(copy);
      }
      button('Gerar novo código','issue');
      if(lab)button('Remover código de teste','reset');
      return;
    }
    if(identity?.state==='unavailable'&&identity.nick===nick)line('Não foi possível vincular esse nome. Confira seu perfil ou fale com a equipe.');
    else if(auto&&(!identity||identity.nick!==nick)){auto=false;void send('issue');return;}
    button(lab?'Solicitar código de teste':'Solicitar código de ativação','issue');
  }
  if(preview){
    auto=false;ready=loaded=true;nick=nick||'Aventureiro';
    request=preview==='waiting'?{nick,state:'waiting'}:null;
    identity={nick,state:preview,code:'EXEMPLO-2026',uuid:'demo'};
    render();
    return ()=>panel.replaceChildren();
  }
  const watch=(ref,apply)=>onSnapshot(ref,{includeMetadataChanges:true},snap=>{
    if(stopped||snap.metadata.hasPendingWrites||snap.metadata.fromCache)return;
    apply(snap.data());render();
  },()=>{failed=true;render();});
  const a=watch(doc(db,base,uid),data=>{identity=data;ready=true;});
  const b=watch(requests,data=>{request=data;loaded=true;});
  render();
  return ()=>{stopped=true;a();b();panel.replaceChildren();};
}
export function watchReward(panel,uid){
  return onSnapshot(doc(db,'eventRewards',uid,'entries','natal_2026'),snap=>{
    const d=snap.data();
    panel.textContent=d?'🎁 Natal 2026 · '+(phases[d.state]||'Reservado'):'';
  },()=>{panel.textContent='';});
}
