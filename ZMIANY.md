# Wersje

Każda opublikowana zmiana dostaje nowy numer: 1.1, 1.2 i tak dalej dla nowych funkcji, 1.0.1 dla samych poprawek, 2.0 dla dużej przebudowy.

## 3.4.3 (31 grudnia 2026)

- błędne dane zapisane przez inną osobę albo wczytane z pliku nie blokują już widoku akwarium
- zaostrzone reguły bazy dla osób zaproszonych (typy, daty i długości); działają po opublikowaniu w Firebase
- opis roli „Podgląd” mówi teraz, że ta osoba może odczytać dane i dziennik

## 3.4.2 (29 grudnia 2026)

- aktualizacja informacji o partnerach
- napis o ilości wody do podmiany na rysunku akwarium nie jest już przycięty przy płytkim zaznaczeniu

## 3.4.1 (27 grudnia 2026)

- „Uwagi na forum.pkmd.pl” na stronie głównej, w instrukcji i w stopce otwierają od razu wątek o aplikacji na forum

## 3.4 (27 grudnia 2026)

- wybór wyglądu na dole każdej strony: jak w systemie, jasny albo ciemny; pamięta go przeglądarka

## 3.3.1 (27 grudnia 2026)

- rysunek książki na stronie głównej ma już obie strony białe i obrysowane, a wiadro na sąsiednim rysunku ma wyraźne brzegi

## 3.3 (27 grudnia 2026)

- anonimowy licznik odwiedzin: ile przeglądarek otwiera aplikację danego dnia, bez ciasteczek i danych osobowych; wyniki widzi tylko administrator

## 3.2 (27 grudnia 2026)

- „Przywróć wcześniejszy stan” w zakładce Akwarium i w dzienniku: aplikacja pamięta stan sprzed każdej zmiany z ostatnich 30 dni, a przed przywróceniem pokazuje, co wróci i co zniknie
- przywrócenie też można cofnąć, a dane pierwotne i historia zmian zostają
- po usunięciu wpisu lub akwarium przez chwilę widać przycisk „Cofnij”; usunięte akwarium wraca razem z dziennikiem
- we wspólnym akwarium wcześniejszy stan przywraca tylko właściciel, także po zmianach domowników

## 3.1 (27 grudnia 2026)

- w Wiedzy są opisy wszystkich 15 testów Zoolek: co mówi wynik, zakres, próbka, czas i kolory skali, z przejściem do testu krok po kroku
- osobny wpis o tym, jak mierzyć dokładnie
- szukanie w Wiedzy rozumie „no3” i „nh4” wpisane zwykłymi cyframi

## 3.0.1 (27 grudnia 2026)

- test GH-KH pokazuje przy liczniku kropli zmianę barwy z wzorca w zestawie
- przy teście GH-KH na początku jest uwaga o pomijaniu KH przy pH poniżej 6, doszły też tempo kropli i błąd odczytu z ulotki
- symbol testu nie nachodzi już na jego nazwę

## 3.0 (27 grudnia 2026)

- nowy wygląd całej aplikacji: karty, ikony, nowe kolory jasne i ciemne, na telefonie menu z ikonami na dole
- ekran Dziś: żywe akwarium z tyloma dyskowcami, ile masz, i z linią, do której spuszczasz wodę; po zapisaniu podmiany widać, jak woda ubywa i wraca
- parametry na zegarach z zaznaczonym celem, przepis na wodę w rysunkach, bilans w kaflach
- ostrzeżenia mniej pilne pokazują tytuł, a wyjaśnienie po dotknięciu; pilne są od razu rozwinięte
- animacje i przejścia między ekranami; kto ma w systemie wyłączony ruch, ten ich nie zobaczy

## 2.8.3 (27 grudnia 2026)

- test NO₂ ma pola i kolory z prawdziwej skali z zestawu: 0, 0,025, 0,05, 0,1, 0,2, 0,5, 0,75, 1 i 1,5 mg/l
- wyniki NO₂ mają trzy miejsca po przecinku, więc 0,025 nie zamienia się w 0,03
- kółka na zdjęciu skali NO₂ uwzględniają zagięcie kartonika, za którym odstęp między polami jest większy
- poprawka: po wejściu prosto na stronę testu z linku nie znika już przycisk „Wpisz do pomiarów”

## 2.8.2 (27 grudnia 2026)

- test NO₃ ma pola i kolory z prawdziwej skali z zestawu: 0, 2, 5, 10, 20, 50, 100 i 150 mg/l
- przy teście NO₃ jest uwaga z ulotki: azotyny powyżej 0,5 mg/l mogą zawyżyć wynik

## 2.8.1 (27 grudnia 2026)

- test pH ma pola i kolory z prawdziwej skali z zestawu, razem ze skrajnymi: <4 i 9,5< oraz <6 i 8<
- skrajnego pola nie da się wpisać jako wyniku: aplikacja podpowiada drugi wskaźnik albo miernik

## 2.8 (27 grudnia 2026)

- testy Zoolek Aquatest krok po kroku: 15 testów z rysunkami, dawkami i czasami z kart producenta; wejście z zakładki Pomiary
- minutnik działa także po przejściu na inny ekran, a krople liczy się przyciskiem, wynik przelicza się sam
- odczyt koloru z aparatu albo z wczytanego zdjęcia: aplikacja porównuje wodę ze skalą widoczną na tym samym zdjęciu, podaje możliwy zakres i odmawia przy kolorowym świetle; zdjęcie zostaje na urządzeniu
- wynik trafia do formularza pomiaru, a zapisujesz go sam
- skala NH₃ jest w aplikacji z kolorami; przy NO₂, NO₃, PO₄, Fe, Mn i Cu liczby spod pól wpisuje się raz ze swojej skali

## 2.7 (27 grudnia 2026)

- „Filtr do Twojego zbiornika” w zakładce Akwarium: ocena obecnego filtra i filtry kubełkowe Aquael i Diversa dobrane do litrów, z obrotem wody i litrami wkładów
- „Od sponsorów PKMD” pod przepisem na wodę: Tropical Multimineral z dawką na przygotowywaną wodę i Zoolek Aqualkal, gdy sól daje za mało KH; żaden sponsor nie ma soli z wapniem i magnezem i aplikacja mówi to wprost
- przy kwaśnej wodzie z NH₃/NH₄ aplikacja odradza preparaty podnoszące KH i pH

## 2.6 (27 grudnia 2026)

- dane akwarium mają historię: pierwotne wartości zostają, a każda zmiana to nowy wpis z datą („Aktualizuj dane” w zakładce Akwarium, „Coś się zmieniło” na ekranie Dziś); pomyłkę można cofnąć
- obliczenia biorą dla każdego dnia te dane, które wtedy obowiązywały: porcję pokarmu, litry, wodę do podmian
- ryby: „Przybyło lub ubyło ryb”, a między pomiarami średnica rośnie szacunkowo
- po wymianie filtra (30 dni) i po dodaniu ryb (14 dni) aplikacja prosi o częstsze testy; wymianę innego sprzętu można zapisać w historii
- codziennie o 0:01 wartości są przeliczane na nowy dzień: rosną NH₃/NH₄, NO₂, NO₃ i przewodność, spada KH i pH; szacunki są podpisane „teraz około” i nie wyłączają ostrzeżeń z testów
- tabela „Dzień po dniu” w Pomiarach: testy i wartości przeliczone z ostatnich 14 dni

## 2.5.2 (27 grudnia 2026)

- pole „NH₄ (amon)” nazywa się teraz „NH₃/NH₄ (amoniak i amon)”, także w ostrzeżeniach, wykresach i raporcie; obliczenia i zapisane wyniki są bez zmian
- pod polami w Pomiarach i w pierwszym teście jest wyjaśnienie, że wynik testu z napisem NH₃ lub NH₄ wpisuje się wprost, a toksyczny NH₃ aplikacja liczy sama

## 2.5.1 (27 grudnia 2026)

- przewodność rośnie w aplikacji także między pomiarami; dotąd po pominiętej podmianie zostawała na poziomie ostatniego wyniku
- tempo wzrostu wynika z Twoich pomiarów i z ilości pokarmu, a na ekranie Dziś jest napisane, że to szacunek i od jakiego wyniku liczony
- ten sam wzrost uwzględniają prognoza, ostrzeżenia, przepis na wodę i raport

## 2.5 (26 grudnia 2026)

- nowe akwarium zakłada się w trzech krokach: zbiornik i ryby, skąd bierzesz wodę, pierwszy test; pola są puste, a na końcu od razu widać plan
- karta „Co dalej” na ekranie Dziś prowadzi nową osobę od testów do planu z jej własnych wyników i znika, gdy wszystko jest zrobione; akwaria założone wcześniej jej nie mają

## 2.4 (26 grudnia 2026)

- czytelniejsza prognoza na ekranie Dziś: nad wykresem jest wniosek (za ile dni osiągniesz cel z planem, a za ile przy dotychczasowych podmianach), zakres docelowy jest podpisany, pod wykresem jest objaśnienie linii
- wszystkie wykresy mają okrągłe liczby na osi

## 2.3.1 (26 grudnia 2026)

- aplikacja działa pod adresem https://discuswater.pkmd.pl; stary adres przekierowuje na nowy

## 2.3 (26 grudnia 2026)

- wybór języka na stronie głównej i w stopce: polski, angielski, turecki; przeglądarka zapamiętuje wybór
- przetłumaczona jest cała aplikacja: plan, przepisy, ostrzeżenia, raport, instrukcja z obrazkami i baza wiedzy
- link z językiem: `?lang=en`, `?lang=tr`

## 2.2 (26 grudnia 2026)

- lista akwariów dzieli się na „Moje” i „Udostępnione mi”
- przy cudzym akwarium na górze każdego ekranu jest żółty pasek z lokalizacją, imieniem i e-mailem właściciela; te same dane są w raporcie i w oknie zapisu podmiany
- przy tworzeniu kodu aplikacja uprzedza, że zaproszona osoba zobaczy imię i e-mail właściciela
- nazwę akwarium, lokalizację i jej nazwę zmienia tylko właściciel; tego samego pilnują nowe reguły bazy, które trzeba opublikować w konsoli
- nazwy lokalizacji jednego właściciela nie mogą się powtarzać, także z inną wielkością liter lub odstępami; akwaria z kopii trafiają do istniejącej lokalizacji o tej samej nazwie

## 2.1 (26 grudnia 2026)

- lokalizacja i zapraszanie osób są na górze zakładki Akwarium, a nie pod całym formularzem
- na ekranie Dziś widać lokalizację akwarium, kto ma dostęp i przycisk „Zaproś osobę”

## 2.0 (25 grudnia 2026)

- wspólne akwaria: kilka osób, każda na swoim koncie, opiekuje się tym samym zbiornikiem
- lokalizacje, na przykład Dom i Biuro; dotychczasowe akwaria są w lokalizacji „Dom”, a ich danych nikt nie przenosił
- zaproszenie jednorazowym kodem ważnym 7 dni, z prawem edycji albo podglądu
- raport stanu: obecne parametry, cele, ostrzeżenia, najbliższa podmiana i ostatnie wpisy, także do druku
- w dzienniku wspólnego akwarium widać, kto dodał wpis, a przy podmianie jest uwaga, gdy ktoś już ją dziś zapisał
- lista składników „To, co mam w domu” jest wspólna dla akwariów w lokalizacji
- nowe reguły bazy; bez ich opublikowania działa wszystko oprócz udostępniania

## 1.4 (25 grudnia 2026)

- przełącznik „Ogranicz glony” dla każdego akwarium: niższy cel NO₃, cel PO₄ i lista zadań w zakładce Dziś; wyłączony nie zmienia niczego w planie
- światło: godziny, siła i słońce z okna
- pomiar PO₄; przy włączonym przełączniku dwa testy wpływają na plan podmian
- cotygodniowa ocena glonów z radą zależną od ich rodzaju oraz przypomnienie o resztkach
- przy NH₄, NO₂ i kwaśnej wodzie bez testu NH₄ cele dla glonów nie wpływają na plan
- wpis o glonach w bazie wiedzy i rozdział w instrukcji

## 1.3.2 (25 grudnia 2026)

- objaśnienia w zakładce Woda: skąd wziąć mnożnik miernika, czym jest chloramina i jak ją sprawdzić

## 1.3.1 (25 grudnia 2026)

- po publikacji nowej wersji przeglądarka nie łączy już jej z plikami starej

## 1.3 (25 grudnia 2026)

- przycisk w stopce sprawdza, czy jest nowa wersja, i ją wczytuje

## 1.2 (25 grudnia 2026)

- wybór gotowego akwarium z oferty Diversy i Aquaela oraz starszych modeli narożnych (delta, trio)
- kształt zbiornika: prostokątny, narożny, z wygiętą szybą i inny; od niego zależą litry i parowanie

## 1.1.2 (25 grudnia 2026)

- gdy woda jest kwaśna, a NH₄ nie jest zmierzone albo jest powyżej zera, przepis ze składników nie zawiera sody

## 1.1.1 (25 grudnia 2026)

- przy zapisie podmiany są dwa osobne pola: przewodność w akwarium po podmianie i przewodność nowej wody
- wynik po podmianie od razu staje się aktualną przewodnością w planie, na wykresie i w ostrzeżeniach
- podpowiedź, gdy wynik z akwarium trafi w pole nowej wody

## 1.1 (25 grudnia 2026)

- „To, co mam w domu”: zaznaczasz składniki, a aplikacja mówi, czy da się z nich zrobić wodę, ile dolać kranówki albo co dokupić
- ocena produktów z kuchni: co się nada, a co nie
- mrożonki w prostokątnych kostkach
- trzy pokarmy Tropical na liście pokarmów
- „Co może się przydać”: produkty sponsorów PKMD dobrane do akwarium
- loga sponsorów i partnerów PKMD w stopce

## 1.0 (25 grudnia 2026)

Pierwsza numerowana wersja.

- plan podmian z obsady akwarium albo z testów NO₃
- przepis na wodę z RO: sól mineralna, kranówka, odpad z RO, czyste związki
- dziennik pomiarów, podmian, dolewek i czyszczenia, wykresy i ostrzeżenia
- baza wiedzy ze źródłami
- wiele akwariów z własnymi nazwami
- logowanie kontem Google albo e-mailem i hasłem, praca bez konta
- strona główna, instrukcja obsługi, linki do pkmd.pl i forum.pkmd.pl
