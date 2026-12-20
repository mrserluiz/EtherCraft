import {auth,db} from './firebase.js';
import {doc,onSnapshot,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const unknown = 'Não vejo este nome no registro de aventureiros. Se você ainda não entrou nas terras Etherias, venha nos visitar e vamos registrar seu nome no Livro Guardião, e vamos te dar um código único para poder receber recompensas do nosso portal.';
const phases = {
  RESERVED:'Reservado', TREE:'Na árvore', CARRIED:'Caixa retirada', HOME:'Caixa colocada',
  QUEUED:'Entrega pendente · libere espaço e abra um baú', DELIVERED:'Equipamento entregue',
  REVIEW:'Aguardando conferência', CLEANED:'Recolhido'
};
export function translateSummary(text='') {
  return text.replace(/\b[A-Z]+\b/g, word=>phases[word] || word);
}
export function watchIdentity(panel, uid, nick, lab=false) {
  const base=lab?'minecraftIdentityLab':'minecraftIdentity';
  const requests=doc(db,base+'Requests',uid);
  let identity,request,ready=false,loaded=false,stopped=false,failed=false,sending=false,auto=!lab;
  function line(text) {
    const p=document.createElement('p');
    p.textContent=text;
    panel.append(p);
  }
  function button(label,action){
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
      line('Seu código precisa ser ativado em EtherCraft — '+identity.code);
      line('No jogo, use /ativar '+identity.code+'. Use somente o código da sua própria conta.');
      button('Gerar novo código','issue');
      if(lab)button('Remover código de teste','reset');
      return;
    }
    if(identity?.state==='unavailable'&&identity.nick===nick)line('Não foi possível vincular esse nome. Confira seu perfil ou fale com a equipe.');
    else if(auto&&(!identity||identity.nick!==nick)){auto=false;void send('issue');return;}
    button(lab?'Solicitar código de teste':'Solicitar código de ativação','issue');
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
