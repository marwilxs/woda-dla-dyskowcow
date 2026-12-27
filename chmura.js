// Logowanie Google i dane w Firestore: akwaria/<id właściciela>/zbiorniki oraz /wpisy.
// Wspólne akwaria: /osoby (kto ma dostęp), /dostepy (czyje akwaria widzę) i zaproszenia/<kod>. Pilnuje tego firestore.rules.
import { firebaseConfig, googleClientId } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, OAuthProvider, signInWithPopup, signInWithCredential, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, orderBy, limit, getDoc, getDocFromServer, getDocs, increment, writeBatch, Timestamp, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';

// Własna nazwa aplikacji oddziela logowanie od innych aplikacji pod tym samym adresem.
const app = initializeApp(firebaseConfig, 'woda');
const auth = getAuth(app); auth.languageCode = Jezyk.kod;
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
const poczekaj = ms => new Promise(ok => setTimeout(() => ok('czeka'), ms));

// Bez internetu Firestore odkłada zapis i wysyła go później, więc nie blokujemy ekranu.
let poBledzie = () => {};
const zapis = p => { let minelo = false; p.catch(e => { if (minelo) poBledzie(e); }); return Promise.race([p, poczekaj(2500).then(() => { minelo = true; })]); };

const kolekcja = (uid, nazwa) => {
  const k = collection(fs, 'akwaria', uid, nazwa);
  const sluchaj = q => (dalej, blad) => onSnapshot(q, { includeMetadataChanges: true }, dalej, blad);
  return {
    doc: id => ({ set: d => zapis(setDoc(doc(k, id), d)), update: d => zapis(updateDoc(doc(k, id), d)), delete: () => zapis(deleteDoc(doc(k, id))), onSnapshot: sluchaj(doc(k, id)) }),
    gdzie: (pole, v) => ({ onSnapshot: sluchaj(query(k, where(pole, '==', v))) }),
    onSnapshot: sluchaj(k),
    orderBy: (pole, kier) => ({ limit: n => ({ onSnapshot: sluchaj(query(k, orderBy(pole, kier), limit(n))) }) }),
  };
};

export const naBlad = f => { poBledzie = f; };
export const naKonto = f => onAuthStateChanged(auth, u => f(u && !u.isAnonymous ? { uid: u.uid, imie: (u.displayName || '').split(' ')[0], mail: u.email || '', nazwa: u.email || u.displayName || 'konto Google', zb: kolekcja(u.uid, 'zbiorniki'), wp: kolekcja(u.uid, 'wpisy'), osoby: kolekcja(u.uid, 'osoby'), dostepy: kolekcja(u.uid, 'dostepy') } : null));

// ── Wspólne akwaria ─────────────────────────────────────────
export const cudze = wl => ({ zb: kolekcja(wl, 'zbiorniki'), wp: kolekcja(wl, 'wpisy'), osoby: kolekcja(wl, 'osoby') });
const zaproszenie = kod => doc(fs, 'zaproszenia', kod);
export const sluchajZaproszen = (dalej, blad) => onSnapshot(query(collection(fs, 'zaproszenia'), where('wl', '==', auth.currentUser.uid)), s => dalej(s.docs.map(d => ({ ...d.data(), kod: d.id, do: d.data().do.toMillis() }))), blad);
const ZNAKI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 znaki bez mylących 0, O, 1, I
// Kod jest jednorazowy i ważny 7 dni. Czeka na serwer, bo bez internetu nikt by go nie użył.
export async function zapros(z) {
  const kod = [...crypto.getRandomValues(new Uint8Array(8))].map(b => ZNAKI[b % 32]).join('');
  const p = setDoc(zaproszenie(kod), { ...z, wl: auth.currentUser.uid, do: Timestamp.fromMillis(Date.now() + 7 * 864e5) });
  if ((await Promise.race([p, poczekaj(9000)])) === 'czeka') { p.then(() => deleteDoc(zaproszenie(kod))).catch(() => {}); throw new Error('offline'); }
  return kod;
}
export const usunZaproszenie = kod => zapis(deleteDoc(zaproszenie(kod)));
// Zwraca id właściciela. Błędy z polem powod: brak, wlasny, zuzyty, stary, mam.
export async function dolacz(kod, nazwa) {
  const u = auth.currentUser, zle = powod => { throw Object.assign(new Error(powod), { powod }); };
  if (!kod) zle('brak');
  const s = await getDocFromServer(zaproszenie(kod)); if (!s.exists()) zle('brak');
  const z = s.data(); if (z.wl === u.uid) zle('wlasny'); if (z.uzyl) zle('zuzyty'); if (z.do.toMillis() < Date.now()) zle('stary');
  const moj = doc(fs, 'akwaria', z.wl, 'osoby', u.uid), byl = (await getDocFromServer(moj)).data(); if (byl && z.lok in byl.lok) zle('mam');
  const razem = k => [...new Set([...(byl?.[k] || []), ...z[k]])], b = writeBatch(fs);
  b.set(moj, { kod, nazwa, mail: u.email, wlN: z.wlN, lok: { ...byl?.lok, [z.lok]: z.rola }, akw: razem('akw'), edy: razem('edy'), utw: Date.now() });
  b.update(zaproszenie(kod), { uzyl: u.uid });
  b.set(doc(fs, 'akwaria', u.uid, 'dostepy', z.wl), { utw: Date.now(), ...(z.wlMail ? { wlMail: z.wlMail } : {}) }, { merge: true });
  await b.commit(); return z.wl;
}

// ── Stany sprzed zmian ──────────────────────────────────────
// Zapis nie blokuje zmiany i nie zgłasza błędu: dopóki reguły tej kolekcji nie są opublikowane, po prostu nic nie zapamięta.
const zmianyK = wl => collection(fs, 'akwaria', wl, 'zmiany');
export const zapamietaj = (wl, { id, przed, ...e }) => { setDoc(doc(zmianyK(wl), id), { ...e, przed: JSON.stringify(przed) }).catch(x => console.warn('zmiany', x?.code)); };
export const zapomnij = (wl, id) => { deleteDoc(doc(zmianyK(wl), id)).catch(() => {}); };
const odczytane = d => { try { return { ...d.data(), id: d.id, przed: JSON.parse(d.data().przed) }; } catch { return null; } };
export const zmiany = async (wl, od) => (await getDocs(query(zmianyK(wl), where('t', '>', od), orderBy('t', 'desc'), limit(1000)))).docs.map(odczytane).filter(Boolean);
export const sprzatnij = async (wl, przedT) => { try { const s = await getDocs(query(zmianyK(wl), where('t', '<', przedT), limit(400))); if (s.empty) return; const b = writeBatch(fs); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); } catch {} };
// Kilka zapisów naraz: [kolekcja, id, dane albo null, 'update'?]. Do 400 wchodzi wszystko albo nic.
export const razem = (wl, lista) => {
  const p = []; for (let i = 0; i < lista.length; i += 400) { const b = writeBatch(fs); for (const [k, id, d, jak] of lista.slice(i, i + 400)) { const r = doc(fs, 'akwaria', wl, k, id); d === null ? b.delete(r) : jak === 'update' ? b.update(r, d) : b.set(r, d); } p.push(b.commit()); }
  return zapis(Promise.all(p));
};

// ── Licznik odwiedzin ───────────────────────────────────────
// Same liczby w licznik/<dzień>, bez identyfikatora osoby, konta ani urządzenia.
export const policz = (dzien, nowa) => setDoc(doc(fs, 'licznik', dzien), { n: increment(1), nowe: increment(nowa ? 1 : 0) }, { merge: true });
export const wlasciciel = uid => getDoc(doc(fs, 'wlasciciele', uid)).then(s => s.exists(), () => false);
export const odwiedziny = async () => Object.fromEntries((await getDocs(collection(fs, 'licznik'))).docs.map(d => [d.id, d.data()]));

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
