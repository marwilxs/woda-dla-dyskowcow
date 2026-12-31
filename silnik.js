// Silnik obliczeń. Same czyste funkcje, bez dostępu do strony, więc da się go testować w Node.
// Liczby i wzory: dokument „Woda dla dyskowców”. Komentarz „propozycja” = wybór startowy, nie wynik ze źródła.
if (typeof Jezyk === 'undefined') Object.assign(globalThis, { Jezyk: require('./jezyk.js') }, { tl: require('./jezyk.js').tl }); // testy w Node
const Silnik = (() => {
  const DZIEN = 86400000;
  const jest = v => typeof v === 'number' && isFinite(v);
  const zakres = (v, a, b) => Math.min(b, Math.max(a, v));

  // Profile docelowe (propozycja). start = wartość, na którą domyślnie robimy wodę do podmiany.
  const PROFILE = {
    heckel:  { nazwa: tl('Odłów: Heckel'), odlow: true, ph: [4.5, 5.5], ec: [30, 80], gh: [0, 1], kh: [0, 0], temp: [28, 30], no3: 10, start: { ec: 50, gh: 0.5, kh: 0 } },
    zielony: { nazwa: tl('Odłów: zielony'), odlow: true, ph: [5, 6], ec: [30, 100], gh: [0, 2], kh: [0, 1], temp: [28, 30], no3: 10, start: { ec: 60, gh: 1, kh: 0 } },
    brazowy: { nazwa: tl('Odłów: brązowy lub niebieski'), odlow: true, ph: [6, 7], ec: [50, 200], gh: [1, 4], kh: [0, 2], temp: [28, 30], no3: 10, start: { ec: 120, gh: 2, kh: 1 } },
    dorosle: { nazwa: tl('Hodowlane, dorosłe'), ph: [6, 7.5], ec: [150, 400], gh: [3, 8], kh: [1, 4], temp: [28, 30], no3: 20, start: { ec: 250, gh: 4, kh: 2 } },
    mlode:   { nazwa: tl('Hodowlane, młode'), mlode: true, ph: [6.5, 7.5], ec: [200, 400], gh: [4, 8], kh: [2, 4], temp: [29, 30], no3: 10, start: { ec: 300, gh: 5, kh: 3 } },
    tarlo:   { nazwa: tl('Tarło'), ph: [5, 6.5], ec: [65, 200], gh: [1, 6], kh: [0, 3], temp: [29, 30], no3: 10, start: { ec: 100, gh: 2, kh: 1 } },
  };

  // k = wzrost przewodności (µS/cm) na 1 g/l; gh, kh = stopnie na 1 g/l. null = producent nie podaje.
  const MINERALY = {
    discusfood:  { nazwa: tl('Discusfood Discus Minerals'), k: 1500, gh: 30, kh: 0 },
    saltygh:     { nazwa: tl('SaltyShrimp GH+'), k: 1330, gh: 40, kh: 0 },
    saltyghkh:   { nazwa: tl('SaltyShrimp GH/KH+'), k: 1500, gh: 30, kh: 15 },
    dennerle:    { nazwa: tl('Dennerle Osmose ReMineral+'), k: 1400, gh: 20, kh: 13 },
    equilibrium: { nazwa: tl('Seachem Equilibrium'), k: null, gh: 15, kh: null },
    preis:       { nazwa: tl('Preis Diskus-Mineralien'), k: null, gh: null, kh: null, dawka: 0.15 },
    inny:        { nazwa: tl('Inny (wpiszę dane)'), k: null, gh: null, kh: null },
  };

  // bialko = udział w masie pokarmu w takiej postaci, w jakiej trafia do wody
  const POKARMY = {
    mieszanka: { nazwa: tl('Mieszanka domowa z sercem wołowym'), bialko: 0.18 }, // propozycja
    serce:     { nazwa: tl('Serce wołowe, samo'), bialko: 0.177 },
    granulat:  { nazwa: tl('Granulat dla dyskowców'), bialko: 0.475 },
    d50:       { nazwa: tl('Tropical Discus Gran D-50 Plus'), bialko: 0.5 }, // białko według tropical.pl
    wild:      { nazwa: tl('Tropical Discus Gran Wild'), bialko: 0.48 },
    baby:      { nazwa: tl('Tropical Discus Gran D-50 Plus Baby'), bialko: 0.55 },
    ochotka:   { nazwa: tl('Ochotka mrożona'), bialko: 0.06 },
    mysis:     { nazwa: tl('Mysis mrożony'), bialko: 0.105 },
    artemia:   { nazwa: tl('Artemia mrożona'), bialko: 0.04 },
    inny:      { nazwa: tl('Inny (białko z etykiety)'), bialko: null },
  };

  const OSLONY = { otwarte: [tl('Bez pokrywy'), 1], szczeliny: [tl('Pokrywa ze szczelinami'), 0.4], szczelna: [tl('Szczelna pokrywa lub szyba'), 0.15] }; // propozycja
  const WYSTROJE = { szklo: [tl('Gołe szkło'), 0.9], doniczki: [tl('Gołe dno, rośliny w doniczkach'), 0.85], ozdobne: [tl('Ozdobne'), 0.8] }; // udział netto: propozycja
  const METODY = { sol: tl('RO + sól mineralna'), kran: tl('RO + kranówka'), odpad: tl('RO + odpad z RO'), zwiazki: tl('RO + czyste związki'), samkran: tl('Sama kranówka'), dom: tl('To, co mam w domu') };

  // udział w prostokącie długość × szerokość, gdy nie znamy litrów (z litrów podawanych przez sprzedawców podobnych modeli)
  const KSZTALTY = { prostokat: [tl('Prostokątny'), 1], narozne: [tl('Narożny, delta'), 0.61], owal: [tl('Z wygiętą przednią szybą'), 0.88], inny: [tl('Inny, wpisz pojemność'), 1] };

  // Przełącznik „Ogranicz glony” (propozycja): cele w mg/l, światło w godzinach dziennie, odstępy w dniach
  const GLONY = { no3: 10, no3min: 5, po4: 1, godz: 6, godzBez: 4, dni: 7 };
  const bezGlonow = z => (z.glony?.on ? { ...z, glony: { ...z.glony, on: false } } : z);

  // ── Zbiornik ──────────────────────────────────────────────
  // Pojemność i powierzchnia: litry podane przez producenta mają pierwszeństwo przed wymiarami
  const brutto = z => (jest(z.poj) && z.poj > 0 ? z.poj : (z.dl * z.szer * z.wys * (KSZTALTY[z.ksztalt] || KSZTALTY.prostokat)[1]) / 1000 || 0);
  const powierzchnia = z => { // cm²
    const k = KSZTALTY[z.ksztalt] || KSZTALTY.prostokat;
    return (k === KSZTALTY.prostokat ? z.dl * z.szer : jest(z.poj) && z.poj > 0 && z.wys > 0 ? Math.min((z.poj * 1000) / z.wys, z.dl * z.szer) : z.dl * z.szer * k[1]) || 0;
  };
  const litry = z => (jest(z.netto) && z.netto > 0 ? z.netto : Math.round(brutto(z) * (WYSTROJE[z.wystroj] || WYSTROJE.ozdobne)[1]));
  const cele = z => {
    const p = PROFILE[z.profil] || PROFILE.dorosle, c = z.cele || {};
    const w = (k, d) => (jest(c[k]) ? c[k] : d);
    const no3Ryb = w('no3', p.no3), gl = !!z.glony?.on; // no3Ryb = limit dla ryb, no3 = cel planu
    return { p, ec: w('ec', p.start.ec), gh: w('gh', p.start.gh), kh: w('kh', p.start.kh), no3: gl ? Math.min(no3Ryb, GLONY.no3) : no3Ryb, no3Ryb, po4: gl ? Number(z.glony.po4) || GLONY.po4 : null, temp: w('temp', 28.5) };
  };
  const obsada = z => (z.ile > 0 ? litry(z) / z.ile : null);

  // ── Karmienie ─────────────────────────────────────────────
  const gramy = f => (f.jak === 'krazek' ? Math.PI * (f.d / 2) ** 2 * f.h * 1.05 * (f.szt || 0)
    : f.jak === 'kostka' ? f.dl * f.szer * f.h * 1.05 * (f.szt || 0) : f.g) || 0; // 1,05 g/cm³
  const bialko = f => (f.typ === 'inny' ? (f.proc || 0) / 100 : (POKARMY[f.typ] || { bialko: 0 }).bialko);
  const karmienie = z => {
    const l = z.pokarmy || [], g = l.reduce((s, f) => s + gramy(f), 0), b = l.reduce((s, f) => s + gramy(f) * bialko(f), 0), V = litry(z);
    return { g, b, no3: V ? (b * 0.096 * 4.43 * 1000) / V : 0 }; // no3 w mg/l dziennie
  };

  // ── Historia danych akwarium ──────────────────────────────
  // Pola akwarium to stan na teraz. z.hist = { id: { t, pola, uw, kto, ktoN, us } } pamięta, od kiedy co obowiązuje:
  // wpis z pierw: true to dane pierwotne, pozostałe to zmiany, a us: true oznacza zmianę cofniętą.
  const DANE = ['start', 'model', 'ksztalt', 'dl', 'szer', 'wys', 'poj', 'netto', 'wystroj', 'podloze', 'rosliny', 'drewno', 'skaly', 'profil', 'ile', 'dlRyb', 'inne', 'pokarmy', 'filtry', 'prefiltr', 'napow', 'uv', 'gabkaDni', 'prefDni', 'kubDni', 'glony', 'oslona', 'pokojT', 'pokojRH', 'zwyklaL', 'zwyklaDni',
    'metoda', 'mineral', 'mk', 'mgh', 'mkh', 'cacl2', 'roEC', 'kranEC', 'kranGH', 'kranKH', 'kranNO3', 'kranPO4', 'odpadEC', 'odpadGH', 'odpadKH', 'odpadNO3', 'odpadPO4', 'chloramina', 'cele'];
  const pierwotne = z => Object.values(z.hist || {}).find(w => w.pierw) || null;
  const zmiany = z => Object.entries(z.hist || {}).filter(([, w]) => !w.pierw && !w.us).map(([id, w]) => ({ ...w, id })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  // Same pola obowiązujące w chwili t, według historii
  const polaNa = (z, t) => { const o = { ...pierwotne(z)?.pola }; for (const w of zmiany(z)) if (w.t <= t) Object.assign(o, w.pola); return o; };
  const pamStany = new WeakMap();
  // Kolejne stany akwarium: [{ t: od kiedy, z }]. Ostatni to zawsze samo z.
  const stany = z => {
    let l = pamStany.get(z); if (l) return l;
    const b = pierwotne(z), zm = b ? zmiany(z) : [];
    if (!zm.length) l = [{ t: -Infinity, z }];
    else {
      const klucze = new Set([...Object.keys(b.pola), ...zm.flatMap(w => Object.keys(w.pola))]), hist = { p: b }; let pola = Object.fromEntries([...klucze].map(k => [k, b.pola[k]]));
      l = [{ t: -Infinity, z: { ...z, ...pola, hist: { ...hist } } }];
      for (const w of zm) { pola = { ...pola, ...w.pola }; hist[w.id] = w; l.push({ t: w.t, z: { ...z, ...pola, hist: { ...hist } } }); }
      l[l.length - 1].z = z;
    }
    pamStany.set(z, l); return l;
  };
  const PRZEPIS = DANE.slice(DANE.indexOf('metoda')), tenPrzepis = (a, b) => a === b || PRZEPIS.every(k => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null));
  const zNa = (z, t) => stany(z).reduce((o, s) => (s.t <= t ? s.z : o), stany(z)[0].z);

  // Ryby rosną także wtedy, gdy nikt nie wpisuje średnicy (propozycja: tym wolniej, im bliżej 17 cm; 6 cm dochodzi do 14 cm w około 9 miesięcy)
  const ROST = { max: 17, k: 0.0047 };
  const srednica = (z, t) => {
    if (!jest(z.dlRyb)) return null;
    const od = [...zmiany(z)].reverse().find(w => 'dlRyb' in w.pola)?.t ?? pierwotne(z)?.t ?? z.utw;
    return !jest(od) || z.dlRyb <= 0 || z.dlRyb >= ROST.max ? z.dlRyb : ROST.max - (ROST.max - z.dlRyb) * Math.exp((-ROST.k * Math.max(0, t - od)) / DZIEN);
  };

  // Obciążenie wody w czasie względem dzisiejszego (1 = tak jak teraz). Ryby wydalają trochę także bez karmienia: 15% największej porcji (propozycja).
  const GLODOWKA = 0.15;
  const obciazenie = z => {
    const s = stany(z), znane = x => (x.pokarmy || []).some(f => (f.jak === 'krazek' || f.jak === 'kostka' ? jest(f.szt) && jest(f.h) : jest(f.g)));
    const no3 = s.map(x => karmienie(x.z).no3), masa = Math.max(...s.map((x, i) => no3[i] * litry(x.z))), L = s.map((x, i) => (1 - GLODOWKA) * no3[i] + (GLODOWKA * masa) / (litry(x.z) || 1));
    const od = s.findIndex(x => znane(x.z)); for (let i = 0; i < od; i++) L[i] = L[od]; // zanim ktoś wpisał pokarm, przyjmujemy pierwszą znaną porcję
    const teraz = L.at(-1), wzgl = L.map(v => (teraz > 0 ? v / teraz : 1));
    return { teraz, calka: (a, b) => s.reduce((c, x, i) => c + wzgl[i] * Math.max(0, Math.min(b, s[i + 1]?.t ?? Infinity) - Math.max(a, x.t)), 0) / DZIEN };
  };
  // Zmiany, po których filtr trzeba pilnować: inny filtr albo nowe ryby
  const swiezaZmiana = (z, teraz) => {
    const s = stany(z), inny = (a, b) => a.length > 0 && (a.length !== b.length || a.some((f, i) => f.typ !== b[i].typ || (f.nazwa && b[i].nazwa && f.nazwa.trim().toLowerCase() !== b[i].nazwa.trim().toLowerCase())));
    const filtr = s.findLast((x, i) => i && x.t <= teraz && inny(s[i - 1].z.filtry || [], x.z.filtry || []))?.t ?? null, ryby = s.findLast((x, i) => i && x.t <= teraz && s[i - 1].z.ile > 0 && x.z.ile > s[i - 1].z.ile)?.t ?? null;
    return { filtr, ryby };
  };

  // ── Chemia ────────────────────────────────────────────────
  const udzialNH3 = (ph, t) => 1 / (10 ** (0.0901821 + 2729.92 / (t + 273.2) - ph) + 1);
  const poPodmianie = (przed, wlew, x) => przed * (1 - x) + wlew * x;

  // ── Parowanie ─────────────────────────────────────────────
  const wilg = (t, rh) => { const p = 610.94 * Math.exp((17.625 * t) / (t + 243.04)) * rh; return (0.622 * p) / (101325 - p); };
  const parowanieWzor = z => {
    const e = 25 * (powierzchnia(z) / 10000) * (wilg(cele(z).temp, 1) - wilg(z.pokojT ?? 22, (z.pokojRH ?? 50) / 100)) * 24;
    return Math.max(0, e || 0) * (OSLONY[z.oslona] || OSLONY.otwarte)[1];
  };
  const parowanie = (z, wpisy) => {
    const m = wpisy.filter(w => jest(w.parow)).sort((a, b) => b.t - a.t);
    const swoj = m.find(w => (w.oslona || z.oslona) === z.oslona);
    if (swoj) return { l: swoj.parow, zrodlo: 'pomiar' };
    if (m[0]) return { l: (m[0].parow * OSLONY[z.oslona][1]) / OSLONY[m[0].oslona][1], zrodlo: 'przeliczone' };
    return { l: parowanieWzor(z), zrodlo: 'wzor' };
  };

  // ── Woda z tego, co jest w domu ───────────────────────────
  // d = gramów (lub ml) na 100 l na 1 °dGH albo 1 °dKH, ec = µS/cm na ten 1 stopień (z przewodności molowych jonów)
  const SKLADNIKI = {
    cacl2:    { nazwa: tl('Chlorek wapnia dwuwodny'), wzor: tl('CaCl₂·2H₂O'), rola: 'ca', d: 2.6, ec: 48 },
    cacl2b:   { nazwa: tl('Chlorek wapnia bezwodny'), wzor: tl('CaCl₂'), rola: 'ca', d: 2, ec: 48 },
    caso4:    { nazwa: tl('Siarczan wapnia, gips spożywczy'), wzor: tl('CaSO₄·2H₂O'), rola: 'ca', d: 3.1, ec: 50 },
    mgso4:    { nazwa: tl('Siarczan magnezu, sól gorzka'), wzor: tl('MgSO₄·7H₂O'), rola: 'mg', d: 4.4, ec: 47 },
    mgcl2:    { nazwa: tl('Chlorek magnezu sześciowodny'), wzor: tl('MgCl₂·6H₂O'), rola: 'mg', d: 3.6, ec: 46 },
    nahco3:   { nazwa: tl('Soda oczyszczona'), wzor: tl('NaHCO₃'), rola: 'kh', d: 3, ec: 34 },
    khco3:    { nazwa: tl('Wodorowęglan potasu'), wzor: 'KHCO₃', rola: 'kh', d: 3.6, ec: 42 },
    aqualkal: { nazwa: tl('Zoolek Aqualkal'), wzor: tl('węglan potasu w płynie'), rola: 'kh', d: 3.3, ec: 42, j: 'ml' }, // 10 ml na 1 °dKH w 300 l według producenta
  };
  // Szacunek przewodności z GH i KH: brakujący ładunek uzupełniają chlorki i siarczany albo sód
  const ecZ = (gh, kh, mg = 0.25) => {
    const h = kh * 0.3566, r = gh * 0.3566 - h;
    return gh * 0.1783 * (119 * (1 - mg) + 106 * mg) + h * 44.5 + (r > 0 ? r * 78 : -r * 50);
  };
  const zDomu = (z, V) => {
    const c = cele(z), q = z.zapasy || {}, uwagi = [], G = c.gh, K = c.kh;
    const kran = q.kran ? { gh: z.kranGH, kh: z.kranKH, no3: z.kranNO3 ?? 0, mg: 0.25, ec: z.kranEC } : null;
    const znany = kran && jest(kran.gh) && jest(kran.kh);
    if (znany && !jest(kran.ec)) kran.ec = ecZ(kran.gh, kran.kh);
    const but = q.butelka && jest(q.butCa) && jest(q.butMg) && jest(q.butHCO3) ? { gh: q.butCa / 7.15 + q.butMg / 4.34, kh: q.butHCO3 / 21.8, no3: 0 } : null;
    if (but) { but.mg = but.gh ? q.butMg / 4.34 / but.gh : 0; but.ec = ecZ(but.gh, but.kh, but.mg); }
    const ro = { gh: 0, kh: 0, no3: 0, mg: 0, ec: z.roEC ?? 10 };
    const ecMax = Math.max(c.p.ec[1], c.ec * 1.25), tolG = Math.max(0.5, 0.3 * G), tolK = Math.max(0.5, 0.5 * K);

    // Najlepsza mieszanka dla danego zestawu: t = udział kranówki, b = udział wody butelkowanej, reszta to RO
    const licz = mam => {
      const zr = r => Object.keys(SKLADNIKI).filter(k => SKLADNIKI[k].rola === r && mam[k]);
      const ca = zr('ca'), mg = zr('mg'), kh = zr('kh'), T = mam.kran && znany, B = mam.butelka && but;
      let naj = null;
      for (let i = 0; i <= 100; i++) for (let j = 0; j <= (B ? 100 - i : 0); j += 2) {
        const t = i / 100, b = j / 100, o = 1 - t - b;
        if ((t && !T) || (o > 0.001 && !mam.ro)) continue;
        const w = k => (t ? t * kran[k] : 0) + (b ? b * but[k] : 0) + o * ro[k];
        const m0 = (t ? t * kran.gh * kran.mg : 0) + (b ? b * but.gh * but.mg : 0), g0 = w('gh'), c0 = g0 - m0, brakG = Math.max(0, G - g0);
        let dc = ca.length ? Math.max(0, 0.75 * G - c0) : 0, dm = mg.length ? Math.max(0, 0.25 * G - m0) : 0;
        if (dc + dm > brakG) { const s = brakG / (dc + dm); dc *= s; dm *= s; }
        if (ca.length) dc = brakG - dm; // samym wapniem też wolno dojść do GH, samym magnezem nie
        const dk = kh.length ? Math.max(0, K - w('kh')) : 0, gh = g0 + dc + dm, k = w('kh') + dk, udzialCa = gh ? (c0 + dc) / gh : 1;
        const caS = ca.filter((x, n) => n === ca.findIndex(y => SKLADNIKI[y].wzor.slice(0, 5) === SKLADNIKI[x].wzor.slice(0, 5))); // chlorek i siarczan po połowie
        const dod = [...caS.map(x => [x, dc / caS.length]), [mg[0], dm], [kh[0], dk]].filter(([x, st]) => x && st > 0.02);
        const ec = w('ec') + dod.reduce((s, [x, st]) => s + st * SKLADNIKI[x].ec, 0), no3 = w('no3');
        const ok = Math.abs(gh - G) <= tolG && Math.abs(k - K) <= tolK && ec <= ecMax && no3 <= c.no3Ryb / 2 && (G < 1 || udzialCa >= 0.5);
        const koszt = (ok ? 0 : 100) + Math.abs(gh - G) / Math.max(1, G) + Math.abs(k - K) / Math.max(1, K) + (G >= 1 ? 0.2 * Math.max(0, udzialCa - 0.85) + Math.max(0, 0.5 - udzialCa) : 0) + Math.max(0, ec / ecMax - 1) + 0.05 * t + 0.08 * b;
        if (!naj || koszt < naj.koszt - 1e-9) naj = { ok, koszt, t, b, o, gh, kh: k, ec, no3, udzialCa, dod };
      }
      return naj;
    };

    const n = licz(q), cos = q.kran || q.ro || q.butelka;
    if (n?.ok) {
      const s = V / 100, skladniki = [n.o > 0.001 && { co: tl('Woda RO'), ile: V * n.o, j: 'l' }, n.t > 0 && { co: tl('Kranówka'), ile: V * n.t, j: 'l' }, n.b > 0 && { co: tl('Woda butelkowana'), ile: V * n.b, j: 'l' },
        ...n.dod.map(([k, st]) => ({ co: `${SKLADNIKI[k].nazwa}${SKLADNIKI[k].j ? '' : ` ${SKLADNIKI[k].wzor}`}`, ile: st * SKLADNIKI[k].d * s, j: SKLADNIKI[k].j || 'g' }))].filter(Boolean);
      const ma = r => n.dod.some(([k]) => SKLADNIKI[k].rola === r);
      if (n.dod.length > 1) uwagi.push(tl('Każdy składnik rozpuść osobno w szklance wody RO i wlewaj po kolei, mieszając. Stężone roztwory zlane razem dadzą biały osad.'));
      if (G >= 1 && n.udzialCa > 0.95) uwagi.push(tl('W tej wodzie prawie nie ma magnezu. Na start wystarczy, ale dokup siarczan magnezu (sól gorzką).'));
      if (n.t > 0 && !jest(z.kranEC)) uwagi.push(tl('Przewodność kranówki oszacowałem z GH i KH. Zmierz ją miernikiem.'));
      if (n.t > 0 && !jest(z.kranNO3)) uwagi.push(tl('Nie znam azotanów w kranówce. Liczę je jako 0, więc wpisz wynik testu.'));
      if (n.b > 0) uwagi.push(tl('Wodę butelkowaną policzyłem z etykiety. Gazowaną najpierw odgazuj.'));
      if (n.dod.some(([k]) => k === 'aqualkal')) uwagi.push(tl('Aqualkal rozcieńcz wodą 1:100 i dodawaj małymi porcjami. Podnosi pH mocniej niż soda.'));
      if (q.k2so4) uwagi.push(tl`Siarczan potasu nie podnosi GH ani KH, więc nie jest tu potrzebny. Możesz go dać dla roślin: ${Jezyk.liczba(s)} g na tę porcję to około 4,5 mg/l potasu i 18 µS/cm.`);
      if (Math.abs(n.ec - c.ec) > 0.25 * c.ec) uwagi.push(tl`Przewodność wynika tu z GH i KH, dlatego różni się od celu ${Math.round(c.ec)} µS/cm.`);
      if (ma('ca') || ma('mg')) uwagi.push(tl('Używaj czystych soli, spożywczych lub „czda”. Pochłaniacz wilgoci, sól drogowa i gips budowlany się nie nadają.'));
      return { skladniki, ec: n.ec, gh: n.gh, kh: n.kh, no3: n.no3, uwagi, brak: null, kran: V * n.t, werdykt: n.t >= 0.999 ? tl('Da się na samej kranówce') : n.t > 0 ? tl('Da się, tylko dolej kranówki') : tl('Da się z tego, co masz') };
    }

    // Czego brakuje: najmniejszy zestaw zakupów, który daje wynik w tolerancji
    const zakupy = [], pusto = !Object.keys(SKLADNIKI).some(k => q[k]) && !cos;
    if (!pusto) {
      const kand = ['mgso4', 'nahco3', 'cacl2', 'ro'].filter(k => !q[k] && !(k === 'cacl2' && q.cacl2b));
      const zest = Array.from({ length: 1 << kand.length }, (_, m) => kand.filter((_, i) => m & (1 << i))).filter(x => x.length).sort((a, b) => a.length - b.length);
      zakupy.push(...(zest.find(x => licz({ ...q, ...Object.fromEntries(x.map(k => [k, true])) })?.ok) || []));
      if (kran && !znany) uwagi.push(tl('Kranówka też może wystarczyć, ale nie znam jej twardości. Wpisz jej GH i KH, a policzę, ile jej dolać.'));
      if (q.butelka && !but) uwagi.push(tl('Przepisz z etykiety wody butelkowanej wapń, magnez i wodorowęglany, wtedy wezmę ją pod uwagę.'));
      if (kran && znany && !q.ro && zakupy.includes('ro')) uwagi.push(tl`Sama kranówka (GH ${kran.gh}, KH ${kran.kh}) nie pasuje do celu, więc trzeba ją rozcieńczyć.`);
    }
    return { skladniki: [], ec: null, gh: null, kh: null, no3: 0, uwagi, brak: pusto ? tl('co masz w domu') : tl('składniki, których brakuje w domu'), pusto, zakupy, bezTestu: !!(kran && !znany) };
  };

  // ── Woda do podmiany ──────────────────────────────────────
  // Zwraca: skladniki [{co, ile, j}], ec, gh, kh, no3 mieszanki (null = nieznane), uwagi, brak = czego nie wpisano
  const przepis = (z, V) => {
    const c = cele(z), ro = z.roEC ?? 10, w = { skladniki: [], ec: null, gh: null, kh: null, no3: 0, uwagi: [], brak: null };
    const m = z.metoda || 'sol';
    if (m === 'dom') Object.assign(w, zDomu(z, V));
    else if (m === 'samkran') {
      if (!jest(z.kranEC)) w.brak = tl('przewodność kranówki');
      w.skladniki = [{ co: tl('Kranówka'), ile: V, j: 'l' }];
      Object.assign(w, { ec: z.kranEC ?? null, gh: z.kranGH ?? null, kh: z.kranKH ?? null, no3: z.kranNO3 ?? 0 });
    } else if (m === 'kran' || m === 'odpad') {
      const zr = m === 'kran' ? 'kran' : 'odpad', E = z[zr + 'EC'], nazwa = m === 'kran' ? tl('Kranówka') : tl('Odpad z RO');
      if (!jest(E)) return { ...w, brak: m === 'kran' ? tl('przewodność kranówki') : tl('przewodność odpadu z RO') };
      const u = E <= c.ec ? 0 : zakres((E - c.ec) / (E - ro), 0, 1);
      w.skladniki = [{ co: tl('Woda RO'), ile: V * u, j: 'l' }, { co: nazwa, ile: V * (1 - u), j: 'l' }];
      w.ec = E * (1 - u) + ro * u; w.udzialRO = u;
      for (const k of ['GH', 'KH', 'NO3']) w[k.toLowerCase()] = jest(z[zr + k]) ? z[zr + k] * (1 - u) : null;
      if (E <= c.ec) w.uwagi.push(tl`${nazwa} ma już przewodność nie wyższą niż cel, więc RO nie jest potrzebne.`);
      if (w.no3 === null) { w.no3 = 0; w.uwagi.push(tl`Nie znam azotanów w wodzie „${nazwa.toLowerCase()}”. Liczę je jako 0, więc wpisz wynik testu.`); }
    } else if (m === 'zwiazki') {
      const s = V / 100, bez = z.cacl2 === 'bezwodny' ? 0.755 : 1;
      w.skladniki = [{ co: tl('Woda RO'), ile: V, j: 'l' },
        { co: bez === 1 ? tl('Chlorek wapnia CaCl₂·2H₂O') : tl('Chlorek wapnia bezwodny'), ile: c.gh * 0.375 * 2.6 * s * bez, j: 'g' },
        { co: tl('Siarczan wapnia CaSO₄·2H₂O'), ile: c.gh * 0.375 * 3.1 * s, j: 'g' },
        { co: tl('Siarczan magnezu MgSO₄·7H₂O'), ile: c.gh * 0.25 * 4.4 * s, j: 'g' },
        { co: tl('Wodorowęglan sodu NaHCO₃'), ile: c.kh * 3 * s, j: 'g' }].filter(x => x.ile > 0);
      Object.assign(w, { ec: ro + c.gh * (0.375 * 48 + 0.375 * 50 + 0.25 * 47) + c.kh * 34, gh: c.gh, kh: c.kh });
      w.uwagi.push(tl('Tu o przewodności decydują cele GH i KH. Wynik jest teoretyczny i w praktyce wyjdzie trochę niższy.'));
    } else {
      const M = MINERALY[z.mineral];
      if (!M) return { ...w, brak: tl('produkt mineralny') };
      const k = z.mineral === 'inny' || !M.k ? z.mk ?? M.k : M.k, gh = z.mineral === 'inny' ? z.mgh ?? null : M.gh, kh = z.mineral === 'inny' ? z.mkh ?? null : M.kh;
      let g = null;
      if (k > 0) g = (V * Math.max(0, c.ec - ro)) / k;
      else if (gh > 0) { g = (V * c.gh) / gh; w.uwagi.push(tl('Producent nie podaje wpływu na przewodność, więc dawka jest policzona z GH.')); }
      else if (M.dawka) { g = V * M.dawka; w.uwagi.push(tl('To dawka producenta (15 g na 100 l). Zmierz przewodność i wpisz współczynnik, wtedy policzę dokładnie.')); }
      else return { ...w, brak: tl('współczynnik soli (µS/cm na 1 g/l)') };
      w.skladniki = [{ co: tl('Woda RO'), ile: V, j: 'l' }, { co: M.nazwa, ile: g, j: 'g' }];
      w.ec = k > 0 ? Math.max(c.ec, ro) : null; w.gh = jest(gh) ? (g / V) * gh : null; w.kh = jest(kh) ? (g / V) * kh : null;
    }
    const zPO4 = m === 'odpad' ? 'odpad' : 'kran', litrow = w.skladniki.find(s => s.co === (m === 'odpad' ? tl('Odpad z RO') : tl('Kranówka')))?.ile ?? 0;
    w.po4 = V > 0 ? (litrow / V) * (z[zPO4 + 'PO4'] ?? 0) : 0;
    if (z.chloramina && (m === 'samkran' || m === 'kran' || m === 'odpad' || w.kran > 0)) w.uwagi.push(tl('Kranówka z chloraminą: samo napowietrzanie jej nie usunie. Użyj uzdatniacza, który wiąże też amoniak, np. Aquael Water Defender.'));
    return w;
  };

  // ── Pomiary ───────────────────────────────────────────────
  const POLA = ['temp', 'ec', 'ph', 'nh4', 'no2', 'no3', 'kh', 'gh', 'cl', 'po4'];
  const ostatnie = wpisy => {
    const o = {};
    for (const w of [...wpisy].sort((a, b) => a.t - b.t)) for (const k of POLA) if (jest(w[k])) { if (o[k]) o[k].poprz = undefined; o[k] = { v: w[k], t: w.t, poprz: o[k] && { v: o[k].v, t: o[k].t } }; }
    return o;
  };
  const NH4_ZERO = 0.05, NO2_ZERO = 0.01;

  // Tempo przyrostu NO₃ albo PO₄ (mg/l dziennie, przy dzisiejszym karmieniu) między testami, z uwzględnieniem podmian i zmian porcji po drodze
  const przyrost = (z, wpisy, wlew = 0, zw = 'no3') => { // zw: 'no3' albo 'po4'
    const s = [...wpisy].sort((a, b) => a.t - b.t), t = s.filter(w => jest(w[zw])).slice(-4), ob = obciazenie(z), wl = typeof wlew === 'function' ? wlew : () => wlew;
    let suma = 0, dni = 0;
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i], d = (b.t - a.t) / DZIEN;
      if (d < 0.9 || d > 30) continue;
      let c0 = a[zw], c1 = 0, kiedy = a.t; // stan przy tempie 0 oraz wrażliwość na tempo 1
      for (const p of s.filter(w => w.typ === 'podmiana' && w.l > 0 && w.t > a.t && w.t <= b.t)) {
        const x = Math.min(1, p.l / litry(zNa(z, p.t)));
        c1 += ob.calka(kiedy, p.t); kiedy = p.t;
        c0 = poPodmianie(c0, wl(p.t) || 0, x); c1 *= 1 - x;
      }
      c1 += ob.calka(kiedy, b.t); const waga = ob.calka(a.t, b.t); // przy stałym karmieniu to po prostu dni
      if (c1 > 0.05) { suma += ((b[zw] - c0) / c1) * waga; dni += waga; }
    }
    return dni ? { g: Math.max(0, suma / dni), dni, surowe: suma / dni } : null;
  };

  // Tempo wzrostu przewodności (µS/cm dziennie). Sole przybywają z pokarmu i odchodów: około 1 µS/cm na każdy 1 mg/l NO₃ (propozycja, z przewodności jonów).
  // Ten szacunek waży tyle co 2 dni pomiarów, więc im dłużej ktoś mierzy, tym bardziej liczą się jego wyniki.
  const EC_NO3 = 1, EC_WAGA = 2, EC_DNI = 14;
  const przyrostEC = (z, wpisy, wlew, no3) => {
    const ob = obciazenie(z), wl = typeof wlew === 'function' ? wlew : () => wlew, s = [...wpisy].sort((a, b) => a.t - b.t), podm = s.filter(w => w.typ === 'podmiana' && w.l > 0), szac = EC_NO3 * (no3 || 0);
    const miedzy = (a, b) => podm.filter(p => p.t > a.t && p.t <= b.t);
    // z kilku wyników w ciągu 12 godzin, bez podmiany między nimi, liczy się ostatni (poprawka albo pomiar po dolewce)
    const t = s.filter(w => jest(w.ec)).filter((w, i, l) => !l[i + 1] || l[i + 1].t - w.t > DZIEN / 2 || miedzy(w, l[i + 1]).length).slice(-8);
    let suma = 0, dni = 0;
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i], d = (b.t - a.t) / DZIEN, pp = miedzy(a, b);
      if (d < 0.9 || d > 30 || pp.some(p => !jest(p.ecW ?? wl(p.t)))) continue;
      let c0 = a.ec, c1 = 0, kiedy = a.t; // jak w przyrost()
      for (const p of pp) { const x = Math.min(1, p.l / litry(zNa(z, p.t))); c1 = (c1 + ob.calka(kiedy, p.t)) * (1 - x); kiedy = p.t; c0 = poPodmianie(c0, p.ecW ?? wl(p.t), x); }
      c1 += ob.calka(kiedy, b.t); const waga = ob.calka(a.t, b.t);
      if (c1 > 0.05) { suma += ((b.ec - c0) / c1) * waga; dni += waga; }
    }
    const g = (suma + szac * EC_WAGA) / (dni + EC_WAGA);
    return { g: zakres(g, 0, 0.05 * (t.at(-1)?.ec ?? 0)), dni }; // najwyżej 5% dziennie, żeby jeden błędny wynik nie zepsuł planu
  };

  // Tempo, gdy nie ma dwóch testów: stężenie utrzymuje się przy dotychczasowych podmianach, więc tyle samo przybywa, ile one zabierają (propozycja).
  // Bez podmian przyjmuje 1/30 dziennie, a przybyć nie może więcej, niż daje pokarm.
  const tempoZRownowagi = (z, wpisy, k) => {
    const o = ostatnie(wpisy)[k]; if (!o || !(o.v > 0)) return 0;
    const ob = obciazenie(z), OKNO = 30 * DZIEN, l = wpisy.filter(w => w.typ === 'podmiana' && w.l > 0 && w.t <= o.t && w.t > o.t - OKNO), od = Math.min(...l.map(w => w.t));
    const x = l.reduce((s, w) => s + Math.min(1, w.l / (litry(zNa(z, w.t)) || 1)), 0), dni = Math.max(7, (o.t - od) / DZIEN);
    const ubywa = l.length ? x / dni : z.zwyklaL > 0 && z.zwyklaDni > 0 ? z.zwyklaL / (litry(z) || 1) / z.zwyklaDni : 0;
    const g = (o.v * zakres(ubywa, 1 / 30, 0.5)) / Math.max(GLODOWKA, ob.calka(o.t - 14 * DZIEN, o.t) / 14);
    return ob.teraz > 0 ? Math.min(g, ob.teraz * AZOT[k]) : g;
  };
  const AZOT = { no3: 1, nh4: 18 / 62, no2: 46 / 62 }; // ta sama ilość azotu w różnej postaci
  // Spadek pH dziennie. Własne wyniki bez podmiany po drodze ważą więcej niż wartość startowa: 0,1 przy KH poniżej 1, inaczej 0,03 (propozycja).
  const PH = { spadek: 0.1, zBuforem: 0.03, max: 0.3, dno: 5 };
  const spadekPH = (z, wpisy, kh) => {
    const ob = obciazenie(z), s = [...wpisy].sort((a, b) => a.t - b.t), t = s.filter(w => jest(w.ph)).slice(-8); let suma = 0, dni = 0;
    for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i], d = (b.t - a.t) / DZIEN; if (d < 0.9 || d > 14 || s.some(w => w.typ === 'podmiana' && w.t >= a.t && w.t <= b.t)) continue; suma += a.ph - b.ph; dni += ob.calka(a.t, b.t); }
    return zakres((suma + 2 * (jest(kh) && kh < 1 ? PH.spadek : PH.zBuforem)) / (dni + 2), 0, PH.max);
  };

  const dojrzalosc = wpisy => {
    const s = wpisy.filter(w => jest(w.nh4) && jest(w.no2)).sort((a, b) => b.t - a.t);
    if (!s.length) return { stan: 'nieznany', dni: 0 };
    const zero = w => w.nh4 <= NH4_ZERO && w.no2 <= NO2_ZERO;
    if (!zero(s[0])) return { stan: 'niedojrzaly', dni: 0 };
    let i = 0; while (i + 1 < s.length && zero(s[i + 1])) i++;
    const dni = (s[0].t - s[i].t) / DZIEN;
    return { stan: dni >= 7 ? 'dojrzaly' : 'potwierdzanie', dni };
  };

  // ── Harmonogram (propozycja): [stabilne, nowe lub po zmianach] w dniach
  const HARMONOGRAM = { nh4: [30, 1], no2: [30, 1], no3: [7, 3.5], kh: [14, 7], ph: [7, 1], ec: [3.5, 1], temp: [1, 1], gh: [30, 14] };
  const harmonogram = (z, wpisy, teraz) => {
    const wiek = z.start ? (teraz - new Date(z.start + 'T12:00').getTime()) / DZIEN : null, doj = dojrzalosc(wpisy), o = ostatnie(wpisy);
    const sw = swiezaZmiana(z, teraz), nowe = (t, dni) => t !== null && teraz - t < dni * DZIEN;
    const powod = PROFILE[z.profil]?.odlow ? tl('ryby z odłowu') : nowe(sw.filtr, 30) ? tl('w ostatnich 30 dniach zmienił się filtr') : nowe(sw.ryby, 14) ? tl('w ostatnich 14 dniach przybyło ryb') : wiek !== null && wiek < 60 ? tl('akwarium ma mniej niż 60 dni') : doj.stan !== 'dojrzaly' ? tl('dojrzałość filtra niepotwierdzona (7 dni z NH₃/NH₄ i NO₂ równym 0)') : null;
    const lista = Object.entries({ ...HARMONOGRAM, ...(z.glony?.on ? { po4: [GLONY.dni, GLONY.dni] } : {}) }).map(([k, d]) => {
      const co = d[powod ? 1 : 0], t = o[k]?.t ?? null, termin = t === null ? teraz : t + co * DZIEN;
      return { k, co, t, termin, pora: termin - teraz < DZIEN * 0.25 };
    });
    return { czeste: !!powod, powod, niedojrzaly: powod === tl('dojrzałość filtra niepotwierdzona (7 dni z NH₃/NH₄ i NO₂ równym 0)'), lista };
  };

  // ── Plan podmian ──────────────────────────────────────────
  const start = z => { // zanim są pomiary (propozycja na podstawie zaleceń z forów)
    const p = PROFILE[z.profil] || PROFILE.dorosle, gesto = (obsada(z) ?? 99) < 50;
    if (p.mlode) return { x: 0.5, n: 1 };
    if (p.odlow) return { x: 0.25, n: 3.5 };
    if (z.wystroj !== 'ozdobne') return { x: 0.5, n: 3 };
    return gesto ? { x: 0.5, n: 3.5 } : { x: 0.3, n: 7 };
  };

  // Jeden krok: ile podmienić przy danym stanie wody
  const krok = (s, st) => {
    const { Cmax, Cryb, Cin, ECin, g, xmax, baza, kwas, alarm, fosfor } = s, { C, EC, P } = st;
    let { x, n } = baza;
    if (jest(C) && jest(g) && C > Cmax && C > Cin) x = Math.max(x, (C - Math.max(Cin, Cmax - g * n)) / (C - Cin));
    if (fosfor && jest(P) && P > fosfor.max && P > fosfor.wlew) x = Math.max(x, (P - Math.max(fosfor.wlew, fosfor.max - fosfor.g * n)) / (P - fosfor.wlew));
    if (alarm) { x = Math.max(x, 0.3); n = 1; }
    const lim = [{ x: xmax, p: xmax < 0.5 ? tl('Ryby z odłowu: najwyżej 25% naraz.') : tl('Najwyżej połowa wody naraz.') }];
    if (jest(C) && C > 2 * Cryb) lim.push({ x: 0.3, p: tl('Azotany są wysokie, więc schodzimy stopniowo, po najwyżej 30%.') });
    if (jest(EC) && jest(ECin) && Math.abs(EC - ECin) > 1) lim.push({ x: (0.2 * EC) / Math.abs(EC - ECin), p: tl('Przewodność nie zmieni się o więcej niż 20% naraz.') });
    if (kwas) lim.push({ x: 0.125, p: kwas });
    const naj = lim.reduce((a, b) => (b.x < a.x ? b : a));
    const uciety = naj.x < x - 0.005;
    if (uciety) { x = naj.x; n = Math.min(n, kwas || alarm ? 1 : 2); }
    return { x: zakres(x, 0.05, 0.9), n, uciety, powod: uciety ? naj.p : null };
  };

  const plan = (zb, wpisy, teraz) => {
    let z = zb;
    const V = litry(z), c = cele(z), o = ostatnie(wpisy), kar = karmienie(z);
    const swieze = (k, d) => o[k] && teraz - o[k].t <= d * DZIEN ? o[k].v : null, ob = obciazenie(z), doTeraz = wpisy.filter(q => q.t <= teraz);
    // Stan na teraz: ostatni wynik + przyrost od niego − podmiany po drodze. Dalej niż dniMax nie zgadujemy.
    const policz = (k, tempo, wlew, dniMax = EC_DNI) => {
      if (!o[k]) return null;
      let v = o[k].v, k0 = o[k].t; const ile = a => tempo * ob.calka(k0, Math.min(a, k0 + dniMax * DZIEN));
      for (const p of doTeraz.filter(q => q.typ === 'podmiana' && q.l > 0 && q.t > o[k].t).sort((a, b) => a.t - b.t)) {
        v = Math.max(0, v + ile(p.t)); v = poPodmianie(v, (k === 'ec' && jest(p.ecW) ? p.ecW : wlew(p.t)) ?? v, Math.min(1, p.l / (litry(zNa(z, p.t)) || 1))); k0 = p.t;
      }
      return Math.max(0, v + ile(teraz));
    };
    // NH₄ i NO₂: zmierzone zero zostaje zerem, a dodatni wynik rośnie w tempie z testów albo z podmian
    const tempoN = k => (o[k]?.v > (k === 'nh4' ? NH4_ZERO : NO2_ZERO) ? Math.max(tempoZRownowagi(z, doTeraz, k), Math.min(ob.teraz * AZOT[k] || Infinity, przyrost(z, doTeraz, 0, k)?.g ?? 0)) : 0);
    const gNH4 = tempoN('nh4'), gNO2 = tempoN('no2'), szNH4 = policz('nh4', gNH4, () => 0), szNO2 = policz('no2', gNO2, () => 0);
    // Szacunek może ostrzeżenie dodać, ale nigdy nie wyciszy tego, co wyszło w teście
    const gorsze = (k, sz) => (o[k] && teraz - o[k].t <= EC_DNI * DZIEN ? Math.max(o[k].v, sz) : null);
    const ph = o.ph?.v ?? null, nh4 = swieze('nh4', 7), t = o.temp?.v ?? c.temp;
    // Kwaśna woda i niepewny NH₃/NH₄: duża podmiana podniosłaby pH i uwolniła NH₃
    const kwas = jest(ph) && ph < 6.5 && !c.p.odlow && (nh4 === null || nh4 > NH4_ZERO)
      ? nh4 === null ? tl('Woda jest kwaśna, a nie ma świeżego pomiaru NH₃/NH₄. Duża podmiana mogłaby podnieść pH i uwolnić toksyczny amoniak.')
        : tl('W kwaśnej wodzie jest NH₃/NH₄. Duża podmiana mogłaby podnieść pH i uwolnić toksyczny amoniak.') : null;
    const nh4A = gorsze('nh4', szNH4), no2A = gorsze('no2', szNO2), nh3 = jest(nh4A) && jest(ph) ? nh4A * udzialNH3(ph, t) : null; // pH z testu, bo wyliczony spadek pH zaniżałby NH₃
    const alarm = (jest(nh4A) && nh4A >= 1) || (jest(nh3) && nh3 >= 0.02) || (jest(no2A) && no2A > NO2_ZERO);
    // Bezpieczeństwo ryb ma pierwszeństwo: przy alarmie przełącznik glonów nie wpływa na plan
    const glonyStop = !!z.glony?.on && !!(kwas || alarm);
    if (glonyStop) { z = bezGlonow(z); Object.assign(c, cele(z)); }
    // Wtedy przepis z czystych składników jest bez sody, bo podniosłaby pH
    let w = przepis(z, 100), zw = z, bezSody = false;
    if (kwas && (z.metoda === 'dom' || z.metoda === 'zwiazki') && !w.brak && w.kh > 0) {
      const z0 = { ...z, cele: { ...z.cele, kh: 0 } }, w0 = przepis(z0, 100);
      if (!w0.brak && w0.kh < w.kh) { w = w0; zw = z0; bezSody = true; }
    }
    const Cin = w.no3 || 0, ECin = w.ec ?? (w.brak ? c.ec : null);
    const glonyWoda = c.no3 < c.no3Ryb && c.no3 <= Cin; // nowa woda ma za dużo NO₃ na niższy cel, więc zostaje limit dla ryb
    if (glonyWoda) c.no3 = c.no3Ryb;
    // Dawne podmiany liczymy z wody, jaką wtedy przygotowywano
    const woda = new Map(), wlewNa = (k, dzis) => q => { const zt = zNa(z, q); if (!jest(dzis) || tenPrzepis(zt, z)) return dzis; if (!woda.has(zt)) woda.set(zt, przepis(zt, 100)); const v = woda.get(zt)[k]; return jest(v) ? v : dzis; };
    const no3W = wlewNa('no3', Cin), ecWl = wlewNa('ec', ECin);
    const pr = przyrost(z, wpisy, no3W), g = pr ? pr.g : null, gSz = g ?? tempoZRownowagi(z, doTeraz, 'no3');
    const xmax = c.p.odlow ? 0.25 : 0.5;

    let baza, zrodlo, niewykonalne = false;
    if (g !== null && c.no3 > Cin) {
      zrodlo = 'pomiary';
      const n = [7, 4, 3, 2, 1].find(n => (g * n) / (c.no3 - Cin) <= xmax);
      baza = n ? { n, x: Math.max((g * n) / (c.no3 - Cin), (0.2 * n) / 7) } : { n: 1, x: xmax };
      niewykonalne = !n;
    } else { zrodlo = 'start'; baza = start(z); niewykonalne = c.no3 <= Cin; }

    // Fosforany z testów: plan spełnia ostrzejszy z dwóch celów, o ile podmiany w ogóle dają radę
    const Pin = w.po4 || 0, gP = c.po4 ? przyrost(z, wpisy, Pin, 'po4')?.g ?? null : null, luz = c.po4 - Pin;
    const po4Nierealne = !!c.po4 && (luz <= 0 || (gP ?? 0) / luz > xmax);
    let fosfor = null, przezPO4 = false;
    if (c.po4 && !po4Nierealne) {
      fosfor = { max: c.po4, wlew: Pin, g: gP ?? 0 };
      if (gP > 0) {
        const nP = [7, 4, 3, 2, 1].find(n => (gP * n) / luz <= xmax), n = Math.min(baza.n, nP), x = Math.min(xmax, Math.max((baza.x * n) / baza.n, (gP * n) / luz));
        przezPO4 = n < baza.n || x > baza.x + 0.005; baza = { n, x };
      }
    }
    const s = { Cmax: c.no3, Cryb: c.no3Ryb, fosfor, Cin, ECin, g, xmax, baza, kwas, alarm };

    // stan „na teraz”: ostatni test + przyrost − podmiany po teście
    const gEC = przyrostEC(z, doTeraz, ecWl, g ?? (ob.teraz || kar.no3));
    const C = policz('no3', gSz, no3W, Infinity), EC = policz('ec', gEC.g, ecWl), P = c.po4 ? policz('po4', gP ?? 0, () => Pin, Infinity) : null, kr = krok(s, { C, EC, P });
    // Azot, który filtr przerabia, zjada KH, a bez KH spada pH. Podmiana cofa spadek do ostatniego wyniku, bo pH po niej trzeba zmierzyć.
    const KH = policz('kh', -0.09 * (g ?? (ob.teraz || gSz)), () => w.kh), pod = doTeraz.filter(q => q.typ === 'podmiana').reduce((m, q) => Math.max(m, q.t), 0);
    const gPH = spadekPH(z, doTeraz, KH), phOd = o.ph ? Math.max(o.ph.t, pod) : 0, PHt = o.ph ? Math.max(Math.min(o.ph.v, PH.dno), o.ph.v - gPH * ob.calka(phOd, Math.min(teraz, phOd + EC_DNI * DZIEN))) : null;
    const sz = { ec: EC, no3: C, nh4: szNH4, no2: szNO2, kh: KH, ph: PHt }, tempo = { ec: gEC.g, no3: gSz, nh4: gNH4, no2: gNO2, ph: -gPH };
    const ost = wpisy.filter(q => q.typ === 'podmiana').sort((a, b) => b.t - a.t)[0] || null;
    let termin = ost ? ost.t + kr.n * DZIEN : teraz;
    if (jest(C) && g > 0 && !kwas) termin = Math.min(termin, teraz + Math.max(0, (c.no3 - C) / g) * DZIEN);
    if (jest(C) && C > c.no3 && ost && teraz - ost.t > 0.75 * DZIEN && !kwas) termin = Math.min(termin, teraz);
    const l = Math.max(1, Math.round(V * kr.x));

    // ile pokarmu udźwignie podmiana 50% co 2 dni (odłów: 25% co 2 dni)
    const gmax = (xmax / 2) * Math.max(0, c.no3Ryb - Cin), naGram = kar.g ? kar.no3 / kar.g : 0;
    const gKar = g ?? kar.no3, karmMax = kar.g && gKar > 0 ? (g !== null ? (kar.g * gmax) / g : gmax / naGram) : null;
    return { V, l, zw, zef: z, limit: c.no3, limitRyb: c.no3Ryb, glonyStop, glonyWoda, P, Pin, gP, po4Nierealne, przezPO4, bezSody, x: kr.x, n: kr.n, termin, zrodlo, powod: kr.powod, uciety: kr.uciety, niewykonalne, kwas, kwasNh4: !!kwas && nh4 !== null, alarm, sz, tempo, phPoPodmianie: !!o.ph && pod > o.ph.t, nh4A, no2A, g, gKarm: ob.teraz || kar.no3, C, EC, gEC: gEC.g, gECdni: gEC.dni, ECin, Cin, nh3, ost, karmMax, s, po: { ec: jest(EC) && jest(ECin) ? poPodmianie(EC, ECin, kr.x) : null, no3: jest(C) ? poPodmianie(C, Cin, kr.x) : null } };
  };

  // Prognoza: te same reguły powtarzane w kolejnych dniach. zwyczaj = {x, n} do porównania.
  const prognoza = (p, dni, zwyczaj) => {
    const tor = regula => {
      const pkt = []; let C = p.C, EC = p.EC, P = p.P, nast = 0;
      for (let d = 0; d <= dni; d++) {
        if (d && jest(C)) C += p.g ?? p.tempo?.no3 ?? 0;
        if (d && jest(EC)) EC += p.gEC ?? 0;
        if (d && jest(P)) P += p.gP ?? 0;
        pkt.push({ d, no3: C, ec: EC });
        if (d >= nast - 1e-9) { const r = regula({ C, EC, P }); if (jest(P)) P = poPodmianie(P, p.Pin, r.x); if (jest(C)) C = poPodmianie(C, p.Cin, r.x); if (jest(EC) && jest(p.ECin)) EC = poPodmianie(EC, p.ECin, r.x); nast = Math.max(d + 1, nast + r.n); }
      }
      return pkt;
    };
    return { plan: tor(st => krok(p.s, st)), zwyczaj: zwyczaj ? tor(() => zwyczaj) : null };
  };

  // Kiedy tor prognozy trafia w cel na stałe. stan: zostaje, wchodzi (za d dni), wychodzi (za d dni), nigdy
  const dojscie = (tor, wCelu) => {
    const poza = tor.filter(x => !wCelu(x));
    if (!poza.length) return { stan: 'zostaje' };
    if (!wCelu(tor.at(-1))) return wCelu(tor[0]) ? { stan: 'wychodzi', d: poza[0].d } : { stan: 'nigdy' };
    return wCelu(tor[0]) ? { stan: 'zostaje' } : { stan: 'wchodzi', d: poza.at(-1).d + 1 };
  };

  // ── Dzień po dniu ─────────────────────────────────────────
  // Wartości na podane chwile, policzone tylko z tego, co było wtedy wpisane i jakie dane akwarium wtedy obowiązywały
  const dni = (z, wpisy, chwile) => chwile.map(t => {
    const zt = zNa(z, t), W = wpisy.filter(w => w.t <= t), p = plan(zt, W, t), o = ostatnie(W);
    return { t, sz: p.sz, o, g: karmienie(zt).g, ile: zt.ile ?? null };
  });

  // ── Filtracja ─────────────────────────────────────────────
  const filtracja = z => {
    const f = z.filtry || [], V = litry(z) || 1;
    const q = f.reduce((s, x) => s + (jest(x.zmierzony) ? x.zmierzony : (x.przeplyw || 0) * 0.6), 0); // 60% wartości z pudełka: propozycja
    const m = f.reduce((s, x) => s + (x.media || 0), 0);
    return { przeplyw: q, obrot: q / V, media: m, procent: (100 * m) / V, zmierzony: f.length > 0 && f.every(x => jest(x.zmierzony) || !x.przeplyw) };
  };

  // ── Oceny i ostrzeżenia ───────────────────────────────────
  const ocena = (k, v, z) => { // 'ok' | 'info' | 'uwaga' | 'alarm'
    if (!jest(v)) return null;
    const c = cele(z), p = c.p, poza = (r, m = 0) => v < r[0] - m || v > r[1] + m;
    if (k === 'temp') return v < 27 || v > 32 ? 'alarm' : poza(p.temp) ? 'info' : 'ok';
    if (k === 'nh4') return v >= 1 ? 'alarm' : v > NH4_ZERO ? 'uwaga' : 'ok';
    if (k === 'no2') return v > NO2_ZERO ? 'alarm' : 'ok';
    if (k === 'no3') return v > 2 * c.no3Ryb ? 'alarm' : v > c.no3Ryb ? 'uwaga' : v > c.no3 ? 'info' : 'ok';
    if (k === 'po4') return c.po4 && v > c.po4 ? 'uwaga' : 'ok'; // bez przełącznika tylko zapis, bez ocen
    if (k === 'ph') return poza(p.ph, 0.5) ? 'uwaga' : poza(p.ph) ? 'info' : 'ok';
    if (k === 'kh') return p.odlow || !p.kh[0] ? (v > p.kh[1] + 1 ? 'info' : 'ok') : v < 1 ? 'uwaga' : poza(p.kh) ? 'info' : 'ok';
    if (k === 'ec') return p.odlow || z.profil === 'tarlo' ? (v > p.ec[1] * 1.25 ? 'uwaga' : poza(p.ec) ? 'info' : 'ok') : v > 1200 ? 'uwaga' : poza(p.ec) ? 'info' : 'ok';
    return poza(p.gh) ? 'info' : 'ok';
  };

  const ostrzezenia = (z, wpisy, teraz) => {
    const o = ostatnie(wpisy), p = plan(z, wpisy, teraz), c = cele(p.zef), a = [], f1 = Jezyk.liczba;
    const dod = (poz, tytul, tresc) => a.push({ poz, tytul, tresc });
    const ph = o.ph?.v, nh4 = p.nh4A ?? o.nh4?.v, no2 = p.no2A ?? o.no2?.v, odlow = c.p.odlow;
    const okolo = (k, v, m) => (v > o[k].v * 1.05 + 0.005 ? tl('około ') : '') + f1(v, m); // więcej niż w teście = szacunek na dziś
    if (o.no2 && no2 > NO2_ZERO) dod('alarm', tl`Azotyny ${okolo('no2', no2, 2)} mg/l`, tl`Zmniejsz karmienie, podmieniaj codziennie i testuj co dzień. Szybki oddech lub łapanie powietrza to objawy zatrucia.${(o.cl?.v ?? 0) < 20 ? tl(' W wodzie z RO brakuje chlorków, które osłaniają skrzela, więc ryzyko jest większe.') : ''}`);
    if (jest(p.nh3) && p.nh3 >= 0.02) dod('alarm', tl`Toksyczny amoniak ${f1(p.nh3, 3)} mg/l`, tl('Przerwij karmienie na dzień, podmień wodę o takim samym lub niższym pH i zwiększ napowietrzanie.'));
    else if (nh4 >= 1) dod('alarm', `NH₃/NH₄ ${okolo('nh4', nh4, 2)} mg/l`, tl`Filtr nie nadąża.${ph < 7 ? tl(' Przy tym pH amoniak jest mało toksyczny, ale stanie się groźny, gdy pH wzrośnie.') : ''} Ogranicz karmienie i podmieniaj małymi porcjami.`);
    if (p.kwas) dod('alarm', tl('Nie podnoś teraz pH'), tl`${p.kwas} ${jest(nh4) && p.kwasNh4 ? tl`Przy pH 7 z tej ilości byłoby ${f1(nh4 * udzialNH3(7, c.temp), 3)} mg/l toksycznego NH₃.` : tl('Zmierz NH₃/NH₄, zanim użyjesz sody, preparatu pH+ albo kranówki.')} Do małych podmian najlepsza jest sól mineralna bez KH.`);
    if (jest(ph) && !odlow && jest(p.sz.ph) && p.sz.ph <= ph - 0.2 && p.sz.ph < 6.5) dod(ph >= 6.5 ? 'uwaga' : 'info', tl`pH mogło spaść do około ${f1(p.sz.ph)}`, tl`To szacunek od wyniku ${f1(ph)}. Zmierz pH i KH przed podmianą, bo w kwaśnej wodzie filtr zwalnia i przybywa NH₃/NH₄.`);
    const dp = o.ph?.poprz; if (dp && o.ph.t - dp.t <= 1.5 * DZIEN && Math.abs(o.ph.v - dp.v) >= 0.5) dod('alarm', tl`pH zmieniło się o ${f1(Math.abs(o.ph.v - dp.v))} w ciągu doby`, tl('Sprawdź KH i nie rób kolejnych zmian, dopóki pH się nie ustabilizuje.'));
    if (o.temp && ocena('temp', o.temp.v, z) === 'alarm') dod('alarm', tl`Temperatura ${f1(o.temp.v)}°C`, tl('Bezpieczny zakres w aplikacji to 27–32°C. Zmieniaj ją powoli i sprawdź grzałkę.'));
    if (jest(p.C) && p.C > c.no3Ryb) dod(p.C > 2 * c.no3Ryb ? 'alarm' : 'uwaga', tl`Azotany około ${f1(p.C, 0)} mg/l, limit ${f1(c.no3Ryb, 0)}`, tl('Plan podmian sprowadza je stopniowo. Odsysaj resztki przy każdej podmianie.'));
    const nitr = p.g ?? p.gKarm, zuzycie = 0.09 * nitr;
    if (!odlow && o.kh && c.p.kh[0] > 0) {
      const dni = (Math.min(o.kh.v, p.sz.kh) - 1) / zuzycie;
      if (o.kh.v < 1) dod('uwaga', tl`KH ${f1(o.kh.v)}: brak bufora`, tl('pH może nagle spaść, a filtr zwalnia. KH podnoś małymi krokami i dopiero, gdy NH₃/NH₄ wynosi 0.'));
      else if (zuzycie > 0 && dni < p.n) dod('uwaga', tl`KH spadnie poniżej 1 za około ${f1(Math.max(1, dni), 0)} dni`, tl`Filtr zużywa około ${f1(zuzycie)} °dKH dziennie${p.g === null ? tl(' według karmienia') : ''}. Podmieniaj częściej albo daj więcej KH w wodzie do podmiany.`);
    }
    const eo = o.ec?.poprz; if (eo && o.ec.t - eo.t <= 4 * DZIEN && Math.abs(o.ec.v / eo.v - 1) > 0.25) dod('uwaga', tl`Przewodność skoczyła z ${f1(eo.v, 0)} na ${f1(o.ec.v, 0)} µS/cm`, tl('Dla ryb ważniejsza jest stabilność niż sama liczba. Następne zmiany rozłóż na kilka dni.'));
    if (o.ec) { const ec = p.EC, oc = ocena('ec', ec, z), ok = Math.abs(ec - o.ec.v) > 5; // na teraz: z podmianami i wzrostem po pomiarze
      if (oc === 'uwaga') dod('uwaga', ok ? tl`Przewodność około ${f1(ec, 0)} µS/cm` : tl`Przewodność ${f1(ec, 0)} µS/cm`, odlow || z.profil === 'tarlo' ? tl`Dla tego profilu zakres to ${c.p.ec.join('–')} µS/cm.` : tl('To więcej niż najwyższa wartość w relacjach z forum PKMD (1200). Obniżaj ją stopniowo.'));
      else if (oc === 'info' && ec > c.p.ec[1] && !odlow) dod('info', ok ? tl`Przewodność około ${f1(ec, 0)} µS/cm, powyżej profilu` : tl`Przewodność ${f1(ec, 0)} µS/cm, powyżej profilu`, tl('Ryby hodowlane dobrze znoszą stabilną, twardszą wodę. Nie musisz jej zbijać.')); }
    if (p.karmMax !== null && karmienie(z).g > p.karmMax * 1.1) dod(p.g !== null ? 'uwaga' : 'info', tl`Pokarmu jest dużo: około ${f1(karmienie(z).g, 0)} g dziennie`, tl`${p.g !== null ? tl('Według Twoich testów') : tl('Według wzoru z karmienia, bez udziału roślin,')} azotany rosną o ${f1(p.g ?? p.gKarm)} mg/l dziennie. Podmiana ${odlow ? '25' : '50'}% co 2 dni utrzyma limit przy około ${f1(p.karmMax, 0)} g dziennie.${p.g === null ? tl(' Dwa testy NO₃ w odstępie 2–4 dni pokażą prawdziwe tempo.') : ''}`);
    const ob = obsada(z); if (ob !== null && !c.p.mlode && (srednica(z, teraz) ?? 12) >= 10 && ob < 50) dod(ob < 40 ? 'uwaga' : 'info', tl`${f1(ob, 0)} l wody na dyskowca`, tl('Norma w aplikacji to 50 l, a poniżej 40 l ostrzega. Gęsta obsada wymaga częstszych podmian i mocnego napowietrzania.'));
    const fi = filtracja(z); if (fi.przeplyw > 0 && (fi.obrot < 2 || fi.obrot > 4)) dod('info', tl`Filtr obraca wodę ${f1(fi.obrot)} razy na godzinę`, tl`Celem jest 2–4 razy przy łagodnym nurcie.${fi.zmierzony ? '' : tl(' Liczę 60% przepływu z pudełka. Zmierz go wiadrem i stoperem.')}`);
    if (!z.napow && ((ob !== null && ob < 50) || c.temp >= 30)) dod('uwaga', tl('Brakuje napowietrzania'), tl('W ciepłej wodzie jest mało tlenu, a filtr też go zużywa. Dodaj kamień napowietrzający.'));
    if (z.skaly && c.p.odlow) dod('uwaga', tl('Skały mogą utwardzać wodę'), tl('Sprawdź kamień kroplą octu lub kwasku. Jeśli się pieni, usuń go.'));
    const r = { alarm: 0, uwaga: 1, info: 2 };
    return a.sort((x, y) => r[x.poz] - r[y.poz]);
  };

  // ── Ogranicz glony ────────────────────────────────────────
  const RODZAJE = {
    zielony: [tl('Zielony nalot'), tl('Ścieraj go z szyb przy podmianie. Cienka warstwa jest normalna i rybom nie szkodzi.')],
    brazowy: [tl('Brązowy nalot (okrzemki)'), tl('Jest częsty w młodym akwarium. Ścieraj go i poczekaj, a jeśli używasz kranówki, sprawdź w niej krzemiany.')],
    nitki: [tl('Nitki'), tl('Wybierz je ręcznie, usuń stare liście i resztki, skróć światło.')],
    krasnorosty: [tl('Krasnorosty'), tl('Usuń porośnięte stare liście i resztki, skróć światło i sprawdź, czy filtr nie jest zapchany.')],
    sinice: [tl('Sinice, śliska niebieskozielona powłoka'), tl('Odessij je, popraw przepływ w tym miejscu i sprawdź NO₃. Sinicom sprzyjają azotany bliskie zera.')],
    woda: [tl('Zielona woda'), tl('Pomaga lampa UV i zaciemnienie. UV nie działa na glony na szybach i korzeniach. W czasie zaciemnienia mocno napowietrzaj.')],
  };
  const OCENY = [tl('brak'), tl('mało'), tl('średnio'), tl('dużo')];
  const MOC = { '': tl('Nie wiem'), slabe: tl('Słabe'), srednie: tl('Średnie'), mocne: tl('Mocne') };
  // Zwraca null przy wyłączonym przełączniku. rady: [{ stan: 'zrob' | 'ok' | 'info', tytul, tresc }] od najważniejszej
  const glony = (z, wpisy, teraz) => {
    if (!z.glony?.on) return null;
    const g = z.glony, p = plan(z, wpisy, teraz), c = cele(z), o = ostatnie(wpisy), rady = [], f1 = Jezyk.liczba;
    const dod = (stan, tytul, tresc) => rady.push({ stan, tytul, tresc }), ph = o.ph?.v;
    const oceny = wpisy.filter(w => jest(w.glony)).sort((a, b) => b.t - a.t), cel = z.rosliny ? GLONY.godz : GLONY.godzBez;

    if (!jest(g.godz)) dod('zrob', tl`Świeć najwyżej ${cel} godzin dziennie`, tl('Światło hamuje glony najpewniej i nie wymaga głodzenia ryb. Wpisz w zakładce Akwarium, ile teraz świecisz.'));
    else if (g.godz > cel) dod('zrob', tl`Skróć światło z ${f1(g.godz)} do ${cel} godzin dziennie`, z.rosliny ? tl('Skracaj o godzinę na tydzień i patrz, jak znoszą to rośliny.') : tl('Bez roślin światło jest potrzebne tylko do oglądania ryb.'));
    else dod('ok', tl`Światło ${f1(g.godz)} godzin dziennie`, tl`Mieści się w celu do ${cel} godzin.`);
    if (g.moc === 'mocne') dod('zrob', tl('Przyciemnij lampę'), tl('Glony rosną wolniej przy słabszym świetle. Zmniejszaj moc stopniowo.'));
    if (g.slonce) dod('zrob', tl('Zasłoń akwarium od słońca'), tl('Słońce z okna dokłada godziny światła, których lampa nie pokazuje.'));

    if (p.glonyStop) dod('info', tl('Plan podmian na razie pomija glony'), tl`Najpierw bezpieczeństwo ryb: ${p.kwas ? tl('woda jest kwaśna i trzeba wyjaśnić NH₃/NH₄') : tl('NH₃/NH₄ albo NO₂ są za wysokie')}. Zajmij się ostrzeżeniami, a cele dla glonów wrócą same. Nie czyść teraz filtra z powodu glonów.`);
    else {
      if (!o.po4) dod('zrob', tl('Zmierz PO₄'), tl`Cel to najwyżej ${f1(c.po4, 2)} mg/l. Mierz raz w tygodniu, przed podmianą.`);
      else if (p.po4Nierealne) dod('info', tl`Podmiany nie utrzymają PO₄ poniżej ${f1(c.po4, 2)} mg/l`, p.Pin >= c.po4 ? tl`Nowa woda ma już około ${f1(p.Pin, 2)} mg/l. Daj w niej więcej RO.` : tl`Fosforany rosną o około ${f1(p.gP, 2)} mg/l dziennie, więc plan ich nie goni. Więcej dadzą krótsze światło i odsysanie resztek.`);
      else if (p.P > c.po4) dod('zrob', tl`PO₄ około ${f1(p.P, 2)} mg/l, cel ${f1(c.po4, 2)}`, tl('Plan podmian już to uwzględnia. Fosforany pochodzą głównie z pokarmu i resztek.'));
      else dod('ok', tl`PO₄ około ${f1(p.P, 2)} mg/l`, tl`Mieści się w celu ${f1(c.po4, 2)} mg/l.`);
      if (o.po4 && o.po4.v > c.po4) dod('info', tl('Wkład wiążący fosforany to dodatek'), tl`Sięgnij po niego dopiero po skróceniu światła i odessaniu resztek.${!jest(ph) || ph < 6.5 ? tl(' W kwaśnej wodzie wybierz wkład żelazowy, bo glinowy może uwalniać glin.') : ''}`);
      if (p.glonyWoda) dod('info', tl`Nowa woda ma za dużo NO₃ na cel ${GLONY.no3} mg/l`, tl`Ma około ${f1(p.Cin, 0)} mg/l, dlatego plan trzyma zwykły limit ${f1(p.limit, 0)} mg/l. Daj w niej więcej RO.`);
      else if (p.niewykonalne && jest(p.g)) dod('info', tl`Podmiany nie utrzymają NO₃ poniżej ${f1(p.limit, 0)} mg/l`, tl`Azotany rosną o ${f1(p.g)} mg/l dziennie. Plan podaje najwięcej, ile jest bezpieczne dla ryb.`);
      if (jest(p.C) && p.C < GLONY.no3min) dod('info', tl`NO₃ około ${f1(p.C, 0)} mg/l, niżej nie schodź`, tl`Azotany bliskie zera sprzyjają sinicom${z.rosliny ? tl(' i szkodzą roślinom') : ''}. Trzymaj ${GLONY.no3min}–${f1(c.no3, 0)} mg/l.`);
      if (!c.p.mlode && ((jest(p.C) && p.C > c.no3) || p.P > c.po4)) dod('info', tl('Sprawdź, czy pokarm nie zostaje'), tl('Podawaj tyle, ile ryby zjadają od razu. Jeśli nic nie zostaje, nie zmniejszaj porcji z powodu glonów.'));
    }
    const dno = wpisy.filter(w => w.typ === 'serwis' && w.co === 'dno').sort((a, b) => b.t - a.t)[0], dnoPora = !dno || teraz - dno.t >= GLONY.dni * DZIEN;
    dod(dnoPora ? 'zrob' : 'ok', dnoPora ? tl`Odessij resztki${z.rosliny ? tl(' i usuń stare liście') : ''}` : tl('Resztki odessane w tym tygodniu'), tl`Rób to przy każdej podmianie, a co najmniej raz w tygodniu.${p.glonyStop ? '' : tl(' Gąbkę na wlocie i prefiltr płucz w wodzie z akwarium.')}`);
    if (oceny[0]?.glony > 0 && RODZAJE[oceny[0].rodzaj]) dod(['zielony', 'brazowy'].includes(oceny[0].rodzaj) ? 'info' : 'zrob', RODZAJE[oceny[0].rodzaj][0], RODZAJE[oceny[0].rodzaj][1]);
    if ((o.kh?.v ?? c.kh) < 3) dod('info', tl('Nie używaj środków z miedzią'), tl('Przy KH poniżej 3 miedź może zabić ryby. Sprawdź skład każdego preparatu na glony i ślimaki.'));
    const r = { zrob: 0, info: 1, ok: 2 }, bez = plan(bezGlonow(z), wpisy, teraz);
    return { rady: rady.sort((a, b) => r[a.stan] - r[b.stan]), plan: p, bez, oceny, ocenPora: !oceny[0] || teraz - oceny[0].t >= GLONY.dni * DZIEN, dnoPora };
  };

  // ── Raport: obecne parametry, cele i ogólny stan ──────────
  const raport = (z, wpisy, teraz) => {
    const o = ostatnie(wpisy), p = plan(z, wpisy, teraz), c = cele(p.zef), wl = z.cele || {}, h = harmonogram(z, wpisy, teraz), ostrz = ostrzezenia(z, wpisy, teraz);
    const cel = { temp: jest(wl.temp) ? [wl.temp, wl.temp] : c.p.temp, ec: jest(wl.ec) ? [wl.ec, wl.ec] : c.p.ec, ph: c.p.ph, nh4: [0, 0], no2: [0, 0], no3: [0, p.limit], kh: jest(wl.kh) ? [wl.kh, wl.kh] : c.p.kh, gh: jest(wl.gh) ? [wl.gh, wl.gh] : c.p.gh, ...(c.po4 ? { po4: [0, c.po4] } : {}) };
    // Wynik jest nieaktualny, gdy minęły dwa terminy z harmonogramu
    const wiersze = Object.entries(cel).map(([k, r]) => { const q = o[k], co = h.lista.find(x => x.k === k)?.co ?? 30; return { k, cel: r, v: q ? q.v : null, t: q?.t ?? null, ocena: q ? ocena(k, q.v, p.zef) : null, stary: !!q && teraz - q.t > Math.max(2 * co, 3) * DZIEN }; });
    const mam = k => { const w = wiersze.find(x => x.k === k); return w.v !== null && !w.stary; }, jestOc = r => ostrz.some(x => x.poz === r) || wiersze.some(x => x.ocena === r && !x.stary);
    return { plan: p, wiersze, ostrz, stan: jestOc('alarm') ? 'alarm' : !['nh4', 'no2', 'no3', 'ph'].every(mam) ? 'brak' : jestOc('uwaga') ? 'uwaga' : 'ok' };
  };

  // Dane mogą pochodzić od innej osoby albo z pliku: to, co ma zły typ, pomijamy, żeby nie wywróciło widoku.
  const ob = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const czystePola = p => {
    const o = { ...p };
    for (const k of ['pokarmy', 'filtry']) if (k in o) o[k] = Array.isArray(o[k]) ? o[k].filter(ob) : [];
    if ('profil' in o && !Object.hasOwn(PROFILE, o.profil)) o.profil = 'dorosle';
    for (const k of ['cele', 'glony', 'zapasy']) if (o[k] != null && !ob(o[k])) o[k] = {};
    return o;
  };
  const czyste = a => {
    const o = czystePola(a);
    if ('hist' in o) o.hist = Object.fromEntries(Object.entries(ob(o.hist) ? o.hist : {})
      .filter(([, w]) => ob(w) && ob(w.pola) && jest(w.t)).map(([k, w]) => [k, { ...w, pola: czystePola(w.pola) }]));
    return o;
  };
  const dobreWpisy = l => l.filter(w => jest(w.t));

  return { czyste, dobreWpisy, DANE, pierwotne, zmiany, polaNa, zNa, stany, srednica, obciazenie, swiezaZmiana, dni, raport, GLONY, RODZAJE, OCENY, MOC, glony, bezGlonow, DZIEN, PROFILE, MINERALY, POKARMY, OSLONY, WYSTROJE, METODY, SKLADNIKI, KSZTALTY, POLA, HARMONOGRAM, jest, brutto, powierzchnia, litry, cele, obsada, gramy, bialko, karmienie, udzialNH3, poPodmianie, parowanieWzor, parowanie, przepis, ostatnie, przyrost, przyrostEC, dojrzalosc, harmonogram, plan, prognoza, dojscie, filtracja, ocena, ostrzezenia };
})();
if (typeof module !== 'undefined') module.exports = Silnik;
