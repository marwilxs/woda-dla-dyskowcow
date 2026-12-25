{
const S = Silnik, D = S.DZIEN, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const f = (v, m = 1) => (S.jest(v) ? v.toLocaleString('pl-PL', { maximumFractionDigits: m }) : '–');
const liczba = v => { const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'); const n = t === '' ? NaN : Number(t); return isFinite(n) && n >= 0 ? n : null; };
const dwa = n => String(n).padStart(2, '0');
const lokalna = t => { const d = new Date(t); return `${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}T${dwa(d.getHours())}:${dwa(d.getMinutes())}`; };
const dzien0 = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const roznica = t => Math.round((dzien0(t) - dzien0(Date.now())) / D);
const kiedy = t => { const r = roznica(t); return r === 0 ? 'dziś' : r === 1 ? 'jutro' : r === -1 ? 'wczoraj' : r < 0 ? `${-r} dni temu` : `za ${r} dni`; };
const dataKr = t => new Date(t).toLocaleString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const NAZWY = { nh4: ['NH₄', 'mg/l', 2], no2: ['NO₂', 'mg/l', 2], no3: ['NO₃', 'mg/l', 0], kh: ['KH', '°dKH', 1], ph: ['pH', '', 1], ec: ['Przewodność', 'µS/cm', 0], temp: ['Temperatura', '°C', 1], gh: ['GH', '°dGH', 1], cl: ['Chlorki', 'mg/l', 0], po4: ['PO₄', 'mg/l', 2], glony: ['Glony', 'ocena 0–3', 0] };
const POZ = { alarm: 'Pilne', uwaga: 'Uwaga', info: 'Warto wiedzieć' };

// ── Stan i zapis ────────────────────────────────────────────
const st = { zb: [], wp: [], id: null, zrodlo: null, gotZ: false, gotW: false, edyt: null };
let kolZ = null, kolW = null, tInfo;
const pam = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const info = t => { const d = $('#dlg').open && $('#d-blad'); if (d) return void (d.textContent = t); const e = $('#info'); // komunikat pod otwartym oknem byłby zasłonięty
  e.textContent = t; e.hidden = false; clearTimeout(tInfo); tInfo = setTimeout(() => (e.hidden = true), 3500); };
const stan = t => ($('#stan').textContent = t);
const z = () => st.zb.find(a => a.id === st.id);
const wp = () => st.wp.filter(w => w.aq === st.id);
const nowyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const blad = e => { stan('Nie zapisano'); info(e?.code === 'quota_exceeded' ? 'Brak miejsca na nowe wpisy. Usuń stare z dziennika.' : 'Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.'); };
const lokalnie = () => pam.set('dyskowce-dane', { zb: st.zb, wp: st.wp });

const czeka = {}; // zmienione pola akwariów, zapisywane po kolei
let pisze = false, tZapis;
const zapiszPola = (id, pola) => { czeka[id] = { ...czeka[id], ...pola }; stan('Zapisuję…'); clearTimeout(tZapis); tZapis = setTimeout(oproznij, 500); };
addEventListener('pagehide', () => { if (Object.keys(czeka).length) oproznij(); }); // zmiana sprzed chwili nie ginie przy zamknięciu
async function oproznij() {
  if (pisze) return;
  if (st.zrodlo !== 'db') { for (const k in czeka) delete czeka[k]; stan(lokalnie() ? 'Zapisane w tej przeglądarce' : 'Brak zapisu'); return; }
  pisze = true;
  for (const id of Object.keys(czeka)) {
    const p = czeka[id]; delete czeka[id];
    try { await kolZ.doc(id).update(p); stan('Zapisane'); } catch (e) { czeka[id] = { ...p, ...czeka[id] }; blad(e); pisze = false; return; }
  }
  pisze = false; if (Object.keys(czeka).length) oproznij();
}
async function zapiszWpis(w) {
  const id = w.id || nowyId(), dane = { ...w }; delete dane.id;
  const byl = st.wp; st.wp = [...st.wp.filter(q => q.id !== id), { ...dane, id }]; rysuj();
  if (st.zrodlo !== 'db') { if (!lokalnie()) info('Ta przeglądarka blokuje zapis, wpis zniknie po zamknięciu.'); return true; }
  try { await kolW.doc(id).set(dane); return true; } catch (e) { st.wp = byl; rysuj(); blad(e); return false; }
}
async function usunWpis(id) {
  const byl = st.wp; st.wp = st.wp.filter(w => w.id !== id); rysuj();
  if (st.zrodlo !== 'db') return void lokalnie();
  try { await kolW.doc(id).delete(); } catch (e) { st.wp = byl; rysuj(); blad(e); }
}
const NOWE = () => ({ nazwa: 'Moje akwarium', start: lokalna(Date.now()).slice(0, 10), dl: 120, szer: 50, wys: 50, netto: null, wystroj: 'ozdobne', podloze: '', rosliny: true, drewno: false, skaly: false, oslona: 'otwarte', pokojT: 22, pokojRH: 50, profil: 'dorosle', ile: 5, dlRyb: 12, inne: '', pokarmy: [{ typ: 'granulat', jak: 'g', g: 5, d: null, h: null, szt: 1, proc: null }], filtry: [{ typ: 'kubelek', nazwa: '', media: null, przeplyw: null, zmierzony: null }], prefiltr: false, napow: true, uv: false, gabkaDni: 7, prefDni: 30, kubDni: 150, metoda: 'sol', mineral: '', roEC: 10, miernik: 0.5, cele: {}, utw: Date.now() });
// Gotowe modele akwariów
const opcjeAkw = w => `<option value="">Inne, wpiszę wymiary</option>${Akwaria.GRUPY.map(g => `<optgroup label="${g}">${Akwaria.LISTA.filter(x => x.grupa === g).map(x => `<option value="${x.id}"${x.id === w ? ' selected' : ''}>${x.nazwa}</option>`).join('')}</optgroup>`).join('')}`;
const zModelu = (a, id) => { // wpisana woda netto zostaje, jeśli zbiornik ma tę samą pojemność
  const m = Akwaria.znajdz(id); if (!m) return { model: '', ...((a.ksztalt || 'prostokat') === 'prostokat' ? { poj: null } : {}) };
  return { model: id, dl: m.dl, szer: m.szer, wys: m.wys, poj: m.poj, ksztalt: m.ksztalt, netto: Math.abs(S.brutto(a) / m.poj - 1) < 0.01 ? a.netto ?? null : null };
};
// Okno z nazwą: przy zakładaniu akwarium i przy zmianie nazwy
function oknoNazwy(nowe) {
  dlgW = { typ: nowe ? 'nowe' : 'nazwa' };
  $('#fdlg').innerHTML = `<h2 id="dlg-t">${nowe ? 'Nowe akwarium' : 'Zmień nazwę'}</h2><label for="d-nazwa">Nazwa akwarium<input id="d-nazwa" name="nazwa" maxlength="60" placeholder="np. Salon 240 l" value="${nowe ? '' : esc(z().nazwa)}"></label>${nowe ? `<label for="d-model">Jaki to zbiornik<select id="d-model" name="model">${opcjeAkw('')}</select></label>` : ''}<p id="d-blad" class="alarm" role="alert"></p><div class="rzad"><button class="g" value="ok">${nowe ? 'Dodaj' : 'Zapisz'}</button><button type="button" data-a="zamknij">Anuluj</button></div>`;
  $('#dlg').showModal(); $('#d-nazwa').select();
}
function zmienNazwe(nazwa) {
  st.zb = st.zb.map(a => (a.id === st.id ? { ...a, nazwa } : a)); zapiszPola(st.id, { nazwa }); formularze(); rysuj();
}
async function dodaj(nazwa, model) {
  const id = nowyId(), n = { ...NOWE(), nazwa, ...(model ? zModelu(NOWE(), model) : {}) };
  st.zb = [...st.zb, { ...n, id }]; wybierz(id); location.hash = 'akwarium';
  if (st.zrodlo !== 'db') return void lokalnie();
  try { await kolZ.doc(id).set(n); } catch (e) { st.zb = st.zb.filter(a => a.id !== id); wybierz(st.zb[0]?.id ?? null); blad(e); }
}
const wybierz = id => { st.id = id; st.edyt = null; pam.set('dyskowce-wybor', id); formularze(); rysuj(); };

// ── Formularze akwarium i wody (data-z = ścieżka pola) ─────
const wez = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const pole = (p, l, dop = '', pod = '') => { const id = 'z-' + p.replace(/\./g, '-'); return `<label for="${id}">${l}${dop ? ` <small>${dop}</small>` : ''}<input id="${id}" data-z="${p}" inputmode="decimal" value="${esc(S.jest(wez(z(), p)) ? String(wez(z(), p)).replace('.', ',') : '')}" placeholder="${esc(pod)}"></label>`; };
const tekst = (p, l, typ = 'text') => `<label for="z-${p.replace(/\./g, '-')}">${l}<input id="z-${p.replace(/\./g, '-')}" data-z="${p}" data-t="t" type="${typ}" value="${esc(wez(z(), p))}" maxlength="200"></label>`;
const wybor = (p, l, opcje) => `<label for="z-${p.replace(/\./g, '-')}">${l}<select id="z-${p.replace(/\./g, '-')}" data-z="${p}" data-t="t">${opcje.map(([v, n]) => `<option value="${v}"${(wez(z(), p) ?? '') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
const ptak = (p, l) => `<label class="ptak"><input id="z-${p.replace(/\./g, '-')}" type="checkbox" data-z="${p}" data-t="b"${wez(z(), p) ? ' checked' : ''}>${l}</label>`;
const pary = (o, n = x => x.nazwa) => Object.entries(o).map(([k, v]) => [k, n(v)]);

function listaZb() {
  const sel = $('#zb'); sel.innerHTML = st.zb.map(a => `<option value="${esc(a.id)}"${a.id === st.id ? ' selected' : ''}>${esc(a.nazwa)}</option>`).join('') + '<option value="+">+ Nowe akwarium</option>'; sel.hidden = !st.zb.length; $('#nazwij').hidden = !st.zb.length;
}
function formularze() {
  listaZb();
  const a = z(); if (!a) return;
  $('#fzb').innerHTML = `
  <fieldset><legend>Zbiornik</legend><label for="z-model" style="max-width:560px;margin-bottom:14px">Model akwarium<select id="z-model" data-z="model" data-t="t">${opcjeAkw(a.model)}</select></label><div class="siatka">${tekst('nazwa', 'Nazwa')}${tekst('start', 'Data założenia', 'date')}${pole('dl', 'Długość', 'cm')}${pole('szer', 'Szerokość', 'cm')}${pole('wys', 'Wysokość', 'cm')}${wybor('ksztalt', 'Kształt', pary(S.KSZTALTY, x => x[0]))}${(a.ksztalt || 'prostokat') !== 'prostokat' ? pole('poj', 'Pojemność brutto', 'l', 'oszacuję') : ''}${pole('netto', 'Woda netto', 'l', 'policzę sam')}${wybor('wystroj', 'Rodzaj', pary(S.WYSTROJE, x => x[0]))}${tekst('podloze', 'Podłoże (nazwa, grubość)')}</div><div class="rzad" style="gap:4px 24px;margin-top:10px">${ptak('rosliny', 'Rośliny')}${ptak('drewno', 'Korzenie lub drewno')}${ptak('skaly', 'Skały')}</div><p class="maly2" id="netto-op"></p></fieldset>
  <fieldset><legend>Ryby</legend><div class="siatka">${wybor('profil', 'Jakie dyskowce', pary(S.PROFILE))}${pole('ile', 'Liczba dyskowców')}${pole('dlRyb', 'Średnica ryb', 'cm')}</div><div style="margin-top:14px">${tekst('inne', 'Pozostałe ryby')}</div></fieldset>
  <fieldset><legend>Pokarm na jeden dzień</legend><p>Białko i azot policzę z rodzaju pokarmu.</p>${(a.pokarmy || []).map((p, i) => `<div class="wiersz">${wybor(`pokarmy.${i}.typ`, 'Pokarm', pary(S.POKARMY))}${p.typ === 'inny' ? pole(`pokarmy.${i}.proc`, 'Białko', '%') : ''}${wybor(`pokarmy.${i}.jak`, 'Porcja', [['g', 'W gramach'], ['krazek', 'Krążek'], ['kostka', 'Kostka prostokątna']])}${p.jak === 'kostka' ? pole(`pokarmy.${i}.dl`, 'Długość', 'cm') + pole(`pokarmy.${i}.szer`, 'Szerokość', 'cm') + pole(`pokarmy.${i}.h`, 'Grubość', 'cm') + pole(`pokarmy.${i}.szt`, 'Sztuk dziennie') : p.jak === 'krazek' ? pole(`pokarmy.${i}.d`, 'Średnica', 'cm') + pole(`pokarmy.${i}.h`, 'Grubość', 'cm') + pole(`pokarmy.${i}.szt`, 'Sztuk dziennie') : pole(`pokarmy.${i}.g`, 'Gramów dziennie')}<button class="maly" data-a="usun-el" data-l="pokarmy" data-i="${i}">Usuń</button></div>`).join('')}<button class="maly" data-a="dodaj-el" data-l="pokarmy">Dodaj pokarm</button><p id="karm-op"></p></fieldset>
  <fieldset><legend>Filtracja i napowietrzanie</legend>${(a.filtry || []).map((p, i) => `<div class="wiersz">${wybor(`filtry.${i}.typ`, 'Typ', [['kubelek', 'Kubełek'], ['sump', 'Sump'], ['wew', 'Wewnętrzny'], ['gabka', 'Gąbkowy'], ['kaskada', 'Kaskada']])}${tekst(`filtry.${i}.nazwa`, 'Model')}${pole(`filtry.${i}.media`, 'Wkłady', 'l')}${pole(`filtry.${i}.przeplyw`, 'Przepływ z pudełka', 'l/h')}${pole(`filtry.${i}.zmierzony`, 'Zmierzony', 'l/h')}<button class="maly" data-a="usun-el" data-l="filtry" data-i="${i}">Usuń</button></div>`).join('')}<button class="maly" data-a="dodaj-el" data-l="filtry">Dodaj filtr</button><div class="rzad" style="gap:4px 24px;margin:12px 0">${ptak('prefiltr', 'Prefiltr przed kubełkiem')}${ptak('napow', 'Kamień napowietrzający')}${ptak('uv', 'Lampa UV')}</div><div class="siatka">${pole('gabkaDni', 'Gąbka na wlocie co', 'dni')}${pole('prefDni', 'Prefiltr co', 'dni')}${pole('kubDni', 'Kubełek co', 'dni')}</div><p id="filtr-op"></p></fieldset>
  <fieldset id="f-glony"><legend>Światło i glony</legend>${ptak('glony.on', '<b>Ogranicz glony</b>')}<p>${a.glony?.on ? `Włączone. Plan obniża cel NO₃ do ${S.GLONY.no3} mg/l i pilnuje PO₄, a zakładka Dziś podaje, co zrobić. Bezpieczeństwo ryb ma zawsze pierwszeństwo.` : 'Włącz, jeśli bardzo zależy Ci na małej ilości glonów. Dostaniesz niższe cele i listę zadań. Możesz to w każdej chwili wyłączyć.'}</p><div class="siatka">${pole('glony.godz', 'Światło', 'godzin dziennie')}${wybor('glony.moc', 'Siła światła', Object.entries(S.MOC))}${a.glony?.on ? wybor('glony.po4', 'Cel PO₄', [['', '1 mg/l'], ['0.25', '0,25 mg/l']]) : ''}</div>${ptak('glony.slonce', 'Na akwarium pada słońce z okna')}</fieldset>
  <fieldset><legend>Pokrywa i pokój</legend><div class="siatka">${wybor('oslona', 'Pokrywa', pary(S.OSLONY, x => x[0]))}${pole('pokojT', 'Temperatura w pokoju', '°C')}${pole('pokojRH', 'Wilgotność w pokoju', '%')}</div></fieldset>
  <fieldset><legend>Dotychczasowe podmiany</legend><p>Posłużą do porównania z planem.</p><div class="siatka">${pole('zwyklaL', 'Ile', 'l')}${pole('zwyklaDni', 'Co ile', 'dni')}</div></fieldset>
  ${st.zrodlo === 'db' || window.claude ? '' : `<fieldset><legend>Kopia zapasowa</legend><p>${chmura ? 'Dane są tylko w tej przeglądarce. Zaloguj się, żeby mieć je na każdym urządzeniu, albo zapisz' : 'Dane są tylko w tej przeglądarce. Zapisz'} plik, żeby ich nie stracić albo przenieść je na inne urządzenie. Wczytanie dodaje akwaria z pliku, a te same wpisy zastępuje.</p><div class="rzad"><button data-a="kopia">Zapisz do pliku</button><button data-a="wczytaj">Wczytaj z pliku</button><input id="plik" type="file" accept="application/json,.json" aria-label="Plik z kopią" hidden></div></fieldset>`}
  <button data-a="usun-zb" class="maly">Usuń to akwarium</button>`;
  const ileL = $('#ile-l')?.value || '', M = a.mineral, m = a.metoda, zr = m === 'odpad' ? 'odpad' : 'kran', c = S.cele(a).p.start;
  $('#przepis-we').innerHTML = `<h2>Przygotuj wodę</h2><div class="siatka" style="margin-top:18px"><label for="ile-l">Ile wody <small>l</small><input id="ile-l" inputmode="decimal" placeholder="z planu" value="${esc(ileL)}"></label>${wybor('metoda', 'Z czego', Object.entries(S.METODY))}${m === 'sol' ? wybor('mineral', 'Sól mineralna', [['', 'Wybierz produkt'], ...pary(S.MINERALY)]) : ''}${m === 'sol' && M && !S.MINERALY[M]?.k ? pole('mk', 'µS/cm na 1 g/l') : ''}${m === 'sol' && M === 'inny' ? pole('mgh', 'GH na 1 g/l') + pole('mkh', 'KH na 1 g/l') : ''}${m === 'zwiazki' ? wybor('cacl2', 'Chlorek wapnia', [['', 'Dwuwodny (·2H₂O)'], ['bezwodny', 'Bezwodny']]) : ''}</div>${m === 'dom' ? domWe(a) : '<p style="margin-top:18px"><button data-a="dom">Sprawdź, czy zrobisz wodę z tego, co masz w domu</button></p>'}`;
  $('#fwoda').innerHTML = `<div class="dwa"><fieldset style="margin:0"><legend>Woda, którą masz</legend><div class="siatka">${pole('roEC', 'Przewodność RO', 'µS/cm')}${m === 'dom' && a.zapasy?.kran ? '' : pole(zr + 'EC', `${zr === 'kran' ? 'Kranówka' : 'Odpad z RO'}`, 'µS/cm') + pole(zr + 'GH', 'GH') + pole(zr + 'KH', 'KH')}${pole(zr + 'NO3', m === 'dom' ? 'NO₃ kranówki' : 'NO₃', 'mg/l')}${a.glony?.on || S.jest(a[zr + 'PO4']) ? pole(zr + 'PO4', m === 'dom' ? 'PO₄ kranówki' : 'PO₄', 'mg/l') : ''}${pole('miernik', 'Mnożnik ppm miernika', '', '0,5')}</div>${ptak('chloramina', 'W kranówce jest chloramina')}
  <details class="pomoc"><summary>Skąd wziąć mnożnik miernika?</summary><div><p>Jest potrzebny tylko wtedy, gdy miernik pokazuje samo ppm. Aplikacja przelicza nim ppm na µS/cm. <b>Jeśli mierzysz w µS/cm, pomiń to pole.</b></p><p>Mnożnik znajdziesz w instrukcji miernika jako „TDS factor” lub „conversion factor”. Zwykle to 0,5, 0,64 albo 0,7. Jeśli miernik pokazuje obie jednostki, zmierz tę samą wodę i podziel ppm przez µS/cm.</p></div></details>
  <details class="pomoc"><summary>Co to jest chloramina i jak ją sprawdzić?</summary><div><p>To związek chloru z amoniakiem, którym część wodociągów dezynfekuje wodę. Przechodzi przez skrzela do krwi i utrudnia przenoszenie tlenu, więc ryby mogą się dusić. Odstanie wody jej skutecznie nie usuwa.</p><p><b>Jak sprawdzić:</b> zapytaj swoje wodociągi albo zbadaj kranówkę testem na chlor wolny i całkowity. Wyraźnie wyższy całkowity wskazuje na chloraminę.</p><p><b>Kiedy zaznaczyć:</b> gdy ją masz i dolewasz kranówki. Użyj wtedy uzdatniacza, który usuwa chloraminę i wiąże amoniak. Przy samym RO pole pomiń, ale regularnie wymieniaj wkład węglowy, bo to on ją zatrzymuje.</p></div></details></fieldset>
  <fieldset style="margin:0"><legend>Cele dla nowej wody</legend><p>Puste pole oznacza wartość z profilu „${S.cele(a).p.nazwa}”.</p><div class="siatka">${pole('cele.ec', 'Przewodność', 'µS/cm', f(c.ec, 0))}${pole('cele.gh', 'GH', '', f(c.gh))}${pole('cele.kh', 'KH', '', f(c.kh))}${pole('cele.no3', 'Limit NO₃', 'mg/l', f(S.cele(a).p.no3, 0))}${pole('cele.temp', 'Temperatura', '°C', '28,5')}</div>${S.cele(a).no3 < S.cele(a).no3Ryb ? `<p>„Ogranicz glony” jest włączone, więc plan celuje w NO₃ do ${f(S.cele(a).no3, 0)} mg/l.</p>` : ''}</fieldset></div>`;
  if (!st.edyt) formPomiar();
}
// „Co mam w domu”: pola wyboru składników i ocena rzeczy z kuchni
const KUCHNIA = [
  ['Soda oczyszczona', 'tak', 'Podnosi KH. Tylko wodorowęglan sodu, nie soda do prania ani kaustyczna.'],
  ['Sól gorzka', 'tak', 'To siarczan magnezu siedmiowodny, daje magnez do GH.'],
  ['Chlorek wapnia do serów', 'tak', 'Sypki, spożywczy. Daje wapń do GH.'],
  ['Woda mineralna', 'tak', 'Mieszana z RO daje GH i KH. Przepisz wartości z etykiety.'],
  ['Sól kuchenna', 'nie', 'Podnosi samą przewodność, nie daje GH ani KH.'],
  ['Proszek do pieczenia', 'nie', 'Oprócz sody ma kwaśne sole, często fosforany, i skrobię.'],
  ['Ocet i kwasek cytrynowy', 'nie', 'Zbijają KH i karmią bakterie, które zużywają tlen.'],
  ['Skorupki jaj', 'nie', 'Rozpuszczają się powoli i nie da się ich odmierzyć.'],
];
function domWe(a) {
  const q = a.zapasy || {}, gr = r => pary(S.SKLADNIKI, x => x).filter(([, x]) => x.rola === r).map(([k, x]) => ptak('zapasy.' + k, `<span>${x.nazwa} <small>${x.wzor}</small></span>`)).join('');
  return `<fieldset class="dom"><legend>Co masz w domu?</legend><p>Zaznacz wszystko, co masz. Od razu powiem, czy wystarczy.</p>
  <h3>Woda</h3><div class="ptaki">${ptak('zapasy.ro', 'Woda RO')}${ptak('zapasy.kran', 'Kranówka')}${ptak('zapasy.butelka', 'Woda mineralna z butelki')}</div>
  ${q.butelka ? `<div class="siatka">${pole('zapasy.butCa', 'Wapń', 'mg/l')}${pole('zapasy.butMg', 'Magnez', 'mg/l')}${pole('zapasy.butHCO3', 'Wodorowęglany', 'mg/l')}</div>` : ''}
  ${q.kran ? `<div class="siatka">${pole('kranGH', 'GH kranówki')}${pole('kranKH', 'KH kranówki')}${pole('kranEC', 'Przewodność', 'µS/cm')}</div>` : ''}
  <h3>Wapń</h3><div class="ptaki">${gr('ca')}</div><h3>Magnez</h3><div class="ptaki">${gr('mg')}</div><h3>KH</h3><div class="ptaki">${gr('kh')}</div>
  <h3>Inne</h3><div class="ptaki">${ptak('zapasy.k2so4', '<span>Siarczan potasu <small>K₂SO₄</small></span>')}</div>
  <details><summary>Co z kuchni się nada?</summary><div><ul class="kuchnia">${KUCHNIA.map(([n, t, o]) => `<li><b class="${t === 'nie' ? 'alarm' : 'dobrze'}">${t === 'nie' ? 'Nie' : 'Tak'}</b><span><b>${n}.</b> ${o}</span></li>`).join('')}</ul></div></details></fieldset>`;
}
const linkP = ([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`;
const ZAKUPY = {
  ro: ['Woda RO', 'Z filtra odwróconej osmozy albo ze sklepu akwarystycznego. Rozcieńcza zbyt twardą kranówkę.'],
  cacl2: ['Chlorek wapnia, spożywczy lub czysty', 'Daje wapń, czyli większość GH.'],
  mgso4: ['Siarczan magnezu, sól gorzka', 'Daje magnez. Kupisz w aptece.'],
  nahco3: ['Soda oczyszczona', `Daje KH. Kupisz w każdym sklepie spożywczym. Zamiast niej może być ${linkP(Sponsorzy.P.aqualkal)}, który mocniej podnosi pH.`],
};
function domBrak(w) {
  if (w.pusto) return '<h3>Zaznacz, co masz</h3><p>Wybierz z listy wodę i składniki, a sprawdzę, czy da się z nich zrobić wodę dla Twoich ryb.</p>';
  return `<h3>Jeszcze się nie da</h3>${w.zakupy.length ? `<p>${w.zakupy.length === 1 ? 'Brakuje jednej rzeczy' : 'Do tego, co masz, dokup'}:</p><ul class="lista">${w.zakupy.map(k => `<li><b>${ZAKUPY[k][0]}.</b> ${ZAKUPY[k][1]}</li>`).join('')}</ul><p>Możesz też kupić gotową sól mineralną do RO i wybrać ją w polu „Z czego”.</p>` : '<p>Tych celów nie osiągnę domowymi składnikami. Sprawdź niżej, czy cele GH, KH i przewodności do siebie pasują.</p>'}${w.uwagi.map(u => `<p>${esc(u)}</p>`).join('')}${w.bezTestu ? `<p>Twardość zmierzysz testem kropelkowym, na przykład ${linkP(Sponsorzy.P.testGHKH)}. Często podaje ją też lokalny wodociąg.</p>` : ''}`;
}
const STRUKT = /^glony\.on$|^model$|^ksztalt$|typ$|jak$|metoda|mineral$|profil|nazwa$|^zapasy/;
document.addEventListener('change', e => {
  const el = e.target, p = el.dataset.z;
  if (el.id === 'plik' || el.id === 'plik-start') return void wczytajKopie(el);
  if (el.id === 'zb') { if (el.value === '+') { el.value = st.id; oknoNazwy(true); } else wybierz(el.value); return; }
  if (!p || !z()) return;
  const v = el.dataset.t === 'b' ? el.checked : el.dataset.t === 't' ? el.value : liczba(el.value);
  if (!el.dataset.t && v === null && el.value.trim()) { info('Wpisz liczbę, na przykład 28,5.'); el.value = ''; }
  const kop = structuredClone(z()), cz = p.split('.'), ost = cz.pop(); let o = kop;
  for (const k of cz) o = o[k] ??= {};
  o[ost] = v; const g = p.split('.')[0], zmiany = { [g]: kop[g] };
  if (p === 'model') Object.assign(zmiany, zModelu(z(), v));
  else if (['dl', 'szer', 'wys', 'ksztalt', 'poj'].includes(p)) { // ręczna zmiana: to już nie jest gotowy model
    if (p !== 'poj' && S.jest(kop.poj) && (kop.model || (kop.ksztalt || 'prostokat') === 'prostokat')) zmiany.poj = null;
    if (kop.model) { zmiany.model = ''; $('#z-model').value = ''; }
    if (zmiany.poj === null && $('#z-poj')) $('#z-poj').value = '';
  }
  Object.assign(kop, zmiany); st.zb = st.zb.map(a => (a.id === st.id ? kop : a)); zapiszPola(st.id, zmiany);
  if (STRUKT.test(p)) { const id = el.id; formularze(); document.getElementById(id)?.focus(); }
  rysuj();
});
document.addEventListener('input', e => { if (e.target.id === 'ile-l') rPrzepis(); if (e.target.id === 'szukaj') rWiedza(); });

async function wczytajKopie(el) {
  let d; try { d = JSON.parse(await el.files[0].text()); } catch { d = null; }
  el.value = '';
  const idOk = q => q && typeof q === 'object' && typeof q.id === 'string';
  if (!Array.isArray(d?.zb) || !Array.isArray(d?.wp) || !d.zb.every(a => idOk(a) && Array.isArray(a.pokarmy) && Array.isArray(a.filtry)) || !d.wp.every(w => idOk(w) && S.jest(w.t))) return info('To nie jest kopia z tej aplikacji.');
  const dodajDo = (stare, nowe) => [...stare.filter(a => !nowe.some(b => b.id === a.id)), ...nowe];
  st.zb = dodajDo(st.zb, d.zb); st.wp = dodajDo(st.wp, d.wp); const ok = lokalnie(); location.hash = 'dzis';
  wybierz(d.zb[0]?.id ?? st.id); info(ok ? 'Kopia wczytana.' : 'Wczytane, ale przeglądarka blokuje zapis.');
}

// ── Pomiar ──────────────────────────────────────────────────
function formPomiar(w = {}) {
  const v = k => esc(S.jest(w[k]) ? String(w[k]).replace('.', ',') : ''), inp = (k, l, dop) => `<label for="p-${k}">${l} <small>${dop}</small><input id="p-${k}" name="${k}" inputmode="decimal" value="${v(k)}"></label>`;
  $('#pom-tyt').textContent = w.id ? 'Popraw pomiar' : 'Wpisz pomiar';
  $('#fpom').innerHTML = `<div class="siatka" style="margin-top:18px">${inp('temp', 'Temperatura', '°C')}${inp('ec', 'Przewodność', '')}<label for="p-jec">Jednostka<select id="p-jec" name="jec"><option value="us">µS/cm</option><option value="ppm">ppm (TDS)</option></select></label>${inp('ph', 'pH', '')}${inp('nh4', 'NH₄ (amon)', 'mg/l')}${inp('no2', 'NO₂ (azotyny)', 'mg/l')}${inp('no3', 'NO₃ (azotany)', 'mg/l')}<label for="p-jno3">Test podaje<select id="p-jno3" name="jno3"><option value="1">NO₃</option><option value="4.43">NO₃-N</option></select></label>${inp('kh', 'KH', '°dKH')}${inp('gh', 'GH', '°dGH')}${inp('cl', 'Chlorki', 'mg/l')}${inp('po4', 'PO₄ (fosforany)', 'mg/l')}</div>
  ${z()?.glony?.on || S.jest(w.glony) ? `<h3 style="margin:26px 0 12px">Glony</h3><div class="siatka"><label for="p-glony">Ile ich jest<select id="p-glony" name="glony"><option value="">Nie oceniam</option>${S.OCENY.map((n, i) => `<option value="${i}"${w.glony === i ? ' selected' : ''}>${i}, ${n}</option>`).join('')}</select></label><label for="p-rodzaj">Jakie przeważają<select id="p-rodzaj" name="rodzaj"><option value="">Nie wiem</option>${Object.entries(S.RODZAJE).map(([k, v]) => `<option value="${k}"${w.rodzaj === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label></div>` : ''}
  <h3 style="margin:26px 0 12px">Ubytek wody</h3><div class="siatka"><label for="p-ub">Ubyło<input id="p-ub" name="ub" inputmode="decimal" value="${v('parow')}"></label><label for="p-jub">Jednostka<select id="p-jub" name="jub"><option value="l">litrów</option><option value="cm">cm poziomu</option></select></label><label for="p-ubd">W ciągu <small>dni</small><input id="p-ubd" name="ubd" inputmode="decimal" value="1"></label></div>
  <div class="siatka" style="margin-top:22px"><label for="p-t">Kiedy <small>puste = teraz</small><input id="p-t" name="t" type="datetime-local" value="${w.t ? lokalna(w.t) : ''}"></label><label for="p-uw" style="grid-column:span 2">Uwagi<input id="p-uw" name="uw" maxlength="300" value="${esc(w.uw)}"></label></div>
  <div class="rzad" style="margin-top:20px"><button class="g">${w.id ? 'Zapisz poprawkę' : 'Zapisz pomiar'}</button>${w.id ? '<button type="button" data-a="anuluj">Anuluj</button>' : ''}</div>`;
}
$('#fpom').addEventListener('submit', async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), w = { aq: st.id, typ: 'pomiar', t: d.t ? new Date(d.t).getTime() : Date.now() };
  for (const k of S.POLA) { if (!d[k]?.trim()) continue; const n = liczba(d[k]); if (n === null) { info(`${NAZWY[k][0]}: wpisz liczbę.`); $('#p-' + k).focus(); return; } w[k] = n; }
  if (w.ph > 14) { info('pH musi być między 0 a 14.'); return $('#p-ph').focus(); }
  if (w.temp > 45) { info('Sprawdź temperaturę.'); return $('#p-temp').focus(); }
  if (w.ec && d.jec === 'ppm') w.ec = Math.round(w.ec / (z().miernik || 0.5));
  if (w.no3) w.no3 = Math.round(w.no3 * Number(d.jno3) * 10) / 10;
  const ub = liczba(d.ub), dni = liczba(d.ubd) || 1;
  if (ub !== null) { w.parow = Math.round(((d.jub === 'cm' ? (ub * S.powierzchnia(z())) / 1000 : ub) / dni) * 100) / 100; w.oslona = st.edyt?.oslona || z().oslona; }
  if (d.glony) { w.glony = Number(d.glony); if (w.glony && d.rodzaj) w.rodzaj = d.rodzaj; }
  if (d.uw.trim()) w.uw = d.uw.trim();
  if (!S.POLA.some(k => k in w) && !('glony' in w) && !('parow' in w) && !w.uw) return info('Wpisz co najmniej jeden wynik.');
  if (st.edyt) w.id = st.edyt.id;
  const kopia = st.edyt; st.edyt = null; formPomiar(); szkic = null;
  if (await zapiszWpis(w)) { info('Pomiar zapisany. Plan przeliczony.'); location.hash = 'dzis'; } else { st.edyt = kopia; formPomiar(w); }
});

// ── Okno podmiany, dolewki i serwisu ───────────────────────
const SERWIS = { gabka: 'Gąbka na wlocie', prefiltr: 'Prefiltr', kubelek: 'Kubełek', dno: 'Resztki z dna i stare liście', inne: 'Inne' };
let dlgW = null;
function okno(typ, w = {}) {
  dlgW = { typ, id: w.id }; const p = S.plan(z(), wp(), Date.now()), par = S.parowanie(z(), wp()).l;
  const T = { podmiana: 'Podmiana wody', dolewka: 'Dolewka', serwis: 'Czyszczenie' }[typ], n = v => esc(S.jest(v) ? String(v).replace('.', ',') : '');
  $('#fdlg').innerHTML = `<h2 id="dlg-t">${T}</h2>${typ === 'serwis' ? `<label for="d-co">Co<select id="d-co" name="co">${Object.entries(SERWIS).map(([k, v]) => `<option value="${k}"${w.co === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : `<label for="d-l">Ile <small>l</small><input id="d-l" name="l" inputmode="decimal" value="${n(w.l ?? (typ === 'podmiana' ? p.l : Math.round(par * 10) / 10))}"></label>`}${typ === 'podmiana' ? `<label for="d-po">Przewodność w akwarium po podmianie <small>µS/cm, jeśli zmierzona</small><input id="d-po" name="ec" inputmode="decimal" value="${n(w.ec)}"></label><label for="d-ec">Przewodność nowej wody przed wlaniem <small>µS/cm, jeśli zmierzona</small><input id="d-ec" name="ecW" inputmode="decimal" value="${n(w.ecW)}"></label>` : ''}<label for="d-t">Kiedy <small>puste = teraz</small><input id="d-t" name="t" type="datetime-local" value="${w.t ? lokalna(w.t) : ''}"></label><label for="d-uw">Uwagi<input id="d-uw" name="uw" maxlength="300" value="${esc(w.uw)}"></label><p id="d-blad" class="alarm" role="alert"></p><div class="rzad"><button class="g" value="ok">Zapisz</button><button type="button" data-a="zamknij">Anuluj</button></div>`;
  $('#dlg').showModal();
}
$('#fdlg').addEventListener('submit', async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
  if (dlgW.typ === 'nowe' || dlgW.typ === 'nazwa') {
    const nazwa = d.nazwa.trim(); if (!nazwa) { info('Wpisz nazwę akwarium.'); return $('#d-nazwa').focus(); }
    $('#dlg').close(); return dlgW.typ === 'nowe' ? dodaj(nazwa, d.model) : zmienNazwe(nazwa);
  }
  const w = { aq: st.id, typ: dlgW.typ, t: d.t ? new Date(d.t).getTime() : Date.now() };
  if (w.typ === 'serwis') w.co = d.co; else { w.l = liczba(d.l); if (!w.l) { info('Wpisz liczbę litrów.'); return $('#d-l').focus(); } if (w.l > S.litry(z())) { info('To więcej niż cała woda w akwarium.'); return $('#d-l').focus(); } }
  for (const k of ['ec', 'ecW']) if (d[k] && liczba(d[k]) !== null) w[k] = liczba(d[k]);
  if (w.typ === 'podmiana' && S.jest(w.ecW) && !S.jest(w.ec) && !dlgW.pytane) { // wynik z akwarium wpisany w pole nowej wody
    const ec = S.ostatnie(wp().filter(q => q.id !== dlgW.id && q.t <= w.t)).ec?.v;
    if (ec && w.ecW > 0.8 * ec) { dlgW.pytane = true; info('To wygląda na wynik z akwarium. Jeśli tak, wpisz go w polu „po podmianie”. Jeśli nie, zapisz jeszcze raz.'); return $('#d-po').focus(); }
  }
  if (d.uw.trim()) w.uw = d.uw.trim(); if (dlgW.id) w.id = dlgW.id;
  $('#dlg').close(); if (await zapiszWpis(w)) info('Zapisane.');
});

// ── Rysunek akwarium ────────────────────────────────────────
function rysunek(a, p) {
  const W = 600, sz = 560, H = Math.max(170, Math.min(330, (sz * a.wys) / a.dl || 250)), y0 = 34, x0 = 20, tafla = y0 + 20, dno = y0 + H - 6, gr = a.wystroj === 'ozdobne' ? 24 : 0, hw = dno - tafla, pas = hw * p.x, n = Math.min(14, Math.round(a.ile || 0));
  const kol = n > 7 ? 5 : Math.max(1, Math.min(4, n)), rz = Math.max(1, Math.ceil(n / kol)), y1 = tafla + Math.max(pas + 34, 62), sk = Math.min(1, (dno - gr - y1 + 30) / (rz * 74)), poz = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / kol), c = i % kol, wr = Math.min(kol, n - r * kol); poz.push([x0 + 74 + ((c + 0.5 + (r % 2) * 0.22) * (sz - 150)) / wr, y1 + (r + 0.32) * ((dno - gr - y1) / rz) + ((i * 7) % 5) * 2, i % 3 === 1 ? -1 : 1, i % 2 ? '#ffb199' : '#ff6a4d']); }
  const lisc = (x, h, k) => `<path d="M${x} ${dno - gr + 4}C${x - 16} ${dno - gr - h * 0.5} ${x + k} ${dno - gr - h * 0.8} ${x + k * 1.6} ${dno - gr - h}C${x + k * 2 + 10} ${dno - gr - h * 0.6} ${x + 14} ${dno - gr - h * 0.3} ${x + 6} ${dno - gr + 4}Z"/>`;
  return `<svg viewBox="0 0 ${W} ${y0 + H + 34}" role="img" aria-label="Akwarium ${f(p.V, 0)} l, zaznaczone ${p.l} l do podmiany"><defs><linearGradient id="wo" x2="0" y2="1"><stop stop-color="#7fd6d6"/><stop offset="1" stop-color="#176f7d"/></linearGradient><clipPath id="sz"><rect x="${x0}" y="${tafla}" width="${sz}" height="${hw}"/></clipPath>
  <g id="ryba"><path d="M30 0 50-15Q45 0 50 15Z"/><path d="M-24-20C-10-46 22-42 32-10L30 10C22 42-10 46-24 20Z" opacity=".78"/><ellipse rx="37" ry="30"/><g fill="none" stroke="#5a1408" stroke-width="3" opacity=".42"><path d="M-23-22Q-18 0-23 22M-9-28Q-4 0-9 28M6-29Q11 0 6 29M20-24Q25 0 20 24"/></g><path d="M-30-8Q-14-14 0-10M-32 4Q-14 0 4 4M-26 15Q-10 11 6 16" fill="none" stroke="#a8f0ec" stroke-width="2" opacity=".85"/><circle cx="-25" cy="-5" r="5.5" fill="#fff3c9"/><circle cx="-25" cy="-5" r="2.8" fill="#240a05"/></g></defs>
  <rect x="${x0}" y="${tafla}" width="${sz}" height="${hw}" fill="url(#wo)"/><g clip-path="url(#sz)"><path d="M90 ${tafla}h70L250 ${dno}H60ZM330 ${tafla}h50l70 ${hw}H330Z" fill="#fff" opacity=".09"/>
  ${a.drewno ? `<path d="M${x0 + 330} ${dno}C${x0 + 350} ${dno - 60} ${x0 + 420} ${dno - 60} ${x0 + 400} ${tafla + hw * 0.42}C${x0 + 430} ${dno - 90} ${x0 + 450} ${dno - 70} ${x0 + 520} ${tafla + hw * 0.5}C${x0 + 490} ${dno - 50} ${x0 + 470} ${dno - 20} ${x0 + 480} ${dno}Z" fill="#4a2a1c"/><path d="M${x0 + 400} ${tafla + hw * 0.42}C${x0 + 420} ${dno - 60} ${x0 + 380} ${dno - 40} ${x0 + 375} ${dno}H${x0 + 330}C${x0 + 350} ${dno - 60} ${x0 + 420} ${dno - 60} ${x0 + 400} ${tafla + hw * 0.42}Z" fill="#6d4330"/>` : ''}
  ${gr ? `<path d="M${x0} ${dno - gr}Q${x0 + 180} ${dno - gr - 12} ${x0 + 330} ${dno - gr + 3}T${x0 + sz} ${dno - gr - 4}V${dno}H${x0}Z" fill="#33302f"/>` : ''}
  ${a.rosliny ? `<g fill="#1d6b45">${lisc(48, 110, -8)}${lisc(70, 80, 14)}${lisc(556, 96, -12)}</g><g fill="#2f9560">${lisc(58, 92, 8)}${lisc(38, 62, -4)}${lisc(540, 66, 10)}</g>` : ''}
  ${a.napow ? `<g fill="#fff" opacity=".6">${[0, 1, 2, 3, 4, 5].map(i => `<circle class="ba" style="animation-delay:${-i * 0.83}s" cx="${x0 + 508 + ((i * 11) % 18)}" cy="${dno - gr - 4}" r="${3 + (i % 3)}"/>`).join('')}</g>` : ''}
  ${poz.map(([x, y, s, c]) => `<use href="#ryba" fill="${c}" transform="translate(${x} ${y}) scale(${s * sk * 0.95} ${sk * 0.95})"/>`).join('')}
  <rect x="${x0}" y="${tafla}" width="${sz}" height="${pas}" fill="#fff" opacity=".5"/></g><path d="M${x0} ${tafla + pas}H${x0 + sz}" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 7"/>
  <text x="${x0 + 14}" y="${tafla + Math.max(pas - 9, 19)}" font-size="19" font-weight="700" fill="#0c2329">${p.l} l do podmiany</text>
  <path d="M${x0} ${y0}V${dno + 4}H${x0 + sz}V${y0}" fill="none" stroke="#d9f4f5" stroke-width="6" stroke-linejoin="round"/>${a.oslona !== 'otwarte' ? `<path d="M${x0 - 4} ${y0 - 3}H${a.oslona === 'szczelna' ? x0 + sz + 4 : x0 + sz - 60}" stroke="#d9f4f5" stroke-width="7" stroke-linecap="round"/>` : ''}
  <text x="${x0}" y="${y0 + H + 26}" font-size="17" fill="#fff">${f(a.dl, 0)} × ${f(a.szer, 0)} × ${f(a.wys, 0)} cm, ${f(p.V, 0)} l wody netto</text></svg>`;
}

// ── Wykresy ─────────────────────────────────────────────────
const wykresy = new Map(), roW = new ResizeObserver(l => l.forEach(e => wykresy.get(e.target)?.()));
function wykres(svg, { serie, pasmo, linia, osX, m = 0 }) {
  const rys = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const pk = serie.flatMap(s => s.p), xs = pk.map(p => p[0]), ys = pk.map(p => p[1]).concat(pasmo || [], linia ? [linia[0]] : []);
    let a = Math.min(...ys), b = Math.max(...ys); const od = (b - a || Math.max(1, b * 0.2)) * 0.1; a = Math.max(0, a - od); b += od;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), L = 48, R = 12, T = 14, B = 26, X = v => (x1 === x0 ? (L + W - R) / 2 : L + ((v - x0) / (x1 - x0)) * (W - L - R)), Y = v => H - B - ((v - a) / (b - a)) * (H - B - T);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = (pasmo ? `<rect x="${L}" width="${W - L - R}" y="${Y(pasmo[1])}" height="${Math.max(2, Y(pasmo[0]) - Y(pasmo[1]))}" fill="var(--ok)" opacity=".16"/>` : '') + [a, (a + b) / 2, b].map(v => `<path d="M${L} ${Y(v)}H${W - R}" stroke="var(--linia)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${f(v, b - a < 5 ? Math.max(m, 1) : 0)}</text>`).join('') + (linia ? `<path d="M${L} ${Y(linia[0])}H${W - R}" stroke="var(--akc)" stroke-dasharray="5 5"/><text x="${W - R}" y="${Y(linia[0]) - 6}" text-anchor="end">${esc(linia[1])}</text>` : '') +
      serie.map(s => `<path d="M${s.p.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L')}" fill="none" stroke="${s.k}" stroke-width="3" stroke-linejoin="round" ${s.kr ? 'stroke-dasharray="3 6" stroke-linecap="round"' : ''}/>${s.kropki ? s.p.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" fill="${s.k}"><title>${esc(dataKr(p[0]))}: ${f(p[1], m)}</title></circle>`).join('') : ''}`).join('') +
      `<text x="${L}" y="${H - 6}">${esc(osX(x0))}</text>${x1 > x0 ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(osX(x1))}</text>` : ''}`;
  };
  wykresy.set(svg, rys); roW.observe(svg); rys();
}

// ── Widok Dziś ──────────────────────────────────────────────
const skladnikiTxt = w => w.skladniki.map(s => `${esc(s.co)}: ${f(s.ile, s.j === 'g' ? (s.ile < 10 ? 1 : 0) : 1)} ${s.j}`).join(', ');
const co = n => (n === 1 ? 'codziennie' : n === 3.5 ? '2 razy w tygodniu' : n === 7 ? 'raz w tygodniu' : `co ${f(n)} dni`);
function rDzis() {
  const a = z(), W = wp(), t = Date.now(), p = S.plan(a, W, t), pr = S.przepis(p.zw, p.l), c = S.cele(p.zef), par = S.parowanie(a, W), h = S.harmonogram(a, W, t), o = S.ostatnie(W), os = S.ostrzezenia(a, W, t), kar = S.karmienie(a), fi = S.filtracja(a), doj = S.dojrzalosc(W);
  const r = roznica(p.termin), kiedyT = r <= 0 ? 'Dziś' : r === 1 ? 'Jutro' : `Za ${r} dni`, coIle = co(p.n);
  const dol = W.filter(w => w.typ === 'dolewka').sort((x, y) => y.t - x.t)[0], dolDni = dol ? Math.max(0, Math.round((t - dol.t) / D)) : 1, dolL = Math.min(par.l * (dol ? dolDni : 1), p.V * 0.05);
  $('#gora').innerHTML = `<div><div><h1>${kiedyT} podmień ${p.l} l wody</h1><ul class="fakty"><li><b>${f(p.x * 100, 0)}%</b>wody netto</li><li><b>${coIle}</b>${p.zrodlo === 'pomiary' ? 'według Twoich testów' : p.uciety ? 'na razie, ostrożnie' : 'wartość startowa'}</li>${p.po.ec !== null && Math.abs(p.po.ec - p.EC) > 5 ? `<li><b>${f(p.EC, 0)} → ${f(p.po.ec, 0)}</b>µS/cm teraz i po następnej podmianie</li>` : ''}</ul><p>${pr.brak ? `Żeby podać przepis na wodę, potrzebuję: ${pr.brak}. <a href="#woda" style="color:#fff">Uzupełnij</a>` : `${skladnikiTxt(pr)}. ${p.bezSody ? 'Bez sody, dopóki NH₄ nie wyniesie 0. ' : ''}Podgrzej do temperatury akwarium${o.temp ? `, ${f(o.temp.v)}°C` : ''}.`}</p>${p.powod ? `<p>${esc(p.powod)}</p>` : ''}<div class="rzad" style="margin-top:20px"><button class="g" data-a="dlg" data-typ="podmiana">Zapisz podmianę</button><button data-a="dlg" data-typ="dolewka">${dolL >= 0.5 ? `Dolej ${f(dolL)} l RO` : 'Zapisz dolewkę'}</button></div></div>${rysunek(a, p)}</div>`;
  const serw = [['gabka', 'gabkaDni'], a.prefiltr && ['prefiltr', 'prefDni'], (a.filtry || []).some(q => q.typ === 'kubelek') && ['kubelek', 'kubDni']].filter(Boolean).map(([k, d]) => { const ost = W.filter(w => w.typ === 'serwis' && w.co === k).sort((x, y) => y.t - x.t)[0]; const baza = ost?.t ?? (k === 'kubelek' && a.start ? new Date(a.start + 'T12:00').getTime() : null); return a[d] ? `<div><dt>${SERWIS[k]}, co ${f(a[d], 0)} dni</dt><dd class="${baza && baza + a[d] * D < t ? 'uwaga' : ''}">${baza ? kiedy(baza + a[d] * D) : 'zapisz pierwsze'}</dd></div>` : ''; }).join('');
  const pora = h.lista.filter(x => x.pora), zwy = a.zwyklaL > 0 && a.zwyklaDni > 0 ? { x: Math.min(1, a.zwyklaL / p.V), n: a.zwyklaDni } : null;
  const mkh = p.g ?? p.gKarm;
  $('#dzis2').innerHTML = `${os.length ? `<section class="band"><div><h2>Na co uważać</h2><ul class="ostrz">${os.map(x => `<li><span class="poz ${x.poz}">${POZ[x.poz]}</span><div><h3>${esc(x.tytul)}</h3><p>${esc(x.tresc)}</p></div></li>`).join('')}</ul></div></section>` : ''}
  ${rGlony(a, W, t)}
  <section class="band jasny"><div><h2>${pora.length ? `Do zmierzenia: ${pora.map(x => NAZWY[x.k][0]).join(', ')}` : 'Pomiary są aktualne'}</h2><p>${h.czeste ? `Mierz częściej, bo ${h.powod.startsWith('dojrz') ? `jest ${h.powod.replace('dojrzałość filtra niepotwierdzona', 'niepotwierdzona dojrzałość filtra')}` : h.powod === 'ryby z odłowu' ? 'masz ryby z odłowu' : h.powod}.` : 'Akwarium jest stabilne, więc wystarczy rzadszy harmonogram.'}</p><div class="pomiary">${h.lista.map(x => { const q = o[x.k], [n, j, m] = NAZWY[x.k], oc = q && S.ocena(x.k, q.v, p.zef); return `<button class="${x.pora ? 'pora' : ''}" data-a="mierz" data-k="${x.k}">${n}<b class="${oc === 'alarm' || oc === 'uwaga' ? oc : ''}">${q ? `${f(q.v, m)} <small style="display:inline">${j}</small>` : 'brak'}</b><small>${x.pora ? (q ? `zmierz, ostatnio ${kiedy(q.t)}` : 'zmierz') : `następny ${kiedy(x.termin)}`}</small></button>`; }).join('')}</div></div></section>
  <section class="band"><div class="dwa"><div><h2>${S.jest(p.C) ? 'Azotany przez 3 tygodnie' : 'Przewodność przez 3 tygodnie'}</h2>${S.jest(p.C) || S.jest(p.EC) ? `<p class="lek"><b style="color:var(--ok)">Linia ciągła</b>: z planem.${zwy ? ` <b style="color:var(--akc)">Kropki</b>: jak dotąd, ${f(a.zwyklaL, 0)} l co ${f(a.zwyklaDni)} dni.` : ''}</p><svg class="wykres" id="prog" role="img" aria-label="Prognoza na 21 dni"></svg><p class="maly2">${S.jest(p.C) ? (p.g === null ? 'Bez dwóch testów NO₃ nie znam tempa przyrostu, więc wykres pokazuje samo rozcieńczanie.' : 'Tempo przyrostu z Twoich testów.') : 'Zakłada nową wodę o ' + f(p.ECin, 0) + ' µS/cm. Po teście NO₃ pokażę tu azotany.'}</p>` : '<p>Wpisz pomiar przewodności albo NO₃, a pokażę prognozę.</p>'}</div>
  <div><h2>Bilans</h2><dl><div><dt>Pokarm dziennie</dt><dd>${f(kar.g, 0)} g, w tym ${f(kar.b)} g białka</dd></div><div><dt>Azotany z pokarmu, teoretycznie</dt><dd>${f(kar.no3)} mg/l dziennie</dd></div><div><dt>Azotany według testów</dt><dd>${p.g !== null ? f(p.g) + ' mg/l dziennie' : 'potrzebne 2 testy NO₃'}</dd></div><div><dt>Zużycie KH przez filtr</dt><dd>${f(0.09 * mkh)} °dKH dziennie</dd></div>${p.nh3 !== null ? `<div><dt>Toksyczny NH₃</dt><dd class="${p.nh3 >= 0.02 ? 'alarm' : ''}">${f(p.nh3, 4)} mg/l</dd></div>` : ''}<div><dt>Filtr biologiczny</dt><dd>${{ nieznany: 'zmierz NH₄ i NO₂', niedojrzaly: 'nie nadąża', potwierdzanie: `${f(doj.dni, 0)} z 7 dni na zero`, dojrzaly: 'dojrzały' }[doj.stan]}</dd></div>${fi.przeplyw ? `<div><dt>Obrót wody</dt><dd>${f(fi.obrot)} × na godzinę</dd></div>` : ''}<div><dt>Parowanie</dt><dd>${f(par.l)} l dziennie${par.zrodlo === 'pomiar' ? '' : ' (szacunek)'}</dd></div>${serw}</dl></div></div></section>`;
  const sv = $('#prog'); if (sv) { const k = S.jest(p.C) ? 'no3' : 'ec', q = S.prognoza(p, 21, zwy), pk = l => l.map(x => [x.d, x[k]]);
    wykres(sv, { serie: [q.zwyczaj && { p: pk(q.zwyczaj), k: 'var(--akc)', kr: 1 }, { p: pk(q.plan), k: 'var(--ok)' }].filter(Boolean), pasmo: k === 'ec' ? c.p.ec : null, linia: k === 'no3' ? [p.limit, `${p.limit < p.limitRyb ? 'cel' : 'limit'} ${f(p.limit, 0)}`] : null, osX: d => (d ? `za ${d} dni` : 'dziś') }); }
}

// Pasek „Ogranicz glony” na stronie Dziś
const STAN = { zrob: ['Do zrobienia', 'uwaga'], info: ['Warto wiedzieć', 'info'], ok: ['W porządku', 'ok'] };
function rGlony(a, W, t) {
  const g = S.glony(a, W, t);
  if (!g) return '<section class="band" id="glony"><div><h2>Przeszkadzają Ci glony?</h2><p>Włącz „Ogranicz glony”. Aplikacja obniży cele dla wody i podpowie, co zrobić ze światłem, resztkami i fosforanami. Bezpieczeństwo ryb ma zawsze pierwszeństwo.</p><button data-a="glony">Ogranicz glony</button></div></section>';
  const p = g.plan, b = g.bez, [o, o2] = g.oceny, ile = q => `${f(q.l, 0)} l ${co(q.n)}`, ocena = o ? `Ostatnia ocena: ${S.OCENY[o.glony]} (${o.glony} z 3), ${kiedy(o.t)}.${o2 ? ` ${o.glony < o2.glony ? 'Jest lepiej niż poprzednio.' : o.glony > o2.glony ? 'Jest gorzej niż poprzednio.' : 'Bez zmian od poprzedniej.'}` : ''}` : 'Oceń glony raz w tygodniu, wtedy zobaczysz, co działa.';
  return `<section class="band" id="glony"><div><h2>Ogranicz glony</h2><p>${ocena}${ile(p) !== ile(b) ? ` Przez ten przełącznik plan to ${ile(p)}, a bez niego ${ile(b)}.` : p.glonyStop ? '' : ' Plan podmian jest na razie taki sam jak bez przełącznika.'}</p><div class="rzad"><button class="${g.ocenPora ? 'g' : ''}" data-a="mierz" data-k="glony">Oceń glony</button><button data-a="dlg" data-typ="serwis" data-co="dno">Zapisz odessanie resztek</button><button data-a="glony">Wyłącz</button></div><ul class="ostrz">${g.rady.map(x => `<li><span class="poz ${STAN[x.stan][1]}">${STAN[x.stan][0]}</span><div><h3>${esc(x.tytul)}</h3><p>${esc(x.tresc)}</p></div></li>`).join('')}</ul><p class="maly2">Cele światła, PO₄ i NO₃ to propozycja, a nie norma. Cienki nalot jest normalny i całkiem go nie usuniesz. <a href="#wiedza">Więcej w bazie wiedzy</a></p></div></section>`;
}

// ── Pozostałe widoki ────────────────────────────────────────
function rPomiary() {
  const W = wp().sort((a, b) => b.t - a.t), a = z(), pl = S.plan(a, W, Date.now()), p = S.cele(a).p, po4 = S.cele(pl.zef).po4;
  const kt = ['no3', 'ec', 'ph', 'nh4', 'no2', 'kh', 'temp', 'gh', 'po4', 'glony'].filter(k => W.some(w => S.jest(w[k])));
  $('#male').innerHTML = kt.map(k => `<div><h3>${NAZWY[k][0]} <small class="maly2">${NAZWY[k][1]}</small></h3><svg class="wykres" id="w-${k}" role="img" aria-label="${NAZWY[k][0]} w czasie"></svg></div>`).join('') || '<p>Po pierwszym pomiarze zobaczysz tu wykresy z zaznaczonym zakresem docelowym.</p>';
  for (const k of kt) wykres($('#w-' + k), { serie: [{ p: W.filter(w => S.jest(w[k])).map(w => [w.t, w[k]]).reverse(), k: 'var(--ok)', kropki: 1 }], pasmo: { ec: p.ec, ph: p.ph, kh: p.kh, gh: p.gh, temp: p.temp }[k], linia: k === 'no3' ? [pl.limit, pl.limit < pl.limitRyb ? 'cel' : 'limit'] : k === 'po4' && po4 ? [po4, 'cel'] : null, osX: t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' }), m: NAZWY[k][2] });
  const opis = w => (w.typ === 'pomiar' ? S.POLA.filter(k => S.jest(w[k])).map(k => `${NAZWY[k][0]} ${f(w[k], NAZWY[k][2])}`).concat(S.jest(w.glony) ? `glony: ${S.OCENY[w.glony]}${w.rodzaj && S.RODZAJE[w.rodzaj] ? `, ${S.RODZAJE[w.rodzaj][0].toLowerCase()}` : ''}` : []).concat(S.jest(w.parow) ? `parowanie ${f(w.parow)} l dziennie` : []).join(' · ') : w.typ === 'serwis' ? `Czyszczenie: ${SERWIS[w.co] || ''}` : `${w.typ === 'podmiana' ? 'Podmiana' : 'Dolewka'} ${f(w.l)} l${w.ecW != null ? `, nowa woda ${f(w.ecW, 0)} µS/cm` : ''}${S.jest(w.ec) ? `, w akwarium po niej ${f(w.ec, 0)} µS/cm` : ''}`);
  $('#hist').innerHTML = W.slice(0, 200).map(w => `<li><span class="maly2">${esc(dataKr(w.t))}</span><span>${esc(opis(w))}${w.uw ? ` <span class="maly2">${esc(w.uw)}</span>` : ''}</span><span class="rzad" style="gap:6px;flex-wrap:nowrap"><button class="maly" data-a="edytuj" data-id="${esc(w.id)}">Popraw</button><button class="maly" data-a="usun" data-id="${esc(w.id)}">Usuń</button></span></li>`).join('') || '<li>Dziennik jest pusty.</li>';
}
function rPrzepis() {
  const a = z(), p = S.plan(a, wp(), Date.now()), il = liczba($('#ile-l')?.value) || p.l, w = S.przepis(p.zw, il), o = S.ostatnie(wp()), x = Math.min(1, il / p.V), po = S.jest(p.EC) && S.jest(w.ec) ? S.poPodmianie(p.EC, w.ec, x) : null;
  $('#ile-l').placeholder = `${p.l} (z planu)`;
  $('#przepis').innerHTML = w.brak && a.metoda === 'dom' ? domBrak(w) : w.brak ? `<h3>Brakuje danych</h3><p>Uzupełnij: ${w.brak}. ${a.metoda === 'sol' ? 'Jeśli nie używasz żadnego produktu, wybierz mieszanie z kranówką albo „To, co mam w domu”.' : ''}</p>` : `${w.werdykt ? `<p class="werdykt">${w.werdykt}${w.kran > 0 && w.kran < il * 0.999 ? `: ${f(w.kran)} l` : ''}.</p>` : ''}<h3>Przepis na ${f(il)} l</h3><ul class="skl">${w.skladniki.map(s => `<li><span>${esc(s.co)}</span><b>${f(s.ile, s.j === 'g' && s.ile < 10 ? 1 : s.j === 'g' ? 0 : 1)} ${s.j}</b></li>`).join('')}</ul><p><b>Powinno wyjść:</b> ${[w.ec !== null && `${f(w.ec, 0)} µS/cm`, w.gh !== null && `GH ${f(w.gh)}`, w.kh !== null && `KH ${f(w.kh)}`].filter(Boolean).join(', ') || 'zmierz po rozpuszczeniu'}.</p>${po !== null ? `<p>Po podmianie przewodność w akwarium zmieni się z ${f(p.EC, 0)} na ${f(po, 0)} µS/cm.${Math.abs(po / p.EC - 1) > 0.201 ? ' <b class="alarm">To ponad 20% naraz, więc podziel podmianę na mniejsze.</b>' : ''}</p>` : ''}${p.bezSody ? `<p class="alarm"><b>Przepis jest na razie bez podnoszenia KH.</b> ${esc(p.kwas)} Gdy wpiszesz NH₄ równe 0, soda wróci do przepisu.</p>` : ''}${p.kwas && (w.kh ?? 0) > 0.5 ? `<p class="alarm"><b>Ta woda ma KH i może podnieść pH.</b> ${esc(p.kwas)}</p>` : ''}${p.kwas && il > p.l * 1.05 ? `<p class="alarm"><b>To więcej, niż zaleca plan (${p.l} l).</b></p>` : ''}${w.uwagi.map(u => `<p>${esc(u)}</p>`).join('')}<p class="maly2">Napowietrzaj 3–24 godziny. Przed wlaniem sprawdź przewodność, pH i temperaturę${o.temp ? ` (w akwarium ${f(o.temp.v)}°C)` : ''}.</p>`;
}
function rWoda() {
  rPrzepis(); const a = z(), par = S.parowanie(a, wp()), V = S.litry(a), o = S.ostatnie(wp()), ec = o.ec?.v, tyg = par.l * 7, jak = { pomiar: 'z Twojego pomiaru', przeliczone: 'z pomiaru przy innej pokrywie, przeliczone', wzor: 'ze wzoru, dla temperatury i wilgotności pokoju' }[par.zrodlo];
  $('#dolewka').innerHTML = `<h2>Dolewaj ${f(par.l)} l czystego RO dziennie</h2><p>Liczba pochodzi ${jak}. Do dolewki nie dodawaj minerałów, bo sole nie parują.</p><dl style="max-width:640px"><div><dt>Najwięcej naraz (5% wody)</dt><dd>${f(V * 0.05)} l, czyli co ${par.l > 0.05 ? f(Math.max(1, Math.floor((V * 0.05) / par.l)), 0) : '–'} dni</dd></div>${ec && tyg < V * 0.9 ? `<div><dt>Przewodność po tygodniu bez dolewki</dt><dd>${f(ec, 0)} → ${f((ec * V) / (V - tyg), 0)} µS/cm</dd></div>` : ''}<div><dt>Pod szczelną pokrywą, szacunek</dt><dd>${f(S.parowanieWzor({ ...a, oslona: 'szczelna' }))} l dziennie</dd></div><div><dt>Bez pokrywy, szacunek</dt><dd>${f(S.parowanieWzor({ ...a, oslona: 'otwarte' }))} l dziennie</dd></div></dl><p style="margin-top:16px"><button data-a="mierz" data-k="ub">Wpisz zmierzony ubytek</button></p>`;
}
function rAkw() {
  const a = z(), k = S.karmienie(a), fi = S.filtracja(a), ob = S.obsada(a);
  $('#netto-op').textContent = `${S.jest(a.netto) && a.netto > 0 ? 'Do obliczeń' : 'Przyjmuję'} ${f(S.litry(a), 0)} l netto z ${f(S.brutto(a), 0)} l brutto${a.model ? ' podanych przez producenta lub sprzedawcę' : (a.ksztalt || 'prostokat') !== 'prostokat' && !a.poj ? ' (szacunek z kształtu, sprawdź pojemność na etykiecie)' : ''}.${ob ? ` To ${f(ob, 0)} l na dyskowca.` : ''}`;
  $('#karm-op').textContent = `Razem ${f(k.g)} g dziennie, w tym ${f(k.b)} g białka. Teoretycznie daje to do ${f(k.no3)} mg/l NO₃ dziennie.`;
  $('#filtr-op').textContent = fi.przeplyw || fi.media ? `${fi.przeplyw ? `Obrót wody ${f(fi.obrot)} razy na godzinę${fi.zmierzony ? '' : ' (60% przepływu z pudełka)'}. ` : ''}${fi.media ? `Wkłady to ${f(fi.procent)}% wody.` : ''}` : 'Wpisz przepływ i litry wkładów, a policzę obrót wody.';
  const l = Sponsorzy.polecane(S, a, wp());
  $('#polecane').innerHTML = l.length ? `<h2>Co może się przydać</h2><p>Produkty sponsorów PKMD dobrane do Twojego akwarium. Na obliczenia nie mają wpływu.</p><ul class="pol">${l.map(x => `<li><b>${linkP(x.p)}</b><span>${esc(x.po)}</span></li>`).join('')}</ul>` : '';
}
function rWiedza() {
  const q = $('#szukaj').value.trim().toLowerCase(), pr = S.PROFILE, r = x => `${f(x[0])}–${f(x[1])}`, l = BAZA.filter(b => !q || (b.t + ' ' + b.d + ' ' + b.h.replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q));
  $('#wiedza').innerHTML = l.map(b => `<details${q && l.length < 4 ? ' open' : ''}><summary>${b.t}<small>${b.d}</small></summary><div>${b.h}<p class="maly2">Źródła: ${b.z.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></div></details>`).join('') || '<p>Nic nie znalazłem. Spróbuj innego słowa.</p>';
  const t = $('#tab-profili'); if (t) t.innerHTML = `<div class="scroll"><table><thead><tr><th>Profil</th><th>pH</th><th>µS/cm</th><th>GH</th><th>KH</th><th>°C</th><th>NO₃ do</th></tr></thead><tbody>${Object.values(pr).map(p => `<tr><td>${p.nazwa}</td><td>${r(p.ph)}</td><td>${r(p.ec)}</td><td>${r(p.gh)}</td><td>${p.kh[1] ? r(p.kh) : '0'}</td><td>${r(p.temp)}</td><td>${p.no3}</td></tr>`).join('')}</tbody></table></div>`;
}

// Strona główna: przykład liczony tym samym silnikiem co prawdziwe akwaria
function rPrzyklad() {
  const a = { ...NOWE(), drewno: true, ile: 7 }, p = S.plan(a, [], Date.now());
  $('#prz-t').textContent = `Przykład: ${f(a.dl)} × ${f(a.szer)} × ${f(a.wys)} cm, ${a.ile} dorosłych dyskowców, jeszcze bez testów wody.`;
  $('#prz-f').innerHTML = `<li><b>${p.l} l</b>do podmiany</li><li><b>${f(p.x * 100, 0)}%</b>wody netto</li><li><b>${co(p.n)}</b>na początek</li>`;
  $('#prz-r').innerHTML = rysunek(a, p).replace(/(id="|#)(wo|sz|ryba)\b/g, '$1prz-$2'); // własne id, bo ukryty rysunek nie oddaje wzorów
}
$('#kulki').innerHTML = Sponsorzy.LISTA.map(([k, n, u]) => `<a href="${u}" target="_blank" rel="noopener" title="${n}"><img src="logo-${k}.webp" alt="${n}" width="84" height="84" loading="lazy"></a>`).join('');
const WIDOKI = { dzis: rDzis, pomiary: rPomiary, woda: rWoda, akwarium: rAkw, wiedza: null, start: null, instrukcja: null };
let ostWidok = null;
function rysuj() {
  // Bez konta pierwsza jest strona główna, po zalogowaniu od razu plan
  const got = st.gotZ && st.gotW, zKontem = konto || window.claude || pam.get('dyskowce-konto'), h = location.hash.slice(1), w = Object.hasOwn(WIDOKI, h) ? h : zKontem ? 'dzis' : 'start', stale = w === 'wiedza' || w === 'instrukcja', glowna = w === 'start' || (!stale && got && !z());
  $('#pusto').hidden = !glowna; $('#instrukcja').hidden = w !== 'instrukcja'; $('#laduje').hidden = got || stale || glowna;
  $('#hero-moje').hidden = !z(); $('#hero-nowe').hidden = !!z(); $('#hero-konto').hidden = $('#pusto-konto').hidden = !chmura || !!konto; $('#hero-nowe').textContent = chmura && !konto ? 'Zacznij bez logowania' : 'Dodaj pierwsze akwarium';
  document.body.classList.toggle('bez', !z());
  for (const e of $$('[data-w]')) e.hidden = e.dataset.w !== w || (w !== 'wiedza' && !(got && z()));
  for (const n of $$('nav a')) n.hash === '#' + w ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
  if (w !== ostWidok) { ostWidok = w; scrollTo(0, 0); }
  for (const s of wykresy.keys()) if (!s.isConnected) { roW.unobserve(s); wykresy.delete(s); }
  if (got && z()) WIDOKI[w]?.();
}
addEventListener('hashchange', rysuj);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#dlg').open && ostWidok === 'dzis') rysuj(); });

// Nowa wersja: numer czytamy z opublikowanej strony z pominięciem pamięci przeglądarki
const wersjaZ = t => t.match(/id="wersja">wersja ([\d.]+)</)?.[1];
const nowsza = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let strona = null; // treść nowej strony czekającej na wczytanie
async function aktualizuj(b) {
  const w = $('#aktual-w'), opis = strona ? 'Wczytaj nową wersję' : 'Sprawdź, czy jest nowa wersja';
  b.disabled = true; w.textContent = strona ? 'Wczytuję…' : 'Sprawdzam…';
  try {
    if (strona) {
      // odśwież w pamięci przeglądarki wszystkie pliki, żeby stara i nowa wersja się nie zmieszały
      const pliki = ['./', 'index.html', 'chmura.js?v=' + wersjaZ(strona), 'config.js', ...[...strona.matchAll(/(?:src|href)="([\w-]+\.(?:js\?v=[\d.]+|webp|png|webmanifest))"/g)].map(m => m[1])];
      const odp = await Promise.all([...new Set(pliki)].map(p => fetch(p, { cache: 'reload' })));
      if (odp.some(r => !r.ok)) throw new Error('plik');
      await Promise.race([oproznij(), new Promise(r => setTimeout(r, 3000))]); location.reload(); return;
    }
    const r = await fetch('index.html?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('strona');
    const t = await r.text(), nowa = wersjaZ(t), moja = $('#wersja').textContent.replace('wersja ', ''); if (!nowa) throw new Error('numer');
    if (nowsza(nowa, moja)) { strona = t; b.textContent = 'Wczytaj nową wersję'; w.textContent = `Jest wersja ${nowa}, masz ${moja}. Najpierw zapisz to, co właśnie wpisujesz.`; } else w.textContent = `Masz najnowszą wersję, ${moja}.`;
  } catch { b.textContent = opis; w.textContent = 'Nie udało się. Sprawdź połączenie z internetem i spróbuj ponownie.'; }
  b.disabled = false;
}

let pewne = null; // przycisk usuwania czekający na drugie kliknięcie
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  const potw = () => { if (pewne === b) return true; pewne = b; b.dataset.byl = b.textContent; b.textContent = 'Na pewno?'; setTimeout(() => { if (pewne === b) { b.textContent = b.dataset.byl; pewne = null; } }, 4000); return false; };
  if (a === 'nowe') oknoNazwy(true);
  if (a === 'do') document.getElementById(b.dataset.do).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (a === 'zaloguj') oknoKonta('wejdz');
  if (a === 'aktual') aktualizuj(b);
  if (a === 'google') zalogujSie();
  if (a === 'tryb') oknoKonta(b.dataset.tryb);
  if (a === 'zamknij-konto') $('#dlgk').close();
  if (a === 'wyloguj') wylogujSie();
  if (a === 'przenies') przenies();
  if (a === 'nazwij') oknoNazwy(false);
  if (a === 'dlg') okno(b.dataset.typ, b.dataset.co ? { co: b.dataset.co } : {});
  if (a === 'glony') { const gl = { ...z().glony, on: !z().glony?.on }; st.zb = st.zb.map(q => (q.id === st.id ? { ...q, glony: gl } : q)); zapiszPola(st.id, { glony: gl }); formularze(); rysuj(); info(gl.on ? 'Włączone. Zacznij od pierwszego zadania.' : 'Wyłączone. Plan jest taki jak wcześniej.'); }
  if (a === 'zamknij') $('#dlg').close();
  if (a === 'dom') { st.zb = st.zb.map(q => (q.id === st.id ? { ...q, metoda: 'dom' } : q)); zapiszPola(st.id, { metoda: 'dom' }); formularze(); rysuj(); $('#z-metoda').focus(); }
  if (a === 'anuluj') { st.edyt = null; formPomiar(); }
  if (a === 'mierz') { location.hash = 'pomiary'; setTimeout(() => $('#p-' + b.dataset.k)?.focus(), 60); }
  if (a === 'edytuj') { const w = st.wp.find(q => q.id === b.dataset.id); if (w.typ === 'pomiar') { st.edyt = w; formPomiar(w); scrollTo(0, 0); } else okno(w.typ, w); }
  if (a === 'usun' && potw()) { pewne = null; usunWpis(b.dataset.id); }
  if (a === 'dodaj-el' || a === 'usun-el') { const l = b.dataset.l, n = structuredClone(z()); n[l] ||= []; a === 'dodaj-el' ? n[l].push(l === 'pokarmy' ? { typ: 'granulat', jak: 'g', g: null, d: null, h: null, szt: 1, proc: null } : { typ: 'kubelek', nazwa: '', media: null, przeplyw: null, zmierzony: null }) : n[l].splice(b.dataset.i, 1); st.zb = st.zb.map(q => (q.id === st.id ? n : q)); zapiszPola(st.id, { [l]: n[l] }); formularze(); rysuj(); }
  if (a === 'usun-zb' && potw()) { pewne = null; const id = st.id, moje = st.wp.filter(w => w.aq === id); delete czeka[id];
    if (st.zrodlo === 'db') try { await kolZ.doc(id).delete(); for (const w of moje) await kolW.doc(w.id).delete(); } catch (x) { return blad(x); }
    st.zb = st.zb.filter(q => q.id !== id); st.wp = st.wp.filter(w => w.aq !== id); if (st.zrodlo !== 'db') lokalnie(); location.hash = 'dzis'; wybierz(st.zb[0]?.id ?? null); info('Akwarium usunięte.'); }
  if (a === 'kopia') { const u = URL.createObjectURL(new Blob([JSON.stringify({ zb: st.zb, wp: st.wp })], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = `akwarium-${lokalna(Date.now()).slice(0, 10)}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  if (a === 'wczytaj') $('#plik').click();
  if (a === 'wczytaj-start') $('#plik-start').click();
  if (a === 'csv') { const k = ['typ', ...S.POLA, 'glony', 'rodzaj', 'parow', 'l', 'ecW', 'co', 'uw'], t = [['data', ...k].join(';'), ...wp().sort((x, y) => x.t - y.t).map(w => [lokalna(w.t).replace('T', ' '), ...k.map(q => (typeof w[q] === 'number' ? String(w[q]).replace('.', ',') : `"${String(w[q] ?? '').replace(/"/g, '""')}"`))].join(';'))].join('\n'); try { await navigator.clipboard.writeText(t); info('Skopiowane. Wklej do arkusza.'); } catch { info('Przeglądarka nie pozwoliła skopiować.'); } }
});

// ── Start ───────────────────────────────────────────────────
let szkic = null; // niezapisany pomiar przeżywa przeładowanie po nowej wersji strony
document.addEventListener('input', e => { if (e.target.closest('#fpom')) { szkic = { pola: Object.fromEntries(new FormData($('#fpom'))), edyt: st.edyt?.id || null, id: st.id }; window.claude?.hot?.snapshot(() => ({ szkic })); } });
const oddajSzkic = () => { if (!szkic || szkic.id !== st.id || !z()) return; if (szkic.edyt) { st.edyt = st.wp.find(w => w.id === szkic.edyt) || null; if (st.edyt) formPomiar(st.edyt); } for (const [k, v] of Object.entries(szkic.pola || {})) { const e = $('#fpom')?.elements[k]; if (e) e.value = v; } };
function pokaz() {
  if (!z()) { const w = pam.get('dyskowce-wybor'); st.id = (st.zb.find(a => a.id === w) || st.zb[0])?.id ?? null; formularze(); }
  rysuj();
}
function zLokalnych() { const d = pam.get('dyskowce-dane') || { zb: [], wp: [] }; Object.assign(st, { zb: d.zb, wp: d.wp, zrodlo: 'lokalnie', gotZ: true, gotW: true }); $('#wcz-start').hidden = !!window.claude; stan(st.zb.length ? 'Dane tylko w tej przeglądarce' : ''); pokaz(); oddajSzkic(); }
// Dane z konta (w Claude albo w Firebase); obie strony mają ten sam sposób odczytu i zapisu
function podlacz(kz, kw) {
  kolZ = kz; kolW = kw; st.zrodlo = 'db'; let padlo = false;
  const zegar = setTimeout(() => stan('Nie mogę połączyć się z danymi, próbuję dalej'), 10000);
  const zle = () => { padlo = true; clearTimeout(zegar); stan('Brak dostępu do danych. Otwórz stronę ponownie.'); $('#laduje').innerHTML = '<p>Nie udało się odczytać danych z Twojego konta.</p>'; };
  const ok = s => { if (!padlo && !s.metadata.fromCache && st.gotZ && st.gotW) { clearTimeout(zegar); if (/próbuję/.test($('#stan').textContent)) stan(''); } };
  const porz = l => [...l].sort((a, b) => (a.utw || 0) - (b.utw || 0));
  kolZ.onSnapshot(s => {
    if (s.metadata.fromCache && s.empty) return;
    const nowe = porz(s.docs.map(d => ({ ...structuredClone(d.data()), ...czeka[d.id], id: d.id })));
    const inne = uporz(nowe) !== uporz(st.zb);
    st.zb = nowe; const pierwszy = !st.gotZ; st.gotZ = true; ok(s);
    if (inne) listaZb();
    if (inne && !document.activeElement?.closest?.('#fzb,#fwoda,#przepis-we,#fpom')) formularze();
    if (pierwszy || inne) pokaz(); if (pierwszy) { oddajSzkic(); zPrzegladarki(); }
  }, zle);
  kolW.orderBy('t', 'desc').limit(1000).onSnapshot(s => {
    if (s.metadata.fromCache && s.empty) return;
    const wp = s.docs.map(d => ({ ...d.data(), id: d.id })), inne = uporz(wp) !== uporz(st.wp);
    st.wp = wp; const pierwszy = !st.gotW; st.gotW = true; ok(s); if (inne || pierwszy) pokaz(); if (pierwszy) { oddajSzkic(); zPrzegladarki(); }
  }, zle);
}
// Tekst do porównań, niezależny od kolejności pól
const uporz = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

// ── Konto Google (tylko poza Claude) ────────────────────────
let chmura = null, konto = null;
function zPrzegladarki() { // akwaria założone przed zalogowaniem
  const d = konto && st.gotZ && st.gotW ? pam.get('dyskowce-dane') : null; $('#przenies').hidden = !d?.zb?.length;
  if (d?.zb?.length) $('#przenies-t').textContent = `W tej przeglądarce są akwaria zapisane bez konta: ${d.zb.map(a => a.nazwa).join(', ')}. Przenieść je na konto ${konto.nazwa}?`;
}
async function przenies() {
  const d = pam.get('dyskowce-dane'); if (!d || !konto) return;
  try {
    for (const { id, ...a } of d.zb) if (!st.zb.some(q => q.id === id)) await kolZ.doc(id).set(a);
    for (const { id, ...w } of d.wp) if (!st.wp.some(q => q.id === id)) await kolW.doc(id).set(w);
    localStorage.removeItem('dyskowce-dane'); $('#przenies').hidden = true; info('Akwaria są na Twoim koncie.');
  } catch (e) { blad(e); }
}
// Okno logowania: wejdz = logowanie, nowe = zakładanie konta, haslo = nowe hasło
const TRYBY = { wejdz: ['Zaloguj się', 'Zaloguj się e-mailem'], nowe: ['Załóż konto', 'Załóż konto'], haslo: ['Ustaw nowe hasło', 'Wyślij link'] };
let tryb = 'wejdz';
function oknoKonta(t) {
  if (!chmura) return info('Logowanie wymaga internetu. Odśwież stronę i spróbuj ponownie.');
  tryb = t; $('#k-t').textContent = TRYBY[t][0]; $('#k-ok').textContent = TRYBY[t][1]; $('#k-blad').textContent = '';
  const h = $('#k-haslo'); $('#k-haslo-pole').hidden = h.disabled = t === 'haslo'; h.minLength = t === 'nowe' ? 8 : 0; h.autocomplete = t === 'nowe' ? 'new-password' : 'current-password'; $('#k-min').hidden = t !== 'nowe';
  $('#k-google').hidden = t === 'haslo'; $('#k-opis').hidden = t !== 'haslo';
  for (const e of $$('#dlgk [data-a=tryb]')) e.hidden = e.dataset.tryb === t || (t === 'nowe' && e.dataset.tryb === 'haslo');
  if (!$('#dlgk').open) $('#dlgk').showModal();
}
const ZLE_DANE = 'Zły e-mail lub hasło. Jeśli wcześniej logowałeś się kontem Google, użyj przycisku Google.';
const BLEDY = { 'invalid-credential': ZLE_DANE, 'wrong-password': ZLE_DANE, 'user-not-found': ZLE_DANE, 'email-already-in-use': 'Konto z tym adresem już istnieje. Zaloguj się, użyj przycisku Google albo ustaw nowe hasło.', 'invalid-email': 'Sprawdź adres e-mail.', 'weak-password': 'Hasło jest za słabe. Wpisz co najmniej 8 znaków.', 'too-many-requests': 'Za dużo prób. Odczekaj kilka minut albo ustaw nowe hasło.', 'network-request-failed': 'Brak połączenia z internetem.', 'operation-not-allowed': 'Logowanie e-mailem nie jest jeszcze włączone.' };
$('#fk').addEventListener('submit', async e => {
  e.preventDefault(); const mail = $('#k-mail').value.trim(), haslo = $('#k-haslo').value, t = tryb; $('#k-ok').disabled = true; $('#k-blad').textContent = '';
  try {
    if (t === 'haslo') { await chmura.przypomnijHaslo(mail).catch(x => { if (x?.code !== 'auth/user-not-found') throw x; }); $('#dlgk').close(); info('Jeśli jest konto z tym adresem, wysłaliśmy link. Sprawdź też spam.'); }
    else { await (t === 'nowe' ? chmura.zalozKonto(mail, haslo) : chmura.zalogujMailem(mail, haslo)); $('#dlgk').close(); if (t === 'nowe') info('Konto założone. Potwierdź adres w wiadomości, którą wysłaliśmy.'); }
  } catch (x) { $('#k-blad').textContent = BLEDY[String(x?.code).replace('auth/', '')] || 'Nie udało się. Spróbuj ponownie.'; }
  $('#k-ok').disabled = false;
});
$('#dlgk').addEventListener('close', () => ($('#k-haslo').value = ''));
async function zalogujSie() {
  if (!chmura) return info('Logowanie wymaga internetu. Odśwież stronę i spróbuj ponownie.');
  try { await chmura.zaloguj(); $('#dlgk').close(); } catch (e) {
    if (/popup-closed|cancelled-popup/.test(e?.code)) return;
    $('#k-blad').textContent = e?.code === 'auth/popup-blocked' ? 'Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna.' : e?.code === 'auth/unauthorized-domain' ? 'Ten adres nie jest jeszcze dopuszczony do logowania w Firebase.' : 'Nie udało się zalogować. Spróbuj ponownie.';
  }
}
async function wylogujSie() {
  await oproznij();
  if (!(await chmura.wyloguj())) return info('Są niewysłane zmiany. Połącz się z internetem i spróbuj ponownie.');
  pam.set('dyskowce-konto', false); location.hash = 'dzis'; location.reload();
}
async function startKonta() {
  if (!(await import('./config.js').catch(() => null))?.firebaseConfig) return zLokalnych(); // bez skonfigurowanej bazy działa jak dotąd
  try { chmura = await import('./chmura.js?v=' + $('#wersja').textContent.replace('wersja ', '')); } catch { // bez internetu albo plik otwarty z dysku
    if (!pam.get('dyskowce-konto')) return zLokalnych();
    stan('Brak połączenia'); $('#laduje').innerHTML = '<p>Nie mogę połączyć się z Twoim kontem. Sprawdź internet i odśwież stronę.</p>'; return;
  }
  chmura.naBlad(blad); $('#konto').hidden = false; rysuj();
  try { await chmura.dokonczLogowanie(); } catch { info('Nie udało się zalogować. Spróbuj ponownie.'); }
  chmura.naKonto(k => {
    if (konto) return; // po wylogowaniu strona się przeładowuje
    if (!k) { if (st.zrodlo !== 'lokalnie') zLokalnych(); return; }
    konto = k; pam.set('dyskowce-konto', true); Object.assign(st, { zb: [], wp: [], id: null, gotZ: false, gotW: false, edyt: null }); szkic = null; stan(k.nazwa);
    $('#konto').textContent = 'Wyloguj'; $('#konto').dataset.a = 'wyloguj'; if (location.hash === '#start') location.hash = 'dzis'; rysuj(); podlacz(k.zb, k.wp);
  });
}

async function start(dane) {
  szkic = dane?.szkic || null; rWiedza(); rPrzyklad(); rysuj();
  if (!window.claude?.use) return startKonta();
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), uid = await user?.id();
  if (!db || !uid || (await user.can('data.write')) === false) return zLokalnych(); // bez prawa zapisu: własne dane w tej przeglądarce
  podlacz(db.collection(`data/users/${uid}/lists/zbiorniki`), db.collection(`data/users/${uid}/lists/wpisy`));
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
