// Gotowe zbiorniki do wyboru. Wymiary i litry ze stron diversa.com.pl i aquael.pl, sprawdzone 25.12.2026.
// Pozycja: [seria, długość, szerokość, wysokość, litry podane przez producenta, kształt]; ten sam wymiar w kilku kolorach lub zestawach jest raz.
if (typeof Jezyk === 'undefined') Object.assign(globalThis, { Jezyk: require('./jezyk.js') }, { tl: require('./jezyk.js').tl }); // testy w Node
const Akwaria = (() => {
  const GRUPY = {
    Diversa: [
      ...[[15, 15, 15, 3], [20, 20, 25, 10], [30, 20, 20, 12], [25, 25, 30, 19], [40, 25, 25, 25], [30, 30, 35, 31], [50, 25, 30, 37.5], [50, 30, 30, 45], [50, 30, 35, 53], [60, 30, 30, 54], [60, 30, 35, 63],
        [80, 30, 40, 96], [80, 35, 35, 98], [80, 35, 40, 112], [80, 35, 45, 126], [80, 40, 40, 128], [100, 40, 40, 160], [100, 40, 45, 180], [100, 40, 50, 200], [120, 40, 50, 240], [100, 50, 50, 250], [120, 50, 50, 300],
        [150, 50, 50, 375], [150, 50, 60, 450], [160, 60, 60, 576], [200, 60, 60, 720], [200, 80, 60, 960]].map(x => ['Akwarium', ...x]),
      ['Sześciokątne', 29, 29, 30, 17.5, 'inny'],
      ...[[60, 30, 36, 65], [60, 40, 36, 86], [90, 45, 45, 182], [90, 60, 45, 243], [100, 60, 50, 300], [120, 60, 50, 360], [150, 60, 50, 450]].map(x => ['Optiwhite', ...x]),
      ...[[80, 35, 47, 112], [100, 40, 57, 200], [120, 40, 57, 240], [100, 50, 57, 250], [120, 50, 57, 300]].map(x => ['Fine Line', ...x]),
    ],
    Aquael: [
      ['Shrimp Set 10', 20, 20, 25, 10], ['Shrimp Set 20, OptiBent 20', 25, 25, 30, 19], ['Shrimp Set 30, OptiBent 30', 29, 29, 35, 29], ['Shrimp Set Duo 35', 35, 35, 40, 49], ['OptiBent 70, Opti Tank Rounded 70', 39, 39, 45, 68],
      ['Leddy 40, Classic Box 40', 41, 25, 25, 25], ['Classic Box 40 Oval', 41, 25, 25, 20, 'owal'], ['Leddy XL 40', 41, 25, 35, 35], ['Akwarium Rect. 50', 50, 30, 30, 45],
      ['Leddy 60, Classic Box 60, Opti Tank 60', 60, 30, 30, 54], ['Classic Box 60 Oval', 60, 30, 30, 45, 'owal'], ['Leddy XL 60', 60, 30, 40, 72], ['Ultrascape 60, Opti Tank Scape 60', 60, 30, 36, 64.8], ['Hexa Set II', 41, 41, 60, 60, 'inny'],
      ['Leddy 75', 75, 35, 40, 105], ['Classic Box 80, Opti Tank 80', 80, 35, 40, 112], ['Classic Box 80 Oval', 80, 35, 40, 102, 'owal'], ['Glossy ST 80', 80, 35, 54, 125], ['Opti Set 125, Neo Set 125', 81, 36, 51, 125],
      ['Opti Set 130, Neo Set 130', 61, 41, 60.5, 130], ['Glossy ST Cube', 50, 50, 63, 135], ['Opti Tank 100, Akwarium Rect. 100', 100, 40, 50, 200], ['Opti Set 200, Neo Set 200', 101, 41, 56, 200], ['Glossy ST 100', 100, 40, 63, 215],
      ['Akwarium Rect. 120', 120, 40, 50, 240], ['Opti Set 240, Neo Set 240', 121, 41, 56, 240], ['Ultrascape 90, Opti Tank Scape 90', 90, 60, 45, 243], ['Glossy ST 120', 120, 40, 63, 260], ['Akwarium Rect. 150', 150, 50, 50, 375], ['Glossy ST 150', 150, 50, 63, 405],
    ],
    // Nie ma ich dziś w sklepie Diversy; wymiary i litry z ofert sprzedawców
    'Narożne, starsze modele': [
      ['Delta', 57, 57, 40, 80, 'narozne'], ['Delta', 72, 72, 50, 170, 'narozne'], ['Delta', 85, 85, 50, 210, 'narozne'], ['Diversa Trio', 57, 57, 40, 70, 'narozne'],
    ],
  };
  const f = Jezyk.pole;
  const LISTA = Object.entries(GRUPY).flatMap(([grupa, l]) => l.map(([seria, dl, szer, wys, poj, ksztalt = 'prostokat']) => ({ id: `${grupa === 'Narożne, starsze modele' ? 'n' : grupa}-${seria.split(',')[0]}-${dl}x${szer}x${wys}`.toLowerCase().replace(/ /g, '-'), grupa, nazwa: `${tl(seria)}, ${f(poj)} l, ${f(dl)} × ${f(szer)} × ${f(wys)} cm`, dl, szer, wys, poj, ksztalt })))
    .sort((a, b) => a.poj - b.poj);
  return { GRUPY: Object.keys(GRUPY), LISTA, znajdz: id => LISTA.find(x => x.id === id) };
})();
if (typeof module !== 'undefined') module.exports = Akwaria;
