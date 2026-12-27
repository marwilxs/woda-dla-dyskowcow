// Testy Zoolek Aquatest: kroki z instrukcji producenta oraz odczyt koloru ze zdjęcia. Bez dostępu do strony, sprawdza to test.js.
// Źródło kroków: karty na https://zoolek.pl/biblioteka/, sprawdzone 27.12.2026. Skale NH₃, NO₂, NO₃ i pH pochodzą ze zdjęć skal z zestawów.
if (typeof Jezyk === 'undefined') Object.assign(globalThis, { Jezyk: require('./jezyk.js') }, { tl: require('./jezyk.js').tl }); // testy w Node
const Testy = (() => {
  const PDF = 'https://zoolek.pl/wp-content/uploads/2021/';
  const co = (od, doo, krok) => Array.from({ length: Math.round((doo - od) / krok) + 1 }, (_, i) => Math.round((od + i * krok) * 100) / 100);
  const PLUCZ = ['plucz'], CIEMNA = tl('barwa zmieni się z różowej na niebieską, jak na wzorcu');
  const KOMP = tl('Ustaw obie otwarte fiolki w statywie: próbkę z odczynnikiem nad białym polem, samą wodę nad kolorowym. Przesuwaj, aż barwy się zrównają.');
  const GORA = tl('Trzymaj otwartą fiolkę około 2 cm nad białym papierem skali, patrz z góry w świetle dziennym i porównaj z polami.');
  const LUG = tl('Odczynnik 1 zawiera wodorotlenek sodu. Chroń oczy i skórę.');
  // kroki: ['woda', ml], ['krople', ile, odczynnik], ['proszek', odczynnik], ['czekaj', sekundy, ...], ['licz', odczynnik, do kiedy, licznik, barwy wzorca], ['czytaj', opis], ['opis', tekst]
  // uklad: położenie pól między pierwszym (0) a ostatnim (1), gdy odstępy na wydruku nie są równe.
  // skala: wartości pól; skraj: napisy na pierwszym i ostatnim polu, gdy znaczą „poniżej” i „powyżej”; bez skali użytkownik przepisuje liczby ze swojej skali. pewna = potwierdzona zdjęciem skali. k = pole w pomiarach.
  const LISTA = [
    { id: 'nh3', znak: 'NH₃', n: tl('Amoniak i amon'), k: 'nh4', j: 'mg/l', zakres: '0–10', grupa: 0, pdf: '01/1050_aquatest_NH3',
      skala: [0, 1, 2, 3, 5, 7, 10], pewna: true, barwy: ['#e6e35a', '#a5df88', '#a4e3b9', '#8fdfc0', '#84dfca', '#1a8f92', '#0d5870'],
      kroki: [PLUCZ, ['woda', 5], ['krople', 10, 1], ['krople', 7, 2], ['krople', 7, 3], ['czekaj', 300, 900], ['czytaj', tl('Patrz przez fiolkę w świetle dziennym i porównaj wodę z polami skali.')]],
      uw: tl('Pięć minut wystarcza tylko powyżej 25°C, w chłodniejszym pokoju odczekaj 15 minut. Test pokazuje sumę NH₃ i NH₄, a toksyczny NH₃ aplikacja policzy z pH i temperatury.') },
    { id: 'no2', znak: 'NO₂', n: tl('Azotyny'), k: 'no2', j: 'mg/l', zakres: '0–1,5', grupa: 0, pdf: '01/1030_aquatest_NO2', gora: true,
      skala: [0, .025, .05, .1, .2, .5, .75, 1, 1.5], pewna: true, uklad: [0, .122, .243, .363, .482, .637, .757, .878, 1], barwy: ['#fbe864', '#f8c575', '#f4a87c', '#f38d83', '#f77087', '#f55482', '#f43383', '#e50085', '#d6007d'],
      kroki: [PLUCZ, ['woda', 5], ['krople', 7, 1], ['czekaj', 15], ['krople', 7, 2], ['czekaj', 300], ['czytaj', GORA]],
      uw: tl('Odczynniki mają mieć temperaturę pokojową. Według producenta powyżej 0,3 mg/l trzeba wymienić znaczną część wody.') },
    { id: 'no3', znak: 'NO₃', n: tl('Azotany'), k: 'no3', j: 'mg/l', zakres: '0–150', grupa: 0, pdf: '01/1040_aquatest_NO3', gora: true,
      skala: [0, 2, 5, 10, 20, 50, 100, 150], pewna: true, barwy: ['#f3d869', '#ffac3f', '#ff7e59', '#fc5a60', '#f7004b', '#d90050', '#aa004c', '#76003d'],
      kroki: [PLUCZ, ['woda', 10], ['krople', 7, 1], ['czekaj', 15], ['proszek', 2], ['czekaj', 60, null, tl('Wytrząsaj energicznie przez minutę.')], ['krople', 7, 3], ['czekaj', 300], ['czytaj', GORA]],
      uw: tl('Wytrząsaj przez całą minutę. Azotyny NO₂ powyżej 0,5 mg/l mogą zawyżyć wynik. Do 40 mg/l producent uznaje wynik za nieszkodliwy dla ryb, ale plan dla dyskowców liczy się z niższym celem.') },
    { id: 'ph', znak: 'pH', n: tl('Odczyn, dwa zakresy'), k: 'ph', j: '', zakres: '4,5–9,0', grupa: 0, pdf: '01/1020_aquatest_PHx2', koniec: '_instrukcja_uzytk_min.pdf', gora: true, wpolu: true,
      skale: [[tl('Szeroki, 4,5–9,0'), co(4, 9.5, .5), ['#ff5b81', '#ff9189', '#ffbc7b', '#ffd00b', '#ffdb00', '#fdee00', '#c1e25d', '#91d9a9', '#5fd6f7', '#66b7ff', '#9d7fdb', '#bd44b9'], ['<4', '9,5<']], [tl('Dokładny, 6,0–8,0'), co(5.8, 8, .2), ['#ffd300', '#ffee00', '#ffec00', '#f2ec2c', '#e4ed6c', '#cce799', '#b1e5b7', '#8bded4', '#63d6f1', '#02c9ff', '#00b1ff', '#0096f4'], ['<6', '8<']]],
      kroki: [PLUCZ, ['woda', 5], ['krople', 3, tl('z wybranym wskaźnikiem')], ['czytaj', tl('Porównaj w świetle dziennym z paskiem skali dla tego samego wskaźnika.')]],
      uw: tl('Zacznij od zakresu szerokiego. Dokładny ma sens tylko między 6,0 a 8,0, a przy niższym pH pokaże tylko pole <6.') },
    { id: 'ghkh', znak: 'GH-KH', n: tl('Twardość ogólna i węglanowa'), j: '°n', zakres: tl('1 kropla = 1°'), grupa: 0, pdf: '01/1010_aquatest_KH_GH',
      przed: tl('Przy pH poniżej 6 pomiń KH, bo wynik zawsze będzie bliski zera. Zmierz samo GH.'),
      kroki: [PLUCZ, ['woda', 5], ['licz', 'KH', tl('barwa zmieni się z niebieskofioletowej na żółtozieloną'), 'a', ['#a7b9e8', '#94aae4', '#baccb7', '#f1dea3', '#ecd143']], ['opis', tl('Umyj fiolkę i nabierz nową próbkę. Drugi pomiar rób odczynnikiem GH: krople co 3–4 sekundy, a blisko zmiany barwy co około 6 sekund.')], ['licz', 'GH', tl('barwa zmieni się z różowej na zielonkawą'), 'b', ['#eaaab8', '#e0646f', '#b8a899', '#b8ccb1', '#8bb877']]],
      licz: { a: 'KH', b: 'GH' }, proba: true, wynik: (l, m) => [['kh', 'KH', l.a * m, '°n'], ['gh', 'GH', l.b * m, '°n']],
      uw: tl('Woda i odczynniki mają mieć temperaturę pokojową. Liczą się tylko pełne krople, bez pęcherzyków. Błąd odczytu to ±1°, a najdokładniej wychodzi przy 5–20 kroplach. Odczynnik GH jest palny.') },
    { id: 'po4', znak: 'PO₄', n: tl('Fosforany'), k: 'po4', j: 'mg/l', zakres: '0–5', grupa: 0, pdf: '01/1060_aquatest_PO4', komp: true,
      kroki: [PLUCZ, ['woda', 10, 2], ['krople', 10, 1], ['proszek', 2], ['czekaj', 600], ['czytaj', KOMP]],
      uw: tl('Nie myj fiolek detergentem, bo może zawierać fosforany. Odczynnik 1 zawiera kwas siarkowy: chroń oczy i skórę.') },
    { id: 'co2', znak: 'CO₂', n: tl('Dwutlenek węgla'), j: 'mg/l', zakres: tl('1 kropla = 2 mg/l'), grupa: 1, pdf: '01/1130_aquatest_CO2',
      kroki: [PLUCZ, ['woda', 10], ['krople', 5, 1], ['licz', 2, tl('barwa będzie jak na polu III wzorca'), 'a']],
      licz: { a: 'CO₂' }, wynik: l => [[null, 'CO₂', l.a * 2, 'mg/l']],
      uw: tl('Pole II oznacza, że koniec jest blisko. Fiolet z pola IV to za dużo kropli, wtedy powtórz test.') },
    { id: 'fe', znak: 'Fe', n: tl('Żelazo'), j: 'mg/l', zakres: '0,1–1,5', grupa: 1, pdf: '01/1100_aquatest_Fe', komp: true,
      kroki: [PLUCZ, ['woda', 15, 2], ['proszek', ''], ['czekaj', 600], ['czytaj', KOMP]], uw: tl('Łyżeczka musi być sucha. Producent zaleca 0,2–0,5 mg/l dla roślin.') },
    { id: 'k', znak: 'K', n: tl('Potas'), j: 'mg/l', zakres: '3–25', grupa: 1, pdf: '01/1120_aquatest_K', reczny: true,
      kroki: [PLUCZ, ['woda', 5], ['proszek', ''], ['czekaj', 60], ['opis', tl('Postaw drugą fiolkę na czarnym punkcie i wkraplaj do niej mętny roztwór pipetą, aż punkt zniknie, gdy patrzysz z góry.')], ['czytaj', tl('Odczytaj mg/l z podziałki na fiolce, na wysokości płynu.')]],
      uw: tl('Gdy płynu braknie, jest poniżej 5 mg/l: powtórz z 10 ml wody i 2 łyżeczkami. Powyżej 25 mg/l weź 1 ml wody z akwarium, dopełnij do 5 ml wodą demineralizowaną z zestawu i pomnóż wynik przez 5. Amon zawyża wynik.') },
    { id: 'camg', znak: 'Ca-Mg', n: tl('Wapń i magnez, woda słodka'), j: 'mg/l', zakres: tl('liczenie kropli'), grupa: 1, pdf: '01/1140_aquatest_CaMg',
      kroki: [PLUCZ, ['woda', 5], ['krople', 10, 1], ['proszek', 2], ['licz', 3, CIEMNA, 'a'], ['opis', tl('Umyj i osusz fiolkę, nabierz nowe 5 ml.')], ['krople', 10, 4], ['proszek', 5], ['licz', 3, CIEMNA, 'b']],
      licz: { a: 'A', b: 'B' }, wynik: l => [[null, 'Ca', l.b * 5, 'mg/l'], [null, 'Mg', (l.a - l.b) * 3, 'mg/l'], ['gh', 'GH', l.a * .7, '°n']],
      uw: tl('Zmętnienie po odczynnikach 4 i 5 nie zmienia wyniku.') },
    { id: 'mn', znak: 'Mn', n: tl('Mangan'), j: 'mg/l', zakres: '0–1', grupa: 1, pdf: '02/1150_aquatest_Mn', koniec: '_instrukcja_001.pdf', komp: true,
      kroki: [PLUCZ, ['woda', 15, 2], ['proszek', 1], ['krople', 10, 2], ['krople', 10, 3], ['krople', 10, 4], ['czekaj', 300], ['czytaj', KOMP]], uw: tl('W akwarium roślinnym typowe jest około 0,1 mg/l.') },
    { id: 'cu', znak: 'Cu', n: tl('Miedź'), j: 'mg/l', zakres: '0–2,5', grupa: 2, pdf: '01/1070_aquatest_Cu', gora: true, wpolu: true,
      kroki: [PLUCZ, ['woda', 10], ['krople', 10, 1], ['krople', 10, 2], ['czekaj', 600], ['czytaj', GORA]],
      uw: tl('Przydaje się przy leczeniu miedzią i przy wodzie z miedzianych rur. Za dużo miedzi jest trujące dla ryb.') },
    { id: 'ph79', znak: 'pH', n: tl('Odczyn 7,4–9,0'), k: 'ph', j: '', zakres: '7,4–9,0', grupa: 2, pdf: '01/1110_aquatest_PH_7_9', komp: true, skala: co(7.4, 9, .2),
      kroki: [PLUCZ, ['woda', 5, 2], ['krople', 4, tl('ze wskaźnikiem')], ['czytaj', KOMP]], uw: tl('To test do wody morskiej i pielęgnic z Malawi. Skala ma osobne liczby dla wody słodkiej i morskiej. Do dyskowców wybierz pH z dwoma zakresami.') },
    { id: 'ca', znak: 'Ca', n: tl('Wapń, woda morska'), j: 'mg/l', zakres: tl('1 kropla = 20 mg/l'), grupa: 2, pdf: '01/1080_aquatest_Ca',
      kroki: [PLUCZ, ['woda', 5], ['krople', 20, 1], ['proszek', 2], ['licz', 3, CIEMNA, 'a']], licz: { a: 'Ca' }, wynik: l => [[null, 'Ca', l.a * 20, 'mg/l']], uw: LUG },
    { id: 'mg', znak: 'Mg', n: tl('Magnez, woda morska'), j: 'mg/l', zakres: tl('liczenie kropli'), grupa: 2, pdf: '01/1090_aquatest_Mg',
      kroki: [PLUCZ, ['woda', 3], ['krople', 10, 1], ['proszek', 2], ['licz', 3, CIEMNA, 'a'], ['opis', tl('Umyj fiolkę i nabierz nowe 3 ml.')], ['krople', 10, 4], ['proszek', 5], ['licz', 3, CIEMNA, 'b']],
      licz: { a: 'A', b: 'B' }, wynik: l => [[null, 'Mg', (l.b - l.a) * 40, 'mg/l']], uw: LUG },
  ];
  const GRUPY = [tl('Dla dyskowców'), tl('Dla roślin'), tl('Leczenie i woda morska')];
  const instrukcja = t => PDF + t.pdf + (t.koniec || '_instrukcja_uzytk.pdf');

  // ── Baza wiedzy ───────────────────────────────────────────
  // Co mówi wynik, według ulotek producenta. Zakresy, próbki, czasy i kolory biorą się z LISTA, więc opis nie rozjedzie się z testem.
  const OPISY = {
    nh3: tl('Amoniak i amon powstają z resztek pokarmu i odchodów. Poniżej pH 7 prawie wszystko to mało szkodliwy amon, a przy wyższym pH i w cieplejszej wodzie przybywa trującego amoniaku. Producent uznaje sumę powyżej 0,5 mg/l za potencjalne zagrożenie, więc przy takim wyniku nie podnoś pH.'),
    no2: tl('Azotyny powstają z amoniaku, gdy filtr jest niedojrzały albo bakterie zniszczył lek. Według producenta poniżej 0,1 mg/l nie ma zagrożenia dla ryb słodkowodnych, a powyżej 1 mg/l zagrożone jest życie nawet dużych ryb. Aplikacja ostrzega wcześniej, już powyżej 0,01 mg/l.'),
    no3: tl('Azotany to końcowy produkt rozkładu białka, a usuwa je głównie podmiana. Producent podaje, że od 40 do 80 mg/l rosną glony, od 80 mg/l azotany zaczynają szkodzić rybom, a powyżej 150 mg/l są niebezpieczne.'),
    ph: tl('pH mówi, czy woda jest kwaśna, czy zasadowa. Od niego zależy, ile amonu zamieni się w trujący amoniak, dlatego mierz go razem z NH₃. Zakres szeroki ma dokładność 0,5, a dokładny 0,2. Nie zmieniaj pH gwałtownie.'),
    ghkh: tl('GH to wapń i magnez, KH to węglany, które trzymają stałe pH. Producent zaleca KH co najmniej 3°, żeby pH było stabilne. Woda do 5° GH jest bardzo miękka, od 5 do 10° miękka, a od 10 do 15° średnio twarda.'),
    po4: tl('W czystych wodach naturalnych fosforanów jest 0,01–0,08 mg/l, w akwarium zwykle dużo więcej, bo dostarcza ich pokarm. Nie szkodzą rybom wprost, ale sprzyjają glonom. Producent zaleca w wodzie słodkiej najwyżej 1 mg/l.'),
    co2: tl('Rośliny pobierają CO₂ w świetle. Producent podaje 15–30 mg/l jako najlepszy zakres dla roślin, ale za dużo szkodzi rybom. Przy pH od 8,3 w górę pomiar nie ma sensu, bo CO₂ prawie nie ma.'),
    fe: tl('Niedobór żelaza hamuje wzrost roślin i żółkną im liście. Powyżej 1 mg/l żelazo staje się niebezpieczne dla ryb. Przy nawożeniu producent radzi mierzyć je co najmniej raz w tygodniu.'),
    k: tl('Brak potasu widać najpierw na starych liściach: żółkną i robią się w nich dziury. Większości roślin wystarcza 10–20 mg/l.'),
    camg: tl('Przydaje się przy bardzo miękkiej wodzie i wodzie z RO. Producent podaje dla akwarium roślinnego co najmniej 5 mg/l magnezu i około 5 razy więcej wapnia niż magnezu. Test wylicza też GH.'),
    mn: tl('Mangan to mikroelement. Jego niedobór pogarsza kwitnienie i kolory niektórych roślin. Producent podaje, że manganu powinno być 3–5 razy mniej niż żelaza.'),
    cu: tl('Miedź jest w wielu lekach na pierwotniaki. Część wytrąca się w twardej wodzie i może później wrócić do wody, dlatego w czasie leczenia mierz ją na bieżąco. Krewetki i ślimaki źle ją znoszą nawet w dawkach leczniczych.'),
    ph79: tl('W akwarium morskim pH powinno mieścić się w granicach 7,9–8,4. Dokładność testu to 0,2.'),
    ca: tl('Z wapnia budują szkielety koralowce i małże. Naturalna woda morska ma go 400–450 mg/l.'),
    mg: tl('Magnez pomaga koralowcom pobierać wapń. Naturalna woda morska ma go około 1200 mg/l.'),
  };
  const TYTULY = [tl('Testy Zoolek dla dyskowców: NH₃, NO₂, NO₃, pH, GH-KH, PO₄'), tl('Testy Zoolek dla roślin: CO₂, Fe, K, Ca-Mg, Mn'), tl('Testy Zoolek do leczenia i wody morskiej: Cu, pH 7,4–9,0, Ca, Mg')];
  const liczby = s => (Jezyk.kod === 'en' ? s.replace(/(\d),(\d)/g, '$1.$2') : s);
  const minuty = s => (s < 60 ? tl`${s} s` : tl`${s / 60} min`);
  const pasek = (l, b, kr) => `<div class="t-pasek" aria-hidden="true">${l.map((v, i) => `<span><i style="background:${b[i]}"></i>${kr && i === 0 ? esc(liczby(kr[0])) : kr && i === l.length - 1 ? esc(liczby(kr[1])) : Jezyk.pole(v)}</span>`).join('')}</div>`;
  const esc = s => s.replace(/</g, '&lt;');
  function opis(t) {
    const w = t.kroki.find(k => k[0] === 'woda'), cz = t.kroki.filter(k => k[0] === 'czekaj').sort((a, b) => b[1] - a[1])[0], pr = `${w[2] ? w[2] + ' × ' : ''}${w[1]} ml`;
    const dane = [/^[\d,–]+$/.test(t.zakres) ? tl`Zakres: ${liczby(t.zakres) + (t.j ? ' ' + t.j : '')}` : t.zakres, tl`Próbka: ${pr}`, cz && tl`Czekanie: ${cz[2] ? `${cz[1] / 60}–${minuty(cz[2])}` : minuty(cz[1])}`].filter(Boolean);
    return `<h3 class="t-op">${t.znak} <span>${t.n}</span></h3><p class="t-dane">${dane.map(x => `<span>${x}</span>`).join('')}</p>${t.barwy ? pasek(t.skala, t.barwy) : ''}${(t.skale || []).map(s => pasek(s[1], s[2], s[3])).join('')}<p>${OPISY[t.id]}</p><p>${[t.przed, t.uw].filter(Boolean).map(esc).join(' ')}</p><p><a href="#testy/${t.id}">${tl('Zrób test krok po kroku')}</a></p>`;
  }
  const wiedza = () => [
    { t: tl('Testy Zoolek: jak mierzyć dokładnie'), d: tl('Testy Zoolek'), z: [[tl('Zoolek: karty testów'), 'https://zoolek.pl/biblioteka/']],
      h: tl`<ul><li>Przepłucz fiolkę i strzykawkę trzykrotnie badaną wodą. Odmierz próbkę dokładnie, bez pęcherzyków w strzykawce.</li><li>Woda i odczynniki powinny mieć temperaturę pokojową.</li><li>Krople mają wpadać prosto do wody, a nie spływać po ściance. Niepełną kroplę usuń z zakraplacza bibułą.</li><li>Kolor porównuj w świetle dziennym i dopiero po czasie podanym w teście.</li><li>Po pomiarze umyj fiolki samą wodą, bez detergentu, i osusz.</li><li>Trzymaj zestawy w ciemnym i chłodnym miejscu, z dala od dzieci. Ulotka GH-KH podaje, że w 5–10°C odczynniki wytrzymują dłużej.</li></ul><h3>Trzy sposoby odczytu</h3><ul><li><b>Skala barw:</b> dodajesz odczynniki, czekasz i porównujesz kolor wody z polami.</li><li><b>Dwie fiolki:</b> druga, z samą wodą, stoi na kolorowym polu, więc naturalny kolor wody nie przeszkadza.</li><li><b>Liczenie kropli:</b> dodajesz po jednej kropli, aż barwa się zmieni, a liczba kropli daje wynik.</li></ul><p><a href="#testy">Zobacz wszystkie testy krok po kroku</a></p>` },
    ...TYTULY.map((tyt, g) => { const l = LISTA.filter(t => t.grupa === g); return { t: tyt, d: tl('Testy Zoolek'), h: l.map(opis).join(''), z: l.map(t => [`Aquatest ${t.id === 'ph79' ? 'pH ' + liczby(t.zakres) : t.znak}`, instrukcja(t)]) }; }),
  ];

  // ── Odczyt koloru ─────────────────────────────────────────
  // Każdy kolor dzielimy przez biel papieru obok niego, więc cień i lekki odcień światła się znoszą. Porównanie w Lab.
  const P3 = [[.4865709, .2656677, .1982173], [.2289746, .6917385, .0792869], [0, .0451134, 1.0439444]], SRGB = [[.4123908, .3575843, .1804808], [.2126390, .7151687, .0721923], [.0193308, .1191948, .9505322]];
  const lin = c => c.map(v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  function lab(c, biel, p3) {
    const M = p3 ? P3 : SRGB, w = lin(biel), n = lin(c).map((v, i) => Math.min(v / w[i], 1.2));
    const [x, y, zz] = M.map(r => { const v = (r[0] * n[0] + r[1] * n[1] + r[2] * n[2]) / (r[0] + r[1] + r[2]); return v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; });
    return [116 * y - 16, 500 * (x - y), 200 * (y - zz)];
  }
  const jasnosc = c => { const l = lin(c); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  // pola: kolory pól od lewej, biele: papier między sąsiednimi polami (o jeden mniej), fiolka i bielF. Kolory 0–255.
  // Zwraca { blad } albo { poz, od, do, rozn, pewnosc }; poz 3,5 = w połowie między polem 3 i 4 (liczonymi od zera). Progi to propozycje.
  function odczyt({ pola, biele, fiolka, bielF, p3 }) {
    const n = pola.length;
    if (biele.some((b, i) => jasnosc(b) < .06)) return { blad: 'ciemno' };
    if (biele.some((b, i) => jasnosc(b) < .95 * Math.max(jasnosc(pola[i]), jasnosc(pola[i + 1])))) return { blad: 'biel' };
    const swiatlo = Math.min(...biele.map(b => { const l = lin(b); return Math.min(...l) / Math.max(...l); }));
    if (swiatlo < .55) return { blad: 'swiatlo' };
    if (jasnosc(fiolka) < .004) return { blad: 'ciemno' };
    const L = pola.map((c, i) => { const s = [biele[i - 1], biele[i]].filter(Boolean); return lab(c, [0, 1, 2].map(k => s.reduce((a, b) => a + b[k], 0) / s.length), p3); }), v = lab(fiolka, bielF, p3);
    const odl = [];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k <= 20; k++) if (k < 20 || i === n - 2) { const t = k / 20; odl.push([i + t, Math.hypot(...v.map((q, j) => q - L[i][j] - t * (L[i + 1][j] - L[i][j])))]); }
    const [poz, rozn] = odl.reduce((a, b) => (b[1] < a[1] ? b : a)), blisko = odl.filter(o => o[1] <= rozn * 1.15 + 2).map(o => o[0]);
    return { poz, rozn, od: Math.floor(Math.min(...blisko)), do: Math.ceil(Math.max(...blisko)), pewnosc: rozn > 16 || swiatlo < .7 ? 'niska' : rozn > 8 ? 'srednia' : 'dobra' };
  }
  // „0 0,1 0,2” albo „0; 0,1; 0,2” → liczby rosnąco, inaczej null
  const wartosci = t => { const l = String(t).trim().split(/[\s;|]+/).filter(Boolean).map(x => Number(x.replace(',', '.'))); return l.length > 2 && l.length < 21 && l.every((x, i) => isFinite(x) && x >= 0 && (!i || x > l[i - 1])) ? l : null; };
  return { LISTA, GRUPY, instrukcja, odczyt, wartosci, wiedza };
})();
if (typeof module !== 'undefined') module.exports = Testy;
