// Przywracanie wcześniejszego stanu akwarium. Przed każdą zmianą zapisuje się zdarzenie:
// { id, t, aq, co, typ, kto, przed: { zb: { pole: wartość }, wp: { id: wpis } } }, gdzie null znaczy „tego jeszcze nie było”.
// Usunięcie akwarium (co: 'usunAkw') ma w przed.akw całe akwarium, a w przed.wp jego wpisy.
if (typeof Silnik === 'undefined') globalThis.Silnik = require('./silnik.js'); // testy w Node
const Cofanie = (() => {
  const DNI = 30;
  // Lokalizacja i uprawnienia osób nie wracają, bo zmieniałoby to, kto widzi akwarium
  const sledzi = k => k.startsWith('hist.') || k === 'nazwa' || k === 'zapasy' || Silnik.DANE.includes(k);
  const tekst = v => JSON.stringify(v ?? null, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
  const rowne = (a, b) => tekst(a) === tekst(b);
  const pole = (a, k) => (k.startsWith('hist.') ? a.hist?.[k.slice(5)] : a[k]) ?? null;
  const bezId = w => { if (!w) return null; const { id, ...o } = w; return o; };
  // Co trzeba zapisać, żeby cofnąć podane zdarzenia: { zb: { pole: wartość }, wp: { id: wpis albo null } }.
  // Historia danych nigdy nie znika: zmiana, której wtedy nie było, dostaje us: true, a dane pierwotne zostają.
  function roznice(a, wpisy, zdarzenia) {
    const zb = {}, wp = {}, teraz = new Map(wpisy.map(w => [w.id, bezId(w)]));
    for (const e of zdarzenia.filter(e => e.co !== 'usunAkw').sort((x, y) => x.t - y.t)) { // liczy się najstarsza zapamiętana wartość
      for (const [k, v] of Object.entries(e.przed?.zb || {})) if (sledzi(k) && !(k in zb)) zb[k] = v ?? null;
      for (const [id, w] of Object.entries(e.przed?.wp || {})) if (!(id in wp)) wp[id] = w ? { ...bezId(w), aq: a.id } : null;
    }
    for (const k of Object.keys(zb)) {
      const byl = pole(a, k);
      if (k.startsWith('hist.') && zb[k] === null) { if (!byl || byl.pierw || byl.us) { delete zb[k]; continue; } zb[k] = { ...byl, us: true }; }
      if (rowne(zb[k], byl)) delete zb[k];
    }
    for (const id of Object.keys(wp)) if (rowne(wp[id], teraz.get(id))) delete wp[id];
    return { zb, wp };
  }
  // Obecne wartości tych samych pól i wpisów, czyli stan przed zapisaniem różnic
  const obecne = (a, wpisy, { zb = {}, wp = {} }) => ({ zb: Object.fromEntries(Object.keys(zb).filter(sledzi).filter(k => !rowne(pole(a, k), zb[k])).map(k => [k, pole(a, k)])), wp: Object.fromEntries(Object.keys(wp).map(id => [id, bezId(wpisy.find(w => w.id === id))])) });
  const puste = r => !Object.keys(r.zb).length && !Object.keys(r.wp).length;
  const swieze = (l, teraz) => l.filter(e => e.t > teraz - DNI * Silnik.DZIEN);
  return { DNI, roznice, obecne, puste, swieze, bezId };
})();
if (typeof module !== 'undefined') module.exports = Cofanie;
