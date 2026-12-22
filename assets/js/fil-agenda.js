/* WDIF · Proposition C · Le fil de l'agenda (10 décembre 2026)
   Un fil terracotta entre dans la section par la gauche, passe par la punaise de chaque carte « À venir »,
   traverse les cartes là où elles sont vides, puis repart vers la droite. Il se dessine au défilement.
   Les punaises sont dessinées dans le même SVG, par-dessus le fil, et apparaissent avec leur carte. */
(() => {
  const sec = document.querySelector('[data-fil]');
  if (!sec) return;
  const notes = [...sec.querySelectorAll('.c-note')];
  if (notes.length < 2) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'c-fil');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const fil = document.createElementNS(NS, 'path');
  fil.setAttribute('class', 'c-fil-trait');
  fil.setAttribute('pathLength', '1');
  svg.appendChild(fil);
  const punaises = notes.map(() => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'c-fil-punaise');
    g.innerHTML = '<circle class="ombre" r="8" cy="3"/><circle class="tete" r="8"/><circle class="reflet" r="2.4" cx="-2.6" cy="-2.6"/>';
    svg.appendChild(g);
    return g;
  });
  sec.appendChild(svg);
  sec.classList.add('a-un-fil');

  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titre = sec.querySelector('h2'), etiquette = notes[0].closest('ul')?.previousElementSibling;
  const ancres = notes.map(n => { const a = document.createElement('span'); a.className = 'c-ancre'; a.setAttribute('aria-hidden', 'true'); n.appendChild(a); return a; });
  const f = v => v.toFixed(1);
  let cur = reduit ? 1 : 0, tgt = cur, visible = false, raf = 0, premier = true;

  function dessiner() {
    const s = svg.getBoundingClientRect();
    const W = s.width, H = s.height;
    svg.setAttribute('viewBox', `0 0 ${f(W)} ${f(H)}`);
    const P = ancres.map(a => { const r = a.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top }; });
    const R = notes.map(n => { const r = n.getBoundingClientRect(); return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top }; });
    const [p1, p2] = P, [r1, r2] = R;
    const rel = e => { const r = e.getBoundingClientRect(); return { t: r.top - s.top, b: r.bottom - s.top }; };
    const large = W > 900;
    /* Le fil entre par la gauche dans l'espace libre entre le titre et l'étiquette « À venir », sans toucher le texte */
    const rt = titre ? rel(titre) : { b: p1.y - 120 }, re = etiquette ? rel(etiquette) : { t: p1.y - 40 };
    const yE = rt.b + (re.t - rt.b) * .42;
    let xL = p1.x * .4;
    if (etiquette) { const rg = document.createRange(); rg.selectNodeContents(etiquette); xL = rg.getBoundingClientRect().right - s.left + 22; }
    xL = Math.min(xL, p1.x - 50);
    const marge = large ? Math.min(80, (r1.r - r1.l) * .09) : 11;
    /* Entrée : du bord gauche, à l'horizontale jusqu'au bout de l'étiquette, puis vers la première punaise */
    let d = `M-30 ${f(yE)}C${f(xL * .5)} ${f(yE)} ${f(xL * .8)} ${f(yE)} ${f(xL)} ${f(yE)}C${f(xL + (p1.x - xL) * .55)} ${f(yE)} ${f(p1.x - (p1.x - xL) * .55)} ${f(p1.y - 1)} ${f(p1.x)} ${f(p1.y)}`;
    /* À travers la première carte : vers la droite au ras du titre, puis vers le bas dans sa partie vide */
    const q = { x: r1.r - marge, y: (p1.y + r1.b) / 2 + 20 };
    /* Sur téléphone la carte est pleine de texte : le fil suit le haut puis le bord droit, dans la marge */
    const versBord = (p, c, y) => large
      ? `C${f(p.x + (c - p.x) * .55)} ${f(p.y + 2)} ${f(c)} ${f(p.y + 6)} ${f(c)} ${f(y)}`
      : `L${f(c - 20)} ${f(p.y)}C${f(c - 5)} ${f(p.y)} ${f(c)} ${f(p.y + 6)} ${f(c)} ${f(p.y + 22)}L${f(c)} ${f(y)}`;
    d += versBord(p1, q.x, q.y);
    /* Sous la carte, le fil revient se piquer sur la deuxième punaise */
    d += `C${f(q.x)} ${f(r1.b + 14)} ${f(p2.x + (large ? 150 : 90))} ${f(p2.y - 34)} ${f(p2.x)} ${f(p2.y)}`;
    /* Sortie : le long du haut de la deuxième carte, puis dans la gouttière et vers la droite */
    const g = { x: large ? r2.r + 28 : r2.r - marge, y: r2.b - 20 };
    const fin = { x: W + 40, y: Math.min(H - 40, r2.b + (large ? 150 : 34)) };
    d += large ? `C${f(p2.x + (g.x - p2.x) * .6)} ${f(p2.y + 2)} ${f(g.x)} ${f(p2.y + 10)} ${f(g.x)} ${f(g.y)}` : versBord(p2, g.x, g.y);
    d += `C${f(g.x)} ${f(r2.b + (large ? 90 : 14))} ${f(W * .82)} ${f(fin.y + (large ? 10 : 0))} ${f(fin.x)} ${f(fin.y)}`;
    fil.setAttribute('d', d);
    punaises.forEach((g2, i) => {
      g2.setAttribute('transform', `translate(${f(P[i].x)} ${f(P[i].y)})`);
      g2.style.opacity = getComputedStyle(notes[i]).opacity;
    });
    /* Progression : commence quand l'entrée du fil arrive à 90 % de l'écran, finit peu après que la sortie a passé 55 % */
    const vh = innerHeight, y0 = s.top + yE, y1 = s.top + fin.y;
    tgt = reduit ? 1 : Math.min(1, Math.max(0, (vh * .9 - y0) / ((y1 - y0) + vh * .35)));
    if (premier) { cur = tgt; premier = false; }
  }

  function boucle() {
    dessiner();
    cur += (tgt - cur) * .12;
    if (Math.abs(tgt - cur) < .0005) cur = tgt;
    fil.style.strokeDashoffset = (1 - cur).toFixed(4);
    raf = visible ? requestAnimationFrame(boucle) : 0;
  }
  const lancer = () => { if (!raf) raf = requestAnimationFrame(boucle); };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible) lancer(); }), { rootMargin: '200px 0px' }).observe(sec);
  } else { visible = true; lancer(); }
  addEventListener('resize', () => { dessiner(); fil.style.strokeDashoffset = (1 - cur).toFixed(4); });
  addEventListener('load', () => { dessiner(); fil.style.strokeDashoffset = (1 - cur).toFixed(4); });
  dessiner();
  fil.style.strokeDashoffset = (1 - cur).toFixed(4);
})();
