// Rysunki: ikony, akwarium z rybami, zegary parametrów i naczynia w przepisie. Liczby dostaje gotowe, sam nic nie wylicza o wodzie.
const Grafika = (() => {
  const IKONY = {
    dzis: '<path d="M12 3C12 3 5.5 10.2 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.2 12 3 12 3Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    pomiary: '<path d="M9 3h6M10 3v6.5L5 18.2A1.9 1.9 0 0 0 6.7 21h10.6a1.9 1.9 0 0 0 1.7-2.8L14 9.5V3"/><path d="M7.5 15h9"/>',
    woda: '<path d="M4.5 8h15l-1.7 11.3a2 2 0 0 1-2 1.7H8.2a2 2 0 0 1-2-1.7Z"/><path d="M5 8a7 5 0 0 1 14 0M5.6 13c2-1.2 4.3 1.2 6.4 0s4.4-1.2 6.4 0"/>',
    akwarium: '<path d="M3 5v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5M3 8h18"/><path d="M15.5 14c-1.8 2.6-5.7 2.6-7.5 0 1.8-2.6 5.7-2.6 7.5 0Zm0 0 2-1.8v3.6Z"/>',
    raport: '<path d="M6 3h8l4 4v14H6Z"/><path d="M9 12h6M9 16h6M14 3v4h4"/>',
    wiedza: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5ZM12 6.5V20"/>',
    instrukcja: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 16.8v.1"/>',
    olowek: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19Z"/><path d="M13.5 7l3.5 3.5"/>',
    alarm: '<path d="M12 3.5 21.5 20h-19Z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    uwaga: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16.2v.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.7v.1"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.7L16 9.5"/>',
    kalendarz: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
    karma: '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 7.5v.1M12 5.5v.1M16 7.5v.1M12 8.5v.1"/>',
    probowka: '<path d="M8 3h8M9 3v14.5a3 3 0 0 0 6 0V3M9 11h6"/>',
    wzrost: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>',
    tarcza: '<path d="M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.5-1.7-7.5-5-7.5-9.5V6Z"/><path d="M9 12l2.2 2.2L15.2 10"/>',
    czaszka: '<path d="M5 11a7 7 0 1 1 14 0c0 2.5-1.3 4-3 5v3.5H8V16c-1.7-1-3-2.5-3-5Z"/><path d="M9.3 11.5v.1M14.7 11.5v.1M12 16.5v3"/>',
    filtr: '<rect x="6" y="7" width="12" height="14" rx="2.5"/><path d="M9 7V3h3M15 7V4.5M6 12h12M6 16.5h12"/>',
    obrot: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>',
    para: '<path d="M4 20h16M7 16c-2-2.5 2-4 0-7s1-4 1-5M12 16c-2-2.5 2-4 0-7s1-4 1-5M17 16c-2-2.5 2-4 0-7s1-4 1-5"/>',
    serwis: '<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5L15 12l-3-3Z"/>',
    lisc: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15ZM5 19 13 11"/>',
  };
  const ik = n => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${IKONY[n] || IKONY.info}</svg>`;

  // Ten sam rytm po każdym przerysowaniu: opóźnienie wynika z zegara, więc ryby nie przeskakują
  const opoznienie = (t, faza) => `-${(((Date.now() / 1000) + faza) % (2 * t)).toFixed(2)}s`;
  const lisc = (x, h, k, i) => `<svg class="lisc" style="--x:${x}%;--h:${h}%;--o:${opoznienie(5, i * 1.3)}" viewBox="0 0 40 200" preserveAspectRatio="none" aria-hidden="true"><path d="M16 200C-6 130 0 50 22 0C42 60 42 130 24 200Z" fill="${k}"/><path d="M20 200C16 130 18 60 22 14" fill="none" stroke="#ffffff40" stroke-width="2"/></svg>`;
  // a = akwarium, p = plan, opis = tekst dla czytników, etykieta = napis przy poziomie po podmianie
  function akwarium(a, p, { opis, etykieta, podpis }) {
    const prop = Math.max(1.35, Math.min(2.3, a.dl / a.wys || 1.8)), n = Math.min(14, Math.round(a.ile || 0)), pas = p.x * 100;
    const w = Math.max(10.5, Math.min(21, 22 - n * 0.8)), wys = w * prop / 0.93, dol = 92 - wys, gora = Math.min(Math.max(8, pas - wys * 0.45), Math.max(8, dol - 26));
    const ryby = Array.from({ length: n }, (_, i) => {
      const u = (i * 0.618 + 0.13) % 1, y = gora + (dol - gora) * ((i + 0.5) / n), t = 26 + ((i * 7) % 17), sr = u * (100 - w), zas = 26 + ((i * 13) % 30), od = Math.max(1, sr - zas), do_ = Math.min(99 - w, sr + zas), r = w * (0.86 + ((i * 5) % 4) * 0.07);
      return `<div class="ryba" style="--y:${y.toFixed(1)}%;--w:${r.toFixed(1)}%;--a:${od.toFixed(1)}cqw;--b:${do_.toFixed(1)}cqw;--s:${sr.toFixed(1)}cqw;--f:${i % 3 === 1 ? -1 : 1};--t:${t}s;--t2:${3 + (i % 4) * 0.7}s;--o:${opoznienie(t, i * 9.7)}"><svg viewBox="-100 -118 240 236"><use href="#${i % 3 === 1 ? 'dysk2' : 'dysk'}" x="-100" y="-118" width="240" height="236"/></svg></div>`;
    }).join('');
    return `<div><div class="zbiornik" role="img" aria-label="${opis}" style="--prop:${prop.toFixed(2)};--pas:${pas.toFixed(1)}%"><div class="wn"><i class="smuga"></i><i class="smuga"></i>
      ${a.drewno ? '<svg class="korzen" viewBox="0 0 300 260" preserveAspectRatio="none" aria-hidden="true"><path d="M60 260C76 190 130 176 128 96C124 60 96 40 70 34C112 34 142 52 154 84C166 40 206 20 262 0C222 40 190 74 192 124C196 180 216 200 214 260Z" fill="#4b2a1c"/><path d="M128 96C124 60 96 40 70 34C112 34 142 52 154 84C160 150 130 190 124 260H60C76 190 130 176 128 96Z" fill="#7b4c33"/></svg>' : ''}
      ${a.wystroj === 'ozdobne' ? '<svg class="ziemia" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46Q150 8 320 48T600 34V100H0Z" fill="#c69a63"/><path d="M0 46Q150 8 320 48T600 34V50Q450 74 310 64T0 62Z" fill="#edcf9c"/></svg>' : ''}
      ${a.rosliny ? [[2, 58, '#176a45'], [5.5, 74, '#2a9a62'], [10, 44, '#1f7f52'], [89, 60, '#1f7f52'], [93.5, 46, '#33a96e']].map((l, i) => lisc(...l, i)).join('') : ''}${ryby}
      ${a.napow ? [0, 1, 2, 3, 4, 5, 6].map(i => { const t = 5 + (i % 3); return `<i class="babel" style="--x:${84 + ((i * 5) % 7)}%;--w:${7 + (i % 3) * 4}px;--t:${t}s;--o:${opoznienie(t, i * 1.7)};--s:${-i * 26}px"></i>`; }).join('') : ''}
      <div class="do${pas < 16 ? ' plytko' : ''}"><span>${etykieta}</span></div><div class="ubytek"></div>
      <svg class="fala" viewBox="0 0 800 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0V5${'q25 -7 50 0t50 0'.repeat(8)}V0Z" fill="currentColor"/></svg></div>${a.oslona !== 'otwarte' ? `<div class="pokrywa${a.oslona === 'szczelna' ? '' : ' szcz'}"></div>` : ''}</div><p class="podpis">${podpis}</p></div>`;
  }

  // Zegar: łuk skali, na nim zakres docelowy i kropka z wynikiem
  const OD_ZERA = { nh4: [0.1, 1], no2: [0.03, 0.3] };
  function skala(k, [od, d]) {
    if (OD_ZERA[k]) return { zak: [0, OD_ZERA[k][0]], min: 0, max: OD_ZERA[k][1] };
    if (!od) return { zak: [0, d || 0.5], min: 0, max: d ? d * 2.5 : 4 };
    if (od === d) { od *= 0.92; d *= 1.08; }
    const m = Math.max(d - od, d * 0.12); return { zak: [od, d], min: Math.max(0, od - m), max: d + m };
  }
  const LUK = 'M10 50A40 40 0 0 1 90 50', KOLOR = { alarm: 'var(--akc)', uwaga: 'var(--uw)', info: 'var(--cichy)', ok: 'var(--ok)' };
  function zegar(k, v, cel, ocena) {
    if (!cel) return '';
    const { zak, min, max } = skala(k, cel), u = x => Math.max(0, Math.min(1, (x - min) / (max - min))), [z0, z1] = zak.map(u), pkt = q => `${(50 - 40 * Math.cos(Math.PI * q)).toFixed(2)} ${(50 - 40 * Math.sin(Math.PI * q)).toFixed(2)}`;
    return `<svg class="zegar" viewBox="0 0 100 58" aria-hidden="true"><path d="${LUK}" stroke="var(--linia)"/><path d="M${pkt(z0)}A40 40 0 0 1 ${pkt(z1)}" stroke="var(--ok)" opacity=".45"/>${typeof v === 'number' ? `<g class="wsk" style="--kat:${(u(v) * 180 - 90).toFixed(1)}deg"><circle cx="50" cy="10" r="8" fill="${KOLOR[ocena] || KOLOR.ok}" stroke="var(--karta)" stroke-width="3"/></g>` : ''}</svg>`;
  }

  // Naczynie w przepisie: woda w kanistrze, kran, butelka albo słoik z minerałem
  function naczynie(j, nazwa) {
    if (j === 'g') return '<svg viewBox="0 0 80 88" aria-hidden="true"><rect x="20" y="6" width="40" height="13" rx="5" fill="#d8391b"/><path d="M22 19H58Q66 24 66 34V74Q66 82 58 82H22Q14 82 14 74V34Q14 24 22 19Z" fill="#fff" stroke="#9cc9cd" stroke-width="2.500"/><path d="M16 46Q28 40 40 46T64 45V73Q64 80 57 80H23Q16 80 16 73Z" fill="#f5b942"/><path d="M50 80Q64 80 64 73V45Q57 48 52 47Z" fill="#c98a1c" opacity=".5"/><path d="M22 32V60" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>';
    const k = /kran/i.test(nazwa) ? ['#7cc4e8', '#3d8fc0'] : /butel/i.test(nazwa) ? ['#a7dcc0', '#4aa37a'] : ['#6fd6dc', '#1596a5'];
    return `<svg viewBox="0 0 80 88" aria-hidden="true"><rect x="47" y="4" width="17" height="11" rx="4" fill="#07626f"/><path d="M16 26Q16 16 26 16H60Q68 16 68 26V74Q68 82 60 82H20Q12 82 12 74V32Z" fill="#fff" stroke="#9cc9cd" stroke-width="2.500"/><path d="M14 40Q27 34 40 40T66 39V73Q66 80 59 80H21Q14 80 14 73Z" fill="${k[0]}"/><path d="M52 80H59Q66 80 66 73V39Q58 43 52 42Z" fill="${k[1]}" opacity=".55"/><path d="M24 25H40" stroke="#07626f" stroke-width="5" stroke-linecap="round"/><path d="M21 47V68" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/></svg>`;
  }

  // Liczba dobiega do wartości po wejściu na ekran
  function licz(e) {
    const cel = parseInt(e?.textContent, 10); if (!(cel > 1) || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const w = e.firstChild, koniec = w.data, t0 = performance.now(), krok = t => { const u = Math.min(1, (t - t0) / 900); w.data = u < 1 ? Math.round(cel * (1 - (1 - u) ** 3)) : koniec; if (u < 1 && e.isConnected) requestAnimationFrame(krok); };
    setTimeout(() => { w.data = koniec; }, 1500); requestAnimationFrame(krok);
  }
  return { ik, akwarium, zegar, naczynie, licz };
})();
