import { auth, db } from './firebase.js';
import { collection, doc, onSnapshot, runTransaction, Bytes, deleteField, serverTimestamp, getDocFromServer } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

import {seal,unseal} from './cron-cofre.js?v=1';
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
  const board=q('[data-board]'), form=q('[data-create]'), filter=q('[data-filter]');
  const safe=q('[data-safe]'), preview=q('[data-preview]'), open=q('[data-open]');
  const state=t=>t.done?(t.validatedBy?'validated':'review'):'todo';
  let copy=null, busy=false;
  function clearCopy(){
    copy=null;open.value='';preview.hidden=true;preview.querySelector('ol').replaceChildren();
    q('[data-summary]').textContent='';
  }
  async function change(task,op){
    if(!active()||!online||pending.has(task.id))return;
    pending.add(task.id);render();statusText('Salvando…');
    try{
      await runTransaction(db,async tx=>{
        const target=doc(ref,task.id), snap=await tx.get(target);
        if(!active()||!snap.exists()||state(snap.data())!==state(task))throw Error();
        tx.update(target,op==='validate'?{validatedBy:user.uid,validatedAt:serverTimestamp()}:
          {done:op==='finish',validatedBy:deleteField(),validatedAt:deleteField()});
      });
      if(active())statusText('Alteração salva.');
    }catch{if(active())statusText('Não foi possível atualizar. Confira o estado atual.',true)}
    finally{pending.delete(task.id);if(active())render()}
  }
  function render(){
    board.hidden=safe.hidden=!online;
    if(!online){form.hidden=true;clearCopy()}
    const validated=tasks.filter(t=>state(t)==='validated').length;
    q('[data-progress]').max=tasks.length||1;
    q('[data-progress]').value=validated;
    q('[data-export]').disabled=!tasks.length||busy||pending.size>0;
    const groups=new Map();
    for(const t of tasks){
      if(!groups.has(t.group))groups.set(t.group,[]);
      groups.get(t.group).push(t);
    }
    q('#cron-goals').replaceChildren(...Array.from(groups.keys(),name=>new Option(name,name)));
    tools.hidden=!online||tasks.length>0;
    seed.disabled=!online||!file.files?.length||importing;
    count.textContent=online?tasks.filter(t=>t.done).length+' / '+tasks.length+' concluídas · '+validated+' validadas':'';
    const focus=document.activeElement?.dataset?.cronId;
    const fragment=document.createDocumentFragment();
    let group=null, nextFocus=null;
    for(const task of Array.from(groups.values()).flat()){
      if(filter.value!=='all'&&filter.value!==state(task))continue;
      if(task.group!==group){
        group=task.group;
        const row=document.createElement('tr'), heading=document.createElement('th');
        row.className='cron-group';heading.colSpan=3;const members=groups.get(group);
        heading.textContent=group+' · '+members.filter(t=>state(t)==='validated').length+'/'+members.length+' validadas';
        row.append(heading);fragment.append(row);
      }
      const row=document.createElement('tr');row.dataset.done=String(task.done);
      const mark=document.createElement('td'), title=document.createElement('td'), desc=document.createElement('td');
      const input=document.createElement('input'), label=document.createElement('label');
      label.className='cron-check';
      input.type='checkbox';input.checked=task.done;input.disabled=!online||pending.has(task.id);
      input.dataset.cronId=task.id;
      input.setAttribute('aria-label','Concluir: '+task.title);
      input.onchange=()=>change(task,input.checked?'finish':'reopen');
      if(focus===task.id)nextFocus=input;
      label.append(input);mark.append(label);title.className='cron-title';title.textContent=task.title;desc.textContent=task.description;
      if(task.done){
        const info=document.createElement('small');
        info.textContent=task.validatedBy?'Validada · '+task.validatedAt.toDate().toLocaleDateString('pt-BR'):'A validar';
        desc.append(info);
        const action=document.createElement('button');
        action.type='button';action.textContent=task.validatedBy?'Rever':'Validar';
        action.disabled=input.disabled;action.onclick=()=>change(task,task.validatedBy?'review':'validate');
        desc.append(action);
      }
      row.append(mark,title,desc);fragment.append(row);
    }
    tbody.replaceChildren(fragment);nextFocus?.focus();
  }
  filter.onchange=render;
  q('[data-new]').onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)form.elements.group.focus()};
  async function perform(fn){
    if(!active()||!online||busy)return;
    busy=true;render();
    try{await fn()}catch{if(active())statusText('Operação não concluída. Confira os dados, a conexão e as permissões.',true)}
    finally{busy=false;if(active())render()}
  }
  async function addMissing(items){
    return runTransaction(db,async tx=>{
      const refs=items.map(t=>doc(ref,t.id));
      const existing=await Promise.all(refs.map(r=>tx.get(r)));
      if(!active())throw Error();
      let added=0;
      items.forEach(({id,...data},i)=>{
        if(!existing[i].exists()){tx.set(refs[i],data);added++}
      });
      return added;
    });
  }
  form.onsubmit=e=>{
    e.preventDefault();
    perform(async()=>{
      const [item]=validateImport([{...Object.fromEntries(new FormData(form)),id:crypto.randomUUID()}]);
      item.order=Math.min(10000,Math.max(-1,...tasks.map(t=>t.order))+1);
      await addMissing([item]);
      if(active()){form.reset();form.hidden=true;statusText('Tarefa criada.')}
    });
  };
  async function vaultKey(create){
    const target=doc(db,'adminCofre','cronogramasV1');
    let snap=await getDocFromServer(target);
    if(!active())throw Error();
    if(!snap.exists()&&create){
      await runTransaction(db,async tx=>{
        const existing=await tx.get(target);
        if(!active())throw Error();
        if(!existing.exists())tx.set(target,{key:Bytes.fromUint8Array(crypto.getRandomValues(new Uint8Array(32)))});
      });
      snap=await getDocFromServer(target);
    }
    if(!active()||!snap.exists())throw Error();
    return crypto.subtle.importKey('raw',snap.data().key.toUint8Array(),'AES-GCM',false,['encrypt','decrypt']);
  }
  q('[data-export]').onclick=()=>perform(async()=>{
    const key=await vaultKey(true);
    const payload=await seal(tasks.map(({id,title,description,group,done,validatedAt})=>({
      id,title,description,group,done,validated:!!validatedAt
    })),key);
    if(!active()||!online)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([payload],{type:'application/octet-stream'}));
    a.download='cronogramas-'+Date.now()+'.ecvault';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    statusText('Cópia criptografada gerada. Guarde o arquivo .ecvault.');
  });
  q('[data-clear]').onclick=clearCopy;
  open.onchange=()=>perform(async()=>{
    const selected=open.files[0];clearCopy();
    if(!selected||selected.size>16000000)throw Error();
    const raw=await unseal(await selected.text(),await vaultKey(false));
    if(!active()||!online)return;
    if(!Array.isArray(raw)||!raw.length||new Set(raw.map(t=>t.id)).size!==raw.length)throw Error();
    const restored=[];
    for(let i=0;i<raw.length;i+=100)restored.push(...validateImport(raw.slice(i,i+100)).map(t=>({...t,order:Math.min(i+t.order,10000)})));
    preview.querySelector('ol').replaceChildren(...restored.map((t,i)=>{
      const li=document.createElement('li');
      li.textContent=t.group+' · '+t.title+' — '+t.description+' ('+(raw[i].validated?'validada':raw[i].done?'concluída':'a fazer')+')';
      return li;
    }));
    copy=restored;preview.hidden=false;
    q('[data-summary]').textContent=copy.length+' tarefas. A recuperação preserva as existentes e recria as ausentes como pendentes para nova conferência.';
  });
  q('[data-restore]').onclick=()=>perform(async()=>{
    const list=copy;if(!list)return;
    let added=0;
    for(let i=0;i<list.length;i+=100)added+=await addMissing(list.slice(i,i+100));
    if(active()){clearCopy();statusText(added+' tarefas recuperadas.')}
  });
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
  return ()=>{closed=true;unsubscribe();clearCopy();form.reset();form.hidden=board.hidden=safe.hidden=true;filter.value='all';q('#cron-goals').replaceChildren();tasks=[];file.onchange=null;seed.onclick=null;file.value='';tbody.replaceChildren();count.textContent='';tools.hidden=true;};
}
