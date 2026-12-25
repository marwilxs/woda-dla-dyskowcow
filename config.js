// Konfiguracja Firebase (konsola Firebase → ustawienia projektu → aplikacja webowa).
// Te wartości są publiczne z założenia: dostępu do danych pilnują reguły z pliku firestore.rules.
// null = brak bazy, aplikacja działa bez logowania.
export const firebaseConfig = {
  apiKey: 'AIzaSyCETIXBzXX4sT8YvbM2isHSuPP4qSF9GHI',
  authDomain: 'woda-dla-dyskowcow.firebaseapp.com',
  projectId: 'woda-dla-dyskowcow',
  storageBucket: 'woda-dla-dyskowcow.firebasestorage.app',
  messagingSenderId: '413562872327',
  appId: '1:413562872327:web:ed32ac7f717d7a881700a2',
};
// Identyfikator logowania Google tego projektu (Google Cloud → Clients). Adres strony musi być tam na liście „Authorized redirect URIs”.
export const googleClientId = '413562872327-jj9htbubbndiq4gg9bdav6fp4d9bs5e9.apps.googleusercontent.com';
