import {auth,db} from '../../firebase.js';
import {watchIdentity,translateSummary} from '../../guardian-book.js?v=561';
import {doc,onSnapshot,runTransaction} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const names=['Estrela de Armênia','Luz da Noite de Natal','Relíquia da Zio'];
const message='Que seu Natal seja repleto de aventuras e felicidades!';
const by=id=>document.getElementById(id);
export function startLab(user,nick,show,note,card){
  const lab=doc(db,'zio_gift_debug','v56');
  const uid=user.uid;
  let stopped=false,busy=false,round,phase,choice,items=[];
  const panel=document.createElement('aside');
  panel.className='lab-info';
  panel.innerHTML='<strong>Laboratório · Natal 2026</strong><p>Seu vínculo de teste é independente do perfil oficial. Você pode ativá-lo depois do sorteio.</p><div aria-live="polite"></div><ol></ol>';
  note.before(panel);
  const stopLink=watchIdentity(panel.querySelector('div'),uid,nick,true);
  const list=panel.querySelector('ol');
  const buttons=[...document.querySelectorAll('.choice')];
  const reset=document.createElement('button');
  reset.type='button';
  reset.textContent='Reiniciar laboratório';
  reset.hidden=true;
  reset.style.cssText='margin-top:12px;border-color:#e7ba8c;background:#59304b;color:#fff4df';
  panel.append(reset);
  const confirm=by('btn-confirmar');
  const register=by('btn-nome');
  function defaults(){
    buttons.find(b=>b.dataset.id==='PICARETA').click();
    by('nome-item').value=names[items.length];
    by('mensagem').value=message;
    confirm.textContent=items.length===2?'Finalizar os três presentes':'Guardar e escolher o próximo';
    note.textContent='Presente '+(items.length+1)+' de 3 · Escolha o equipamento, o nome e a mensagem.';
  }
  function review(gifts){
    list.replaceChildren();
    for(const gift of gifts){
      const row=document.createElement('li');
      row.textContent=gift.choice+' · '+gift.title+' — '+gift.message;
      list.append(row);
    }
  }
  function hide(){
    card.hidden=true;
    by('step-counter').hidden=true;
    document.querySelector('.progress').hidden=true;
  }
  async function save(fn){
    if(stopped||busy||auth.currentUser?.uid!==uid)return;
    busy=register.disabled=confirm.disabled=true;
    try{
      await runTransaction(db,async tx=>{
        const current=(await tx.get(lab)).data();
        if(stopped||auth.currentUser?.uid!==uid)throw Error('Sessão alterada');
        fn(tx,current);
      });
    }catch(e){if(!stopped)note.textContent='Não foi possível salvar o teste. '+(e.code||e.message);}
    finally{busy=register.disabled=confirm.disabled=false;}
  }
  register.onclick=()=>save((tx,d)=>{
    if(d&&d.state!=='cleaned')throw Error('Já há uma rodada de teste.');
    tx.set(lab,{uid,run:crypto.randomUUID(),state:'registered'});
  });
  by('btn-sortear').onclick=()=>show(3);
  by('btn-continuar-escolha').onclick=()=>{defaults();show(4);};
  for(const b of buttons)b.onclick=()=>{
    choice=b.dataset.id;
    for(const c of buttons){
      c.classList.toggle('active',b===c);
      c.setAttribute('aria-pressed',String(b===c));
    }
    by('btn-escolha').disabled=false;
  };
  by('btn-escolha').onclick=()=>{if(choice)show(5);};
  confirm.onclick=()=>{
    if(busy||phase!=='drawn')return;
    const gift={choice,title:by('nome-item').value.trim(),message:by('mensagem').value.trim()};
    if(!choice||!gift.title||!gift.message){note.textContent='Preencha o nome e a mensagem.';return;}
    if(items.length<2){items.push(gift);review(items);defaults();show(4);return;}
    const gifts=[...items,gift];
    void save((tx,d)=>{
      if(d?.uid!==uid||d.run!==round||d.state!=='drawn')throw Error('Rodada alterada.');
      tx.update(lab,{state:'pending',gifts});
    });
  };
  reset.onclick=()=>{
    if(!round||!['closed','pending','delivered','drawn','registered'].includes(phase))return;
    if(!window.confirm('Reiniciar TODO o laboratório? Os presentes de teste serão invalidados e recolhidos pelo servidor. O evento oficial e seu vínculo de teste serão preservados.'))return;
    void save((tx,d)=>{
      if(d?.uid!==uid||d.run!==round||d.state!==phase)throw Error('Rodada alterada.');
      tx.update(lab,{state:'reset_requested'});
    });
  };
  hide();
  const stop=onSnapshot(lab,{includeMetadataChanges:true},snap=>{
    if(stopped||snap.metadata.hasPendingWrites||snap.metadata.fromCache)return;
    const d=snap.data();
    if(!nick){hide();note.textContent='Salve seu nick no perfil antes de se inscrever.';return;}
    if(d&&d.state!=='cleaned'&&d.uid!==uid){hide();note.textContent='Outro administrador está testando.';return;}
    if(round===d?.run&&phase==='drawn'&&d?.state==='drawn')return;
    round=d?.run;phase=d?.state;
    reset.hidden=!d||['cleaned','cleaning','reset_requested'].includes(phase);
    reset.disabled=busy;
    hide();items=[];review(d?.gifts||[]);
    by('input-nome').value=nick;
    if(!d||phase==='cleaned'){
      review([]);note.textContent='Inscrição de teste · O sorteio oficial permanece separado.';show(1);
    }else if(phase==='registered'){
      note.textContent='Inscrição confirmada. No jogo, use /zioia evento sortear e volte aqui.';
    }else if(phase==='drawn'){
      by('resultado-sorteio').textContent='Zio';
      note.textContent='Sorteio concluído. Você e Zio trocarão três presentes.';show(2);
    }else if(phase==='reset_requested'){
      note.textContent='Reinício solicitado. Aguardando a ZioIA invalidar os presentes antigos e recolher as caixas de teste.';
    }else if(phase==='cleaning'){
      note.textContent='Recolhendo as caixas de teste. '+translateSummary(d.summary);
    }else{
      show(6);
      note.textContent=translateSummary(d.summary)||'Escolhas salvas. Aguardando o servidor.';
      by('step-6').querySelector('p').textContent=phase==='closed'
        ?'Rodada encerrada. Verifique o vínculo de teste e entre no jogo. Se faltar espaço, libere um slot e abra um baú.'
        :'Zio devolve uma cópia de cada escolha. Clique para levar ou clique agachado para abrir. Use /zioia evento encerrar para testar a entrega posterior.';
    }
  },()=>{hide();note.textContent='Laboratório indisponível. Confira a publicação das regras do Firestore.';});
  return ()=>{stopped=true;stop();stopLink();panel.remove();hide();};
}
