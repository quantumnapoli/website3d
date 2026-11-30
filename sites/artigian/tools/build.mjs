// Artigian — generatore statico.
// Legge data/products.json e scrive tutte le pagine HTML (home, catalogo, 57 schede, azienda,
// professionisti, contatti, 404) + sitemap.xml e robots.txt. Nessuna dipendenza esterna.
// Uso: node sites/artigian/tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
// Versione di CSS e JS dal loro contenuto: ogni modifica cambia gli URL (?v=…), così il browser non può mai
// combinare HTML nuovo con CSS o script vecchi presi dalla cache. Gli import interni ai moduli prendono la stessa
// versione tramite l'import map (una sola istanza per modulo).
const JS_FILES = fs.readdirSync(path.join(ROOT, 'assets/js')).filter((f) => f.endsWith('.js')).sort();
const VERSION = (await import('node:crypto')).createHash('sha256')
  .update([path.join(ROOT, 'assets/css/site.css'), ...JS_FILES.map((f) => path.join(ROOT, 'assets/js', f))].map((f) => fs.readFileSync(f)).join('\n'))
  .digest('hex').slice(0, 10);
const SITE_URL = 'https://artigian-art-of-taste.netlify.app';
const OFFICIAL = 'https://www.artigiansurgelati.it/';
const PORTFOLIO = 'https://website3d-food-concepts.netlify.app';
// Concept dimostrativo: noindex. Metti false quando il sito diventa ufficiale.
const CONCEPT = true;

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/products.json'), 'utf8'));
const exists = (p) => fs.existsSync(path.join(ROOT, p));

/* ------------------------------------------------------------------ dati */
const CATS = [
  { key: 'rosticceria', label: 'Rosticceria', parent: null, scene: 'cat-rosticceria', reveal: 'circle',
    intro: 'Il cuore napoletano: panature dorate, ripieni filanti, la croccantezza che si sente prima del primo morso.' },
  { key: 'rusticheria', label: 'Rusticheria', parent: null, scene: 'cat-rusticheria', reveal: 'blinds',
    intro: 'Sfoglia a strati, pizzette e calzoncelli: il forno come racconto.' },
  { key: 'frittelleria', label: 'Frittelleria', parent: null, scene: 'cat-frittelleria', reveal: 'slit',
    intro: 'Pastelle leggere, terra e mare: piccoli morsi irregolari, uno diverso dall’altro.' },
  { key: 'porzionati', label: 'Porzionati', parent: 'Gastronomia', scene: 'cat-porzionati', reveal: 'diagonal',
    intro: 'La gastronomia di casa in porzione: dalla mezza porzione alla family.' },
  { key: 'finger-food', label: 'Finger food', parent: 'Gastronomia', scene: 'cat-finger-food', reveal: 'zoom',
    intro: 'Bocconi da condividere, dal banco all’aperitivo.' },
];
const CAT = Object.fromEntries(CATS.map((c) => [c.key, c]));

const FIX = { 'tramenzino': 'tramezzino' }; // refusi evidenti del sito originale
const fix = (s) => Object.entries(FIX).reduce((a, [k, v]) => a.replaceAll(k, v), s);
const minutes = (t) => { const n = (t || '').match(/\d+/g); return n ? n.map(Number) : []; };
const degrees = (t) => { const n = (t || '').match(/\d+/g); return n ? Number(n[0]) : null; };

const products = raw.map((p) => {
  const cat = p.subcategory === 'finger-food-gourmet' ? 'finger-food' : (p.subcategory || p.category);
  const desc = p.description.map(fix);
  const mins = minutes(p.preparation.time);
  return {
    ...p, cat, desc,
    displayName: p.name,
    summary: desc[0] && desc[0].length < 90 ? desc[0] : (p.formats.length ? `Formati: ${p.formats.join(', ')}` : ''),
    timeMin: mins[0] ?? null, timeMax: mins[mins.length - 1] ?? null,
    ovenC: degrees(p.preparation.oven), fryerC: degrees(p.preparation.fryer),
    img: `media/products/${p.slug}.webp`,
    imgXL: exists(`media/products/xl/${p.slug}.webp`) ? `media/products/xl/${p.slug}.webp` : null,
  };
});
const BY = Object.fromEntries(products.map((p) => [p.slug, p]));
const inCat = (k) => products.filter((p) => p.cat === k);
const SIGNATURE = ['crocche-napoletano', 'arancino-grande', 'frittatina-di-pasta', 'parmigiana', 'pizzetta-salsiccia-e-friarielli', 'frittelle-misto-terra'];
const CHANNELS = [
  { key: 'bar', label: 'Bar', icon: 'bar' },
  { key: 'pub', label: 'Pub', icon: 'pub' },
  { key: 'gastronomia', label: 'Gastronomie', icon: 'chef' },
];
const strong = (k) => products.filter((p) => p.channelRating && p.channelRating[k] >= 3);
const allTimes = products.flatMap((p) => [p.timeMin, p.timeMax]).filter((x) => x != null);
const allTemps = products.flatMap((p) => [p.ovenC]).filter(Boolean);
const STATS = {
  total: products.length,
  tMin: Math.min(...allTimes), tMax: Math.max(...allTimes),
  cMin: Math.min(...allTemps), cMax: Math.max(...allTemps),
  fryer: products.filter((p) => p.fryerC).length,
};

const CONTACT = {
  company: 'Gelartigian S.a.s.',
  legal: ['Via Eduardo De Filippo, 2', '80014 Giugliano in Campania (NA)'],
  plant: ['Via Larga – Area P.I.P.', '81038 Trentola Ducenta (CE)'],
  phones: ['081 8142870', '081 5063988'],
  fax: '081 19721052',
  email: 'info@gelartigian.it',
  facebook: 'https://www.facebook.com/artigian.festa',
};
const tel = (n) => `tel:+39${n.replace(/\s/g, '')}`;

/* ------------------------------------------------------------------ helpers */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const scene = (R, name, alt, { cls = '', sizes = '100vw', eager = false, attrs = '' } = {}) =>
  `<img class="${cls}" src="${R}media/scene/${name}.webp" srcset="${R}media/scene/${name}-m.webp 960w, ${R}media/scene/${name}.webp 1920w" sizes="${sizes}" width="1920" height="1086" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${attrs}>`;
const packshot = (R, p, { cls = '', sizes = '(max-width: 760px) 50vw, 25vw', eager = false } = {}) => {
  const srcset = p.imgXL ? `srcset="${R}${p.img} 640w, ${R}${p.imgXL} 1400w" sizes="${sizes}"` : '';
  return `<img class="${cls}" src="${R}${p.img}" ${srcset} width="640" height="569" alt="${esc(p.displayName)} Artigian" ${eager ? '' : 'loading="lazy"'} decoding="async">`;
};
const ICON = {
  time: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  oven: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/><rect x="7" y="12" width="10" height="5" rx="1"/></svg>',
  fryer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M2 10h20M8 14h.01M12 14h.01M16 14h.01M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/></svg>',
  pub: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h9v13H6zM15 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 7c0-2 2-3 4.5-3S15 5 15 7"/></svg>',
  bar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-8 8zM12 13v7M8 20h8M15 3l-2 4"/></svg>',
  chef: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14a4 4 0 1 1 1.5-7.7A4 4 0 0 1 16 6a4 4 0 1 1 1 8v5H7z"/><path d="M7 17h10"/></svg>',
  pack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7l7-4 7 4v10l-7 4-7-4z"/><path d="M5 7l7 4 7-4M12 11v10"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
};
const dots = (n) => `<span class="dots" role="img" aria-label="${n} su 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const prepPills = (p) => [
  p.preparation.time && `<span class="pill">${ICON.time}${esc(p.preparation.time)}</span>`,
  p.preparation.oven && `<span class="pill">${ICON.oven}${esc(p.preparation.oven)}</span>`,
  p.preparation.fryer && `<span class="pill">${ICON.fryer}${esc(p.preparation.fryer)}</span>`,
].filter(Boolean).join('');

const addBtn = (p, cls = '') =>
  `<button class="add ${cls}" type="button" data-add="${p.slug}" data-name="${esc(p.displayName)}" data-cat="${esc(CAT[p.cat].label)}" aria-pressed="false"><span class="add__icon">${ICON.plus}</span><span class="add__label">Aggiungi alla richiesta</span></button>`;

const card = (R, p, { lazy = true } = {}) => `
<li class="card" data-card data-slug="${p.slug}" data-cat="${p.cat}" data-oven="${p.ovenC ? 1 : 0}" data-fryer="${p.fryerC ? 1 : 0}"
  data-time="${p.timeMax ?? ''}" data-pub="${p.channelRating?.pub ?? 0}" data-bar="${p.channelRating?.bar ?? 0}" data-gastro="${p.channelRating?.gastronomia ?? 0}"
  data-formats="${p.formats.length ? 1 : 0}" data-search="${esc([p.displayName, p.menuName, CAT[p.cat].label, ...p.desc, ...p.formats].join(' ').toLowerCase())}">
  <a class="card__link" href="${R}prodotti/${p.slug}/">
    <div class="card__media">${packshot(R, p, { eager: !lazy })}</div>
    <div class="card__body">
      <span class="card__cat">${esc(CAT[p.cat].parent ? CAT[p.cat].parent + ' · ' : '')}${esc(CAT[p.cat].label)}</span>
      <h3 class="card__name">${esc(p.displayName)}</h3>
      ${p.summary ? `<p class="card__sum">${esc(p.summary)}</p>` : ''}
      <div class="card__prep">${prepPills(p)}</div>
    </div>
  </a>
  ${addBtn(p, 'add--card')}
</li>`;

/* ------------------------------------------------------------------ layout */
const loaderHtml = (R) => `<div class="loader" data-loader>
  <p class="sr-only" role="status">Caricamento in corso</p>
  <div class="loader__iris" aria-hidden="true"></div>
  <div class="loader__center" aria-hidden="true">
    <div class="loader__mark">
      <svg class="loader__ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="57" pathLength="100" data-loader-ring/></svg>
      <img src="${R}media/brand/artigian-mark-256.png" width="120" height="120" alt="">
    </div>
    <p class="loader__title" data-loader-title>The Art of Taste</p>
    <p class="loader__words">${CATS.map((c) => `<span data-loader-word>${c.label}</span>`).join('')}</p>
  </div>
  <div class="loader__count" aria-hidden="true"><b data-loader-num>000</b><span>%</span></div>
  <div class="loader__meta" aria-hidden="true">Artigian · Gastronomia artigianale<br>dal 1997 · Trentola Ducenta</div>
  <div class="loader__bar" aria-hidden="true"><i data-loader-bar></i></div>
</div>`;

function layout({ R, file, title, description, main, bodyClass = '', theme = 'dark', scripts = [], jsonld = [], ogImage = 'media/scene/collection.webp', preload = '', pre = '', vetrina = false }) {
  const canonical = SITE_URL + '/' + file.replace(/index\.html$/, '');
  const nav = [['catalogo/', 'Catalogo'], ['azienda/', 'Azienda'], ['professionisti/', 'Professionisti'], ['contatti/', 'Contatti']];
  const html = `<!doctype html>
<html lang="it" data-root="${R}" data-theme="${theme}"${pre ? ' class="is-loading"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${CONCEPT || vetrina ? '<meta name="robots" content="noindex">' : ''}
${vetrina ? '<meta name="format-detection" content="telephone=no, email=no, address=no">' : ''}
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#0f0e0c">
<meta property="og:type" content="website">
<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="Artigian — Gastronomia Artigianale">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE_URL}/${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${R}media/brand/favicon.png">
<link rel="preload" href="${R}assets/fonts/big-shoulders-display-900-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${R}assets/fonts/pt-sans-400-latin.woff2" as="font" type="font/woff2" crossorigin>
${preload}
<link rel="stylesheet" href="${R}assets/css/site.css?v=${VERSION}">
${pre ? '<noscript><style>.loader{display:none!important}</style></noscript>' : ''}
<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(JS_FILES.map((f) => [`${R || './'}assets/js/${f}`, `${R || './'}assets/js/${f}?v=${VERSION}`])) })}</script>
<script src="${R}_shared/vendor/gsap.min.js" defer></script>
<script src="${R}_shared/vendor/ScrollTrigger.min.js" defer></script>
<script src="${R}_shared/vendor/lenis.min.js" defer></script>
<script type="module" src="${R}assets/js/common.js?v=${VERSION}"></script>
${scripts.map((s) => `<script type="module" src="${R}assets/js/${s}?v=${VERSION}"></script>`).join('\n')}
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="${bodyClass}" data-no-webgl>
${pre}
<a class="skip" href="#main">Vai al contenuto</a>
<div class="curtain" aria-hidden="true"><img src="${R}media/brand/artigian-mark-256.png" alt="" width="72" height="72"></div>
<header class="nav" data-nav>
  <a class="nav__brand" href="${R}" aria-label="Artigian, torna alla home"><img src="${R}media/brand/artigian-mark-256.png" width="46" height="46" alt="Artigian"></a>
  <nav class="nav__links" aria-label="Principale">${nav.map(([h, l]) => `<a href="${R}${h}" data-roll${file.startsWith(h) ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <button class="nav__quote" type="button" data-quote-open aria-haspopup="dialog" aria-controls="drawer"><span>Richiesta</span><b data-quote-count>0</b></button>
  <button class="nav__burger" type="button" data-menu-toggle aria-expanded="false" aria-controls="menu"><span class="sr-only">Menu</span><i></i><i></i></button>
</header>
${vetrina ? '' : `<div class="menu" id="menu" data-menu hidden>
  <nav aria-label="Menu mobile">${[['', 'Home'], ...nav].map(([h, l], i) => `<a href="${R}${h}"><small>0${i + 1}</small>${l}</a>`).join('')}</nav>
  <div class="menu__foot"><a href="${tel(CONTACT.phones[0])}">${CONTACT.phones[0]}</a><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></div>
</div>`}
<main id="main">
${main}
</main>
${footer(R)}
${vetrina ? '' : `<aside class="drawer" id="drawer" data-drawer role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden>
  <div class="drawer__scrim" data-quote-close></div>
  <div class="drawer__panel">
    <header class="drawer__head"><h2 id="drawer-title">La tua richiesta</h2><button type="button" class="drawer__x" data-quote-close aria-label="Chiudi">×</button></header>
    <p class="drawer__hint">Raccogli i prodotti che ti interessano e invia ad Artigian una richiesta di informazioni. Non è un ordine e non ci sono prezzi.</p>
    <ul class="drawer__list" data-quote-list></ul>
    <div class="drawer__empty" data-quote-empty><p>Nessun prodotto selezionato.</p><a class="btn btn--ghost" href="${R}catalogo/">Esplora il catalogo</a></div>
    <footer class="drawer__foot"><a class="btn btn--red" href="${R}contatti/#richiesta">Prepara la richiesta ${ICON.arrow}</a></footer>
  </div>
</aside>
<div class="toast" data-toast role="status" aria-live="polite"></div>`}
</body>
</html>
`;
  return vetrina ? inertify(html) : html;
}

/* Versione "vetrina": stessa pagina, ma nulla porta ad altre pagine e nulla è cliccabile.
   - ogni <a> con href non interno alla pagina perde href, target e rel (resta un <a> senza destinazione: stessi stili, nessuna azione);
   - i pulsanti della richiesta preventivo e del menu restano visibili ma disattivati (disabled): non si cliccano né si raggiungono con Tab.
   Restano attivi solo i controlli che agiscono dentro la pagina (selettore dei prodotti firma, menu a tendina di "Dal freezer alla tavola"). */
function inertify(html) {
  const strip = /\s(?:href|target|rel|aria-label|data-roll|data-magnetic)(?:="[^"]*")?(?=\s|$)/g;
  html = html.replace(/<a\b([^>]*)>/g, (m, attrs) => (/\shref="#/.test(' ' + attrs) || !/\shref="/.test(' ' + attrs)) ? m : `<a${(' ' + attrs).replace(strip, '').replace(/\s+$/, '')}>`);
  html = html.replace(/<button\b([^>]*)>/g, (m, attrs) => {
    if (!/data-(?:add|quote-open|menu-toggle)/.test(attrs)) return m;
    const clean = (' ' + attrs).replace(/\s(?:data-add|data-name|data-cat|data-quote-open|data-menu-toggle|aria-pressed|aria-haspopup|aria-controls|aria-expanded|aria-label)(?:="[^"]*")?(?=\s|$)/g, '').replace(/\s+$/, '');
    return `<button${clean} disabled>`;
  });
  return html.replace(/<b data-quote-count>/g, '<b>');
}


function footer(R) {
  return `<footer class="foot">
  <div class="foot__top">
    <div class="foot__brand"><img src="${R}media/brand/artigian-wordmark.png" width="250" height="59" alt="Artigian — Gastronomia Artigianale" loading="lazy"><p>Gastronomia artigianale surgelata dal 1997.</p></div>
    <nav class="foot__col" aria-label="Linee di prodotto"><h3>Catalogo</h3>${CATS.map((c) => `<a href="${R}catalogo/?cat=${c.key}" data-roll>${c.label}</a>`).join('')}</nav>
    <nav class="foot__col" aria-label="Azienda"><h3>Artigian</h3><a href="${R}azienda/" data-roll>Azienda</a><a href="${R}professionisti/" data-roll>Professionisti</a><a href="${R}contatti/" data-roll>Contatti</a><a href="${CONTACT.facebook}" target="_blank" rel="noopener">Facebook ↗</a></nav>
    <address class="foot__col"><h3>Contatti</h3>
      <span><b>Ufficio e produzione</b><br>${CONTACT.plant.join('<br>')}</span>
      <span><b>Sede legale</b><br>${CONTACT.legal.join('<br>')}</span>
      <span>Tel. ${CONTACT.phones.map((n) => `<a href="${tel(n)}">${n}</a>`).join(' · ')}<br>Fax ${CONTACT.fax}<br><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></span>
    </address>
  </div>
  <div class="foot__legal">
    <span>${CONTACT.company} · UNI EN ISO 9001:2015 · H.A.C.C.P. · Riconoscimento CE Y5G5W</span>
    <a href="${OFFICIAL}" target="_blank" rel="noopener">artigiansurgelati.it ↗</a>
  </div>
  <p class="concept-note">Concept dimostrativo indipendente, non affiliato né approvato da Artigian / ${CONTACT.company}. Marchi e nomi appartengono ai rispettivi titolari. Dati di prodotto dal <a href="${OFFICIAL}" target="_blank" rel="noopener">sito ufficiale</a> · <a href="${PORTFOLIO}">Website3D</a></p>
</footer>`;
}

const ORG = {
  '@context': 'https://schema.org', '@type': 'Organization', name: 'Artigian — Gastronomia Artigianale',
  legalName: CONTACT.company, url: SITE_URL, logo: `${SITE_URL}/media/brand/artigian-mark.png`, foundingDate: '1997',
  founders: [{ '@type': 'Person', name: 'Marco Caragallo' }, { '@type': 'Person', name: 'Annamaria Curcio' }],
  email: CONTACT.email, telephone: '+39 081 8142870', sameAs: [CONTACT.facebook, OFFICIAL],
  address: { '@type': 'PostalAddress', streetAddress: 'Via Larga – Area P.I.P.', postalCode: '81038', addressLocality: 'Trentola Ducenta', addressRegion: 'CE', addressCountry: 'IT' },
};

/* ------------------------------------------------------------------ home */
function home(R = '', vetrina = false) {
  const seqDir = path.join(ROOT, 'media/seq/hero');
  const seq = fs.existsSync(path.join(seqDir, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(seqDir, 'manifest.json'), 'utf8')) : null;
  const vid = (name) => exists(`media/${name}.mp4`);
  const sig = SIGNATURE.map((s) => BY[s]);
  const main = `
<section class="hero" id="top" data-hero ${seq ? `data-seq-d="${seq.d}" data-seq-m="${seq.m}" data-seq-ext="${seq.ext}"` : ''}>
  <div class="hero__stage">
    ${scene(R, 'hero-start', '', { cls: 'hero__poster', eager: true })}
    <canvas class="hero__canvas" data-seq-canvas aria-hidden="true"></canvas>
    <canvas class="crumbs" data-crumbs aria-hidden="true"></canvas>
    <div class="hero__shade" aria-hidden="true"></div>
    <div class="hero__copy" data-hero-copy>
      <h1 class="hero__title" aria-label="The Art of Taste"><span class="hero__line" aria-hidden="true"><span>The</span><span>Art</span></span><span class="hero__line" aria-hidden="true"><span>of</span><span>Taste</span></span></h1>
      <p class="hero__sub" data-hero-sub>Il gusto della tradizione, protagonista di ogni esperienza.</p>
      <div class="hero__cta" data-hero-cta><a class="btn btn--red" href="catalogo/" data-magnetic>Esplora il catalogo ${ICON.arrow}</a><a class="btn btn--ghost" href="professionisti/">Per i professionisti</a></div>
      <p class="hero__brand" data-hero-eyebrow>Artigian, gastronomia artigianale surgelata dal 1997</p>
    </div>
    <div class="hero__note" data-hero-note aria-hidden="true">
      <span class="hero__note-k">Frame 03 · The break</span>
      <strong>Crocchè napoletano</strong>
      <span>con mozzarella e salumi · formati grande, medio, mignon</span>
      <span class="hero__note-prep">${ICON.oven}170°C · ${ICON.time}17-22 min</span>
    </div>
    <div class="hero__end" data-hero-end aria-hidden="true"><p class="eyebrow">Frame 06 · The collection</p><p class="hero__end-title">${STATS.total} specialità.<br>Cinque linee.</p></div>
    <div class="scroll-cue" data-scroll-cue><i></i>Scorri</div>
    <div class="hero__progress" aria-hidden="true"><i data-hero-progress></i></div>
  </div>
</section>

<section class="crunch" id="crunch" data-crunch aria-labelledby="crunch-title">
  <div class="crunch__stage">
    <div class="crunch__frame" data-crunch-frame>
      ${scene(R, 'crunch-macro', 'Macro della panatura dorata di un arancino Artigian', { cls: 'crunch__poster' })}
      ${vid('crunch') ? `<video class="crunch__video" data-scrub muted playsinline preload="none" data-src="media/crunch.mp4" data-src-mobile="media/crunch${vid('crunch-mobile') ? '-mobile' : ''}.mp4" aria-hidden="true"></video>` : ''}
    </div>
    <figure class="chip chip--a" data-depth="1.4">${scene(R, 'hero-break', 'Crocchè aperto con mozzarella filante', { sizes: '30vw' })}</figure>
    <figure class="chip chip--b" data-depth="0.8">${scene(R, 'cat-rosticceria', 'Rosticceria Artigian appena cotta', { sizes: '24vw' })}</figure>
    <figure class="chip chip--c" data-depth="2">${scene(R, 'crunch-row', 'Fila di prodotti croccanti', { sizes: '22vw' })}</figure>
    <div class="crunch__copy">
      <h2 class="crunch__title" id="crunch-title" data-crack aria-label="The Crunch"><span aria-hidden="true">The</span><span aria-hidden="true">Crunch</span></h2>
      <blockquote class="crunch__quote" data-crunch-quote><p>“Una fragranza invitante accompagnata da un sapore delizioso.”</p><cite>dal sito Artigian</cite></blockquote>
    </div>
  </div>
</section>

<section class="world" id="mondo" data-world aria-labelledby="world-title">
  <div class="world__head">
    <h2 class="display-2" id="world-title" data-lines>Dalla passione partenopea per la rosticceria.</h2>
  </div>
  <div class="world__grid">
    <figure class="world__img world__img--a" data-parallax="-10"><img src="${R}media/official/video-7-2.webp" width="1280" height="720" alt="Mani che raccolgono frittelle Artigian, dal video ufficiale" loading="lazy" decoding="async"><figcaption>Dal video ufficiale Artigian</figcaption></figure>
    <div class="world__text">
      <p class="lead" data-highlight>La storia di Artigian è legata alla passione partenopea per la rosticceria, da sempre prodotto d’eccellenza del territorio campano. L’azienda viene fondata da Marco Caragallo e Annamaria Curcio, che avevano gestito con successo per anni una piccola pizzeria artigianale con prodotti di rosticceria napoletana.</p>
    </div>
    <figure class="world__img world__img--b" data-parallax="14">${scene(R, 'world-dough', 'Impasto lavorato a mano su un banco infarinato', { sizes: '(max-width: 760px) 100vw, 40vw' })}</figure>
    <figure class="world__img world__img--c" data-parallax="-6"><img src="${R}media/official/video-4-5.webp" width="1280" height="720" alt="Composizione geometrica di prodotti Artigian, dal video ufficiale" loading="lazy" decoding="async"></figure>
  </div>
  <ol class="timeline">
    <li data-reveal><b>1997</b><span>Nasce il marchio Artigian: un laboratorio artigianale per prodotti gastronomici surgelati, dalla lavorazione completa — dall’impastatura alla cottura, fino al surgelamento.</span></li>
    <li data-reveal><b>2008</b><span>Apre il nuovo stabilimento di produzione, tecnologicamente all’avanguardia, per mantenere standard qualitativi elevati.</span></li>
    <li data-reveal><b>Oggi</b><span>Clienti che vanno dalle pizzerie e rosticcerie per il consumo pronto fino ai supermarket e ai rivenditori.</span></li>
  </ol>
  <ul class="quality">
    <li data-reveal><b>UNI EN ISO 9001:2015</b><span>Certificazione di qualità</span></li>
    <li data-reveal><b>H.A.C.C.P.</b><span>Controllo e sicurezza alimentare</span></li>
    <li data-reveal><b>CE Y5G5W</b><span>Numero di riconoscimento dello stabilimento (Reg. CE 853/2004)</span></li>
    <li data-reveal><b>Tracciabilità</b><span>Ogni lotto di prodotto fresco in ingresso è codificato con provenienza e analisi</span></li>
    <li data-reveal><b>Fotovoltaico</b><span>Impianto di pannelli fotovoltaici nello stabilimento</span></li>
  </ul>
  <div class="world__more"><a class="link-arrow" href="azienda/">La storia completa ${ICON.arrow}</a></div>
</section>

<section class="marquee" id="specialita" data-marquee aria-label="Le specialità Artigian">
  ${[products.filter((p) => ['rosticceria', 'rusticheria'].includes(p.cat)), products.filter((p) => !['rosticceria', 'rusticheria'].includes(p.cat))].map((row, r) => `
  <div class="marquee__row marquee__row--${r ? 'b' : 'a'}" data-marquee-row="${r ? -1 : 1}" aria-hidden="true"><div class="marquee__track">${[0, 1].map(() => `<span class="marquee__set">${row.map((p, i) => `<span class="${i % 2 ? 'o' : ''}">${esc(p.menuName)}</span><i></i>`).join('')}</span>`).join('')}</div></div>`).join('')}
  <p class="sr-only">${products.map((p) => esc(p.menuName)).join(', ')}</p>
</section>

<section class="collection" id="collezione" data-collection aria-labelledby="collection-title">
  <div class="collection__pin">
    <div class="collection__track" data-collection-track>
      <div class="panel panel--intro">
        <h2 class="display-2" id="collection-title">Cinque linee,<br>${STATS.total} specialità.</h2>
        <p class="lead">Tutti i prodotti del catalogo Artigian, organizzati come sul sito ufficiale.</p>
        <span class="panel__hint" aria-hidden="true">${ICON.arrow}</span>
      </div>
      ${CATS.map((c, i) => {
        const list = inCat(c.key);
        return `<article class="panel panel--cat" data-reveal-type="${c.reveal}" aria-labelledby="cat-${c.key}">
        <div class="panel__media" data-panel-media>${scene(R, c.scene, `${c.label} Artigian`, { sizes: '(max-width: 760px) 100vw, 70vw' })}${c.reveal === 'blinds' ? '<div class="blinds" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}</div>
        <div class="panel__copy">
          <span class="panel__num">0${i + 1}</span>
          ${c.parent ? `<span class="panel__parent">${c.parent}</span>` : ''}
          <h3 id="cat-${c.key}">${c.label}</h3>
          <p>${c.intro}</p>
          <ul class="panel__list">${list.slice(0, 5).map((p) => `<li><a href="prodotti/${p.slug}/">${esc(p.displayName)}</a></li>`).join('')}${list.length > 5 ? `<li class="more">+ altri ${list.length - 5}</li>` : ''}</ul>
          <a class="btn btn--ghost btn--sm" href="catalogo/?cat=${c.key}">${list.length} prodotti ${ICON.arrow}</a>
        </div>
      </article>`;
      }).join('')}
    </div>
  </div>
</section>

<section class="signature" id="signature" data-signature aria-labelledby="sig-title">
  <div class="signature__pin">
    <header class="signature__head"><h2 class="display-2" id="sig-title">I prodotti firma</h2></header>
    <div class="signature__stage">
      <div class="signature__media">
        ${sig.map((p, i) => `<figure class="sig-img${i === 0 ? ' is-active' : ''}" data-sig-img="${i}">${packshot(R, p, { sizes: '(max-width: 760px) 90vw, 46vw' })}</figure>`).join('')}
        <div class="signature__glow" aria-hidden="true"></div>
      </div>
      <div class="signature__info">
        ${sig.map((p, i) => `<article class="sig-info${i === 0 ? ' is-active' : ''}" data-sig-info="${i}" ${i ? 'aria-hidden="true"' : ''}>
          <span class="sig-info__cat">${esc(CAT[p.cat].label)}</span>
          <h3>${esc(p.displayName)}</h3>
          ${p.desc.length ? `<p>${esc(p.desc.join(' · '))}</p>` : ''}
          ${p.formats.length ? `<p class="sig-info__formats"><b>Formati</b> ${esc(p.formats.join(' · '))}</p>` : ''}
          <div class="card__prep">${prepPills(p)}</div>
          <div class="sig-info__cta"><a class="btn btn--dark" href="prodotti/${p.slug}/">Scheda prodotto ${ICON.arrow}</a>${addBtn(p)}</div>
        </article>`).join('')}
      </div>
      <ol class="signature__nav" aria-label="Prodotti firma">
        ${sig.map((p, i) => `<li><button type="button" data-sig-go="${i}" aria-label="${esc(p.displayName)}"${i === 0 ? ' aria-current="true"' : ''}><span>0${i + 1}</span>${esc(p.menuName)}</button>
          <a class="sig-m" href="prodotti/${p.slug}/"><figure>${packshot(R, p, { sizes: '78vw' })}</figure><h3>${esc(p.menuName)}</h3><p>${esc([p.preparation.time, p.preparation.oven].filter(Boolean).join(' · '))}</p></a></li>`).join('')}
      </ol>
    </div>
  </div>
</section>

<section class="kitchen" id="preparazione" data-kitchen aria-labelledby="kitchen-title">
  <div class="kitchen__stage">
    <div class="kitchen__media">
      ${scene(R, 'kitchen-frozen', 'Prodotti Artigian surgelati su una teglia in forno', { cls: 'kitchen__poster' })}
      ${scene(R, 'kitchen-ready', '', { cls: 'kitchen__ready', attrs: 'aria-hidden="true" data-kitchen-ready' })}
      ${vid('kitchen') ? `<video class="kitchen__video" data-scrub muted playsinline preload="none" data-src="media/kitchen.mp4" data-src-mobile="media/kitchen${vid('kitchen-mobile') ? '-mobile' : ''}.mp4" aria-hidden="true"></video>` : ''}
    </div>
    <div class="kitchen__copy">
      <h2 class="display-3" id="kitchen-title">Dal freezer<br>alla tavola.</h2>
      <p class="kitchen__lead">Si preparano velocemente e comodamente in forno o in friggitrice. Scegli un prodotto: tempi e temperature sono quelli indicati nelle schede Artigian.</p>
      <label class="kitchen__pick"><span>Prodotto</span>
        <select data-kitchen-select>
          ${CATS.map((c) => `<optgroup label="${c.parent ? c.parent + ' · ' : ''}${c.label}">${inCat(c.key).map((p) => `<option value="${p.slug}" data-time="${esc(p.preparation.time || '')}" data-oven="${p.ovenC || ''}" data-fryer="${p.fryerC || ''}" data-tmax="${p.timeMax || ''}"${p.slug === 'crocche-napoletano' ? ' selected' : ''}>${esc(p.displayName)}</option>`).join('')}</optgroup>`).join('')}
        </select>
      </label>
    </div>
    <div class="kitchen__hud" aria-live="polite">
      <div class="gauge" data-gauge="temp"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="gauge__track" cx="60" cy="60" r="52"/><circle class="gauge__bar" cx="60" cy="60" r="52" pathLength="100" data-gauge-bar/></svg><div class="gauge__val"><b data-gauge-num>0</b><span>°C forno</span></div></div>
      <div class="gauge" data-gauge="time"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="gauge__track" cx="60" cy="60" r="52"/><circle class="gauge__bar" cx="60" cy="60" r="52" pathLength="100" data-gauge-bar/></svg><div class="gauge__val"><b data-gauge-num>0</b><span>minuti</span></div></div>
      <p class="kitchen__fryer" data-kitchen-fryer hidden>${ICON.fryer}<span>Anche in friggitrice a <b></b>°C</span></p>
      <p class="kitchen__label" data-kitchen-label>Crocchè napoletano grande da forno · 17-22 min · 170°C</p>
      <ol class="kitchen__steps"><li data-step="0">Surgelato</li><li data-step="1">In forno</li><li data-step="2">Croccante</li><li data-step="3">In tavola</li></ol>
    </div>
  </div>
</section>

<section class="pro" id="professionisti" aria-labelledby="pro-title">
  <div class="pro__head">
    <h2 class="display-2" id="pro-title" data-lines>Pensati per chi serve ogni giorno.</h2>
    <p class="lead">Nelle schede ufficiali ogni prodotto è indicato come “preferito da Pub, Bar, Gastronomia e Self Service”, con un indice di preferenza per canale. Qui puoi partire dal tuo.</p>
  </div>
  <div class="pro__channels">
    ${CHANNELS.map((c) => `<a class="channel" href="catalogo/?canale=${c.key}" data-tilt>
      <span class="channel__icon">${ICON[c.icon]}</span>
      <h3>${c.label}</h3>
      <p><b>${strong(c.key).length}</b> prodotti con indice ${dots(3)} o superiore</p>
      <span class="channel__go">Vedi la selezione ${ICON.arrow}</span>
    </a>`).join('')}
    <a class="channel" href="catalogo/" data-tilt>
      <span class="channel__icon">${ICON.pack}</span>
      <h3>Self-service</h3>
      <p><b>${products.filter((p) => p.preferredBy.some((x) => /self/i.test(x))).length}</b> prodotti indicati anche per il self service</p>
      <span class="channel__go">Tutto il catalogo ${ICON.arrow}</span>
    </a>
  </div>
  <div class="pro__band">
    <figure class="pro__img" data-parallax="-8">${scene(R, 'pro-pub', 'Tagliere di prodotti Artigian al banco di un pub', { sizes: '(max-width: 760px) 100vw, 50vw' })}</figure>
    <ul class="facts">
      <li data-reveal><b>${STATS.total}</b><span>referenze in cinque linee: rosticceria, rusticheria, frittelleria, porzionati, finger food</span></li>
      <li data-reveal><b>${STATS.tMin}–${STATS.tMax}′</b><span>tempi di preparazione indicati nelle schede, dalle pizzette ai fritti più grandi</span></li>
      <li data-reveal><b>${STATS.cMin}–${STATS.cMax}°</b><span>temperature di forno; ${STATS.fryer} prodotti anche in friggitrice a 170°C</span></li>
      <li data-reveal><b>Mignon → Family</b><span>formati dal mignon al maxi, porzioni dalla mezza alla family</span></li>
      <li data-reveal><b>Buste · Vaschette</b><span>confezioni in buste e in vaschette termoretraibili</span></li>
    </ul>
    <figure class="pro__img pro__img--b" data-parallax="10">${scene(R, 'pro-vetrina', 'Vetrina di gastronomia con prodotti Artigian', { sizes: '(max-width: 760px) 100vw, 40vw' })}</figure>
  </div>
  <div class="pro__cta">
    <a class="btn btn--red" href="contatti/#richiesta" data-magnetic>Richiedi informazioni ${ICON.arrow}</a>
    <a class="btn btn--ghost" href="professionisti/">Il percorso per professionisti</a>
    <a class="pro__phone" href="${tel(CONTACT.phones[0])}">o chiama ${CONTACT.phones[0]}</a>
  </div>
</section>

<section class="finale" id="finale" data-finale aria-labelledby="finale-title">
  <div class="finale__stage">
    ${scene(R, 'finale', 'Composizione monumentale di prodotti Artigian', { cls: 'finale__poster' })}
    ${vid('finale') ? `<video class="finale__video" data-scrub muted playsinline preload="none" data-src="media/finale.mp4" data-src-mobile="media/finale${vid('finale-mobile') ? '-mobile' : ''}.mp4" aria-hidden="true"></video>` : ''}
    <div class="finale__copy">
      <h2 class="finale__title" id="finale-title" data-lines>From frozen<br>to extraordinary.</h2>
      <div class="finale__cta"><a class="btn btn--red" href="catalogo/" data-magnetic>Esplora il catalogo ${ICON.arrow}</a><a class="btn btn--ghost" href="contatti/#richiesta">Richiedi informazioni</a></div>
      <address class="finale__contacts">
        <a href="${tel(CONTACT.phones[0])}">${CONTACT.phones[0]}</a><a href="${tel(CONTACT.phones[1])}">${CONTACT.phones[1]}</a><a href="mailto:${CONTACT.email}">${CONTACT.email}</a>
        <span>${CONTACT.plant.join(', ')}</span>
      </address>
    </div>
  </div>
</section>`;
  return layout({
    R, file: vetrina ? 'vetrina/index.html' : 'index.html', theme: 'dark', bodyClass: 'page-home',
    title: 'Artigian — The Art of Taste · Gastronomia artigianale surgelata',
    description: `Rosticceria, rusticheria, frittelleria e gastronomia artigianale surgelata dal 1997: ${STATS.total} specialità per bar, pub, gastronomie e self-service.`,
    main, scripts: ['home.js'], jsonld: [ORG], pre: loaderHtml(R), vetrina,
    preload: `<link rel="preload" as="image" href="${R}media/scene/hero-start.webp" imagesrcset="${R}media/scene/hero-start-m.webp 960w, ${R}media/scene/hero-start.webp 1920w" imagesizes="100vw" fetchpriority="high">`,
  });
}

/* ------------------------------------------------------------------ catalogo */
function catalog() {
  const R = '../';
  const main = `
<section class="cat-hero">
  <nav class="crumbs-nav" aria-label="Percorso"><a href="${R}">Home</a><span>/</span><span aria-current="page">Catalogo</span></nav>
  <h1 class="display-1">Catalogo</h1>
  <p class="lead">${STATS.total} specialità Artigian in cinque linee. Dati tecnici dalle schede ufficiali: tempi, temperature, formati e confezioni.</p>
</section>
<section class="catalog" data-catalog>
  <div class="catalog__bar" data-catalog-bar>
    <label class="search">${ICON.search}<span class="sr-only">Cerca un prodotto</span><input type="search" placeholder="Cerca: crocchè, ricotta, mare…" data-q autocomplete="off"></label>
    <div class="tabs" role="tablist" aria-label="Linee di prodotto">
      <button role="tab" type="button" data-cat-tab="" aria-selected="true">Tutti <small>${STATS.total}</small></button>
      ${CATS.map((c) => `<button role="tab" type="button" data-cat-tab="${c.key}" aria-selected="false">${c.label} <small>${inCat(c.key).length}</small></button>`).join('')}
    </div>
    <button class="filters-toggle" type="button" data-filters-toggle aria-expanded="false" aria-controls="filters">Filtri <b data-filter-count></b></button>
  </div>
  <div class="catalog__body">
    <form class="filters" id="filters" data-filters aria-label="Filtri">
      <fieldset><legend>Cottura</legend>
        <label><input type="checkbox" name="fryer" value="1"> Anche in friggitrice <small>${STATS.fryer}</small></label>
      </fieldset>
      <fieldset><legend>Tempo massimo</legend>
        <label><input type="radio" name="time" value="" checked> Qualsiasi</label>
        <label><input type="radio" name="time" value="10"> Fino a 10 min</label>
        <label><input type="radio" name="time" value="15"> Fino a 15 min</label>
        <label><input type="radio" name="time" value="20"> Fino a 20 min</label>
      </fieldset>
      <fieldset><legend>Canale <span class="hint">indice ≥ 3 su 4</span></legend>
        <label><input type="radio" name="canale" value="" checked> Tutti</label>
        ${CHANNELS.map((c) => `<label><input type="radio" name="canale" value="${c.key}"> ${c.label} <small>${strong(c.key).length}</small></label>`).join('')}
      </fieldset>
      <fieldset><legend>Formati</legend>
        <label><input type="checkbox" name="formats" value="1"> Più formati o porzioni <small>${products.filter((p) => p.formats.length).length}</small></label>
      </fieldset>
      <fieldset><legend>Ordina</legend>
        <select name="sort" data-sort aria-label="Ordina i prodotti"><option value="">Come nel catalogo</option><option value="az">A → Z</option><option value="time">Tempo di preparazione</option></select>
      </fieldset>
      <button class="btn btn--ghost btn--sm" type="reset">Azzera</button>
    </form>
    <div class="catalog__results">
      <p class="catalog__count" aria-live="polite" data-count>${STATS.total} prodotti</p>
      ${CATS.map((c) => `<section class="cat-group" data-group="${c.key}" aria-labelledby="g-${c.key}">
        <header class="cat-group__head"><h2 id="g-${c.key}">${c.parent ? `<small>${c.parent}</small>` : ''}${c.label}</h2><p>${c.intro}</p></header>
        <ul class="grid">${inCat(c.key).map((p, i) => card(R, p, { lazy: !(c.key === 'rosticceria' && i < 4) })).join('')}</ul>
      </section>`).join('')}
      <div class="catalog__empty" data-empty hidden><p>Nessun prodotto con questi criteri.</p><button class="btn btn--ghost btn--sm" type="button" data-reset>Azzera i filtri</button></div>
    </div>
  </div>
</section>
${requestBand(R)}`;
  return layout({
    R, file: 'catalogo/index.html', theme: 'paper', bodyClass: 'page-catalog',
    title: `Catalogo — ${STATS.total} specialità · Artigian`,
    description: 'Catalogo completo Artigian: rosticceria, rusticheria, frittelleria, porzionati e finger food. Tempi, temperature, formati e confezioni.',
    main, scripts: ['catalog.js'],
    jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Catalogo Artigian', numberOfItems: STATS.total,
      itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/prodotti/${p.slug}/`, name: p.displayName })) }],
  });
}

const requestBand = (R) => `<section class="request-band">
  <div><h2 class="display-3">Hai trovato quello che cerchi?</h2>
  <p>Aggiungi i prodotti alla richiesta e inviala ad Artigian: riceverai informazioni direttamente dall’azienda.</p></div>
  <div class="request-band__cta"><button class="btn btn--red" type="button" data-quote-open>Vedi la tua richiesta <b data-quote-count>0</b></button><a class="btn btn--ghost" href="${tel(CONTACT.phones[0])}">Chiama ${CONTACT.phones[0]}</a></div>
</section>`;

/* ------------------------------------------------------------------ scheda prodotto */
function productPage(p, idx) {
  const R = '../../';
  const c = CAT[p.cat];
  const related = inCat(p.cat).filter((x) => x.slug !== p.slug);
  // correlati: prima quelli con nome simile, poi il resto della linea
  const key = p.slug.split('-')[0];
  related.sort((a, b) => (b.slug.startsWith(key) - a.slug.startsWith(key)));
  const prev = products[(idx - 1 + products.length) % products.length];
  const next = products[(idx + 1) % products.length];
  const rows = [
    p.preparation.time && ['time', 'Tempo di preparazione', p.preparation.time],
    p.preparation.oven && ['oven', 'Forno', p.preparation.oven],
    p.preparation.fryer && ['fryer', 'Friggitrice', p.preparation.fryer],
    p.packaging && ['pack', 'Confezione', p.packaging],
  ].filter(Boolean);
  const main = `
<article class="product" data-product="${p.slug}">
  <nav class="crumbs-nav" aria-label="Percorso"><a href="${R}">Home</a><span>/</span><a href="${R}catalogo/">Catalogo</a><span>/</span><a href="${R}catalogo/?cat=${c.key}">${c.label}</a><span>/</span><span aria-current="page">${esc(p.displayName)}</span></nav>
  <div class="product__grid">
    <figure class="product__media" data-tilt-soft>
      <div class="product__light" aria-hidden="true"></div>
      ${packshot(R, p, { eager: true, sizes: '(max-width: 760px) 92vw, 50vw', cls: 'product__img' })}
      <figcaption>Foto ufficiale Artigian</figcaption>
    </figure>
    <div class="product__info">
      <h1 class="product__name">${esc(p.displayName)}</h1>
      ${p.desc.length ? (p.desc.length > 1 ? `<ul class="product__desc">${p.desc.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : `<p class="product__desc">${esc(p.desc[0])}</p>`) : ''}
      ${p.formats.length ? `<div class="product__block"><h2>Formati</h2><ul class="chips">${p.formats.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
      ${p.size ? `<div class="product__block"><h2>Dimensione</h2><ul class="chips"><li>${esc(p.size.replace('Ø', ' Ø'))}</li></ul></div>` : ''}
      <div class="product__block"><h2>Preparazione e confezione</h2>
        <dl class="spec">${rows.map(([ic, k, v]) => `<div${ic === 'pack' ? ' class="spec__wide"' : ''}><dt>${ICON[ic]}${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
      ${p.preferredBy.length ? `<div class="product__block"><h2>Preferito da</h2><p>${esc(p.preferredBy.join(', '))}</p>
        ${p.channelRating ? `<ul class="channels">${CHANNELS.map((ch) => `<li>${ICON[ch.icon]}<span>${ch.label === 'Gastronomie' ? 'Gastronomia' : ch.label}</span>${dots(p.channelRating[ch.key])}</li>`).join('')}</ul><p class="note">Indice di preferenza per canale riportato nella scheda ufficiale.</p>` : ''}
      </div>` : ''}
      <div class="product__cta">${addBtn(p, 'add--big')}<a class="btn btn--ghost" href="${R}contatti/?prodotto=${p.slug}#richiesta">Richiedi informazioni</a></div>
      <p class="product__source">Fonte: <a href="${p.sourceUrl}" target="_blank" rel="noopener">scheda sul sito ufficiale ↗</a></p>
    </div>
  </div>
  <nav class="product__pager" aria-label="Altri prodotti"><a href="${R}prodotti/${prev.slug}/" rel="prev"><small>← Precedente</small>${esc(prev.displayName)}</a><a href="${R}prodotti/${next.slug}/" rel="next"><small>Successivo →</small>${esc(next.displayName)}</a></nav>
</article>
<section class="related" aria-labelledby="rel-title">
  <header><h2 class="display-3" id="rel-title">Dalla stessa linea</h2><a class="link-arrow" href="${R}catalogo/?cat=${c.key}">Tutta la ${c.label.toLowerCase()} ${ICON.arrow}</a></header>
  <ul class="grid grid--row">${related.slice(0, 4).map((x) => card(R, x)).join('')}</ul>
</section>
${requestBand(R)}`;
  return layout({
    R, file: `prodotti/${p.slug}/index.html`, theme: 'paper', bodyClass: 'page-product',
    title: `${p.displayName} — ${c.label} · Artigian`,
    description: `${p.displayName} Artigian (${c.label.toLowerCase()})${p.desc.length ? ': ' + p.desc.join(', ') : ''}. ${p.preparation.time ? 'Preparazione ' + p.preparation.time : ''}${p.preparation.oven ? ' a ' + p.preparation.oven : ''}. ${p.packaging || ''}.`,
    main, ogImage: p.img,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'Product', name: p.displayName, image: `${SITE_URL}/${p.imgXL || p.img}`,
        description: [p.desc.join(', '), p.formats.length ? 'Formati: ' + p.formats.join(', ') : '', p.packaging].filter(Boolean).join('. '),
        brand: { '@type': 'Brand', name: 'Artigian' }, category: `${c.parent ? c.parent + ' > ' : ''}${c.label}`,
        manufacturer: { '@type': 'Organization', name: CONTACT.company } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL + '/' },
        { '@type': 'ListItem', position: 2, name: 'Catalogo', item: SITE_URL + '/catalogo/' },
        { '@type': 'ListItem', position: 3, name: p.displayName, item: `${SITE_URL}/prodotti/${p.slug}/` }] },
    ],
  });
}

/* ------------------------------------------------------------------ azienda */
function company() {
  const R = '../';
  const main = `
<section class="page-hero page-hero--image">
  ${scene(R, 'world-dough', '', { cls: 'page-hero__bg', eager: true, attrs: 'aria-hidden="true"' })}
  <div class="page-hero__copy"><nav class="crumbs-nav" aria-label="Percorso"><a href="${R}">Home</a><span>/</span><span aria-current="page">Azienda</span></nav><h1 class="display-1">Tradizione e lavorazione artigianale</h1></div>
</section>
<section class="story">
  <div class="story__col">
    <p class="lead" data-highlight>La storia di Artigian è legata alla passione partenopea per la rosticceria, da sempre prodotto d’eccellenza del territorio campano.</p>
    <p>L’azienda viene fondata da Marco Caragallo e Annamaria Curcio che avevano gestito con successo per anni una piccola pizzeria artigianale che offriva anche prodotti di rosticceria napoletana.</p>
    <p>Il marchio Artigian nasce nel 1997: è laboratorio artigianale per prodotti gastronomici surgelati dedicato alla lavorazione completa, dall’impastatura alla cottura, fino al surgelamento.</p>
    <p>Da allora, la costante dedizione al miglioramento tecnologico e qualitativo e l’attenzione continua verso tutte le variazioni della domanda del mercato hanno consentito a questo laboratorio del gusto di affermarsi, nel corso degli anni, in un panorama molto competitivo.</p>
    <p>Nel 2008, infatti, l’azienda apre un nuovo stabilimento di produzione tecnologicamente all’avanguardia che consente il mantenimento di standard qualitativi elevati.</p>
    <p>Oggi la capacità produttiva di Artigian permette di soddisfare le richieste di un’ampia gamma di clienti, dalle pizzerie e rosticcerie per il consumo pronto, fino ai supermarket e ai rivenditori.</p>
    <p>Le linee di prodotto vengono adeguate ai gusti dei consumatori: dalla gastronomia alla rosticceria passando per la frittelleria ogni buongustaio può provare la fragranza dei prodotti Artigian che si preparano velocemente e comodamente in forno o in friggitrice.</p>
  </div>
  <div class="story__media">
    <figure data-parallax="-8"><img src="${R}media/official/video-24-6.webp" width="1280" height="720" alt="Rustici in pasta sfoglia e impasto, dal video ufficiale Artigian" loading="lazy"></figure>
    <figure data-parallax="8"><img src="${R}media/official/video-13-2.webp" width="1280" height="720" alt="Ciotola di prodotti Artigian, dal video ufficiale" loading="lazy"></figure>
  </div>
</section>
<section class="numbers">
  <div data-reveal><b>1997</b><span>nasce il marchio Artigian</span></div>
  <div data-reveal><b>2008</b><span>nuovo stabilimento di produzione</span></div>
  <div data-reveal><b>${STATS.total}</b><span>specialità nel catalogo</span></div>
  <div data-reveal><b>5</b><span>linee di prodotto</span></div>
</section>
<section class="story story--quality">
  <div class="story__col">
    <h2 class="display-3">Qualità, sicurezza e certificazioni</h2>
    <p>Il laboratorio di Artigian studia e perfeziona nuovi prodotti e nuove ricette artigianali ponendo grande attenzione alla qualità, alle norme igieniche e di sicurezza degli ingredienti che utilizza senza venir meno all’antica tradizione partenopea.</p>
    <p>Genuinità, sicurezza e bontà dei prodotti sono garantite dalle analisi condotte sulle materie prime e durante le fasi di produzione.</p>
    <p>L’azienda è dotata di un sistema di tracciabilità e rintracciabilità dei prodotti per il prodotto fresco in ingresso che viene tracciato e codificato mediante il lotto associando ad esso una serie di informazioni circa la provenienza e le analisi che vengono effettuate su di essa.</p>
    <p>Rispetto e attenzione per la sostenibilità ambientale sono assicurati dalla dotazione di macchinari tecnologicamente all’avanguardia ma anche da un impianto di pannelli fotovoltaici.</p>
    <p>L’azienda si impegna nell’implementare e nel certificare il proprio Sistema di Gestione Integrato per la Qualità e la Sicurezza Alimentare.</p>
  </div>
  <ul class="quality quality--stack">
    <li><b>UNI EN ISO 9001:2015</b><span>Certificazione di qualità</span></li>
    <li><b>H.A.C.C.P.</b><span>Controllo e sicurezza alimentare</span></li>
    <li><b>CE Y5G5W</b><span>Numero di riconoscimento attribuito dalla Regione Campania (D.D. n. 36/SAN/STAP-CE del 04/04/2011, Reg. CE 853/2004) allo stabilimento di Trentola Ducenta</span></li>
  </ul>
</section>
<section class="film" aria-labelledby="film-title">
  <div class="film__copy"><p class="eyebrow">Presentazione video</p><h2 class="display-3" id="film-title">Quando la tradizione incontra l’innovazione e diventa gusto italiano.</h2><p>Il video ufficiale “Artigian Gastronomia Artigianale”.</p></div>
  <div class="film__player">
    <video controls preload="none" playsinline poster="${R}media/official/video-42-5.webp" src="${R}media/official/artigian-presentazione.mp4" aria-label="Video di presentazione Artigian"></video>
  </div>
</section>
<section class="events">
  <h2 class="display-3">Fiere ed eventi</h2>
  <ul>
    <li><b>Cibus 2022</b><span>21ª edizione, Parma</span></li>
    <li><b>TuttoFood 2017</b><span>Milano</span></li>
    <li><b>Fiera di Rimini 2016</b><span>Rimini</span></li>
  </ul>
  <p>“C’è sempre un posto in tavola per un amico in più.” — dal sito Artigian. Segui le novità sulla <a href="${CONTACT.facebook}" target="_blank" rel="noopener">pagina Facebook ufficiale ↗</a>.</p>
</section>
${requestBand(R)}`;
  return layout({ R, file: 'azienda/index.html', theme: 'dark', bodyClass: 'page-company', title: 'Azienda — Tradizione e lavorazione artigianale · Artigian',
    description: 'Artigian nasce nel 1997 dalla passione partenopea per la rosticceria. Stabilimento di Trentola Ducenta dal 2008, certificazioni UNI EN ISO 9001:2015 e H.A.C.C.P.', main, jsonld: [ORG] });
}

/* ------------------------------------------------------------------ professionisti */
function pro() {
  const R = '../';
  const top = (k) => strong(k).sort((a, b) => b.channelRating[k] - a.channelRating[k]).slice(0, 4);
  const main = `
<section class="page-hero page-hero--image">
  ${scene(R, 'pro-vetrina', '', { cls: 'page-hero__bg', eager: true, attrs: 'aria-hidden="true"' })}
  <div class="page-hero__copy"><nav class="crumbs-nav" aria-label="Percorso"><a href="${R}">Home</a><span>/</span><span aria-current="page">Professionisti</span></nav><h1 class="display-1">Made for professionals</h1><p class="lead">Un percorso in quattro passi per scegliere i prodotti giusti per il tuo locale e chiedere informazioni ad Artigian.</p></div>
</section>
<ol class="steps-path">
  <li><span>01</span><h2>L’offerta</h2><p>${STATS.total} specialità in cinque linee, da preparare in forno o in friggitrice in ${STATS.tMin}–${STATS.tMax} minuti.</p></li>
  <li><span>02</span><h2>Il tuo canale</h2><p>Parti dall’indice di preferenza indicato nelle schede per Bar, Pub e Gastronomia.</p></li>
  <li><span>03</span><h2>La selezione</h2><p>Aggiungi alla richiesta i prodotti che ti interessano, da qualsiasi pagina.</p></li>
  <li><span>04</span><h2>La richiesta</h2><p>Invia la lista all’indirizzo ufficiale o chiama direttamente l’azienda.</p></li>
</ol>
<section class="lines">
  <h2 class="display-3">01 · L’offerta</h2>
  <div class="lines__grid">${CATS.map((c) => `<a class="line" href="${R}catalogo/?cat=${c.key}">${scene(R, c.scene, '', { sizes: '(max-width: 760px) 100vw, 20vw', attrs: 'aria-hidden="true"' })}<span class="line__n">${inCat(c.key).length}</span><b>${c.label}</b><small>${c.parent || 'Linea'}</small></a>`).join('')}</div>
</section>
<section class="by-channel">
  <h2 class="display-3">02 · Scegli dal tuo canale</h2>
  <p class="lead">Nelle schede ufficiali ogni prodotto ha un indice da 1 a 4 per Pub, Bar e Gastronomia. Ecco i più indicati per ciascuno.</p>
  ${CHANNELS.map((ch) => `<div class="by-channel__row">
    <header><span class="channel__icon">${ICON[ch.icon]}</span><h3>${ch.label}</h3><a class="link-arrow" href="${R}catalogo/?canale=${ch.key}">${strong(ch.key).length} prodotti ${ICON.arrow}</a></header>
    <ul class="grid grid--row">${top(ch.key).map((x) => card(R, x)).join('')}</ul>
  </div>`).join('')}
</section>
<section class="pro-facts">
  <h2 class="display-3">Perché Artigian, in dati verificabili</h2>
  <ul class="facts facts--grid">
    <li><b>1997</b><span>marchio nato da un laboratorio artigianale di rosticceria</span></li>
    <li><b>Ciclo completo</b><span>dall’impastatura alla cottura, fino al surgelamento</span></li>
    <li><b>${STATS.tMin}–${STATS.tMax}′</b><span>tempi di preparazione dalle schede</span></li>
    <li><b>Forno · Friggitrice</b><span>${STATS.cMin}–${STATS.cMax}°C in forno, ${STATS.fryer} prodotti anche in friggitrice</span></li>
    <li><b>Formati</b><span>grande, medio, mignon, maxi; porzioni da mezza a family</span></li>
    <li><b>ISO 9001 · HACCP</b><span>certificazioni dichiarate; riconoscimento CE Y5G5W</span></li>
  </ul>
</section>
${requestBand(R)}`;
  return layout({ R, file: 'professionisti/index.html', theme: 'dark', bodyClass: 'page-pro', title: 'Professionisti — Bar, pub, gastronomie, self-service · Artigian',
    description: 'Il percorso per professionisti: offerta, selezione per canale (bar, pub, gastronomia) e richiesta informazioni ad Artigian.', main });
}

/* ------------------------------------------------------------------ contatti */
function contact() {
  const R = '../';
  const main = `
<section class="cat-hero">
  <nav class="crumbs-nav" aria-label="Percorso"><a href="${R}">Home</a><span>/</span><span aria-current="page">Contatti</span></nav>
  <h1 class="display-1">Parliamone.</h1>
  <p class="lead">“Parlare con noi è molto semplice! Puoi inviarci una mail o, se preferisci, chiamarci direttamente…”</p>
</section>
<section class="contact">
  <div class="contact__cards">
    <a class="contact-card" href="${tel(CONTACT.phones[0])}"><small>Telefono</small><b>${CONTACT.phones[0]}</b></a>
    <a class="contact-card" href="${tel(CONTACT.phones[1])}"><small>Telefono</small><b>${CONTACT.phones[1]}</b></a>
    <a class="contact-card contact-card--mail" href="mailto:${CONTACT.email}"><small>Email</small><b>${CONTACT.email}</b></a>
    <div class="contact-card"><small>Fax</small><b>${CONTACT.fax}</b></div>
    <a class="contact-card contact-card--wide" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Via Larga Area PIP 81038 Trentola Ducenta CE')}" target="_blank" rel="noopener"><small>Ufficio e produzione</small><b>${CONTACT.plant.join(', ')}</b><span>Apri in Maps ↗</span></a>
    <a class="contact-card contact-card--wide" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Via Eduardo De Filippo 2 80014 Giugliano in Campania NA')}" target="_blank" rel="noopener"><small>Sede legale</small><b>${CONTACT.legal.join(', ')}</b><span>Apri in Maps ↗</span></a>
  </div>
  <form class="request" id="richiesta" data-request novalidate>
    <h2 class="display-3">Richiesta informazioni</h2>
    <p class="request__note">Il modulo prepara un’email per <b>${CONTACT.email}</b> con i prodotti selezionati: si apre il tuo programma di posta e sei tu a inviarla. Questo sito non salva né trasmette i tuoi dati.</p>
    <div class="request__list"><h3>Prodotti selezionati</h3><ul data-request-list></ul><p class="request__empty" data-request-empty>Nessun prodotto: <a href="${R}catalogo/">sceglili dal catalogo</a> o descrivi la tua esigenza nel messaggio.</p></div>
    <div class="fields">
      <label><span>Nome e cognome *</span><input name="nome" required autocomplete="name"></label>
      <label><span>Attività / azienda *</span><input name="azienda" required autocomplete="organization"></label>
      <label><span>Tipo di attività</span><select name="tipo"><option>Bar</option><option>Pub</option><option>Gastronomia</option><option>Self-service</option><option>Pizzeria / rosticceria</option><option>Supermarket / rivenditore</option><option>Altro</option></select></label>
      <label><span>Città</span><input name="citta" autocomplete="address-level2"></label>
      <label><span>Email *</span><input name="email" type="email" required autocomplete="email"></label>
      <label><span>Telefono</span><input name="telefono" type="tel" autocomplete="tel"></label>
      <label class="full"><span>Messaggio</span><textarea name="messaggio" rows="5" placeholder="Quantità indicative, frequenza, domande sui prodotti…"></textarea></label>
      <label class="check full"><input type="checkbox" name="catalogo" value="1"> Vorrei ricevere informazioni sull’intero catalogo</label>
    </div>
    <p class="request__error" data-request-error role="alert" hidden></p>
    <div class="request__actions"><button class="btn btn--red" type="submit">Prepara l’email ${ICON.arrow}</button><button class="btn btn--ghost" type="button" data-copy>Copia il testo</button></div>
  </form>
</section>`;
  return layout({ R, file: 'contatti/index.html', theme: 'paper', bodyClass: 'page-contact', title: 'Contatti e richiesta informazioni · Artigian',
    description: `Contatti Artigian: ${CONTACT.plant.join(', ')}. Tel. ${CONTACT.phones.join(' – ')}, ${CONTACT.email}. Richiesta informazioni per professionisti.`,
    main, scripts: ['contact.js'], jsonld: [ORG] });
}

function notFound() {
  const R = '/';
  const main = `<section class="cat-hero cat-hero--center"><h1 class="display-1">Questo piatto non è in carta.</h1><p class="lead">Errore 404: la pagina che cerchi non esiste.</p><p><a class="btn btn--red" href="/catalogo/">Vai al catalogo</a></p></section>`;
  return layout({ R, file: '404.html', theme: 'paper', title: 'Pagina non trovata · Artigian', description: 'Pagina non trovata.', main });
}

/* ------------------------------------------------------------------ scrittura */
const write = (rel, html) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
write('index.html', home());
// vetrina: copia della home senza link alle pagine interne e senza elementi cliccabili (non in sitemap, noindex)
write('vetrina/index.html', home('../', true));
write('catalogo/index.html', catalog());
fs.rmSync(path.join(ROOT, 'prodotti'), { recursive: true, force: true });
products.forEach((p, i) => write(`prodotti/${p.slug}/index.html`, productPage(p, i)));
write('azienda/index.html', company());
write('professionisti/index.html', pro());
write('contatti/index.html', contact());
write('404.html', notFound());
const urls = ['', 'catalogo/', 'azienda/', 'professionisti/', 'contatti/', ...products.map((p) => `prodotti/${p.slug}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\n${CONCEPT ? 'Disallow: /\n' : 'Allow: /\n'}Sitemap: ${SITE_URL}/sitemap.xml\n`);
// dati leggeri per il JS (ricerca nel drawer, pagina contatti)
write('data/index.json', JSON.stringify(products.map((p) => ({ s: p.slug, n: p.displayName, c: CAT[p.cat].label, t: p.preparation.time, o: p.preparation.oven, f: p.preparation.fryer }))));
console.log(`ok: ${urls.length} pagine, ${products.length} prodotti`);
