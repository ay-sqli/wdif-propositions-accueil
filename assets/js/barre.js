/* WDIF · Barre de comparaison des propositions sur petit écran (22 décembre 2026)
   Sur téléphone, la barre cachait le bas de la page pendant la lecture. Elle s'efface quand on descend,
   revient dès qu'on remonte, et reste là en haut et en bas de page. Sur ordinateur, rien ne change. */
(() => {
  const barre = document.querySelector('.propbar');
  if (!barre) return;
  const petit = matchMedia('(max-width: 900px), (max-height: 560px)');
  const cacher = v => barre.classList.toggle('est-cachee', v);
  let y = Math.max(0, scrollY);

  function suivre() {
    const n = Math.max(0, scrollY);
    const fin = n + innerHeight > document.documentElement.scrollHeight - 120;
    if (!petit.matches || n < 24 || fin || barre.querySelector(':focus-visible')) { cacher(false); y = n; return; }
    if (Math.abs(n - y) < 8) return;
    cacher(n > y);
    y = n;
  }

  addEventListener('scroll', suivre, { passive: true });
  addEventListener('resize', suivre);
  barre.addEventListener('focusin', () => cacher(false));
})();
