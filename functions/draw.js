import {randomInt} from 'node:crypto';
export function draw(ids) {
 if (!Array.isArray(ids) || ids.length < 2 || new Set(ids).size !== ids.length) throw new Error('Participantes inválidos');
 const order=[...ids];
 for(let i=order.length-1;i>0;i--){const j=randomInt(i+1); [order[i],order[j]]=[order[j],order[i]];}
 return order.map((uid,i)=>({uid,recipientUid:order[(i+1)%order.length]}));
}
