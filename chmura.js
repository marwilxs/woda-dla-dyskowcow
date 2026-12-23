// Logowanie Google i dane w Firestore: akwaria/<id użytkownika>/zbiorniki oraz /wpisy.
import { firebaseConfig } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, limit, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';

// Własna nazwa aplikacji oddziela logowanie od innych aplikacji pod tym samym adresem github.io.
const app = initializeApp(firebaseConfig, 'woda');
const auth = getAuth(app);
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
export const zaloguj = () => { const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, g); };
// Zwraca false, gdy są niewysłane zapisy. Po wylogowaniu usuwa kopię danych z tego urządzenia.
export async function wyloguj() {
  if ((await Promise.race([waitForPendingWrites(fs), poczekaj(4000)])) === 'czeka') return false;
  await signOut(auth); await terminate(fs); await clearIndexedDbPersistence(fs).catch(() => {});
  return true;
}
