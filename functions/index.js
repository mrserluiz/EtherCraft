import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {draw} from './draw.js';
initializeApp(); const db=getFirestore();
export const drawSecretSanta=onCall(async request=>{
 if(request.auth?.token?.admin!==true) throw new HttpsError('permission-denied','Acesso administrativo necessário');
 const id=request.data?.eventId;
 if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw new HttpsError('invalid-argument','Evento inválido');
 const ref=db.collection('eventos').doc(id);
 return db.runTransaction(async tx=>{
 const event=await tx.get(ref);
 if(!event.exists||event.get('status')!=='closed'||event.get('type')!=='secret_santa') throw new HttpsError('failed-precondition','Evento deve estar fechado e não sorteado');
 const members=await tx.get(ref.collection('participantes').limit(401));
 if(members.size<2||members.size>400) throw new HttpsError('failed-precondition','Entre 2 e 400 participantes');
 const pairs=draw(members.docs.map(d=>d.id));
 for(const p of pairs) tx.create(ref.collection('resultados').doc(p.uid),{recipientUid:p.recipientUid,createdAt:FieldValue.serverTimestamp()});
 tx.update(ref,{status:'drawn',drawnAt:FieldValue.serverTimestamp()});
 return {count:pairs.length};
 });
});
