{
const G = Grafika, S = Silnik, C = Cofanie, D = S.DZIEN, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const f = (v, m = 1) => (S.jest(v) ? Jezyk.liczba(v, m) : '–');
const liczba = v => { const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'); const n = t === '' ? NaN : Number(t); return isFinite(n) && n >= 0 ? n : null; };
const dwa = n => String(n).padStart(2, '0');
const lokalna = t => { const d = new Date(t); return `${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}T${dwa(d.getHours())}:${dwa(d.getMinutes())}`; };
const dzien0 = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const roznica = t => Math.round((dzien0(t) - dzien0(Date.now())) / D);
const kiedy = t => { const r = roznica(t); return r === 0 ? tl('dziś') : r === 1 ? tl('jutro') : r === -1 ? tl('wczoraj') : r < 0 ? tl`${-r} dni temu` : tl`za ${r} dni`; };
const dataKr = t => new Date(t).toLocaleString(Jezyk.lokale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const NAZWY = { nh4: ['NH₃/NH₄', 'mg/l', 2], no2: ['NO₂', 'mg/l', 3], no3: ['NO₃', 'mg/l', 0], kh: ['KH', '°dKH', 1], ph: ['pH', '', 1], ec: [tl('Przewodność'), 'µS/cm', 0], temp: [tl('Temperatura'), '°C', 1], gh: ['GH', '°dGH', 1], cl: [tl('Chlorki'), 'mg/l', 0], po4: ['PO₄', 'mg/l', 2], glony: [tl('Glony'), tl('ocena 0–3'), 0] };
const POZ = { alarm: tl('Pilne'), uwaga: tl('Uwaga'), info: tl('Warto wiedzieć') };

// ── Stan i zapis ────────────────────────────────────────────
// Akwaria udostępnione przez kogoś mają pola _wl (id właściciela), _wlN (jego imię), _wlM (e-mail, jeśli był w zaproszeniu) i _rola. Nigdy nie trafiają do bazy.
const st = { zb: [], wp: [], id: null, zrodlo: null, gotZ: false, gotW: false, gotO: true, edyt: null, osoby: [], kody: [] };
let kolZ = null, kolW = null, tInfo;
const pam = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
let cofnijTo = null; // co zrobi przycisk „Cofnij” w komunikacie
const info = (t, cofnij = null) => { const d = $('#dlg').open && $('#d-blad'); if (d) return void (d.textContent = t); const e = $('#info'); // komunikat pod otwartym oknem byłby zasłonięty
  e.textContent = t; cofnijTo = cofnij; if (cofnij) e.insertAdjacentHTML('beforeend', tl('<button type="button" data-a="cofnij-to">Cofnij</button>')); e.classList.toggle('zcof', !!cofnij);
  e.hidden = false; clearTimeout(tInfo); tInfo = setTimeout(() => (e.hidden = true), cofnij ? 12000 : 3500); };
const stan = t => ($('#stan').textContent = t);
const z = () => st.zb.find(a => a.id === st.id);
const wp = () => st.wp.filter(w => w.aq === st.id);
const kolekcje = aq => { const wl = st.zb.find(a => a.id === aq)?._wl; return wl ? cudze.get(wl) || {} : { zb: kolZ, wp: kolW }; };
const cudze = new Map(); // id właściciela → { zb, wp, osoby, nasluch, stop }
const podglad = () => z()?._rola === 'podglad';
const nowyId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const blad = e => { stan(tl('Nie zapisano')); info(e?.code === 'permission-denied' ? tl('Nie masz prawa do tej zmiany.') : e?.code === 'quota_exceeded' ? tl('Brak miejsca na nowe wpisy. Usuń stare z dziennika.') : tl('Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.')); };
// Zapamiętane stany nie mogą zabrać miejsca samym danym
const lokalnie = () => { const d = { zb: st.zb, wp: st.wp }; if (pam.set('dyskowce-dane', d)) return true; try { localStorage.removeItem('dyskowce-zmiany'); } catch {} return pam.set('dyskowce-dane', d); };

// ── Zapamiętywanie stanu przed zmianą ───────────────────────
// Bez konta zdarzenia są w przeglądarce, z kontem w akwaria/<właściciel>/zmiany. Jeśli się nie zapiszą, sama zmiana i tak działa.
let ostZd = 0; // każde zdarzenie ma inny czas, więc kolejność jest pewna
function zapamietaj(a, co, przed, typ) {
  const e = { id: nowyId(), t: (ostZd = Math.max(Date.now(), ostZd + 1)), aq: a.id, co, ...(typ ? { typ } : {}), ...(konto ? { kto: konto.uid } : {}), ...(a._wl ? { ktoN: cudze.get(a._wl)?.ja?.nazwa || '' } : {}), przed: structuredClone(przed) };
  if (st.zrodlo !== 'db') { let l = [...C.swieze(pam.get('dyskowce-zmiany') || [], Date.now()), e].slice(-1000); while (l.length && !pam.set('dyskowce-zmiany', l)) l = l.slice(Math.ceil(l.length / 2)); }
  else if (chmura) chmura.zapamietaj(a._wl || konto.uid, e);
  return e;
}
const zapomnij = e => { if (e && st.zrodlo === 'db' && chmura && e.kto === konto?.uid && !e.ktoN) chmura.zapomnij(konto.uid, e.id); }; // zmiana się nie udała
const wczytajZmiany = async () => C.swieze(st.zrodlo === 'db' ? (chmura ? await chmura.zmiany(konto.uid, Date.now() - C.DNI * D) : []) : pam.get('dyskowce-zmiany') || [], Date.now()).sort((x, y) => y.t - x.t);
// Każda zmiana pól akwarium przechodzi tędy, żeby poprzednie wartości dało się przywrócić
function zmienZb(id, pola, co = 'dane') {
  const a = st.zb.find(q => q.id === id), { zb } = C.obecne(a, [], { zb: pola }), e = Object.keys(zb).length ? zapamietaj(a, co, { zb }) : null;
  st.zb = st.zb.map(q => (q.id === id ? naloz(q, pola) : q)); zapiszPola(id, pola); return e;
}

const czeka = {}; // zmienione pola akwariów, zapisywane po kolei
let pisze = false, tZapis;
const TYLKO_WL = ['nazwa', 'lok', 'lokN']; // zmienia je tylko właściciel, tego samego pilnują reguły bazy
const zapiszPola = (id, pola) => { if (st.zb.find(a => a.id === id)?._wl && TYLKO_WL.some(k => k in pola)) return info(tl('Nazwę i lokalizację zmienia tylko właściciel akwarium.')); czeka[id] = { ...czeka[id], ...pola }; stan(tl('Zapisuję…')); clearTimeout(tZapis); tZapis = setTimeout(oproznij, 500); };
addEventListener('pagehide', () => { if (Object.keys(czeka).length) oproznij(); }); // zmiana sprzed chwili nie ginie przy zamknięciu
async function oproznij() {
  if (pisze) return;
  if (st.zrodlo !== 'db') { for (const k in czeka) delete czeka[k]; stan(lokalnie() ? tl('Zapisane w tej przeglądarce') : tl('Brak zapisu')); return; }
  pisze = true;
  for (const id of Object.keys(czeka)) {
    const p = czeka[id]; delete czeka[id];
    try { await kolekcje(id).zb.doc(id).update(p); stan(tl('Zapisane')); } catch (e) { if (st.zb.find(a => a.id === id)?._wl || !st.zb.some(a => a.id === id)) { blad(e); continue; } czeka[id] = { ...p, ...czeka[id] }; blad(e); pisze = false; return; }
  }
  pisze = false; if (Object.keys(czeka).length) oproznij();
}
// Pola czekające na zapis; „hist.<id>” to jeden wpis historii, żeby zmiany z dwóch telefonów się nie nadpisywały
const naloz = (a, pola) => { const o = { ...a }; for (const [k, v] of Object.entries(pola || {})) if (k.startsWith('hist.')) o.hist = { ...o.hist, [k.slice(5)]: v }; else o[k] = v; return o; };
const pierwotneZ = a => ({ t: a.utw || Date.now(), pierw: true, pola: Object.fromEntries(S.DANE.filter(k => a[k] !== undefined).map(k => [k, structuredClone(a[k])])) });
// Zmiana danych akwarium: pierwotne wartości zostają, a nowe obowiązują od chwili t. auto = drobne ustawienia, kolejne w ciągu 10 minut to jeden wpis.
function zmien(pola, { t = Date.now(), uw = '', auto = false } = {}) {
  const a = z(), dane = Object.fromEntries(Object.entries(pola).filter(([k]) => S.DANE.includes(k)).map(([k, v]) => [k, v ?? null])), upd = { ...pola }, ja = konto?.uid;
  if (Object.keys(dane).length || uw) {
    if (!S.pierwotne(a)) upd['hist.pierw'] = pierwotneZ(a);
    else { const h = S.polaNa(a, Infinity); for (const k of S.DANE) if (!(k in dane) && uporz(a[k] ?? null) !== uporz(h[k] ?? null)) dane[k] = a[k] ?? null; } // zmiana zrobiona w starszej wersji aplikacji
    const ost = S.zmiany(a).at(-1), lacz = auto && ost?.auto && ost.kto === ja && t - ost.t < 6e5, id = lacz ? ost.id : nowyId();
    upd['hist.' + id] = { t: lacz ? ost.t : t, pola: lacz ? { ...ost.pola, ...dane } : dane, ...(uw ? { uw } : {}), ...(auto ? { auto } : {}), ...(ja ? { kto: ja } : {}), ...(a._wl ? { ktoN: cudze.get(a._wl)?.ja?.nazwa || '' } : {}) };
    const teraz = S.polaNa(naloz(a, upd), Infinity); for (const k of Object.keys(dane)) upd[k] = teraz[k] ?? null; // zmiana z wcześniejszą datą nie przykrywa późniejszej
  }
  zmienZb(a.id, upd);
}
function cofnijZmiane(id) {
  const a = z(), w = a.hist?.[id]; if (!w || w.pierw) return; const upd = { ['hist.' + id]: { ...w, us: true } }, teraz = S.polaNa(naloz(a, upd), Infinity);
  for (const k of Object.keys(w.pola)) upd[k] = teraz[k] ?? null;
  const e = zmienZb(a.id, upd, 'hist'); formularze(); rysuj(); info(tl('Zmiana cofnięta.'), e && (() => cofnijZdarzenie(e)));
}
async function zapiszWpis(w) {
  const id = w.id || nowyId(), stary = st.wp.find(q => q.id === id), dane = { ...w }; delete dane.id;
  if (stary) for (const k of ['kto', 'ktoN']) if (stary[k]) dane[k] = stary[k]; // autor zostaje także po poprawce
  if (!stary && konto) Object.assign(dane, { kto: konto.uid }, z()?._wl ? { ktoN: cudze.get(z()._wl)?.ja?.nazwa || '' } : {});
  const zd = zapamietaj(st.zb.find(a => a.id === dane.aq), stary ? 'popraw' : 'dodaj', { wp: { [id]: C.bezId(stary) } }, dane.typ);
  const byl = st.wp; st.wp = [...st.wp.filter(q => q.id !== id), { ...dane, id }]; rysuj();
  if (st.zrodlo !== 'db') { if (!lokalnie()) info(tl('Ta przeglądarka blokuje zapis, wpis zniknie po zamknięciu.')); return true; }
  try { await kolekcje(dane.aq).wp.doc(id).set(dane); return true; } catch (e) { zapomnij(zd); st.wp = byl; rysuj(); blad(e); return false; }
}
async function usunWpis(id) {
  const byl = st.wp, w = byl.find(q => q.id === id); if (!w) return;
  const zd = zapamietaj(st.zb.find(a => a.id === w.aq), 'usun', { wp: { [id]: C.bezId(w) } }, w.typ); st.wp = st.wp.filter(q => q.id !== id); rysuj();
  if (st.zrodlo !== 'db') lokalnie();
  else try { await kolekcje(w.aq).wp.doc(id).delete(); } catch (e) { zapomnij(zd); st.wp = byl; rysuj(); return blad(e); }
  info(tl('Wpis usunięty.'), () => cofnijZdarzenie(zd));
}
async function usunAkwarium() {
  const { id, ...akw } = z(), moje = st.wp.filter(w => w.aq === id); if (akw._wl) return; delete czeka[id];
  const zd = zapamietaj(z(), 'usunAkw', { akw, wp: Object.fromEntries(moje.map(w => [w.id, C.bezId(w)])) });
  if (st.zrodlo === 'db') try { await kolZ.doc(id).delete(); for (const w of moje) await kolW.doc(w.id).delete(); } catch (x) { return blad(x); }
  st.zb = st.zb.filter(q => q.id !== id); st.wp = st.wp.filter(w => w.aq !== id); st.doPrzywr = true; if (st.zrodlo !== 'db') lokalnie(); location.hash = 'dzis'; wybierz(st.zb[0]?.id ?? null); info(tl('Akwarium usunięte.'), () => przywrocAkwarium(zd));
}
// ── Przywracanie wcześniejszego stanu ───────────────────────
// Zapis bezpośredni, z pominięciem dziennika autora: wpisy wracają dokładnie takie, jakie były
async function zapiszRazem(a, lista) {
  if (st.zrodlo !== 'db') return void lokalnie();
  if (chmura) return chmura.razem(a._wl || konto.uid, lista);
  for (const [co, id, d, jak] of lista) { const x = kolekcje(a.id)[co === 'zbiorniki' ? 'zb' : 'wp'].doc(id); await (d === null ? x.delete() : jak === 'update' ? x.update(d) : x.set(d)); }
}
async function przywroc(aq, zdarzenia, co = 'przywroc') {
  const a = st.zb.find(q => q.id === aq); if (!a) return null; const W = st.wp.filter(w => w.aq === aq), r = C.roznice(a, W, zdarzenia); if (C.puste(r)) return null;
  const zd = zapamietaj(a, co, C.obecne(a, W, r)), byl = { zb: st.zb, wp: st.wp }, zaleglo = czeka[aq], pola = { ...zaleglo, ...r.zb }; delete czeka[aq];
  if (st.szk?.aq === aq) st.szk = null; if (st.edyt?.id in r.wp) { st.edyt = null; szkic = null; }
  st.zb = st.zb.map(q => (q.id === aq ? naloz(q, r.zb) : q)); st.wp = [...st.wp.filter(w => !(w.id in r.wp)), ...Object.entries(r.wp).filter(([, w]) => w).map(([id, w]) => ({ ...w, id }))]; formularze(); rysuj();
  try { await zapiszRazem(a, [...(Object.keys(pola).length ? [['zbiorniki', aq, pola, 'update']] : []), ...Object.entries(r.wp).map(([id, w]) => ['wpisy', id, w])]); } catch (e) { zapomnij(zd); Object.assign(st, byl); if (zaleglo) czeka[aq] = { ...zaleglo, ...czeka[aq] }; formularze(); rysuj(); blad(e); return null; }
  if (r.zb.zapasy && !a._wl) for (const s of wLok(a)) if (s.id !== aq) zmienZb(s.id, { zapasy: structuredClone(r.zb.zapasy) }); // zapasy są wspólne dla lokalizacji
  return zd;
}
async function cofnijZdarzenie(e) { const zd = await przywroc(e.aq, [e], 'cofnij'); if (zd) info(tl('Cofnięte.')); }
async function przywrocAkwarium(e) {
  if (st.zb.some(a => a.id === e.aq)) return; const [akw] = dopasujLok([{ ...e.przed.akw, id: e.aq }]), { id, ...dok } = akw, wpisy = Object.entries(e.przed.wp || {}), byl = { zb: st.zb, wp: st.wp };
  st.zb = [...st.zb, akw]; st.wp = [...st.wp, ...wpisy.map(([i, w]) => ({ ...w, id: i }))]; location.hash = 'dzis'; wybierz(id);
  try { await zapiszRazem(akw, [['zbiorniki', id, dok], ...wpisy.map(([i, w]) => ['wpisy', i, { ...w, aq: id }])]); info(tl('Akwarium wróciło razem z dziennikiem.')); } catch (x) { Object.assign(st, byl); wybierz(st.zb[0]?.id ?? null); blad(x); }
}
const COFANE = { dodaj: tl('Przed dodaniem wpisu'), popraw: tl('Przed poprawieniem wpisu'), usun: tl('Przed usunięciem wpisu'), dane: tl('Przed zmianą danych'), nazwa: tl('Przed zmianą nazwy'), hist: tl('Przed cofnięciem zmiany'), przywroc: tl('Przed przywróceniem stanu'), cofnij: tl('Przed użyciem „Cofnij”'), kopia: tl('Przed wczytaniem kopii') };
const nazwaPola = k => (k === 'nazwa' ? tl('Nazwa akwarium') : k === 'zapasy' ? tl('Co mam w domu') : OPIS[k]?.[0] || '');
const godzina = t => new Date(t).toLocaleTimeString(Jezyk.lokale, { hour: '2-digit', minute: '2-digit' });
function opisZdarzenia(e) {
  const id = Object.keys(e.przed.wp || {}); if (['dodaj', 'popraw', 'usun'].includes(e.co)) { const w = e.przed.wp[id[0]] || st.wp.find(q => q.id === id[0]) || stany.l.find(q => q.przed.wp?.[id[0]])?.przed.wp[id[0]]; return w ? opisWpisu({ ...w, aq: e.aq }) : ''; }
  return [...new Set(Object.keys(e.przed.zb || {}).map(nazwaPola).filter(Boolean))].slice(0, 4).join(', ');
}
let stany = null; // otwarte okno: { l: zdarzenia akwarium od najnowszego, usun: usunięte akwaria, ile: ile pokazać, i: wybrane }
async function oknoStany() {
  oknoHtml('stany', tl('Przywróć wcześniejszy stan'), tl('<p style="margin:0">Wczytuję…</p>')); const okno = dlgW, aq = z()?._wl ? null : st.id;
  let l; try { l = await wczytajZmiany(); } catch (e) { if (dlgW === okno) info(e?.code === 'permission-denied' ? tl('Zapamiętywanie zmian nie jest jeszcze włączone w bazie.') : tl('Nie udało się. Sprawdź internet i spróbuj ponownie.')); return; }
  if (dlgW !== okno || !$('#dlg').open) return;
  stany = { aq, l: l.filter(e => e.aq === aq && e.co !== 'usunAkw' && e.przed), usun: l.filter((e, i) => e.co === 'usunAkw' && e.przed?.akw && !st.zb.some(a => a.id === e.aq) && l.findIndex(q => q.co === e.co && q.aq === e.aq) === i), ile: 20 }; listaStanow();
}
function listaStanow() {
  const { l, usun, ile, aq } = stany, od = t => l.filter(e => e.t >= t).length - 1, godz = od(Date.now() - 36e5), wczoraj = od(dzien0(Date.now())); let dzien = null;
  const skroty = [[godz, tl('Stan sprzed godziny')], [wczoraj, tl('Stan z końca wczorajszego dnia')]].filter(([i]) => i >= 0 && i < l.length - 1); // tylko gdy pamięć sięga dalej niż ten moment
  oknoHtml('stany', tl('Przywróć wcześniejszy stan'), `${aq ? tl`<p style="margin:0">Akwarium „${esc(z().nazwa)}”. Wybierz moment, a najpierw zobaczysz, co się zmieni. Pamiętam zmiany z ostatnich ${C.DNI} dni.</p>` : ''}${l.length ? `<div class="stany">${skroty.map(([i, n]) => `<button type="button" class="g" data-a="stan" data-i="${i}">${n}</button>`).join('')}${l.slice(0, ile).map((e, i) => {
    const d = dzien0(e.t), nag = d === dzien ? '' : `<h3>${roznica(e.t) >= -1 ? kiedy(e.t) : esc(new Date(e.t).toLocaleDateString(Jezyk.lokale, { day: 'numeric', month: 'long' }))}</h3>`, op = opisZdarzenia(e), kto = autor(e); dzien = d;
    return `${nag}<button type="button" data-a="stan" data-i="${i}"><b>${godzina(e.t)}</b><span>${COFANE[e.co] || COFANE.dane}${op || kto ? `<small>${esc([kto, op].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`; }).join('')}${l.length > ile ? tl('<button type="button" data-a="stany-dalej">Pokaż starsze</button>') : ''}</div>` : aq ? tl('<p style="margin:0"><b>Nie ma jeszcze czego cofać.</b> Lista zapełni się po pierwszej zmianie.</p>') : ''}${usun.length ? tl`<div class="stany"><h3>Usunięte akwaria</h3>${usun.map((e, i) => tl`<button type="button" data-a="stan-akw" data-i="${i}"><b>${esc(e.przed.akw.nazwa)}</b><span>Przywróć<small>usunięte ${esc(dataKr(e.t))}</small></span></button>`).join('')}</div>` : ''}`);
}
function podgladStanu(i) {
  const a = z(), e = stany.l[i], W = wp(), r = C.roznice(a, W, stany.l.slice(0, i + 1)), opis = w => `${dataKr(w.t)}, ${opisWpisu({ ...w, aq: a.id })}`; stany.i = i;
  const hist = Object.keys(r.zb).filter(k => k.startsWith('hist.')), cofane = hist.filter(k => r.zb[k].us).length;
  const poz = [...Object.keys(r.zb).filter(k => !k.startsWith('hist.')).map(k => [tl('Zmieni się'), k === 'nazwa' ? `${nazwaPola(k)}: ${a.nazwa} → ${r.zb[k]}` : (OPIS[k] && opisDanej(k, a[k], r.zb[k])) || nazwaPola(k)]),
    ...Object.entries(r.wp).map(([id, w]) => { const t = W.find(q => q.id === id); return !w ? [tl('Zniknie'), opis(t)] : t ? [tl('Zmieni się'), `${opis(t)} → ${opis(w)}`] : [tl('Wróci'), opis(w)]; }),
    ...(cofane ? [[tl('Historia zmian'), tl`wpisy oznaczone jako cofnięte: ${cofane}`]] : []), ...(hist.length > cofane ? [[tl('Historia zmian'), tl`wpisy, które wrócą: ${hist.length - cofane}`]] : [])];
  const wstecz = tl('<button type="button" class="maly" data-a="stany-lista">Wybierz inny moment</button>'), kiedyT = `${roznica(e.t) >= -1 ? kiedy(e.t) + ', ' + godzina(e.t) : dataKr(e.t)}`;
  oknoHtml('stan', tl`Stan: ${esc(kiedyT)}`, `<p style="margin:0">${COFANE[e.co] || COFANE.dane}.</p>${poz.length ? tl`<ul class="roznice">${poz.slice(0, 40).map(([n, t]) => `<li><b>${n}</b><span>${esc(t)}</span></li>`).join('')}</ul>${poz.length > 40 ? tl`<p style="margin:0">I jeszcze ${poz.length - 40}.</p>` : ''}<p class="maly2" style="margin:0">Dane pierwotne, lokalizacja i uprawnienia osób zostają bez zmian. Przywrócenie też można cofnąć.</p>` : tl('<p style="margin:0"><b>Ten stan jest taki sam jak obecny.</b></p>')}${wstecz}`, poz.length ? tl('Przywróć ten stan') : '');
  $('#dlg').scrollTop = 0;
}
const NOWE = () => ({ nazwa: tl('Moje akwarium'), start: lokalna(Date.now()).slice(0, 10), dl: 120, szer: 50, wys: 50, netto: null, wystroj: 'ozdobne', podloze: '', rosliny: true, drewno: false, skaly: false, oslona: 'otwarte', pokojT: 22, pokojRH: 50, profil: 'dorosle', ile: 5, dlRyb: 12, inne: '', pokarmy: [{ typ: 'granulat', jak: 'g', g: 5, d: null, h: null, szt: 1, proc: null }], filtry: [{ typ: 'kubelek', nazwa: '', media: null, przeplyw: null, zmierzony: null }], prefiltr: false, napow: true, uv: false, gabkaDni: 7, prefDni: 30, kubDni: 150, metoda: 'sol', mineral: '', roEC: 10, miernik: 0.5, cele: {}, utw: Date.now() });
// Gotowe modele akwariów
const opcjeAkw = w => tl`<option value="">Inne, wpiszę wymiary</option>${Akwaria.GRUPY.map(g => `<optgroup label="${tl(g)}">${Akwaria.LISTA.filter(x => x.grupa === g).map(x => `<option value="${x.id}"${x.id === w ? tl(' selected') : ''}>${x.nazwa}</option>`).join('')}</optgroup>`).join('')}`;
const zModelu = (a, id) => { // wpisana woda netto zostaje, jeśli zbiornik ma tę samą pojemność
  const m = Akwaria.znajdz(id); if (!m) return { model: '', ...((a.ksztalt || 'prostokat') === 'prostokat' ? { poj: null } : {}) };
  return { model: id, dl: m.dl, szer: m.szer, wys: m.wys, poj: m.poj, ksztalt: m.ksztalt, netto: Math.abs(S.brutto(a) / m.poj - 1) < 0.01 ? a.netto ?? null : null };
};
function oknoNazwy() {
  dlgW = { typ: 'nazwa' };
  $('#fdlg').innerHTML = tl`<h2 id="dlg-t">Zmień nazwę</h2><label for="d-nazwa">Nazwa akwarium<input id="d-nazwa" name="nazwa" maxlength="60" placeholder="np. Salon 240 l" value="${esc(z().nazwa)}"></label><p id="d-blad" class="alarm" role="alert"></p><div class="rzad"><button class="g" value="ok">Zapisz</button><button type="button" data-a="zamknij">Anuluj</button></div>`;
  $('#dlg').showModal(); $('#d-nazwa').select();
}
function zmienNazwe(nazwa) {
  if (z()._wl) return info(tl('Nazwę zmienia tylko właściciel akwarium.'));
  zmienZb(st.id, { nazwa }, 'nazwa'); formularze(); rysuj();
}
async function dodaj(pola, lok) {
  const l = lokalizacje().find(q => q.id === (lok || (lokalizacje().length === 1 ? lokalizacje()[0].id : 'dom'))), zap = l?.akw.find(a => a.zapasy)?.zapasy;
  const id = nowyId(), n = { ...NOWE(), ...pola, ...(l && (l.id !== 'dom' || l.nazwa !== tl('Dom')) ? { lok: l.id, lokN: l.nazwa } : {}), ...(zap ? { zapasy: structuredClone(zap) } : {}) };
  st.zb = [...st.zb, { ...n, id }]; wybierz(id);
  if (st.zrodlo !== 'db') return void lokalnie();
  try { await kolZ.doc(id).set(n); } catch (e) { st.zb = st.zb.filter(a => a.id !== id); wybierz(st.zb[0]?.id ?? null); blad(e); }
}
const wybierz = id => { if (id !== st.id) st.szk = null; st.id = id; st.sam = false; st.edyt = null; pam.set('dyskowce-wybor', id); formularze(); rysuj(); };

// ── Nowe akwarium w trzech krokach ──────────────────────────
// Szkic żyje w przeglądarce, a akwarium powstaje dopiero po ostatnim kroku. Pola zaczynają puste, żeby nikt nie wziął przykładu za swoje dane.
const SKAD = { samkran: [tl('Z kranu'), tl('sama kranówka')], kran: [tl('Z kranu i z filtra RO'), tl('mieszam obie')], sol: [tl('Z filtra RO i gotowego minerału'), tl('na przykład GH+ w proszku')], dom: [tl('Z filtra RO i składników z domu'), tl('soda, sól gorzka, chlorek wapnia')], '': [tl('Jeszcze nie wiem'), tl('ustalisz to później')] };
const OPIS_NH = tl('Wynik testu z napisem NH₃, NH₄ albo NH₃/NH₄ wpisz bez przeliczania. Takie testy zwykle pokazują sumę amoniaku i amonu, a toksyczny NH₃ aplikacja wylicza z niej sama na podstawie pH i temperatury, więc zmierz też pH.');
const TESTY = [['nh4', tl('NH₃/NH₄ (amoniak i amon)'), 'mg/l'], ['no2', tl('NO₂ (azotyny)'), 'mg/l'], ['no3', tl('NO₃ (azotany)'), 'mg/l'], ['ph', 'pH', '']];
let nowe = null; // { nr: krok 1–3, d: wpisane wartości }
const pamNowe = () => pam.set('dyskowce-nowe', nowe);
function rNowe() {
  nowe ||= pam.get('dyskowce-nowe') || { nr: 1, d: {} };
  const { nr, d } = nowe, inp = (k, l, dop = '', pod = '') => `<label for="n-${k}">${l}${dop ? ` <small>${dop}</small>` : ''}<input id="n-${k}" name="${k}" inputmode="decimal" placeholder="${esc(pod)}" value="${esc(d[k])}"></label>`;
  const lista = (k, l, op) => `<label for="n-${k}">${l}<select id="n-${k}" name="${k}">${op.map(([v, n]) => `<option value="${v}"${d[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const tresc = {
    1: () => tl`<h1>Zbiornik i ryby</h1><p>Wystarczą podstawy. Resztę dopiszesz, kiedy zechcesz.</p><div class="siatka"><label for="n-nazwa">Nazwa akwarium<input id="n-nazwa" name="nazwa" maxlength="60" placeholder="np. Salon 240 l" value="${esc(d.nazwa)}"></label>${lokalizacje().length > 1 ? tl`<label for="n-lok">Lokalizacja<select id="n-lok" name="lok">${opcjeLok(d.lok || (z() && !z()._wl ? lokId(z()) : 'dom'))}</select></label>` : ''}<label for="n-model">Jaki to zbiornik<select id="n-model" name="model">${opcjeAkw(d.model)}</select></label></div>
      ${d.model ? '' : `<div class="siatka trzy">${inp('dl', tl('Długość'), 'cm')}${inp('szer', tl('Szerokość'), 'cm')}${inp('wys', tl('Wysokość'), 'cm')}</div>`}
      <div class="siatka">${lista('profil', tl('Jakie dyskowce'), [['dorosle', S.PROFILE.dorosle.nazwa], ...pary(S.PROFILE).filter(([k]) => k !== 'dorosle')])}${lista('wystroj', tl('Rodzaj akwarium'), pary(S.WYSTROJE, x => x[0]).reverse())}</div><div class="siatka trzy">${inp('ile', tl('Ile ich jest'))}${inp('dlRyb', tl('Średnica ryb'), 'cm')}</div><div class="siatka"><label for="n-start">Od kiedy działa akwarium <small>może być w przybliżeniu</small><input id="n-start" name="start" type="date" max="${lokalna(Date.now()).slice(0, 10)}" value="${esc(d.start)}"></label></div>`,
    2: () => tl`<h1>Skąd bierzesz wodę?</h1><p>Chodzi o wodę, którą wlewasz przy podmianie. Z tego ułożę przepis.</p><div class="skad" role="radiogroup" aria-label="Skąd bierzesz wodę?">${Object.entries(SKAD).map(([k, [n, o]]) => `<label class="ptak"><input type="radio" name="metoda" value="${k}"${d.metoda === k ? ' checked' : ''}><span>${n} <small>${o}</small></span></label>`).join('')}</div>
      ${['samkran', 'kran'].includes(d.metoda) ? tl`<h2>Twoja kranówka</h2><p>Wpisz, jeśli znasz. Dane często podaje wodociąg na swojej stronie.</p><div class="siatka trzy">${inp('kranEC', tl('Przewodność'), 'µS/cm')}${inp('kranGH', 'GH', '°dGH')}${inp('kranKH', 'KH', '°dKH')}</div>` : d.metoda === 'sol' ? `<div class="siatka">${lista('mineral', tl('Sól mineralna'), [['', tl('Wybierz produkt')], ...pary(S.MINERALY)])}</div>` : d.metoda === 'dom' ? tl('<p>Po ostatnim kroku zaznaczysz w zakładce Woda, co masz, a ja sprawdzę, czy to wystarczy.</p>') : ''}
      <h2>Jak jest teraz</h2><div class="siatka trzy">${inp('zwyklaL', tl('Podmieniam'), 'l')}${inp('zwyklaDni', tl('Co ile'), tl('dni'))}</div><div class="siatka">${lista('oslona', tl('Pokrywa'), pary(S.OSLONY, x => x[0]))}</div>`,
    3: () => tl`<h1>Pierwszy test wody</h1><p>Wpisz wyniki, które masz. Jeśli nie masz testów, pomiń ten krok, a plan i tak zobaczysz.</p><div class="siatka trzy">${TESTY.map(([k, l, j]) => inp(k, l, j)).join('')}</div><p class="maly2">${OPIS_NH}</p><h2>Jeśli masz miernik</h2><div class="siatka trzy">${inp('ec', tl('Przewodność'), 'µS/cm')}${inp('temp', tl('Temperatura'), '°C')}</div>`,
  }[nr]();
  $('#fnowe').innerHTML = tl`<p class="postep"><b>Krok ${nr} z 3</b><span>${[1, 2, 3].map(i => `<i${i <= nr ? ' class="ma"' : ''}></i>`).join('')}</span></p>${tresc}<p id="n-blad" class="alarm" role="alert"></p><div class="rzad dol"><button class="g">${nr < 3 ? tl('Dalej') : tl('Zapisz i pokaż plan')}</button>${nr === 3 ? tl('<button type="button" data-a="nowe-pomin">Nie mam testów</button>') : ''}<button type="button" data-a="nowe-wstecz">${nr > 1 ? tl('Wstecz') : tl('Anuluj')}</button></div>`;
}
const otworzNowe = () => { location.hash = 'nowe'; };
const przejdz = nr => { nowe.nr = nr; pamNowe(); rNowe(); scrollTo(0, 0); };
$('#fnowe').addEventListener('input', e => {
  if (!e.target.name) return; nowe.d[e.target.name] = e.target.value; pamNowe();
  if (['model', 'metoda'].includes(e.target.name)) { rNowe(); (e.target.name === 'model' ? $('#n-model') : $('#fnowe input[name=metoda]:checked')).focus(); }
});
$('#fnowe').addEventListener('submit', e => {
  e.preventDefault(); Object.assign(nowe.d, Object.fromEntries(new FormData(e.target))); // także listy, których nikt nie ruszył
  const { nr, d } = nowe, zle = (k, t) => { $('#n-blad').textContent = t; $('#n-' + k)?.focus(); return false; };
  const liczby = { 1: ['dl', 'szer', 'wys', 'ile', 'dlRyb'], 2: ['kranEC', 'kranGH', 'kranKH', 'zwyklaL', 'zwyklaDni'], 3: [...TESTY.map(t => t[0]), 'ec', 'temp'] }[nr].filter(k => $('#n-' + k));
  for (const k of liczby) if (d[k]?.trim() && liczba(d[k]) === null) return zle(k, tl('Wpisz liczbę, na przykład 28,5.'));
  if (nr === 1) {
    if (!d.model) for (const k of ['dl', 'szer', 'wys']) if (!liczba(d[k])) return zle(k, tl('Podaj wymiary albo wybierz zbiornik z listy.'));
    if (liczba(d.ile) === null) return zle('ile', tl('Wpisz, ile masz dyskowców. Jeśli jeszcze ich nie ma, wpisz 0.'));
    if (liczba(d.ile) > 0 && !liczba(d.dlRyb)) return zle('dlRyb', tl('Wpisz średnicę ryb, wystarczy w przybliżeniu.'));
  }
  if (nr === 2 && d.metoda === undefined) { zle('', tl('Wybierz, skąd masz wodę. Możesz zaznaczyć „Jeszcze nie wiem”.')); return $('#fnowe input[name=metoda]').focus(); }
  if (nr === 3 && liczba(d.ph) > 14) return zle('ph', tl('pH musi być między 0 a 14.'));
  if (nr === 3 && liczba(d.temp) > 45) return zle('temp', tl('Sprawdź temperaturę.'));
  nr < 3 ? przejdz(nr + 1) : zakoncz(true);
});
function zakoncz(zTestem) {
  const { d } = nowe, n = k => liczba(d[k]), model = d.model ? zModelu(NOWE(), d.model) : { dl: n('dl'), szer: n('szer'), wys: n('wys') };
  dodaj({ nazwa: d.nazwa?.trim() || tl('Moje akwarium'), start: d.start || '', ...model, profil: d.profil || 'dorosle', ile: n('ile'), dlRyb: n('dlRyb') || null, oslona: d.oslona || 'otwarte', wystroj: d.wystroj || 'ozdobne', rosliny: false, pokarmy: [{ ...NOWE().pokarmy[0], g: null }], filtry: [], metoda: d.metoda || 'sol', mineral: d.metoda === 'sol' ? d.mineral || '' : '', ...(d.metoda === 'dom' ? { zapasy: { ro: true } } : {}),
    ...Object.fromEntries((['samkran', 'kran'].includes(d.metoda) ? ['kranEC', 'kranGH', 'kranKH', 'zwyklaL', 'zwyklaDni'] : ['zwyklaL', 'zwyklaDni']).filter(k => n(k) !== null).map(k => [k, n(k)])), kroki: true }, d.lok);
  const wyn = Object.fromEntries([...TESTY.map(t => t[0]), 'ec', 'temp'].filter(k => zTestem && n(k) !== null).map(k => [k, n(k)]));
  if (Object.keys(wyn).length) zapiszWpis({ aq: st.id, typ: 'pomiar', t: Date.now(), ...wyn });
  nowe = null; pam.set('dyskowce-nowe', null); location.hash = 'dzis'; info(tl('Zapisane.'));
}
// Karta „Co dalej”: tylko w akwariach założonych krokami, znika sama po ostatnim zadaniu
function rDalej(a, W, p, pr, kar, o) {
  const brakT = ['nh4', 'no2', 'no3', 'ph'].filter(k => !o[k]);
  const kroki = !a.kroki || a._wl ? [] : [
    [!brakT.length, tl`Zmierz ${(brakT.length ? brakT : ['nh4', 'no2', 'no3', 'ph']).map(k => NAZWY[k][0]).join(', ')}`, tl('Te testy mówią, czy woda jest bezpieczna dla ryb.'), `<button class="g" data-a="mierz" data-k="${brakT[0]}">${tl('Wpisz wyniki')}</button>`],
    [!pr.brak, tl('Ustal, z czego robisz wodę'), tl`Do przepisu brakuje: ${pr.brak}.`, `<a class="guz" href="#woda">${tl('Uzupełnij')}</a>`],
    [W.some(w => w.typ === 'podmiana'), tl('Podmień wodę i zapisz to'), tl`Na start ${p.l} l. Od zapisu policzę termin następnej podmiany.`, `<button class="g" data-a="dlg" data-typ="podmiana">${tl('Zapisz podmianę')}</button>`],
    [kar.g > 0, tl('Wpisz, czym karmisz'), tl('Z pokarmu powstają azotany, więc policzę, ile ich przybywa.'), `<button class="g" data-a="pokarm">${tl('Wpisz pokarm')}</button>`],
    [W.filter(w => S.jest(w.no3)).length > 1, tl('Zrób drugi test NO₃'), tl('Najlepiej 2–4 dni po pierwszym. Wtedy plan policzę z Twoich wyników, a nie z wartości startowych.'), `<button class="g" data-a="mierz" data-k="no3">${tl('Wpisz wynik')}</button>`],
  ], teraz = kroki.findIndex(k => !k[0]);
  $('#dalej').hidden = teraz < 0; if (teraz < 0) return;
  $('#dalej').innerHTML = tl`<div><div class="rzad" style="justify-content:space-between"><h2>Co dalej</h2><span class="maly2">Zrobione ${kroki.filter(k => k[0]).length} z ${kroki.length}</span></div>${p.zrodlo === 'start' ? `<p class="wniosek">${tl`Plan na start: ${p.l} l ${co(p.n)}`}</p>` : ''}<ol class="dalej">${kroki.map(([ok, t, opis, b], i) => `<li class="${ok ? 'ma' : i === teraz ? 'teraz' : ''}"><i aria-hidden="true">${ok ? '✓' : i + 1}</i><div><b>${t}</b>${ok ? `<span class="ukryte">${tl('zrobione')}</span>` : ''}${i === teraz ? `<p>${opis}</p>${b}` : ''}</div></li>`).join('')}</ol><button class="cichy" data-a="ukryj-dalej">Nie pokazuj tej listy</button></div>`;
}

// ── Formularze akwarium i wody (data-z = ścieżka pola) ─────
const wez = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
let zrF = null; // źródło pól: szkic otwartej części danych, a bez niego akwarium
const pole = (p, l, dop = '', pod = '') => { const id = 'z-' + p.replace(/\./g, '-'); return `<label for="${id}">${l}${dop ? ` <small>${dop}</small>` : ''}<input id="${id}" data-z="${p}" inputmode="decimal" value="${esc(S.jest(wez(zrF || z(), p)) ? Jezyk.pole(wez(zrF || z(), p)) : '')}" placeholder="${esc(pod)}"></label>`; };
const tekst = (p, l, typ = 'text') => `<label for="z-${p.replace(/\./g, '-')}">${l}<input id="z-${p.replace(/\./g, '-')}" data-z="${p}" data-t="t" type="${typ}" value="${esc(wez(zrF || z(), p))}" maxlength="200"></label>`;
const wybor = (p, l, opcje) => `<label for="z-${p.replace(/\./g, '-')}">${l}<select id="z-${p.replace(/\./g, '-')}" data-z="${p}" data-t="t">${opcje.map(([v, n]) => `<option value="${v}"${(wez(zrF || z(), p) ?? '') === v ? tl(' selected') : ''}>${n}</option>`).join('')}</select></label>`;
const ptak = (p, l) => `<label class="ptak"><input id="z-${p.replace(/\./g, '-')}" type="checkbox" data-z="${p}" data-t="b"${wez(zrF || z(), p) ? tl(' checked') : ''}>${l}</label>`;
const pary = (o, n = x => x.nazwa) => Object.entries(o).map(([k, v]) => [k, n(v)]);

function listaZb() {
  const sel = $('#zb'), gr = new Map(), opc = l => l.map(a => `<option value="${esc(a.id)}"${a.id === st.id ? tl(' selected') : ''}>${esc(a.nazwa)}</option>`).join(''), cudze = st.zb.some(a => a._wl);
  for (const a of [...st.zb].sort((x, y) => !!x._wl - !!y._wl)) { const k = kluczLok(a); gr.set(k, [...(gr.get(k) || []), a]); } // najpierw własne
  sel.innerHTML = (gr.size > 1 || cudze ? [...gr.values()].map(l => `<optgroup label="${cudze ? (l[0]._wl ? tl('Udostępnione mi: ') : tl('Moje: ')) : ''}${esc(gdzie(l[0]))}">${opc(l)}</optgroup>`).join('') : opc(st.zb)) + tl('<option value="+">+ Nowe akwarium</option>');
  $('#czyje').hidden = !z()?._wl; $('#czyje').innerHTML = z()?._wl ? tl`<b>Cudze akwarium.</b> ${esc(gdzie(z()))}` : '';
  sel.hidden = !st.zb.length; $('#nazwij').hidden = !z() || !!z()._wl;
}
function formularze() {
  listaZb();
  const a = z(); if (!a || podglad()) return;
  rFzb();
  const ileL = $('#ile-l')?.value || '', M = a.mineral, m = a.metoda, zr = m === 'odpad' ? 'odpad' : 'kran', c = S.cele(a).p.start;
  $('#przepis-we').innerHTML = tl`<h2>Przygotuj wodę</h2><div class="siatka" style="margin-top:18px"><label for="ile-l">Ile wody <small>l</small><input id="ile-l" inputmode="decimal" placeholder="z planu" value="${esc(ileL)}"></label>${wybor('metoda', tl('Z czego'), Object.entries(S.METODY))}${m === 'sol' ? wybor('mineral', tl('Sól mineralna'), [['', tl('Wybierz produkt')], ...pary(S.MINERALY)]) : ''}${m === 'sol' && M && !S.MINERALY[M]?.k ? pole('mk', tl('µS/cm na 1 g/l')) : ''}${m === 'sol' && M === 'inny' ? pole('mgh', tl('GH na 1 g/l')) + pole('mkh', tl('KH na 1 g/l')) : ''}${m === 'zwiazki' ? wybor('cacl2', tl('Chlorek wapnia'), [['', tl('Dwuwodny (·2H₂O)')], ['bezwodny', tl('Bezwodny')]]) : ''}</div>${m === 'dom' ? domWe(a) : tl('<p style="margin-top:18px"><button data-a="dom">Sprawdź, czy zrobisz wodę z tego, co masz w domu</button></p>')}`;
  $('#fwoda').innerHTML = tl`<div class="dwa"><fieldset style="margin:0"><legend>Woda, którą masz</legend><div class="siatka">${pole('roEC', tl('Przewodność RO'), 'µS/cm')}${m === 'dom' && a.zapasy?.kran ? '' : pole(zr + 'EC', `${zr === 'kran' ? tl('Kranówka') : tl('Odpad z RO')}`, 'µS/cm') + pole(zr + 'GH', 'GH') + pole(zr + 'KH', 'KH')}${pole(zr + 'NO3', m === 'dom' ? tl('NO₃ kranówki') : 'NO₃', 'mg/l')}${a.glony?.on || S.jest(a[zr + 'PO4']) ? pole(zr + 'PO4', m === 'dom' ? tl('PO₄ kranówki') : 'PO₄', 'mg/l') : ''}${pole('miernik', tl('Mnożnik ppm miernika'), '', '0,5')}</div>${ptak('chloramina', tl('W kranówce jest chloramina'))}
  <details class="pomoc"><summary>Skąd wziąć mnożnik miernika?</summary><div><p>Jest potrzebny tylko wtedy, gdy miernik pokazuje samo ppm. Aplikacja przelicza nim ppm na µS/cm. <b>Jeśli mierzysz w µS/cm, pomiń to pole.</b></p><p>Mnożnik znajdziesz w instrukcji miernika jako „TDS factor” lub „conversion factor”. Zwykle to 0,5, 0,64 albo 0,7. Jeśli miernik pokazuje obie jednostki, zmierz tę samą wodę i podziel ppm przez µS/cm.</p></div></details>
  <details class="pomoc"><summary>Co to jest chloramina i jak ją sprawdzić?</summary><div><p>To związek chloru z amoniakiem, którym część wodociągów dezynfekuje wodę. Przechodzi przez skrzela do krwi i utrudnia przenoszenie tlenu, więc ryby mogą się dusić. Odstanie wody jej skutecznie nie usuwa.</p><p><b>Jak sprawdzić:</b> zapytaj swoje wodociągi albo zbadaj kranówkę testem na chlor wolny i całkowity. Wyraźnie wyższy całkowity wskazuje na chloraminę.</p><p><b>Kiedy zaznaczyć:</b> gdy ją masz i dolewasz kranówki. Użyj wtedy uzdatniacza, który usuwa chloraminę i wiąże amoniak. Przy samym RO pole pomiń, ale regularnie wymieniaj wkład węglowy, bo to on ją zatrzymuje.</p></div></details></fieldset>
  <fieldset style="margin:0"><legend>Cele dla nowej wody</legend><p>Puste pole oznacza wartość z profilu „${S.cele(a).p.nazwa}”.</p><div class="siatka">${pole('cele.ec', tl('Przewodność'), 'µS/cm', f(c.ec, 0))}${pole('cele.gh', 'GH', '', f(c.gh))}${pole('cele.kh', 'KH', '', f(c.kh))}${pole('cele.no3', tl('Limit NO₃'), 'mg/l', f(S.cele(a).p.no3, 0))}${pole('cele.temp', tl('Temperatura'), '°C', '28,5')}</div>${S.cele(a).no3 < S.cele(a).no3Ryb ? tl`<p>„Ogranicz glony” jest włączone, więc plan celuje w NO₃ do ${f(S.cele(a).no3, 0)} mg/l.</p>` : ''}</fieldset></div>`;
  if (!st.edyt) { formPomiar(); if (szkic && !szkic.edyt) oddajSzkic(); } // zmiana domownika nie kasuje wpisywanego pomiaru
}
// ── Dane akwarium: podgląd, zmiany z datą i historia ────────
const FILTRY = { kubelek: tl('Kubełek'), sump: tl('Sump'), wew: tl('Wewnętrzny'), gabka: tl('Gąbkowy'), kaskada: tl('Kaskada') };
const zJ = (j, m = 1) => v => (S.jest(v) ? `${f(v, m)}${j ? ' ' + j : ''}` : ''), zListy = (l, n = x => x.nazwa) => v => (l[v] ? n(l[v]) : ''), tn = v => (v ? tl('tak') : tl('nie'));
const nazwaPok = p => S.POKARMY[p.typ]?.nazwa || '', porcja = p => (p.jak === 'krazek' ? tl`krążek ${f(p.d)} × ${f(p.h)} cm, sztuk: ${f(p.szt, 2)}` : p.jak === 'kostka' ? tl`kostka ${f(p.dl)} × ${f(p.szer)} × ${f(p.h)} cm, sztuk: ${f(p.szt, 2)}` : '');
const opisPok = l => (l || []).map(p => `${nazwaPok(p)}: ${f(S.gramy(p))} g${porcja(p) ? ` (${porcja(p)})` : ''}`).join('; ');
const LICZBY_F = { media: [tl('Wkłady'), 'l'], przeplyw: [tl('Przepływ z pudełka'), 'l/h'], zmierzony: [tl('Zmierzony przepływ'), 'l/h'] }, nazwaF = x => `${FILTRY[x.typ] || ''}${x.nazwa ? ' ' + x.nazwa : ''}`;
const opisF = l => (l || []).map(x => nazwaF(x) + Object.entries(LICZBY_F).filter(([k]) => S.jest(x[k])).map(([k, [n, j]]) => `, ${n.toLowerCase()} ${f(x[k])} ${j}`).join('')).join('; ');
const zlozone = (o, l) => Object.entries(l).filter(([k]) => o?.[k] !== undefined && o[k] !== null && o[k] !== '' && o[k] !== false).map(([k, [n, w]]) => (o[k] === true ? n : `${n} ${w(o[k])}`)).join(', ');
const CELE = { ec: [tl('Przewodność'), zJ('µS/cm', 0)], gh: ['GH', zJ('')], kh: ['KH', zJ('')], no3: [tl('Limit NO₃'), zJ('mg/l', 0)], temp: [tl('Temperatura'), zJ('°C')] };
const SWIATLO = { on: [tl('Ogranicz glony'), tn], godz: [tl('Światło, godzin dziennie:'), zJ('')], moc: [tl('Siła światła:'), zListy(S.MOC, x => x)], po4: [tl('Cel PO₄'), v => `${f(Number(v), 2)} mg/l`], slonce: [tl('Słońce z okna'), tn] };
// Nazwa i zapis każdej wartości, używane w podglądzie, historii i raporcie
const OPIS = {
  start: [tl('Data założenia'), v => (v ? new Date(v + 'T12:00').toLocaleDateString(Jezyk.lokale) : '')], model: [tl('Model akwarium'), v => Akwaria.znajdz(v)?.nazwa || ''], ksztalt: [tl('Kształt'), zListy(S.KSZTALTY, x => x[0])],
  dl: [tl('Długość'), zJ('cm')], szer: [tl('Szerokość'), zJ('cm')], wys: [tl('Wysokość'), zJ('cm')], poj: [tl('Pojemność brutto'), zJ('l')], netto: [tl('Woda netto'), zJ('l')], wystroj: [tl('Rodzaj'), zListy(S.WYSTROJE, x => x[0])], podloze: [tl('Podłoże (nazwa, grubość)'), v => v || ''],
  rosliny: [tl('Rośliny'), tn], drewno: [tl('Korzenie lub drewno'), tn], skaly: [tl('Skały'), tn], profil: [tl('Jakie dyskowce'), zListy(S.PROFILE)], ile: [tl('Liczba dyskowców'), zJ('', 0)], dlRyb: [tl('Średnica ryb'), zJ('cm')], inne: [tl('Pozostałe ryby'), v => v || ''],
  pokarmy: [tl('Pokarm na jeden dzień'), opisPok], filtry: [tl('Filtry'), opisF], prefiltr: [tl('Prefiltr przed kubełkiem'), tn], napow: [tl('Kamień napowietrzający'), tn], uv: [tl('Lampa UV'), tn], gabkaDni: [tl('Gąbka na wlocie co'), zJ(tl('dni'))], prefDni: [tl('Prefiltr co'), zJ(tl('dni'))], kubDni: [tl('Kubełek co'), zJ(tl('dni'))],
  glony: [tl('Światło i glony'), v => zlozone(v, SWIATLO)], oslona: [tl('Pokrywa'), zListy(S.OSLONY, x => x[0])], pokojT: [tl('Temperatura w pokoju'), zJ('°C')], pokojRH: [tl('Wilgotność w pokoju'), zJ('%')], zwyklaL: [tl('Dotychczasowa podmiana'), zJ('l')], zwyklaDni: [tl('Podmiana co ile'), zJ(tl('dni'))],
  metoda: [tl('Woda do podmian'), zListy(S.METODY, x => x)], mineral: [tl('Sól mineralna'), zListy(S.MINERALY)], mk: [tl('µS/cm na 1 g/l'), zJ('')], mgh: [tl('GH na 1 g/l'), zJ('')], mkh: [tl('KH na 1 g/l'), zJ('')], cacl2: [tl('Chlorek wapnia'), v => (v ? tl('Bezwodny') : tl('Dwuwodny (·2H₂O)'))], roEC: [tl('Przewodność RO'), zJ('µS/cm')],
  ...Object.fromEntries([['kran', tl('Kranówka')], ['odpad', tl('Odpad z RO')]].flatMap(([k, n]) => [['EC', 'µS/cm', 'µS/cm'], ['GH', 'GH', ''], ['KH', 'KH', ''], ['NO3', 'NO₃', 'mg/l'], ['PO4', 'PO₄', 'mg/l']].map(([q, o, j]) => [k + q, [`${n}, ${o === j ? tl('Przewodność').toLowerCase() : o}`, zJ(j, 2)]]))),
  chloramina: [tl('W kranówce jest chloramina'), tn], cele: [tl('Cele dla nowej wody'), v => zlozone(v, CELE)],
};
const war = (k, v) => OPIS[k][1](v) || tl('brak');
// Jedna zmiana słowami: co było i co jest
function opisDanej(k, byl, jest) {
  if (k === 'filtry' && byl?.length && byl.length === jest?.length && byl.every((x, i) => nazwaF(x) === nazwaF(jest[i]))) {
    const l = jest.flatMap((x, i) => Object.entries(LICZBY_F).filter(([q]) => (x[q] ?? null) !== (byl[i][q] ?? null)).map(([q, [n, j]]) => `${n}${jest.length > 1 ? ` (${nazwaF(x)})` : ''}: ${zJ('')(byl[i][q]) || tl('brak')} → ${zJ(j)(x[q]) || tl('brak')}`)); return l.join(' · ');
  }
  if (k === 'pokarmy' && byl?.length && byl.length === jest?.length && byl.every((x, i) => x.typ === jest[i].typ)) { const g = l => f(l.reduce((s, x) => s + S.gramy(x), 0)); if (g(byl) !== g(jest)) return tl`Pokarm dziennie: ${g(byl)} → ${g(jest)} g`; }
  return war(k, byl) === war(k, jest) ? '' : `${OPIS[k][0]}: ${war(k, byl)} → ${war(k, jest)}`;
}
function opisZmiany(a, w) {
  const l = S.zmiany(a), przed = { ...S.pierwotne(a)?.pola }; for (const q of l) { if (q.id === w.id) break; Object.assign(przed, q.pola); }
  return S.DANE.filter(k => k in w.pola).map(k => opisDanej(k, przed[k], w.pola[k])).filter(Boolean).join(' · ');
}
const zmianyWpisy = a => S.zmiany(a).map(w => ({ ...w, typ: 'zmiana', aq: a.id }));

const SEKCJE = [
  ['zbiornik', tl('Zbiornik'), ['start', 'model', 'dl', 'szer', 'wys', 'ksztalt', 'poj', 'netto', 'wystroj', 'podloze', 'rosliny', 'drewno', 'skaly'], a => tl`<label for="z-model" style="max-width:560px;margin-bottom:14px">Model akwarium<select id="z-model" data-z="model" data-t="t">${opcjeAkw(a.model)}</select></label><div class="siatka">${tekst('start', tl('Data założenia'), 'date')}${pole('dl', tl('Długość'), 'cm')}${pole('szer', tl('Szerokość'), 'cm')}${pole('wys', tl('Wysokość'), 'cm')}${wybor('ksztalt', tl('Kształt'), pary(S.KSZTALTY, x => x[0]))}${(a.ksztalt || 'prostokat') !== 'prostokat' ? pole('poj', tl('Pojemność brutto'), 'l', tl('oszacuję')) : ''}${pole('netto', tl('Woda netto'), 'l', tl('policzę sam'))}${wybor('wystroj', tl('Rodzaj'), pary(S.WYSTROJE, x => x[0]))}${tekst('podloze', tl('Podłoże (nazwa, grubość)'))}</div><div class="rzad" style="gap:4px 24px;margin-top:10px">${ptak('rosliny', tl('Rośliny'))}${ptak('drewno', tl('Korzenie lub drewno'))}${ptak('skaly', tl('Skały'))}</div>`, 'netto-op'],
  ['ryby', tl('Ryby'), ['profil', 'ile', 'dlRyb', 'inne'], a => tl`<div class="siatka">${wybor('profil', tl('Jakie dyskowce'), pary(S.PROFILE))}${pole('ile', tl('Liczba dyskowców'))}${pole('dlRyb', tl('Średnica ryb'), 'cm')}</div><div style="margin-top:14px">${tekst('inne', tl('Pozostałe ryby'))}</div>`],
  ['pokarm', tl('Pokarm na jeden dzień'), ['pokarmy'], a => tl`<p>Białko i azot policzę z rodzaju pokarmu.</p>${(a.pokarmy || []).map((p, i) => tl`<div class="wiersz">${wybor(`pokarmy.${i}.typ`, tl('Pokarm'), pary(S.POKARMY))}${p.typ === 'inny' ? pole(`pokarmy.${i}.proc`, tl('Białko'), '%') : ''}${wybor(`pokarmy.${i}.jak`, tl('Porcja'), [['g', tl('W gramach')], ['krazek', tl('Krążek')], ['kostka', tl('Kostka prostokątna')]])}${p.jak === 'kostka' ? pole(`pokarmy.${i}.dl`, tl('Długość'), 'cm') + pole(`pokarmy.${i}.szer`, tl('Szerokość'), 'cm') + pole(`pokarmy.${i}.h`, tl('Grubość'), 'cm') + pole(`pokarmy.${i}.szt`, tl('Sztuk dziennie')) : p.jak === 'krazek' ? pole(`pokarmy.${i}.d`, tl('Średnica'), 'cm') + pole(`pokarmy.${i}.h`, tl('Grubość'), 'cm') + pole(`pokarmy.${i}.szt`, tl('Sztuk dziennie')) : pole(`pokarmy.${i}.g`, tl('Gramów dziennie'))}<button class="maly" data-a="usun-el" data-l="pokarmy" data-i="${i}">Usuń</button></div>`).join('')}<button class="maly" data-a="dodaj-el" data-l="pokarmy">Dodaj pokarm</button>`, 'karm-op'],
  ['filtr', tl('Filtracja i napowietrzanie'), ['filtry', 'prefiltr', 'napow', 'uv', 'gabkaDni', 'prefDni', 'kubDni'], a => tl`${(a.filtry || []).map((p, i) => tl`<div class="wiersz">${wybor(`filtry.${i}.typ`, tl('Typ'), [['kubelek', tl('Kubełek')], ['sump', tl('Sump')], ['wew', tl('Wewnętrzny')], ['gabka', tl('Gąbkowy')], ['kaskada', tl('Kaskada')]])}${tekst(`filtry.${i}.nazwa`, tl('Model'))}${pole(`filtry.${i}.media`, tl('Wkłady'), 'l')}${pole(`filtry.${i}.przeplyw`, tl('Przepływ z pudełka'), 'l/h')}${pole(`filtry.${i}.zmierzony`, tl('Zmierzony'), 'l/h')}<button class="maly" data-a="usun-el" data-l="filtry" data-i="${i}">Usuń</button></div>`).join('')}<button class="maly" data-a="dodaj-el" data-l="filtry">Dodaj filtr</button><div class="rzad" style="gap:4px 24px;margin:12px 0">${ptak('prefiltr', tl('Prefiltr przed kubełkiem'))}${ptak('napow', tl('Kamień napowietrzający'))}${ptak('uv', tl('Lampa UV'))}</div><div class="siatka">${pole('gabkaDni', tl('Gąbka na wlocie co'), tl('dni'))}${pole('prefDni', tl('Prefiltr co'), tl('dni'))}${pole('kubDni', tl('Kubełek co'), tl('dni'))}</div>`, 'filtr-op'],
  ['glony', tl('Światło i glony'), ['glony'], a => tl`${ptak('glony.on', tl('<b>Ogranicz glony</b>'))}<p>${a.glony?.on ? tl`Włączone. Plan obniża cel NO₃ do ${S.GLONY.no3} mg/l i pilnuje PO₄, a zakładka Dziś podaje, co zrobić. Bezpieczeństwo ryb ma zawsze pierwszeństwo.` : tl('Włącz, jeśli bardzo zależy Ci na małej ilości glonów. Dostaniesz niższe cele i listę zadań. Możesz to w każdej chwili wyłączyć.')}</p><div class="siatka">${pole('glony.godz', tl('Światło'), tl('godzin dziennie'))}${wybor('glony.moc', tl('Siła światła'), Object.entries(S.MOC))}${a.glony?.on ? wybor('glony.po4', tl('Cel PO₄'), [['', '1 mg/l'], ['0.25', '0,25 mg/l']]) : ''}</div>${ptak('glony.slonce', tl('Na akwarium pada słońce z okna'))}`],
  ['pokrywa', tl('Pokrywa i pokój'), ['oslona', 'pokojT', 'pokojRH'], a => tl`<div class="siatka">${wybor('oslona', tl('Pokrywa'), pary(S.OSLONY, x => x[0]))}${pole('pokojT', tl('Temperatura w pokoju'), '°C')}${pole('pokojRH', tl('Wilgotność w pokoju'), '%')}</div>`],
  ['podmiany', tl('Dotychczasowe podmiany'), ['zwyklaL', 'zwyklaDni'], a => tl`<p>Posłużą do porównania z planem.</p><div class="siatka">${pole('zwyklaL', tl('Ile'), 'l')}${pole('zwyklaDni', tl('Co ile'), tl('dni'))}</div>`],
];
const szkicA = () => (st.szk?.aq === st.id ? st.szk.a : null);
function rFzb() {
  const b = z(), pierw = S.pierwotne(b)?.pola, sz = szkicA();
  const wiersz = k => { const v = OPIS[k][1](b[k]), p = pierw ? OPIS[k][1](pierw[k]) : v; if (!v && !p) return ''; const dop = [p !== v && tl`na początku: ${esc(p || tl('brak'))}`, k === 'dlRyb' && S.srednica(b, Date.now()) - b.dlRyb >= 0.3 && tl`dziś szacuję około ${f(S.srednica(b, Date.now()))} cm, bo ryby rosną`].filter(Boolean); return `<div><dt>${OPIS[k][0]}</dt><dd>${esc(v || tl('brak'))}${dop.map(x => `<small>${x}</small>`).join('')}</dd></div>`; };
  $('#fzb').innerHTML = tl`<div class="rzad" style="margin-bottom:28px"><button class="g" data-a="ryby">Przybyło lub ubyło ryb</button><button data-a="sprzet">Wymiana innego sprzętu</button>${b._wl ? '' : tl('<button data-a="stany">Przywróć wcześniejszy stan</button>')}</div>${SEKCJE.map(([id, n, klucze, form, op]) => {
    const otw = sz && st.szk.s === id, opis = op ? `<p class="maly2" id="${op}"></p>` : '';
    if (!otw) return tl`<fieldset id="f-${id}"><legend>${n}</legend>${klucze.map(wiersz).join('') ? `<dl class="dane">${klucze.map(wiersz).join('')}</dl>` : tl('<p>Nie podano.</p>')}${opis}<button data-a="akt" data-s="${id}" aria-label="Aktualizuj dane: ${n}">Aktualizuj dane</button></fieldset>`;
    zrF = sz; const tresc = form(sz); zrF = null;
    return tl`<fieldset id="f-${id}" class="otw"><legend>${n}</legend>${tresc}${opis}<div class="siatka" style="margin-top:20px"><label for="akt-t">Od kiedy <small>puste = teraz</small><input id="akt-t" type="datetime-local" max="${lokalna(Date.now())}" value="${esc(st.szk.t || '')}"></label><label for="akt-uw" style="grid-column:span 2">Uwagi<input id="akt-uw" maxlength="300" value="${esc(st.szk.uw || '')}"></label></div><p class="maly2">Poprzednie wartości zostaną w historii i dalej liczą się dla wcześniejszych dni.</p><div class="rzad"><button class="g" data-a="akt-ok">Zapisz jako nowe dane</button><button data-a="akt-nie">Anuluj</button></div></fieldset>`;
  }).join('')}
  <fieldset id="f-historia"><legend>Historia zmian</legend><ul class="hist">${zmianyWpisy(b).reverse().map(wierszWpisu).join('')}<li><span class="maly2">${esc(dataKr(S.pierwotne(b)?.t || b.utw || Date.now()))}</span><span>${tl('Dane pierwotne, zostają bez zmian.')}</span></li></ul>${pierw ? tl`<details class="pomoc"><summary>Pokaż dane pierwotne</summary><div><dl class="dane">${S.DANE.filter(k => OPIS[k][1](pierw[k])).map(k => `<div><dt>${OPIS[k][0]}</dt><dd>${esc(OPIS[k][1](pierw[k]))}</dd></div>`).join('')}</dl></div></details>` : ''}</fieldset>
  ${st.zrodlo === 'db' || window.claude ? '' : tl`<fieldset><legend>Kopia zapasowa</legend><p>${chmura ? tl('Dane są tylko w tej przeglądarce. Zaloguj się, żeby mieć je na każdym urządzeniu, albo zapisz') : tl('Dane są tylko w tej przeglądarce. Zapisz')} plik, żeby ich nie stracić albo przenieść je na inne urządzenie. Wczytanie dodaje akwaria z pliku, a te same wpisy zastępuje.</p><div class="rzad"><button data-a="kopia">Zapisz do pliku</button><button data-a="wczytaj">Wczytaj z pliku</button><input id="plik" type="file" accept="application/json,.json" aria-label="Plik z kopią" hidden></div></fieldset>`}
  ${b._wl ? '' : tl('<button data-a="usun-zb" class="maly">Usuń to akwarium</button>')}`;
}
function edytujSekcje(id) {
  if (st.szk?.aq === st.id && st.szk.s !== id && Object.keys(roznice()).length) { info(tl('Najpierw zapisz albo anuluj zmiany w otwartej części.')); id = st.szk.s; } else if (st.szk?.s !== id || st.szk.aq !== st.id) st.szk = { aq: st.id, s: id, a: structuredClone(z()), byl: structuredClone(z()) };
  rFzb(); rysuj(); $('#f-' + id).scrollIntoView(); $(`#f-${id} :is(input,select)`)?.focus({ preventScroll: true });
}
const roznice = () => Object.fromEntries(S.DANE.filter(k => uporz(st.szk.a[k] ?? null) !== uporz(st.szk.byl[k] ?? null)).map(k => [k, st.szk.a[k] ?? null]));
// Data zmiany: puste pole = teraz, przyszłość odpada, bo wartości mają być zmierzone
function chwila(v) { const t = v ? new Date(v).getTime() : Date.now(); if (t <= Date.now() + 6e4) return Math.min(t, Date.now()); info(tl('Data nie może być z przyszłości.')); return null; }
function zapiszSekcje() {
  const t = chwila($('#akt-t').value), uw = $('#akt-uw').value.trim(), pola = roznice(), id = st.szk.s; if (t === null) return $('#akt-t').focus();
  if (!Object.keys(pola).length && !uw) return info(tl('Nic się nie zmieniło. Popraw wartość albo dodaj uwagę.'));
  st.szk = null; zmien(pola, { t, uw }); formularze(); rysuj(); $('#f-' + id).scrollIntoView(); info(tl('Zapisane z datą. Plan przeliczony.'));
}
const poleKiedy = () => tl`<label for="d-t">Kiedy <small>puste = teraz</small><input id="d-t" name="t" type="datetime-local" max="${lokalna(Date.now())}"></label><label for="d-uw">Uwagi<input id="d-uw" name="uw" maxlength="300"></label>`;
function oknoRyby() {
  oknoHtml('ryby', tl('Przybyło lub ubyło ryb'), tl`<p style="margin:0">Teraz w danych: ${f(z().ile ?? 0, 0)} dyskowców.</p><label for="d-co">Co się stało<select id="d-co" name="co"><option value="plus">Przybyło</option><option value="minus">Ubyło</option></select></label><label for="d-ile">Ile dyskowców<input id="d-ile" name="ile" inputmode="numeric"></label><label for="d-sr">Średnica wszystkich ryb po zmianie <small>cm, w przybliżeniu, puste = bez zmian</small><input id="d-sr" name="sr" inputmode="decimal"></label>${poleKiedy()}<p class="maly2" style="margin:0">Jeśli zmienia się też porcja pokarmu, zaktualizuj ją osobno.</p>`, tl('Zapisz')); $('#d-ile').focus();
}
function oknoSprzet() {
  oknoHtml('sprzet', tl('Wymiana innego sprzętu'), tl`<p style="margin:0">Na przykład grzałka, lampa albo pompka. Filtr, pokrywę i światło zmieniaj w ich częściach, bo wpływają na obliczenia.</p>${poleKiedy()}`, tl('Zapisz')); $('#d-uw').focus();
}
function oknoZmiany() {
  oknoHtml('gotowe', tl('Co się zmieniło?'), `<div class="wyborZm">${[['akt', 'pokarm', tl('Pokarm')], ['ryby', '', tl('Przybyło lub ubyło ryb')], ['akt', 'ryby', tl('Ryby urosły')], ['akt', 'filtr', tl('Filtr albo jego przepływ')], ['akt', 'pokrywa', tl('Pokrywa i pokój')], ['akt', 'glony', tl('Światło')], ['sprzet', '', tl('Inny sprzęt')]].map(([a, s, n]) => `<button type="button" data-a="${a}" data-s="${s}">${n}</button>`).join('')}</div>`);
}
// Zmiana z innego urządzenia: formularz, w którym ktoś właśnie pisze, odświeży się po wyjściu z pola
const wFormularzu = e => !!e?.closest?.('#fzb,#fwoda,#przepis-we,#fpom');
const odswiezFormularze = () => { if (wFormularzu(document.activeElement)) st.stareForm = true; else { st.stareForm = false; formularze(); } };
document.addEventListener('focusout', () => setTimeout(() => { if (st.stareForm && !wFormularzu(document.activeElement)) odswiezFormularze(); }));
// „Co mam w domu”: pola wyboru składników i ocena rzeczy z kuchni
const KUCHNIA = [
  [tl('Soda oczyszczona'), 'tak', tl('Podnosi KH. Tylko wodorowęglan sodu, nie soda do prania ani kaustyczna.')],
  [tl('Sól gorzka'), 'tak', tl('To siarczan magnezu siedmiowodny, daje magnez do GH.')],
  [tl('Chlorek wapnia do serów'), 'tak', tl('Sypki, spożywczy. Daje wapń do GH.')],
  [tl('Woda mineralna'), 'tak', tl('Mieszana z RO daje GH i KH. Przepisz wartości z etykiety.')],
  [tl('Sól kuchenna'), 'nie', tl('Podnosi samą przewodność, nie daje GH ani KH.')],
  [tl('Proszek do pieczenia'), 'nie', tl('Oprócz sody ma kwaśne sole, często fosforany, i skrobię.')],
  [tl('Ocet i kwasek cytrynowy'), 'nie', tl('Zbijają KH i karmią bakterie, które zużywają tlen.')],
  [tl('Skorupki jaj'), 'nie', tl('Rozpuszczają się powoli i nie da się ich odmierzyć.')],
];
function domWe(a) {
  const q = a.zapasy || {}, gr = r => pary(S.SKLADNIKI, x => x).filter(([, x]) => x.rola === r).map(([k, x]) => ptak('zapasy.' + k, `<span>${x.nazwa} <small>${x.wzor}</small></span>`)).join('');
  return tl`<fieldset class="dom"><legend>Co masz w domu?</legend><p>Zaznacz wszystko, co masz. Od razu powiem, czy wystarczy.${wLok(a).length > 1 ? tl` Lista jest wspólna dla akwariów w lokalizacji „${esc(nazwaLok(a))}”.` : ''}</p>
  <h3>Woda</h3><div class="ptaki">${ptak('zapasy.ro', tl('Woda RO'))}${ptak('zapasy.kran', tl('Kranówka'))}${ptak('zapasy.butelka', tl('Woda mineralna z butelki'))}</div>
  ${q.butelka ? `<div class="siatka">${pole('zapasy.butCa', tl('Wapń'), 'mg/l')}${pole('zapasy.butMg', tl('Magnez'), 'mg/l')}${pole('zapasy.butHCO3', tl('Wodorowęglany'), 'mg/l')}</div>` : ''}
  ${q.kran ? `<div class="siatka">${pole('kranGH', tl('GH kranówki'))}${pole('kranKH', tl('KH kranówki'))}${pole('kranEC', tl('Przewodność'), 'µS/cm')}</div>` : ''}
  <h3>Wapń</h3><div class="ptaki">${gr('ca')}</div><h3>Magnez</h3><div class="ptaki">${gr('mg')}</div><h3>KH</h3><div class="ptaki">${gr('kh')}</div>
  <h3>Inne</h3><div class="ptaki">${ptak('zapasy.k2so4', tl('<span>Siarczan potasu <small>K₂SO₄</small></span>'))}</div>
  <details><summary>Co z kuchni się nada?</summary><div><ul class="kuchnia">${KUCHNIA.map(([n, t, o]) => `<li><b class="${t === 'nie' ? 'alarm' : 'dobrze'}">${t === 'nie' ? tl('Nie') : tl('Tak')}</b><span><b>${n}.</b> ${o}</span></li>`).join('')}</ul></div></details></fieldset>`;
}
const linkP = ([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`;
const ZAKUPY = {
  ro: [tl('Woda RO'), tl('Z filtra odwróconej osmozy albo ze sklepu akwarystycznego. Rozcieńcza zbyt twardą kranówkę.')],
  cacl2: [tl('Chlorek wapnia, spożywczy lub czysty'), tl('Daje wapń, czyli większość GH.')],
  mgso4: [tl('Siarczan magnezu, sól gorzka'), tl('Daje magnez. Kupisz w aptece.')],
  nahco3: [tl('Soda oczyszczona'), tl`Daje KH. Kupisz w każdym sklepie spożywczym. Zamiast niej może być ${linkP(Sponsorzy.P.aqualkal)}, który mocniej podnosi pH.`],
};
function domBrak(w) {
  if (w.pusto) return tl('<h3>Zaznacz, co masz</h3><p>Wybierz z listy wodę i składniki, a sprawdzę, czy da się z nich zrobić wodę dla Twoich ryb.</p>');
  return tl`<h3>Jeszcze się nie da</h3>${w.zakupy.length ? tl`<p>${w.zakupy.length === 1 ? tl('Brakuje jednej rzeczy') : tl('Do tego, co masz, dokup')}:</p><ul class="lista">${w.zakupy.map(k => `<li><b>${ZAKUPY[k][0]}.</b> ${ZAKUPY[k][1]}</li>`).join('')}</ul><p>Możesz też kupić gotową sól mineralną do RO i wybrać ją w polu „Z czego”.</p>` : tl('<p>Tych celów nie osiągnę domowymi składnikami. Sprawdź niżej, czy cele GH, KH i przewodności do siebie pasują.</p>')}${w.uwagi.map(u => `<p>${esc(u)}</p>`).join('')}${w.bezTestu ? tl`<p>Twardość zmierzysz testem kropelkowym, na przykład ${linkP(Sponsorzy.P.testGHKH)}. Często podaje ją też lokalny wodociąg.</p>` : ''}`;
}
const STRUKT = /^glony\.on$|^model$|^ksztalt$|typ$|jak$|metoda|mineral$|profil|nazwa$|^zapasy/;
document.addEventListener('change', e => {
  const el = e.target, p = el.dataset.z;
  if (el.id === 'plik' || el.id === 'plik-start') return void wczytajKopie(el);
  if (el.id === 'o-lok') { if (el.value === '+') { el.value = lokId(z()); oknoLok(true); } else zmienLok(el.value, lokalizacje().find(l => l.id === el.value).nazwa); return; }
  if (el.dataset.rola) return void zmienRole(el.dataset.rola, el.value);
  if (el.id === 'zb') { if (el.value === '+') { el.value = st.id; otworzNowe(); } else wybierz(el.value); return; }
  if (!p || !z() || podglad()) return;
  const v = el.dataset.t === 'b' ? el.checked : el.dataset.t === 't' ? el.value : liczba(el.value);
  if (!el.dataset.t && v === null && el.value.trim()) { info(tl('Wpisz liczbę, na przykład 28,5.')); el.value = ''; }
  const wSzkicu = !!el.closest('#fzb'); if (wSzkicu && !szkicA()) return;
  const kop = structuredClone(wSzkicu ? szkicA() : z()), cz = p.split('.'), ost = cz.pop(); let o = kop;
  for (const k of cz) o = o[k] ??= {};
  o[ost] = v; const g = p.split('.')[0], zmiany = { [g]: kop[g] };
  if (p === 'model') Object.assign(zmiany, zModelu(wSzkicu ? szkicA() : z(), v));
  else if (['dl', 'szer', 'wys', 'ksztalt', 'poj'].includes(p)) { // ręczna zmiana: to już nie jest gotowy model
    if (p !== 'poj' && S.jest(kop.poj) && (kop.model || (kop.ksztalt || 'prostokat') === 'prostokat')) zmiany.poj = null;
    if (kop.model) { zmiany.model = ''; $('#z-model').value = ''; }
    if (zmiany.poj === null && $('#z-poj')) $('#z-poj').value = '';
  }
  Object.assign(kop, zmiany);
  if (wSzkicu) { st.szk.a = kop; if (STRUKT.test(p)) { const id = el.id; rFzb(); document.getElementById(id)?.focus(); } return rysuj(); }
  zmien(zmiany, { auto: true });
  if (g === 'zapasy') for (const s of wLok(kop)) if (s.id !== kop.id) { zmienZb(s.id, { zapasy: { ...s.zapasy, [ost]: v } }); } // zapasy są wspólne dla lokalizacji
  if (p === 'metoda' && v === 'dom') wezZapasy();
  if (STRUKT.test(p)) { const id = el.id; formularze(); document.getElementById(id)?.focus(); }
  rysuj();
});
document.addEventListener('input', e => { if (st.szk && e.target.id === 'akt-t') st.szk.t = e.target.value; if (st.szk && e.target.id === 'akt-uw') st.szk.uw = e.target.value; if (e.target.id === 'ile-l') rPrzepis(); if (e.target.id === 'szukaj') rWiedza(); });

async function wczytajKopie(el) {
  let d; try { d = JSON.parse(await el.files[0].text()); } catch { d = null; }
  el.value = '';
  const idOk = q => q && typeof q === 'object' && typeof q.id === 'string';
  if (!Array.isArray(d?.zb) || !Array.isArray(d?.wp) || !d.zb.every(a => idOk(a) && Array.isArray(a.pokarmy) && Array.isArray(a.filtry)) || !d.wp.every(w => idOk(w) && S.jest(w.t))) return info(tl('To nie jest kopia z tej aplikacji.'));
  const dodajDo = (stare, nowe) => [...stare.filter(a => !nowe.some(b => b.id === a.id)), ...nowe];
  d.zb = dopasujLok(d.zb.map(S.czyste));
  for (const a of st.zb) { // akwaria, które plik zastąpi
    const n = d.zb.find(q => q.id === a.id), zb = {}, wpisy = Object.fromEntries(d.wp.filter(w => w.aq === a.id).map(w => [w.id, w])); if (!n && !Object.keys(wpisy).length) continue;
    if (n) { for (const k of ['nazwa', 'zapasy', ...S.DANE]) zb[k] = n[k] ?? null; for (const k of new Set([...Object.keys(a.hist || {}), ...Object.keys(n.hist || {})])) zb['hist.' + k] = n.hist?.[k] ?? null; }
    zapamietaj(a, 'kopia', C.obecne(a, st.wp, { zb, wp: wpisy }));
  }
  st.zb = dodajDo(st.zb, d.zb); st.wp = dodajDo(st.wp, d.wp); const ok = lokalnie(); location.hash = 'dzis';
  wybierz(d.zb[0]?.id ?? st.id); info(ok ? tl('Kopia wczytana.') : tl('Wczytane, ale przeglądarka blokuje zapis.'));
}

// ── Pomiar ──────────────────────────────────────────────────
function formPomiar(w = {}) {
  const v = k => esc(S.jest(w[k]) ? Jezyk.pole(w[k]) : ''), inp = (k, l, dop) => `<label for="p-${k}">${l} <small>${dop}</small><input id="p-${k}" name="${k}" inputmode="decimal" value="${v(k)}"></label>`;
  $('#pom-tyt').textContent = w.id ? tl('Popraw pomiar') : tl('Wpisz pomiar');
  $('#fpom').innerHTML = tl`<div class="siatka" style="margin-top:18px">${inp('temp', tl('Temperatura'), '°C')}${inp('ec', tl('Przewodność'), '')}<label for="p-jec">Jednostka<select id="p-jec" name="jec"><option value="us">µS/cm</option><option value="ppm">ppm (TDS)</option></select></label>${inp('ph', 'pH', '')}${inp('nh4', tl('NH₃/NH₄ (amoniak i amon)'), 'mg/l')}${inp('no2', tl('NO₂ (azotyny)'), 'mg/l')}${inp('no3', tl('NO₃ (azotany)'), 'mg/l')}<label for="p-jno3">Test podaje<select id="p-jno3" name="jno3"><option value="1">NO₃</option><option value="4.43">NO₃-N</option></select></label>${inp('kh', 'KH', '°dKH')}${inp('gh', 'GH', '°dGH')}${inp('cl', tl('Chlorki'), 'mg/l')}${inp('po4', tl('PO₄ (fosforany)'), 'mg/l')}</div><p class="maly2" style="margin-top:12px">${OPIS_NH}</p>
  ${z()?.glony?.on || S.jest(w.glony) ? tl`<h3 style="margin:26px 0 12px">Glony</h3><div class="siatka"><label for="p-glony">Ile ich jest<select id="p-glony" name="glony"><option value="">Nie oceniam</option>${S.OCENY.map((n, i) => `<option value="${i}"${w.glony === i ? tl(' selected') : ''}>${i}, ${n}</option>`).join('')}</select></label><label for="p-rodzaj">Jakie przeważają<select id="p-rodzaj" name="rodzaj"><option value="">Nie wiem</option>${Object.entries(S.RODZAJE).map(([k, v]) => `<option value="${k}"${w.rodzaj === k ? tl(' selected') : ''}>${v[0]}</option>`).join('')}</select></label></div>` : ''}
  <h3 style="margin:26px 0 12px">Ubytek wody</h3><div class="siatka"><label for="p-ub">Ubyło<input id="p-ub" name="ub" inputmode="decimal" value="${v('parow')}"></label><label for="p-jub">Jednostka<select id="p-jub" name="jub"><option value="l">litrów</option><option value="cm">cm poziomu</option></select></label><label for="p-ubd">W ciągu <small>dni</small><input id="p-ubd" name="ubd" inputmode="decimal" value="1"></label></div>
  <div class="siatka" style="margin-top:22px"><label for="p-t">Kiedy <small>puste = teraz</small><input id="p-t" name="t" type="datetime-local" value="${w.t ? lokalna(w.t) : ''}"></label><label for="p-uw" style="grid-column:span 2">Uwagi<input id="p-uw" name="uw" maxlength="300" value="${esc(w.uw)}"></label></div>
  <div class="rzad" style="margin-top:20px"><button class="g">${w.id ? tl('Zapisz poprawkę') : tl('Zapisz pomiar')}</button>${w.id ? tl('<button type="button" data-a="anuluj">Anuluj</button>') : ''}</div>`;
}
$('#fpom').addEventListener('submit', async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), w = { aq: st.id, typ: 'pomiar', t: d.t ? new Date(d.t).getTime() : Date.now() };
  for (const k of S.POLA) { if (!d[k]?.trim()) continue; const n = liczba(d[k]); if (n === null) { info(tl`${NAZWY[k][0]}: wpisz liczbę.`); $('#p-' + k).focus(); return; } w[k] = n; }
  if (w.ph > 14) { info(tl('pH musi być między 0 a 14.')); return $('#p-ph').focus(); }
  if (w.temp > 45) { info(tl('Sprawdź temperaturę.')); return $('#p-temp').focus(); }
  if (w.ec && d.jec === 'ppm') w.ec = Math.round(w.ec / (z().miernik || 0.5));
  if (w.no3) w.no3 = Math.round(w.no3 * Number(d.jno3) * 10) / 10;
  const ub = liczba(d.ub), dni = liczba(d.ubd) || 1;
  if (ub !== null) { w.parow = Math.round(((d.jub === 'cm' ? (ub * S.powierzchnia(z())) / 1000 : ub) / dni) * 100) / 100; w.oslona = st.edyt?.oslona || z().oslona; }
  if (d.glony) { w.glony = Number(d.glony); if (w.glony && d.rodzaj) w.rodzaj = d.rodzaj; }
  if (d.uw.trim()) w.uw = d.uw.trim();
  if (!S.POLA.some(k => k in w) && !('glony' in w) && !('parow' in w) && !w.uw) return info(tl('Wpisz co najmniej jeden wynik.'));
  if (st.edyt) w.id = st.edyt.id;
  const kopia = st.edyt; st.edyt = null; formPomiar(); szkic = null;
  if (await zapiszWpis(w)) { info(tl('Pomiar zapisany. Plan przeliczony.')); location.hash = 'dzis'; } else { st.edyt = kopia; formPomiar(w); }
});

// ── Okno podmiany, dolewki i serwisu ───────────────────────
const SERWIS = { gabka: tl('Gąbka na wlocie'), prefiltr: tl('Prefiltr'), kubelek: tl('Kubełek'), dno: tl('Resztki z dna i stare liście'), inne: tl('Inne') };
let dlgW = null;
function okno(typ, w = {}) {
  dlgW = { typ, id: w.id }; const p = S.plan(z(), wp(), Date.now()), par = S.parowanie(z(), wp()).l;
  const T = { podmiana: tl('Podmiana wody'), dolewka: tl('Dolewka'), serwis: tl('Czyszczenie') }[typ], n = v => esc(S.jest(v) ? Jezyk.pole(v) : '');
  const inni = typ === 'podmiana' && !w.id && wp().filter(q => q.typ === typ && Date.now() - q.t < D / 2 && Date.now() >= q.t && autor(q) && autor(q) !== tl('Ty')).sort((a, b) => b.t - a.t)[0];
  $('#fdlg').innerHTML = tl`<h2 id="dlg-t">${T}</h2>${z()._wl ? tl`<p style="margin:0">Akwarium <b>${esc(z().nazwa)}</b>, ${esc(gdzie(z()))}</p>` : ''}${inni ? tl`<p class="uwaga" style="margin:0"><b>${esc(autor(inni))}: podmiana ${f(inni.l)} l już zapisana</b>, ${esc(dataKr(inni.t))}. Dodaj wpis tylko wtedy, gdy to kolejna podmiana.</p>` : ''}${typ === 'serwis' ? `<label for="d-co">${tl('Co')}<select id="d-co" name="co">${Object.entries(SERWIS).map(([k, v]) => `<option value="${k}"${w.co === k ? tl(' selected') : ''}>${v}</option>`).join('')}</select></label>` : `<label for="d-l">${tl('Ile')} <small>l</small><input id="d-l" name="l" inputmode="decimal" value="${n(w.l ?? (typ === 'podmiana' ? p.l : Math.round(par * 10) / 10))}"></label>`}${typ === 'podmiana' ? tl`<label for="d-po">Przewodność w akwarium po podmianie <small>µS/cm, jeśli zmierzona</small><input id="d-po" name="ec" inputmode="decimal" value="${n(w.ec)}"></label><label for="d-ec">Przewodność nowej wody przed wlaniem <small>µS/cm, jeśli zmierzona</small><input id="d-ec" name="ecW" inputmode="decimal" value="${n(w.ecW)}"></label>` : ''}<label for="d-t">Kiedy <small>puste = teraz</small><input id="d-t" name="t" type="datetime-local" value="${w.t ? lokalna(w.t) : ''}"></label><label for="d-uw">Uwagi<input id="d-uw" name="uw" maxlength="300" value="${esc(w.uw)}"></label><p id="d-blad" class="alarm" role="alert"></p><div class="rzad"><button class="g" value="ok">Zapisz</button><button type="button" data-a="zamknij">Anuluj</button></div>`;
  $('#dlg').showModal();
}
$('#fdlg').addEventListener('submit', async e => {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
  if (OKNA[dlgW.typ]) return OKNA[dlgW.typ](d);
  if (dlgW.typ === 'nazwa') {
    const nazwa = d.nazwa.trim(); if (!nazwa) { info(tl('Wpisz nazwę akwarium.')); return $('#d-nazwa').focus(); }
    $('#dlg').close(); return zmienNazwe(nazwa);
  }
  const w = { aq: st.id, typ: dlgW.typ, t: d.t ? new Date(d.t).getTime() : Date.now() };
  if (w.typ === 'serwis') w.co = d.co; else { w.l = liczba(d.l); if (!w.l) { info(tl('Wpisz liczbę litrów.')); return $('#d-l').focus(); } if (w.l > S.litry(z())) { info(tl('To więcej niż cała woda w akwarium.')); return $('#d-l').focus(); } }
  for (const k of ['ec', 'ecW']) if (d[k] && liczba(d[k]) !== null) w[k] = liczba(d[k]);
  if (w.typ === 'podmiana' && S.jest(w.ecW) && !S.jest(w.ec) && !dlgW.pytane) { // wynik z akwarium wpisany w pole nowej wody
    const ec = S.ostatnie(wp().filter(q => q.id !== dlgW.id && q.t <= w.t)).ec?.v;
    if (ec && w.ecW > 0.8 * ec) { dlgW.pytane = true; info(tl('To wygląda na wynik z akwarium. Jeśli tak, wpisz go w polu „po podmianie”. Jeśli nie, zapisz jeszcze raz.')); return $('#d-po').focus(); }
  }
  if (d.uw.trim()) w.uw = d.uw.trim(); if (dlgW.id) w.id = dlgW.id;
  $('#dlg').close(); if (await zapiszWpis(w)) { info(tl('Zapisane.')); if (w.typ === 'podmiana' && !w.id && ostWidok === 'dzis') { const e = $('#gora .zbiornik'); e.classList.add('wymiana'); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
});

// ── Rysunek akwarium ────────────────────────────────────────
const rysunek = (a, p) => G.akwarium(a, p, { opis: tl`Akwarium ${f(p.V, 0)} l, zaznaczone ${p.l} l do podmiany`, etykieta: tl`${p.l} l do podmiany`, podpis: tl`${f(a.dl, 0)} × ${f(a.szer, 0)} × ${f(a.wys, 0)} cm, ${f(p.V, 0)} l wody netto` });

// ── Wykresy ─────────────────────────────────────────────────
const wykresy = new Map(), roW = new ResizeObserver(l => l.forEach(e => wykresy.get(e.target)?.()));
// Okrągłe liczby na osi: krok 1, 2, 2,5 albo 5 razy potęga dziesięciu
function podzialka(a, b, ile) {
  const zgr = (b - a || Math.max(1, b * 0.2)) / ile, p = 10 ** Math.floor(Math.log10(zgr)), krok = p * [1, 2, 2.5, 5, 10].find(k => k * p >= zgr * 0.999), od = Math.max(0, Math.floor(a / krok + 1e-9)), do_ = Math.max(od + 1, Math.ceil(b / krok - 1e-9));
  return { osY: Array.from({ length: do_ - od + 1 }, (_, i) => (od + i) * krok), miejsca: [0, 1, 2].find(m => Math.abs(krok * 10 ** m - Math.round(krok * 10 ** m)) < 1e-9) ?? 2 };
}
function wykres(svg, { serie, pasmo, linia, osX, xs: naOsi, jedn, m = 0 }) {
  const rys = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const pk = serie.flatMap(s => s.p), xs = pk.map(p => p[0]), ys = pk.map(p => p[1]).concat(pasmo || [], linia ? [linia[0]] : []);
    const { osY, miejsca } = podzialka(Math.min(...ys), Math.max(...ys), H > 200 ? 4 : 3), a = osY[0], b = osY.at(-1);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), L = 48, R = 12, T = jedn ? 30 : 14, B = 26, X = v => (x1 === x0 ? (L + W - R) / 2 : L + ((v - x0) / (x1 - x0)) * (W - L - R)), Y = v => H - B - ((v - a) / (b - a)) * (H - B - T);
    // Podpis pasa tam, gdzie nie wchodzi na linię: przy lewej albo prawej krawędzi, w środku, u góry albo na dole pasa
    const pas = pasmo && [Y(pasmo[1]), Y(pasmo[0])], luz = (y, lewo) => Math.min(...pk.filter(p => (lewo ? X(p[0]) < L + 125 : X(p[0]) > W - R - 125)).map(p => Math.abs(Y(p[1]) - y)), 99);
    const podpis = pasmo && [(pas[0] + pas[1]) / 2, pas[0] + 13, pas[1] - 13].flatMap(y => [true, false].map(lewo => ({ y, lewo, luz: Math.min(24, luz(y, lewo)) }))).reduce((n, q) => (q.luz > n.luz ? q : n));
    const os = naOsi || (x1 > x0 ? [x0, x1] : [x0]);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = (pasmo ? `<rect x="${L}" width="${W - L - R}" y="${Y(pasmo[1])}" height="${Math.max(2, Y(pasmo[0]) - Y(pasmo[1]))}" fill="var(--ok)" opacity=".18"/>` : '') + (jedn ? `<text x="${L - 7}" y="13" text-anchor="end">${esc(jedn)}</text>` : '') + osY.map(v => `<path d="M${L} ${Y(v)}H${W - R}" stroke="var(--linia)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${f(v, miejsca)}</text>`).join('') + (linia ? `<path d="M${L} ${Y(linia[0])}H${W - R}" stroke="var(--akc)" stroke-dasharray="5 5"/><text x="${W - R}" y="${Y(linia[0]) - 6}" text-anchor="end">${esc(linia[1])}</text>` : '') +
      serie.map(s => { const l = s.p.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L'); return `${s.kr || s.p.length < 2 ? '' : `<path d="M${l}L${X(s.p.at(-1)[0]).toFixed(1)} ${H - B}L${X(s.p[0][0]).toFixed(1)} ${H - B}Z" fill="${s.k}" opacity=".1"/>`}<path d="M${l}" fill="none" stroke="${s.k}" stroke-width="3" stroke-linejoin="round" ${s.kr ? 'stroke-dasharray="3 6" stroke-linecap="round"' : 'class="linia" pathLength="1" stroke-linecap="round"'}/>${s.kropki ? s.p.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" fill="${s.k}"><title>${esc(dataKr(p[0]))}: ${f(p[1], m)}</title></circle>`).join('') : ''}`; }).join('') +
      (pasmo ? `<text class="cel" x="${podpis.lewo ? L + 8 : W - R - 8}" y="${podpis.y + 5}" text-anchor="${podpis.lewo ? 'start' : 'end'}">${tl('cel')} ${f(pasmo[0], m)}–${f(pasmo[1], m)}</text>` : '') +
      os.map((x, i) => `<text x="${X(x)}" y="${H - 6}" text-anchor="${os.length > 1 && !i ? 'start' : i && i === os.length - 1 ? 'end' : 'middle'}">${esc(osX(x))}</text>`).join('');
  };
  wykresy.set(svg, rys); roW.observe(svg); rys();
}

// ── Lokalizacje i osoby ─────────────────────────────────────
// Lokalizacja to pola lok i lokN w akwarium. Akwarium bez nich (z wersji 1.x) należy do lokalizacji „Dom”.
const lokId = a => a.lok || 'dom', kluczLok = a => `${a._wl || ''}|${lokId(a)}`, wLok = a => st.zb.filter(q => kluczLok(q) === kluczLok(a));
const nazwaLok = a => wLok(a).find(q => q.lokN)?.lokN || a.lokN || tl('Dom');
// Imię i e-mail właściciela, bo dwie osoby mogą mieć to samo imię i tak samo nazwaną lokalizację
const wlasciciel = a => a._wlN + (a._wlM ? ` (${a._wlM})` : ''), gdzie = a => nazwaLok(a) + (a._wl ? ` · ${wlasciciel(a)}` : '');
const lokalizacje = () => [...new Set(st.zb.filter(a => !a._wl).map(lokId))].map(id => { const akw = st.zb.filter(a => !a._wl && lokId(a) === id); return { id, nazwa: nazwaLok(akw[0]), akw }; });
// Nazwy lokalizacji jednego właściciela nie mogą się powtarzać, także z inną wielkością liter lub odstępami
const czystaNazwa = n => n.trim().replace(/\s+/g, ' '), tenSam = (a, b) => czystaNazwa(a).toLowerCase() === czystaNazwa(b).toLowerCase();
const zajeta = (n, poza) => lokalizacje().find(l => l.id !== poza && tenSam(l.nazwa, n));
// Akwaria z pliku lub sprzed logowania trafiają do istniejącej lokalizacji o tej samej nazwie
function dopasujLok(nowe) {
  const nazwa = a => nowe.find(q => lokId(q) === lokId(a) && q.lokN)?.lokN || tl('Dom'), l = lokalizacje();
  return nowe.map(a => { const t = l.find(q => q.id === lokId(a)) || l.find(q => tenSam(q.nazwa, nazwa(a))); return t && (t.id !== lokId(a) || t.nazwa !== nazwa(a)) ? { ...a, lok: t.id, lokN: t.nazwa } : a; });
}
const opcjeLok = w => lokalizacje().map(l => `<option value="${esc(l.id)}"${l.id === w ? tl(' selected') : ''}>${esc(l.nazwa)}</option>`).join('');
const ROLE = { edycja: tl('Edycja'), podglad: tl('Podgląd raportu') };
const osobyLok = id => st.osoby.filter(o => o.lok?.[id]);
// Kto dodał wpis. Pusto, gdy akwarium prowadzi jedna osoba.
function autor(w) {
  const a = st.zb.find(q => q.id === w.aq); if (!a || !konto) return '';
  if (!a._wl && !w.ktoN && !osobyLok(lokId(a)).length) return '';
  return (w.kto || a._wl || konto.uid) === konto.uid ? tl('Ty') : w.ktoN || (a._wl ? a._wlN : tl('Domownik'));
}
function wezZapasy() { // akwarium bez własnej listy bierze ją z lokalizacji
  const a = z(), s = !a.zapasy && wLok(a).find(q => q.zapasy); if (!s) return;
  zmienZb(a.id, { zapasy: structuredClone(s.zapasy) });
}
function zmienLok(lok, lokN) {
  st.zb = st.zb.map(a => (a.id === st.id ? { ...a, lok, lokN } : a)); zapiszPola(st.id, { lok, lokN }); listaZb(); rysuj(); uzgodnij();
  info(osobyLok(lok).length ? tl`Osoby z lokalizacji „${lokN}” widzą teraz to akwarium.` : tl('Zapisane.'));
}
let osobyHtml = '';
// Pasek na ekranie Dziś: gdzie jest akwarium, kto ma dostęp i zapraszanie
function rMiejsce() {
  const a = z(); $('#miejsce').hidden = !!a._wl; if (a._wl) return;
  const os = osobyLok(lokId(a));
  const kto = !konto ? tl('Tylko w tej przeglądarce') : os.length ? tl`Dostęp: Ty, ${os.map(o => esc(o.nazwa)).join(', ')}` : tl('Dostęp masz tylko Ty');
  $('#miejsce .rzad').innerHTML = tl`<a href="#akwarium">Lokalizacja: <b>${esc(nazwaLok(a))}</b><small>${kto}</small></a>${konto && !st.brakRegul ? tl('<button class="maly" data-a="zapros">Zaproś osobę</button>') : ''}`;
}
function rOsoby() {
  const a = z(), l = lokId(a), os = a._wl ? [] : osobyLok(l), kody = a._wl ? [] : st.kody.filter(k => k.lok === l && !k.uzyl && k.do > Date.now());
  const html = tl`<h2>Lokalizacja i osoby</h2>${a._wl ? tl`<p>To akwarium jest w lokalizacji „${esc(nazwaLok(a))}”. Właściciel: ${esc(wlasciciel(a))}. ${a._rola === 'edycja' ? tl('Możesz wpisywać pomiary i podmiany oraz zmieniać ustawienia. Nazwę i lokalizację zmienia tylko właściciel, on też zaprasza osoby i usuwa akwaria.') : ''}</p><button class="maly" data-a="opusc">Zrezygnuj z dostępu</button>`
    : tl`<p>Miejsce z akwariami, na przykład dom albo biuro. Zaproszone osoby widzą wszystkie jego akwaria.</p><div class="rzad" style="align-items:end"><label for="o-lok" style="flex:0 1 300px">To akwarium jest w<select id="o-lok">${opcjeLok(l)}<option value="+">+ Nowa lokalizacja</option></select></label><button data-a="lok-nazwa">Zmień nazwę lokalizacji</button></div>
    <h3 style="margin-top:20px">Kto ma dostęp do „${esc(nazwaLok(a))}”</h3>${!konto ? `<p>${chmura ? tl('Zaloguj się, żeby zaprosić domowników. Każdy używa własnego konta.') : tl('Zapraszanie działa po zalogowaniu.')}</p>${chmura ? tl('<button class="g" data-a="zaloguj">Zaloguj się</button>') : ''}` : st.brakRegul ? tl('<p>Udostępnianie nie jest jeszcze włączone w bazie. Twoje akwaria działają normalnie.</p>')
    : tl`<div class="rzad" style="margin-top:12px"><button class="g" data-a="zapros">Zaproś osobę</button><button data-a="kod">Mam kod od kogoś</button></div><ul class="osoby"><li><span><b>Ty</b><small>${esc(konto.nazwa)}</small></span><span>Właściciel</span></li>${os.map(o => tl`<li><span><b>${esc(o.nazwa)}</b><small>${esc(o.mail)}</small></span><span class="rzad"><select data-rola="${esc(o.id)}" aria-label="Uprawnienia: ${esc(o.nazwa)}">${Object.entries(ROLE).map(([k, n]) => `<option value="${k}"${o.lok[l] === k ? tl(' selected') : ''}>${n}</option>`).join('')}</select><button class="maly" data-a="usun-osobe" data-id="${esc(o.id)}">Odbierz dostęp</button></span></li>`).join('')}${kody.map(k => tl`<li><span><b>Kod ${ladnyKod(k.kod)}</b><small>${ROLE[k.rola]}, czeka na użycie, ważny do ${esc(dataKr(k.do))}</small></span><span class="rzad"><button class="maly" data-a="kopiuj" data-tekst="${esc(zacheta(k.kod))}">Kopiuj</button><button class="maly" data-a="usun-kod" data-kod="${esc(k.kod)}">Unieważnij</button></span></li>`).join('')}</ul>`}`}
    <p style="margin-top:18px"><a href="#raport">Zobacz raport stanu</a>, który aplikacja pokazuje osobie z podglądem.</p>`;
  if (html !== osobyHtml) { osobyHtml = html; const f0 = document.activeElement?.id; $('#osoby').innerHTML = html; if (f0 === 'o-lok') $('#o-lok')?.focus(); }
}
const ladnyKod = k => `${k.slice(0, 4)}-${k.slice(4)}`;
const zacheta = k => tl`Zapraszam Cię do mojego akwarium w aplikacji Woda dla dyskowców. Wejdź na ${location.origin + location.pathname}, zaloguj się na swoje konto, wybierz „Mam kod zaproszenia” i wpisz ${ladnyKod(k)}. Kod działa raz i jest ważny 7 dni.`;
const oknoHtml = (typ, tytul, tresc, guzik) => { dlgW = { typ }; $('#fdlg').innerHTML = `<h2 id="dlg-t">${tytul}</h2>${tresc}<p id="d-blad" class="alarm" role="alert"></p><div class="rzad">${guzik ? `<button class="g" id="d-ok" value="ok">${guzik}</button>` : ''}<button type="button" data-a="zamknij">${guzik ? tl('Anuluj') : tl('Zamknij')}</button></div>`; if (!$('#dlg').open) $('#dlg').showModal(); };
function oknoLok(nowa) {
  oknoHtml(nowa ? 'lokNowa' : 'lokNazwa', nowa ? tl('Nowa lokalizacja') : tl('Nazwa lokalizacji'), tl`<label for="d-lokn">Nazwa<input id="d-lokn" name="lokN" maxlength="40" placeholder="np. Dom, Biuro" value="${nowa ? '' : esc(nazwaLok(z()))}"></label>${nowa ? tl`<p style="margin:0">Akwarium „${esc(z().nazwa)}” trafi do nowej lokalizacji.${osobyLok(lokId(z())).length ? tl(' Osoby z obecnej stracą do niego dostęp.') : ''}</p>` : ''}`, tl('Zapisz')); $('#d-lokn').select();
}
const mojeImie = () => pam.get('dyskowce-imie') || st.osoby[0]?.wlN || konto?.imie || '';
const poleImie = () => tl`<label for="d-imie">Twoje imię<input id="d-imie" name="imie" maxlength="40" autocomplete="given-name" value="${esc(mojeImie())}"></label>`;
function oknoZapros() {
  oknoHtml('zapros', tl('Zaproś osobę'), tl`<p style="margin:0">Dostęp obejmie wszystkie akwaria w lokalizacji „${esc(nazwaLok(z()))}”: ${wLok(z()).map(a => esc(a.nazwa)).join(', ')}.</p><label for="d-rola">Co może robić<select id="d-rola" name="rola"><option value="edycja">Edycja: wpisuje pomiary i podmiany, zmienia ustawienia</option><option value="podglad">Podgląd: nie zmienia nic, ale widzi dane i dziennik</option></select></label>${poleImie()}${konto.mail ? tl`<p class="maly2" style="margin:0">Ta osoba zobaczy Twoje imię i adres ${esc(konto.mail)}, żeby nie pomylić Twoich akwariów z innymi.</p>` : ''}`, tl('Utwórz kod'));
}
function oknoKod() {
  if (!chmura) return info(tl('Dołączanie wymaga internetu. Odśwież stronę i spróbuj ponownie.'));
  if (!konto) { pam.set('dyskowce-dolacz', true); oknoKonta('wejdz'); $('#k-blad').textContent = tl('Najpierw zaloguj się albo załóż konto. Potem wpiszesz kod.'); return; }
  pam.set('dyskowce-dolacz', false);
  oknoHtml('kod', tl('Mam kod zaproszenia'), tl`<label for="d-kod">Kod<input id="d-kod" name="kod" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="np. ABCD-2345"></label>${poleImie()}<p class="maly2" style="margin:0">Właściciel akwarium zobaczy Twoje imię i adres e-mail.</p>`, tl('Dołącz')); $('#d-kod').focus();
}
const BLEDY_KODU = { brak: tl('Nie ma takiego kodu. Sprawdź, czy jest dobrze przepisany.'), wlasny: tl('To Twój własny kod. Podaj go osobie, którą zapraszasz.'), zuzyty: tl('Ten kod został już użyty. Poproś o nowy.'), stary: tl('Ten kod stracił ważność. Poproś o nowy.'), mam: tl('Masz już dostęp do tej lokalizacji. Uprawnienia zmienia jej właściciel.') };
const OKNA = {
  lokNowa(d) { if (z()._wl) return; const n = czystaNazwa(d.lokN), jest = zajeta(n); if (!n) return info(tl('Wpisz nazwę lokalizacji.')); if (jest) return info(tl`Masz już lokalizację „${jest.nazwa}”. Wpisz inną nazwę albo wybierz ją z listy.`); $('#dlg').close(); zmienLok(nowyId(), n); },
  lokNazwa(d) {
    if (z()._wl) return; const lokN = czystaNazwa(d.lokN), lok = lokId(z()), jest = zajeta(lokN, lok); if (!lokN) return info(tl('Wpisz nazwę lokalizacji.')); if (jest) return info(tl`Masz już lokalizację „${jest.nazwa}”. Wpisz inną nazwę.`);
    $('#dlg').close(); for (const a of wLok(z())) zapiszPola(a.id, { lok, lokN }); st.zb = st.zb.map(a => (!a._wl && lokId(a) === lok ? { ...a, lok, lokN } : a)); listaZb(); rysuj();
  },
  async zapros(d) {
    const wlN = d.imie.trim(), a = z(), akw = wLok(a).map(q => q.id); if (!wlN) { info(tl('Wpisz swoje imię, zobaczy je zaproszona osoba.')); return $('#d-imie').focus(); }
    pam.set('dyskowce-imie', wlN); $('#d-ok').disabled = true;
    try {
      const kod = await chmura.zapros({ wlN, ...(konto.mail ? { wlMail: konto.mail } : {}), lok: lokId(a), lokN: nazwaLok(a), rola: d.rola, akw, edy: d.rola === 'edycja' ? akw : [] });
      oknoHtml('gotowe', tl('Kod zaproszenia'), tl`<p class="kod">${ladnyKod(kod)}</p><p style="margin:0">Przekaż go tej osobie. Po zalogowaniu na swoje konto wybierze „Mam kod zaproszenia” i go wpisze. Kod działa raz i jest ważny 7 dni.</p><button type="button" data-a="kopiuj" data-tekst="${esc(zacheta(kod))}">Kopiuj wiadomość z kodem</button>`);
    } catch (e) { info(e?.code === 'permission-denied' ? tl('Udostępnianie nie jest jeszcze włączone w bazie.') : tl('Nie udało się. Sprawdź internet i spróbuj ponownie.')); if ($('#d-ok')) $('#d-ok').disabled = false; }
  },
  async kod(d) {
    const kod = d.kod.toUpperCase().replace(/[^A-Z0-9]/g, ''), imie = d.imie.trim(); if (kod.length !== 8) { info(tl('Kod ma 8 znaków.')); return $('#d-kod').focus(); } if (!imie) { info(tl('Wpisz swoje imię.')); return $('#d-imie').focus(); }
    pam.set('dyskowce-imie', imie); $('#d-ok').disabled = true;
    try { await chmura.dolacz(kod, imie); st.nowy = true; $('#dlg').close(); location.hash = 'dzis'; info(tl('Gotowe. Wczytuję wspólne akwaria.')); } catch (e) { info(BLEDY_KODU[e?.powod] || (e?.code === 'permission-denied' ? tl('Nie udało się użyć tego kodu. Poproś o nowy.') : tl('Nie udało się. Sprawdź internet i spróbuj ponownie.'))); $('#d-ok').disabled = false; }
  },
  gotowe() { $('#dlg').close(); },
  stany() {},
  async stan() {
    const { aq, l, i } = stany; if (aq !== st.id) return $('#dlg').close(); $('#d-ok').disabled = true; $('#dlg').close();
    const zd = await przywroc(aq, l.slice(0, i + 1)); if (zd) info(tl('Stan przywrócony. Plan przeliczony.'), () => cofnijZdarzenie(zd));
  },
  ryby(d) {
    const n = liczba(d.ile), a = z(), byl = a.ile || 0, sr = liczba(d.sr); if (!n || n % 1) { info(tl('Wpisz, ile ryb.')); return $('#d-ile').focus(); }
    if (d.co === 'minus' && n > byl) { info(tl`W danych jest tylko ${byl}.`); return $('#d-ile').focus(); }
    const t = chwila(d.t); if (t === null) return $('#d-t').focus();
    $('#dlg').close(); zmien({ ile: d.co === 'minus' ? byl - n : byl + n, ...(sr ? { dlRyb: sr } : {}) }, { t, uw: d.uw.trim() }); formularze(); rysuj(); info(tl('Zapisane z datą. Plan przeliczony.'));
  },
  sprzet(d) {
    const uw = d.uw.trim(); if (!uw) { info(tl('Napisz w uwagach, co zostało wymienione.')); return $('#d-uw').focus(); }
    const t = chwila(d.t); if (t === null) return $('#d-t').focus(); $('#dlg').close(); zmien({}, { t, uw }); formularze(); rysuj(); info(tl('Zapisane.'));
  },
};
// Listy akwariów każdej osoby wynikają z jej lokalizacji. Poprawia je tylko właściciel, na świeżych danych z serwera.
const listyDla = lok => { const akw = st.zb.filter(a => !a._wl && lok[lokId(a)]); return { akw: akw.map(a => a.id).sort(), edy: akw.filter(a => lok[lokId(a)] === 'edycja').map(a => a.id).sort() }; };
function uzgodnij() {
  if (!konto || !st.swieze || !st.osobySwieze || Object.keys(czeka).length) return;
  for (const o of st.osoby) { const n = listyDla(o.lok || {}); if (['akw', 'edy'].some(k => uporz([...(o[k] || [])].sort()) !== uporz(n[k]))) konto.osoby.doc(o.id).update(n).catch(blad); }
  for (const k of st.kody) if (k.uzyl || k.do < Date.now()) chmura.usunZaproszenie(k.kod).catch(() => {});
}
async function zmienRole(id, rola) { // rola null odbiera dostęp do tej lokalizacji
  const o = st.osoby.find(q => q.id === id); if (!o) return; const lok = { ...o.lok }, l = lokId(z()); rola ? (lok[l] = rola) : delete lok[l];
  try { await (Object.keys(lok).length ? konto.osoby.doc(id).update({ lok, ...listyDla(lok) }) : konto.osoby.doc(id).delete()); info(rola ? tl('Uprawnienia zmienione.') : tl('Dostęp odebrany.')); } catch (e) { blad(e); }
}
async function opusc(wl) { try { await cudze.get(wl).osoby.doc(konto.uid).delete(); await konto.dostepy.doc(wl).delete(); odlacz(wl); info(tl('Nie masz już dostępu do tych akwariów.')); } catch (e) { blad(e); } }
function odlacz(wl) {
  const c = cudze.get(wl); if (!c) return; c.stop(); for (const n of c.nasluch.values()) n(); cudze.delete(wl);
  zdejmij(a => a._wl === wl);
}
function zdejmij(ktore) {
  const id = new Set(st.zb.filter(ktore).map(a => a.id)); if (!id.size) return;
  st.zb = st.zb.filter(a => !id.has(a.id)); st.wp = st.wp.filter(w => !id.has(w.aq)); for (const i of id) delete czeka[i];
  if (id.has(st.id)) { st.id = null; st.edyt = null; if ($('#dlg').open) $('#dlg').close(); } listaZb(); pokaz();
}
function podlaczWspolne() {
  const brak = e => { if (e?.code === 'permission-denied') st.brakRegul = true; st.gotO = true; pokaz(); };
  konto.osoby.onSnapshot(s => { st.osoby = s.docs.map(d => ({ ...d.data(), id: d.id })); st.osobySwieze = !s.metadata.fromCache; uzgodnij(); if (z()) rysuj(); }, brak);
  chmura.sluchajZaproszen(l => { st.kody = l; uzgodnij(); if (ostWidok === 'akwarium' && z()) rOsoby(); }, () => {});
  setTimeout(() => { if (!st.gotO) { st.gotO = true; pokaz(); } }, 8000);
  konto.dostepy.onSnapshot(s => {
    if (s.metadata.fromCache && s.empty) return;
    const wl = s.docs.map(d => d.id); for (const w of [...cudze.keys()]) if (!wl.includes(w)) odlacz(w);
    for (const d of s.docs) { const c = cudze.get(d.id), m = d.data().wlMail || ''; if (!c) podlaczCudze(d.id, m); else if (c.mail !== m) { c.mail = m; for (const id of c.nasluch.keys()) c.poznany(id); } }
    if (!wl.length) { st.gotO = true; pokaz(); }
  }, brak);
}
function podlaczCudze(wl, mail) {
  const c = { ...chmura.cudze(wl), mail, nasluch: new Map(), stop: () => {} }; cudze.set(wl, c);
  const gotowe = () => { if (!st.gotO) st.gotO = true; pokaz(); };
  const poznany = (id, dok) => { // akwarium pokazujemy dopiero z jego wpisami, żeby plan nie mignął bez testów
    const b = c.nasluch.get(id); if (!b || !b.dok || !b.wp) return; const byl = st.zb.find(a => a.id === id);
    const a = { ...S.czyste(naloz(structuredClone(b.dok), czeka[id])), id, _wl: wl, _wlN: c.ja.wlN || tl('właściciel'), _wlM: c.mail, _rola: c.ja.edy.includes(id) ? 'edycja' : 'podglad' }, wp = b.wp, inne = uporz(a) !== uporz(byl), inneW = uporz(wp) !== uporz(st.wp.filter(w => w.aq === id));
    if (!inne && !inneW) return gotowe();
    st.zb = byl ? st.zb.map(q => (q.id === id ? a : q)) : [...st.zb, a]; st.wp = [...st.wp.filter(w => w.aq !== id), ...wp];
    if (st.nowy) { st.nowy = false; wybierz(id); }
    if (inne) { listaZb(); if (st.id === id) odswiezFormularze(); }
    gotowe(); if (!byl) oddajSzkic();
  };
  c.poznany = poznany;
  c.stop = c.osoby.doc(konto.uid).onSnapshot(s => {
    if (!s.exists()) { if (s.metadata.fromCache) return; odlacz(wl); konto.dostepy.doc(wl).delete().catch(() => {}); info(tl('Dostęp do wspólnych akwariów został zakończony.')); return gotowe(); }
    c.ja = s.data(); const moje = c.ja.akw || [];
    for (const [id, n] of [...c.nasluch]) if (!moje.includes(id)) { n(); c.nasluch.delete(id); zdejmij(a => a.id === id); }
    for (const id of moje) {
      if (c.nasluch.has(id)) { poznany(id); continue; }
      const stopy = [], n = () => stopy.forEach(x => x()); c.nasluch.set(id, n);
      const zle = () => { if (c.nasluch.get(id) !== n) return; n(); c.nasluch.delete(id); zdejmij(a => a.id === id); gotowe(); };
      stopy.push(c.zb.doc(id).onSnapshot(d => { if (!d.exists()) return d.metadata.fromCache ? undefined : zle(); n.dok = d.data(); poznany(id); }, zle));
      stopy.push(c.wp.gdzie('aq', id).onSnapshot(q => { if (q.metadata.fromCache && q.empty) return; n.wp = S.dobreWpisy(q.docs.map(d => ({ ...d.data(), id: d.id }))); poznany(id); }, zle));
    }
    if (!moje.length) gotowe();
  }, () => { odlacz(wl); gotowe(); });
}

// ── Raport stanu ────────────────────────────────────────────
const OCENA = { ok: [tl('w normie'), 'ok'], info: [tl('poza celem'), 'info'], uwaga: [tl('do poprawy'), 'uwaga'], alarm: [tl('pilne'), 'alarm'] };
function rRaport() {
  const a = z(), W = wp().sort((x, y) => y.t - x.t), t = Date.now(), r = S.raport(a, W, t), p = r.plan, k = S.karmienie(a), dni = roznica(p.termin), nz = x => NAZWY[x.k];
  const celTxt = ([od, d], m) => (od === d ? (od ? tl`około ${f(od, m)}` : '0') : od ? `${f(od, m)}–${f(d, m)}` : tl`do ${f(d, m)}`);
  const stare = r.wiersze.filter(x => x.stary).map(x => nz(x)[0]), brak = r.wiersze.filter(x => x.v === null && ['nh4', 'no2', 'no3', 'ph', 'temp'].includes(x.k)).map(x => nz(x)[0]);
  const glowne = { alarm: [tl('Wymaga pilnej uwagi'), tl('Najpierw zajmij się punktami oznaczonymi „Pilne”.')], uwaga: [tl('Jest coś do poprawy'), tl('Nic pilnego. Szczegóły są w tabeli i w części „Na co uważać”.')], ok: [tl('Wszystko w normie'), tl('Zmierzone parametry nie wymagają działania.')], brak: [tl('Za mało pomiarów'), tl('Bez świeżych testów nie da się ocenić wody.')] }[r.stan];
  $('#raport').innerHTML = tl`<h1>${esc(a.nazwa)}</h1><p class="maly2">${esc(nazwaLok(a))}. Raport z ${esc(new Date(t).toLocaleString(Jezyk.lokale, { dateStyle: 'long', timeStyle: 'short' }))}${a._wl ? tl`, właściciel: ${esc(wlasciciel(a))}` : ''}</p>
  <div class="stan-r ${r.stan}"><b>${glowne[0]}</b><span>${glowne[1]}${brak.length ? tl` Brakuje pomiaru: ${brak.join(', ')}.` : ''}${stare.length ? tl` Nieaktualne: ${stare.join(', ')}.` : ''}</span></div>
  <ul class="fakty"><li><b>${f(p.V, 0)} l</b>wody netto</li><li><b>${f(a.ile, 0)}</b>dyskowców</li><li><b>${esc(S.cele(a).p.nazwa)}</b>profil ryb</li><li><b>${f(k.g, 0)} g</b>pokarmu dziennie</li></ul>
  <h2>Parametry i cele</h2><div class="scroll"><table class="rap"><thead><tr><th>Parametr</th><th>Teraz</th><th>Cel</th><th>Ocena</th><th>Zmierzono</th></tr></thead><tbody>${r.wiersze.map(x => `<tr><th scope="row">${nz(x)[0]} <small>${nz(x)[1]}</small></th><td><b>${x.v === null ? '–' : f(x.v, nz(x)[2])}</b>${szacunek(p, S.ostatnie(W), x.k).replace(/^, (.*)$/, '<br><small>$1</small>')}</td><td>${celTxt(x.cel, nz(x)[2] || 0)}</td><td class="${x.ocena ? OCENA[x.ocena][1] : 'info'}">${x.ocena ? OCENA[x.ocena][0] : tl('brak pomiaru')}</td><td${x.stary ? tl(' class="uwaga"') : ''}>${x.t ? kiedy(x.t) : ''}</td></tr>`).join('')}</tbody></table></div>
  <h2>Podmiany</h2><p>Następna: <b>${dni <= 0 ? tl('dziś') : dni === 1 ? tl('jutro') : tl`za ${dni} dni`}, ${p.l} l</b>, czyli ${f(p.x * 100, 0)}% wody. Rytm: ${co(p.n)}.${p.ost ? tl` Ostatnia: ${f(p.ost.l)} l, ${kiedy(p.ost.t)}.` : tl(' W dzienniku nie ma jeszcze podmian.')}</p>${p.powod ? `<p>${esc(p.powod)}</p>` : ''}
  ${r.ostrz.length ? tl`<h2>Na co uważać</h2><ul class="ostrz">${r.ostrz.map(x => `<li><span class="poz ${x.poz}">${POZ[x.poz]}</span><div><h3>${esc(x.tytul)}</h3><p>${esc(x.tresc)}</p></div></li>`).join('')}</ul>` : ''}
  <h2>Ostatnie wpisy</h2><ul class="hist rap-h">${[...W, ...zmianyWpisy(a)].sort((x, y) => y.t - x.t).slice(0, 10).map(w => `<li><span class="maly2">${esc(dataKr(w.t))}${autor(w) ? `<br>${esc(autor(w))}` : ''}</span><span>${esc(opisWpisu(w))}${w.uw ? ` <span class="maly2">${esc(w.uw)}</span>` : ''}</span></li>`).join('') || tl('<li>Dziennik jest pusty.</li>')}</ul>
  <div class="rzad nie-druk"><button data-a="drukuj">Drukuj lub zapisz PDF</button>${a._rola === 'podglad' ? tl('<button class="maly" data-a="opusc">Zrezygnuj z dostępu</button><button class="maly" data-a="kod">Mam kolejny kod</button>') : ''}</div>`;
}

// ── Widok Dziś ──────────────────────────────────────────────
const ilosc = s => `${f(s.ile, s.j === 'g' ? (s.ile < 10 ? 1 : 0) : 1)} ${s.j}`;
const co = n => (n === 1 ? tl('codziennie') : n === 3.5 ? tl('2 razy w tygodniu') : n === 7 ? tl('raz w tygodniu') : tl`co ${f(n)} dni`);
// Prognoza: azotany, a bez testu NO₃ przewodność. Najpierw wniosek, potem wykres i objaśnienie linii.
const zaDni = d => (d === 1 ? tl('jutro') : tl`za około ${d} dni`);
const celPrognozy = (p, c) => (S.jest(p.C) ? { k: 'no3', jedn: 'mg/l', opis: tl`najwyżej ${f(p.limit, 0)} mg/l`, w: x => x.no3 <= p.limit * 1.03 } : { k: 'ec', jedn: 'µS/cm', opis: `${f(c.p.ec[0], 0)}–${f(c.p.ec[1], 0)} µS/cm`, w: x => x.ec >= c.p.ec[0] * 0.98 && x.ec <= c.p.ec[1] * 1.02 });
function rPrognoza(a, p, zwy, c) {
  const no3 = S.jest(p.C), naglowek = `<h2>${no3 ? tl('Prognoza: azotany w wodzie') : tl('Prognoza: przewodność wody')}</h2>`;
  if (!no3 && !S.jest(p.EC)) return naglowek + tl('<p>Wpisz pomiar przewodności albo NO₃, a pokażę prognozę.</p>');
  const cel = celPrognozy(p, c), q = S.prognoza(p, 90, zwy), zp = S.dojscie(q.plan, cel.w), zz = q.zwyczaj && S.dojscie(q.zwyczaj, cel.w);
  const wniosek = no3 && p.g === null ? tl`Zakładam, że azotanów przybywa około ${f(p.tempo.no3)} mg/l dziennie. Zrób drugi test NO₃ za 2–4 dni, a policzę to z Twoich wyników.` : [
    { zostaje: tl('Jesteś w celu i z planem w nim zostaniesz.'), wchodzi: tl`Z planem osiągniesz cel ${zaDni(zp.d)}.`, wychodzi: tl`Jesteś w celu, ale mimo planu woda wyjdzie z niego ${zaDni(zp.d)}.`, nigdy: tl('Sam plan nie wystarczy, żeby osiągnąć cel w ciągu 3 miesięcy.') }[zp.stan],
    zz && { zostaje: tl('Przy podmianach takich jak dotąd zostaniesz w celu.'), wchodzi: tl`Przy podmianach takich jak dotąd: ${zaDni(zz.d)}.`, wychodzi: tl`Przy podmianach takich jak dotąd wyjdziesz z niego ${zaDni(zz.d)}.`, nigdy: tl('Przy podmianach takich jak dotąd nie osiągniesz go nawet w 3 miesiące.') }[zz.stan]].filter(Boolean).join(' ');
  const znak = (k, kr) => `<svg viewBox="0 0 30 12" aria-hidden="true"><path d="M2 6H28" stroke="${k}" stroke-width="3.5" stroke-linecap="round"${kr ? ' stroke-dasharray="3 6"' : ''}/></svg>`;
  return naglowek + tl`<p>${no3 ? tl('Azotany powstają z pokarmu i odchodów. Im ich mniej, tym lepiej dla ryb.') : tl('Przewodność mówi, ile soli jest w wodzie. Cel zależy od rodzaju Twoich dyskowców.')}</p><p class="wniosek">${wniosek}</p>
  <svg class="wykres" id="prog" role="img" aria-label="Prognoza na 21 dni"></svg>
  <ul class="legenda"><li>${znak('var(--ok)')}<span><b>Z planem</b>, teraz ${p.l} l ${co(p.n)}</span></li>${zwy ? tl`<li>${znak('var(--akc)', 1)}<span><b>Tak jak dotąd</b>, ${f(a.zwyklaL, 0)} l ${co(a.zwyklaDni)}</span></li>` : ''}<li>${no3 ? '<svg viewBox="0 0 30 12" aria-hidden="true"><path d="M1 6H29" stroke="var(--akc)" stroke-width="1.5" stroke-dasharray="5 5"/></svg>' : '<svg viewBox="0 0 30 12" aria-hidden="true"><rect width="30" height="12" rx="2" fill="var(--ok)" opacity=".25"/></svg>'}<span><b>Cel</b>, ${cel.opis}</span></li></ul>
  <p class="maly2">${tl('To obliczenie, a nie pomiar.')} ${no3 ? '' : tl`Zakłada, że nowa woda ma ${f(p.ECin, 0)} µS/cm, a w akwarium przybywa około ${f(p.gEC, 0)} dziennie. Gdy wpiszesz test NO₃, zobaczysz tu azotany.`}</p>`;
}
function rysujPrognoze(p, zwy, c) {
  const sv = $('#prog'); if (!sv) return;
  const { k, jedn } = celPrognozy(p, c), q = S.prognoza(p, 21, zwy), pk = l => l.map(x => [x.d, x[k]]);
  wykres(sv, { serie: [q.zwyczaj && { p: pk(q.zwyczaj), k: 'var(--akc)', kr: 1 }, { p: pk(q.plan), k: 'var(--ok)' }].filter(Boolean), pasmo: k === 'ec' ? c.p.ec : null, linia: k === 'no3' ? [p.limit, tl`cel: najwyżej ${f(p.limit, 0)}`] : null, xs: [0, 7, 14, 21], jedn, osX: d => (d === 21 ? tl`za ${d} dni` : d || tl('dziś')) });
}
// Przewodność na dziś to szacunek od ostatniego wyniku. null, gdy prawie się od niego nie różni.
function opisEC(p, o, par, W, t) {
  if (!o.ec || Math.abs(p.EC - o.ec.v) <= 5) return null;
  const od = Math.max(o.ec.t, ...W.filter(w => ['podmiana', 'dolewka'].includes(w.typ) && w.t <= t).map(w => w.t)), ubylo = Math.min(p.V * 0.2, (par.l * (t - od)) / D), sucho = (p.EC * p.V) / (p.V - ubylo);
  return tl`Przewodność na teraz to szacunek. Ostatni wynik: ${f(o.ec.v, 0)} µS/cm (${kiedy(o.ec.t)}), a przybywa około ${f(p.gEC, 0)} dziennie ${p.gECdni ? tl('według Twoich pomiarów i ilości pokarmu') : tl('według ilości pokarmu')}.${sucho - p.EC > 10 ? tl` Jeśli nie było dolewki, może być około ${f(sucho, 0)}.` : ''}`;
}
// Dopisek „teraz około…” przy wyniku testu, gdy od testu wartość wyraźnie się zmieniła
const PROG = { ec: 5, no3: 1, nh4: 0.05, no2: 0.01, kh: 0.1, ph: 0.1 };
const szacunek = (p, o, k) => (k === 'ph' && p.phPoPodmianie ? tl(', po podmianie zmierz ponownie') : o[k] && k in PROG && Math.abs(p.sz[k] - o[k].v) >= PROG[k] ? tl`, teraz około ${f(p.sz[k], Math.min(2, NAZWY[k][2]))}` : '');
// Ostrzeżenie: znak i tytuł od razu, wyjaśnienie po dotknięciu; pilne są rozwinięte
const ostrzezenie = (kl, znak, nazwa, x) => `<li><details${kl === 'alarm' ? ' open' : ''}><summary><span class="zn ${kl}">${G.ik(znak)}</span><span><span class="poz ${kl}">${nazwa}</span><h3>${esc(x.tytul)}</h3></span></summary><p>${esc(x.tresc)}</p></details></li>`;
function rDzis() {
  rMiejsce();
  const a = z(), W = wp(), t = Date.now(), p = S.plan(a, W, t), pr = S.przepis(p.zw, p.l), c = S.cele(p.zef), par = S.parowanie(a, W), h = S.harmonogram(a, W, t), o = S.ostatnie(W), os = S.ostrzezenia(a, W, t), kar = S.karmienie(a), fi = S.filtracja(a), doj = S.dojrzalosc(W);
  const szEC = opisEC(p, o, par, W, t);
  rDalej(a, W, p, pr, kar, o);
  const r = roznica(p.termin), kiedyT = r <= 0 ? tl('Dziś') : r === 1 ? tl('Jutro') : tl`Za ${r} dni`, coIle = co(p.n);
  const dol = W.filter(w => w.typ === 'dolewka').sort((x, y) => y.t - x.t)[0], dolDni = dol ? Math.max(0, Math.round((t - dol.t) / D)) : 1, dolL = Math.min(par.l * (dol ? dolDni : 1), p.V * 0.05);
  const start0 = a.kroki && !W.length, tresci = [p.powod && esc(p.powod), szEC, p.bezSody && tl('Bez sody, dopóki NH₃/NH₄ nie wyniesie 0. ')].filter(Boolean);
  $('#gora').innerHTML = tl`<div class="promienie"><i></i><i></i><i></i></div><div><div><p class="termin${r <= 0 ? ' juz' : ''}">${G.ik('kalendarz')}${start0 ? tl('Plan na start') : kiedyT}</p><h1>Podmień wodę<span class="duza">${p.l}<small> l</small></span></h1><ul class="fakty"><li><b>${f(p.x * 100, 0)}%</b>wody netto</li><li><b>${coIle}</b>${p.zrodlo === 'pomiary' ? tl('według Twoich testów') : p.uciety ? tl('na razie, ostrożnie') : tl('wartość startowa')}</li>${p.po.ec !== null && Math.abs(p.po.ec - p.EC) > 5 ? tl`<li><b>${f(p.EC, 0)} → ${f(p.po.ec, 0)}</b>µS/cm teraz i po następnej podmianie</li>` : ''}</ul>${pr.brak ? tl`<p>Żeby podać przepis na wodę, potrzebuję: ${pr.brak}. <a href="#woda">Uzupełnij</a></p>` : `<ul class="receptura">${pr.skladniki.map(s => `<li>${G.naczynie(s.j, s.co)}<span><b>${ilosc(s)}</b>${esc(s.co)}</span></li>`).join('')}</ul><p>${tl`Podgrzej do temperatury akwarium${o.temp ? `, ${f(o.temp.v)}°C` : ''}.`}</p>`}<div class="rzad" style="margin-top:20px"><button class="g" data-a="dlg" data-typ="podmiana">Zapisz podmianę</button><button data-a="dlg" data-typ="dolewka">${dolL >= 0.5 ? tl`Dolej ${f(dolL)} l RO` : tl('Zapisz dolewkę')}</button><button data-a="zmiana">Coś się zmieniło</button><a href="#raport">Raport stanu</a></div>${tresci.length ? tl`<details class="czemu"><summary>Skąd ten plan</summary><div>${tresci.map(x => `<p>${x}</p>`).join('')}</div></details>` : ''}</div>${rysunek(a, p)}</div>`;
  const serw = [['gabka', 'gabkaDni'], a.prefiltr && ['prefiltr', 'prefDni'], (a.filtry || []).some(q => q.typ === 'kubelek') && ['kubelek', 'kubDni']].filter(Boolean).map(([k, d]) => { const ost = W.filter(w => w.typ === 'serwis' && w.co === k).sort((x, y) => y.t - x.t)[0]; const baza = ost?.t ?? (k === 'kubelek' && a.start ? new Date(a.start + 'T12:00').getTime() : null); return a[d] ? tl`<div>${G.ik('serwis')}<dt>${SERWIS[k]}, co ${f(a[d], 0)} dni</dt><dd class="${baza && baza + a[d] * D < t ? 'uwaga' : ''}">${baza ? kiedy(baza + a[d] * D) : tl('zapisz pierwsze')}</dd></div>` : ''; }).join('');
  const pora = h.lista.filter(x => x.pora), zwy = a.zwyklaL > 0 && a.zwyklaDni > 0 ? { x: Math.min(1, a.zwyklaL / p.V), n: a.zwyklaDni } : null;
  const mkh = p.g ?? p.gKarm, cele = S.raport(a, W, t).wiersze, wczoraj = dzien0(dzien0(t) - D / 2), wszystko = [...W, ...zmianyWpisy(a)], bezWpisow = W.length > 0 && !wszystko.some(w => w.t >= wczoraj);
  $('#dzis2').innerHTML = tl`${os.length ? tl`<section class="band"><div><h2>Na co uważać</h2><ul class="ostrz">${os.map(x => ostrzezenie(x.poz, x.poz, POZ[x.poz], x)).join('')}</ul></div></section>` : ''}
  ${rGlony(a, W, t)}
  <section class="band"><div><h2>${pora.length ? tl`Do zmierzenia: ${pora.map(x => NAZWY[x.k][0]).join(', ')}` : tl('Pomiary są aktualne')}</h2><p>${h.czeste ? tl`Mierz częściej, bo ${h.niedojrzaly ? tl('jest niepotwierdzona dojrzałość filtra (7 dni z NH₃/NH₄ i NO₂ równym 0)') : h.powod === tl('ryby z odłowu') ? tl('masz ryby z odłowu') : h.powod}.` : tl('Akwarium jest stabilne, więc wystarczy rzadszy harmonogram.')}</p>${bezWpisow ? tl`<p><b>Wczoraj nie było żadnych wpisów.</b> O 0:01 wartości zostały przeliczone na dziś: od ostatnich testów przybyło związków azotu i przewodności, a pH mogło spaść. To szacunek, który nie zastępuje testu. <a href="#pomiary">Dzień po dniu</a></p>` : ''}<div class="pomiary">${h.lista.map(x => { const q = o[x.k], [n, j, m] = NAZWY[x.k], oc = q && S.ocena(x.k, q.v, p.zef); return `<button class="${x.pora ? 'pora' : ''}" data-a="mierz" data-k="${x.k}">${x.pora ? '<i class="kropka"></i>' : ''}<span class="nz">${n}</span>${G.zegar(x.k, q?.v, cele.find(w => w.k === x.k)?.cel, oc)}<b class="${!q ? 'bez' : oc === 'alarm' || oc === 'uwaga' ? oc : ''}">${q ? f(q.v, m) : tl('brak')}</b><span class="j">${q ? j : ''}</span><small>${x.pora ? (q ? tl`zmierz, ostatnio ${kiedy(q.t)}` : tl('zmierz')) : tl`następny ${kiedy(x.termin)}`}${szacunek(p, o, x.k)}</small></button>`; }).join('')}</div></div></section>
  <section class="band"><div class="dwa rowne"><div class="prog">${rPrognoza(a, p, zwy, c)}</div>
  <div class="bil"><h2>Bilans</h2><dl class="kafle"><div>${G.ik('karma')}<dt>Pokarm dziennie</dt><dd>${f(kar.g, 0)} g, w tym ${f(kar.b)} g białka</dd></div><div>${G.ik('wzrost')}<dt>Azotany z pokarmu, teoretycznie</dt><dd>${f(kar.no3)} mg/l dziennie</dd></div><div>${G.ik('probowka')}<dt>Azotany według testów</dt><dd>${p.g !== null ? f(p.g) + tl(' mg/l dziennie') : tl('potrzebne 2 testy NO₃')}</dd></div><div>${G.ik('tarcza')}<dt>Zużycie KH przez filtr</dt><dd>${f(0.09 * mkh)} °dKH dziennie</dd></div>${p.nh3 !== null ? tl`<div>${G.ik('czaszka')}<dt>Toksyczny NH₃</dt><dd class="${p.nh3 >= 0.02 ? 'alarm' : ''}">${f(p.nh3, 4)} mg/l</dd></div>` : ''}<div>${G.ik('filtr')}<dt>Filtr biologiczny</dt><dd>${{ nieznany: tl('zmierz NH₃/NH₄ i NO₂'), niedojrzaly: tl('nie nadąża'), potwierdzanie: tl`${f(doj.dni, 0)} z 7 dni na zero`, dojrzaly: tl('dojrzały') }[doj.stan]}</dd></div>${fi.przeplyw ? tl`<div>${G.ik('obrot')}<dt>Obrót wody</dt><dd>${f(fi.obrot)} × na godzinę</dd></div>` : ''}<div>${G.ik('para')}<dt>Parowanie</dt><dd>${f(par.l)} l dziennie${par.zrodlo === 'pomiar' ? '' : tl(' (szacunek)')}</dd></div>${serw}</dl></div></div></section>`;
  rysujPrognoze(p, zwy, c);
}

// Pasek „Ogranicz glony” na stronie Dziś
const STAN = { zrob: [tl('Do zrobienia'), 'uwaga'], info: [tl('Warto wiedzieć'), 'info'], ok: [tl('W porządku'), 'ok'] };
function rGlony(a, W, t) {
  const g = S.glony(a, W, t);
  if (!g) return tl('<section class="band" id="glony"><div><h2>Przeszkadzają Ci glony?</h2><p>Włącz „Ogranicz glony”. Aplikacja obniży cele dla wody i podpowie, co zrobić ze światłem, resztkami i fosforanami. Bezpieczeństwo ryb ma zawsze pierwszeństwo.</p><button data-a="glony">Ogranicz glony</button></div></section>');
  const p = g.plan, b = g.bez, [o, o2] = g.oceny, ile = q => `${f(q.l, 0)} l ${co(q.n)}`, ocena = o ? tl`Ostatnia ocena: ${S.OCENY[o.glony]} (${o.glony} z 3), ${kiedy(o.t)}.${o2 ? ` ${o.glony < o2.glony ? tl('Jest lepiej niż poprzednio.') : o.glony > o2.glony ? tl('Jest gorzej niż poprzednio.') : tl('Bez zmian od poprzedniej.')}` : ''}` : tl('Oceń glony raz w tygodniu, wtedy zobaczysz, co działa.');
  return tl`<section class="band" id="glony"><div><h2>Ogranicz glony</h2><p>${ocena}${ile(p) !== ile(b) ? tl` Przez ten przełącznik plan to ${ile(p)}, a bez niego ${ile(b)}.` : p.glonyStop ? '' : tl(' Plan podmian jest na razie taki sam jak bez przełącznika.')}</p><div class="rzad"><button class="${g.ocenPora ? 'g' : ''}" data-a="mierz" data-k="glony">Oceń glony</button><button data-a="dlg" data-typ="serwis" data-co="dno">Zapisz odessanie resztek</button><button data-a="glony">Wyłącz</button></div><ul class="ostrz">${g.rady.map(x => ostrzezenie(STAN[x.stan][1], x.stan === 'zrob' ? 'lisc' : x.stan, STAN[x.stan][0], x)).join('')}</ul><p class="maly2">Cele światła, PO₄ i NO₃ to propozycja, a nie norma. Cienki nalot jest normalny i całkiem go nie usuniesz. <a href="#wiedza">Więcej w bazie wiedzy</a></p></div></section>`;
}

// ── Pozostałe widoki ────────────────────────────────────────
const opisWpisu = w => (w.typ === 'zmiana' ? (x => (x ? tl`Zmiana danych: ${x}.` : tl('Sprzęt lub uwaga:')))(opisZmiany(st.zb.find(a => a.id === w.aq), w)) : w.typ === 'pomiar' ? S.POLA.filter(k => S.jest(w[k])).map(k => `${NAZWY[k][0]} ${f(w[k], NAZWY[k][2])}`).concat(S.jest(w.glony) ? tl`glony: ${S.OCENY[w.glony]}${w.rodzaj && S.RODZAJE[w.rodzaj] ? `, ${S.RODZAJE[w.rodzaj][0].toLowerCase()}` : ''}` : []).concat(S.jest(w.parow) ? tl`parowanie ${f(w.parow)} l dziennie` : []).join(' · ') : w.typ === 'serwis' ? tl`Czyszczenie: ${SERWIS[w.co] || ''}` : `${w.typ === 'podmiana' ? tl('Podmiana') : tl('Dolewka')} ${f(w.l)} l${w.ecW != null ? tl`, nowa woda ${f(w.ecW, 0)} µS/cm` : ''}${S.jest(w.ec) ? tl`, w akwarium po niej ${f(w.ec, 0)} µS/cm` : ''}`);
const wierszWpisu = w => { const a = z(); return tl`<li><span class="zn info">${G.ik({ pomiar: 'pomiary', podmiana: 'woda', dolewka: 'dzis', serwis: 'serwis', zmiana: 'olowek' }[w.typ])}</span><span class="maly2">${esc(dataKr(w.t))}${autor(w) ? `<br>${esc(autor(w))}` : ''}</span><span>${esc(opisWpisu(w))}${w.uw ? ` <span class="maly2">${esc(w.uw)}</span>` : ''}</span><span class="rzad" style="gap:6px;flex-wrap:nowrap">${w.typ === 'zmiana' ? '' : tl`<button class="maly" data-a="edytuj" data-id="${esc(w.id)}">Popraw</button>`}${a._wl && w.kto !== konto?.uid ? '' : tl`<button class="maly" data-a="${w.typ === 'zmiana' ? 'cofnij' : 'usun'}" data-id="${esc(w.id)}">${w.typ === 'zmiana' ? tl('Cofnij') : tl('Usuń')}</button>`}</span></li>`; };
function rPomiary() {
  const W = wp().sort((a, b) => b.t - a.t), a = z(), pl = S.plan(a, W, Date.now()), p = S.cele(a).p, po4 = S.cele(pl.zef).po4;
  const kt = ['no3', 'ec', 'ph', 'nh4', 'no2', 'kh', 'temp', 'gh', 'po4', 'glony'].filter(k => W.some(w => S.jest(w[k])));
  $('#male').innerHTML = kt.map(k => tl`<div><h3>${NAZWY[k][0]} <small class="maly2">${NAZWY[k][1]}</small></h3><svg class="wykres" id="w-${k}" role="img" aria-label="${NAZWY[k][0]} w czasie"></svg></div>`).join('') || tl('<p>Po pierwszym pomiarze zobaczysz tu wykresy z zaznaczonym zakresem docelowym.</p>');
  for (const k of kt) wykres($('#w-' + k), { serie: [{ p: W.filter(w => S.jest(w[k])).map(w => [w.t, w[k]]).reverse(), k: 'var(--ok)', kropki: 1 }], pasmo: { ec: p.ec, ph: p.ph, kh: p.kh, gh: p.gh, temp: p.temp }[k], linia: k === 'no3' ? [pl.limit, pl.limit < pl.limitRyb ? tl('cel') : tl('limit')] : k === 'po4' && po4 ? [po4, tl('cel')] : null, osX: t => new Date(t).toLocaleDateString(Jezyk.lokale, { day: 'numeric', month: 'short' }), m: NAZWY[k][2] });
  rDni(a, W);
  $('#hist').innerHTML = [...W, ...zmianyWpisy(a)].sort((x, y) => y.t - x.t).slice(0, 200).map(wierszWpisu).join('') || tl('<li>Dziennik jest pusty.</li>');
}
// Ostatnie dwa tygodnie: co wyszło w testach (pogrubione), a co jest przeliczone na koniec dnia
function rDni(a, W) {
  const t0 = Date.now(), pocz = Math.min(...W.map(w => w.t)), KOL = ['no3', 'nh4', 'no2', 'ph', 'kh', 'ec'], tn0 = new Date(t0), dnia = i => new Date(tn0.getFullYear(), tn0.getMonth(), tn0.getDate() - i, 0, 1).getTime();
  const chwile = Array.from({ length: 14 }, (_, i) => ({ od: dnia(i) - 6e4, t: i ? dnia(i - 1) : t0 })).filter(q => q.t > pocz);
  $('#dni').hidden = !chwile.length; if (!chwile.length) return;
  const l = S.dni(a, W, chwile.map(q => q.t));
  $('#dni').innerHTML = tl`<div><h2>Dzień po dniu</h2><p><b>Pogrubione</b> to Twoje testy. Reszta to szacunek przeliczany codziennie o 0:01: z pokarmu przybywa związków azotu i przewodności, a pH spada.</p><div class="scroll"><table class="dni"><thead><tr><th>Dzień</th>${KOL.map(k => `<th>${k === 'ec' ? 'µS/cm' : NAZWY[k][0]}</th>`).join('')}<th>Podmiana</th><th>Pokarm</th><th>Dyskowce</th></tr></thead><tbody>${l.map((d, i) => { const { od, t } = chwile[i], pod = W.filter(w => w.typ === 'podmiana' && w.t >= od && w.t < t + 1).reduce((s, w) => s + (w.l || 0), 0); return `<tr><th scope="row">${i ? esc(new Date(od).toLocaleDateString(Jezyk.lokale, { day: 'numeric', month: 'short' })) : tl('dziś')}</th>${KOL.map(k => { const q = d.o[k]; return `<td>${!q ? '–' : q.t >= od ? `<b>${f(q.v, NAZWY[k][2])}</b>` : `<span class="szac">≈ ${f(d.sz[k], Math.min(2, NAZWY[k][2]))}</span>`}</td>`; }).join('')}<td>${pod ? `${f(pod)} l` : ''}</td><td>${f(d.g, 0)} g</td><td>${f(d.ile, 0)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}
function rPrzepis() {
  const a = z(), p = S.plan(a, wp(), Date.now()), il = liczba($('#ile-l')?.value) || p.l, w = S.przepis(p.zw, il), o = S.ostatnie(wp()), x = Math.min(1, il / p.V), po = S.jest(p.EC) && S.jest(w.ec) ? S.poPodmianie(p.EC, w.ec, x) : null;
  $('#ile-l').placeholder = tl`${p.l} (z planu)`;
  $('#przepis').innerHTML = w.brak && a.metoda === 'dom' ? domBrak(w) : w.brak ? tl`<h3>Brakuje danych</h3><p>Uzupełnij: ${w.brak}. ${a.metoda === 'sol' ? tl('Jeśli nie używasz żadnego produktu, wybierz mieszanie z kranówką albo „To, co mam w domu”.') : ''}</p>` : tl`${w.werdykt ? `<p class="werdykt">${w.werdykt}${w.kran > 0 && w.kran < il * 0.999 ? `: ${f(w.kran)} l` : ''}.</p>` : ''}<h3>Przepis na ${f(il)} l</h3><ul class="skl">${w.skladniki.map(s => `<li>${G.naczynie(s.j, s.co)}<span>${esc(s.co)}</span><b>${f(s.ile, s.j === 'g' && s.ile < 10 ? 1 : s.j === 'g' ? 0 : 1)} ${s.j}</b></li>`).join('')}</ul><p><b>Powinno wyjść:</b> ${[w.ec !== null && `${f(w.ec, 0)} µS/cm`, w.gh !== null && `GH ${f(w.gh)}`, w.kh !== null && `KH ${f(w.kh)}`].filter(Boolean).join(', ') || tl('zmierz po rozpuszczeniu')}.</p>${po !== null ? tl`<p>Po podmianie przewodność w akwarium zmieni się z ${f(p.EC, 0)} na ${f(po, 0)} µS/cm.${Math.abs(po / p.EC - 1) > 0.201 ? tl(' <b class="alarm">To ponad 20% naraz, więc podziel podmianę na mniejsze.</b>') : ''}</p>` : ''}${p.bezSody ? tl`<p class="alarm"><b>Przepis jest na razie bez podnoszenia KH.</b> ${esc(p.kwas)} Gdy wpiszesz NH₃/NH₄ równe 0, soda wróci do przepisu.</p>` : ''}${p.kwas && (w.kh ?? 0) > 0.5 ? tl`<p class="alarm"><b>Ta woda ma KH i może podnieść pH.</b> ${esc(p.kwas)}</p>` : ''}${p.kwas && il > p.l * 1.05 ? tl`<p class="alarm"><b>To więcej, niż zaleca plan (${p.l} l).</b></p>` : ''}${w.uwagi.map(u => `<p>${esc(u)}</p>`).join('')}<p class="maly2">Napowietrzaj 3–24 godziny. Przed wlaniem sprawdź przewodność, pH i temperaturę${o.temp ? tl` (w akwarium ${f(o.temp.v)}°C)` : ''}.</p>`;
  const min = Sponsorzy.mineraly(S, a, p, w, il);
  if (min) $('#przepis').insertAdjacentHTML('beforeend', tl`<h3 style="margin-top:28px">Od sponsorów PKMD</h3><p>Żaden ze sponsorów nie ma gotowej soli, która daje wodzie z RO wapń i magnez (sprawdzone 27.12.2026). ${a.metoda === 'sol' ? tl('Dlatego na liście soli są produkty innych firm.') : ''}</p><ul class="pol">${min.map(x => `<li><b>${linkP(x.p)}${x.p2 ? `<br>${linkP(x.p2)}` : ''}</b><span${x.stop ? ' class="alarm"' : ''}>${esc(x.po)}</span></li>`).join('')}</ul>`);
}
function rWoda() {
  rPrzepis(); const a = z(), par = S.parowanie(a, wp()), V = S.litry(a), ec = S.plan(a, wp(), Date.now()).EC, tyg = par.l * 7, jak = { pomiar: tl('z Twojego pomiaru'), przeliczone: tl('z pomiaru przy innej pokrywie, przeliczone'), wzor: tl('ze wzoru, dla temperatury i wilgotności pokoju') }[par.zrodlo];
  $('#dolewka').innerHTML = tl`<h2>Dolewaj ${f(par.l)} l czystego RO dziennie</h2><p>Liczba pochodzi ${jak}. Do dolewki nie dodawaj minerałów, bo sole nie parują.</p><dl class="kafle"><div><dt>Najwięcej naraz (5% wody)</dt><dd>${f(V * 0.05)} l, czyli co ${par.l > 0.05 ? f(Math.max(1, Math.floor((V * 0.05) / par.l)), 0) : '–'} dni</dd></div>${ec && tyg < V * 0.9 ? tl`<div><dt>Sam wpływ parowania, tydzień bez dolewki</dt><dd>${f(ec, 0)} → ${f((ec * V) / (V - tyg), 0)} µS/cm</dd></div>` : ''}<div><dt>Pod szczelną pokrywą, szacunek</dt><dd>${f(S.parowanieWzor({ ...a, oslona: 'szczelna' }))} l dziennie</dd></div><div><dt>Bez pokrywy, szacunek</dt><dd>${f(S.parowanieWzor({ ...a, oslona: 'otwarte' }))} l dziennie</dd></div></dl><p style="margin-top:16px"><button data-a="mierz" data-k="ub">Wpisz zmierzony ubytek</button></p>`;
}
function rAkw() {
  rOsoby();
  const a = szkicA() || z(), k = S.karmienie(a), fi = S.filtracja(a), ob = S.obsada(a);
  $('#netto-op').textContent = tl`${S.jest(a.netto) && a.netto > 0 ? tl('Do obliczeń') : tl('Przyjmuję')} ${f(S.litry(a), 0)} l netto z ${f(S.brutto(a), 0)} l brutto${a.model ? tl(' podanych przez producenta lub sprzedawcę') : (a.ksztalt || 'prostokat') !== 'prostokat' && !a.poj ? tl(' (szacunek z kształtu, sprawdź pojemność na etykiecie)') : ''}.${ob ? tl` To ${f(ob, 0)} l na dyskowca.` : ''}`;
  $('#karm-op').textContent = tl`Razem ${f(k.g)} g dziennie, w tym ${f(k.b)} g białka. Teoretycznie daje to do ${f(k.no3)} mg/l NO₃ dziennie.`;
  $('#filtr-op').textContent = fi.przeplyw || fi.media ? `${fi.przeplyw ? tl`Obrót wody ${f(fi.obrot)} razy na godzinę${fi.zmierzony ? '' : tl(' (60% przepływu z pudełka)')}. ` : ''}${fi.media ? tl`Wkłady to ${f(fi.procent)}% wody.` : ''}` : tl('Wpisz przepływ i litry wkładów, a policzę obrót wody.');
  const l = Sponsorzy.polecane(S, z(), wp()), fl = Sponsorzy.filtry(S, a), poz = l => `<ul class="pol">${l.map(x => `<li><b>${linkP(x.p)}</b><span>${esc(x.po)}</span></li>`).join('')}</ul>`;
  $('#polecane').innerHTML = (fl ? tl`<h2>Filtr do Twojego zbiornika</h2><p>${esc(fl.stan)}</p>${fl.lista.length ? tl`${poz(fl.lista)}<p style="margin:14px 0 36px">Nowy filtr uruchom obok starego i zostaw oba na co najmniej 30 dni. Bakterie żyją w starych wkładach, a bez nich wzrośnie NH₃/NH₄.</p>` : tl('<p style="margin:14px 0 36px">Żaden kubełek Aquael ani Diversa nie pasuje do tej pojemności, więc nic nie polecam na siłę.</p>')}` : '') + (l.length ? tl`<h2>Co może się przydać</h2><p>Produkty sponsorów PKMD dobrane do Twojego akwarium. Na obliczenia nie mają wpływu.</p>${poz(l)}` : '');
}
const WIEDZA = [...BAZA, ...Testy.wiedza()], bezIndeksow = s => s.toLowerCase().replace(/[₀-₉]/g, c => c.charCodeAt(0) - 8320); // „no3” znajduje też NO₃
function rWiedza() {
  const q = bezIndeksow($('#szukaj').value.trim()), pr = S.PROFILE, r = x => `${f(x[0])}–${f(x[1])}`, l = WIEDZA.filter(b => !q || bezIndeksow(b.t + ' ' + b.d + ' ' + b.h.replace(/<[^>]+>/g, ' ')).includes(q));
  $('#wiedza').innerHTML = l.map(b => tl`<details${q && l.length < 4 ? tl(' open') : ''}><summary>${b.t}<small>${b.d}</small></summary><div>${b.h}<p class="maly2">Źródła: ${b.z.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</p></div></details>`).join('') || tl('<p>Nic nie znalazłem. Spróbuj innego słowa.</p>');
  const t = $('#tab-profili'); if (t) t.innerHTML = tl`<div class="scroll"><table><thead><tr><th>Profil</th><th>pH</th><th>µS/cm</th><th>GH</th><th>KH</th><th>°C</th><th>NO₃ do</th></tr></thead><tbody>${Object.values(pr).map(p => `<tr><td>${p.nazwa}</td><td>${r(p.ph)}</td><td>${r(p.ec)}</td><td>${r(p.gh)}</td><td>${p.kh[1] ? r(p.kh) : '0'}</td><td>${r(p.temp)}</td><td>${p.no3}</td></tr>`).join('')}</tbody></table></div>`;
}

// Strona główna: przykład liczony tym samym silnikiem co prawdziwe akwaria
function rPrzyklad() {
  const a = { ...NOWE(), drewno: true, ile: 7 }, p = S.plan(a, [], Date.now());
  $('#prz-t').textContent = tl`Przykład: ${f(a.dl)} × ${f(a.szer)} × ${f(a.wys)} cm, ${a.ile} dorosłych dyskowców, jeszcze bez testów wody.`;
  $('#prz-f').innerHTML = tl`<li><b>${p.l} l</b>do podmiany</li><li><b>${f(p.x * 100, 0)}%</b>wody netto</li><li><b>${co(p.n)}</b>na początek</li>`;
  $('#prz-r').innerHTML = rysunek(a, p);
}
$('#kulki').innerHTML = Sponsorzy.LISTA.map(([k, n, u]) => `<a href="${u}" target="_blank" rel="noopener" title="${n}"><img src="logo-${k}.webp" alt="${n}" width="84" height="84" loading="lazy"></a>`).join('');
// Jasny lub ciemny wygląd: data-theme na <html>, a bez niego decyduje system. Zapisany wybór wczytuje już skrypt w <head>, żeby ekran nie mignął.
function ustawMotyw(m) {
  const h = document.documentElement;
  if (m === 'light' || m === 'dark') h.dataset.theme = m; else delete h.dataset.theme;
  for (const e of $$('[data-a="motyw"]')) e.setAttribute('aria-pressed', e.dataset.motyw === (h.dataset.theme || 'auto'));
}
ustawMotyw(document.documentElement.dataset.theme);
const WIDOKI = { dzis: rDzis, pomiary: rPomiary, woda: rWoda, akwarium: rAkw, raport: rRaport, testy: null, wiedza: null, start: null, instrukcja: null, nowe: null };
let ostWidok = null, ostWejscie = null, ostLicz = null, zegarWejscia = 0;
// Klasa „swiezy” włącza animacje wejścia tylko przy zmianie ekranu, a nie przy każdym przerysowaniu
function ozyw() { document.body.classList.remove('swiezy'); void document.body.offsetWidth; document.body.classList.add('swiezy'); clearTimeout(zegarWejscia); zegarWejscia = setTimeout(() => document.body.classList.remove('swiezy'), 2200); }
function rysuj() {
  // Bez konta pierwsza jest strona główna, po zalogowaniu od razu plan
  const got = st.gotZ && st.gotW && (st.gotO || st.zb.length > 0), zKontem = konto || window.claude || pam.get('dyskowce-konto'), h = location.hash.slice(1).split('/')[0], w0 = Object.hasOwn(WIDOKI, h) ? h : zKontem ? 'dzis' : 'start', w = podglad() && !['wiedza', 'testy', 'start', 'instrukcja', 'nowe'].includes(w0) ? 'raport' : w0, stale = w === 'wiedza' || w === 'testy' || w === 'instrukcja', kreator = w === 'nowe' && got, glowna = w === 'start' || (!stale && !kreator && got && !z());
  $('#pusto').hidden = !glowna; $('#instrukcja').hidden = w !== 'instrukcja'; $('#laduje').hidden = got || stale || glowna; $('#nowe').hidden = !kreator;
  $('#hero-moje').hidden = !z(); $('#hero-nowe').hidden = !!z(); $('#hero-konto').hidden = $('#pusto-konto').hidden = !chmura || !!konto; $('#hero-nowe').textContent = chmura && !konto ? tl('Zacznij bez logowania') : tl('Dodaj pierwsze akwarium');
  $('#hero-kod').hidden = !chmura; $('#hero-stany').hidden = !(got && !z() && st.doPrzywr); $('#dz-stany').hidden = !!z()?._wl;
  if (got && !z() && st.doPrzywr === undefined) { st.doPrzywr = false; wczytajZmiany().then(l => { if (l.some(e => e.co === 'usunAkw')) { st.doPrzywr = true; rysuj(); } }).catch(() => {}); }
  document.body.classList.toggle('bez', !z()); document.body.classList.toggle('podglad', podglad());
  for (const e of $$('[data-w]')) e.hidden = e.dataset.w !== w || (!['wiedza', 'testy'].includes(w) && !(got && z()));
  for (const n of $$('nav a')) n.hash === '#' + w ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
  if (w !== ostWidok) { ostWidok = w; scrollTo(0, 0); }
  const wejscie = `${w} ${got}`; if (wejscie !== ostWejscie) { ostWejscie = wejscie; ozyw(); }
  if (kreator && !(nowe && $('#fnowe').contains(document.activeElement))) rNowe(); // odświeżenie danych w tle nie przerywa pisania
  for (const s of wykresy.keys()) if (!s.isConnected) { roW.unobserve(s); wykresy.delete(s); }
  if (got && z()) WIDOKI[w]?.();
  if (w === 'dzis' && wejscie !== ostLicz) { ostLicz = wejscie; G.licz($('#gora .duza')); }
  if (w !== 'dzis') ostLicz = null;
  if (w === 'testy') rTesty(); // działa też bez akwarium
}
// Testy Zooleka oddają wynik do formularza pomiaru, zapisuje go dopiero użytkownik
const rTesty = EkranTestow({ $, esc, f, liczba, pam, info, mozna: () => !!z() && !podglad(), wpisz: (wyniki, uw) => {
  if (st.edyt) { st.edyt = null; szkic = null; formPomiar(); }
  const p = $('#fpom').elements; for (const [k, v] of Object.entries(wyniki)) p[k].value = Jezyk.pole(v);
  if ('no3' in wyniki) p.jno3.value = '1';
  if (uw) p.uw.value = [p.uw.value.trim(), uw].filter(Boolean).join(', ').slice(0, 300);
  p.uw.dispatchEvent(new Event('input', { bubbles: true })); location.hash = 'pomiary'; info(tl('Wynik jest w formularzu. Sprawdź go i zapisz pomiar.')); setTimeout(() => (p[Object.keys(wyniki)[0]] || p.uw).focus(), 60);
} });
addEventListener('hashchange', rysuj);
// Nowy dzień: o 0:01 wszystko liczy się od nowa. Uśpiony telefon robi to po wybudzeniu.
let dzienRys = dzien0(Date.now());
const nowyDzien = () => { if (dzien0(Date.now()) === dzienRys) return false; dzienRys = dzien0(Date.now()); rysuj(); return true; };
(function oPolnocy() { const d = new Date(); setTimeout(() => { nowyDzien(); oPolnocy(); }, new Date(d.getFullYear(), d.getMonth(), d.getDate() + (d.getHours() || d.getMinutes() ? 1 : 0), 0, 1).getTime() - d + 500); })();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !nowyDzien() && !$('#dlg').open && ostWidok === 'dzis') rysuj(); });

// Nowa wersja: numer czytamy z opublikowanej strony z pominięciem pamięci przeglądarki
const WERSJA = $('#wersja').textContent.match(/[\d.]+/)[0], wersjaZ = t => t.match(/id="wersja">wersja ([\d.]+)</)?.[1];
const nowsza = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let strona = null; // treść nowej strony czekającej na wczytanie
async function aktualizuj(b) {
  const w = $('#aktual-w'), opis = strona ? tl('Wczytaj nową wersję') : tl('Sprawdź, czy jest nowa wersja');
  b.disabled = true; w.textContent = strona ? tl('Wczytuję…') : tl('Sprawdzam…');
  try {
    if (strona) {
      // odśwież w pamięci przeglądarki wszystkie pliki, żeby stara i nowa wersja się nie zmieszały
      const pliki = ['./', 'index.html', 'chmura.js?v=' + wersjaZ(strona), 'config.js', ...(Jezyk.kod === 'pl' ? [] : [`jezyk-${Jezyk.kod}.js?v=${wersjaZ(strona)}`]), ...[...strona.matchAll(/(?:src|href)="([\w-]+\.(?:(?:js|css)\?v=[\d.]+|webp|png|webmanifest))"/g)].map(m => m[1])];
      const odp = await Promise.all([...new Set(pliki)].map(p => fetch(p, { cache: 'reload' })));
      if (odp.some(r => !r.ok)) throw new Error('plik');
      await Promise.race([oproznij(), new Promise(r => setTimeout(r, 3000))]); location.reload(); return;
    }
    const r = await fetch('index.html?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('strona');
    const t = await r.text(), nowa = wersjaZ(t), moja = WERSJA; if (!nowa) throw new Error('numer');
    if (nowsza(nowa, moja)) { strona = t; b.textContent = tl('Wczytaj nową wersję'); w.textContent = tl`Jest wersja ${nowa}, masz ${moja}. Najpierw zapisz to, co właśnie wpisujesz.`; } else w.textContent = tl`Masz najnowszą wersję, ${moja}.`;
  } catch { b.textContent = opis; w.textContent = tl('Nie udało się. Sprawdź połączenie z internetem i spróbuj ponownie.'); }
  b.disabled = false;
}

let pewne = null; // przycisk usuwania czekający na drugie kliknięcie
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  const potw = () => { if (pewne === b) return true; pewne = b; b.dataset.byl = b.textContent; b.textContent = tl('Na pewno?'); setTimeout(() => { if (pewne === b) { b.textContent = b.dataset.byl; pewne = null; } }, 4000); return false; };
  if (a === 'nowe') otworzNowe();
  if (a === 'nowe-pomin') zakoncz(false);
  if (a === 'nowe-wstecz') { if (nowe.nr > 1) przejdz(nowe.nr - 1); else { nowe = null; pam.set('dyskowce-nowe', null); location.hash = z() ? 'dzis' : 'start'; } }
  if (a === 'ukryj-dalej') { st.zb = st.zb.map(q => (q.id === st.id ? { ...q, kroki: false } : q)); zapiszPola(st.id, { kroki: false }); rysuj(); }
  if (a === 'pokarm') { location.hash = 'akwarium'; setTimeout(() => edytujSekcje('pokarm'), 60); }
  if (a === 'zmiana') oknoZmiany();
  if (a === 'ryby') oknoRyby();
  if (a === 'sprzet') oknoSprzet();
  if (a === 'akt') { if ($('#dlg').open) $('#dlg').close(); if (location.hash === '#akwarium') edytujSekcje(b.dataset.s); else { location.hash = 'akwarium'; setTimeout(() => edytujSekcje(b.dataset.s), 60); } }
  if (a === 'akt-ok') zapiszSekcje();
  if (a === 'akt-nie') { const id = st.szk.s; st.szk = null; rFzb(); rysuj(); $('#f-' + id).scrollIntoView(); }
  if (a === 'cofnij' && potw()) { pewne = null; cofnijZmiane(b.dataset.id); }
  if (a === 'do') document.getElementById(b.dataset.do).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (a === 'zaloguj') oknoKonta('wejdz');
  if (a === 'aktual') aktualizuj(b);
  if (a === 'google') zalogujSie();
  if (a === 'tryb') oknoKonta(b.dataset.tryb);
  if (a === 'zamknij-konto') { pam.set('dyskowce-dolacz', false); $('#dlgk').close(); }
  if (a === 'wyloguj') wylogujSie();
  if (a === 'przenies') przenies();
  if (a === 'motyw') {
    const zmien = () => ustawMotyw(b.dataset.motyw), bezRuchu = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (document.startViewTransition && !bezRuchu) document.startViewTransition(zmien); else zmien();
    try { localStorage.setItem('dyskowce-motyw', b.dataset.motyw); } catch { info(tl('Przeglądarka blokuje zapis, więc nie zapamięta wyglądu.')); }
  }
  if (a === 'jezyk' && b.dataset.kod !== Jezyk.kod) { try { localStorage.setItem('dyskowce-jezyk', b.dataset.kod); } catch { return info(tl('Przeglądarka blokuje zapis, więc nie zapamięta języka.')); } location.reload(); }
  if (a === 'nazwij') oknoNazwy();
  if (a === 'zapros') oknoZapros();
  if (a === 'kod') oknoKod();
  if (a === 'lok-nazwa') oknoLok(false);
  if (a === 'kopiuj') try { await navigator.clipboard.writeText(b.dataset.tekst); info(tl('Skopiowane.')); } catch { info(tl('Przeglądarka nie pozwoliła skopiować.')); }
  if (a === 'drukuj') print();
  if (a === 'usun-kod') chmura.usunZaproszenie(b.dataset.kod).catch(blad);
  if (a === 'usun-osobe' && potw()) { pewne = null; zmienRole(b.dataset.id, null); }
  if (a === 'opusc' && potw()) { pewne = null; opusc(z()._wl); }
  if (a === 'dlg') okno(b.dataset.typ, b.dataset.co ? { co: b.dataset.co } : {});
  if (a === 'glony') { const gl = { ...z().glony, on: !z().glony?.on }; zmien({ glony: gl }, { auto: true }); formularze(); rysuj(); info(gl.on ? tl('Włączone. Zacznij od pierwszego zadania.') : tl('Wyłączone. Plan jest taki jak wcześniej.')); }
  if (a === 'zamknij') $('#dlg').close();
  if (a === 'dom') { zmien({ metoda: 'dom' }, { auto: true }); wezZapasy(); formularze(); rysuj(); $('#z-metoda').focus(); }
  if (a === 'anuluj') { st.edyt = null; szkic = null; formPomiar(); }
  if (a === 'mierz') { location.hash = 'pomiary'; setTimeout(() => $('#p-' + b.dataset.k)?.focus(), 60); }
  if (a === 'edytuj') { const w = st.wp.find(q => q.id === b.dataset.id); if (w.typ === 'pomiar') { st.edyt = w; formPomiar(w); scrollTo(0, 0); } else okno(w.typ, w); }
  if (a === 'usun' && potw()) { pewne = null; usunWpis(b.dataset.id); }
  if (a === 'dodaj-el' || a === 'usun-el') { const l = b.dataset.l, n = szkicA(); if (!n) return; n[l] ||= []; a === 'dodaj-el' ? n[l].push(l === 'pokarmy' ? { typ: 'granulat', jak: 'g', g: null, d: null, h: null, szt: 1, proc: null } : { typ: 'kubelek', nazwa: '', media: null, przeplyw: null, zmierzony: null }) : n[l].splice(b.dataset.i, 1); rFzb(); rysuj(); }
  if (a === 'usun-zb' && potw()) { pewne = null; usunAkwarium(); }
  if (a === 'cofnij-to') { const co = cofnijTo; cofnijTo = null; $('#info').hidden = true; co?.(); }
  if (a === 'licznik') oknoLicznik();
  if (a === 'stany') oknoStany();
  if (a === 'stany-lista') listaStanow();
  if (a === 'stany-dalej') { const t = $('#dlg').scrollTop; stany.ile += 40; listaStanow(); $('#dlg').scrollTop = t; }
  if (a === 'stan') podgladStanu(+b.dataset.i);
  if (a === 'stan-akw') { $('#dlg').close(); przywrocAkwarium(stany.usun[b.dataset.i]); }
  if (a === 'kopia') { const u = URL.createObjectURL(new Blob([JSON.stringify({ zb: st.zb, wp: st.wp })], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = `akwarium-${lokalna(Date.now()).slice(0, 10)}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  if (a === 'wczytaj') $('#plik').click();
  if (a === 'wczytaj-start') $('#plik-start').click();
  if (a === 'csv') { const k = ['typ', ...S.POLA, 'glony', 'rodzaj', 'parow', 'l', 'ecW', 'co', 'uw'], t = [['data', ...k].join(';'), ...[...wp(), ...zmianyWpisy(z()).map(w => ({ ...w, uw: [opisZmiany(z(), w), w.uw].filter(Boolean).join('. ') }))].sort((x, y) => x.t - y.t).map(w => [lokalna(w.t).replace('T', ' '), ...k.map(q => (typeof w[q] === 'number' ? Jezyk.pole(w[q]) : `"${String(w[q] ?? '').replace(/"/g, '""')}"`))].join(';'))].join('\n'); try { await navigator.clipboard.writeText(t); info(tl('Skopiowane. Wklej do arkusza.')); } catch { info(tl('Przeglądarka nie pozwoliła skopiować.')); } }
});

// ── Start ───────────────────────────────────────────────────
let szkic = null; // niezapisany pomiar przeżywa przeładowanie po nowej wersji strony
document.addEventListener('input', e => { if (e.target.closest('#fpom')) { szkic = { pola: Object.fromEntries(new FormData($('#fpom'))), edyt: st.edyt?.id || null, id: st.id }; window.claude?.hot?.snapshot(() => ({ szkic })); } });
const oddajSzkic = () => { if (!szkic || szkic.id !== st.id || !z()) return; if (szkic.edyt) { st.edyt = st.wp.find(w => w.id === szkic.edyt) || null; if (st.edyt) formPomiar(st.edyt); } for (const [k, v] of Object.entries(szkic.pola || {})) { const e = $('#fpom')?.elements[k]; if (e) e.value = v; } };
function pokaz() {
  const w = pam.get('dyskowce-wybor'), byl = z();
  if (!byl || (st.sam && st.id !== w && st.zb.some(a => a.id === w))) { st.id = (st.zb.find(a => a.id === w) || st.zb[0])?.id ?? null; st.sam = st.id !== w; formularze(); }
  rysuj();
}
function zLokalnych() { const d = pam.get('dyskowce-dane') || { zb: [], wp: [] }; Object.assign(st, { zb: d.zb, wp: d.wp, zrodlo: 'lokalnie', gotZ: true, gotW: true }); $('#wcz-start').hidden = !!window.claude; stan(st.zb.length ? tl('Dane tylko w tej przeglądarce') : ''); pokaz(); oddajSzkic(); }
// Dane z konta (w Claude albo w Firebase); obie strony mają ten sam sposób odczytu i zapisu
function podlacz(kz, kw) {
  kolZ = kz; kolW = kw; st.zrodlo = 'db'; let padlo = false;
  const zegar = setTimeout(() => stan(tl('Nie mogę połączyć się z danymi, próbuję dalej')), 10000);
  const zle = () => { padlo = true; clearTimeout(zegar); stan(tl('Brak dostępu do danych. Otwórz stronę ponownie.')); $('#laduje').innerHTML = tl('<p>Nie udało się odczytać danych z Twojego konta.</p>'); };
  const ok = s => { if (!padlo && !s.metadata.fromCache && st.gotZ && st.gotW) { clearTimeout(zegar); if (/próbuję/.test($('#stan').textContent)) stan(''); } };
  const porz = l => [...l].sort((a, b) => (a.utw || 0) - (b.utw || 0));
  kolZ.onSnapshot(s => {
    if (s.metadata.fromCache && s.empty) return;
    const nowe = porz(s.docs.map(d => ({ ...S.czyste(naloz(structuredClone(d.data()), czeka[d.id])), id: d.id })));
    const inne = uporz(nowe) !== uporz(st.zb.filter(a => !a._wl));
    st.zb = [...nowe, ...st.zb.filter(a => a._wl)]; st.swieze = !s.metadata.fromCache; const pierwszy = !st.gotZ; st.gotZ = true; ok(s);
    if (inne) listaZb();
    if (inne) odswiezFormularze();
    if (pierwszy || inne) pokaz(); if (pierwszy) { oddajSzkic(); zPrzegladarki(); } uzgodnij();
  }, zle);
  kolW.orderBy('t', 'desc').limit(1000).onSnapshot(s => {
    if (s.metadata.fromCache && s.empty) return;
    const wp = S.dobreWpisy(s.docs.map(d => ({ ...d.data(), id: d.id }))), wspolne = new Set(st.zb.filter(a => a._wl).map(a => a.id)), inne = uporz(wp) !== uporz(st.wp.filter(w => !wspolne.has(w.aq)));
    st.wp = [...wp, ...st.wp.filter(w => wspolne.has(w.aq))]; const pierwszy = !st.gotW; st.gotW = true; ok(s); if (inne || pierwszy) pokaz(); if (pierwszy) { oddajSzkic(); zPrzegladarki(); }
  }, zle);
}
// Tekst do porównań, niezależny od kolejności pól
const uporz = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

// ── Konto Google (tylko poza Claude) ────────────────────────
let chmura = null, konto = null;
function zPrzegladarki() { // akwaria założone przed zalogowaniem
  const d = konto && st.gotZ && st.gotW ? pam.get('dyskowce-dane') : null; $('#przenies').hidden = !d?.zb?.length;
  if (d?.zb?.length) $('#przenies-t').textContent = tl`W tej przeglądarce są akwaria zapisane bez konta: ${d.zb.map(a => a.nazwa).join(', ')}. Przenieść je na konto ${konto.nazwa}?`;
}
async function przenies() {
  const d = pam.get('dyskowce-dane'); if (!d || !konto) return;
  try {
    for (const { id, ...a } of dopasujLok(d.zb)) if (!st.zb.some(q => q.id === id)) await kolZ.doc(id).set(a);
    for (const { id, ...w } of d.wp) if (!st.wp.some(q => q.id === id)) await kolW.doc(id).set(w);
    for (const e of pam.get('dyskowce-zmiany') || []) chmura.zapamietaj(konto.uid, { ...e, kto: konto.uid });
    localStorage.removeItem('dyskowce-dane'); localStorage.removeItem('dyskowce-zmiany'); $('#przenies').hidden = true; info(tl('Akwaria są na Twoim koncie.'));
  } catch (e) { blad(e); }
}
// Okno logowania: wejdz = logowanie, nowe = zakładanie konta, haslo = nowe hasło
const TRYBY = { wejdz: [tl('Zaloguj się'), tl('Zaloguj się e-mailem')], nowe: [tl('Załóż konto'), tl('Załóż konto')], haslo: [tl('Ustaw nowe hasło'), tl('Wyślij link')] };
let tryb = 'wejdz';
function oknoKonta(t) {
  if (!chmura) return info(tl('Logowanie wymaga internetu. Odśwież stronę i spróbuj ponownie.'));
  tryb = t; $('#k-t').textContent = TRYBY[t][0]; $('#k-ok').textContent = TRYBY[t][1]; $('#k-blad').textContent = '';
  const h = $('#k-haslo'); $('#k-haslo-pole').hidden = h.disabled = t === 'haslo'; h.minLength = t === 'nowe' ? 8 : 0; h.autocomplete = t === 'nowe' ? 'new-password' : 'current-password'; $('#k-min').hidden = t !== 'nowe';
  $('#k-google').hidden = t === 'haslo'; $('#k-opis').hidden = t !== 'haslo';
  for (const e of $$('#dlgk [data-a=tryb]')) e.hidden = e.dataset.tryb === t || (t === 'nowe' && e.dataset.tryb === 'haslo');
  if (!$('#dlgk').open) $('#dlgk').showModal();
}
const ZLE_DANE = tl('Zły e-mail lub hasło. Jeśli wcześniej logowałeś się kontem Google, użyj przycisku Google.');
const BLEDY = { 'invalid-credential': ZLE_DANE, 'wrong-password': ZLE_DANE, 'user-not-found': ZLE_DANE, 'email-already-in-use': tl('Konto z tym adresem już istnieje. Zaloguj się, użyj przycisku Google albo ustaw nowe hasło.'), 'invalid-email': tl('Sprawdź adres e-mail.'), 'weak-password': tl('Hasło jest za słabe. Wpisz co najmniej 8 znaków.'), 'too-many-requests': tl('Za dużo prób. Odczekaj kilka minut albo ustaw nowe hasło.'), 'network-request-failed': tl('Brak połączenia z internetem.'), 'operation-not-allowed': tl('Logowanie e-mailem nie jest jeszcze włączone.') };
$('#fk').addEventListener('submit', async e => {
  e.preventDefault(); const mail = $('#k-mail').value.trim(), haslo = $('#k-haslo').value, t = tryb; $('#k-ok').disabled = true; $('#k-blad').textContent = '';
  try {
    if (t === 'haslo') { await chmura.przypomnijHaslo(mail).catch(x => { if (x?.code !== 'auth/user-not-found') throw x; }); $('#dlgk').close(); info(tl('Jeśli jest konto z tym adresem, wysłaliśmy link. Sprawdź też spam.')); }
    else { await (t === 'nowe' ? chmura.zalozKonto(mail, haslo) : chmura.zalogujMailem(mail, haslo)); $('#dlgk').close(); if (t === 'nowe') info(tl('Konto założone. Potwierdź adres w wiadomości, którą wysłaliśmy.')); }
  } catch (x) { $('#k-blad').textContent = BLEDY[String(x?.code).replace('auth/', '')] || tl('Nie udało się. Spróbuj ponownie.'); }
  $('#k-ok').disabled = false;
});
$('#dlgk').addEventListener('close', () => ($('#k-haslo').value = ''));
async function zalogujSie() {
  if (!chmura) return info(tl('Logowanie wymaga internetu. Odśwież stronę i spróbuj ponownie.'));
  try { await chmura.zaloguj(); $('#dlgk').close(); } catch (e) {
    if (/popup-closed|cancelled-popup/.test(e?.code)) return;
    $('#k-blad').textContent = e?.code === 'auth/popup-blocked' ? tl('Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna.') : e?.code === 'auth/unauthorized-domain' ? tl('Ten adres nie jest jeszcze dopuszczony do logowania w Firebase.') : tl('Nie udało się zalogować. Spróbuj ponownie.');
  }
}
async function wylogujSie() {
  await oproznij();
  if (!(await chmura.wyloguj())) return info(tl('Są niewysłane zmiany. Połącz się z internetem i spróbuj ponownie.'));
  pam.set('dyskowce-konto', false); location.hash = 'dzis'; location.reload();
}
// ── Licznik odwiedzin ───────────────────────────────────────
// Przeglądarka pamięta tylko dzień, w którym ostatnio ją policzono ('nie' = urządzenie właściciela, nie liczy się). Przycisk z wynikami widzi tylko właściciel, dlatego okno jest wyłącznie po polsku.
const dzienPL = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
function policz() {
  const dzis = dzienPL(Date.now()), byl = pam.get('dyskowce-licznik');
  if (!chmura || location.hostname !== 'discuswater.pkmd.pl' || navigator.webdriver || document.hidden || byl === dzis || byl === 'nie' || !pam.set('dyskowce-licznik', dzis)) return;
  chmura.policz(dzis, !byl).catch(() => { if (pam.get('dyskowce-licznik') === dzis) pam.set('dyskowce-licznik', byl); }); // np. reguły jeszcze nieopublikowane
}
document.addEventListener('visibilitychange', () => setTimeout(policz, 5000));
async function pokazLicznik(uid) {
  if (!(await chmura.wlasciciel(uid))) return;
  pam.set('dyskowce-licznik', 'nie'); $('footer .aktual').insertAdjacentHTML('beforeend', '<button type="button" class="maly" data-a="licznik">Licznik odwiedzin</button>');
}
async function oknoLicznik() {
  oknoHtml('licznik', 'Licznik odwiedzin', '<p style="margin:0">Wczytuję…</p>'); const okno = dlgW;
  let l; try { l = await chmura.odwiedziny(); } catch { if (dlgW === okno) info('Nie udało się wczytać. Sprawdź internet i spróbuj ponownie.'); return; }
  if (dlgW !== okno || !$('#dlg').open) return;
  const pierwszy = Object.keys(l).sort()[0], dni = []; for (let t = Date.now(); pierwszy && dzienPL(t) >= pierwszy && dni.length < 30; t -= D) { const k = dzienPL(t); if (dni.at(-1)?.k !== k) dni.push({ k, n: l[k]?.n || 0, nowe: l[k]?.nowe || 0 }); }
  const max = Math.max(1, ...dni.map(d => d.n)), razem = Object.values(l).reduce((s, d) => s + (d.nowe || 0), 0), data = k => new Date(k + 'T12:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
  oknoHtml('licznik', 'Licznik odwiedzin', dni.length ? `<p style="margin:0"><b>Dziś: ${dni[0].n}</b><br>Różnych przeglądarek od ${data(pierwszy)}: ${razem}</p><ul class="licznik">${dni.map(d => `<li><span>${data(d.k)}</span><i style="width:${(100 * d.n) / max}%"></i><b>${d.n}</b><small>${d.nowe ? `nowe: ${d.nowe}` : ''}</small></li>`).join('')}</ul><p class="maly2" style="margin:0">Każda przeglądarka liczy się raz dziennie. Ta sama osoba na telefonie i komputerze to dwie. Twoje urządzenia, na których jesteś zalogowany, się nie liczą.</p>` : '<p style="margin:0">Nikogo jeszcze nie policzono.</p>');
}
async function startKonta() {
  if (!(await import('./config.js').catch(() => null))?.firebaseConfig) return zLokalnych(); // bez skonfigurowanej bazy działa jak dotąd
  try { chmura = await import('./chmura.js?v=' + WERSJA); } catch { // bez internetu albo plik otwarty z dysku
    if (!pam.get('dyskowce-konto')) return zLokalnych();
    stan(tl('Brak połączenia')); $('#laduje').innerHTML = tl('<p>Nie mogę połączyć się z Twoim kontem. Sprawdź internet i odśwież stronę.</p>'); return;
  }
  chmura.naBlad(blad); $('#konto').hidden = false; rysuj(); setTimeout(policz, 5000); // chwila na rozpoznanie konta właściciela
  try { await chmura.dokonczLogowanie(); } catch { info(tl('Nie udało się zalogować. Spróbuj ponownie.')); }
  chmura.naKonto(k => {
    if (konto) return; // po wylogowaniu strona się przeładowuje
    if (!k) { if (st.zrodlo !== 'lokalnie') zLokalnych(); return; }
    konto = k; pam.set('dyskowce-konto', true); Object.assign(st, { zb: [], wp: [], id: null, gotZ: false, gotW: false, edyt: null }); szkic = null; stan(k.nazwa); st.gotO = false;
    $('#konto').textContent = tl('Wyloguj'); $('#konto').dataset.a = 'wyloguj'; if (location.hash === '#start') location.hash = 'dzis'; rysuj(); podlacz(k.zb, k.wp); podlaczWspolne(); pokazLicznik(k.uid); st.doPrzywr = undefined; const dzis = lokalna(Date.now()).slice(0, 10); if (pam.get('dyskowce-sprzatanie') !== dzis) { pam.set('dyskowce-sprzatanie', dzis); chmura.sprzatnij(k.uid, Date.now() - C.DNI * D); } if (pam.get('dyskowce-dolacz')) { $('#dlgk').close(); oknoKod(); }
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
