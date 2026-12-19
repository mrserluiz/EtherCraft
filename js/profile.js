import { auth, db, firebaseConfigured, authPersistenceReady } from './firebase.js';
import {
  onAuthStateChanged,
  signOut,
  updateProfile,
  reload
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const profileShell = document.getElementById('profile-shell');
const profileDashboard = document.getElementById('profile-dashboard');
const profileLoading = document.getElementById('profile-loading');
const profileMessage = document.getElementById('profile-message');
const avatar = document.getElementById('profile-avatar');
const avatarFallback = document.getElementById('profile-avatar-fallback');
const editAvatarButton = document.getElementById('edit-avatar');
const avatarDialog = document.getElementById('avatar-dialog');
const avatarEmojiGrid = document.getElementById('avatar-emoji-grid');
const avatarPhotoGrid = document.getElementById('avatar-photo-grid');
const avatarPhotoEmpty = document.getElementById('avatar-photo-empty');
const avatarCloseButton = document.getElementById('avatar-close');
const adminLink = document.getElementById('profile-admin-link');
const profileIdentity = document.getElementById('profile-identity');
const nameText = document.getElementById('profile-name');
const minecraftNameText = document.getElementById('profile-minecraft-name');
const emailText = document.getElementById('profile-email');
const verificationText = document.getElementById('profile-verification');
const form = document.getElementById('profile-form');
const nameInput = document.getElementById('profile-display-name');
const discordInput = document.getElementById('profile-discord');
const minecraftNameInput = document.getElementById('profile-minecraft-input');
const logoutButton = document.getElementById('profile-logout');
const favoritesContainer = document.getElementById('profile-favorites');
const recentContainer = document.getElementById('profile-recent');

document.querySelector('.profile-link[href="wiki.html"]')?.remove();

const RECENT_KEY = 'ethercraftRecentPages';
const FAVORITES_KEY = 'ethercraftFavoritePages';
const ACTIVITY_KEY = 'ethercraftLastActivity';
const PROFILE_KEY_PREFIX = 'ethercraftUserProfile:';
const EMOJI_AVATARS = ['🧙','⚔️','🛡️','🏹','🪄','🐉','🐺','🦊','🐱','🐸','👑','💎','🔥','❄️','🌿','⚡','🌙','⭐','☁️','🧪'];
const PHOTO_AVATARS = [];

let currentProfile = null;
let pendingAvatar = null;

function showMessage(text, kind = 'info') {
  if (!profileMessage) return;
  profileMessage.textContent = text;
  profileMessage.hidden = false;
  profileMessage.classList.remove('is-error', 'is-success');
  if (kind === 'error') profileMessage.classList.add('is-error');
  if (kind === 'success') profileMessage.classList.add('is-success');
}

function clearMessage() {
  if (!profileMessage) return;
  profileMessage.hidden = true;
  profileMessage.textContent = '';
  profileMessage.classList.remove('is-error', 'is-success');
}

function readLocalJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null');
    return parsed ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function localProfile(uid) {
  return readLocalJson(`${PROFILE_KEY_PREFIX}${uid}`, {});
}

async function ensureFirestoreProfile(user) {
  const ref = doc(db, 'usuarios', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  if(user.providerData.some(p=>p.providerId==='google.com')){
    location.replace('login.html');
    return null;
  }

  const legacy = localProfile(user.uid);
  const data = {
    nome: user.displayName || 'Jogador',
    email: user.email || '',
    minecraftNick: legacy.minecraftName || '',
    avatar: legacy.avatar || { type: 'emoji', value: '🧙' },
    role: 'player',
    favoritos: readLocalJson(FAVORITES_KEY, []),
    recentes: readLocalJson(RECENT_KEY, []),
    criadoEm: serverTimestamp()
  };
  await setDoc(ref, data);
  const created = await getDoc(ref);
  return created.data();
}

function renderAvatarChoice(choice) {
  const selected = choice || { type: 'emoji', value: '🧙' };
  if (selected.type === 'photo' && selected.value) {
    avatar.src = selected.value;
    avatar.alt = 'Avatar do jogador';
    avatar.hidden = false;
    avatarFallback.hidden = true;
  } else {
    avatar.removeAttribute('src');
    avatar.hidden = true;
    avatarFallback.hidden = false;
    avatarFallback.textContent = selected.value || '🧙';
  }
}

function makeAbsoluteSiteUrl(path) {
  try { return new URL(path, `${window.location.origin}/`).href; }
  catch (_) { return path; }
}

function formatVisit(timestamp) {
  if (!timestamp) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
  }).format(new Date(timestamp));
}

function isFavorite(url) {
  return (currentProfile?.favoritos || []).some(item => item?.url === url);
}

async function toggleFavorite(item) {
  if (!auth?.currentUser || !currentProfile) return;
  let favorites = (currentProfile.favoritos || []).filter(entry => entry?.url);
  const exists = favorites.some(entry => entry.url === item.url);
  favorites = exists
    ? favorites.filter(entry => entry.url !== item.url)
    : [{ title: item.title || 'Página do EtherCraft', url: item.url, addedAt: Date.now() }, ...favorites];
  favorites = favorites.slice(0, 12);
  await updateDoc(doc(db, 'usuarios', auth.currentUser.uid), { favoritos: favorites });
  currentProfile.favoritos = favorites;
  renderNavigationData();
}

function renderPageList(container, items, emptyText, showVisitedAt = false) {
  if (!container) return;
  container.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'profile-empty';
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }

  items.forEach(item => {
    const row = document.createElement('div');
    row.className = 'profile-page-item';
    const link = document.createElement('a');
    link.href = makeAbsoluteSiteUrl(item.url);
    link.textContent = item.title || 'Página do EtherCraft';
    if (showVisitedAt && item.visitedAt) {
      const meta = document.createElement('small');
      meta.textContent = `Visitada em ${formatVisit(item.visitedAt)}`;
      link.appendChild(meta);
    }
    const favoriteButton = document.createElement('button');
    favoriteButton.type = 'button';
    favoriteButton.className = 'profile-favorite-toggle';
    favoriteButton.textContent = isFavorite(item.url) ? '★' : '☆';
    favoriteButton.setAttribute('aria-label', isFavorite(item.url) ? 'Remover dos favoritos' : 'Adicionar aos favoritos');
    favoriteButton.addEventListener('click', async () => {
      favoriteButton.disabled = true;
      try { await toggleFavorite(item); }
      catch (error) { showMessage(`Não foi possível atualizar favoritos. (${error?.code || 'erro'})`, 'error'); }
      finally { favoriteButton.disabled = false; }
    });
    row.append(link, favoriteButton);
    container.appendChild(row);
  });
}

function renderNavigationData() {
  renderPageList(favoritesContainer, currentProfile?.favoritos || [], 'Você ainda não favoritou nenhuma página.');
  renderPageList(recentContainer, (currentProfile?.recentes || []).slice(0, 6), 'Nenhuma página recente registrada ainda.', true);
}

function renderAvatarOptions() {
  avatarEmojiGrid.replaceChildren();
  EMOJI_AVATARS.forEach(value => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'avatar-option';
    button.textContent = value;
    if (pendingAvatar?.type === 'emoji' && pendingAvatar.value === value) button.classList.add('is-selected');
    button.addEventListener('click', () => {
      pendingAvatar = { type: 'emoji', value };
      renderAvatarOptions();
    });
    avatarEmojiGrid.appendChild(button);
  });

  avatarPhotoGrid.replaceChildren();
  PHOTO_AVATARS.forEach(path => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'avatar-option';
    if (pendingAvatar?.type === 'photo' && pendingAvatar.value === path) button.classList.add('is-selected');
    const image = document.createElement('img');
    image.src = path;
    image.alt = 'Avatar oficial do EtherCraft';
    button.appendChild(image);
    button.addEventListener('click', () => {
      pendingAvatar = { type: 'photo', value: path };
      renderAvatarOptions();
    });
    avatarPhotoGrid.appendChild(button);
  });
  avatarPhotoEmpty.hidden = PHOTO_AVATARS.length > 0;
}

function shortProfileName(name) {
  const chars = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('pt-BR', {granularity:'grapheme'}).segment(name), part => part.segment)
    : Array.from(name);
  return chars.length > 25 ? chars.slice(0,25).join('') + '...' : name;
}

function fitProfileName() {
  if (!nameText.clientWidth) return;
  nameText.style.fontSize = '';
  const max = parseFloat(getComputedStyle(nameText).fontSize);
  if (nameText.scrollWidth > nameText.clientWidth) {
    const size = Math.floor(max * (nameText.clientWidth - 2) / nameText.scrollWidth);
    nameText.style.fontSize = Math.max(14, size) + 'px';
  }
}
const nameObserver = new ResizeObserver(fitProfileName);
nameObserver.observe(profileIdentity);
document.fonts.ready.then(fitProfileName);
document.fonts.addEventListener('loadingdone', fitProfileName);

let stopXP;

let stopIdentity;
function watchMinecraftIdentity(uid) {
  const panel=document.createElement('div');
  panel.className='profile-verification';
  panel.setAttribute('aria-live','polite');
  minecraftNameText.parentElement.after(panel);
  let identity,request,loaded=false,requestLoaded=false,failed=false;
  function draw(){
    panel.replaceChildren();
    if(failed){panel.textContent='Não foi possível consultar a identidade.';return;}
    if(!loaded||!requestLoaded){panel.textContent='Consultando identidade Minecraft…';return;}
    if(identity?.state==='verified' && typeof identity.uuid==='string'){
      panel.classList.add('is-verified');panel.textContent='Identidade verificada ✓';return;
    }
    panel.classList.remove('is-verified');
    if(identity?.state==='pending' && typeof identity.code==='string'){
      panel.textContent='Seu código precisa ser ativado em EtherCraft: '+identity.code;
      return;
    }
    if(request){panel.textContent='Aguardando geração do código de ativação.';return;}
    const button=document.createElement('button');button.type='button';button.className='profile-button profile-secondary';button.textContent='Solicitar código de ativação';
    button.onclick=async()=>{button.disabled=true;try{if(auth.currentUser?.uid!==uid)throw Error('Sessão alterada');await setDoc(doc(db,'minecraftIdentityRequests',uid),{requestedAt:serverTimestamp()});}catch(e){showMessage('Não foi possível solicitar o código. ('+(e.code||'erro')+')','error');button.disabled=false;}};
    panel.append(button);
  }
  const error=()=>{failed=true;draw();};
  const a=onSnapshot(doc(db,'minecraftIdentity',uid),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;identity=s.data();loaded=true;draw();},error);
  const b=onSnapshot(doc(db,'minecraftIdentityRequests',uid),{includeMetadataChanges:true},s=>{if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;request=s.data();requestLoaded=true;draw();},error);
  draw();return ()=>{a();b();panel.remove();};
}

// Dígitos de 5 × 7. O contorno ocupa um pixel em cada lado.
const xpDigits = [
  [14,17,19,21,25,17,14], [4,12,4,4,4,4,31], [14,17,1,2,4,8,31],
  [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,30,1,1,17,14],
  [6,8,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14],
  [14,17,17,15,1,2,12]
];
function paintLevel(canvas, value) {
  const digits = String(value);
  if (canvas.dataset.level === digits) return;
  canvas.dataset.level = digits;
  canvas.width = digits.length * 6 + 1;
  canvas.height = 9;
  const ctx = canvas.getContext('2d');
  for (const pad of [1,0]) {
    ctx.fillStyle = pad ? '#101708' : '#aaff39';
    [...digits].forEach((digit,i) => xpDigits[digit].forEach((row,y) => {
      for (let x=0;x<5;x++) if (row & (16 >> x))
        ctx.fillRect(i*6+x+1-pad,y+1-pad,1+2*pad,1+2*pad);
    }));
  }
}

function watchXP(uid) {
  const levelText = document.getElementById('xp-level');
  const fill = document.getElementById('xp-fill');
  const info = document.getElementById('xp-info');
  function draw(data) {
    const {level, progress} = data || {};
    const valid = Number.isSafeInteger(level) && level >= 0 &&
      Number.isFinite(progress) && progress >= 0 && progress <= 1;
    paintLevel(levelText, valid ? level : 0);
    fill.style.width = valid ? progress * 100 + '%' : '0%';
    info.textContent = valid ? 'Nível ' + level + ' · ' + Math.floor(progress * 100) + '% até o próximo nível' : '0 XP · Aguardando sincronização';
  }
  let live, preview, frame, dialog;
  const admin = () => currentProfile?.role === 'admin' && auth.currentUser?.uid === uid;
  function reset() {
    cancelAnimationFrame(frame);
    preview = undefined;
    draw(live);
  }
  reset();
  const unsubscribe = onSnapshot(doc(db,'minecraftProgress',uid), snap => {
    live = snap.data();
    if (!preview) draw(live);
  }, () => {
    live = undefined;
    if (!preview) draw();
  });
  function simulate(target, instant) {
    const start = preview ?? {level:Number(levelText.dataset.level),progress:parseFloat(fill.style.width)/100};
    const from = start.level + start.progress;
    const duration = instant ? 0 : Math.max(1600,Math.abs(target-from)*600);
    const time = performance.now();
    cancelAnimationFrame(frame);
    function tick(now) {
      if (!admin()) return reset();
      const t = duration ? Math.min(1,Math.max(0,(now-time)/duration)) : 1;
      const n = t===1 ? target : from+(target-from)*t;
      preview = {level:Math.floor(n),progress:n-Math.floor(n)};
      draw(preview);
      info.textContent = 'Debug temporário · ' + info.textContent;
      if (t<1) frame = requestAnimationFrame(tick);
    }
    tick(time);
  }
  function openConsole(event) {
    if (!event.ctrlKey || event.key !== 'Enter' || event.repeat || !admin()) return;
    event.preventDefault();
    if (dialog.open) return;
    dialog.showModal();
    dialog.querySelector('input').select();
  }
  if (admin()) {
    dialog = document.createElement('dialog');
    dialog.id = 'xp-console';
    dialog.setAttribute('aria-label','Debug temporário de XP');
    dialog.innerHTML = '<form><label>Debug de XP · só nesta tela<input autocomplete="off" spellcheck="false" value="/xp set mrserluiz 100L"></label><small>Sem L, a barra avança aos poucos. Com L, o nível muda na hora. Use /xp reset para sair do teste.</small><p role="alert"></p><button>Executar</button> <button type="button">Fechar</button></form>';
    document.body.append(dialog);
    dialog.querySelector('[type=button]').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = e => {
      e.preventDefault();
      if (!admin()) return dialog.close();
      const cmd = dialog.querySelector('input').value.trim();
      const match = /^\/xp\s+set\s+mrserluiz\s+(\d{1,3})\s*(L)?$/i.exec(cmd);
      const error = dialog.querySelector('p');
      error.textContent = '';
      if (/^\/xp\s+reset$/i.test(cmd)) reset();
      else if (match) simulate(Number(match[1]),Boolean(match[2]));
      else return error.textContent = 'Use /xp set mrserluiz 0 a 999, com L opcional.';
      dialog.close();
    };
    document.addEventListener('keydown',openConsole);
  }
  return () => {
    unsubscribe();
    cancelAnimationFrame(frame);
    document.removeEventListener('keydown',openConsole);
    dialog?.remove();
  };
}

function renderUser(user) {
  const isAdmin = currentProfile?.role === 'admin';

  if (adminLink) adminLink.hidden = !isAdmin;
  profileIdentity?.classList.toggle('is-admin', isAdmin);

  const fullName = currentProfile?.nome || user.displayName || 'Jogador';
  nameText.title = fullName;
  nameText.setAttribute('aria-label',fullName);
  nameText.textContent = shortProfileName(fullName);
  requestAnimationFrame(fitProfileName);
  minecraftNameText.textContent = `Minecraft: ${currentProfile?.minecraftNick || '—'}`;
  emailText.textContent = user.email || '';
  verificationText.textContent = user.emailVerified ? 'E-mail verificado ✓' : 'E-mail ainda não verificado';
  verificationText.classList.toggle('is-verified', user.emailVerified);
  nameInput.value = currentProfile?.nome || user.displayName || '';
  if(discordInput) discordInput.value = currentProfile?.discordId || '';
  const badges = document.getElementById('journey-badges');
  if(badges){
    const milestones = [['verified','E-mail verificado',user.emailVerified],['pickaxe','Nome no jogo',currentProfile?.minecraftNick],['favorite','Primeiro favorito',currentProfile?.favoritos?.length]];
    if(currentProfile?.presenteNatal2026 || readLocalJson('ec-gift-2026-'+user.uid,0)===1){
      milestones.push(['natal2026','Presente dourado · Natal 2026',true]);
    }
    document.getElementById('badge-info').textContent=milestones.filter(m=>m[2]).length+' de '+milestones.length+' emblemas · Selecione um item';
    badges.replaceChildren(...milestones.map(([icon,title,earned])=>{
      const item=document.createElement('button');
      item.type='button';
      item.className=earned?'earned':'locked';
      const sprite=document.createElement('i');
      sprite.className='game-icon game-icon--'+icon;
      if(icon==='natal2026')sprite.style.cssText='display:block;background:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAA8FBMVEX///8zATUwADQ0ATgzAjcyATVVDGx6LJJoDpIzATZrIn6rS9DKW/utKPqnGfs5AU9CCkjPbfpZCHrdi/uhGe6OFtJzBLsyADacJ9lCAV1HAmY3BTJWAYuUCPF2AceCAtp+AdRtArZlAatYAZVHAXdrKSm5mkzAsqHQrU7ImCSLUimFOBvbdAK3VQlEEDBuOzb82C/87pD8+9D85Gb/4SipX1j8xgH83kz5uwL4qAGWWkz7+LX81hxfAKTrlgD8zhDnhwDYZwDkewBzLCKRTkNNAImVThSeVA1MDRvupgXcqgk+AG795VH0mQCEMzjTXwBUMPX+AAAAAXRSTlMAQObYZgAAA+NJREFUWMPtlll3okgUgCNbMC7VKpAWFGQx0xLjYOzgEncTZ7I4/f//zdwqdgW0u1/mYb6cE8+5xf3qUitXV/9zTIHyOG3xGwpnBDTjcdriN9C56SzLXQM8zxfZo5Yiz+Om6xuWzREwTKkMVKpVLtkVzXDVagW3ldKqC0FfSjVPUEdJAaoHgi8oK7tIcaVSrVGrQH5VEKXbcCQpShIFCFYq0FwqcVQxY/xuyuVGo1b1EKNaGUb0g7VGo1y+yRhJIqjVyl9FQKiKXNMfLrYpgwBHRdyeI6jjMkUZAxmCwCkw60WlJUD9YRjGJ1cATzYB/0l42SLDh+ELBELbE/CS6AtoLBAlngjUtnBGoHV0ImiiugBPKjStYEELIRyU9Y6WKxAELAACAYI/EAh1yMdxXdMEoZ65nlmOkzRV1w3TBAXHXX8FRJXnOEg3TUPXVU3iuJy1zDC61ulokmFYCLoWK0C1bTAMalqGoWqAnruUaboFvXRUw2hZsi9oY4Fs4QZ4P71F5+9HmkHwHAa6ktoEEBgk1FGbZ7YzEUjkWU1HjB4KdFw9CFCmoOhzC+X6QL+hoBnGboMnT4YvQvGANI7QjGJK2HY8lEz37u4Pn2+YXs+OlPe9Xg9idz69/sPgSMAyfzrO8NFjCIy+f39qmWQHimbryXWdcYQzmXaZ+GpgqUF3Nho9e7nDETCez58WuoDnUdAXWBBnurS7A4qN9W+7Du77eeVGYAHefIKBBT6TyQT+rdf9TbyGDIFBJk/TDOPJnUQCIEMAxbsJAV4+MP0xgZc/zRCMXfdYQNYPCCakdE+xXK9TBcOhc4nAzRL41cWYmabqCczZNMZ6ve33N5vdkWCyPOZFtjzBq/WyTrDdAImVUKBte7//K0kXoRZBRt19gvv73W5HJ+9pvGD/TjJAIYOjppT7my0oyv6kAouAUDcehwKU25Q7mhqsk2NgI2QuFqZpImQvYyPQ3zwMUj5AsODtnWzEb+9vGBvJBkH+sN8CQJwteHc/nwmwk4CZZekqILVeZ9FegGn8LYF7kcD5DcHjELb7PCkwf+YVHofzgF8SPKYI1J8QjOFIOFPBcrnNETifn86pIDGNsBXzBeNI8JFSwfScYBQIXPflVDA9HPIF83AOMwXbXMEqKH+1IgJDAvRgDOA0PVdBICCnOxYQfAFkHy6tIBAs0gSbzYPyK4LJpYJwxmKCl8NhivPxgXr2FTIEBEg/K1iFN0goeE0KNtlH2vItfoGAwCTIH/9sA/r4SsgS9JeHVMFHQvDjR4aALSRvjz0c696XFdwL9yE7TMa3KsVcCJWeDzWcwALBb4yr/xL/Atj4hemV2OOfAAAAAElFTkSuQmCC) center/contain no-repeat;image-rendering:pixelated';
      sprite.setAttribute('aria-hidden','true');
      item.append(sprite);
      item.title=title+' — '+(earned?'Conquistado':'Pendente');
      item.setAttribute('aria-label',item.title);
      item.setAttribute('aria-pressed','false');
      item.onclick=()=>{
        for(const slot of badges.children) slot.setAttribute('aria-pressed',String(slot===item));
        document.getElementById('badge-info').textContent=item.title;
      };
      return item;
    }));
  }
  minecraftNameInput.value = currentProfile?.minecraftNick || '';
  renderAvatarChoice(currentProfile?.avatar);
  renderNavigationData();
  profileLoading.hidden = true;
  profileShell.hidden = false;
  if (profileDashboard) profileDashboard.hidden = false;
}

avatar?.addEventListener('error', () => {
  avatar.hidden = true;
  avatarFallback.hidden = false;
  avatarFallback.textContent = '🧙';
});

editAvatarButton?.addEventListener('click', () => {
  if (!auth?.currentUser) return;
  pendingAvatar = currentProfile?.avatar || { type: 'emoji', value: '🧙' };
  renderAvatarOptions();
  avatarDialog.showModal();
});

avatarCloseButton?.addEventListener('click', async () => {
  if (!auth?.currentUser) return;
  const avatarChoice = pendingAvatar || { type: 'emoji', value: '🧙' };
  avatarCloseButton.disabled = true;
  try {
    await updateDoc(doc(db, 'usuarios', auth.currentUser.uid), { avatar: avatarChoice });
    currentProfile.avatar = avatarChoice;
    renderAvatarChoice(avatarChoice);
    avatarDialog.close();
    window.dispatchEvent(new CustomEvent('ethercraft:profile-updated', { detail: currentProfile }));
    showMessage('Foto de perfil atualizada.', 'success');
  } catch (error) {
    showMessage(`Não foi possível salvar o avatar. (${error?.code || 'erro'})`, 'error');
  } finally {
    avatarCloseButton.disabled = false;
  }
});

if (!firebaseConfigured || !auth || !db) {
  profileLoading.hidden = true;
  showMessage('Não foi possível conectar ao Firebase/Firestore.', 'error');
} else {
  await authPersistenceReady;
  onAuthStateChanged(auth, async (user) => {
    stopXP?.(); stopIdentity?.();
    if (!user) {
      window.location.replace('login.html');
      return;
    }
    try {
      await reload(user);
      currentProfile = await ensureFirestoreProfile(auth.currentUser || user);
      if(currentProfile && auth.currentUser?.uid===user.uid) {renderUser(auth.currentUser); stopXP=watchXP(user.uid); stopIdentity=watchMinecraftIdentity(user.uid);}
    } catch (error) {
      profileLoading.hidden = true;
      showMessage(`Não foi possível carregar seu perfil no Firestore. (${error?.code || 'erro'})`, 'error');
    }
  });
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!auth?.currentUser || !db) return;
  clearMessage();
  const displayName = nameInput.value.trim();
  const minecraftName = minecraftNameInput.value.trim();
  const discordId = discordInput?.value.trim() ?? currentProfile.discordId ?? '';
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    await updateProfile(auth.currentUser, { displayName, photoURL: null });
    await updateDoc(doc(db, 'usuarios', auth.currentUser.uid), {
      nome: displayName,
      email: auth.currentUser.email || '',
      minecraftNick: minecraftName,
      discordId
    });
    currentProfile.nome = displayName;
    currentProfile.minecraftNick = minecraftName;
    currentProfile.discordId = discordId;
    await reload(auth.currentUser);
    renderUser(auth.currentUser);
    showMessage('Perfil atualizado no Firebase.', 'success');
  } catch (error) {
    showMessage(`Não foi possível atualizar o perfil. (${error?.code || 'erro desconhecido'})`, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

logoutButton?.addEventListener('click', async () => {
  if (!auth) return;
  try {
    localStorage.removeItem(ACTIVITY_KEY);
    await signOut(auth);
    window.location.replace('login.html');
  } catch (error) {
    showMessage(`Não foi possível sair da conta. (${error?.code || 'erro desconhecido'})`, 'error');
  }
});

window.addEventListener('ec-natal-premio',event=>{
  if(auth?.currentUser?.uid!==event.detail || !currentProfile)return;
  currentProfile.presenteNatal2026=true;
  renderUser(auth.currentUser);
});