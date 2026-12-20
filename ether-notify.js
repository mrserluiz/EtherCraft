self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let payload={};
 try{payload=event.data.json()}catch{}
 const message=payload.notification||payload.data||{};
 event.waitUntil(self.registration.showNotification(message.title||'EtherCraft • Amigo Secreto',{
   body:message.body||'Confira as novidades do evento.',
   icon:new URL('assets/icons/android-chrome-192x192.png',self.registration.scope).href,
   tag:'natal2026',renotify:false
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const url=new URL('js/modules/amigo-secreto/index.html',self.registration.scope).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.find(c=>c.url===url)?.focus()||clients.openWindow(url)));
});