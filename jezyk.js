// Języki. Źródłem jest polski tekst w kodzie, a słowniki (jezyk-en.js, jezyk-tr.js) przypisują mu tłumaczenia.
// tl`Podmień ${l} l wody` szuka w słowniku klucza „Podmień {0} l wody”. Szablon z HTML dzieli się na kawałki tekstu między znacznikami.
// Nowy język: dopisz go w LISTA i dodaj plik jezyk-<kod>.js. Komplet tłumaczeń sprawdza test.js.
const Jezyk = (() => {
  const LISTA = { pl: ['Polski', 'pl-PL'], en: ['English', 'en-GB'], tr: ['Türkçe', 'tr-TR'] };
  const strona = typeof document !== 'undefined';
  let kod = 'pl';
  if (strona) {
    const zAdresu = new URLSearchParams(location.search).get('lang');
    try { if (LISTA[zAdresu]) localStorage.setItem('dyskowce-jezyk', zAdresu); kod = localStorage.getItem('dyskowce-jezyk') || kod; } catch { kod = zAdresu; }
    if (!LISTA[kod]) kod = 'pl';
    if (zAdresu) { const u = new URL(location); u.searchParams.delete('lang'); history.replaceState(null, '', u); }
    document.documentElement.lang = kod;
    if (kod !== 'pl') document.write(`<script src="jezyk-${kod}.js${new URL(document.currentScript.src).search}"><\/script>`); // przed resztą skryptów
  }
  const slownik = {}; // wypełnia go jezyk-<kod>.js

  const W_ZDANIU = /^<\/?(b|a|i|em|strong)\b/i, ATRYBUTY = /(\s(?:aria-label|placeholder|title|alt|label)=")([^"]*)(")/g;
  const pusty = s => !/\p{L}{2}/u.test(s.replace(/<[^>]*>|\{\d+\}/g, ''));
  // Klucz kawałka: miejsca na wartości numerowane od zera, znaczniki z atrybutami skrócone do <a0>
  function kawalek(s, szukaj) {
    if (/^\s*(<a\b[^>]*>[^<]*<\/a>\s*){2,}$/.test(s)) return s.replace(/(<a\b[^>]*>)([^<]*)(<\/a>)/g, (_, a, t, b) => a + kawalek(t, szukaj) + b); // same odnośniki, np. menu
    const [, przod, srodek, tyl] = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const cale = srodek.match(/^<(b|a|i|em|strong)\b[^>]*>([\s\S]*)<\/\1>$/i);
    if (cale && !new RegExp(`<\\/?${cale[1]}\\b`, 'i').test(cale[2])) { const i = srodek.indexOf(cale[2], srodek.indexOf('>') + 1); return przod + srodek.slice(0, i) + kawalek(cale[2], szukaj) + srodek.slice(i + cale[2].length) + tyl; }
    if (pusty(srodek)) return s;
    const w = [], zn = [];
    const klucz = srodek.replace(/<[^>]*>|\{\d+\}/g, x => (x[0] === '{' ? `{${w.push(x) - 1}}` : / /.test(x) ? `<${x.match(/\w+/)[0]}${zn.push(x) - 1}>` : x)).replace(/\s+/g, ' ');
    const t = szukaj(klucz); if (t === undefined) return s;
    return przod + t.replace(/<[a-z]+(\d+)>/g, (_, n) => zn[n]).replace(/\{(\d+)\}/g, (_, n) => w[n]) + tyl;
  }
  function przeloz(html, szukaj) {
    let wynik = '', bufor = '';
    const oproznij = () => { if (bufor) wynik += kawalek(bufor, szukaj); bufor = ''; };
    for (const x of html.split(/(<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<\/?[a-z](?:"[^"]*"|[^">])*>)/i)) {
      if (!/^<[/!a-z]/i.test(x)) bufor += x;
      else if (W_ZDANIU.test(x)) bufor += x.replace(ATRYBUTY, (_, a, v, b) => a + kawalek(v, szukaj) + b);
      else { oproznij(); wynik += x.replace(ATRYBUTY, (_, a, v, b) => a + kawalek(v, szukaj) + b); }
    }
    oproznij(); return wynik;
  }
  const wSlowniku = k => (Object.hasOwn(slownik, k) ? slownik[k] : undefined), gotowe = new Map();
  function tl(s, ...w) {
    if (kod === 'pl') return typeof s === 'string' ? s : s.reduce((a, b, i) => a + w[i - 1] + b);
    const zrodlo = typeof s === 'string' ? s : s.reduce((a, b, i) => `${a}{${i - 1}}${b}`);
    let cz = gotowe.get(zrodlo); if (!cz) gotowe.set(zrodlo, (cz = przeloz(zrodlo, wSlowniku).split(/\{(\d+)\}/)));
    const t = cz.map((x, i) => (i % 2 ? w[x] : x)).join('');
    return kod === 'en' && w.length ? t.replace(/(^|[^\d.,–])1 (day|hour|time|gram)s\b/g, '$11 $2') : t;
  }
  return {
    LISTA, kod, lokale: LISTA[kod][1], slownik, przeloz, tl,
    // Przecinek w liczbach zostaje tam, gdzie się go używa. Bez odstępów co trzy cyfry, bo 1,280 znaczyłoby co innego.
    liczba: (v, m = 1) => v.toLocaleString(LISTA[kod][1], { maximumFractionDigits: m, useGrouping: kod === 'pl' ? undefined : false }),
    pole: v => (kod === 'en' ? String(v) : String(v).replace('.', ',')),
    strona() { // tekst wpisany na stałe w index.html
      if (kod !== 'pl') {
        document.title = tl('Woda dla dyskowców');
        for (const e of document.querySelectorAll('body > header, body > main, body > footer, body > dialog')) e.innerHTML = przeloz(e.innerHTML, wSlowniku);
        for (const e of document.querySelectorAll('img[data-jezyk]')) e.src = e.getAttribute('src').replace(/\.webp$/, `-${kod}.webp`);
      }
      if (kod !== 'pl') { const w = document.querySelector('#wersja'); w.textContent = `${tl('wersja')} ${w.textContent.match(/[\d.]+/)[0]}`; }
      for (const e of document.querySelectorAll('.jezyki')) e.innerHTML = Object.entries(LISTA).map(([k, [n]]) => `<button type="button" class="maly" data-a="jezyk" data-kod="${k}" lang="${k}"${k === kod ? ' aria-pressed="true"' : ''}>${n}</button>`).join('');
      document.documentElement.classList.remove('czeka');
    },
  };
})();
const tl = Jezyk.tl;
if (typeof module !== 'undefined') module.exports = Jezyk;
