/* WDIF · Barre de comparaison des propositions sur petit écran (22 décembre 2026)
   Sur téléphone, la barre cachait le bas de la page pendant la lecture. Elle s'efface quand on descend,
   revient dès qu'on remonte, et reste là en haut et en bas de page. En haut, elle s'efface aussi quand elle
   couvrirait un bouton du premier écran (petits téléphones, téléphone à l'horizontale). Sur ordinateur, rien ne change. */
(() => {
  const barre = document.querySelector('.propbar');
  if (!barre) return;
  const petit = matchMedia('(max-width: 900px), (max-height: 560px)');
  const cacher = v => barre.classList.toggle('est-cachee', v);
  let y = Math.max(0, scrollY);

  // Position dans la page sans les animations d'arrivée (offset… ignore les transformations)
  const place = e => { let h = 0, g = 0; for (let n = e; n; n = n.offsetParent) { h += n.offsetTop; g += n.offsetLeft; } return { h, g, b: h + e.offsetHeight, d: g + e.offsetWidth }; };
  const couvre = () => {
    const h = barre.offsetTop, g = (innerWidth - barre.offsetWidth) / 2;
    return [...document.querySelectorAll('[class*="-hero"] .btn')].some(e => {
      const p = place(e);
      return p.b > h && p.h < h + barre.offsetHeight && p.d > g && p.g < g + barre.offsetWidth;
    });
  };

  function suivre() {
    const n = Math.max(0, scrollY);
    const fin = n + innerHeight > document.documentElement.scrollHeight - 120;
    if (petit.matches && n < 24 && !barre.querySelector(':focus-visible')) { cacher(couvre()); y = n; return; }
    if (!petit.matches || fin || barre.querySelector(':focus-visible')) { cacher(false); y = n; return; }
    if (Math.abs(n - y) < 8) return;
    cacher(n > y);
    y = n;
  }

  addEventListener('scroll', suivre, { passive: true });
  addEventListener('resize', suivre);
  barre.addEventListener('focusin', () => cacher(false));
  document.fonts.ready.then(suivre);
})();
