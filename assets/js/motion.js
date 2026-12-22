/* WDIF · mouvements communs des propositions d'accueil.
   Tout le mouvement suit le défilement de la personne : rien ne bouge seul plus de
   5 secondes (H12, WCAG 2.2.2), rien de lourd sur téléphone (H13), et tout s'affiche
   dans son état final si l'appareil demande de réduire les animations. */
(() => {
  const html = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const mqLarge = matchMedia('(min-width: 900px)');
  let reduce = mqReduce.matches;

  html.classList.add('js');
  if (reduce) html.classList.add('reduce');
  mqReduce.addEventListener('change', e => { reduce = e.matches; html.classList.toggle('reduce', reduce); layout(); });

  /* ---------- Découpe des titres en mots (<em> et <br> gardés) ---------- */
  function split(el) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/([ \n\t\r]+)/).forEach(part => {
            if (!part) return;
            if (/^[ \n\t\r]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.hasAttribute('data-nosplit')) {
          walk(n);
        }
      });
    };
    walk(el);
    const words = el.querySelectorAll('.wi');
    words.forEach((w, i) => w.style.setProperty('--i', i));
    el.style.setProperty('--n', words.length);
  }
  document.querySelectorAll('[data-split], [data-words]').forEach(split);

  document.querySelectorAll('[data-stagger]').forEach(p => {
    [...p.children].forEach((c, i) => c.style.setProperty('--i', i));
  });

  /* ---------- Apparitions ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      (e.target._reveles || [e.target]).forEach(t => {
        t.classList.add('is-in');
        if (t.hasAttribute('data-count')) count(t);
        t.querySelectorAll('[data-count]').forEach(count);
      });
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  function count(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const end = parseFloat(el.dataset.count);
    const final = el.dataset.final || el.textContent;
    if (reduce || !isFinite(end)) { el.textContent = final; return; }
    const dur = 1700, t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 4);
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * ease(t)).toLocaleString('fr-CA');
      if (t < 1) requestAnimationFrame(tick); else el.textContent = final;
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  }

  /* ---------- Fond de page qui change d'une section à l'autre ---------- */
  const bgSections = [...document.querySelectorAll('[data-bg]')];
  if (bgSections.length) {
    const bgIo = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) html.style.setProperty('--page-bg', e.target.dataset.bg); });
    }, { rootMargin: '-48% 0px -48% 0px' });
    bgSections.forEach(s => bgIo.observe(s));
  }

  /* ---------- Défilement : progression (--p), inertie, parallaxe, défilement horizontal ---------- */
  const prog = [...document.querySelectorAll('[data-progress]')].map(el => ({ el, cur: 0, tgt: 0, first: true }));
  const para = [...document.querySelectorAll('[data-speed]')].map(el => ({ el, cur: 0, tgt: 0 }));
  const hs = [...document.querySelectorAll('[data-hscroll]')].map(el => ({
    el, track: el.querySelector('[data-track]'), dist: 0, cur: 0, tgt: 0
  }));
  const header = document.querySelector('[data-header]');
  const bar = document.querySelector('[data-scrollbar]');
  let running = false;

  function measure(el, mode) {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    let p;
    if (mode === 'pin') p = -r.top / Math.max(1, r.height - vh);
    else if (mode === 'enter') p = (vh - r.top) / Math.max(1, vh * .85);
    else if (mode === 'exit') p = -r.top / Math.max(1, r.height);
    else p = (vh - r.top) / (vh + r.height);
    return Math.min(1, Math.max(0, p));
  }

  /* Texte ajusté à la largeur de son parent (mot à pleine largeur) */
  const fits = [...document.querySelectorAll('[data-fit]')];
  function fit() {
    fits.forEach(el => {
      const par = el.parentElement, cs = getComputedStyle(par);
      const avail = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      /* La police change de dessin avec la taille (axe optique) : on mesure, on corrige, deux fois */
      let fs = 100;
      for (let k = 0; k < 3; k++) {
        el.style.fontSize = `${fs}px`;
        const w = el.scrollWidth;
        if (!w) return;
        fs = fs * avail / w * .995;
      }
      el.style.fontSize = `${fs.toFixed(2)}px`;
    });
  }

  function layout() {
    fit();
    const on = !reduce && mqLarge.matches;
    hs.forEach(h => {
      if (!h.track) return;
      if (on) {
        h.dist = Math.max(0, h.track.scrollWidth - h.track.parentElement.clientWidth);
        h.el.style.height = `${h.dist + innerHeight}px`;
        h.el.classList.add('is-pinned');
      } else {
        h.dist = 0; h.el.style.height = ''; h.el.classList.remove('is-pinned'); h.track.style.transform = '';
      }
    });
    kick();
  }

  function frame() {
    const vh = innerHeight;
    const large = mqLarge.matches;
    let moving = false;
    const lerp = (o, k) => {
      if (reduce) { o.cur = o.tgt; return; }
      o.cur += (o.tgt - o.cur) * k;
      if (Math.abs(o.tgt - o.cur) > 0.0005) moving = true; else o.cur = o.tgt;
    };

    prog.forEach(o => {
      o.tgt = reduce ? parseFloat(o.el.dataset.reduceP ?? (o.el.dataset.progress === 'exit' ? 0 : 1)) : measure(o.el, o.el.dataset.progress);
      if (o.first) { o.cur = o.tgt; o.first = false; }
      lerp(o, o.el.hasAttribute('data-instant') ? 1 : .14);
      o.el.style.setProperty('--p', o.cur.toFixed(4));
    });

    para.forEach(o => {
      if (reduce || !large) { if (o.cur) { o.cur = o.tgt = 0; o.el.style.transform = ''; } return; }
      const r = o.el.parentElement.getBoundingClientRect();
      if (r.bottom < -300 || r.top > vh + 300) return;
      o.tgt = -(r.top + r.height / 2 - vh / 2) * parseFloat(o.el.dataset.speed);
      lerp(o, .12);
      o.el.style.transform = `translate3d(0, ${o.cur.toFixed(1)}px, 0)`;
    });

    hs.forEach(h => {
      if (!h.dist) return;
      h.tgt = measure(h.el, 'pin');
      lerp(h, .12);
      h.track.style.transform = `translate3d(${(-h.cur * h.dist).toFixed(1)}px, 0, 0)`;
      h.el.style.setProperty('--p', h.cur.toFixed(4));
    });

    if (header) header.classList.toggle('is-scrolled', scrollY > 24);
    if (bar) {
      const max = document.documentElement.scrollHeight - vh;
      bar.style.transform = `scaleX(${max > 0 ? (scrollY / max).toFixed(4) : 0})`;
    }
    html.style.setProperty('--sy', reduce ? 0 : Math.round(scrollY));

    if (moving) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', layout);
  addEventListener('load', layout);

  /* ---------- Démarrage, une fois les polices chargées ---------- */
  const start = () => {
    if (html.classList.contains('ready')) return;
    html.classList.add('ready');
    document.querySelectorAll('[data-immediate] [data-reveal], [data-immediate] [data-split]').forEach(el => el.classList.add('is-in'));
    /* Une découpe fermée (clip-path) a une surface nulle : Chrome ne la voit jamais entrer. On observe son parent. */
    document.querySelectorAll('[data-reveal], [data-split], [data-observe]').forEach(el => {
      if (/^(pill|arch|clip|wipe)$/.test(el.dataset.reveal || '') && el.parentElement) {
        const p = el.parentElement;
        if (!p._reveles) { p._reveles = p.matches('[data-reveal], [data-split], [data-observe]') ? [p] : []; io.observe(p); }
        p._reveles.push(el);
      } else io.observe(el);
    });
    layout();
  };
  (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(start));
  setTimeout(start, 1400);

  /* ---------- Menu téléphone ---------- */
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('menu-mobile');
  if (burger && menu) {
    menu.querySelectorAll('.mm-l').forEach((a, i) => a.style.setProperty('--i', i));
    const label = burger.querySelector('.bl');
    const setOpen = open => {
      burger.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Fermer' : 'Menu';
      menu.classList.toggle('is-open', open);
      menu.inert = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) setTimeout(() => menu.querySelector('a')?.focus({ preventScroll: true }), 50);
    };
    menu.inert = true;
    burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); burger.focus(); } });
  }

  /* ---------- Boutons aimantés (souris seulement) ---------- */
  if (mqFine.matches) {
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      const s = parseFloat(el.dataset.magnetic) || .22;
      el.addEventListener('pointermove', e => {
        if (reduce) return;
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * s).toFixed(1)}px, ${((e.clientY - r.top - r.height / 2) * s).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Image qui suit le pointeur sur une liste (souris seulement) ---------- */
  const lists = document.querySelectorAll('[data-hover-preview]');
  if (lists.length && mqFine.matches) {
    const fig = document.createElement('div');
    fig.className = 'hover-preview'; fig.setAttribute('aria-hidden', 'true');
    fig.innerHTML = '<img alt="">';
    document.body.appendChild(fig);
    const img = fig.querySelector('img');
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, shown = false;
    const loop = () => {
      x += (tx - x) * .15; y += (ty - y) * .15;
      fig.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${((tx - x) * .05).toFixed(2)}deg)`;
      raf = (shown || Math.abs(tx - x) > .5) ? requestAnimationFrame(loop) : 0;
    };
    lists.forEach(list => list.querySelectorAll('[data-img]').forEach(item => {
      item.addEventListener('pointerenter', e => {
        if (reduce) return;
        img.src = item.dataset.img; shown = true; fig.classList.add('is-on');
        tx = e.clientX; ty = e.clientY;
        if (!raf) { x = tx; y = ty; raf = requestAnimationFrame(loop); }
      });
      item.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
      item.addEventListener('pointerleave', () => { shown = false; fig.classList.remove('is-on'); });
    }));
  }
})();
