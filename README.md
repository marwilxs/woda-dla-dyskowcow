# Woda dla dyskowców

Adres: https://discuswater.pkmd.pl (GitHub Pages z gałęzi `main`, rekord `discuswater CNAME marwilxs.github.io` w DNS pkmd.pl)

Aplikacja w przeglądarce dla akwariów z dyskowcami: kalkulator podmian wody, dziennik pomiarów i baza wiedzy ze źródłami.

- plan podmian z testów NO₃, a przed testami z wartości startowych
- przepis na wodę z RO: sól mineralna, kranówka, odpad z RO albo czyste związki
- białko i azot liczone z rodzaju pokarmu
- dolewka i parowanie, prognoza KH, toksyczny NH₃ z pH i temperatury
- historia danych akwarium: wartości pierwotne i zmiany z datą, codzienne przeliczenie o 0:01
- przywracanie stanu sprzed dowolnej zmiany z ostatnich 30 dni
- lista pomiarów do zrobienia i ostrzeżenia
- lokalizacje i wspólne akwaria: zaproszenia kodem, edycja albo podgląd raportu
- przełącznik „Ogranicz glony”: światło, fosforany, niższy cel azotanów i dziennik glonów
- testy Zoolek Aquatest krok po kroku: rysunki, minutnik, licznik kropli i odczyt koloru ze zdjęcia
- trzy języki: polski, angielski i turecki

Uwagi i dyskusja: [wątek o aplikacji na forum.pkmd.pl](https://forum.pkmd.pl/d/12728-woda-dla-dyskowcow-bezplatna-aplikacja-do-podmian-i-przygotowania-wody). Logo PKMD należy do [Polskiego Klubu Miłośników Dyskowców](https://pkmd.pl/).

## Uruchomienie

Otwórz `index.html` w przeglądarce. Nie ma instalacji ani kroku budowania. Na serwerze (np. GitHub Pages) wystarczy wgrać wszystkie pliki.

Bez logowania dane zapisują się tylko w danej przeglądarce. Po zalogowaniu kontem Google albo e-mailem i hasłem są w Firebase i widać je na każdym urządzeniu. Każdy użytkownik ma dostęp do własnych akwariów i do tych, do których zaprosił go właściciel. Właściciel projektu Firebase widzi wszystkie dane w konsoli.

## Baza danych

1. W [konsoli Firebase](https://console.firebase.google.com) załóż projekt, włącz logowanie Google oraz Email/Password i utwórz bazę Firestore.
2. Wklej zawartość `firestore.rules` w zakładce Rules i opublikuj. Powtórz to po każdej zmianie tego pliku.
3. Dodaj aplikację webową i wpisz jej konfigurację do `config.js`. Te wartości są publiczne, danych pilnują reguły.
4. Dodaj adres strony do dozwolonych domen logowania w Firebase oraz do „Authorized redirect URIs” klienta w Google Cloud.

| Ścieżka | Co zawiera |
| --- | --- |
| `akwaria/{właściciel}/zbiorniki` | akwaria; pola `lok` i `lokN` to lokalizacja, bez nich „Dom”; `hist` to historia danych: `pierw` = wartości pierwotne, reszta to zmiany z datą |
| `akwaria/{właściciel}/wpisy` | pomiary, podmiany i serwis; `aq` wskazuje akwarium, `kto` autora |
| `akwaria/{właściciel}/zmiany` | stany sprzed zmian z 30 dni: `co` się działo, `przed` = poprzednie wartości jako JSON |
| `akwaria/{właściciel}/osoby/{osoba}` | uprawnienia zaproszonej osoby: `lok` (role), `akw` (może oglądać), `edy` (może zapisywać) |
| `akwaria/{osoba}/dostepy/{właściciel}` | czyje akwaria ta osoba widzi |
| `zaproszenia/{kod}` | jednorazowe kody |
| `licznik/{dzień}` | anonimowy licznik: `n` = przeglądarki danego dnia, `nowe` = z tego otwarte pierwszy raz |
| `wlasciciele/{id konta}` | kto widzi licznik; dokument (może być pusty) dodaje się ręcznie w konsoli |

Wspólne akwaria nie są kopiowane, zawsze leżą u właściciela.

## Języki

Teksty w kodzie są po polsku i przechodzą przez ``tl`...` ``. Po dodaniu lub zmianie tekstu dopisz go w `jezyk-en.js` i `jezyk-tr.js`; komplet sprawdza `node test.js`. Nowy język: dopisz go w `LISTA` w `jezyk.js`, dodaj `jezyk-<kod>.js` i obrazy `obraz-*-<kod>.webp`.

## Pliki

| Plik | Co zawiera |
| --- | --- |
| `silnik.js` | wzory, profile i progi, bez dostępu do strony |
| `jezyk.js` | wybór języka i tłumaczenie; źródłem jest polski tekst w kodzie |
| `jezyk-en.js`, `jezyk-tr.js` | słowniki |
| `klucze.js` | `node klucze.js en` wypisuje teksty bez tłumaczenia |
| `baza.js` | baza wiedzy ze źródłami |
| `akwaria.js` | gotowe zbiorniki Diversa i Aquael |
| `sponsorzy.js` | sponsorzy i partnerzy PKMD, dobór ich produktów |
| `logo-*.webp` | loga ze strony pkmd.pl |
| `testy.js` | testy Zooleka: kroki z kart producenta, skale, porównanie kolorów, opisy do Wiedzy |
| `testy-ekran.js` | ekran testów (`#testy`), zdjęcie i znaczniki; zdjęcie nie opuszcza urządzenia |
| `cofanie.js` | co zapisać, żeby wrócić do wcześniejszego stanu; bez dostępu do strony |
| `app.js` | ekran, formularze, wykresy i zapis |
| `chmura.js` | logowanie i zapis w Firestore |
| `config.js` | konfiguracja Firebase, `null` wyłącza logowanie |
| `firestore.rules` | reguły dostępu do bazy |
| `index.html` | układ i rysunki strony głównej |
| `styl.css` | wygląd: kolory, karty, animacje |
| `grafika.js` | ikony, akwarium z rybami, zegary parametrów, naczynia w przepisie |
| `obraz-*.webp` | zrzuty ekranu do instrukcji |
| `ZMIANY.md` | lista wersji; ten sam numer jest w stopce `index.html` i w adresach skryptów (`?v=`) |
| `test.js` | testy wzorów: `node test.js` |

## Zastrzeżenie

Profile, harmonogram i część progów to propozycje, a nie normy. W kodzie są oznaczone słowem „propozycja”.
