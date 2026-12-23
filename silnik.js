// Silnik obliczeń. Same czyste funkcje, bez dostępu do strony, więc da się go testować w Node.
// Liczby i wzory: dokument „Woda dla dyskowców”. Komentarz „propozycja” = wybór startowy, nie wynik ze źródła.
const Silnik = (() => {
  const DZIEN = 86400000;
  const jest = v => typeof v === 'number' && isFinite(v);
  const zakres = (v, a, b) => Math.min(b, Math.max(a, v));

  // Profile docelowe (propozycja). start = wartość, na którą domyślnie robimy wodę do podmiany.
  const PROFILE = {
    heckel:  { nazwa: 'Odłów: Heckel', odlow: true, ph: [4.5, 5.5], ec: [30, 80], gh: [0, 1], kh: [0, 0], temp: [28, 30], no3: 10, start: { ec: 50, gh: 0.5, kh: 0 } },
    zielony: { nazwa: 'Odłów: zielony', odlow: true, ph: [5, 6], ec: [30, 100], gh: [0, 2], kh: [0, 1], temp: [28, 30], no3: 10, start: { ec: 60, gh: 1, kh: 0 } },
    brazowy: { nazwa: 'Odłów: brązowy lub niebieski', odlow: true, ph: [6, 7], ec: [50, 200], gh: [1, 4], kh: [0, 2], temp: [28, 30], no3: 10, start: { ec: 120, gh: 2, kh: 1 } },
    dorosle: { nazwa: 'Hodowlane, dorosłe', ph: [6, 7.5], ec: [150, 400], gh: [3, 8], kh: [1, 4], temp: [28, 30], no3: 20, start: { ec: 250, gh: 4, kh: 2 } },
    mlode:   { nazwa: 'Hodowlane, młode', mlode: true, ph: [6.5, 7.5], ec: [200, 400], gh: [4, 8], kh: [2, 4], temp: [29, 30], no3: 10, start: { ec: 300, gh: 5, kh: 3 } },
    tarlo:   { nazwa: 'Tarło', ph: [5, 6.5], ec: [65, 200], gh: [1, 6], kh: [0, 3], temp: [29, 30], no3: 10, start: { ec: 100, gh: 2, kh: 1 } },
  };

  // k = wzrost przewodności (µS/cm) na 1 g/l; gh, kh = stopnie na 1 g/l. null = producent nie podaje.
  const MINERALY = {
    discusfood:  { nazwa: 'Discusfood Discus Minerals', k: 1500, gh: 30, kh: 0 },
    saltygh:     { nazwa: 'SaltyShrimp GH+', k: 1330, gh: 40, kh: 0 },
    saltyghkh:   { nazwa: 'SaltyShrimp GH/KH+', k: 1500, gh: 30, kh: 15 },
    dennerle:    { nazwa: 'Dennerle Osmose ReMineral+', k: 1400, gh: 20, kh: 13 },
    equilibrium: { nazwa: 'Seachem Equilibrium', k: null, gh: 15, kh: null },
    preis:       { nazwa: 'Preis Diskus-Mineralien', k: null, gh: null, kh: null, dawka: 0.15 },
    inny:        { nazwa: 'Inny (wpiszę dane)', k: null, gh: null, kh: null },
  };

  // bialko = udział w masie pokarmu w takiej postaci, w jakiej trafia do wody
  const POKARMY = {
    mieszanka: { nazwa: 'Mieszanka domowa z sercem wołowym', bialko: 0.18 }, // propozycja
    serce:     { nazwa: 'Serce wołowe, samo', bialko: 0.177 },
    granulat:  { nazwa: 'Granulat dla dyskowców', bialko: 0.475 },
    ochotka:   { nazwa: 'Ochotka mrożona', bialko: 0.06 },
    mysis:     { nazwa: 'Mysis mrożony', bialko: 0.105 },
    artemia:   { nazwa: 'Artemia mrożona', bialko: 0.04 },
    inny:      { nazwa: 'Inny (białko z etykiety)', bialko: null },
  };

  const OSLONY = { otwarte: ['Bez pokrywy', 1], szczeliny: ['Pokrywa ze szczelinami', 0.4], szczelna: ['Szczelna pokrywa lub szyba', 0.15] }; // propozycja
  const WYSTROJE = { szklo: ['Gołe szkło', 0.9], doniczki: ['Gołe dno, rośliny w doniczkach', 0.85], ozdobne: ['Ozdobne', 0.8] }; // udział netto: propozycja
  const METODY = { sol: 'RO + sól mineralna', kran: 'RO + kranówka', odpad: 'RO + odpad z RO', zwiazki: 'RO + czyste związki', samkran: 'Sama kranówka' };

  // ── Zbiornik ──────────────────────────────────────────────
  const brutto = z => (z.dl * z.szer * z.wys) / 1000 || 0;
  const litry = z => (jest(z.netto) && z.netto > 0 ? z.netto : Math.round(brutto(z) * (WYSTROJE[z.wystroj] || WYSTROJE.ozdobne)[1]));
  const cele = z => {
    const p = PROFILE[z.profil] || PROFILE.dorosle, c = z.cele || {};
    const w = (k, d) => (jest(c[k]) ? c[k] : d);
    return { p, ec: w('ec', p.start.ec), gh: w('gh', p.start.gh), kh: w('kh', p.start.kh), no3: w('no3', p.no3), temp: w('temp', 28.5) };
  };
  const obsada = z => (z.ile > 0 ? litry(z) / z.ile : null);

  // ── Karmienie ─────────────────────────────────────────────
  const gramy = f => (f.jak === 'krazek' ? Math.PI * (f.d / 2) ** 2 * f.h * 1.05 * (f.szt || 0) : f.g) || 0;
  const bialko = f => (f.typ === 'inny' ? (f.proc || 0) / 100 : (POKARMY[f.typ] || { bialko: 0 }).bialko);
  const karmienie = z => {
    const l = z.pokarmy || [], g = l.reduce((s, f) => s + gramy(f), 0), b = l.reduce((s, f) => s + gramy(f) * bialko(f), 0), V = litry(z);
    return { g, b, no3: V ? (b * 0.096 * 4.43 * 1000) / V : 0 }; // no3 w mg/l dziennie
  };

  // ── Chemia ────────────────────────────────────────────────
  const udzialNH3 = (ph, t) => 1 / (10 ** (0.0901821 + 2729.92 / (t + 273.2) - ph) + 1);
  const poPodmianie = (przed, wlew, x) => przed * (1 - x) + wlew * x;

  // ── Parowanie ─────────────────────────────────────────────
  const wilg = (t, rh) => { const p = 610.94 * Math.exp((17.625 * t) / (t + 243.04)) * rh; return (0.622 * p) / (101325 - p); };
  const parowanieWzor = z => {
    const e = 25 * ((z.dl * z.szer) / 10000) * (wilg(cele(z).temp, 1) - wilg(z.pokojT ?? 22, (z.pokojRH ?? 50) / 100)) * 24;
    return Math.max(0, e || 0) * (OSLONY[z.oslona] || OSLONY.otwarte)[1];
  };
  const parowanie = (z, wpisy) => {
    const m = wpisy.filter(w => jest(w.parow)).sort((a, b) => b.t - a.t);
    const swoj = m.find(w => (w.oslona || z.oslona) === z.oslona);
    if (swoj) return { l: swoj.parow, zrodlo: 'pomiar' };
    if (m[0]) return { l: (m[0].parow * OSLONY[z.oslona][1]) / OSLONY[m[0].oslona][1], zrodlo: 'przeliczone' };
    return { l: parowanieWzor(z), zrodlo: 'wzor' };
  };

  // ── Woda do podmiany ──────────────────────────────────────
  // Zwraca: skladniki [{co, ile, j}], ec, gh, kh, no3 mieszanki (null = nieznane), uwagi, brak = czego nie wpisano
  const przepis = (z, V) => {
    const c = cele(z), ro = z.roEC ?? 10, w = { skladniki: [], ec: null, gh: null, kh: null, no3: 0, uwagi: [], brak: null };
    const m = z.metoda || 'sol';
    if (m === 'samkran') {
      if (!jest(z.kranEC)) w.brak = 'przewodność kranówki';
      w.skladniki = [{ co: 'Kranówka', ile: V, j: 'l' }];
      Object.assign(w, { ec: z.kranEC ?? null, gh: z.kranGH ?? null, kh: z.kranKH ?? null, no3: z.kranNO3 ?? 0 });
    } else if (m === 'kran' || m === 'odpad') {
      const zr = m === 'kran' ? 'kran' : 'odpad', E = z[zr + 'EC'], nazwa = m === 'kran' ? 'Kranówka' : 'Odpad z RO';
      if (!jest(E)) return { ...w, brak: m === 'kran' ? 'przewodność kranówki' : 'przewodność odpadu z RO' };
      const u = E <= c.ec ? 0 : zakres((E - c.ec) / (E - ro), 0, 1);
      w.skladniki = [{ co: 'Woda RO', ile: V * u, j: 'l' }, { co: nazwa, ile: V * (1 - u), j: 'l' }];
      w.ec = E * (1 - u) + ro * u; w.udzialRO = u;
      for (const k of ['GH', 'KH', 'NO3']) w[k.toLowerCase()] = jest(z[zr + k]) ? z[zr + k] * (1 - u) : null;
      if (E <= c.ec) w.uwagi.push(`${nazwa} ma już przewodność nie wyższą niż cel, więc RO nie jest potrzebne.`);
      if (w.no3 === null) { w.no3 = 0; w.uwagi.push(`Nie znam azotanów w wodzie „${nazwa.toLowerCase()}”. Liczę je jako 0, więc wpisz wynik testu.`); }
    } else if (m === 'zwiazki') {
      const s = V / 100, bez = z.cacl2 === 'bezwodny' ? 0.755 : 1;
      w.skladniki = [{ co: 'Woda RO', ile: V, j: 'l' },
        { co: bez === 1 ? 'Chlorek wapnia CaCl₂·2H₂O' : 'Chlorek wapnia bezwodny', ile: c.gh * 0.375 * 2.6 * s * bez, j: 'g' },
        { co: 'Siarczan wapnia CaSO₄·2H₂O', ile: c.gh * 0.375 * 3.1 * s, j: 'g' },
        { co: 'Siarczan magnezu MgSO₄·7H₂O', ile: c.gh * 0.25 * 4.4 * s, j: 'g' },
        { co: 'Wodorowęglan sodu NaHCO₃', ile: c.kh * 3 * s, j: 'g' }].filter(x => x.ile > 0);
      Object.assign(w, { ec: ro + c.gh * (0.375 * 48 + 0.375 * 50 + 0.25 * 47) + c.kh * 34, gh: c.gh, kh: c.kh });
      w.uwagi.push('Tu o przewodności decydują cele GH i KH. Wynik jest teoretyczny i w praktyce wyjdzie trochę niższy.');
    } else {
      const M = MINERALY[z.mineral];
      if (!M) return { ...w, brak: 'produkt mineralny' };
      const k = z.mineral === 'inny' || !M.k ? z.mk ?? M.k : M.k, gh = z.mineral === 'inny' ? z.mgh ?? null : M.gh, kh = z.mineral === 'inny' ? z.mkh ?? null : M.kh;
      let g = null;
      if (k > 0) g = (V * Math.max(0, c.ec - ro)) / k;
      else if (gh > 0) { g = (V * c.gh) / gh; w.uwagi.push('Producent nie podaje wpływu na przewodność, więc dawka jest policzona z GH.'); }
      else if (M.dawka) { g = V * M.dawka; w.uwagi.push('To dawka producenta (15 g na 100 l). Zmierz przewodność i wpisz współczynnik, wtedy policzę dokładnie.'); }
      else return { ...w, brak: 'współczynnik soli (µS/cm na 1 g/l)' };
      w.skladniki = [{ co: 'Woda RO', ile: V, j: 'l' }, { co: M.nazwa, ile: g, j: 'g' }];
      w.ec = k > 0 ? Math.max(c.ec, ro) : null; w.gh = jest(gh) ? (g / V) * gh : null; w.kh = jest(kh) ? (g / V) * kh : null;
    }
    if (z.chloramina && (m === 'samkran' || m === 'kran' || m === 'odpad')) w.uwagi.push('Kranówka z chloraminą: samo napowietrzanie jej nie usunie. Użyj uzdatniacza, który wiąże też amoniak.');
    return w;
  };

  // ── Pomiary ───────────────────────────────────────────────
  const POLA = ['temp', 'ec', 'ph', 'nh4', 'no2', 'no3', 'kh', 'gh', 'cl'];
  const ostatnie = wpisy => {
    const o = {};
    for (const w of [...wpisy].sort((a, b) => a.t - b.t)) for (const k of POLA) if (jest(w[k])) { if (o[k]) o[k].poprz = undefined; o[k] = { v: w[k], t: w.t, poprz: o[k] && { v: o[k].v, t: o[k].t } }; }
    return o;
  };
  const NH4_ZERO = 0.05, NO2_ZERO = 0.01;

  // Tempo przyrostu NO₃ (mg/l dziennie) między testami, z uwzględnieniem podmian po drodze
  const przyrost = (z, wpisy, wlew = 0) => {
    const V = litry(z), s = [...wpisy].sort((a, b) => a.t - b.t), t = s.filter(w => jest(w.no3)).slice(-4);
    let suma = 0, dni = 0;
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i], d = (b.t - a.t) / DZIEN;
      if (d < 0.9 || d > 30) continue;
      let c0 = a.no3, c1 = 0, kiedy = a.t; // stan przy tempie 0 oraz wrażliwość na tempo 1
      for (const p of s.filter(w => w.typ === 'podmiana' && w.l > 0 && w.t > a.t && w.t <= b.t)) {
        const x = Math.min(1, p.l / V);
        c1 += (p.t - kiedy) / DZIEN; kiedy = p.t;
        c0 = poPodmianie(c0, wlew, x); c1 *= 1 - x;
      }
      c1 += (b.t - kiedy) / DZIEN;
      if (c1 > 0.05) { suma += ((b.no3 - c0) / c1) * d; dni += d; }
    }
    return dni ? { g: Math.max(0, suma / dni), dni, surowe: suma / dni } : null;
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
    const powod = PROFILE[z.profil]?.odlow ? 'ryby z odłowu' : wiek !== null && wiek < 60 ? 'akwarium ma mniej niż 60 dni' : doj.stan !== 'dojrzaly' ? 'dojrzałość filtra niepotwierdzona (7 dni z NH₄ i NO₂ równym 0)' : null;
    const lista = Object.entries(HARMONOGRAM).map(([k, d]) => {
      const co = d[powod ? 1 : 0], t = o[k]?.t ?? null, termin = t === null ? teraz : t + co * DZIEN;
      return { k, co, t, termin, pora: termin - teraz < DZIEN * 0.25 };
    });
    return { czeste: !!powod, powod, lista };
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
    const { Cmax, Cin, ECin, g, xmax, baza, kwas, alarm } = s, { C, EC } = st;
    let { x, n } = baza;
    if (jest(C) && jest(g) && C > Cmax && C > Cin) x = Math.max(x, (C - Math.max(Cin, Cmax - g * n)) / (C - Cin));
    if (alarm) { x = Math.max(x, 0.3); n = 1; }
    const lim = [{ x: xmax, p: xmax < 0.5 ? 'Ryby z odłowu: najwyżej 25% naraz.' : 'Najwyżej połowa wody naraz.' }];
    if (jest(C) && C > 2 * Cmax) lim.push({ x: 0.3, p: 'Azotany są wysokie, więc schodzimy stopniowo, po najwyżej 30%.' });
    if (jest(EC) && jest(ECin) && Math.abs(EC - ECin) > 1) lim.push({ x: (0.2 * EC) / Math.abs(EC - ECin), p: 'Przewodność nie zmieni się o więcej niż 20% naraz.' });
    if (kwas) lim.push({ x: 0.125, p: kwas });
    const naj = lim.reduce((a, b) => (b.x < a.x ? b : a));
    const uciety = naj.x < x - 0.005;
    if (uciety) { x = naj.x; n = Math.min(n, kwas || alarm ? 1 : 2); }
    return { x: zakres(x, 0.05, 0.9), n, uciety, powod: uciety ? naj.p : null };
  };

  const plan = (z, wpisy, teraz) => {
    const V = litry(z), c = cele(z), w = przepis(z, 100), o = ostatnie(wpisy), kar = karmienie(z);
    const Cin = w.no3 || 0, ECin = w.ec ?? (w.brak ? c.ec : null), pr = przyrost(z, wpisy, Cin), g = pr ? pr.g : null;
    const swieze = (k, d) => o[k] && teraz - o[k].t <= d * DZIEN ? o[k].v : null;
    const ph = o.ph?.v ?? null, nh4 = swieze('nh4', 7), no2 = swieze('no2', 7), t = o.temp?.v ?? c.temp;
    const nh3 = jest(nh4) && jest(ph) ? nh4 * udzialNH3(ph, t) : null;
    const xmax = c.p.odlow ? 0.25 : 0.5;

    let baza, zrodlo, niewykonalne = false;
    if (g !== null && c.no3 > Cin) {
      zrodlo = 'pomiary';
      const n = [7, 4, 3, 2, 1].find(n => (g * n) / (c.no3 - Cin) <= xmax);
      baza = n ? { n, x: Math.max((g * n) / (c.no3 - Cin), (0.2 * n) / 7) } : { n: 1, x: xmax };
      niewykonalne = !n;
    } else { zrodlo = 'start'; baza = start(z); niewykonalne = c.no3 <= Cin; }

    // Kwaśna woda i niepewny NH₄: duża podmiana podniosłaby pH i uwolniła NH₃
    const kwas = jest(ph) && ph < 6.5 && !c.p.odlow && (nh4 === null || nh4 > NH4_ZERO)
      ? nh4 === null ? 'Woda jest kwaśna, a nie ma świeżego pomiaru NH₄. Duża podmiana mogłaby podnieść pH i uwolnić toksyczny amoniak.'
        : 'W kwaśnej wodzie jest NH₄. Duża podmiana mogłaby podnieść pH i uwolnić toksyczny amoniak.' : null;
    const alarm = (jest(nh4) && nh4 >= 1) || (jest(nh3) && nh3 >= 0.02) || (jest(no2) && no2 > NO2_ZERO);
    const s = { Cmax: c.no3, Cin, ECin, g, xmax, baza, kwas, alarm };

    // stan „na teraz”: ostatni test + przyrost − podmiany po teście
    const teraz0 = (k, tempo, wlew) => {
      if (!o[k]) return null;
      let v = o[k].v, k0 = o[k].t;
      for (const p of wpisy.filter(q => q.typ === 'podmiana' && q.l > 0 && q.t > o[k].t && q.t <= teraz).sort((a, b) => a.t - b.t)) {
        v = poPodmianie(v + (tempo * (p.t - k0)) / DZIEN, (k === 'ec' && jest(p.ecW) ? p.ecW : wlew) ?? v, Math.min(1, p.l / V)); k0 = p.t;
      }
      return v + (tempo * Math.max(0, teraz - k0)) / DZIEN;
    };
    const C = teraz0('no3', g ?? 0, Cin), EC = teraz0('ec', 0, ECin), kr = krok(s, { C, EC });
    const ost = wpisy.filter(q => q.typ === 'podmiana').sort((a, b) => b.t - a.t)[0] || null;
    let termin = ost ? ost.t + kr.n * DZIEN : teraz;
    if (jest(C) && g > 0 && !kwas) termin = Math.min(termin, teraz + Math.max(0, (c.no3 - C) / g) * DZIEN);
    if (jest(C) && C > c.no3 && ost && teraz - ost.t > 0.75 * DZIEN && !kwas) termin = Math.min(termin, teraz);
    const l = Math.max(1, Math.round(V * kr.x));

    // ile pokarmu udźwignie podmiana 50% co 2 dni (odłów: 25% co 2 dni)
    const gmax = (xmax / 2) * Math.max(0, c.no3 - Cin), naGram = kar.g ? kar.no3 / kar.g : 0;
    const gKar = g ?? kar.no3, karmMax = kar.g && gKar > 0 ? (g !== null ? (kar.g * gmax) / g : gmax / naGram) : null;
    return { V, l, x: kr.x, n: kr.n, termin, zrodlo, powod: kr.powod, uciety: kr.uciety, niewykonalne, kwas, alarm, g, gKarm: kar.no3, C, EC, ECin, Cin, nh3, ost, karmMax, s, po: { ec: jest(EC) && jest(ECin) ? poPodmianie(EC, ECin, kr.x) : null, no3: jest(C) ? poPodmianie(C, Cin, kr.x) : null } };
  };

  // Prognoza: te same reguły powtarzane w kolejnych dniach. zwyczaj = {x, n} do porównania.
  const prognoza = (p, dni, zwyczaj) => {
    const tor = regula => {
      const pkt = []; let C = p.C, EC = p.EC, nast = 0;
      for (let d = 0; d <= dni; d++) {
        if (d && jest(C)) C += p.g ?? 0;
        pkt.push({ d, no3: C, ec: EC });
        if (d >= nast - 1e-9) { const r = regula({ C, EC }); if (jest(C)) C = poPodmianie(C, p.Cin, r.x); if (jest(EC) && jest(p.ECin)) EC = poPodmianie(EC, p.ECin, r.x); nast = Math.max(d + 1, nast + r.n); }
      }
      return pkt;
    };
    return { plan: tor(st => krok(p.s, st)), zwyczaj: zwyczaj ? tor(() => zwyczaj) : null };
  };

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
    if (k === 'no3') return v > 2 * c.no3 ? 'alarm' : v > c.no3 ? 'uwaga' : 'ok';
    if (k === 'ph') return poza(p.ph, 0.5) ? 'uwaga' : poza(p.ph) ? 'info' : 'ok';
    if (k === 'kh') return p.odlow || !p.kh[0] ? (v > p.kh[1] + 1 ? 'info' : 'ok') : v < 1 ? 'uwaga' : poza(p.kh) ? 'info' : 'ok';
    if (k === 'ec') return p.odlow || z.profil === 'tarlo' ? (v > p.ec[1] * 1.25 ? 'uwaga' : poza(p.ec) ? 'info' : 'ok') : v > 1200 ? 'uwaga' : poza(p.ec) ? 'info' : 'ok';
    return poza(p.gh) ? 'info' : 'ok';
  };

  const ostrzezenia = (z, wpisy, teraz) => {
    const o = ostatnie(wpisy), p = plan(z, wpisy, teraz), c = cele(z), a = [], f1 = (v, m = 1) => v.toLocaleString('pl-PL', { maximumFractionDigits: m });
    const dod = (poz, tytul, tresc) => a.push({ poz, tytul, tresc });
    const ph = o.ph?.v, nh4 = o.nh4?.v, odlow = c.p.odlow;
    if (o.no2 && o.no2.v > NO2_ZERO) dod('alarm', `Azotyny ${f1(o.no2.v, 2)} mg/l`, `Zmniejsz karmienie, podmieniaj codziennie i testuj co dzień. Szybki oddech lub łapanie powietrza to objawy zatrucia.${(o.cl?.v ?? 0) < 20 ? ' W wodzie z RO brakuje chlorków, które osłaniają skrzela, więc ryzyko jest większe.' : ''}`);
    if (jest(p.nh3) && p.nh3 >= 0.02) dod('alarm', `Toksyczny amoniak ${f1(p.nh3, 3)} mg/l`, 'Przerwij karmienie na dzień, podmień wodę o takim samym lub niższym pH i zwiększ napowietrzanie.');
    else if (nh4 >= 1) dod('alarm', `NH₄ ${f1(nh4, 2)} mg/l`, `Filtr nie nadąża.${ph < 7 ? ' Przy tym pH amoniak jest mało toksyczny, ale stanie się groźny, gdy pH wzrośnie.' : ''} Ogranicz karmienie i podmieniaj małymi porcjami.`);
    if (p.kwas) dod('alarm', 'Nie podnoś teraz pH', `${p.kwas} ${jest(nh4) && p.kwas.startsWith('W ') ? `Przy pH 7 z tego NH₄ byłoby ${f1(nh4 * udzialNH3(7, c.temp), 3)} mg/l NH₃.` : 'Zmierz NH₄, zanim użyjesz sody, preparatu pH+ albo kranówki.'} Do małych podmian najlepsza jest sól mineralna bez KH.`);
    const dp = o.ph?.poprz; if (dp && o.ph.t - dp.t <= 1.5 * DZIEN && Math.abs(o.ph.v - dp.v) >= 0.5) dod('alarm', `pH zmieniło się o ${f1(Math.abs(o.ph.v - dp.v))} w ciągu doby`, 'Sprawdź KH i nie rób kolejnych zmian, dopóki pH się nie ustabilizuje.');
    if (o.temp && ocena('temp', o.temp.v, z) === 'alarm') dod('alarm', `Temperatura ${f1(o.temp.v)}°C`, 'Bezpieczny zakres w aplikacji to 27–32°C. Zmieniaj ją powoli i sprawdź grzałkę.');
    if (jest(p.C) && p.C > c.no3) dod(p.C > 2 * c.no3 ? 'alarm' : 'uwaga', `Azotany około ${f1(p.C, 0)} mg/l, limit ${f1(c.no3, 0)}`, 'Plan podmian sprowadza je stopniowo. Odsysaj resztki przy każdej podmianie.');
    const nitr = p.g ?? p.gKarm, zuzycie = 0.09 * nitr;
    if (!odlow && o.kh && c.p.kh[0] > 0) {
      const dni = (o.kh.v - 1) / zuzycie;
      if (o.kh.v < 1) dod('uwaga', `KH ${f1(o.kh.v)}: brak bufora`, 'pH może nagle spaść, a filtr zwalnia. KH podnoś małymi krokami i dopiero, gdy NH₄ wynosi 0.');
      else if (zuzycie > 0 && dni < p.n) dod('uwaga', `KH spadnie poniżej 1 za około ${f1(Math.max(1, dni), 0)} dni`, `Filtr zużywa około ${f1(zuzycie)} °dKH dziennie${p.g === null ? ' według karmienia' : ''}. Podmieniaj częściej albo daj więcej KH w wodzie do podmiany.`);
    }
    const eo = o.ec?.poprz; if (eo && o.ec.t - eo.t <= 4 * DZIEN && Math.abs(o.ec.v / eo.v - 1) > 0.25) dod('uwaga', `Przewodność skoczyła z ${f1(eo.v, 0)} na ${f1(o.ec.v, 0)} µS/cm`, 'Dla ryb ważniejsza jest stabilność niż sama liczba. Następne zmiany rozłóż na kilka dni.');
    if (o.ec) { const oc = ocena('ec', o.ec.v, z);
      if (oc === 'uwaga') dod('uwaga', `Przewodność ${f1(o.ec.v, 0)} µS/cm`, odlow || z.profil === 'tarlo' ? `Dla tego profilu zakres to ${c.p.ec.join('–')} µS/cm.` : 'To więcej niż najwyższa wartość w relacjach z forum PKMD (1200). Obniżaj ją stopniowo.');
      else if (oc === 'info' && o.ec.v > c.p.ec[1] && !odlow) dod('info', `Przewodność ${f1(o.ec.v, 0)} µS/cm, powyżej profilu`, 'Ryby hodowlane dobrze znoszą stabilną, twardszą wodę. Nie musisz jej zbijać.'); }
    if (p.karmMax !== null && karmienie(z).g > p.karmMax * 1.1) dod(p.g !== null ? 'uwaga' : 'info', `Pokarmu jest dużo: około ${f1(karmienie(z).g, 0)} g dziennie`, `${p.g !== null ? 'Według Twoich testów' : 'Według wzoru z karmienia, bez udziału roślin,'} azotany rosną o ${f1(p.g ?? p.gKarm)} mg/l dziennie. Podmiana ${odlow ? '25' : '50'}% co 2 dni utrzyma limit przy około ${f1(p.karmMax, 0)} g dziennie.${p.g === null ? ' Dwa testy NO₃ w odstępie 2–4 dni pokażą prawdziwe tempo.' : ''}`);
    const ob = obsada(z); if (ob !== null && !c.p.mlode && (z.dlRyb ?? 12) >= 10 && ob < 50) dod(ob < 40 ? 'uwaga' : 'info', `${f1(ob, 0)} l wody na dyskowca`, 'Norma w aplikacji to 50 l, a poniżej 40 l ostrzega. Gęsta obsada wymaga częstszych podmian i mocnego napowietrzania.');
    const fi = filtracja(z); if (fi.przeplyw > 0 && (fi.obrot < 2 || fi.obrot > 4)) dod('info', `Filtr obraca wodę ${f1(fi.obrot)} razy na godzinę`, `Celem jest 2–4 razy przy łagodnym nurcie.${fi.zmierzony ? '' : ' Liczę 60% przepływu z pudełka. Zmierz go wiadrem i stoperem.'}`);
    if (!z.napow && ((ob !== null && ob < 50) || c.temp >= 30)) dod('uwaga', 'Brakuje napowietrzania', 'W ciepłej wodzie jest mało tlenu, a filtr też go zużywa. Dodaj kamień napowietrzający.');
    if (z.skaly && c.p.odlow) dod('uwaga', 'Skały mogą utwardzać wodę', 'Sprawdź kamień kroplą octu lub kwasku. Jeśli się pieni, usuń go.');
    const r = { alarm: 0, uwaga: 1, info: 2 };
    return a.sort((x, y) => r[x.poz] - r[y.poz]);
  };

  return { DZIEN, PROFILE, MINERALY, POKARMY, OSLONY, WYSTROJE, METODY, POLA, HARMONOGRAM, jest, brutto, litry, cele, obsada, gramy, bialko, karmienie, udzialNH3, poPodmianie, parowanieWzor, parowanie, przepis, ostatnie, przyrost, dojrzalosc, harmonogram, plan, prognoza, filtracja, ocena, ostrzezenia };
})();
if (typeof module !== 'undefined') module.exports = Silnik;
