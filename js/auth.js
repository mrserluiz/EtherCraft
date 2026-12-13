import { auth, db, firebaseConfigured } from './firebase.js';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const guestPanel = document.getElementById('auth-guest-panel');
const accountPanel = document.getElementById('auth-account-panel');
const messageBox = document.getElementById('auth-message');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const forgotButton = document.getElementById('forgot-password');
const logoutButton = document.getElementById('logout-button');
const resendVerificationButton = document.getElementById('resend-verification');
const accountName = document.getElementById('account-name');
const accountEmail = document.getElementById('account-email');
const accountVerification = document.getElementById('account-verification');

window.EtherCraftAuth = window.EtherCraftAuth || { currentUser: null };

let authActionInProgress = false;

function showMessage(text, kind = 'info') {
  if (!messageBox) return;
  messageBox.textContent = text;
  messageBox.hidden = false;
  messageBox.classList.remove('is-error', 'is-success');
  if (kind === 'error') messageBox.classList.add('is-error');
  if (kind === 'success') messageBox.classList.add('is-success');
}

function clearMessage() {
  if (!messageBox) return;
  messageBox.hidden = true;
  messageBox.textContent = '';
  messageBox.classList.remove('is-error', 'is-success');
}

function setBusy(form, busy) {
  form?.querySelectorAll('button, input').forEach((element) => {
    element.disabled = busy;
  });
}

function switchTab(mode) {
  const loginMode = mode === 'login';
  loginForm.hidden = !loginMode;
  registerForm.hidden = loginMode;
  tabLogin.classList.toggle('is-active', loginMode);
  tabRegister.classList.toggle('is-active', !loginMode);
  tabLogin.setAttribute('aria-selected', String(loginMode));
  tabRegister.setAttribute('aria-selected', String(!loginMode));
  clearMessage();
}

function friendlyError(error) {
  const code = error?.code || '';
  const messages = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/invalid-email': 'Digite um e-mail válido.',
    'auth/email-already-in-use': 'Este e-mail já possui uma conta.',
    'auth/weak-password': 'A senha é muito fraca.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'auth/network-request-failed': 'Falha de conexão. Verifique sua internet.',
    'permission-denied': 'O Firebase recusou o acesso ao perfil. Confira as regras do Firestore.'
  };
  return messages[code] || `Não foi possível concluir a operação. (${code || 'erro desconhecido'})`;
}

async function readRole(user) {
  if (!db || !user) return 'player';
  try {
    const snap = await getDoc(doc(db, 'usuarios', user.uid));
    return snap.exists() ? (snap.data().role || 'player') : 'player';
  } catch (_) {
    return 'player';
  }
}

async function publishAuthState(user) {
  window.EtherCraftAuth.currentUser = user ? {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName || '',
    emailVerified: user.emailVerified,
    role: await readRole(user)
  } : null;

  window.dispatchEvent(new CustomEvent('ethercraft:auth-changed', {
    detail: window.EtherCraftAuth.currentUser
  }));
}

function renderUser(user) {
  const logged = Boolean(user);
  if (guestPanel) guestPanel.hidden = logged;
  if (accountPanel) accountPanel.hidden = !logged;
  if (!user) return;

  accountName.textContent = user.displayName || 'Jogador';
  accountEmail.textContent = user.email || '';
  accountVerification.textContent = user.emailVerified
    ? 'E-mail verificado ✓'
    : 'E-mail ainda não verificado';

  if (resendVerificationButton) {
    resendVerificationButton.hidden = user.emailVerified;
  }
}

function goToProfile() {
  window.location.href = new URLSearchParams(location.search).get('zio')==='guia' ? 'perfil.html?zio=guia' : 'perfil.html';
}

async function createFirestoreProfile(user, minecraftName, discordId) {
  if (!db || !user) return;

  await setDoc(doc(db, 'usuarios', user.uid), {
    nome: user.displayName || 'Jogador',
    ...(!user.providerData.some(p=>p.providerId==='google.com') ? {email:user.email || ''} : {}),
    minecraftNick: minecraftName || '',
    ...(discordId ? { discordId } : {}),
    avatar: { type: 'emoji', value: '🧙' },
    role: 'player',
    favoritos: [],
    recentes: [],
    criadoEm: serverTimestamp()
  });
}

if (!firebaseConfigured || !auth || !db) {
  showMessage('Firebase ainda não foi conectado completamente a esta página.', 'error');
} else {
  onAuthStateChanged(auth, async (user) => {
    if (user && user.providerData.some(p=>p.providerId==='google.com')) {
      if(authActionInProgress) return;
      return completeGoogle(user);
    }
    await publishAuthState(user);
    renderUser(user);
    if (user && !authActionInProgress) goToProfile();
  });
}

const googleButton=document.getElementById('google-login');
const setup=document.getElementById('google-setup');
async function completeGoogle(user) {
  try {
    const existing=await getDoc(doc(db,'usuarios',user.uid));
    if(auth.currentUser?.uid!==user.uid) return;
    if(existing.exists()) return goToProfile();
    guestPanel.hidden=true;
    accountPanel.hidden=true;
    setup.hidden=false;
    setup.elements.name.focus();
  } catch {
    await signOut(auth);
    showMessage('Não foi possível consultar seu perfil. Tente novamente.', 'error');
  }
}
googleButton?.addEventListener('click',async()=>{
  if(!auth || authActionInProgress) return;
  clearMessage();
  authActionInProgress=true;
  setBusy(guestPanel,true);
  try {
    const provider=new GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    const {user}=await signInWithPopup(auth,provider);
    await completeGoogle(user);
  } catch(error) {
    if(error.code!=='auth/popup-closed-by-user') showMessage(error.code==='auth/popup-blocked'?'Permita pop-ups para entrar com o Google.':friendlyError(error),'error');
  } finally {authActionInProgress=false;setBusy(guestPanel,false);}
});
setup?.addEventListener('submit',async event=>{
  event.preventDefault();
  const user=auth.currentUser, data=new FormData(setup);
  const name=data.get('name').trim(), nick=data.get('minecraftName').trim();
  if(!user || !name || !nick) return showMessage('Preencha os dois nomes.', 'error');
  setBusy(setup,true);
  try {
    if(!(await getDoc(doc(db,'usuarios',user.uid))).exists()){
      await updateProfile(user,{displayName:name,photoURL:null});
      await createFirestoreProfile(user,nick,data.get('discordId').trim());
    }
    goToProfile();
  } catch {showMessage('Não foi possível salvar seu perfil. Tente novamente.', 'error');}
  finally {setBusy(setup,false);}
});
document.getElementById('google-cancel')?.addEventListener('click',async()=>{
  await signOut(auth); setup.reset(); setup.hidden=true; guestPanel.hidden=false;
});

tabLogin?.addEventListener('click', () => switchTab('login'));
tabRegister?.addEventListener('click', () => switchTab('register'));

document.querySelectorAll('[data-password-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.passwordToggle);
    if (!target) return;
    const showing = target.type === 'text';
    target.type = showing ? 'password' : 'text';
    button.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
  });
});

loginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!auth) return;

  clearMessage();
  const data = new FormData(loginForm);
  const email = String(data.get('email') || '').trim();
  const password = String(data.get('password') || '');

  authActionInProgress = true;
  setBusy(loginForm, true);
  try {
    await signInWithEmailAndPassword(auth, email, password);
    loginForm.reset();
    goToProfile();
  } catch (error) {
    authActionInProgress = false;
    showMessage(friendlyError(error), 'error');
  } finally {
    setBusy(loginForm, false);
  }
});

registerForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!auth || !db) return;

  clearMessage();
  const data = new FormData(registerForm);
  const name = String(data.get('name') || '').trim();
  const minecraftName = String(data.get('minecraftName') || '').trim();
  const email = String(data.get('email') || '').trim();
  const password = String(data.get('password') || '');
  const confirmation = String(data.get('passwordConfirm') || '');

  if (password !== confirmation) {
    showMessage('As duas senhas precisam ser iguais.', 'error');
    return;
  }

  authActionInProgress = true;
  setBusy(registerForm, true);
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    if (name) await updateProfile(credential.user, { displayName: name, photoURL: null });
    await createFirestoreProfile(credential.user, minecraftName, String(data.get('discordId') || '').trim());
    await sendEmailVerification(credential.user);
    await credential.user.reload();
    await publishAuthState(auth.currentUser);
    renderUser(auth.currentUser);
    registerForm.reset();
    goToProfile();
  } catch (error) {
    authActionInProgress = false;
    showMessage(friendlyError(error), 'error');
  } finally {
    setBusy(registerForm, false);
  }
});

forgotButton?.addEventListener('click', async () => {
  if (!auth) return;
  const email = String(document.getElementById('login-email')?.value || '').trim();
  if (!email) {
    showMessage('Digite seu e-mail no campo de login antes de solicitar a recuperação.', 'error');
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage('Enviamos um e-mail para redefinir sua senha.', 'success');
  } catch (error) {
    showMessage(friendlyError(error), 'error');
  }
});

resendVerificationButton?.addEventListener('click', async () => {
  if (!auth?.currentUser) return;
  try {
    await sendEmailVerification(auth.currentUser);
    showMessage('Novo e-mail de verificação enviado.', 'success');
  } catch (error) {
    showMessage(friendlyError(error), 'error');
  }
});

logoutButton?.addEventListener('click', async () => {
  if (!auth) return;
  try {
    await signOut(auth);
    authActionInProgress = false;
    switchTab('login');
  } catch (error) {
    showMessage(friendlyError(error), 'error');
  }
});
