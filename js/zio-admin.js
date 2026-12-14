import {auth,db} from './firebase.js';
import {doc,getDocFromServer,getDocsFromServer,collection,runTransaction} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

export function parseMarkdown(source) {
  const entries=[]; let current=null, section=null;
  for(const raw of source.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const line=raw.trim();
    if(!line || /^# [^#]/.test(line)) continue;
    const heading=line.match(/^## ([a-z0-9_]{1,80})$/);
    if(heading){current={id:heading[1],perguntas:[],respostas:[]};entries.push(current);section=null;continue;}
    if(!current) throw Error('Conteúdo fora de um bloco.');
    if(line==='- Perguntas:'){section='perguntas';continue;}
    if(line==='- Respostas:'){section='respostas';continue;}
    if(section && line.startsWith('- ') && line.length>2 && line.length<=502){current[section].push(line.slice(2));continue;}
    throw Error('Linha inválida: '+line.slice(0,80));
  }
  if(!entries.length || entries.length>100) throw Error('Use de 1 a 100 blocos por arquivo.');
  const ids=new Set();
  for(const e of entries){
    if(ids.has(e.id)||!e.perguntas.length||!e.respostas.length||e.perguntas.length>30||e.respostas.length>30) throw Error('Bloco inválido ou duplicado: '+e.id);
    ids.add(e.id);
  }
  return entries;
}

let generation=0;
export function closeZio(){
  generation++;
  const panel=document.getElementById('zio-admin');
  panel.hidden=true;
  panel.querySelector('input').value='';
  panel.querySelector('pre').textContent='';
  panel.querySelector('[data-zio-status]').textContent='';
  panel.querySelector('button').disabled=true;
}
export async function openZio(user){
  closeZio();
  const token=generation, panel=document.getElementById('zio-admin');
  const file=panel.querySelector('input'), preview=panel.querySelector('pre'), button=panel.querySelector('button'), status=panel.querySelector('[data-zio-status]');
  const active=()=>generation===token && auth.currentUser?.uid===user.uid;
  const verify=async()=>{if(!active() || (await getDocFromServer(doc(db,'usuarios',user.uid))).data()?.role!=='admin'||!active())throw Error('Acesso administrativo necessário.');};
  await verify();
  const docs=await getDocsFromServer(collection(db,'zio_conhecimento'));
  if(!active())return;
  panel.hidden=false;
  status.textContent=docs.size+' documentos principais. Importação não substitui diálogos existentes.';
  let pending=[];
  file.onchange=async()=>{
    pending=[];button.disabled=true;preview.textContent='';
    const selected=file.files[0];if(!selected)return;
    try{
      if(!selected.name.toLowerCase().endsWith('.md')||selected.size>262144)throw Error('Selecione um .md de até 256 KiB.');
      const parsed=parseMarkdown(await selected.text());
      if(!active()||file.files[0]!==selected)return;
      pending=parsed;
      preview.textContent=JSON.stringify(pending,null,2);
      status.textContent=pending.length+' blocos prontos para importar.';
      button.disabled=false;
    }catch(e){if(active())status.textContent=e.message;}
  };
  button.onclick=async()=>{
    const entries=pending;button.disabled=true;file.disabled=true;
    try{
      await verify();
      await runTransaction(db,async tx=>{
        const refs=entries.map(e=>doc(db,'zio_conhecimento','dialogos','entradas',e.id));
        const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
        if(!active())throw Error('Sessão encerrada.');
        if(snapshots.some(s=>s.exists()))throw Error('ID já existente; nenhuma alteração realizada.');
        entries.forEach((e,i)=>tx.set(refs[i],{tipo:'dialogo',perguntas:e.perguntas,respostas:e.respostas}));
      });
      if(active()){status.textContent=entries.length+' blocos importados.';pending=[];preview.textContent='';file.value='';}
    }catch(e){if(active()){status.textContent='Falha: '+e.message;button.disabled=false;}}
    finally{file.disabled=false;}
  };
}
