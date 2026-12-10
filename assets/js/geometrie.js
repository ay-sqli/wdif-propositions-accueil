/* WDIF · Formes géométriques et illustrations (v1, 10 décembre 2026)

   1. Mosaïques : <div class="geo" data-geo="jeton jeton …" style="--cols:4">
      Jeton de forme : forme.couleur.fond[/rotation][!][@colonnesxlignes]
        formes  : demi quart rond anneau arche feuille pilule points rayures eclat vague oeil coins demis plein
        couleurs: prune prune9 prune1 terra terra7 terra2 sable sable2 or or3 papier blanc vide
        /90     : rotation de la forme en degrés ; ! : la forme tourne au défilement (avec data-progress)
      Jeton de photo : img:chemin.jpg:decoupe[:x%_y%][@colonnesxlignes]
        découpes : carre arrondi arche rond pilule feuille feuille2 quart quart2
      data-geo-auto="24" (+ data-seed) : frise tirée au hasard dans la palette.

   2. Illustrations : <div class="illu" data-illu="cercle"></div>
      cercle, conversation, accompagnement, reseau, seuil, soutien, paysage.

   Tout est décoratif (aria-hidden) et apparaît en entrant à l'écran. */
(() => {
  /* ---------- Palette ---------- */
  const V = { prune: 'var(--prune)', prune9: 'var(--prune-900)', prune1: 'var(--prune-100)', terra: 'var(--terracotta)',
    terra7: 'var(--terracotta-700)', terra2: 'var(--terracotta-200)', sable: 'var(--sable)', sable2: 'var(--sable-200)',
    or: 'var(--or)', or3: 'var(--or-300)', papier: 'var(--papier)', blanc: '#fff', vide: 'transparent' };
  const K = { prune: '#4B1D3F', p9: '#2B0F24', p1: '#EFE3EA', terra: '#B8562F', t7: '#96421F', t2: '#F2D3C2',
    sable: '#EEE3D3', s2: '#F5EDE2', or: '#C9A23A', or3: '#EAD9A6', papier: '#FBF7F1' };
  const PEAU = ['#7A4A33', '#B9784F', '#4E2F22', '#D9A47A', '#9C5F3F'];
  const CH = '#2B1A14';

  /* ---------- Formes de tuile (repère 100 × 100) ---------- */
  const etoile = (n, R, r, cx = 50, cy = 50) => {
    const p = [];
    for (let k = 0; k < n * 2; k++) {
      const a = Math.PI * k / n - Math.PI / 2, rr = k % 2 ? r : R;
      p.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return p.join(' ');
  };
  const F = {
    demi: f => `<path d="M0 100A50 50 0 0 1 100 100Z" style="fill:${f}"/>`,
    quart: f => `<path d="M0 0H100A100 100 0 0 1 0 100Z" style="fill:${f}"/>`,
    rond: f => `<circle cx="50" cy="50" r="40" style="fill:${f}"/>`,
    anneau: f => `<circle cx="50" cy="50" r="33" style="fill:none;stroke:${f};stroke-width:14"/>`,
    arche: f => `<path d="M18 100V48A32 32 0 0 1 82 48V100Z" style="fill:${f}"/>`,
    feuille: f => `<path d="M0 100A100 100 0 0 1 100 0A100 100 0 0 1 0 100Z" style="fill:${f}"/>`,
    pilule: f => `<rect x="6" y="30" width="88" height="40" rx="20" style="fill:${f}"/>`,
    points: f => [20, 50, 80].map(y => [20, 50, 80].map(x => `<circle cx="${x}" cy="${y}" r="7" style="fill:${f}"/>`).join('')).join(''),
    rayures: f => [0, 20, 40, 60, 80].map(x => `<rect x="${x}" y="0" width="10" height="100" style="fill:${f}"/>`).join(''),
    eclat: f => `<polygon points="${etoile(8, 46, 17)}" style="fill:${f}"/>`,
    vague: f => `<path d="M2 50A12 12 0 0 1 26 50A12 12 0 0 0 50 50A12 12 0 0 1 74 50A12 12 0 0 0 98 50" style="fill:none;stroke:${f};stroke-width:9;stroke-linecap:round"/>`,
    oeil: f => `<path d="M0 50A64 64 0 0 1 100 50A64 64 0 0 1 0 50Z" style="fill:${f}"/>`,
    coins: f => `<path d="M0 0H46A46 46 0 0 1 0 46ZM100 100H54A46 46 0 0 1 100 54Z" style="fill:${f}"/>`,
    demis: f => `<path d="M0 50A25 25 0 0 1 50 50ZM50 50A25 25 0 0 0 100 50Z" style="fill:${f}"/>`,
    plein: () => ''
  };

  const tuile = (jeton, i) => {
    let span = '';
    const at = jeton.lastIndexOf('@');
    if (at > 0) {
      const [c, l] = jeton.slice(at + 1).split('x').map(Number);
      span = `grid-column:span ${c || 1};grid-row:span ${l || 1};aspect-ratio:${c || 1}/${l || 1};`;
      jeton = jeton.slice(0, at);
    }
    if (jeton.startsWith('img:')) {
      const [, src, decoupe = 'carre', pos = '50%_50%'] = jeton.split(':');
      return `<div class="geo-t geo-img geo-${decoupe}" style="${span}--i:${i}"><img src="${src}" alt="" loading="lazy" decoding="async" style="object-position:${pos.replace('_', ' ')}"></div>`;
    }
    const spin = jeton.endsWith('!');
    if (spin) jeton = jeton.slice(0, -1);
    const [forme, rot = '0'] = jeton.split('/');
    const [nom, fg = 'prune', bg = 'vide'] = forme.split('.');
    const dessin = (F[nom] || F.plein)(V[fg] || fg);
    return `<div class="geo-t${spin ? ' geo-spin' : ''}" style="${span}--i:${i};--r:${rot}deg;background:${V[bg] || bg}">` +
      `<svg viewBox="0 0 100 100" focusable="false"><g class="s"><g class="f">${dessin}</g></g></svg></div>`;
  };

  /* Frise au hasard, reproductible (graine) */
  const hasard = graine => () => { graine |= 0; graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const PAIRES = [['or', 'prune'], ['prune', 'sable'], ['terra', 'papier'], ['papier', 'terra'], ['prune', 'prune1'], ['terra', 'or3'],
    ['prune', 'terra2'], ['or', 'sable'], ['or3', 'prune'], ['prune9', 'or3'], ['terra2', 'terra7'], ['sable', 'prune']];
  const FORMES_AUTO = ['demi', 'quart', 'rond', 'arche', 'feuille', 'demis', 'oeil', 'coins', 'anneau', 'points', 'eclat', 'pilule'];
  const auto = (n, graine) => {
    const r = hasard(graine);
    return Array.from({ length: n }, () => {
      const [fg, bg] = PAIRES[Math.floor(r() * PAIRES.length)];
      const nom = FORMES_AUTO[Math.floor(r() * FORMES_AUTO.length)];
      return `${nom}.${fg}.${bg}/${[0, 90, 180, 270][Math.floor(r() * 4)]}${r() < .25 ? '!' : ''}`;
    });
  };

  /* ---------- Illustrations ---------- */
  const fx = v => Math.round(v * 10) / 10;
  const part = (d, c) => `class="p" style="--d:${d}" fill="${c}"`;

  /* Une femme en formes simples : tête, buste en demi-disque, coiffure ou voile. (x, y) = haut de la tête */
  const femme = (x, y, s, o, d = 0) => {
    const k = v => fx(v * s), X = v => fx(x + v * s), Y = v => fx(y + v * s), a = c => part(d, c);
    let g = '';
    if (o.cheveux === 'voile') g += `<path ${a(o.voile)} d="M${X(-27)} ${Y(66)}V${Y(22)}A${k(27)} ${k(27)} 0 0 1 ${X(27)} ${Y(22)}V${Y(66)}Z"/>`;
    if (o.cheveux === 'long') g += `<path ${a(o.ch || CH)} d="M${X(-23)} ${Y(66)}V${Y(18)}A${k(23)} ${k(23)} 0 0 1 ${X(23)} ${Y(18)}V${Y(66)}Z"/>`;
    if (o.cheveux === 'chignon') g += `<circle ${a(o.ch || CH)} cx="${X(5)}" cy="${Y(-7)}" r="${k(11)}"/>`;
    if (o.cheveux === 'boucles') g += [195, 230, 270, 310, 345].map(t => { const r = Math.PI * t / 180; return `<circle ${a(o.ch || CH)} cx="${X(21 * Math.cos(r))}" cy="${Y(20 + 21 * Math.sin(r))}" r="${k(10)}"/>`; }).join('');
    g += `<rect ${a(o.peau)} x="${X(-6)}" y="${Y(30)}" width="${k(12)}" height="${k(32)}"/>`;
    g += `<path ${a(o.haut)} d="M${X(-40)} ${Y(100)}A${k(40)} ${k(40)} 0 0 1 ${X(40)} ${Y(100)}Z"/>`;
    if (o.col) g += `<path ${a(o.col)} d="M${X(-12)} ${Y(61)}A${k(12)} ${k(12)} 0 0 0 ${X(12)} ${Y(61)}Z"/>`;
    const voile = o.cheveux === 'voile';
    g += `<circle ${a(o.peau)} cx="${X(0)}" cy="${Y(voile ? 24 : 20)}" r="${k(voile ? 15 : 18)}"/>`;
    if (!voile) g += `<path ${a(o.ch || CH)} d="M${X(-19)} ${Y(19)}A${k(19)} ${k(19)} 0 0 1 ${X(19)} ${Y(19)}Q${X(5)} ${Y(8)} ${X(-19)} ${Y(19)}Z"/>`;
    return g;
  };
  const tasse = (x, y, c, d) => `<rect ${part(d, c)} x="${x}" y="${y}" width="24" height="22" rx="5"/><circle class="p" style="--d:${d}" cx="${x + 26}" cy="${y + 9}" r="6" fill="none" stroke="${c}" stroke-width="4"/>`;
  const bulle = (x, y, w, h, c, d, queue = 'g') => {
    const qx = queue === 'g' ? x + 22 : x + w - 22;
    return `<rect ${part(d, c)} x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/><path ${part(d, c)} d="M${qx - 10} ${y + h - 2}L${qx + (queue === 'g' ? -14 : 14)} ${y + h + 18}L${qx + 10} ${y + h - 2}Z"/>`;
  };
  const etoileP = (cx, cy, R, c, d, n = 8) => `<polygon ${part(d, c)} points="${etoile(n, R, R * .38, cx, cy)}"/>`;
  const feuille = (x, y, h, angle, c, d) => `<g class="p" style="--d:${d}"><path fill="${c}" transform="rotate(${angle} ${x} ${y})" d="M${x} ${y}A${h} ${h} 0 0 1 ${x} ${y - h}A${h} ${h} 0 0 1 ${x} ${y}Z"/></g>`;

  const ILLU = {
    /* Coffee Talk : quatre femmes autour d'une table, tasses et paroles */
    cercle: () => `<svg viewBox="0 0 480 360">
      <path ${part(0, K.sable)} d="M58 360V178A182 182 0 0 1 422 178V360Z"/>
      <circle ${part(1, K.or3)} cx="392" cy="86" r="34"/>
      ${etoileP(96, 92, 20, K.or, 2)}
      <g class="flotte">${bulle(104, 104, 74, 40, K.p1, 7)}<circle ${part(7, K.prune)} cx="126" cy="124" r="4"/><circle ${part(7, K.prune)} cx="141" cy="124" r="4"/><circle ${part(7, K.prune)} cx="156" cy="124" r="4"/>
      ${bulle(300, 118, 60, 36, K.t2, 8, 'd')}<path ${part(8, K.terra)} d="M318 136h24" stroke="${K.terra}" stroke-width="5" stroke-linecap="round"/></g>
      ${femme(132, 160, 1.02, { peau: PEAU[0], haut: K.prune, cheveux: 'voile', voile: K.terra }, 3)}
      ${femme(204, 152, 1.02, { peau: PEAU[3], haut: K.or, cheveux: 'boucles', ch: CH }, 4)}
      ${femme(276, 158, 1.02, { peau: PEAU[2], haut: K.t7, cheveux: 'chignon' }, 5)}
      ${femme(348, 152, 1.02, { peau: PEAU[1], haut: K.p9, cheveux: 'long', col: K.or3 }, 6)}
      <rect ${part(9, K.prune)} x="84" y="262" width="312" height="34" rx="17"/>
      ${tasse(140, 242, K.papier, 10)}${tasse(222, 242, K.or3, 10)}${tasse(304, 242, K.papier, 10)}
      <path ${part(11, K.t2)} d="M150 300H330A90 60 0 0 1 150 300Z"/>
    </svg>`,

    /* Cercles d'anglais en ligne : une femme devant l'ordinateur, la cohorte à l'écran */
    conversation: () => `<svg viewBox="0 0 480 360">
      <circle ${part(0, K.p1)} cx="250" cy="200" r="150"/>
      <rect ${part(1, K.prune)} x="244" y="116" width="182" height="120" rx="12"/>
      <rect ${part(2, K.papier)} x="254" y="126" width="162" height="100" rx="7"/>
      ${[[258, 130, K.sable, PEAU[1], K.terra], [337, 130, K.t2, PEAU[2], K.prune], [258, 178, K.or3, PEAU[4], K.t7], [337, 178, K.p1, PEAU[3], K.or]].map(([x, y, bg, p, h], i) =>
        `<rect ${part(3 + i * .5, bg)} x="${x}" y="${y}" width="75" height="44" rx="5"/><circle ${part(3 + i * .5, p)} cx="${x + 37}" cy="${y + 17}" r="8"/><path ${part(3 + i * .5, h)} d="M${x + 22} ${y + 44}A15 15 0 0 1 ${x + 52} ${y + 44}Z"/>`).join('')}
      <rect ${part(5, K.p9)} x="222" y="236" width="226" height="14" rx="7"/>
      ${femme(150, 140, 1.12, { peau: PEAU[4], haut: K.terra, cheveux: 'voile', voile: K.prune }, 6)}
      <rect ${part(7, K.t7)} x="40" y="252" width="420" height="12" rx="6"/>
      <g class="flotte">${bulle(70, 56, 128, 50, K.terra, 8)}<text class="p" style="--d:8" x="134" y="89" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="24" fill="${K.papier}">Hello!</text>
      ${bulle(300, 40, 140, 50, K.or3, 9, 'd')}<text class="p" style="--d:9" x="370" y="73" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="24" fill="${K.prune}">Bonjour</text></g>
      ${etoileP(452, 150, 14, K.or, 10)}
    </svg>`,

    /* Accompagnement : une femme, son CV à côté d'elle, un escalier de marches arrondies qui mène à une porte ouverte.
       Rien ne se chevauche : la femme dans son arche à gauche, le CV entre elle et l'escalier, la porte posée sur la dernière marche. */
    accompagnement: () => `<svg viewBox="0 0 480 360">
      <path ${part(0, K.sable)} d="M18 330V226A100 100 0 0 1 218 226V330Z"/>
      ${[0, 1, 2].map(i => `<rect ${part(1 + i * .6, [K.t2, K.or3, K.p1][i])} x="${248 + i * 54}" y="${282 - i * 42}" width="54" height="${48 + i * 42}"/><path ${part(1.3 + i * .6, [K.terra, K.or, K.prune][i])} d="M${248 + i * 54} ${282 - i * 42}A27 27 0 0 1 ${302 + i * 54} ${282 - i * 42}Z"/>`).join('')}
      <rect ${part(2.8, K.t2)} x="410" y="156" width="54" height="174"/>
      <path ${part(4, K.prune)} d="M414 156V96A23 23 0 0 1 460 96V156Z"/>
      <path ${part(4.6, K.or3)} d="M422 156V100A15 15 0 0 1 452 100V156Z"/>
      ${etoileP(437, 42, 15, K.or, 6)}
      ${femme(118, 220, 1.1, { peau: PEAU[2], haut: K.prune, cheveux: 'chignon', col: K.t2 }, 7)}
      <g class="p" style="--d:8"><g transform="rotate(-6 196 282)"><rect fill="${K.or}" x="176" y="254" width="40" height="54" rx="6"/>
      <rect fill="${K.papier}" x="184" y="264" width="24" height="5" rx="2.5"/><rect fill="${K.papier}" x="184" y="276" width="17" height="5" rx="2.5"/><rect fill="${K.papier}" x="184" y="288" width="21" height="5" rx="2.5"/></g></g>
      <rect ${part(9, K.p9)} x="0" y="330" width="480" height="10" rx="5"/>
      <g class="flotte"><path ${part(9.5, 'none')} d="M150 196C190 104 300 58 404 84" stroke="${K.terra}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/></g>
    </svg>`,

    /* Formations, mentorat, réseautage : trois femmes reliées autour d'un savoir commun */
    reseau: () => `<svg viewBox="0 0 480 360">
      <g class="flotte"><path ${part(0, 'none')} d="M240 110C140 130 110 170 112 220M240 110C340 130 370 170 368 220M150 300C200 330 280 330 330 300" stroke="${K.prune}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/></g>
      <circle ${part(1, K.or3)} cx="240" cy="218" r="58"/>
      ${etoileP(240, 218, 34, K.or, 2)}
      <circle ${part(2, K.terra)} cx="240" cy="218" r="9"/>
      ${femme(240, 18, .82, { peau: PEAU[1], haut: K.terra, cheveux: 'boucles' }, 3)}
      ${femme(104, 196, .82, { peau: PEAU[3], haut: K.prune, cheveux: 'voile', voile: K.or }, 4)}
      ${femme(376, 196, .82, { peau: PEAU[0], haut: K.t7, cheveux: 'long', col: K.p1 }, 5)}
      <rect ${part(6, K.prune)} x="46" y="284" width="116" height="10" rx="5"/><rect ${part(6, K.prune)} x="318" y="284" width="116" height="10" rx="5"/>
      ${etoileP(56, 60, 12, K.terra, 7)}${etoileP(428, 70, 10, K.or, 7)}
      <circle ${part(7, K.p1)} cx="420" cy="140" r="14"/><circle ${part(7, K.t2)} cx="64" cy="150" r="10"/>
    </svg>`,

    /* Le seuil : une femme passe une arche ; derrière, un soleil qui se lève */
    seuil: () => `<svg viewBox="0 0 400 480">
      <path ${part(0, K.prune)} d="M50 480V196A150 150 0 0 1 350 196V480Z"/>
      <path ${part(1, K.or3)} d="M86 480V200A114 114 0 0 1 314 200V480Z"/>
      <path ${part(2, K.terra)} d="M120 480A80 80 0 0 1 280 480Z"/>
      <g class="flotte">${etoileP(200, 150, 26, K.papier, 3)}<circle ${part(3, K.or)} cx="128" cy="236" r="9"/><circle ${part(3, K.t2)} cx="276" cy="210" r="12"/></g>
      ${femme(200, 280, 1.3, { peau: PEAU[0], haut: K.prune, cheveux: 'voile', voile: K.t7 }, 4)}
      <rect ${part(5, K.p9)} x="20" y="468" width="360" height="12" rx="6"/>
    </svg>`,

    /* Soutenir : deux mains se tapent dans la main (manches longues, seules les mains sont nues), un éclat au contact, un cœur au-dessus.
       Les mains arrivent des côtés et se frappent quand l'illustration entre à l'écran, puis encore au survol (geometrie.css). */
    soutien: () => {
      /* Une main ouverte, doigts serrés vers le haut, pouce écarté vers l'extérieur ; le côté +x touche l'autre main ; origine = poignet */
      const doigts = [[-26, -110], [-13, -132], [0, -136], [13, -122]];
      const main = (peau, manche, poignet) => `
        <path fill="${manche}" d="M-30 8H30L38 190H-38Z"/><rect fill="${poignet}" x="-32" y="-2" width="64" height="20" rx="10"/>
        <g fill="${peau}">
          <rect x="-15" y="-12" width="30" height="18" rx="7"/>
          <rect x="-26" y="-82" width="52" height="82" rx="16"/>
          ${doigts.map(([x, y]) => `<rect x="${x}" y="${y}" width="13.5" height="${-y - 56}" rx="6.75"/>`).join('')}
          <g transform="translate(-19 -32) rotate(-38)"><rect x="-9.5" y="-58" width="19" height="64" rx="9.5"/></g>
        </g>
        <g fill="none" stroke="rgba(43,15,36,.17)" stroke-width="2.5" stroke-linecap="round">
          <path d="M-13 -100V-72"/><path d="M0 -118V-74"/><path d="M13 -112V-72"/><path d="M-12 -34Q-2 -26 8 -32"/>
        </g>`;
      return `<svg viewBox="0 0 480 360" style="overflow:hidden">
      <circle ${part(0, K.sable)} cx="240" cy="204" r="146"/>
      <g class="tape tape-g"><g transform="translate(177 292) rotate(20)">${main(PEAU[1], K.prune, K.p1)}</g></g>
      <g class="tape tape-d"><g transform="translate(303 292) rotate(-20) scale(-1 1)">${main(PEAU[3], K.or, K.or3)}</g></g>
      <g class="tape-eclat">
        ${[-70, -35, 0, 35, 70].map(a => { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); return `<path d="M${fx(240 + s * 20)} ${fx(152 - c * 20)}L${fx(240 + s * 44)} ${fx(152 - c * 44)}" stroke="${K.or}" stroke-width="6" stroke-linecap="round"/>`; }).join('')}
      </g>
      <g class="tape-coeur"><path fill="${K.terra}" d="M240 50C228 32 200 36 200 58C200 74 220 86 240 100C260 86 280 74 280 58C280 36 252 32 240 50Z"/><circle fill="${K.t2}" cx="218" cy="56" r="5.5"/></g>
      ${etoileP(92, 120, 16, K.or, 4)}${etoileP(392, 104, 12, K.prune, 4)}${etoileP(410, 196, 8, K.terra, 5)}${etoileP(70, 214, 8, K.prune, 5)}
    </svg>`;
    },

    /* Grand Moncton : collines, rivière, pont, maisons, la tour */
    paysage: () => `<svg viewBox="0 0 960 300" preserveAspectRatio="xMidYMax slice">
      <circle ${part(0, K.or3)} cx="808" cy="86" r="48"/>
      <path ${part(1, K.sable)} d="M-40 300A190 190 0 0 1 340 300Z"/>
      <path ${part(1.5, K.t2)} d="M300 300A240 240 0 0 1 780 300Z"/>
      <path ${part(2, K.p1)} d="M640 300A170 170 0 0 1 980 300Z"/>
      <rect ${part(3, K.prune)} x="718" y="96" width="30" height="180"/><path ${part(3, K.prune)} d="M712 100A21 21 0 0 1 754 100Z"/><rect ${part(3, K.or)} x="728" y="120" width="10" height="10"/>
      ${[[120, K.terra, 46], [176, K.prune, 56], [236, K.or, 40], [560, K.t7, 50], [618, K.prune, 40], [860, K.terra, 52]].map(([x, c, h], i) =>
        `<rect ${part(4 + i * .3, c)} x="${x}" y="${270 - h}" width="44" height="${h}"/><path ${part(4 + i * .3, c)} d="M${x} ${270 - h}A22 22 0 0 1 ${x + 44} ${270 - h}Z"/><rect ${part(4.2 + i * .3, K.papier)} x="${x + 16}" y="${270 - h + 12}" width="12" height="16" rx="6"/>`).join('')}
      ${[300, 340, 470, 510, 910].map((x, i) => feuille(x, 272, 54 + (i % 2) * 14, 0, i % 2 ? K.t7 : K.prune, 6 + i * .2)).join('')}
      <rect ${part(7, K.prune)} x="0" y="268" width="960" height="32"/>
      <path ${part(8, 'none')} d="M0 284Q30 274 60 284T120 284T180 284T240 284T300 284T360 284T420 284T480 284T540 284T600 284T660 284T720 284T780 284T840 284T900 284T960 284" stroke="${K.p1}" stroke-width="3"/>
      <path ${part(8.5, K.terra)} d="M360 268V244H700V268H676A28 28 0 0 0 620 268H596A28 28 0 0 0 540 268H516A28 28 0 0 0 460 268H436A28 28 0 0 0 384 268Z"/>
      <g class="flotte">${etoileP(470, 70, 10, K.or, 9)}${etoileP(140, 120, 8, K.terra, 9)}${etoileP(640, 140, 7, K.prune, 9)}</g>
    </svg>`
  };

  /* ---------- Mise en place ---------- */
  document.querySelectorAll('[data-geo], [data-geo-auto]').forEach(el => {
    const jetons = el.hasAttribute('data-geo-auto')
      ? auto(+el.dataset.geoAuto || 12, +el.dataset.seed || 7)
      : el.dataset.geo.trim().split(/\s+/);
    el.classList.add('geo');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = jetons.map(tuile).join('');
  });
  document.querySelectorAll('[data-illu]').forEach(el => {
    const f = ILLU[el.dataset.illu];
    if (!f) return;
    el.classList.add('illu');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = f();
  });

  /* Lignes de la grille = largeur d'une colonne : les tuiles qui s'étendent (@2x1, @1x2) tombent juste */
  const grilles = [...document.querySelectorAll('.geo')];
  const mesurer = () => grilles.forEach(el => {
    const cs = getComputedStyle(el), n = cs.gridTemplateColumns.split(' ').length, gap = parseFloat(cs.columnGap) || 0;
    const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (w > 0) { el.style.gridAutoRows = `${((w - (n - 1) * gap) / n).toFixed(2)}px`; el.classList.add('geo-lignes'); }
  });
  mesurer();
  if ('ResizeObserver' in window) { let t; new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(mesurer); }).observe(document.documentElement); }

  const cibles = document.querySelectorAll('.geo, .illu');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const montrer = el => { el.classList.add('is-in'); setTimeout(() => el.classList.add('is-done'), 2400); };
  if (reduit || !('IntersectionObserver' in window)) { cibles.forEach(montrer); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { montrer(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .12 });
  cibles.forEach(el => el.closest('[data-immediate]') ? montrer(el) : io.observe(el));
})();
