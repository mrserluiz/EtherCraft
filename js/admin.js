import {openEventEditor} from './eventos-editor.js?v=5';
import {adminPanel} from './amigo-secreto-admin.js?v=5';
import {openZio,closeZio} from './zio-admin.js?v=20261214-zio1';
import { auth, db, firebaseConfigured, authPersistenceReady } from './firebase.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  onSnapshot, setDoc, getDocFromServer, serverTimestamp,
  orderBy
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const message = document.getElementById('admin-message');
const usersCard = document.getElementById('admin-users-card');
const usersBody = document.getElementById('admin-users-body');
const usersEmpty = document.getElementById('admin-users-empty');
const userCount = document.getElementById('admin-user-count');

function showMessage(text, kind = 'info') {
  if (!message) return;
  message.textContent = text;
  message.hidden = false;
  message.classList.toggle('is-error', kind === 'error');
}

function hideMessage() {
  if (message) message.hidden = true;
}

function roleLabel(role) {
  return role === 'admin' ? 'Admin' : 'Player';
}

function addUserRow(userData) {
  const row = document.createElement('tr');

  const minecraftCell = document.createElement('td');
  minecraftCell.className = 'minecraft-cell';
  minecraftCell.textContent = userData.minecraftNick || '—';

  const nameCell = document.createElement('td');
  nameCell.textContent = userData.nome || 'Jogador';

  const roleCell = document.createElement('td');
  const badge = document.createElement('span');
  const isAdmin = userData.role === 'admin';
  badge.className = `role-badge ${isAdmin ? 'is-admin' : 'is-player'}`;
  badge.textContent = roleLabel(userData.role);
  roleCell.appendChild(badge);

  row.append(minecraftCell, nameCell, roleCell);
  usersBody.appendChild(row);
}

async function loadUsers() {
  usersBody.replaceChildren();

  let snapshot;
  try {
    snapshot = await getDocs(query(collection(db, 'usuarios'), orderBy('minecraftNick')));
  } catch (_) {
    // Perfis antigos podem não ter o campo minecraftNick; nesse caso carregamos sem ordenação.
    snapshot = await getDocs(collection(db, 'usuarios'));
  }

  const users = snapshot.docs
    .map(userDoc => ({ id: userDoc.id, ...userDoc.data() }))
    .sort((a, b) => String(a.minecraftNick || '').localeCompare(String(b.minecraftNick || ''), 'pt-BR', { sensitivity: 'base' }));

  userCount.textContent = `${users.length} ${users.length === 1 ? 'usuário' : 'usuários'}`;
  usersEmpty.hidden = users.length > 0;

  users.forEach(addUserRow);
  usersCard.hidden = false;
}

const tabs=document.getElementById('admin-sections');
const festive=document.getElementById('festas');
const regular=document.getElementById('gestao');
let stopFestive=()=>{},stopAmigo=()=>{},stopEvents=()=>{};
function openFestive(user){
  if(!tabs||auth.currentUser?.uid!==user.uid)return;
  const ref=doc(db,'wiki','festividades','entries','natal');
  const controls=[...festive.querySelectorAll('[data-mode]')];
  const status=festive.querySelector('[role=status]');
  let closed=false,busy=false,ready=false,current='auto';
  function update(){
    for(const b of controls){
      b.disabled=busy||!ready;
      b.setAttribute('aria-pressed',String(ready&&current===b.dataset.mode));
    }
  }
  function select(id){
    document.getElementById('eventos-area').hidden=id!=='eventos-area';regular.hidden=id!=='gestao';festive.hidden=id!=='festas';document.getElementById('ziolabs').hidden=id!=='ziolabs';
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.getAttribute('aria-controls')===id));
  }
  const eventTabs=[...document.querySelectorAll('#eventos-subtabs [data-event-section]')];
  function selectEvent(id){
    for(const target of ['event-editor','amigo-admin'])document.getElementById(target).hidden=target!==id;
    for(const b of eventTabs)b.setAttribute('aria-pressed',String(b.dataset.eventSection===id));
  }
  for(const b of eventTabs)b.onclick=()=>selectEvent(b.dataset.eventSection);
  selectEvent('event-editor');
  for(const b of tabs.children)b.onclick=()=>select(b.getAttribute('aria-controls'));
  tabs.hidden=false;
  select(location.hash==='#event-editor'||location.hash==='#amigo-admin'?'eventos-area':location.hash==='#festas'?'festas':location.hash==='#ziolabs'?'ziolabs':'gestao');
  if(location.hash==='#amigo-admin')selectEvent('amigo-admin');
  update();
  const unsubscribe=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
    if(closed||snap.metadata.hasPendingWrites)return;
    current=snap.data()?.modo||'auto';
    ready=!snap.metadata.fromCache;
    status.textContent=ready?({auto:'Calendário automático em uso.',on:'Ativa até alteração manual.',off:'Desativada até alteração manual.'}[current]||'Escolha um modo.'):'Aguardando conexão…';
    update();
  },()=>{ready=false;update();status.textContent='Falha ao consultar a decoração no Firebase.'});
  stopFestive=()=>{closed=true;unsubscribe();tabs.hidden=true;select('gestao');controls.forEach(b=>{b.onclick=null;b.disabled=true})};
  for(const b of controls)b.onclick=async()=>{
    if(closed||busy||!ready||current===b.dataset.mode)return;
    busy=true;update();status.textContent='Salvando…';
    try{
      const profile=await getDocFromServer(doc(db,'usuarios',user.uid));
      if(closed||auth.currentUser?.uid!==user.uid||profile.data()?.role!=='admin')throw Error();
      await setDoc(ref,{modo:b.dataset.mode,atualizadoEm:serverTimestamp()},{merge:true});
    }catch{if(!closed)status.textContent='Não foi possível salvar. Confira o acesso administrativo.'}
    finally{if(!closed){busy=false;update()}}
  };
}

async function verifyAdmin(user) {
  const profileSnapshot = await getDoc(doc(db, 'usuarios', user.uid));
  if (!profileSnapshot.exists()) return false;
  return profileSnapshot.data()?.role === 'admin';
}

if (!firebaseConfigured || !auth || !db) {
  showMessage('Não foi possível conectar ao Firebase/Firestore.', 'error');
} else {
  await authPersistenceReady;

  onAuthStateChanged(auth, async (user) => {
    stopFestive();
    stopAmigo();
    stopEvents();
    closeZio();
    usersCard.hidden = true;
    usersBody.replaceChildren();
    if (!user) {
      window.location.replace('login.html');
      return;
    }

    try {
      const allowed = await verifyAdmin(user);
      if (!allowed) {
        window.location.replace('perfil.html');
        return;
      }

      openFestive(user);
      stopEvents=openEventEditor(user);
      stopAmigo=await adminPanel(user,document.getElementById('amigo-admin'));
      await loadUsers();
      hideMessage();
      try { await openZio(user); } catch (error) { showMessage('Biblioteca da Zio indisponível: '+(error?.code || error?.message || 'erro'), 'error'); }
    } catch (error) {
      showMessage(`Não foi possível carregar a área administrativa. (${error?.code || 'erro'})`, 'error');
    }
  });
}
