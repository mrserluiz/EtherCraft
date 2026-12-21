// Arquivos públicos só recebem o envelope autenticado. A chave nunca acompanha a cópia.
const enc=new TextEncoder();
const aad=enc.encode('ethercraft-378c3/adminCronogramas/v1');
const pack=bytes=>{
  let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
};
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

export async function seal(tasks,key){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const payload=enc.encode(JSON.stringify(tasks));
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,payload);
  return JSON.stringify({version:1,iv:pack(iv),ciphertext:pack(new Uint8Array(bytes))});
}
export async function unseal(text,key){
  const envelope=JSON.parse(text);
  if(envelope.version!==1 || typeof envelope.ciphertext!=='string')throw Error();
  const iv=unpack(envelope.iv);
  if(iv.length!==12)throw Error();
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad},key,unpack(envelope.ciphertext));
  return JSON.parse(new TextDecoder().decode(data));
}
