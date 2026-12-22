import {auth,db,authPersistenceReady} from './firebase.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import {doc,collection,getDocFromServer,getDocsFromServer,onSnapshot,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';
export const eventRef=doc(db,'eventos','amigo-secreto-2026');
export const entries=collection(eventRef,'participantes');
export const phases=['inscricoes','sorteio','presentes','encerrado'];
export {auth,db,authPersistenceReady,onAuthStateChanged,doc,getDocFromServer,onSnapshot,runTransaction,serverTimestamp};
export async function adminPanel(user,root){
 const status=root.querySelector('[data-status]'), active=root.querySelector('[data-active]'), phase=root.querySelector('[data-phase]'), save=root.querySelector('[data-save]'), draw=root.querySelector('[data-draw]'), body=root.querySelector('tbody');
 let config={},ready=false,busy=false,closed=false,rows=[];
 const drawTime=Date.parse("2026-12-24T23:00:00-03:00");const update=()=>{save.disabled=!ready||busy;draw.disabled=!ready||busy||!config.ativo||config.fase!=='sorteio'||config.sorteado===true||Date.now()<drawTime||rows.length<4||rows.length>499;active.disabled=phase.disabled=!ready||busy;};
 const verify=async()=>{if(closed||auth.currentUser?.uid!==user.uid||(await getDocFromServer(doc(db,'usuarios',user.uid))).data()?.role!=='admin')throw Error('Sem permissão administrativa');};
 const report=e=>{status.textContent=e.message||String(e);};
 const a=onSnapshot(eventRef,{includeMetadataChanges:true},s=>{if(closed||s.metadata.hasPendingWrites)return;config=s.data()||{};ready=!s.metadata.fromCache;active.checked=config.ativo===true;phase.value=config.fase||'inscricoes';status.textContent=ready?'Configuração carregada.':'Aguardando conexão…';update();},e=>{ready=false;report(e);update();});
 const b=onSnapshot(entries,s=>{rows=s.docs;body.replaceChildren();for(const d of rows){const p=d.data(),tr=document.createElement('tr');for(const value of [p.nick,p.sorteadoNick,...['escolha','item','mensagem'].map(k=>[p[k],p[k+'2'],p[k+'3']].filter(Boolean).join(' • ')),p.parNatal==='zio'?'Zio':p.finalizado?'3/3':p.escolha2?'2/3':p.escolha?'1/3':'0/3']){const td=document.createElement('td');td.textContent=value||'—';tr.append(td);}body.append(tr);}root.querySelector('[data-count]').textContent=rows.length+' inscritos • '+rows.filter(d=>d.data().sorteadoUid).length+' sorteados • '+rows.filter(d=>d.data().finalizado).length+' finalizados';update();},report);
 save.onclick=async()=>{busy=true;update();try{await verify();const enabled=active.checked,next=phase.value;
const count=(await getDocsFromServer(entries)).size;
if(next==='sorteio'&&Date.now()<Date.parse('2026-12-24T23:00:00-03:00'))throw Error('Inscrições até 24/12 às 23h00 de Brasília.');await runTransaction(db,async tx=>{const s=await tx.get(eventRef),c=s.data()||{};if(c.sorteado&&['inscricoes','sorteio'].includes(next))throw Error('Sorteio já realizado; não reabra inscrições.');if(next==='presentes'&&!c.sorteado)throw Error('Realize o sorteio primeiro.');tx.set(eventRef,{total:Math.max(count,c.total||0),ativo:enabled,fase:next,atualizadoEm:serverTimestamp()},{merge:true});});status.textContent='Configuração salva.';}catch(e){report(e)}finally{busy=false;update()}};
 draw.hidden=true;draw.onclick=null;
 const link=document.createElement('a');
 link.className='btn btn-secondary';
 link.href=new URL('./modules/amigo-secreto/index.html?lab=56',import.meta.url).href;
 link.textContent='Abrir laboratório do Amigo Secreto';
 root.append(link);
 const timer=setInterval(update,10000);update();return ()=>{clearInterval(timer);link.remove();closed=true;a();b();save.onclick=draw.onclick=null;ready=false;update();body.replaceChildren();};
}
