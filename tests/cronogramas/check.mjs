import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,getDocFromServer,getDocsFromServer,setDoc,updateDoc,deleteDoc} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-ethercraft',firestore:{rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
try{
 await env.withSecurityRulesDisabled(async ctx=>{
  const db=ctx.firestore();
  await Promise.all(['admin','outro'].map(uid=>setDoc(doc(db,'usuarios',uid),{role:'admin'})));
  await setDoc(doc(db,'usuarios','jogador'),{role:'player'});
 });
 const admin=env.authenticatedContext('admin').firestore();
 const other=env.authenticatedContext('outro').firestore();
 const player=env.authenticatedContext('jogador').firestore();
 const anon=env.unauthenticatedContext().firestore();
 const col=db=>collection(db,'adminCronogramas');
 const item=db=>doc(col(db),'teste-a');
 const data={group:'Eventos',title:'Tarefa de teste',description:'Descrição de teste',order:0,done:false};
 await assertSucceeds(setDoc(item(admin),data));
 await assertFails(setDoc(doc(col(admin),'id!'),data));
 await assertFails(setDoc(doc(col(admin),'sem-descricao'),{...data,description:''}));
 await assertFails(setDoc(doc(col(admin),'pronto'),{...data,done:true}));
 await assertFails(getDocFromServer(item(anon)));
 await assertFails(getDocsFromServer(col(player)));
 await assertFails(updateDoc(item(player),{done:true}));
 await assertFails(setDoc(doc(col(player),'teste-b'),data));
 await assertSucceeds(updateDoc(item(admin),{done:true}));
 if ((await assertSucceeds(getDocFromServer(item(other)))).data().done!==true) throw Error('A marcação não ficou compartilhada.');
 await assertSucceeds(getDocsFromServer(col(other)));
 await assertSucceeds(updateDoc(item(other),{done:false}));
 if ((await assertSucceeds(getDocFromServer(item(admin)))).data().done!==false) throw Error('A desmarcação não persistiu.');
 await assertFails(updateDoc(item(admin),{title:'Troca proibida'}));
 await assertFails(updateDoc(item(admin),{done:'true'}));
 await assertFails(deleteDoc(item(admin)));
 console.log('OK: leitura privada, importação validada, check-in compartilhado e desmarcação.');
}finally{await env.cleanup();}
