/* WDIF · Proposition B · On entre dans la photo du titre (10 décembre 2026)
   La photo de l'atelier est d'abord une pastille entre « Nous » et « accompagnons ». Au défilement,
   elle grandit jusqu'à remplir l'écran ; le titre grandit autour d'elle, comme une caméra qui avance,
   et s'efface. Puis la phrase et l'offre apparaissent sur la photo. Rien sous « mouvement réduit ». */
(() => {
  const sec = document.querySelector('[data-zoom]');
  if (!sec || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sticky = sec.querySelector('.b-zoom-sticky'), scene = sec.querySelector('.b-zoom-scene');
  const pill = sec.querySelector('.b-hin--zoom'), fig = sec.querySelector('.b-zoom-img'), txt = sec.querySelector('.b-zoom-txt');
  if (!sticky || !scene || !pill || !fig || !txt) return;
  const pillImg = pill.querySelector('img');
  const borne = v => Math.min(1, Math.max(0, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let g = null, cur = -1, raf = 0, visible = true, zPrec = -1;

  function mesurer() {
    const s = sticky.getBoundingClientRect(), r = pill.getBoundingClientRect();
    g = { cx: r.left + r.width / 2 - s.left, cy: r.top + r.height / 2 - s.top, w: pill.offsetWidth, h: pill.offsetHeight, W: s.width, H: s.height };
  }
  const progression = () => {
    const r = sec.getBoundingClientRect();
    return borne(-r.top / Math.max(1, r.height - sticky.offsetHeight));
  };

  function rendre(P) {
    const z = ease(borne(P / .62));
    const t = borne((P - .64) / .16);
    if (z === 0 || !g) { const avant = scene.style.transform; scene.style.transform = ''; mesurer(); if (z > 0) scene.style.transform = avant; }
    const { cx, cy, w, h, W, H } = g;
    if (!w || !h) return;
    /* Taille de la photo : de la pastille à l'écran, en progression géométrique (vitesse de zoom constante) */
    const ww = w * Math.pow(W / w, z), hh = h * Math.pow(H / h, z);
    const x = cx + (W / 2 - cx) * z, y = cy + (H / 2 - cy) * z;
    const k = Math.sqrt((ww / w) * (hh / h));
    if (z > 0) {
      scene.style.transformOrigin = `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
      scene.style.transform = `translate3d(${(x - cx).toFixed(1)}px, ${(y - cy).toFixed(1)}px, 0) scale(${k.toFixed(4)})`;
    } else scene.style.transform = '';
    scene.style.opacity = borne(1 - z * 2.4).toFixed(3);
    scene.style.pointerEvents = z > .04 ? 'none' : '';
    const on = z > .001;
    if (on !== (zPrec > .001)) { fig.style.opacity = on ? '1' : '0'; if (pillImg) pillImg.style.visibility = on ? 'hidden' : ''; }
    zPrec = z;
    fig.style.width = `${ww.toFixed(1)}px`;
    fig.style.height = `${hh.toFixed(1)}px`;
    fig.style.transform = `translate3d(${(x - ww / 2).toFixed(1)}px, ${(y - hh / 2).toFixed(1)}px, 0)`;
    fig.style.borderRadius = `${(Math.min(ww, hh) / 2 * Math.pow(1 - z, 2)).toFixed(1)}px`;
    fig.style.setProperty('--t', t.toFixed(3));
    txt.style.setProperty('--t', t.toFixed(3));
    sec.classList.toggle('is-plein', t > .5);
  }

  function boucle() {
    const P = progression();
    cur = cur < 0 ? P : cur + (P - cur) * .16;
    if (Math.abs(P - cur) < .0004) cur = P;
    rendre(cur);
    raf = visible && cur !== P ? requestAnimationFrame(boucle) : 0;
  }
  const lancer = () => { if (!raf) raf = requestAnimationFrame(boucle); };
  addEventListener('scroll', lancer, { passive: true });
  addEventListener('resize', () => { g = null; cur = -1; lancer(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) lancer(); }).observe(sec);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { g = null; lancer(); });
  addEventListener('load', () => { g = null; lancer(); });
  lancer();
})();
