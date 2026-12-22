/* WDIF · Proposition D · « Mille morceaux » : la mise en scène (22 décembre 2026)

   Une seule scène épinglée, dix figures. Le défilement est le temps du film : u = nombre d'écrans défilés.
   Chaque plan dit quelle figure les papiers forment, à partir de quand (de), jusqu'à quand (a). Entre deux plans,
   les papiers voyagent. Rien ne bouge seul : sans défilement ni pointeur, la page est immobile (et ne calcule rien).

   Sans WebGL 2, ou si l'appareil demande de réduire les animations : la page devient une suite d'écrans fixes,
   avec les mêmes figures dessinées une fois pour toutes. */
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const recit = $('.d-recit'), scene = $('.d-scene'), toile = $('.d-toile'), canvas = $('.d-toile canvas'), pied = $('.d-footer');
  if (!recit || !window.Morceaux) return;
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mel = (a, b, t) => a + (b - a) * t;
  const doux = t => t * t * (3 - 2 * t);
  const sortie = t => 1 - Math.pow(1 - t, 3);

  /* ---------- Le film : figure, début, fin, fond ---------- */
  const PLANS = [
    { f: 'riviere',   de: 0,    a: .2,   fond: '#FBF7F1' },
    { f: 'plongee',   de: 1.0,  a: 3.2,  fond: '#F3E8DA' },
    { f: 'mascaret',  de: 4.0,  a: 6.0,  fond: '#2B0F24' },
    { f: 'ronde',     de: 6.9,  a: 8.5,  fond: '#F8EFE3' },
    { f: 'bonjour',   de: 9.3,  a: 9.9,  fond: '#F6E3D8' },
    { f: 'hello',     de: 10.7, a: 11.5, fond: '#F4E9CE' },
    { f: 'marches',   de: 12.2, a: 14.5, fond: '#F5EDE2' },
    { f: 'orbite',    de: 15.2, a: 17.0, fond: '#EFE3EA' },
    { f: 'enseigne',  de: 17.8, a: 19.0, fond: '#F7EFDD' },
    { f: 'portrait',  de: 20.0, a: 21.4, fond: '#F3DFD2' }
  ];
  const FIN = 21.6;               /* puis un écran de plus, pendant que la suite recouvre la scène */
  const plan = f => PLANS.findIndex(p => p.f === f);
  const q = (i, u) => borne((u - PLANS[i].de) / (PLANS[i].a - PLANS[i].de));
  /* Quand chaque texte est à l'écran */
  const PANS = {
    debut:    { de: -9,    a: .32 },
    plongee:  { de: .55,   a: 3.35 },
    mascaret: { de: 3.75,  a: 6.1 },
    table:    { de: 6.6,   a: 8.65 },
    voix:     { de: 9.0,   a: 11.65 },
    chemin:   { de: 12.0,  a: 14.65 },
    reseau:   { de: 15.0,  a: 17.15 },
    nom:      { de: 17.5,  a: 19.15 },
    fin:      { de: 19.75, a: 99 }
  };
  const ARRET = { debut: 0, plongee: 1.35, mascaret: 4.35, table: 7.9, voix: 9.6, chemin: 13.0, reseau: 15.9, nom: 18.3, fin: 21.2 };
  const pans = $$('[data-pan]').map(el => ({ el, nom: el.dataset.pan, on: null, ...PANS[el.dataset.pan] }));

  const image = new Image();
  const pretImage = new Promise(r => { image.onload = r; image.onerror = r; image.src = window.WDIF_FIGURES?.portrait || ''; });
  const pretPolice = document.fonts ? Promise.all(['italic 640 100px Fraunces', '640 100px Fraunces'].map(f => document.fonts.load(f, 'Bonjour'))).catch(() => {}) : Promise.resolve();
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const pret = Promise.all([Promise.race([pretPolice, attendre(2500)]), Promise.race([pretImage, attendre(2500)])]);

  /* ---------- Placer le texte et les images sur les figures ---------- */
  let G = null;
  function placer(W, H) {
    G = Morceaux.geo(W, H);
    const px = (el, o) => { if (el) for (const k in o) el.style[k] = `${o[k].toFixed(1)}px`; };
    const R = G.ronde, rp = R.r * .735;
    px($('.d-table'), { left: R.x - rp, top: R.y - rp, width: rp * 2, height: rp * 2 });
    const t = Math.max(R.r * .3, 38);
    px($('.d-siege'), { left: R.x - t / 2, top: R.y - t / 2, width: t, height: t, fontSize: Math.max(12.5, t * .27) });
    px($('.d-semaines'), { left: G.mot.x - G.mot.l / 2, width: G.mot.l, top: G.tel ? H * .485 : H * .6, height: G.tel ? H * .1 : H * .19 });
    const M = G.marches, l = (M.x1 - M.x0) / 4;
    $$('.d-marches li').forEach((li, i) => px(li, { left: M.x0 + i * l, width: l, top: M.hauts[i] - 8 }));
    px($('.d-carrousel'), { left: G.orbite.x, top: G.orbite.y });
    const c = G.orbite.carte;
    $$('.d-carte').forEach(e => px(e, { width: c, height: c * 1.3, marginLeft: -c / 2, marginTop: -c * .65 }));
    px($('.d-portrait'), { left: G.portrait.x, top: G.portrait.y, width: G.portrait.l, height: G.portrait.h });
  }

  /* ---------- Les gestes propres à chaque scène ---------- */
  const mots = $$('.d-mots span'), motFin = $('.d-mots-fin'), siege = $('.d-siege'), table = $('.d-table');
  const barres = $$('.d-barres i'), semaine = $('.d-semaines b'), semFin = $('.d-semaines p span'), marches = $('.d-marches'), pas = $$('.d-marches li');
  const cartes = $$('.d-carte'), portrait = $('.d-portrait'), riv = $('.d-riv'), rivFin = $('.d-riv-fin'), rivNote = $('.d-riv-note');
  const classe = (el, c, v) => { if (el && el.classList.contains(c) !== v) el.classList.toggle(c, v); };

  function gestes(u) {
    /* Les mots viennent du fond et nous dépassent */
    if (u > .3 && u < 4) {
      const Q = q(1, u), n = mots.length;
      mots.forEach((m, i) => {
        const w = (Q - (i + .45) / (n + 1.35)) * (n + 1.35);
        const o = borne((w + .55) / .3) * borne((.55 - w) / .22);
        m.style.opacity = o.toFixed(3);
        m.style.transform = `translate(-50%, -50%) scale(${Math.exp(w * .95).toFixed(4)})`;
        m.style.visibility = o < .004 ? 'hidden' : 'visible';
      });
      classe(motFin, 'is-on', Q > .8);
    }
    if (u > 3.5 && u < 6.5) {
      const Q = q(2, u);
      classe(riv, 'is-on', u > 3.8); classe(riv, 'is-tourne', Q > .5);
      classe(rivFin, 'is-on', Q > .72); classe(rivNote, 'is-on', Q > .4);
    }
    if (u > 6 && u < 9.3) {
      const Q = q(3, u), R = G.ronde;
      const o = sortie(borne((u - 6.75) / .75));
      table.style.clipPath = `circle(${(o * 50).toFixed(2)}% at 50% 50%)`;
      table.style.setProperty('--z', (1.5 - .45 * o - .05 * Q).toFixed(4));
      table.style.setProperty('--r', `${((1 - Q) * -38).toFixed(2)}deg`);
      /* « Vous » arrive de loin et prend la place vide */
      const s = doux(borne((Q - .25) / .5)), a = -Math.PI / 2 + (1 - Q) * -1.1, d = mel(R.r * (G.tel ? 1.9 : 2.25), R.r * 1.24, s);
      const b = a + (1 - s) * .75;
      siege.style.transform = `translate(${(Math.cos(b) * d).toFixed(1)}px, ${(Math.sin(b) * d).toFixed(1)}px) scale(${mel(1.5, 1, s).toFixed(3)})`;
      siege.style.opacity = borne((Q - .18) / .12).toFixed(3);
    }
    if (u > 8.8 && u < 12) {
      const Q = borne((u - 9.25) / (11.35 - 9.25)), n = Math.max(1, Math.ceil(Q * 13));
      barres.forEach((b, i) => b.style.setProperty('--v', borne(Q * 13 - i).toFixed(3)));
      if (semaine.textContent !== String(n)) semaine.textContent = n;
      classe(semFin, 'is-on', n === 13);
    }
    if (u > 11.8 && u < 15) {
      const Q = q(6, u);
      pas.forEach((p, i) => classe(p, 'is-on', Q > .1 + i * .1));
      classe(marches, 'is-b', Q > .64);
    }
    if (u > 14.6 && u < 17.6) {
      const Q = q(7, u), O = G.orbite, n = cartes.length, tour = Q * 4.6 + .35;
      const ouv = sortie(borne((u - 14.95) / .8)) * (1 - doux(borne((u - 17.05) / .4)));
      cartes.forEach((c, i) => {
        const a = tour + i / n * Math.PI * 2, z = Math.cos(a), x = Math.sin(a) * O.rx * .98 * ouv;
        const e = mel(.46, 1.12, (z + 1) / 2) * mel(.4, 1, ouv);
        c.style.transform = `translate3d(${x.toFixed(1)}px, ${((z - .2) * O.ry * .75).toFixed(1)}px, 0) scale(${e.toFixed(4)}) rotate(${(Math.sin(a) * 5).toFixed(2)}deg)`;
        c.style.zIndex = Math.round((z + 1) * 50);
        c.style.setProperty('--n', (1 - (z + 1) / 2).toFixed(3));
        c.style.opacity = ouv.toFixed(3);
      });
    }
    if (u > 19.3) portrait.style.opacity = doux(borne((u - 20.35) / .8)).toFixed(3);
  }

  /* ---------- Quels textes sont à l'écran ---------- */
  const phrase = $('.d-phrase'), complements = $$('.d-phrase em'), liens = $$('.d-nav a'), passer = $('.d-passer');
  const CHAP = ['table', 'voix', 'chemin', 'reseau', 'nom'];
  function textes(u) {
    pans.forEach(p => { const on = u >= p.de && u <= p.a; if (on !== p.on) { p.on = on; p.el.classList.toggle('is-on', on); } });
    classe(phrase, 'is-on', u >= PANS.table.de && u <= PANS.nom.a);
    let k = -1; CHAP.forEach((c, i) => { if (u >= PANS[c].de) k = i; });
    complements.forEach((c, i) => { classe(c, 'is-on', i === k); classe(c, 'is-avant', i < k); });
    let ici = liens[0]; liens.forEach(a => { if (u >= PANS[a.dataset.aller].de - .05) ici = a; });
    liens.forEach(a => { if (a === ici) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    classe(passer, 'is-off', u < .32 || u > PANS.fin.de);   /* au départ, « Voir les programmes » fait déjà ce travail */
  }

  /* La flèche est tout en bas de l'écran, hors de la zone surveillée par icones-anim.js : on l'affiche telle quelle */
  $$('.ic', passer).forEach(i => i.classList.remove('ic-pret'));

  /* ---------- Couleur de fond, menu clair sur fond de nuit ---------- */
  const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  let fondPrec = '';
  /* L'en-tête prend la couleur de ce qui passe dessous : la scène, puis la page claire, puis le pied de page.
     Les couleurs sont posées sur les éléments mêmes : une variable sur <html> ferait recalculer toute la page à chaque image. */
  const entete = $('.site-header');
  let tetePrec = '';
  function tete(c, nuit) {
    if (c === tetePrec) return; tetePrec = c;
    entete.style.setProperty('--d-tete', c); classe(html, 'nuit', nuit);
  }
  function fond(a, b, t) {
    const A = rvb(a), B = rvb(b), c = A.map((v, i) => Math.round(mel(v, B[i], t)));
    const s = `rgb(${c.join(' ')})`;
    if (s !== fondPrec) { fondPrec = s; toile.style.backgroundColor = document.body.style.backgroundColor = s; }
    return [s, c[0] * .3 + c[1] * .59 + c[2] * .11 < 130];
  }

  /* ---------- Version fixe ---------- */
  function fixe() {
    html.classList.remove('d-anime'); html.classList.add('d-fixe');
    const FIGS = { debut: 'riviere', plongee: 'plongee', mascaret: 'mascaret', table: 'ronde', voix: 'bonjour', chemin: 'marches', reseau: 'orbite', nom: 'enseigne', fin: 'portrait' };
    const couleurs = Object.fromEntries(PLANS.map(p => [p.f, p.fond]));
    const tracer = () => {
      const W = recit.clientWidth, H = Math.max(620, Math.min(innerHeight, 1100));
      html.style.setProperty('--d-h', `${H}px`);
      placer(W, H);
      pans.forEach(p => {
        const f = FIGS[p.nom]; p.el.classList.add('is-on'); p.el.style.background = couleurs[f];
        p.el.classList.toggle('sur-nuit', f === 'mascaret');
        let c = $(':scope > canvas', p.el); if (!c) { c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); p.el.prepend(c); }
        const d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d;
        const x = c.getContext('2d'); x.scale(d, d);
        Morceaux.dessiner(x, f, W, H, { image, nom: 'Votre nom' });
      });
      barres.forEach(b => b.style.setProperty('--v', 1)); semaine.textContent = 13;
      [semFin, riv, rivFin, rivNote, motFin, ...pas].forEach(e => e.classList.add('is-on')); riv.classList.add('is-tourne');
      const R = G.ronde; siege.style.transform = `translate(0, ${-R.r * 1.24}px)`; siege.style.opacity = 1; table.style.clipPath = 'circle(50%)';
      cartes.forEach((c, i) => { const a = i / cartes.length * Math.PI * 2 + .35, z = Math.cos(a); c.style.transform = `translate(${Math.sin(a) * G.orbite.rx}px, ${(z - .2) * G.orbite.ry * .75}px) scale(${mel(.46, 1.12, (z + 1) / 2)})`; c.style.zIndex = Math.round((z + 1) * 50); c.style.setProperty('--n', (1 - (z + 1) / 2).toFixed(3)); });
      portrait.style.opacity = 1;
    };
    pret.then(tracer);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(tracer, 200); });
    $$('[data-aller]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $(`[data-pan="${a.dataset.aller}"]`).scrollIntoView(); }));
  }

  /* ---------- Version animée ---------- */
  let moteur = null;
  if (!reduit.matches) { try { moteur = Morceaux.creer(canvas); } catch (e) { console.warn('Morceaux : version fixe.', e); } }
  if (!moteur) { fixe(); return; }
  html.classList.add('d-anime');
  html.style.setProperty('--d-ecrans', FIN + 2);

  let W = 0, H = 0, haut = 0, long = 1, unite = 1, cible = 0, u = -1, dernier = 0, actif = 0, intro = 0, nomT = null, elan = 0, pret2 = false;
  const pt = { x: -999, y: -999, f: 0, tx: -999, ty: -999, tf: 0 };

  function mesurer(force) {
    const w = scene.clientWidth, h = scene.clientHeight;
    haut = recit.offsetTop; long = recit.offsetHeight;   /* lus ici une fois pour toutes, jamais pendant le défilement */
    if (!force && w === W && Math.abs(h - H) < 90) { unite = (long - H * 2) / FIN; return; }
    W = w; H = h;
    unite = (long - H * 2) / FIN;
    placer(W, H);
    moteur.dimensions(W, H, toile.clientHeight);
  }
  const lire = () => borne((scrollY - haut) / unite, 0, FIN + 1);

  function rendre() {
    if (moteur.perdu || !pret2) return;
    const suite = haut + long;
    /* Après l'histoire, la toile est cachée derrière la page, jusqu'au pied de page */
    if (scrollY > suite - H * .5) {
      const r = pied.getBoundingClientRect();
      const m = borne((innerHeight - r.top) / Math.min(r.height, innerHeight) * 1.15 - .1);
      const nuit = fond('#2B0F24', '#2B0F24', 0);
      if (r.top < 40) tete(...nuit); else tete('#FBF7F1', false);
      classe(pied, 'is-on', m > .8);
      if (r.top < innerHeight + 40) moteur.rendre({ a: 'plongee', b: 'embleme', m, qa: .3, qb: 0, fb: -m * W * .3, zone: false, pt: [pt.x, pt.y, pt.f] });
      return;
    }
    let i = 0; while (i < PLANS.length - 1 && u >= PLANS[i + 1].de) i++;
    const P = PLANS[i], S = PLANS[i + 1];
    let etat, ici;
    /* La rivière du bas coule vers la droite, et dans l'autre sens après le mascaret */
    const flux = (k, v) => (k < 3 ? 1 : -1) * q(k, v) * W * .42;
    if (u <= P.a || !S) {
      etat = { a: P.f, b: P.f, m: 0, qa: q(i, u), qb: q(i, u), fa: flux(i, u), fb: flux(i, u) };
      ici = fond(P.fond, P.fond, 0);
    } else {
      const m = (u - P.a) / (S.de - P.a);
      etat = { a: P.f, b: S.f, m, qa: 1, qb: 0, fa: flux(i, u), fb: 0 };
      ici = fond(P.fond, S.fond, doux(borne(m * 1.25 - .1)));
    }
    if (scrollY > suite - H - 40) tete('#FBF7F1', false); else tete(...ici);
    if (intro < 1) etat = { a: 'plongee', b: 'riviere', m: .28 + .72 * sortie(intro), qa: .2, qb: 0 };
    else if (nomT && etat.a === 'enseigne' && etat.b === 'enseigne') Object.assign(etat, { a: 'ancien', m: nomT.v });
    moteur.rendre({ ...etat, pt: [pt.x, pt.y, pt.f], elan });
  }

  function image_(t) {
    actif = 0;
    const dt = Math.min(.05, (t - dernier) / 1000 || .016); dernier = t;
    let encore = false;
    inertie(dt); if (roue.actif) encore = true;
    cible = lire();
    if (u < 0) u = cible;
    const avant = u;
    u += (cible - u) * (1 - Math.exp(-dt * 9));
    if (Math.abs(cible - u) < .0006) u = cible; else encore = true;
    const v = borne((u - avant) / dt * .12, -1, 1);
    elan += (v - elan) * .2; if (Math.abs(elan) > .004) encore = true; else elan = 0;
    if (intro < 1 && pret2) { intro = Math.min(1, intro + dt / 1.9); if (cible > .35) intro = 1; encore = true; }
    if (nomT) { nomT.t += dt / 1.1; nomT.v = Math.min(1, nomT.t); if (nomT.t >= 1) nomT = null; encore = true; }
    ['x', 'y', 'f'].forEach(k => { const d = pt['t' + k] - pt[k]; if (Math.abs(d) > .01) { pt[k] += d * (1 - Math.exp(-dt * 11)); encore = true; } });
    textes(u); gestes(u); rendre();
    if (encore) lancer(); else dernier = 0;
  }
  function lancer() { if (!actif) actif = requestAnimationFrame(image_); }

  /* ---------- Molette de souris : un défilement qui glisse ----------
     Seulement pour les crans d'une vraie molette. Pavé tactile, clavier, doigt et barre de défilement restent natifs. */
  const roue = { actif: false, y: 0, but: 0, mis: 0 };
  function inertie(dt) {
    if (!roue.actif) return;
    if (Math.abs(scrollY - roue.mis) > 3) { roue.actif = false; return; }
    roue.y += (roue.but - roue.y) * (1 - Math.exp(-dt * 7.5));
    if (Math.abs(roue.but - roue.y) < .6) { roue.y = roue.but; roue.actif = false; }
    scrollTo({ top: roue.y, behavior: 'instant' }); roue.mis = scrollY;
  }
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || !e.cancelable) return;
    if (document.body.style.overflow === 'hidden') return;
    const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (e.deltaMode === 0 && (Math.abs(d) < 80 || e.deltaX)) { roue.actif = false; return; }
    e.preventDefault();
    if (!roue.actif) { roue.y = roue.but = roue.mis = scrollY; roue.actif = true; voyage = 0; }
    roue.but = borne(roue.but + d, 0, html.scrollHeight - innerHeight);
    lancer();
  }, { passive: false });

  /* ---------- Aller à un chapitre ---------- */
  let voyage = 0;
  function aller(y) {
    const d = scrollY, dist = y - d, duree = borne(700 + Math.abs(dist) / innerHeight * 170, 700, 2600), t0 = performance.now(), id = ++voyage;
    roue.actif = false;
    const pasA = t => {
      if (id !== voyage) return;
      const k = borne((t - t0) / duree), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scrollTo({ top: d + dist * e, behavior: 'instant' });
      if (k < 1) requestAnimationFrame(pasA);
    };
    requestAnimationFrame(pasA);
  }
  ['touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { voyage++; }, { passive: true, capture: true }));
  const yDe = nom => haut + ARRET[nom] * unite;
  $$('[data-aller]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); aller(yDe(a.dataset.aller)); }));
  /* Au clavier : un lien d'un chapitre pas encore affiché amène son chapitre à l'écran */
  scene.addEventListener('focusin', e => {
    const p = e.target.closest('[data-pan]'); scene.scrollTop = 0; scene.scrollLeft = 0;
    if (p && !p.classList.contains('is-on')) { voyage++; scrollTo({ top: yDe(p.dataset.pan), behavior: 'instant' }); }
  });

  /* ---------- Le prénom sur l'enseigne ---------- */
  const champ = $('#d-prenom');
  if (champ) {
    let t = 0, affiche = 'Votre nom';
    $('.d-form').addEventListener('submit', e => { e.preventDefault(); champ.blur(); });
    champ.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const n = champ.value.trim().replace(/\s+/g, ' ') || 'Votre nom';
        if (n === affiche) return; affiche = n;
        moteur.figure('enseigne'); moteur.refaire('enseigne', { nom: n }, 'ancien');
        nomT = { t: 0, v: 0 }; lancer();
      }, 420);
    });
  }

  /* ---------- Le pointeur écarte les papiers (souris seulement) ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', e => { if (pt.x < -900) { pt.x = e.clientX; pt.y = e.clientY; } pt.tx = e.clientX; pt.ty = e.clientY; pt.tf = 1; lancer(); }, { passive: true });
    document.addEventListener('pointerleave', () => { pt.tf = 0; lancer(); });
  }

  addEventListener('scroll', lancer, { passive: true });
  addEventListener('resize', () => { mesurer(); lancer(); });
  moteur.auRetour = () => { mesurer(true); lancer(); };
  reduit.addEventListener('change', () => location.reload());

  mesurer(true); textes(lire()); tete(...fond(PLANS[0].fond, PLANS[0].fond, 0));
  pret.then(() => {
    mesurer(true);
    moteur.figure('portrait', { image });
    pret2 = true; html.classList.add('d-pret');
    lancer();
    /* Les autres figures se préparent pendant les temps morts */
    const file = [...PLANS.map(p => p.f), 'embleme'];
    const suivante = () => { const f = file.shift(); if (!f) return; moteur.figure(f); (window.requestIdleCallback || (g => setTimeout(g, 60)))(suivante, { timeout: 800 }); };
    setTimeout(suivante, 300);
  });
  window.__recit = { get u() { return u; }, aller: n => scrollTo({ top: haut + n * unite, behavior: 'instant' }), FIN };
})();
