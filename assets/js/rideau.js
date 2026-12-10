/* WDIF · Proposition A · Pied de page en rideau (10 décembre 2026)
   Le rideau n'est activé que si le pied de page tient en entier sous l'en-tête réduit (68 px) :
   sinon le haut du pied de page (sa frise) resterait caché sous le menu. */
(() => {
  const pied = document.querySelector('.a-footer');
  if (!pied) return;
  const racine = document.documentElement;
  const maj = () => racine.classList.toggle('rideau', pied.offsetHeight <= innerHeight - 68 - 12);
  maj();
  addEventListener('resize', maj);
  addEventListener('load', maj);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(maj);
})();
