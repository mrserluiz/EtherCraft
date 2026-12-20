(()=>{
 if(!matchMedia('(max-width: 900px) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('lab'))return;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const key='ether-install-v1';
 const root=new URL('../',document.currentScript.src);
 let promptEvent,installed=standalone;
 const supports='Notification' in window && 'serviceWorker' in navigator;
 const registration=supports?navigator.serviceWorker.register(new URL('ether-notify.js',root)).then(()=>navigator.serviceWorker.ready).catch(()=>null):null;
 const panel=document.createElement('dialog');
 panel.style.cssText='background:#28183e;color:#fff;border:2px solid #c096fa;border-radius:18px;padding:22px;width:min(84vw,350px);box-sizing:border-box;font:16px/1.5 system-ui;text-align:center;box-shadow:0 12px 40px #10042099';
 panel.innerHTML='<strong style="font-size:21px;color:#ffdc80">Instale o EtherCraft no celular</strong><p>Um atalho na tela inicial e muito conteúdo pra explorar!</p><div></div>';
 document.body.append(panel);
 const button=(parent,label,fn)=>{
   const b=document.createElement('button');b.textContent=label;b.type='button';
   b.style.cssText='cursor:pointer;border:1px solid #b18ae9;border-radius:10px;padding:10px 13px;margin:5px;background:#e2caff;color:#291443;font:bold 15px system-ui';
   b.onclick=fn;parent.append(b);return b;
 };
 const install=button(panel,'Instalar',async()=>{
   if(!promptEvent){
     panel.querySelector('p').textContent='No menu do navegador ou em Compartilhar, escolha “Adicionar à Tela de Início” ou “Instalar aplicativo”.';
     return;
   }
   const e=promptEvent;promptEvent=null;panel.close();await e.prompt();
 });
 button(panel,'Agora não',()=>panel.close()).style.background='#fff';
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e});
 addEventListener('appinstalled',()=>{installed=true;panel.close();try{localStorage.setItem(key,'installed')}catch{}});
 if(!standalone)setTimeout(()=>{
   try{
     const last=localStorage.getItem(key);
     if(installed||last==='installed'||Date.now()-Number(last)<604800000||document.hidden||document.querySelector('dialog[open],input:focus,textarea:focus,.step-active')||!panel.showModal)return;
     panel.showModal();localStorage.setItem(key,String(Date.now()));
   }catch{}
 },7500);
 if(!supports || !document.querySelector('#zio-event-speech'))return;
 const host=document.createElement('div');host.style.textAlign='center';document.querySelector('.back-link').before(host);
 const status=document.createElement('p');
 status.setAttribute('role','status');
 let token='',uid='',ref,fs;
 const notify=button(host,'Avisar quando meu par estiver disponível',async()=>{
   notify.disabled=true;
   try{
     if(await Notification.requestPermission()!=='granted')throw Error('Permita notificações nas configurações do navegador.');
     const reg=await registration;
     if(!reg)throw Error('Reabra o site para concluir a instalação.');
     const {app,auth,authPersistenceReady,db}=await import('./firebase.js');
     await authPersistenceReady;await auth.authStateReady();
     if(!auth.currentUser)throw Error('Entre com a conta inscrita no evento.');
     uid=auth.currentUser.uid;
     const m=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-messaging.js');
     if(!await m.isSupported())throw Error('Este navegador não oferece suporte a avisos push.');
     token=await m.getToken(m.getMessaging(app),{serviceWorkerRegistration:reg,vapidKey:'BExKvXVV9NgB4wWsXTMVq8fgEorchs2V-G8U2Z8flhLyEh-d4oarvvIF_LarT30mBtRCvNvtEbkOD6dGF17guEY'});
     if(!token || auth.currentUser?.uid!==uid)throw Error('Tente novamente com a conta inscrita.');
     copy.hidden=false;
     fs=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js');
     ref=fs.doc(db,'natalPush2026',uid);
     await fs.setDoc(ref,{token,updated:fs.serverTimestamp()},{merge:true});
     notify.hidden=true;off.hidden=false;
     status.textContent='Celular cadastrado. O envio automático está em validação.';
   }catch(e){status.textContent=token?'Celular pronto para teste manual. Cadastro automático indisponível.':e.code?'Não foi possível cadastrar. Confira a permissão e a conexão.':e.message;}
   finally{notify.disabled=false;}
 });
 const copy=button(host,'Copiar token de teste',async()=>{
   try{await navigator.clipboard.writeText(token);status.textContent='Cole o token somente no console do Firebase. Não compartilhe.'}catch{status.textContent='Permita copiar no navegador.'}
 });
 const off=button(host,'Desativar avisos',async()=>{
   try{
    const m=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-messaging.js');
    const {app}=await import('./firebase.js');
    await m.deleteToken(m.getMessaging(app));await fs.deleteDoc(ref);
    token='';off.hidden=copy.hidden=true;notify.hidden=false;status.textContent='Avisos desativados.';
   }catch{status.textContent='Confira a permissão de notificações do navegador.'}
 });
 off.hidden=copy.hidden=true;host.append(status);
 addEventListener('ether-alert',async e=>{
   if(Notification.permission!=='granted')return;
   const reg=await registration;
   if(reg)await reg.showNotification('EtherCraft • Amigo Secreto',{body:e.detail,icon:new URL('assets/icons/android-chrome-192x192.png',root).href,tag:'natal2026'});
 });
})();