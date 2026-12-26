// Sponsorzy i partnerzy PKMD (lista i linki ze strony pkmd.pl) oraz dobór ich produktów.
// Obliczenia w silniku nie zależą od tego pliku. Dane produktów pochodzą ze stron producentów, sprawdzone 25.12.2026.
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
    grzalka: ['Aquael Platinium Heater', 'https://www.aquael.pl/produkty/akwarystyka/grzalki/'],
    filtr: [tl('Filtry zewnętrzne Aquael'), 'https://www.aquael.pl/produkty/akwarystyka/filtry-zewnetrzne/'],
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
  // S = Silnik; zwraca [{ p: [nazwa, link], po }]
  const polecane = (S, z, wpisy) => {
    const o = S.ostatnie(wpisy), V = S.litry(z), fi = S.filtracja(z), ob = S.obsada(z), l = [], n = Jezyk.liczba;
    const brak = [['nh4', 'NH₃/NH₄'], ['no2', 'NO₂'], ['no3', 'NO₃'], ['kh', 'GH-KH'], ...(z.glony?.on ? [['po4', 'PO₄']] : [])].filter(([k]) => !o[k]).map(x => x[1]);
    if (brak.length) l.push({ p: P.testy, po: tl`W dzienniku nie ma jeszcze: ${brak.join(', ')}. Bez nich plan opiera się na wartościach startowych.` });
    if (z.chloramina) l.push({ p: P.defender, po: tl('Według producenta usuwa chloraminę i wiąże amoniak, czego samo napowietrzanie nie zrobi.') });
    if (z.oslona === 'otwarte' && V) l.push({ p: P.pokrywa, po: tl`Bez pokrywy paruje około ${n(S.parowanie(z, wpisy).l)} l dziennie. Pod szczelną byłoby to około ${n(S.parowanieWzor({ ...z, oslona: 'szczelna' }))} l.` });
    if (V) l.push({ p: P.grzalka, po: tl`Zakres 25–33°C obejmuje temperaturę dla dyskowców. Do ${n(V, 0)} l producent zaleca ${grzalka(V)}.` });
    if (fi.przeplyw && fi.obrot < 2) l.push({ p: P.filtr, po: tl`Teraz filtr obraca wodę ${n(fi.obrot)} razy na godzinę.` });
    if (ob && ob < 40) l.push({ p: P.zbiornik, po: tl`Masz ${n(ob, 0)} l na dyskowca. Większy zbiornik zmniejszy podmiany.` });
    const suche = (z.pokarmy || []).some(f => ['granulat', 'd50', 'wild', 'baby', 'inny'].includes(f.typ));
    if (!suche) l.push({ p: z.profil === 'mlode' ? P.baby : P.d50, po: tl`Suchy pokarm do urozmaicenia mrożonek i serca, ${z.profil === 'mlode' ? 55 : 50}% białka według producenta. Jest na liście pokarmów, więc porcja policzy się sama.` });
    return l;
  };
  return { LISTA, P, grzalka, polecane };
})();
if (typeof module !== 'undefined') module.exports = Sponsorzy;
