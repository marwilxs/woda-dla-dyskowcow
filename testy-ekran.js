// Ekran testów Zooleka: kroki z rysunkami, minutnik, licznik kropli i odczyt ze zdjęcia. Zdjęcie nie opuszcza urządzenia.
// app.js przekazuje swoje narzędzia; wpisz(wyniki, notatka) otwiera formularz pomiaru z wynikami.
const EkranTestow = ({ $, esc, f, liczba, pam, info, wpisz, mozna }) => {
  const box = $('#testy'), polowa = v => Jezyk.pole(v), napis = i => { const s = skraj?.[i === 0 ? 0 : i === skala.length - 1 ? 1 : 2]; return s ? (Jezyk.kod === 'en' ? s.replace(',', '.') : s) : polowa(skala[i]); };
  let t = null, skala = null, barwy = null, skraj = null, nrSkali = 0, kr = {}, mnoz = 1, foto = null, stoper = null;
  const minuty = s => (s < 60 ? tl`${s} s` : tl`${s / 60} min`), zegar = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ── Rysunki kroków ────────────────────────────────────────
  const fiolka = (x, h, kol = 'var(--t-woda)') => `<path d="M${x + 3} ${82 - h}h28v${h - 6}q0 6-6 6h-16q-6 0-6-6z" fill="${kol}"/><path d="M${x} 22h34M${x + 3} 22v54q0 6 6 6h16q6 0 6-6v-54" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>`;
  const butelka = (x, nr) => `<g transform="translate(${x} 4)"><path d="M6 0h24v26l-7 6v6h-10v-6l-7-6z" fill="var(--t-but)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><text x="18" y="19" text-anchor="middle" class="t-nr">${esc(nr)}</text></g>`;
  const kropla = (x, y) => `<path class="t-kr" d="M${x} ${y}q6 8 0 12q-6-4 0-12z" fill="var(--akc)"/>`;
  const RYS = {
    plucz: () => fiolka(43, 30) + '<path d="M18 66q-12-24 8-42M26 24l-9 1M26 24l1 9M102 24q12 24-8 42M94 66l9-1M94 66l-1-9" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linecap="round"/><text x="60" y="14" text-anchor="middle" class="t-w">3×</text>',
    woda: ([, ml, ile]) => (ile === 2 ? fiolka(10, 34) + fiolka(74, 34) : fiolka(43, 34)) + `<text x="60" y="14" text-anchor="middle" class="t-w">${ml} ml</text>`,
    krople: ([, n, nr]) => fiolka(16, 34) + `<g transform="translate(-3 -4)">${typeof nr === 'number' ? butelka(18, nr) : butelka(18, '')}</g>` + kropla(33, 38) + `<text x="88" y="52" text-anchor="middle" class="t-d">${n}×</text>`,
    proszek: ([, nr]) => fiolka(16, 34) + `<path d="M34 16h52" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><ellipse cx="33" cy="15" rx="15" ry="6" fill="var(--t-but)" stroke="currentColor" stroke-width="2.5"/>${nr ? `<circle cx="88" cy="52" r="17" fill="var(--t-but)" stroke="currentColor" stroke-width="2.5"/><text x="88" y="58" text-anchor="middle" class="t-nr">${nr}</text>` : ''}`,
    czekaj: () => '<circle cx="60" cy="48" r="32" fill="var(--t-but)" stroke="currentColor" stroke-width="2.5"/><path d="M60 28v20l13 9M54 8h12" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
    licz: ([, nr]) => fiolka(16, 34, 'var(--t-zm)') + `<g transform="translate(-3 -4)">${butelka(18, nr)}</g>` + kropla(33, 38) + '<text x="88" y="52" text-anchor="middle" class="t-d">+1</text>',
    czytaj: () => fiolka(43, 34, 'var(--t-zm)') + '<g stroke="currentColor" stroke-width="2"><circle cx="16" cy="44" r="10" fill="#e6e35a"/><circle cx="16" cy="70" r="10" fill="#a5df88"/><circle cx="104" cy="44" r="10" fill="#84dfca"/><circle cx="104" cy="70" r="10" fill="#1a8f92"/></g>',
    opis: () => fiolka(43, 0) + '<path d="M14 50h20M26 42l8 8-8 8M86 50h20M98 42l8 8-8 8" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linecap="round"/>',
  };
  const OPIS = {
    plucz: () => tl('Przepłucz fiolkę i strzykawkę trzykrotnie badaną wodą.'),
    woda: ([, ml, ile]) => (ile === 2 ? tl`Nalej po ${ml} ml badanej wody do dwóch fiolek. Odczynniki dodawaj tylko do jednej.` : tl`Odmierz strzykawką ${ml} ml badanej wody, bez pęcherzyków.`),
    krople: ([, n, nr]) => (typeof nr === 'number' ? tl`Dodaj ${n} kropli odczynnika ${nr} i wymieszaj.` : tl`Dodaj ${n} krople z butelki ${nr} i wymieszaj.`),
    proszek: ([, nr]) => (nr ? tl`Dodaj płaską łyżeczkę proszku ${nr} i mieszaj, aż się rozpuści.` : tl('Dodaj płaską łyżeczkę proszku, zamknij i mieszaj, aż się rozpuści.')),
    czekaj: ([, s, s2, op]) => op || (s2 ? tl`Odczekaj ${minuty(s)} powyżej 25°C albo ${minuty(s2)} w niższej temperaturze.` : tl`Odczekaj ${minuty(s)}.`),
    licz: ([, nr, co]) => tl`Dodawaj odczynnik ${nr} po jednej kropli, mieszaj po każdej i licz, aż ${co}.`,
    czytaj: k => k[1], opis: k => k[1],
  };
  const krok = (k, i) => `<li><svg viewBox="0 0 120 88" aria-hidden="true">${RYS[k[0]](k)}</svg><div><b class="t-lp">${i + 1}</b><p>${OPIS[k[0]](k)}</p>${k[0] === 'czekaj' ? `<div class="rzad">${[k[1], k[2]].filter(Boolean).map(s => `<button class="maly" data-t="stoper" data-s="${s}">${tl`Odmierz ${minuty(s)}`}</button>`).join('')}</div>` : ''}${k[0] === 'licz' ? wzorzec(k[4]) + licznik(k[3]) : ''}</div></li>`;
  const wzorzec = b => (b ? `<div class="t-wzor" role="img" aria-label="${tl('Zmiana barwy z wzorca w zestawie: od koloru po lewej do koloru po prawej')}" style="background:linear-gradient(90deg,${b[0]},${b[1]} 44%,${b[2]} 52%,${b[3]} 60%,${b[4]})"><span>${tl('Dodawaj dalej')}</span><span>${tl('Koniec')}</span></div>` : '');
  const licznik = k => tl`<div class="t-licz"><button data-t="kr" data-k="${k}" data-d="-1" aria-label="Odejmij kroplę">−</button><output id="t-kr-${k}">${kr[k] || 0}</output><button class="g" data-t="kr" data-k="${k}" data-d="1">Kropla</button></div>`;

  // ── Lista i strona testu ──────────────────────────────────
  const lista = () => tl`<h2>Testy Zoolek Aquatest</h2><p>Wybierz test. Poprowadzę Cię krok po kroku, odmierzę czas i pomogę odczytać kolor ze zdjęcia.</p>${Testy.GRUPY.map((g, i) => `<h3 class="t-gr">${g}</h3><div class="t-lista">${Testy.LISTA.filter(x => x.grupa === i).map(x => `<a href="#testy/${x.id}"><b>${x.znak}</b><span>${x.n}</span><small>${Jezyk.kod === 'en' ? x.zakres.replace(/(\d),(\d)/g, '$1.$2') : x.zakres}${/^\d[\d,–]*$/.test(x.zakres) ? ` ${x.j}` : ''}</small></a>`).join('')}</div>`).join('')}`;
  function strona() {
    box.innerHTML = tl`<p><a href="#testy">Wszystkie testy</a></p><div class="t-tyt"><b>${t.znak}</b><h2>${t.n}</h2></div>${t.przed ? `<p class="t-uw">${t.przed}</p>` : ''}<ol class="t-kroki">${t.kroki.map(krok).join('')}</ol><p class="t-uw">${t.uw}</p><div id="t-odczyt"></div><p class="maly2"><a href="${Testy.instrukcja(t)}" target="_blank" rel="noopener">Instrukcja producenta (PDF)</a>. Jeśli ulotka z Twojego pudełka podaje inne dawki, trzymaj się ulotki.</p>`;
    odczyt();
  }
  function odczyt() {
    const o = $('#t-odczyt');
    if (t.licz) {
      o.innerHTML = tl`<h3>Wynik</h3>${t.proba ? tl`<label for="t-proba" class="t-waskie">Ile wody było w fiolce<select id="t-proba"><option value="0.5">10 ml, woda bardzo miękka</option><option value="1">5 ml</option><option value="2">2,5 ml, woda twarda</option></select></label>` : ''}<div id="t-wyn" aria-live="polite"></div>`;
      if (t.proba) $('#t-proba').value = mnoz; wynikKropli(); return;
    }
    if (t.reczny) { o.innerHTML = tl('<h3>Wynik</h3>') + pole(); return; }
    skala = t.skale ? t.skale[nrSkali][1] : t.skala || pam.get('dyskowce-skale')?.[t.id] || null;
    barwy = t.skale ? t.skale[nrSkali][2] : t.barwy; skraj = t.skale?.[nrSkali][3];
    o.innerHTML = tl`<h3>Odczytaj kolor</h3>${t.skale ? `<div class="rzad" role="group" aria-label="${tl('Zakres')}">${t.skale.map(([n], i) => `<button class="maly" data-t="zakres" data-i="${i}" aria-pressed="${i === nrSkali}">${n}</button>`).join('')}</div>` : ''}
    ${t.skala || t.skale ? '' : tl`<label for="t-skala">Liczby spod pól Twojej skali, od najmniejszej <small>oddziel spacją, zapamiętam je</small><input id="t-skala" inputmode="text" placeholder="np. 0 0,5 1 2 5" value="${esc((skala || []).map(polowa).join(' '))}"></label>`}
    ${skala ? `<div class="t-pola">${skala.map((v, i) => `<button data-t="pole" data-v="${v}"${skraj && (i === 0 || i === skala.length - 1) ? ' data-skraj' : ''}${barwy ? ` style="--b:${barwy[i]}"` : ''}>${barwy ? '<i></i>' : ''}${napis(i)}</button>`).join('')}</div><p class="maly2">${barwy ? tl('Kolory na ekranie są orientacyjne. Porównuj z papierową skalą z zestawu.') : tl('Sprawdź, czy liczby zgadzają się z Twoją papierową skalą.')}</p>
    <div class="t-foto"><p><b>${tl('Nie masz pewności? Zrób zdjęcie.')}</b> ${t.komp ? tl('Połóż skalę płasko, próbkę z odczynnikiem postaw na białym polu i fotografuj pionowo z góry.') : t.gora ? tl('Połóż skalę płasko, trzymaj otwartą fiolkę nad jej białym papierem i fotografuj pionowo z góry.') : tl('Połóż skalę płasko, fiolkę postaw na białym papierze skali, obok pól.')} ${tl('W kadrze mają być wszystkie pola. Światło dzienne, bez lampy akwariowej, cienia i odblasków.')}</p><div class="rzad"><label class="guz t-plik">${tl('Zrób zdjęcie')}<input type="file" accept="image/*" capture="environment"></label><label class="guz obrys t-plik">${tl('Wczytaj zdjęcie')}<input type="file" accept="image/*"></label></div><p class="maly2">${tl('Zdjęcie zostaje na Twoim urządzeniu.')}</p><div id="t-obraz"></div><div id="t-ocena" aria-live="polite"></div></div>` : ''}${pole()}`;
    foto = null;
  }
  const zapis = () => `<div class="t-moz"${mozna() ? '' : ' hidden'}>${tl('<button class="g" data-t="wpisz">Wpisz do pomiarów</button>')}</div>`; // akwarium może się wczytać później niż ekran
  const pole = () => tl`<div class="t-zapis"><label for="t-w">Twój wynik <small>${t.j}</small><input id="t-w" inputmode="decimal"></label>${zapis()}</div>${['nh4', 'no2', 'no3'].includes(t.k) ? tl('<p class="maly2">Gdy wahasz się między dwoma polami, wpisz wyższe. To bezpieczniejsze dla ryb.</p>') : ''}`;
  const kropli = () => (Object.keys(t.licz).every(k => kr[k]) || (t.proba && (kr.a || kr.b)) ? t.wynik({ a: kr.a || 0, b: kr.b || 0 }, mnoz).filter(([k]) => !t.proba || kr[k === 'kh' ? 'a' : 'b']) : []);
  function wynikKropli() {
    const w = kropli(), zle = w.some(x => x[2] < 0);
    $('#t-wyn').innerHTML = zle ? tl('<p class="alarm">Z tych liczb wychodzi wynik ujemny. Sprawdź, czy pomiary nie są zamienione.</p>') : w.length ? `<ul class="t-liczby">${w.map(([, n, v, j]) => `<li><b>${f(v)}</b> ${j} ${n}</li>`).join('')}</ul>${zapis()}` : tl('<p>Licz krople przyciskami powyżej, a wynik pojawi się tutaj.</p>');
  }

  // ── Zdjęcie ───────────────────────────────────────────────
  async function wczytaj(plik) {
    const im = new Image(), u = URL.createObjectURL(plik); im.src = u;
    try { await im.decode(); } catch { return info(tl('Nie udało się otworzyć zdjęcia. Wybierz plik JPG albo PNG.')); } finally { URL.revokeObjectURL(u); }
    const m = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * m); c.height = Math.round(im.naturalHeight * m);
    const x = c.getContext('2d', { colorSpace: 'display-p3', willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); // telefony zapisują szerszą paletę niż sRGB i zieleń by się ucięła
    foto = { c, x, p3: x.getContextAttributes?.().colorSpace === 'display-p3', pkt: [], wlasne: {}, akt: null };
    const o = $('#t-obraz'); o.innerHTML = '<p class="t-pol" role="status"></p><div class="t-kadr"><canvas class="t-lupa" width="120" height="120" hidden></canvas></div>'; o.querySelector('.t-kadr').prepend(c); $('#t-ocena').innerHTML = '';
    znaczniki(); o.scrollIntoView({ block: 'start' });
  }
  const POLECENIA = () => [tl`Dotknij środka pierwszego pola skali (${napis(0)}).` + (t.wpolu ? ' ' + tl('Omiń wydrukowaną liczbę.') : ''), tl`Dotknij środka ostatniego pola skali (${napis(skala.length - 1)}).` + (t.wpolu ? ' ' + tl('Omiń wydrukowaną liczbę.') : ''), tl('Dotknij wody w fiolce, z dala od odblasków i napisów.'), tl('Kółka mają leżeć na środkach pól, a F na wodzie w fiolce. Możesz je przesunąć palcem.')];
  // punkty: 0 = pierwsze pole, 1 = ostatnie, 2 = fiolka; pola pośrednie leżą w równych odstępach albo według układu z karty testu, chyba że ktoś je przesunie
  const miejsce = i => foto.wlasne[i] || [0, 1].map(k => foto.pkt[0][k] + (foto.pkt[1][k] - foto.pkt[0][k]) * (t.uklad?.[i] ?? i / (skala.length - 1)));
  function znaczniki() {
    const { c, pkt } = foto, n = skala.length, kadr = $('.t-kadr'); $('.t-pol').textContent = POLECENIA()[pkt.length];
    kadr.querySelectorAll('button').forEach(b => b.remove()); kadr.classList.toggle('gotowe', pkt.length > 2);
    const daj = (id, [x, y], opis, kl) => { const b = document.createElement('button'); b.type = 'button'; b.className = 't-zn' + kl; b.dataset.zn = id; b.style.left = (x / c.width) * 100 + '%'; b.style.top = (y / c.height) * 100 + '%'; b.setAttribute('aria-label', opis); b.innerHTML = kl ? '<i>F</i>' : '<i></i>'; kadr.append(b); };
    if (pkt.length === 1) daj('0', pkt[0], tl`Pole ${napis(0)}`, '');
    if (pkt.length > 1) for (let i = 0; i < n; i++) daj(String(i), miejsce(i), tl`Pole ${napis(i)}`, '');
    if (pkt.length > 2) { daj('F', pkt[2], tl('Woda w fiolce'), ' f'); ocen(); }
  }
  function przesun(id, p) {
    const n = skala.length - 1, q = [Math.min(foto.c.width - 1, Math.max(0, p[0])), Math.min(foto.c.height - 1, Math.max(0, p[1]))];
    if (id === 'F') foto.pkt[2] = q; else if (id === '0') foto.pkt[0] = q; else if (Number(id) === n) foto.pkt[1] = q; else foto.wlasne[id] = q;
  }
  function kolor([x, y], r) { // mediana z kwadratu, więc pojedyncze odblaski nie szkodzą
    r = Math.max(2, Math.round(r)); const d = foto.x.getImageData(Math.round(x) - r, Math.round(y) - r, 2 * r + 1, 2 * r + 1).data, k = [[], [], []];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let j = 0; j < 3; j++) k[j].push(d[i + j]);
    return k.map(a => a.sort((p, q) => p - q)[a.length >> 1] ?? 0);
  }
  const BLEDY = { ciemno: tl('Zdjęcie jest za ciemne, żeby porównać kolory. Zrób je przy oknie, w świetle dziennym.'), swiatlo: tl('Światło na zdjęciu jest kolorowe, na przykład z lampy akwariowej, i zmienia barwy. Nie podam wyniku. Zrób zdjęcie w świetle dziennym.'), biel: tl('Między kółkami nie widzę białego papieru. Ustaw kółka na środkach pól i sprawdź, czy ich liczba się zgadza.') };
  function ocen() {
    const m = skala.map((_, i) => miejsce(i)), d = Math.hypot(m[0][0] - m.at(-1)[0], m[0][1] - m.at(-1)[1]) / (skala.length - 1), F = foto.pkt[2], o = $('#t-ocena');
    const sr = m.slice(1).map((p, i) => [(p[0] + m[i][0]) / 2, (p[1] + m[i][1]) / 2]), pola = m.map(p => kolor(p, d * .1)), biele = sr.map(p => kolor(p, d * .05)), nb = sr.reduce((a, p, i) => (Math.hypot(p[0] - F[0], p[1] - F[1]) < Math.hypot(sr[a][0] - F[0], sr[a][1] - F[1]) ? i : a), 0), fiol = kolor(F, d * .1);
    const w = Testy.odczyt({ pola, biele, fiolka: fiol, bielF: biele[nb], p3: foto.p3 });
    for (const b of box.querySelectorAll('[data-t=pole]')) b.classList.remove('moze');
    if (w.blad) return void (o.innerHTML = `<p class="alarm">${BLEDY[w.blad]}</p>`);
    const i = Math.floor(w.poz), r = w.poz - i, css = c => (foto.p3 ? `color(display-p3 ${c.map(v => (v / 255).toFixed(4)).join(' ')})` : `rgb(${c})`), v = napis, kon = skala.length - 1;
    const bl = Math.round(w.poz), tekst = skraj && (bl === 0 || bl === kon) && !(r > .2 && r < .8) ? tl`poza skalą (${v(bl)})` : r > .2 && r < .8 ? tl`między ${v(i)} a ${v(i + 1)}` : Math.round(w.poz) === kon ? tl`${v(kon)} lub więcej` : tl`około ${v(Math.round(w.poz))}`;
    box.querySelectorAll('[data-t=pole]').forEach((b, k) => b.classList.toggle('moze', k >= w.od && k <= w.do));
    o.innerHTML = tl`<div class="t-porow"><span style="background:${css(fiol)}"></span>${skala.map((_, k) => `<i style="background:${css(pola[k])}"${k >= w.od && k <= w.do ? ' class="moze"' : ''}>${v(k)}</i>`).join('')}</div><p class="t-duzy">Ze zdjęcia: <b>${tekst}</b> ${t.j}</p><p class="${w.pewnosc === 'niska' ? 'alarm' : w.pewnosc === 'srednia' ? 'uwaga' : 'ok'}">${w.pewnosc === 'niska' ? tl`Niepewny odczyt: kolor wody nie pasuje dokładnie do żadnego pola. Możliwy zakres to od ${v(w.od)} do ${v(w.do)}. Porównaj wzrokiem przy oknie albo zrób drugie zdjęcie.` : w.pewnosc === 'srednia' ? tl`Odczyt przybliżony, możliwy zakres to od ${v(w.od)} do ${v(w.do)}.` : tl('Kolor dobrze pasuje do skali.')}</p><p>To podpowiedź. Porównaj sam i wybierz pole albo wpisz wynik poniżej.</p>`;
  }
  function lupa(p) {
    const l = $('.t-lupa'); if (!p) return void (l.hidden = true); const x = l.getContext('2d'), { c } = foto, s = c.width / 14;
    l.hidden = false; l.style.left = (p[0] / c.width) * 100 + '%'; l.style.top = (p[1] / c.height) * 100 + '%'; x.fillStyle = '#000'; x.fillRect(0, 0, 120, 120); x.drawImage(c, p[0] - s / 2, p[1] - s / 2, s, s, 0, 0, 120, 120); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(54, 54, 12, 12);
  }
  const naZdj = e => { const r = foto.c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * foto.c.width, ((e.clientY - r.top) / r.height) * foto.c.height]; };
  box.addEventListener('pointerdown', e => { if (!e.target.closest('.t-zn') || foto.pkt.length < 3) return; e.preventDefault();
    const b = [...box.querySelectorAll('.t-zn')].map(q => { const k = q.getBoundingClientRect(); return [Math.hypot(k.x + k.width / 2 - e.clientX, k.y + k.height / 2 - e.clientY), q]; }).sort((p, q) => p[0] - q[0])[0][1]; // pola dotyku sąsiadów zachodzą na siebie, więc najbliższy
    b.focus(); foto.akt = b.dataset.zn; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (!foto?.akt) return; const p = naZdj(e), b = $(`.t-zn[data-zn="${foto.akt}"]`); przesun(foto.akt, p); b.style.left = (p[0] / foto.c.width) * 100 + '%'; b.style.top = (p[1] / foto.c.height) * 100 + '%'; lupa(p); });
  const pusc = () => { if (!foto?.akt) return; foto.akt = null; lupa(null); foto.pusc = Date.now(); znaczniki(); };
  box.addEventListener('pointerup', pusc); box.addEventListener('pointercancel', pusc);
  box.addEventListener('keydown', e => { const b = e.target.closest('.t-zn'), k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !k || foto.pkt.length < 3) return; e.preventDefault(); const id = b.dataset.zn, p = id === 'F' ? foto.pkt[2] : miejsce(Number(id)), s = foto.c.width / 200; przesun(id, [p[0] + k[0] * s, p[1] + k[1] * s]); znaczniki(); $(`.t-zn[data-zn="${id}"]`).focus(); });

  // ── Minutnik ──────────────────────────────────────────────
  function tik() {
    const e = $('#t-stoper'), zost = Math.max(0, Math.ceil((stoper.do - Date.now()) / 1000)); e.querySelector('b').textContent = zost ? zegar(zost) : tl('Czas minął');
    if (zost) return; clearInterval(stoper.id); e.classList.add('koniec'); navigator.vibrate?.([300, 150, 300]);
    try { const o = stoper.au.createOscillator(), g = stoper.au.createGain(); g.gain.value = .15; o.frequency.value = 880; o.connect(g).connect(stoper.au.destination); o.start(); o.stop(stoper.au.currentTime + .7); } catch { /* bez dźwięku */ }
  }
  function odmierz(s) {
    if (stoper) { clearInterval(stoper.id); stoper.au?.close?.(); }
    const K = window.AudioContext || window.webkitAudioContext; stoper = { do: Date.now() + s * 1000, au: K ? new K() : null };
    const e = $('#t-stoper'); e.hidden = false; e.classList.remove('koniec'); e.querySelector('span').textContent = t.znak; stoper.id = setInterval(tik, 250); tik();
  }
  $('#t-stoper').addEventListener('click', e => { if (!e.target.closest('button')) return; clearInterval(stoper.id); stoper.au?.close?.(); stoper = null; $('#t-stoper').hidden = true; });

  box.addEventListener('click', e => {
    if (e.target === foto?.c && foto.pkt.length < 3 && Date.now() - (foto.pusc || 0) > 300) { foto.pkt.push(naZdj(e)); return znaczniki(); }
    const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t;
    if (a === 'stoper') odmierz(Number(b.dataset.s));
    if (a === 'kr') { const k = b.dataset.k; kr[k] = Math.max(0, (kr[k] || 0) + Number(b.dataset.d)); $('#t-kr-' + k).textContent = kr[k]; wynikKropli(); }
    if (a === 'zakres') { nrSkali = Number(b.dataset.i); odczyt(); }
    if (a === 'pole') {
      if ('skraj' in b.dataset) { $('#t-w').value = ''; return info(nrSkali ? tl('Wynik jest poza tym zakresem. Zrób test drugim wskaźnikiem, 4,5–9,0.') : tl('Wynik jest poza skalą testu. Zmierz pH miernikiem.')); }
      $('#t-w').value = polowa(b.dataset.v);
    }
    if (a === 'wpisz') {
      const w = t.licz ? kropli() : [[t.k, t.znak, liczba($('#t-w').value), t.j]];
      if (w.some(x => x[2] === null)) { info(tl('Wpisz albo wybierz wynik.')); return $('#t-w').focus(); }
      wpisz(Object.fromEntries(w.filter(x => x[0]).map(x => [x[0], Math.round(x[2] * 1000) / 1000])), w.filter(x => !x[0]).map(x => `${x[1]} ${f(x[2], 2)} ${x[3]}`).join(', '));
    }
  });
  box.addEventListener('change', e => {
    if (e.target.type === 'file' && e.target.files[0]) { const p = e.target.files[0]; e.target.value = ''; wczytaj(p); }
    if (e.target.id === 't-proba') { mnoz = Number(e.target.value); wynikKropli(); }
    if (e.target.id === 't-skala') { const l = Testy.wartosci(e.target.value); if (!l) return info(tl('Wpisz co najmniej trzy liczby, od najmniejszej do największej.')); pam.set('dyskowce-skale', { ...pam.get('dyskowce-skale'), [t.id]: l }); odczyt(); }
  });
  let bylo;
  return () => { // odświeżenie danych w tle nie kasuje rozpoczętego testu
    const id = location.hash.split('/')[1] || ''; if (id === bylo) { for (const e of box.querySelectorAll('.t-moz')) e.hidden = !mozna(); return; } const pierwszy = bylo === undefined; bylo = id;
    t = Testy.LISTA.find(x => x.id === id) || null; kr = {}; mnoz = 1; nrSkali = 0; foto = null; if (t) strona(); else box.innerHTML = lista(); if (!pierwszy) scrollTo(0, 0);
  };
};
