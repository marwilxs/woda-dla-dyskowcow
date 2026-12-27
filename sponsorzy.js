// Sponsorzy i partnerzy PKMD (lista i linki ze strony pkmd.pl) oraz dobór ich produktów.
// Obliczenia w silniku nie zależą od tego pliku. Dane produktów pochodzą ze stron producentów, sprawdzone 25.12.2026, filtry i minerały 27.12.2026.
if (typeof Jezyk === 'undefined') Object.assign(globalThis, { Jezyk: require('./jezyk.js') }, { tl: require('./jezyk.js').tl }); // testy w Node
const Sponsorzy = (() => {
  const LISTA = [
    ['tropical', 'Tropical', 'https://tropical.pl/tropical/products'],
    ['aquael', 'Aquael', 'https://www.aquael.pl/'],
    ['diversa', 'Diversa', 'https://diversa.com.pl/'],
    ['zoolek', 'Zoolek', 'https://zoolek.pl/'],
    ['targi', 'Targi Lublin', 'https://zoopark.targi.lublin.pl/pl/aktualnosci/wystawa-akwarystyczna-z-polskim-klubem-milosnikow-dyskowcow/'],
    ['magazyn', 'Magazyn Akwarium', 'https://magazynakwarium.pl/tag/pkmd/'],
    ['majewski', 'St. Majewski', 'https://st-majewski.pl/'],
    ['zoobranza', 'ZooBranża', 'https://zoobranza.com.pl/'],
  ];
  const P = {
    testGHKH: ['Zoolek Aquatest GH-KH', 'https://zoolek.pl/produkty/aquatest-gh-kh/'],
    testy: ['Zoolek Aquatest', 'https://zoolek.pl/aquatesty/'],
    aqualkal: ['Zoolek Aqualkal', 'https://zoolek.pl/produkty/aqualkal/'],
    defender: ['Aquael Water Defender', 'https://www.aquael.pl/produkty/akwarystyka/preparaty/water-defender/'],
    phPlus: ['Tropical Aqua-Alkal pH Plus', 'https://tropical.pl/tropical/products_line/21'],
    mikro: ['Tropical Multimineral', 'https://tropical.pl/tropical/product/MULTIMINERAL'],
    grzalka: ['Aquael Platinium Heater', 'https://www.aquael.pl/produkty/akwarystyka/grzalki/'],
    pokrywa: [tl('Pokrywy Diversa'), 'https://diversa.com.pl/pol_m_Akwarystyka_Pokrywy-akwariowe-250.html'],
    zbiornik: [tl('Akwaria Diversa'), 'https://diversa.com.pl/pol_m_Akwaria-155.html'],
    d50: ['Tropical Discus Gran D-50 Plus', 'https://tropical.pl/tropical/product/tropical-discus-gran-d-50-plus'],
    baby: ['Tropical Discus Gran D-50 Plus Baby', 'https://tropical.pl/tropical/product/tropical-discus-gran-d-50-plus-baby'],
  };
  const MOCE = [25, 50, 75, 100, 150, 200, 250, 300]; // W; producent podaje tyle samo litrów jako górną granicę
  const grzalka = V => {
    const szt = Math.ceil(V / 300), w = MOCE.find(m => m >= V / szt);
    return `${szt > 1 ? `${szt} × ` : ''}${w} W`;
  };
  // Filtry kubełkowe. od–do = litry akwarium według producenta (null = podaje tylko górną granicę), q = l/h z pudełka,
  // qWkl = l/h z wkładami, gdy producent je podaje, media = litry wkładów (null = nie podaje), reg = regulacja przepływu.
  // Pominięte celowo: kaskady FZN Pro i Versamax Mini, bo mają mało miejsca na wkłady biologiczne, oraz wewnętrzne Diversa Claro.
  const AQ = 'https://www.aquael.pl/produkty/akwarystyka/', DV = 'https://diversa.com.pl/product-pol-', EX = '-zewnetrzny-akwarystyczny-cichy-w-nowoczesnej-obudowie-przeplyw-';
  const FILTRY = [
    { m: 'aquael', p: ['Aquael Multikani 1000', AQ + 'nowosci/multikani-1000/'], od: 25, do: 400, q: 1000, media: 1.3, reg: true },
    { m: 'aquael', p: ['Aquael Ultra 900', AQ + 'filtry-zewnetrzne/ultra-filter/'], od: 50, do: 200, q: 1000, media: 5.7, reg: true },
    { m: 'aquael', p: ['Aquael Ultra 1200', AQ + 'filtry-zewnetrzne/ultra-filter/'], od: 150, do: 300, q: 1200, media: 7.6, reg: true },
    { m: 'aquael', p: ['Aquael Ultra 1400', AQ + 'filtry-zewnetrzne/ultra-filter/'], od: 250, do: 500, q: 1400, media: 9.5, reg: true },
    { m: 'aquael', p: ['Aquael Ultramax 1000', AQ + 'filtry-zewnetrzne/ultramax/'], od: 100, do: 300, q: 1000, media: 6.3 },
    { m: 'aquael', p: ['Aquael Ultramax 1500', AQ + 'filtry-zewnetrzne/ultramax/'], od: 250, do: 450, q: 1500, media: 8.2 },
    { m: 'aquael', p: ['Aquael Ultramax 2000', AQ + 'filtry-zewnetrzne/ultramax/'], od: 400, do: 700, q: 2000, media: 10.1 },
    { m: 'aquael', p: ['Aquael Ultramax BT', AQ + 'inteligentne-akwarium/ultramax-bt/'], od: 100, do: 750, q: 2200, media: 10.1, reg: true },
    { m: 'aquael', p: ['Aquael Hypermax 4500 BT', AQ + 'inteligentne-akwarium/hypermax-4500-bt/'], od: 200, do: 1500, q: 4500, qWkl: 2600, media: 15.9, reg: true },
    { m: 'diversa', p: ['Diversa Exus 1000', `${DV}177-Filtr-EXUS-1000${EX}1000L-h-do-akwarium-250L.html`], od: null, do: 250, q: 1000, media: null },
    { m: 'diversa', p: ['Diversa Exus 1200', `${DV}178-Filtr-EXUS-1200${EX}1200L-h-do-akwarium-350L.html`], od: null, do: 350, q: 1200, media: null },
    { m: 'diversa', p: ['Diversa Exus 1500', `${DV}183-Filtr-EXUS-1500${EX}1500L-h-do-akwarium-450L.html`], od: null, do: 450, q: 1500, media: null },
  ];
  // Pasuje filtr, który według producenta jest na tyle litrów i obraca wodę 2–4 razy na godzinę (z regulacją może mieć zapas do 6).
  // Liczy się 60% przepływu z pudełka, tak jak w silniku. Najpierw jeden filtr, a przy dużym zbiorniku dwa albo trzy takie same.
  const dobierz = (V, brutto) => {
    if (!(V > 0) || !(brutto > 0)) return [];
    for (const szt of [1, 2, 3]) {
      const l = FILTRY.map(x => ({ ...x, szt, obrot: (szt * (x.qWkl ?? x.q * 0.6)) / V, procent: x.media === null ? null : (100 * szt * x.media) / V }))
        .filter(x => brutto / szt <= x.do && brutto / szt >= (x.od ?? 0) && x.obrot >= 2 && x.obrot <= (x.reg ? 6 : 4));
      const zapas = x => (x.obrot > 4 ? 1 : 0), aq = l.filter(x => x.m === 'aquael').sort((a, b) => zapas(a) - zapas(b) || b.media - a.media), dv = l.filter(x => x.m === 'diversa').sort((a, b) => Math.abs(a.obrot - 3) - Math.abs(b.obrot - 3));
      if (l.length) return [...aq.slice(0, 2), ...dv.slice(0, 1)];
    }
    return [];
  };
  // Zwraca { stan, lista: [{ p, po }] } albo null, gdy nie znamy litrów
  const filtry = (S, z) => {
    const V = S.litry(z), B = S.brutto(z), fi = S.filtracja(z), n = Jezyk.liczba;
    if (!(V > 0) || !(B > 0)) return null;
    const lista = dobierz(V, B).map(x => ({ p: x.szt > 1 ? [`${x.szt} × ${x.p[0]}`, x.p[1]] : x.p, po: [
      x.od === null ? tl`Według producenta do ${n(x.do, 0)} l.` : tl`Według producenta na ${n(x.od, 0)}–${n(x.do, 0)} l.`,
      x.obrot > 4 ? tl`Obróci wodę do ${n(x.obrot)} razy na godzinę, więc trzeba go przykręcić regulacją.` : tl`Obróci wodę około ${n(x.obrot)} razy na godzinę.`,
      x.media === null ? tl('Producent nie podaje litrów wkładów.') : tl`Wkłady: ${n(x.szt * x.media)} l, czyli ${n(x.procent)}% wody.`].join(' ') }));
    const cel = tl`Dla ${n(V, 0)} l wody szukaj filtra z ${n(Math.ceil((2 * V) / 6) * 10, 0)}–${n(Math.floor((4 * V) / 6) * 10, 0)} l/h na pudełku, bo z wkładami zostaje około 60%.`;
    const teraz = !fi.przeplyw ? tl('Wpisz przepływ obecnego filtra, a ocenię, czy wystarcza.')
      : fi.obrot < 2 ? tl`Obecny filtr obraca wodę ${n(fi.obrot)} razy na godzinę, a celem jest 2–4. Zanim kupisz nowy, wypłucz prefiltr, jeśli go masz, w wodzie z akwarium, sprawdź węże i zawory i zmierz przepływ jeszcze raz.`
      : fi.obrot <= 4 ? tl`Obecny filtr obraca wodę ${n(fi.obrot)} razy na godzinę, więc nie musisz go zmieniać.${lista.length ? tl(' Te modele pasują na wymianę albo jako drugi filtr.') : ''}`
      : tl`Obecny filtr obraca wodę ${n(fi.obrot)} razy na godzinę, więc nie potrzebujesz mocniejszego.`;
    return { stan: `${teraz} ${cel}`, lista };
  };

  // Minerały do wody z RO. Żaden sponsor nie ma soli z wapniem i magnezem, więc sól trzeba wybrać spoza tej listy.
  // p = plan z silnika, w = przepis, l = litry nowej wody. stop = produktu teraz nie używać.
  const mineraly = (S, z, p, w, l) => {
    if (!['sol', 'zwiazki', 'dom'].includes(z.metoda) || !(l > 0)) return null;
    const n = Jezyk.liczba, lista = [{ p: P.mikro, po: tl`Mikroelementy, między innymi żelazo i mangan. Producent poleca go do wody z RO: ${n(l / 10)} ml na ${n(l)} l. Nie ma w nim wapnia ani magnezu, więc soli nie zastąpi.` }];
    const brakKH = z.metoda === 'sol' && !w.brak && w.kh !== null ? S.cele(z).kh - w.kh : 0;
    if (p.kwas) lista.push({ stop: true, p: P.aqualkal, p2: P.phPlus, po: tl`Teraz ich nie używaj, bo podnoszą KH i pH. ${p.kwas}` });
    else if (brakKH >= 0.5) {
      if (p.nh4A === null || p.sz.ph === null) lista.push({ stop: true, p: P.aqualkal, po: tl('Podniósłby KH, ale też pH. Najpierw zmierz pH i NH₃/NH₄.') });
      else if (p.nh4A > 0.05) lista.push({ stop: true, p: P.aqualkal, po: tl('Podnosi KH i pH. Poczekaj, aż NH₃/NH₄ spadnie do 0, bo wyższe pH zwiększa toksyczność amoniaku.') });
      else lista.push({ p: P.aqualkal, po: tl`Ta sól daje za mało KH. Według producenta 10 ml podnosi KH o około 1 w 300 l, więc na ${n(l)} l wystarczy najwyżej ${n((brakKH * l) / 30)} ml. Dodaj go do nowej wody, nie do akwarium, i zmierz pH przed wlaniem, bo też rośnie.` });
    }
    return lista;
  };
  // S = Silnik; zwraca [{ p: [nazwa, link], po }]
  const polecane = (S, z, wpisy) => {
    const o = S.ostatnie(wpisy), V = S.litry(z), ob = S.obsada(z), l = [], n = Jezyk.liczba;
    const brak = [['nh4', 'NH₃/NH₄'], ['no2', 'NO₂'], ['no3', 'NO₃'], ['kh', 'GH-KH'], ...(z.glony?.on ? [['po4', 'PO₄']] : [])].filter(([k]) => !o[k]).map(x => x[1]);
    if (brak.length) l.push({ p: P.testy, po: tl`W dzienniku nie ma jeszcze: ${brak.join(', ')}. Bez nich plan opiera się na wartościach startowych.` });
    if (z.chloramina) l.push({ p: P.defender, po: tl('Według producenta usuwa chloraminę i wiąże amoniak, czego samo napowietrzanie nie zrobi.') });
    if (z.oslona === 'otwarte' && V) l.push({ p: P.pokrywa, po: tl`Bez pokrywy paruje około ${n(S.parowanie(z, wpisy).l)} l dziennie. Pod szczelną byłoby to około ${n(S.parowanieWzor({ ...z, oslona: 'szczelna' }))} l.` });
    if (V) l.push({ p: P.grzalka, po: tl`Zakres 25–33°C obejmuje temperaturę dla dyskowców. Do ${n(V, 0)} l producent zaleca ${grzalka(V)}.` });
    if (ob && ob < 40) l.push({ p: P.zbiornik, po: tl`Masz ${n(ob, 0)} l na dyskowca. Większy zbiornik zmniejszy podmiany.` });
    const suche = (z.pokarmy || []).some(f => ['granulat', 'd50', 'wild', 'baby', 'inny'].includes(f.typ));
    if (!suche) l.push({ p: z.profil === 'mlode' ? P.baby : P.d50, po: tl`Suchy pokarm do urozmaicenia mrożonek i serca, ${z.profil === 'mlode' ? 55 : 50}% białka według producenta. Jest na liście pokarmów, więc porcja policzy się sama.` });
    return l;
  };
  return { LISTA, P, FILTRY, grzalka, dobierz, filtry, mineraly, polecane };
})();
if (typeof module !== 'undefined') module.exports = Sponsorzy;
