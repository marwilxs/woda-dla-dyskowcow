// Logowanie Google i dane w Firestore: akwaria/<id użytkownika>/zbiorniki oraz /wpisy.
import { firebaseConfig, googleClientId } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, OAuthProvider, signInWithPopup, signInWithCredential, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, limit, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';

// Własna nazwa aplikacji oddziela logowanie od innych aplikacji pod tym samym adresem github.io.
const app = initializeApp(firebaseConfig, 'woda');
const auth = getAuth(app); auth.languageCode = 'pl';
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
const poczekaj = ms => new Promise(ok => setTimeout(() => ok('czeka'), ms));

// Bez internetu Firestore odkłada zapis i wysyła go później, więc nie blokujemy ekranu.
let poBledzie = () => {};
const zapis = p => { let minelo = false; p.catch(e => { if (minelo) poBledzie(e); }); return Promise.race([p, poczekaj(2500).then(() => { minelo = true; })]); };

const kolekcja = (uid, nazwa) => {
  const k = collection(fs, 'akwaria', uid, nazwa);
  const sluchaj = q => (dalej, blad) => onSnapshot(q, { includeMetadataChanges: true }, dalej, blad);
  return {
    doc: id => ({ set: d => zapis(setDoc(doc(k, id), d)), update: d => zapis(updateDoc(doc(k, id), d)), delete: () => zapis(deleteDoc(doc(k, id))) }),
    onSnapshot: sluchaj(k),
    orderBy: (pole, kier) => ({ limit: n => ({ onSnapshot: sluchaj(query(k, orderBy(pole, kier), limit(n))) }) }),
  };
};

export const naBlad = f => { poBledzie = f; };
export const naKonto = f => onAuthStateChanged(auth, u => f(u && !u.isAnonymous ? { nazwa: u.email || u.displayName || 'konto Google', zb: kolekcja(u.uid, 'zbiorniki'), wp: kolekcja(u.uid, 'wpisy') } : null));

// Aplikacja otwarta z ikony na ekranie telefonu nie dostaje odpowiedzi z okna logowania Firebase
// („missing initial state”), więc tam cała strona przechodzi do Google i wraca z tokenem w adresie.
const KLUCZ = 'dyskowce-logowanie', zIkony = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const losowy = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
const skrot = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function przejdzDoGoogle() {
  const nonce = losowy(), state = losowy();
  localStorage.setItem(KLUCZ, JSON.stringify({ nonce, state, t: Date.now() }));
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: googleClientId, redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'id_token', scope: 'openid email profile', nonce: await skrot(nonce), state, prompt: 'select_account' }));
}
// Po powrocie z Google. Zwraca true, gdy zalogowano; zwykłe wejście na stronę i rezygnacja dają false.
export async function dokonczLogowanie() {
  const p = new URLSearchParams(location.hash.slice(1)); if (!p.has('state') || !(p.has('id_token') || p.has('error'))) return false;
  history.replaceState(null, '', location.pathname);
  let z = null; try { z = JSON.parse(localStorage.getItem(KLUCZ)); } catch {} localStorage.removeItem(KLUCZ);
  if (p.get('error') === 'access_denied') return false;
  if (!p.has('id_token') || z?.state !== p.get('state') || Date.now() - z.t > 36e5) throw new Error('logowanie: ' + (p.get('error') || 'nieaktualna odpowiedź'));
  await signInWithCredential(auth, new OAuthProvider('google.com').credential({ idToken: p.get('id_token'), rawNonce: z.nonce }));
  return true;
}
export const zaloguj = () => { if (zIkony()) return przejdzDoGoogle(); const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, g); };
// Konto z adresem e-mail i hasłem. Hasło trafia tylko do Firebase, aplikacja go nie zapisuje.
export const zalogujMailem = (mail, haslo) => signInWithEmailAndPassword(auth, mail, haslo);
export async function zalozKonto(mail, haslo) { const { user } = await createUserWithEmailAndPassword(auth, mail, haslo); await sendEmailVerification(user).catch(() => {}); }
export const przypomnijHaslo = mail => sendPasswordResetEmail(auth, mail);
// Zwraca false, gdy są niewysłane zapisy. Po wylogowaniu usuwa kopię danych z tego urządzenia.
export async function wyloguj() {
  if ((await Promise.race([waitForPendingWrites(fs), poczekaj(4000)])) === 'czeka') return false;
  await signOut(auth); await terminate(fs); await clearIndexedDbPersistence(fs).catch(() => {});
  return true;
}
