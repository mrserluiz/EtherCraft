(()=>{
 if(!matchMedia('(max-width: 900px) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('lab'))return;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const key='ether-install-v1';
 const root=new URL('../',document.currentScript.src);
 let promptEvent,installed=standalone;
 const supports='Notification' in window && 'serviceWorker' in navigator;
 const registration=supports?navigator.serviceWorker.register(new URL('ether-notify.js',root)).then(()=>navigator.serviceWorker.ready).catch(()=>null):null;
 const panel=document.createElement('dialog');
 const style=document.createElement('style');
 style.textContent=`
 #ec-install,.ec-alerts{font:16px/1.45 "EtherCraft Minecraft",monospace;text-align:center;text-wrap:balance}
 #ec-install{position:fixed;inset:0;margin:auto;width:min(360px,calc(100vw - 40px));height:fit-content;max-height:calc(100dvh - 48px);overflow:auto;box-sizing:border-box;padding:22px 16px 18px;background:linear-gradient(#392059,#241434);color:#fff4da;border:4px solid #caa3ff;box-shadow:0 0 0 4px #1b0d2b,0 6px 0 4px #130921,inset 0 4px #754b96}
 #ec-install::backdrop{background:#120720b8}
 #ec-install .ec-zio{display:block;width:56px;height:56px;margin:0 auto 15px;image-rendering:pixelated;transform:rotate(-6deg);filter:drop-shadow(0 4px #180a29);background-image:url(data:image/png;base64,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);background-size:448px 448px;background-position:-56px -56px}
 #ec-install .ec-zio::after{content:"";display:block;height:100%;background:inherit;background-position:-280px -56px;transform:scale(1.09)}
 #ec-install strong{display:block;font:inherit;font-size:20px;line-height:1.35;color:#ffdf82;text-shadow:2px 2px #512444}
 #ec-install p{font:inherit;font-size:14px;margin:12px 0 18px;color:#f3e6ff}
 #ec-install .ec-actions{display:flex;flex-wrap:wrap;gap:10px}
 #ec-install button,.ec-alerts button.ec-pixel{box-sizing:border-box;margin:0;min-height:48px;max-width:100%;padding:10px 8px;border:2px solid #251332;border-radius:0;background:linear-gradient(#edd7ff,#b58ae9);box-shadow:inset 0 3px #fff9,inset 0 -4px #8155ad,0 3px #1e102d;color:#200f30;cursor:pointer;font:14px/1.5 "EtherCraft Minecraft",monospace;text-wrap:balance}
 #ec-install button{flex:1 1 108px}
 #ec-install button:last-child{background:#493267;color:#fff;box-shadow:inset 0 3px #77579d,inset 0 -4px #322045,0 3px #1e102d}
 .ec-alerts button.ec-pixel{width:100%}
 #ec-install button:active,.ec-alerts button.ec-pixel:active{transform:translateY(2px)}
 #ec-install button:focus-visible,.ec-alerts button.ec-pixel:focus-visible{outline:3px solid #ffe18c;outline-offset:2px}
 `;
 document.head.append(style);
 panel.id='ec-install';
 panel.setAttribute('aria-labelledby','ec-install-title');
 panel.innerHTML='<span class="ec-zio" aria-hidden="true"></span><strong id="ec-install-title">Instale o EtherCraft no celular</strong><p>Tenha os eventos, a wiki e as novidades do reino na tela inicial!</p><div class="ec-actions"></div>';
 const actions=panel.querySelector('.ec-actions');
 document.body.append(panel);
 const button=(parent,label,fn)=>{
   const b=document.createElement('button');b.textContent=label;b.type='button';
   b.className='ec-pixel';
   b.onclick=fn;parent.append(b);return b;
 };
 const install=button(actions,'Instalar',async()=>{
   if(!promptEvent){
     panel.querySelector('p').textContent='No menu do navegador ou em Compartilhar, escolha “Adicionar à Tela de Início” ou “Instalar aplicativo”.';
     return;
   }
   const e=promptEvent;promptEvent=null;panel.close();await e.prompt();
 });
 button(actions,'Agora não',()=>panel.close());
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
 const host=document.createElement('div');host.className='ec-alerts';document.querySelector('.back-link').before(host);
 const status=document.createElement('p');
 status.setAttribute('role','status');
 let ref,fs;
 const notify=button(host,'Avisar quando meu par estiver disponível',async()=>{
   notify.disabled=true;
   try{
     if(await Notification.requestPermission()!=='granted')throw Error('Permita notificações nas configurações do navegador.');
     const reg=await registration;
     if(!reg)throw Error('Reabra o site para concluir a instalação.');
     const {app,auth,authPersistenceReady,db}=await import('./firebase.js');
     await authPersistenceReady;await auth.authStateReady();
     if(!auth.currentUser){status.textContent='Entre com a conta inscrita no evento.';return;}
     const uid=auth.currentUser.uid;
     const m=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-messaging.js');
     if(!await m.isSupported())throw Error('Este navegador não oferece suporte a avisos push.');
     const token=await m.getToken(m.getMessaging(app),{serviceWorkerRegistration:reg,vapidKey:'BExKvXVV9NgB4wWsXTMVq8fgEorchs2V-G8U2Z8flhLyEh-d4oarvvIF_LarT30mBtRCvNvtEbkOD6dGF17guEY'});
     if(!token || auth.currentUser?.uid!==uid)throw Error('Tente novamente com a conta inscrita.');

     fs=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js');
     ref=fs.doc(db,'natalPush2026',uid);
     await fs.setDoc(ref,{token,updated:fs.serverTimestamp()},{merge:true});
     notify.hidden=true;off.hidden=false;
     status.textContent='Celular cadastrado. O envio automático está em validação.';
   }catch{
     status.textContent=Notification.permission==='denied'?'Permita notificações nas configurações do navegador.':'Não foi possível cadastrar. Confira se você está inscrito e tente novamente.';
   }
   finally{notify.disabled=false;}
 });
 const off=button(host,'Desativar avisos',async()=>{
   try{
    const m=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-messaging.js');
    const {app}=await import('./firebase.js');
    await m.deleteToken(m.getMessaging(app));await fs.deleteDoc(ref);
    off.hidden=true;notify.hidden=false;status.textContent='Avisos desativados.';
   }catch{status.textContent='Confira a permissão de notificações do navegador.'}
 });
 off.hidden=true;host.append(status);
 addEventListener('ether-alert',async e=>{
   if(Notification.permission!=='granted')return;
   const reg=await registration;
   if(reg)await reg.showNotification('EtherCraft • Amigo Secreto',{body:e.detail,icon:new URL('assets/icons/android-chrome-192x192.png',root).href,tag:'natal2026'});
 });
})();