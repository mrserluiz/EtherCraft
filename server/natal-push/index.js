import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {getMessaging} from 'firebase-admin/messaging';
initializeApp({credential:applicationDefault(),projectId:'ethercraft-378c3'});
const db=getFirestore(),event=db.doc('eventos/amigo-secreto-2026');
const stop=Date.parse('2026-12-25T00:00:00-03:00');
const url='https://mrserluiz.github.io/EtherCraft/js/modules/amigo-secreto/index.html';
async function send(token,test=false){
 await getMessaging().send({token,notification:{title:'EtherCraft • Amigo Secreto',
 body:test?'Teste da Zio! O aviso chegou com o app fechado?':'Seu amigo secreto está disponível! Escolha os 3 presentes.'},
 webpush:{headers:{TTL:String(test?120:Math.max(1,Math.min(3600,Math.floor((stop-Date.now())/1000))))},
 notification:{tag:'natal2026'},fcmOptions:{link:url}}});
}
async function check(uid){
 const ref=db.collection('natalPush2026').doc(uid);
 const token=await db.runTransaction(async tx=>{
   const [cfg,user,device]=await tx.getAll(event,event.collection('participantes').doc(uid),ref);
   const p=user.data(),d=device.data();
   if(!cfg.get('ativo')||!d?.token||!p?.sorteadoUid||p.parNatal!=='jogador'||p.finalizado||d.sent||Date.now()>=stop||d.lease>Date.now())return;
   tx.update(ref,{lease:Date.now()+90000});return d.token;
 });
 if(!token)return;
 try{await send(token);await db.runTransaction(async tx=>{
   const device=await tx.get(ref);
   if(device.data()?.token===token)tx.update(ref,{sent:FieldValue.serverTimestamp()});
 })}catch(e){console.error('Aviso pendente',e.code)}
}
const test=process.argv[2];
if(test==='--teste'){
 const uid=process.argv[3];if(!uid||uid.includes('/'))throw Error('Informe o UID de teste.');
 const device=await db.collection('natalPush2026').doc(uid).get();
 if(!device.data()?.token)throw Error('Cadastre o celular primeiro.');
 await send(device.get('token'),true);console.log('Teste aceito pelo FCM.');
}else if(!test){
 const watch=(query)=>query.onSnapshot(snapshot=>{
   for(const d of snapshot.docChanges())if(d.type!=='removed')check(d.doc.id).catch(e=>console.error(e.code));
 },e=>{console.error(e.code);process.exit(1)});
 watch(event.collection('participantes'));watch(db.collection('natalPush2026'));
 setInterval(async()=>{
   if(Date.now()>=stop)process.exit(0);
   try{const pending=await db.collection('natalPush2026').where('lease','<=',Date.now()).get();
    for(const d of pending.docs)if(!d.data().sent)await check(d.id)
   }catch(e){console.error(e.code)}
 },120000);
}else throw Error('Opção desconhecida');
