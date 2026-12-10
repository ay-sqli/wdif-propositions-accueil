/* WDIF · Icônes animées (10 décembre 2026)
   Le trait se dessine à l'entrée dans l'écran (classes et animations dans base.css). Une seule fois par icône. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !window.CSS || !CSS.supports('stroke-dashoffset', '1')) return;
  const ics = [...document.querySelectorAll('svg.ic')];
  ics.forEach(ic => ic.classList.add('ic-pret'));
  const fini = e => { if (e.animationName === 'ic-accent') { e.currentTarget.classList.remove('ic-pret', 'ic-vu'); e.currentTarget.style.removeProperty('--ic-d'); } };
  const io = new IntersectionObserver(es => {
    let k = 0;
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const ic = e.target;
      ic.style.setProperty('--ic-d', `${(.15 + Math.min(k++, 8) * .07).toFixed(2)}s`);
      ic.addEventListener('animationend', fini);
      ic.classList.add('ic-vu');
      io.unobserve(ic);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: .6 });
  ics.forEach(ic => io.observe(ic));
  /* Sécurité : une icône dépassée sans avoir été vue (défilement très rapide, onglet en arrière-plan) s'affiche telle quelle */
  let attente = 0;
  const rattraper = () => {
    attente = 0;
    document.querySelectorAll('svg.ic.ic-pret:not(.ic-vu)').forEach(ic => {
      if (ic.getBoundingClientRect().bottom < 0) { io.unobserve(ic); ic.classList.remove('ic-pret'); }
    });
  };
  addEventListener('scroll', () => { if (!attente) attente = setTimeout(rattraper, 300); }, { passive: true });
})();
