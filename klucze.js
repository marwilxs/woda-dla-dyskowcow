// Zbiera wszystkie teksty do tłumaczenia: tl`...` i tl('...') ze skryptów oraz tekst z index.html.
// Użycie: node klucze.js en wypisuje brakujące klucze słownika. Korzysta z tego test.js.
const fs = require('fs'), J = require('./jezyk.js'), czytaj = p => fs.readFileSync(__dirname + '/' + p, 'utf8');
const BEZ = /^(pokarmy|filtry)\.|^data\/|^class=|^(selected|checked|open)$|^akwarium-|^wersja [\d.]+$|^(CaCl₂|NaHCO₃|K₂SO₄|MgSO₄|MgCl₂|CaSO₄)[^ ]*$|^var\(|^(pH|KH|GH|RO|µS\/cm|NO₃|NO₃-N|E-mail|\{0\} mg\/l|\{0\} → \{1\} µS\/cm|np\. ABCD-2345)$/;
// Czyta szablon od znaku ` i zwraca [tekst z {0}, {1}, pozycja za szablonem]
function szablon(s, i) {
  let t = '', n = 0;
  for (i++; s[i] !== '`'; i++) {
    if (s[i] === '\\') { t += s[i + 1] === 'n' ? '\n' : s[i + 1]; i++; }
    else if (s[i] === '$' && s[i + 1] === '{') { t += `{${n++}}`; i = wyrazenie(s, i + 2); }
    else t += s[i];
  }
  return [t, i + 1];
}
function napis(s, i) { const q = s[i]; let t = ''; for (i++; s[i] !== q; i++) t += s[i] === '\\' ? s[++i] : s[i]; return [t, i + 1]; }
function wyrazenie(s, i) { // do pasującego }
  for (let g = 0; ; ) {
    if (s[i] === '`') i = szablon(s, i)[1];
    else if (s[i] === "'" || s[i] === '"') i = napis(s, i)[1];
    else if (s[i] === '}' && !g) return i;
    else { g += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0; i++; }
  }
}
const klucze = new Set(['wersja', 'Akwarium', 'Sześciokątne', 'Narożne, starsze modele']), dodaj = k => { if (!BEZ.test(k)) klucze.add(k); };
for (const p of ['jezyk.js', 'app.js', 'silnik.js', 'baza.js', 'sponsorzy.js', 'akwaria.js', 'testy.js', 'testy-ekran.js', 'chmura.js', 'grafika.js', 'cofanie.js']) {
  const s = czytaj(p);
  for (const m of s.matchAll(/\btl(`|\((?='))/g)) if (p !== 'jezyk.js' || m[1] === '(') J.przeloz((m[1] === '`' ? szablon(s, m.index + 2) : napis(s, m.index + 3))[0], dodaj);
}
for (const m of czytaj('index.html').matchAll(/<(header|main|footer|dialog)[\s\S]*?<\/\1>/g)) J.przeloz(m[0], dodaj);
module.exports = [...klucze];
if (require.main === module) { const k = process.argv[2]; if (k) require(`./jezyk-${k}.js`); console.log(module.exports.filter(x => !k || !Object.hasOwn(J.slownik, x)).join('\n')); }
