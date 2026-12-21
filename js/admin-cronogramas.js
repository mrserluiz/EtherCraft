import { auth, db } from './firebase.js';
import { collection, doc, onSnapshot, runTransaction, updateDoc } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const idPattern=/^[a-z0-9][a-z0-9-]{0,79}$/;

export function validateImport(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length>100) throw Error('Use de 1 a 100 tarefas por arquivo.');
  const ids=new Set();
  const field=(value,max)=>typeof value==='string' && value.trim().length>0 && value.length<=max;
  return raw.map((task,order)=>{
    if (!task || typeof task.id!=='string' || !idPattern.test(task.id) || ids.has(task.id)
      || !field(task.group,50) || !field(task.title,120) || !field(task.description,900))
      throw Error('Tarefa inválida ou repetida na linha '+(order+1)+'.');
    ids.add(task.id);
    return {id:task.id,group:task.group.trim(),title:task.title.trim(),description:task.description.trim(),order,done:false};
  });
}

export function openCronogramas(user) {
  const root=document.getElementById('cronogramas');
  const q=s=>root.querySelector(s);
  const tbody=q('[data-cron-rows]'), count=q('[data-cron-count]');
  const status=q('[data-cron-status]'), tools=q('[data-cron-import]');
  const seed=q('[data-cron-seed]'), file=q('[data-cron-file]');
  const ref=collection(db,'adminCronogramas');
  let closed=false, online=false, importing=false, tasks=[];
  const pending=new Set();
  const active=()=>!closed && auth.currentUser?.uid===user.uid;
  const statusText=(s,error=false)=>{status.textContent=s;status.classList.toggle('is-error',error);};
  function render(){
    tools.hidden=!online||tasks.length>0;
    seed.disabled=!online||!file.files?.length||importing;
    count.textContent=online?tasks.filter(t=>t.done).length+' / '+tasks.length+' concluídas':'';
    const focus=document.activeElement?.dataset?.cronId;
    const fragment=document.createDocumentFragment();
    let group=null, nextFocus=null;
    for(const task of tasks){
      if(task.group!==group){
        group=task.group;
        const row=document.createElement('tr'), heading=document.createElement('th');
        row.className='cron-group';heading.colSpan=3;heading.textContent=group;
        row.append(heading);fragment.append(row);
      }
      const row=document.createElement('tr');row.dataset.done=String(task.done);
      const mark=document.createElement('td'), title=document.createElement('td'), desc=document.createElement('td');
      const input=document.createElement('input'), label=document.createElement('label');
      label.className='cron-check';
      input.type='checkbox';input.checked=task.done;input.disabled=!online||pending.has(task.id);
      input.dataset.cronId=task.id;
      input.setAttribute('aria-label','Concluir: '+task.title);
      input.onchange=async()=>{
        if(!active()||!online||pending.has(task.id))return;
        const done=input.checked;
        pending.add(task.id);input.disabled=true;
        statusText('Salvando marcação…');
        try{
          await updateDoc(doc(ref,task.id),{done});
          if(active())statusText('Marcação salva.');
        }catch{
          if(active())statusText('Não foi possível salvar. A marcação anterior foi mantida.',true);
        }finally{
          pending.delete(task.id);
          if(active())render();
        }
      };
      if(focus===task.id)nextFocus=input;
      label.append(input);mark.append(label);title.className='cron-title';title.textContent=task.title;desc.textContent=task.description;
      row.append(mark,title,desc);fragment.append(row);
    }
    tbody.replaceChildren(fragment);nextFocus?.focus();
  }
  file.onchange=render;
  seed.onclick=async()=>{
    const selected=file.files?.[0];
    if(!active()||!online||importing||!selected)return;
    importing=true;seed.disabled=true;statusText('Importando tarefas…');
    let stage='file';
    try{
      if(selected.size>262144)throw Error('O arquivo excede 256 KB.');
      const initial=validateImport(JSON.parse(await selected.text()));
      if(!active())return;
      stage='database';
      await runTransaction(db,async tx=>{
        if(!active())throw Error();
        const docs=initial.map(task=>doc(ref,task.id));
        const prior=await Promise.all(docs.map(item=>tx.get(item)));
        initial.forEach(({id,...data},i)=>{if(!prior[i].exists())tx.set(docs[i],data);});
      });
      if(active()){file.value='';statusText('Lista inicial importada.');}
    }catch(error){
      if(active())statusText(stage==='file'?(error instanceof SyntaxError?'O arquivo não é um JSON válido.':error.message):'Não foi possível importar. Confira a conexão e as permissões.',true);
    }finally{importing=false;if(active())render();}
  };
  statusText('Carregando cronograma…');render();
  const unsubscribe=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
    if(!active()||snap.metadata.hasPendingWrites)return;
    online=!snap.metadata.fromCache;
    tasks=online?snap.docs.map(item=>({id:item.id,...item.data()})).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)):[];
    if(!importing&&!pending.size)statusText(!online?'Aguardando conexão com o Firebase…':tasks.length?'As marcações são salvas automaticamente.':'Nenhuma tarefa cadastrada. Importe a lista inicial.');
    render();
  },()=>{
    if(!active())return;
    online=false;tasks=[];render();
    statusText('Cronogramas indisponível. Confira a conexão e a publicação das permissões no Firebase.',true);
  });
  return ()=>{closed=true;unsubscribe();file.onchange=null;seed.onclick=null;file.value='';tbody.replaceChildren();count.textContent='';tools.hidden=true;};
}
