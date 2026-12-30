import {openCronogramas} from './admin-cronogramas.js?v=2';
import {openEventEditor} from './eventos-editor.js?v=5';
import {adminPanel} from './amigo-secreto-admin.js?v=24a';
import {openZio,closeZio} from './zio-admin.js?v=20261214-zio1';
import { auth, db, firebaseConfigured, authPersistenceReady } from './firebase.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  onSnapshot, runTransaction, getDocFromServer, serverTimestamp,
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

const playerDialog = document.createElement('dialog');
playerDialog.setAttribute('aria-labelledby','player-heading');
playerDialog.innerHTML = `
  <style>
    #player-view{margin:auto;width:min(92vw,30rem);max-height:82dvh;overflow:auto;box-sizing:border-box;background:linear-gradient(145deg,#352050,#151028);color:#fff7ff;border:2px solid #d6af70;border-radius:18px;padding:1.25rem;overflow-wrap:anywhere}
    #player-view::backdrop{background:#09051ccc}
    #player-view h2{color:#ffe09b;margin:.65rem 0}
    #player-view dt{color:#d4b6fd;font-size:.9em;margin-top:.85rem}
    #player-view dd{margin:.2rem 0 0}
    #player-view button,.view-player,#player-search{font:inherit;color:#fff;background:#442969;border:1px solid #bc94e7;border-radius:9px;padding:.55rem .75rem}
    #player-view button,.view-player{cursor:pointer}
    .view-player{display:block;margin-top:.4rem;font-size:.85em;white-space:nowrap}
    .view-player:hover,#player-view button:hover{background:#673c93}
    #player-search{width:100%;box-sizing:border-box;margin:.75rem 0;background:#17102c}
    #player-search::placeholder{color:#d2c6e6}
  </style>
  <form method="dialog" style="text-align:right"><button>Fechar</button></form>
  <h2 id="player-heading"></h2><dl></dl>`;
playerDialog.id='player-view';
document.body.append(playerDialog);
const details=playerDialog.querySelector('dl');
playerDialog.addEventListener('close',()=>{details.replaceChildren();playerDialog.querySelector('h2').textContent=''});
const search=document.createElement('input');
search.id='player-search';
search.type='search';
search.placeholder='Buscar por nick ou nome';
search.setAttribute('aria-label',search.placeholder);
usersCard.querySelector('table').parentElement.before(search);
const normalizeName=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function filterPlayers(){
  const term=normalizeName(search.value.trim());
  let count=0;
  for(const row of usersBody.rows){
    row.hidden=!row.dataset.search.includes(term);
    if(!row.hidden) count++;
  }
  userCount.textContent=count+(count===1?' usuário':' usuários');
  usersEmpty.hidden=count>0;
  usersEmpty.textContent=term?'Nenhum jogador encontrado.':'Nenhum usuário cadastrado.';
}
search.addEventListener('input',filterPlayers);

// A regra permite o get de apenas um caminho vazio. Nenhum código é lido.
async function renderUuidStatus(uid,adminUid,field){
  const current=()=>field.isConnected && auth.currentUser?.uid===adminUid;
  for(const status of ['verified','waiting']){
    if(!current())return;
    try{
      const result=await getDocFromServer(doc(db,'adminUuidStatus',uid,'state',status));
      if(!current())return;
      if(result.exists())break;
      const verified=status==='verified';
      field.textContent=verified?'Verificado':'Aguardando';
      field.style.color=verified?'#91f5ba':'#ffdb92';
      return;
    }catch(error){
      if(error.code!=='permission-denied')break;
    }
  }
  if(current())field.textContent='Indisponível';
}

async function viewPlayer(player){
  const admin=auth.currentUser;
  if(!admin || usersCard.hidden)return;
  details.replaceChildren();
  playerDialog.querySelector('h2').textContent=player.minecraftNick || player.nome || 'Jogador';
  function field(label,value){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;
    dd.textContent=value || 'Não informado';
    details.append(dt,dd);
    return dd;
  }
  field('Nome',player.nome);
  field('Minecraft',player.minecraftNick);
  const uuidStatus=field('UUID','Consultando…');
  uuidStatus.setAttribute('role','status');
  field('Função',roleLabel(player.role));
  const xp=field('Experiência','Consultando…');
  field('Cadastro',player.criadoEm?.toDate?.().toLocaleDateString('pt-BR'));
  field('Discord',player.discordId);
  const favorites=Array.isArray(player.favoritos)?player.favoritos:[];
  field('Favoritos ('+favorites.length+')',favorites.map(item=>item?.title || 'Página do EtherCraft').join(' · ') || 'Nenhum favorito');
  playerDialog.showModal();
  void renderUuidStatus(player.id,admin.uid,uuidStatus);
  try{
    const data=(await getDocFromServer(doc(db,'minecraftProgress',player.id))).data();
    if(auth.currentUser?.uid!==admin.uid || !xp.isConnected)return;
    xp.textContent=Number.isSafeInteger(data?.level) && data.level>=0 && Number.isFinite(data.progress) && data.progress>=0 && data.progress<=1
      ? 'Nível '+data.level+' · '+Math.floor(data.progress*100)+'% até o próximo nível'
      : 'Aguardando sincronização';
  }catch{xp.textContent='XP indisponível para consulta'}
}

function addUserRow(userData) {
  const row = document.createElement('tr');

  const minecraftCell = document.createElement('td');
  minecraftCell.className = 'minecraft-cell';
  minecraftCell.textContent = userData.minecraftNick || '—';

  row.dataset.search=normalizeName([userData.minecraftNick,userData.nome].join(' '));
  const view=document.createElement('button');
  view.type='button';
  view.className='view-player';
  view.textContent='Ver perfil';
  view.setAttribute('aria-label','Ver perfil de '+(userData.minecraftNick || userData.nome || 'jogador'));
  view.onclick=()=>viewPlayer(userData);
  minecraftCell.append(view);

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

async function loadUsers(user) {
  const snapshot=await getDocs(collection(db,'usuarios'));
  if(auth.currentUser?.uid!==user.uid)return;
  usersBody.replaceChildren();
  const users = snapshot.docs
    .map(userDoc => ({ ...userDoc.data(), id: userDoc.id }))
    .sort((a, b) => String(a.minecraftNick || '').localeCompare(String(b.minecraftNick || ''), 'pt-BR', { sensitivity: 'base' }));

  users.forEach(addUserRow);
  filterPlayers();
  usersCard.hidden = false;
}

const tabs=document.getElementById('admin-sections');
const festive=document.getElementById('festas');
const regular=document.getElementById('gestao');
let stopFestive=()=>{},stopAmigo=()=>{},stopEvents=()=>{},stopCronogramas=()=>{};
function openFestive(user){
  if(!tabs||auth.currentUser?.uid!==user.uid)return;
  const ref=doc(db,'wiki','festividades','entries','natal');
  const controls=[...festive.querySelectorAll('[data-mode]')];
  const status=festive.querySelector('[role=status]');
  const master=festive.querySelector('#festive-master');
  const modeOf=data=>['auto','on','off'].includes(data?.modoNatal)?data.modoNatal:data?.modo||'auto';
  let closed=false,busy=false,ready=false,current='auto',enabled=true;
  function update(){
    master.disabled=busy||!ready;
    master.setAttribute('aria-checked',String(ready&&enabled));
    master.querySelector('strong').textContent=!ready?'Consultando…':enabled?'Ligado':'Desligado';
    for(const b of controls){
      b.disabled=busy||!ready;
      b.setAttribute('aria-pressed',String(ready&&current===b.dataset.mode));
    }
  }
  function select(id){
    const social=document.getElementById('redes');
    social.hidden=id!=='redes';
    if(!social.hidden && !social.childElementCount){
      social.textContent='Carregando demonstração…';
      import('./social-demo.js').then(({mount})=>{
        if(!closed && auth.currentUser?.uid===user.uid && !social.childElementCount)
          mount(social,user.displayName || user.uid);
      }).catch(()=>{if(!closed) social.textContent='Não foi possível abrir a demonstração.'});
    }
    document.getElementById('eventos-area').hidden=id!=='eventos-area';regular.hidden=id!=='gestao';festive.hidden=id!=='festas';document.getElementById('ziolabs').hidden=id!=='ziolabs';
    document.getElementById('cronogramas').hidden=id!=='cronogramas';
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
  select(location.hash==='#redes'?'redes':location.hash==='#event-editor'||location.hash==='#amigo-admin'?'eventos-area':location.hash==='#festas'?'festas':location.hash==='#ziolabs'?'ziolabs':location.hash==='#cronogramas'?'cronogramas':'gestao');
  if(location.hash==='#amigo-admin')selectEvent('amigo-admin');
  update();
  const unsubscribe=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
    if(closed||snap.metadata.hasPendingWrites)return;
    enabled=snap.data()?.geral!==false;
    current=modeOf(snap.data());
    ready=!snap.metadata.fromCache;
    status.textContent=ready?({auto:'Calendário automático em uso.',on:'Ativa até alteração manual.',off:'Desativada até alteração manual.'}[current]||'Escolha um modo.'):'Aguardando conexão…';
    if(ready&&!enabled)status.textContent='Enfeites desligados em todo o site. A seleção acima será usada ao religar.';
    update();
  },()=>{ready=false;update();status.textContent='Falha ao consultar a decoração no Firebase.'});
  stopFestive=()=>{closed=true;unsubscribe();tabs.hidden=true;select('gestao');master.onclick=null;master.disabled=true;controls.forEach(b=>{b.onclick=null;b.disabled=true})};
  for(const b of [master,...controls])b.onclick=async()=>{
    if(closed||busy||!ready||(b!==master&&current===b.dataset.mode))return;
    const target=!enabled;
    busy=true;update();status.textContent='Salvando…';
    try{
      const profile=await getDocFromServer(doc(db,'usuarios',user.uid));
      if(closed||auth.currentUser?.uid!==user.uid||profile.data()?.role!=='admin')throw Error();
      await runTransaction(db,async tx=>{
        const data=(await tx.get(ref)).data();
        if(closed||auth.currentUser?.uid!==user.uid)throw Error();
        const geral=b===master?target:data?.geral!==false;
        const modoNatal=b===master?modeOf(data):b.dataset.mode;
        // Mantém páginas antigas sincronizadas pelo campo modo.
        tx.set(ref,{geral,modoNatal,modo:geral?modoNatal:'off',atualizadoEm:serverTimestamp()},{merge:true});
      });
    }catch{if(!closed)status.textContent='Não foi possível salvar. Confira o acesso administrativo.'}
    finally{if(!closed){busy=false;update()}}
  };
}

async function verifyAdmin(user) {
  const profileSnapshot = await getDocFromServer(doc(db, 'usuarios', user.uid));
  if (!profileSnapshot.exists()) return false;
  return profileSnapshot.data()?.role === 'admin';
}

if (!firebaseConfigured || !auth || !db) {
  showMessage('Não foi possível conectar ao Firebase/Firestore.', 'error');
} else {
  await authPersistenceReady;

  onAuthStateChanged(auth, async (user) => {
    stopFestive();
    const social=document.getElementById('redes');
    social.hidden=true;
    social.replaceChildren();
    stopAmigo();
    stopEvents();
    stopCronogramas();
    closeZio();
    playerDialog.close();
    search.value='';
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

      if(auth.currentUser?.uid!==user.uid)return;
      openFestive(user);
      stopCronogramas=openCronogramas(user);
      stopEvents=openEventEditor(user);
      stopAmigo=await adminPanel(user,document.getElementById('amigo-admin'));
      await loadUsers(user);
      hideMessage();
      try { await openZio(user); } catch (error) { showMessage('Biblioteca da Zio indisponível: '+(error?.code || error?.message || 'erro'), 'error'); }
    } catch (error) {
      showMessage(`Não foi possível carregar a área administrativa. (${error?.code || 'erro'})`, 'error');
    }
  });
}
