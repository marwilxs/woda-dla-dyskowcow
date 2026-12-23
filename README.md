# Woda dla dyskowców

Aplikacja w przeglądarce dla akwariów z dyskowcami: kalkulator podmian wody, dziennik pomiarów i baza wiedzy ze źródłami.

- plan podmian z testów NO₃, a przed testami z wartości startowych
- przepis na wodę z RO: sól mineralna, kranówka, odpad z RO albo czyste związki
- białko i azot liczone z rodzaju pokarmu
- dolewka i parowanie, prognoza KH, toksyczny NH₃ z pH i temperatury
- lista pomiarów do zrobienia i ostrzeżenia

## Uruchomienie

Otwórz `index.html` w przeglądarce. Nie ma instalacji ani kroku budowania. Na serwerze (np. GitHub Pages) wystarczy wgrać wszystkie pliki.

Poza Claude dane zapisują się tylko w danej przeglądarce i nie przechodzą między urządzeniami. Kopię zapisuje się i wczytuje w zakładce Akwarium.

## Pliki

| Plik | Co zawiera |
| --- | --- |
| `silnik.js` | wzory, profile i progi, bez dostępu do strony |
| `baza.js` | baza wiedzy ze źródłami |
| `app.js` | ekran, formularze, wykresy i zapis |
| `index.html` | układ i style |
| `test.js` | testy wzorów: `node test.js` |

## Zastrzeżenie

Profile, harmonogram i część progów to propozycje, a nie normy. W kodzie są oznaczone słowem „propozycja”.
