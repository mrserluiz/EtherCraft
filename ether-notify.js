self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const url=new URL('js/modules/amigo-secreto/index.html',self.registration.scope).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.find(c=>c.url===url)?.focus()||clients.openWindow(url)));
});