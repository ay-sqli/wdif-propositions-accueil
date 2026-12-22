/* WDIF · Proposition D · « Mille morceaux » : le moteur des papiers découpés (22 décembre 2026)

   Des milliers de petits papiers (carrés déchirés, demi-disques, quarts, feuilles, arches, éclats : les formes de
   la charte) passent d'une figure à l'autre pendant qu'on défile. Chaque figure est une illustration à plat,
   dessinée en Canvas 2D puis découpée en morceaux : on relève la position et la couleur de chaque morceau.
   La carte graphique (WebGL 2) fait le trajet entre deux figures. Aucune bibliothèque.

   Morceaux.creer(canvas)            → moteur animé, ou null si WebGL 2 manque
   Morceaux.dessiner(ctx, nom, W, H) → la même figure, fixe (« réduire les animations », ou sans WebGL)
   Morceaux.geo(W, H)                → la place de chaque figure, partagée avec le texte (recit-d.js) */
window.Morceaux = (() => {
  /* ---------- Palette de la charte ---------- */
  const C = { prune: '#4B1D3F', p9: '#2B0F24', p7: '#3A1631', p1: '#EFE3EA', terra: '#B8562F', t7: '#96421F', t2: '#F2D3C2',
    sable: '#EEE3D3', s2: '#F5EDE2', or: '#C9A23A', or3: '#EAD9A6', papier: '#FBF7F1' };
  const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mel = (a, b, t) => a + (b - a) * t;
  const doux = t => t * t * (3 - 2 * t);
  const TAU = Math.PI * 2;

  /* Genres de figure : ce que les morceaux font pendant qu'on reste sur la scène */
  const FIXE = 0, PLONGEE = 1, MASCARET = 2, RONDE = 3, MARCHES = 4, ORBITE = 5;

  /* ---------- Place des figures (en pixels CSS) ---------- */
  function geo(W, H) {
    const tel = W < 900 && H >= W;   /* même condition que la feuille de style : étroit et à la verticale */
    const g = { W, H, tel };
    if (tel) {
      const cy = H * .435;
      g.soleil = { x: W * .74, y: H * .735, r: Math.min(W * .19, H * .088) };
      g.ronde = { x: W * .5, y: cy, r: Math.min(W * .27, H * .112) };
      g.mot = { x: W * .5, y: H * .395, l: Math.min(W * .84, 560), h: H * .15 };
      g.marches = { x0: W * .5 - Math.min(W * .45, 300), x1: W * .5 + Math.min(W * .45, 300), bas: H * .6, hauts: [.555, .515, .475, .435].map(v => v * H) };
      g.orbite = { x: W * .5, y: H * .435, rx: Math.min(W * .315, 270), ry: H * .045, carte: Math.min(H * .135, W * .25) };
      g.enseigne = { x: W * .5, y0: H * .285, y1: H * .565, l: Math.min(W * .84, 520) };
      const h = H * .4, l = Math.min(h / 1.3, W * .72);
      g.portrait = { x: W * .5 - l / 2, y: H * .112, l, h: l * 1.3 };
    } else {
      g.soleil = { x: W * .81, y: H * .4, r: Math.min(W * .105, H * .19) };
      g.ronde = H < 540 ? { x: W * .72, y: H * .545, r: H * .235 } : { x: W * .72, y: H * .485, r: Math.min(W * .172, H * .268) };
      g.mot = { x: W * .725, y: H * .4, l: Math.min(W * .45, H * 1.05), h: H * .36 };
      const l = Math.min(W * .52, H * 1.05);
      g.marches = { x0: W * .955 - l, x1: W * .955, bas: H * .905, hauts: [.7, .585, .47, .355].map(v => v * H) };
      g.orbite = { x: W * .715, y: H * .5, rx: Math.min(W * .19, H * .4), ry: H * .085, carte: Math.min(W * .118, H * .2) };
      g.enseigne = { x: W * .725, y0: H * .185, y1: H * .8, l: Math.min(W * .44, H * .92) };
      const h = Math.min(H * .76, W * .5), lp = h / 1.3;
      g.portrait = { x: W * .73 - lp / 2, y: H * .135, l: lp, h };
    }
    return g;
  }

  /* ---------- Découper une illustration en morceaux ---------- */
  function decouper(W, H, alea, { n, min = 4.5, k = 1.45, tremble = .4, nuance = .13, groupe }, dessin) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W); c.height = Math.ceil(H);
    const x = c.getContext('2d', { willReadFrequently: true });
    dessin(x);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let aire = 0;
    for (let j = 1; j < c.height; j += 3) for (let i = 1; i < c.width; i += 3) if (d[(j * c.width + i) * 4 + 3] > 128) aire += 9;
    if (!aire) return [];
    const s = Math.max(min, Math.sqrt(aire / (n * .866)));
    const pts = [];
    for (let j = 0, r = 0; j < c.height; j += s * .866, r++) {
      for (let i = (r % 2) * s / 2; i < c.width; i += s) {
        const px = i + (alea() - .5) * s * tremble, py = j + (alea() - .5) * s * tremble;
        const o = ((py | 0) * c.width + (px | 0)) * 4;
        if (px < 0 || py < 0 || px >= c.width || py >= c.height || !(d[o + 3] > 128)) continue;
        const v = 1 + (alea() - .5) * 2 * nuance;
        pts.push({ x: px, y: py, z: 0, s: s * k * (.86 + alea() * .32), c: [d[o] / 255 * v, d[o + 1] / 255 * v, d[o + 2] / 255 * v], g: groupe ? groupe(px, py) : 0 });
      }
    }
    while (pts.length > n) { pts[Math.floor(alea() * pts.length)] = pts[pts.length - 1]; pts.pop(); }
    return pts;
  }

  /* La rivière qui court au bas de chaque scène : tous les morceaux que la figure n'utilise pas */
  function riviere(W, H, Hc, n, alea, { haut = W < 900 ? .055 : .105, teintes } = {}) {
    const L = W + 120, h = H * haut + (Hc - H);
    const taille = borne(Math.sqrt(L * h / Math.max(1, n)) * 1.75, 7, 30);
    const couches = teintes || [[C.or3, C.t2, C.or], [C.or, C.terra, C.t2], [C.terra, C.t7, C.or, C.prune], [C.prune, C.p7, C.t7]];
    const P = couches.map(l => l.map(rvb));
    return Array.from({ length: n }, () => {
      const v = Math.pow(alea(), .85), l = P[Math.min(P.length - 1, Math.floor(borne(v + (alea() - .5) * .22, 0, .999) * P.length))];
      const c = l[Math.floor(alea() * l.length)], e = 1 + (alea() - .5) * .22;
      return { x: alea() * L - 60, y: Hc - h + v * (h + 8), z: 0, s: taille * (.55 + alea() * 1), c: c.map(q => q * e), g: -1 };
    });
  }

  const police = (px, it = true, gr = 600) => `${it ? 'italic ' : ''}${gr} ${px}px Fraunces, Georgia, serif`;
  /* Écrire un mot, une couleur par lettre, ajusté à une largeur et une hauteur */
  function mot(x, texte, { cx, cy, l, h, it = true, gr = 640, gras = .022, couleurs }) {
    let px = h;
    x.font = police(px, it, gr);
    px = Math.min(px, px * l / x.measureText(texte).width);
    x.font = police(px, it, gr); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    const total = x.measureText(texte).width;
    /* Un contour de la même couleur épaissit les traits fins de Fraunces : sans lui, les papiers ne les couvrent pas */
    x.lineWidth = px * gras; x.lineJoin = 'round';
    [...texte].forEach((ch, i) => {
      const gx = cx - total / 2 + x.measureText([...texte].slice(0, i).join('')).width;
      x.fillStyle = x.strokeStyle = couleurs[i % couleurs.length];
      x.fillText(ch, gx, cy + px * .3); x.strokeText(ch, gx, cy + px * .3);
    });
  }

  /* ---------- Les figures ---------- */
  const FIG = {
    /* 0 · Une rivière de papiers descend d'un soleil d'or jusqu'à nos pieds */
    riviere(g, N, Hc, alea) {
      const { W, H, tel, soleil: S } = g, pts = [];
      const nS = Math.round(N * .13);
      pts.push(...decouper(W, H, alea, { n: nS, min: 4, nuance: .1 }, x => {
        const f = [[1, C.or3], [.8, C.or], [.56, C.terra], [.32, C.or3]];
        f.forEach(([k, c]) => { x.fillStyle = c; x.beginPath(); x.arc(S.x, S.y, S.r * k, Math.PI, TAU); x.fill(); });
      }));
      /* Lit de la rivière : une courbe qui s'élargit vers nous */
      const B = tel ? [[S.x, S.y], [W * 1.04, H * .81], [W * .3, H * .84], [W * .42, H * 1.12]]
        : [[S.x, S.y], [W * 1.04, H * .56], [W * .52, H * .64], [W * .62, H * 1.2]];
      const bz = (t, i) => { const u = 1 - t; return u * u * u * B[0][i] + 3 * u * u * t * B[1][i] + 3 * u * t * t * B[2][i] + t * t * t * B[3][i]; };
      const larg = t => mel(S.r * .25, tel ? W * 1.15 : W * .92, Math.pow(t, 1.9));
      const taille = t => mel(tel ? 3.5 : 4.5, tel ? 20 : 34, Math.pow(t, 1.5));
      const voies = [C.or3, C.or, C.terra, C.t2, C.prune, C.t7, C.or, C.p1, C.prune, C.terra, C.or3].map(rvb);
      let max = 0; for (let t = 0; t <= 1; t += .02) max = Math.max(max, larg(t) / taille(t) ** 2);
      let garde = 0;
      while (pts.length < N && garde++ < N * 60) {
        const t = alea();
        if (alea() > larg(t) / taille(t) ** 2 / max) continue;
        const v = alea() * 2 - 1, w = larg(t);
        const x = bz(t, 0) + v * w / 2, y = bz(t, 1) + v * w * (tel ? .02 : .05) + (alea() - .5) * taille(t);
        if (y > Hc + 40 || y < S.y) continue;
        const c = voies[Math.floor(borne((v + 1) / 2 + (alea() - .5) * .09, 0, .999) * voies.length)], e = 1 + (alea() - .5) * .22;
        pts.push({ x, y, z: 0, s: taille(t) * (.7 + alea() * .75), c: c.map(q => q * e), g: 0 });
      }
      return { pts, genre: FIXE, fond: C.papier };
    },

    /* 1 · On entre dans la rivière : les morceaux nous dépassent */
    plongee(g, N, Hc, alea) {
      const { W, H, tel } = g, P = [C.prune, C.prune, C.p7, C.terra, C.terra, C.t7, C.or, C.or, C.or3, C.t2, C.p1].map(rvb);
      const pts = Array.from({ length: N }, () => {
        const c = P[Math.floor(alea() * P.length)], e = 1 + (alea() - .5) * .2;
        return { x: W / 2 + (alea() - .5) * W * (tel ? 5 : 3.9), y: H / 2 + (alea() - .5) * H * 3.9, z: alea() * 3200 - 2400, s: (tel ? 18 : 24) + alea() * alea() * 52, c: c.map(q => q * e), g: 0 };
      });
      return { pts, genre: PLONGEE, fond: '#F3E8DA', zone: tel ? [W / 2, H * .5, W * .5, H * .17] : [W / 2, H * .5, W * .43, H * .235] };
    },

    /* 2 · Le mascaret : la rivière coule vers la droite, une vague remonte et tout repart dans l'autre sens */
    mascaret(g, N, Hc, alea) {
      const { W, H, tel } = g, P = [C.or, C.or, C.or3, C.terra, C.terra, C.t2, C.papier].map(rvb);
      const taille = Math.sqrt(2.3 * W * .32 * H / N) * 1.6;
      const pts = Array.from({ length: N }, () => {
        const v = alea() * 2 - 1, c = P[Math.floor(alea() * P.length)], e = 1 + (alea() - .5) * .2;
        return { x: (alea() * 2.3 - .5) * W, y: H * (tel ? .575 : .585) + Math.sign(v) * Math.pow(Math.abs(v), .8) * H * (tel ? .112 : .135), z: 0, s: taille * (.6 + alea() * .9), c: c.map(q => q * e), g: 0 };
      });
      return { pts, genre: MASCARET, centre: [tel ? .05 : .1, 0], fond: C.p9 };
    },

    /* 3 · Une table ronde et dix places. La dixième est vide : c'est la vôtre */
    ronde(g, N, Hc, alea) {
      const { W, H, ronde: { x: cx, y: cy, r } } = g;
      const secteur = (x, r0, r1, a0, a1) => { x.beginPath(); x.arc(cx, cy, r1, a0, a1); x.arc(cx, cy, r0, a1, a0, true); x.closePath(); x.fill(); };
      const pts = decouper(W, H, alea, { n: Math.round(N * .62), min: 4.2 }, x => {
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, b = (i + 1) / n * TAU;
          x.fillStyle = i % 2 ? C.prune : C.or; secteur(x, r * .84, r, a, b);
          x.fillStyle = i % 2 ? C.or3 : C.terra; secteur(x, r * .72, r * .84, a, b);
          x.fillStyle = i % 2 ? C.terra : C.t2; const m = (a + b) / 2;
          x.beginPath(); x.arc(cx + Math.cos(m) * r * .84, cy + Math.sin(m) * r * .84, r * .055, 0, TAU); x.fill();
        }
        const t = [C.prune, C.terra, C.or, C.t7, C.prune, C.or, C.terra, C.prune, C.t7];
        for (let i = 1; i < 10; i++) {
          const a = i / 10 * TAU - Math.PI / 2;
          x.fillStyle = t[i - 1]; x.beginPath(); x.arc(cx + Math.cos(a) * r * 1.24, cy + Math.sin(a) * r * 1.24, r * .135, 0, TAU); x.fill();
          x.fillStyle = [C.or3, C.t2, C.prune][i % 3]; x.beginPath(); x.arc(cx + Math.cos(a) * r * 1.24, cy + Math.sin(a) * r * 1.24, r * .06, 0, TAU); x.fill();
        }
      });
      return { pts, genre: RONDE, centre: [cx, cy], fond: '#F8EFE3' };
    },

    /* 4 et 5 · Bonjour, puis Hello */
    bonjour: (g, N, Hc, alea) => ({ fond: '#F6E3D8', genre: FIXE, pts: decouper(g.W, g.H, alea, { n: Math.round(N * .55), min: g.tel ? 3.1 : 4.3, k: 1.5, tremble: .3 },
      x => mot(x, 'Bonjour', { cx: g.mot.x, cy: g.mot.y, l: g.mot.l, h: g.mot.h, couleurs: [C.prune, C.terra, C.prune, C.or, C.t7, C.prune, C.terra] })) }),
    hello: (g, N, Hc, alea) => ({ fond: '#F4E9CE', genre: FIXE, pts: decouper(g.W, g.H, alea, { n: Math.round(N * .55), min: g.tel ? 3.1 : 4.3, k: 1.5, tremble: .3 },
      x => mot(x, 'Hello!', { cx: g.mot.x, cy: g.mot.y, l: g.mot.l * .94, h: g.mot.h * 1.1, couleurs: [C.terra, C.prune, C.t7, C.prune, C.or, C.terra] })) }),

    /* 6 · Quatre marches sortent de la rivière, l'une après l'autre ; en haut, une porte */
    marches(g, N, Hc, alea) {
      const { W, H, marches: M } = g, l = (M.x1 - M.x0) / 4;
      const pts = decouper(W, H, alea, { n: Math.round(N * .72), min: 4.4, groupe: px => borne(Math.floor((px - M.x0) / l), 0, 3) }, x => {
        const fonds = [C.t2, C.or3, C.t2, C.prune], tetes = [C.terra, C.or, C.prune, C.or];
        M.hauts.forEach((y, i) => {
          const x0 = M.x0 + i * l;
          x.fillStyle = fonds[i]; x.fillRect(x0 + 2, y, l - 4, M.bas - y);
          x.fillStyle = tetes[i];
          const p = l / 2 - 2, n = Math.max(1, Math.floor((M.bas - y) / p));
          for (let k = 0; k < n; k++) { /* un motif de demi-disques empilés, comme sur les frises de la charte */
            x.beginPath(); x.arc(x0 + l / 2, y + p * (k + 1) - 2, p * .92, Math.PI, TAU); x.fill();
            x.fillStyle = [C.prune, C.terra, C.or, C.terra][(i + k) % 4];
            x.beginPath(); x.arc(x0 + l / 2, y + p * (k + 1) - 2, p * .5, Math.PI, TAU); x.fill();
            x.fillStyle = tetes[i];
          }
        });
      });
      return { pts, genre: MARCHES, centre: [M.bas, 0], fond: '#F5EDE2' };
    },

    /* 7 · Trois orbites autour d'un éclat : le réseau */
    orbite(g, N, Hc, alea) {
      const { W, H, orbite: O } = g, pts = [], P = [[C.prune, C.p7], [C.or, C.or3], [C.terra, C.t7]].map(l => l.map(rvb));
      const n = Math.round(N * .4);
      for (let i = 0; i < n; i++) {
        const a = i % 3, k = [1.08, .8, 1.3][a], c = P[a][Math.floor(alea() * 2)], e = 1 + (alea() - .5) * .2;
        const ep = (alea() + alea() - 1) * (g.tel ? 7 : 15);
        const angle = alea() * TAU;
        pts.push({ x: angle, y: O.rx * k + ep, z: (O.ry * k * 1.25 + ep * .5), s: (g.tel ? 5 : 8) * (.6 + alea()), c: c.map(q => q * e), g: 0, cle: O.x + Math.cos(angle) * O.rx * k });
      }
      return { pts, genre: ORBITE, centre: [O.x, O.y + O.carte * (g.tel ? .7 : .78)], fond: '#EFE3EA' };
    },

    /* 8 · Une devanture, et le prénom de la visiteuse sur l'enseigne */
    enseigne(g, N, Hc, alea, { nom = 'Votre nom' } = {}) {
      const { W, H, enseigne: E } = g, h = E.y1 - E.y0, x0 = E.x - E.l / 2;
      const nomPts = decouper(W, H, alea, { n: Math.round(N * .34), min: g.tel ? 2.5 : 3.4, k: 1.5, tremble: .25 },
        x => mot(x, nom, { cx: E.x, cy: E.y0 + h * .45, l: E.l * .94, h: h * .33, it: false, gr: 560, gras: .042, couleurs: [C.prune] }));
      const pts = decouper(W, H, alea, { n: Math.round(N * .5), min: g.tel ? 3.4 : 4.6, k: 1.48, tremble: .3 }, x => {
        /* Auvent rayé, à festons */
        const n = 10, l = E.l / n, ha = h * .19;
        for (let i = 0; i < n; i++) {
          x.fillStyle = i % 2 ? C.or3 : C.terra;
          x.fillRect(x0 + i * l, E.y0, l, ha);
          x.beginPath(); x.arc(x0 + (i + .5) * l, E.y0 + ha, l / 2, 0, Math.PI); x.fill();
        }
        x.fillStyle = C.prune; x.fillRect(x0 - l * .2, E.y0 - h * .035, E.l + l * .4, h * .04);
        /* Porte en arche entre deux vitrines */
        const y1 = E.y1, y2 = E.y0 + h * .655, lp = E.l * .2;
        x.fillStyle = C.prune; x.beginPath(); x.arc(E.x, y2 + lp / 2, lp / 2, Math.PI, TAU); x.lineTo(E.x + lp / 2, y1); x.lineTo(E.x - lp / 2, y1); x.fill();
        x.fillStyle = C.or; x.beginPath(); x.arc(E.x, y2 + lp / 2, lp * .33, Math.PI, TAU); x.lineTo(E.x + lp * .33, y1); x.lineTo(E.x - lp * .33, y1); x.fill();
        [[x0 + E.l * .02, C.t2, C.terra, C.prune], [x0 + E.l * .66, C.or3, C.prune, C.terra]].forEach(([vx, f, a, b]) => {
          const vl = E.l * .32, vh = y1 - y2;
          x.fillStyle = f; x.fillRect(vx, y2, vl, vh);
          x.fillStyle = a; x.beginPath(); x.arc(vx + vl * .33, y1 - vh * .1, vl * .27, Math.PI, TAU); x.fill();
          x.fillStyle = b; x.beginPath(); x.arc(vx + vl * .76, y1 - vh * .1, vl * .17, Math.PI, TAU); x.fill();
          x.beginPath(); x.arc(vx + vl * .33, y1 - vh * .1, vl * .13, Math.PI, TAU); x.fill();
          x.fillStyle = C.t7; x.fillRect(vx, y1 - vh * .1, vl, vh * .1);
        });
      });
      return { pts: pts.concat(nomPts), genre: FIXE, fond: '#F7EFDD' };
    },

    /* 9 · Tous les morceaux, ensemble : une femme */
    portrait(g, N, Hc, alea, { image } = {}) {
      const { W, H, portrait: p } = g;
      const pts = decouper(W, H, alea, { n: Math.round(N * .86), min: 3, k: 2, tremble: .4, nuance: .04 }, x => {
        x.beginPath(); x.arc(p.x + p.l / 2, p.y + p.l / 2, p.l / 2, Math.PI, TAU); x.lineTo(p.x + p.l, p.y + p.h); x.lineTo(p.x, p.y + p.h); x.closePath(); x.clip();
        if (image) x.drawImage(image, p.x, p.y, p.l, p.h); else { x.fillStyle = C.prune; x.fillRect(p.x, p.y, p.l, p.h); }
      });
      return { pts, genre: FIXE, fond: '#F3DFD2', net: 1 };
    },

    /* 10 · Pied de page : l'emblème de WDIF, en or */
    embleme(g, N, Hc, alea) {
      const { W, H, tel } = g, d = window.WDIF_FIGURES?.embleme, l = tel ? Math.min(W * .62, H * .3) : Math.max(120, Math.min(W * .28, H * .37, H - 535));   /* le bloc d'adresses prend jusqu'à 460 px en bas */
      const cx = tel ? W * .5 : W * .8, cy = tel ? H * .27 : Math.max(75 + l / 2, Math.min(H * .292, H - 460 - l / 2));
      const pts = decouper(W, H, alea, { n: Math.round(N * .62), min: 3, k: 1.35, tremble: .3 }, x => {
        x.translate(cx - l / 2, cy - l / 2); x.scale(l / 100, l / 100); x.fillStyle = '#D9AA63';
        if (d) x.fill(new Path2D(d), 'evenodd');
      });
      return { pts, genre: FIXE, fond: C.p9, nuit: true, teintes: [[C.or, C.terra], [C.terra, C.t7], [C.prune, C.t7], [C.prune, C.p7]] };
    }
  };

  /* Une figure complète : ses morceaux, puis la rivière, rangés de gauche à droite (avec du désordre)
     pour que chaque morceau trouve sa place suivante sans traverser tout l'écran. */
  function former(nom, W, H, Hc, N, options = {}) {
    const alea = hasard(nom.length * 97 + 13), g = geo(W, H);
    const f = FIG[nom](g, N, Hc, alea, options);
    const reste = N - f.pts.length;
    if (reste > 0) f.pts.push(...riviere(W, H, Hc, reste, alea, { teintes: f.genre === MASCARET ? null : f.teintes }));
    f.pts.length = N;
    f.pts.forEach(p => { p.o = (p.cle ?? p.x) + (alea() - .5) * W * .55; });
    f.pts.sort((a, b) => a.o - b.o);
    return f;
  }
  const serrer = (f, N) => {
    const d = new Float32Array(N * 8);
    f.pts.forEach((p, i) => { d.set([p.x, p.y, p.z, p.s, p.c[0], p.c[1], p.c[2], p.g], i * 8); });
    return d;
  };

  /* ---------- Programme graphique ---------- */
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 coin;
  layout(location=1) in vec4 s;
  layout(location=2) in vec4 a0; layout(location=3) in vec4 a1;
  layout(location=4) in vec4 b0; layout(location=5) in vec4 b1;
  uniform vec2 uR; uniform float uH, uM, uOmbre, uDpr, uElan;
  uniform vec4 uA, uB;      /* genre, avancement, courant, - */
  uniform vec4 uCA, uCB;    /* centre de la figure */
  uniform vec4 uZ; uniform float uZf;
  uniform vec3 uPt;
  out vec2 vUv; out vec3 vCol; flat out int vForme; out float vPx; out float vG; out float vA; out float vVol;
  const float TAU = 6.2831853;

  vec3 poser(vec4 p0, vec4 p1, vec4 k, vec4 c, out vec3 col, out float ech, out float tour) {
    vec3 p = p0.xyz; col = p1.rgb; ech = 1.; tour = 0.;
    int g = int(k.x + .5);
    if (p1.w < -.5) {                                   /* la rivière du bas */
      float L = uR.x + 120.;
      p.x = mod(p.x + k.z * (.55 + .8 * s.x) + 60., L) - 60.;
      p.y += 7. * sin(p.x * .011 + s.y * 2.);
      return p;
    }
    if (g == 1) {                                       /* plongée */
      p.z = mod(p.z + k.y * 4300. + 2400., 3200.) - 2400.;
      ech = (1. - smoothstep(480., 800., p.z)) * smoothstep(-2400., -1800., p.z);
      tour = p.z * .0035 * (s.x - .5);
    } else if (g == 2) {                                /* mascaret */
      float q = k.y, v = .55 * uR.x, U = 1.36 * uR.x / .46;
      float X0 = 1.18 * uR.x + U * .3;
      float tp = clamp((X0 - p.x) / (v + U), 0., 1.);
      p.x += v * min(q, tp) - v * 1.5 * max(0., q - tp);
      float xf = X0 - U * q, d = p.x - xf;
      float passe = smoothstep(-10., 90., d);
      p.y += .035 * uH * sin(p.x / uR.x * 6. + 1.);
      p.y -= uH * (c.x * exp(-d * d / 9000.) + .012 * passe) * (.55 + .7 * s.y);
      vec3 froid = s.y < .3 ? vec3(.42,.25,.38) : s.y < .55 ? vec3(.29,.11,.25) : s.y < .8 ? vec3(.55,.42,.52) : vec3(.36,.2,.33);
      col = mix(froid * (.9 + .25 * s.x), col, passe);
      tour = 3. * exp(-d * d / 26000.) + (q - tp) * 2. * (s.x - .5);
      ech = 1. + .5 * exp(-d * d / 9000.);
    } else if (g == 3) {                                /* la table tourne, puis s'arrête */
      float a = (1. - k.y) * -1.1; vec2 d = p.xy - c.xy;
      p.xy = c.xy + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
    } else if (g == 4) {                                /* les marches montent une à une */
      float r = smoothstep(0., 1., (k.y - .02 - p1.w * .1) / .13);
      float bas = c.x + (s.y - .5) * 26.;
      p.y = mix(bas, p.y, r); ech = mix(.75, 1., r);
      tour = (1. - r) * (s.x - .5) * 3.;
    } else if (g == 5) {                                /* orbites */
      float a = p0.x + k.y * 2.6 * (s.z > .5 ? 1. : .8);
      p = vec3(c.xy + vec2(cos(a) * p0.y, sin(a) * p0.z), 0.);
      ech = .8 + .45 * sin(a);
    }
    return p;
  }

  void main() {
    vec3 ca, cb; float ea, eb, ta, tb;
    vec3 pa = poser(a0, a1, uA, uCA, ca, ea, ta), pb = poser(b0, b1, uB, uCB, cb, eb, tb);
    float r4 = fract(s.w);
    float t = clamp(uM * 1.5 - s.z * .5, 0., 1.);
    t = t * t * (3. - 2. * t);
    float vol = sin(3.14159 * t);
    vec3 p = mix(pa, pb, t);
    float an = s.x * TAU + t * 2.6;
    p.xy += vol * vec2(cos(an), sin(an) - .35) * (30. + 130. * s.y);
    p.z += vol * (40. + 330. * r4 * r4);
    float taille = mix(a0.w * ea, b0.w * eb, t) * (1. + vol * .85);

    float F = 900. / max(60., 900. - p.z);
    vec2 m = vec2(uR.x, uH) * .5;
    vec2 xy = m + (p.xy - m) * F;
    taille *= F;

    vec2 dz = (xy - uZ.xy) / uZ.zw; float l = max(length(dz), .001);
    xy = uZ.xy + dz / l * pow(pow(l, 4.) + uZf, .25) * uZ.zw;

    vec2 dm = xy - uPt.xy; float g = exp(-dot(dm, dm) / 11000.) * uPt.z;
    xy += dm / max(length(dm), 1.) * g * 30.;

    float tx = (s.x - .5) * .7 + mix(ta, tb, t) + t * TAU * floor(1. + s.z * 2.) + g * 1.4;
    float ty = (s.y - .5) * .7 + t * TAU * floor(r4 * 2.) - g * 1.1;
    float cx = cos(tx), cy = cos(ty);
    vec2 v = coin * taille * .56;
    float rz = s.x * TAU + t * 1.7 * (r4 - .5);
    v = vec2(v.x * cos(rz) - v.y * sin(rz), v.x * sin(rz) + v.y * cos(rz));
    v.x *= mix(.12, 1., abs(cy)) * sign(cy + .0001); v.y *= mix(.12, 1., abs(cx)) * sign(cx + .0001);
    v.x += uElan * v.y * .25;

    vec3 col = mix(ca, cb, t);
    if (cx * cy < 0.) col = mix(col, vec3(.985, .97, .945), .55);   /* le dos du papier est plus clair */
    vCol = col * (1. + .13 * sin(tx) - .1 * sin(ty));
    xy += v;
    if (uOmbre > .5) xy += vec2(.07, .16) * taille + vec2(5., 15.) * vol;
    vVol = vol;
    vA = 1. - smoothstep(130., 260., taille);
    vUv = coin * 1.12; vForme = int(s.w); vPx = taille * .5 * uDpr; vG = s.y * 91.7 + s.x * 13.1;
    gl_Position = vec4((xy / uR * 2. - 1.) * vec2(1., -1.), 0., 1.);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv; in vec3 vCol; flat in int vForme; in float vPx; in float vG; in float vA; in float vVol;
  uniform float uOmbre, uNet; uniform vec4 uOmbreCol;
  out vec4 o;
  float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
  float boite(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
  float forme(vec2 p) {
    if (vForme == 0) return boite(p, vec2(.8)) + (bruit(p * 3.5 + vG) - .5) * .16;                 /* carré déchiré */
    if (vForme == 1) return max(length(p - vec2(0., .5)) - 1., p.y - .5);                           /* demi-disque */
    if (vForme == 2) return max(length(p + .85) - 1.7, max(-p.x - .85, -p.y - .85));                /* quart */
    if (vForme == 3) return length(p) - .88;                                                        /* rond */
    if (vForme == 4) return max(length(p - vec2(.75, .75)) - 1.62, length(p + vec2(.75, .75)) - 1.62) * .9;  /* feuille */
    if (vForme == 5) return p.y < 0. ? length(p) - .72 : boite(p - vec2(0., .4), vec2(.72, .5));    /* arche */
    if (vForme == 6) return boite(p, vec2(.95, .52)) + (bruit(p * 3. + vG) - .5) * .12;             /* bande déchirée */
    float a = atan(p.y, p.x), r = length(p);                                                        /* éclat */
    return r - mix(.42, 1., pow(abs(cos(a * 4.)), 2.2));
  }
  void main() {
    float d = forme(vUv), aa = max(fwidth(d), .001);
    if (uOmbre > .5) { float a = (1. - smoothstep(-.25, .12 + aa, d)) * uOmbreCol.a * vA * (1. - .6 * vVol); o = vec4(uOmbreCol.rgb * a, a); return; }
    float a = (1. - smoothstep(-aa * .6, aa * .6, d)) * vA;
    if (a < .003) discard;
    vec3 c = vCol;
    c *= 1. + (bruit(vUv * vPx * .45 + vG) - .5) * .09;                      /* grain du papier */
    c = mix(c, vec3(1., .985, .96), .32 * (1. - uNet) * smoothstep(-2.4 * aa, -.4 * aa, d) * step(9., vPx));   /* tranche claire */
    o = vec4(clamp(c, 0., 1.) * a, a);
  }`;

  function creer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    let prog, U, N = 0, W = 0, H = 0, Hc = 0, dpr = 1, graine, figures = {}, lieA = null, lieB = null, options = {};

    function programme() {
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      U = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k))) });
      const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      graine = null; lieA = lieB = null; figures = {}; N = 0;
    }
    function graines() {
      const r = hasard(2025), d = new Float32Array(N * 4);
      const sac = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7];
      for (let i = 0; i < N; i++) d.set([r(), r(), r(), sac[Math.floor(r() * sac.length)] + r() * .98], i * 4);
      graine = graine || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, graine); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    }
    function lier(base, f) {
      gl.bindBuffer(gl.ARRAY_BUFFER, f.vbo);
      for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(base + k); gl.vertexAttribPointer(base + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(base + k, 1); }
    }
    const M = {
      get N() { return N; }, get H() { return H; }, get W() { return W; },
      dimensions(w, h, hc) {
        const n = w < 900 ? 6000 : borne(Math.round(w * h / 144), 7000, 13000);
        W = w; H = h; Hc = Math.max(h, hc); dpr = Math.min(w < 900 ? 2 : 1.75, devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hc * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        Object.values(figures).forEach(f => gl.deleteBuffer(f.vbo));
        figures = {}; lieA = lieB = null;
        if (n !== N) { N = n; graines(); }
      },
      figure(nom, opt) {
        if (opt) options[nom] = opt;
        if (figures[nom]) return figures[nom];
        const f = former(nom, W, H, Hc, N, options[nom]);
        f.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, f.vbo); gl.bufferData(gl.ARRAY_BUFFER, serrer(f, N), gl.STATIC_DRAW);
        f.pts = null;
        return (figures[nom] = f);
      },
      /* Refaire une figure (le prénom a changé) en gardant l'ancienne sous un autre nom pour le trajet */
      refaire(nom, opt, ancien) {
        if (figures[ancien]) gl.deleteBuffer(figures[ancien].vbo);
        figures[ancien] = figures[nom]; delete figures[nom]; lieA = lieB = null;
        return M.figure(nom, opt);
      },
      rendre({ a, b, m = 0, qa = 0, qb = 0, fa = 0, fb = 0, pt = [0, 0, 0], elan = 0, zone = true }) {
        const A = M.figure(a), B = M.figure(b);
        if (lieA !== A) { lier(2, A); lieA = A; }
        if (lieB !== B) { lier(4, B); lieB = B; }
        gl.uniform2f(U.uR, W, Hc); gl.uniform1f(U.uH, H); gl.uniform1f(U.uM, m); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uElan, elan);
        gl.uniform4f(U.uA, A.genre, qa, fa, 0); gl.uniform4f(U.uB, B.genre, qb, fb, 0);
        gl.uniform4f(U.uCA, ...(A.centre || [0, 0]), 0, 0); gl.uniform4f(U.uCB, ...(B.centre || [0, 0]), 0, 0);
        const za = A.zone ? 1 - doux(borne(m * 1.6)) : 0, zb = B.zone ? doux(borne(m * 1.6 - .6)) : 0;
        gl.uniform4f(U.uZ, ...(A.zone || B.zone || [0, 0, 1, 1])); gl.uniform1f(U.uZf, !zone ? 0 : a === b ? (A.zone ? 1 : 0) : Math.max(za, zb));
        gl.uniform3f(U.uPt, ...pt); gl.uniform1f(U.uNet, mel(A.net || 0, B.net || 0, m));
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        const nuit = mel(A.fond === C.p9 ? 1 : 0, B.fond === C.p9 ? 1 : 0, m);
        gl.uniform4f(U.uOmbreCol, .13, .05, .1, mel(.2, .5, nuit));
        gl.uniform1f(U.uOmbre, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
        gl.uniform1f(U.uOmbre, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
      },
      perdu: false
    };
    programme();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); M.perdu = true; });
    canvas.addEventListener('webglcontextrestored', () => { programme(); M.perdu = false; const [w, h, hc] = [W, H, Hc]; W = 0; M.dimensions(w, h, hc); M.auRetour?.(); });
    return M;
  }

  /* ---------- Version fixe, en Canvas 2D ---------- */
  function dessiner(ctx, nom, W, H, options = {}) {
    const N = W < 900 ? 2600 : 5200, f = former(nom, W, H, H, N, options), r = hasard(7);
    f.pts.forEach(p => {
      let { x, y, s } = p;
      if (f.genre === ORBITE && p.g >= 0) { x = f.centre[0] + Math.cos(p.x) * p.y; y = f.centre[1] + Math.sin(p.x) * p.z; }
      if (f.genre === PLONGEE) {
        const F = 900 / (900 - p.z); x = W / 2 + (x - W / 2) * F; y = H / 2 + (y - H / 2) * F; s = Math.min(90, s * F);
        const z = f.zone, dx = (x - z[0]) / z[2], dy = (y - z[1]) / z[3], l = Math.hypot(dx, dy) || 1, k = Math.pow(l ** 4 + 1.6, .25) / l; x = z[0] + dx * k * z[2]; y = z[1] + dy * k * z[3];
      }
      if (f.genre === MASCARET) y += .035 * H * Math.sin(x / W * 6 + 1);
      if (x < -60 || x > W + 60 || y > H + 60 || y < -60) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU);
      ctx.fillStyle = `rgb(${p.c.map(c => Math.round(borne(c) * 255)).join(',')})`;
      const q = r(), a = s * .46;
      ctx.beginPath();
      if (q < .5) ctx.rect(-a, -a, a * 2, a * 2); else if (q < .7) ctx.arc(0, a * .4, a * 1.1, Math.PI, TAU); else if (q < .85) ctx.arc(0, 0, a, 0, TAU); else { ctx.moveTo(-a, -a); ctx.arc(-a, -a, a * 2, 0, Math.PI / 2); }
      ctx.fill(); ctx.restore();
    });
    return f;
  }

  return { creer, dessiner, geo };
})();
