// Doppia lingua. L'italiano è scritto nell'HTML; qui c'è l'inglese, applicato prima che main.js spezzi i testi
// in lettere e righe. La lingua la sceglie lo script in testa alla pagina (vedi index.html): ?lang=it|en per quella
// visita, altrimenti la lingua del browser (italiano → italiano, qualsiasi altra → inglese).

export const LANG = document.documentElement.lang === 'en' ? 'en' : 'it';

const T = {
  it: {
    loaderLoading: 'Carico il Lato A',
    loaderReady: 'Lato A pronto',
    tourFail: 'Le date non si sono caricate qui: le trovi tutte su Bandsintown.',
    tourLoading: 'Carico le date da Bandsintown…',
    nowPlaying: 'Ora sul piatto · ',
    discography: 'Discografia · ',
    artistSub: 'Discografia completa · player Spotify integrato',
    roles: ['Autore', 'Compositore', 'Produttore', 'Sound engineer'],
    side: 'Lato',
  },
  en: {
    loaderLoading: 'Loading Side A',
    loaderReady: 'Side A ready',
    tourFail: "The dates didn't load here: you'll find them all on Bandsintown.",
    tourLoading: 'Loading dates from Bandsintown…',
    nowPlaying: 'Now on the deck · ',
    discography: 'Discography · ',
    artistSub: 'Full discography · built-in Spotify player',
    roles: ['Songwriter', 'Composer', 'Producer', 'Sound engineer'],
    side: 'Side',
  },
};
export const t = (k) => T[LANG][k];

// --- inglese: [selettore, html] (più elementi con lo stesso selettore: un html per ciascuno, in ordine) ---
const HTML = [
  ['.skip', 'Skip to content'],
  ['.loader__state', 'Loading Side A'],
  ['.gate__hint', 'Enter with music and effects'],
  ['.gate__mute[data-mode="fx"]', 'Effects only'],
  ['.gate__mute[data-mode="off"]', 'No audio'],
  ['.nav__a', 'Side A'],
  ['.nav__b', 'Side B'],
  ['.snd__menu [data-mode="all"]', '<span class="snd__dot" aria-hidden="true"></span>Music + effects'],
  ['.snd__menu [data-mode="fx"]', '<span class="snd__dot" aria-hidden="true"></span>Effects only'],
  ['.snd__menu [data-mode="off"]', '<span class="snd__dot" aria-hidden="true"></span>Silence'],
  ['.fader__marks a', ['Start', 'Biography', 'Tour', 'Numbers', 'Studio', 'Tracks', 'Club', 'World', 'Booking']],
  ['.fader__tip', 'Start'],
  // hero e film
  ['.hero__meta--top .lbl', ['Press kit', 'Naples, Italy', '● Side A']],
  ['.film__cue-t', 'Scroll to continue'],
  ['.hero__cue', '<span class="mouse" aria-hidden="true"><span class="mouse__wheel"></span></span>Scroll, drop the needle'],
  ['.hero__hint-in', '<span class="hero__hint-arr">←</span> Drag the record <span class="hero__hint-arr">→</span>'],
  // bio
  ['.bio__head .lbl:first-child', 'Biography'],
  ['.tour__lbl', '● Live · official dates'],
  ['.tour__title', 'On tour<br>worldwide'],
  ['.tour__note', 'Emanuele\'s next dates behind the decks, updated automatically from Bandsintown.'],
  ['.tour__state-t', 'The dates come from Bandsintown, which may use cookies: they load only if you accept cookies or ask for them.'],
  ['.tour__load > span:first-child', 'Show dates'],
  ['.tour__cta .btn > span:first-child', 'All dates on Bandsintown'],
  ['.bio__p', [
    'A charismatic DJ and visionary producer. Three Platinum and two Gold records, hundreds of released tracks, dozens of collaborations with top artists.',
    'Over 200 million streams worldwide and number one on Shazam with <em>It\'s Not Right</em>.',
    'For over two decades, from the underground clubs of Naples to the world\'s biggest clubs and festivals: a leading name in House, Afro and Electronic.',
  ]],
  // numeri
  ['.numbers__lbl', 'In numbers'],
  ['.nav__menu a', ['Biography', 'Tour', 'Numbers', 'Studio', 'Tracks', 'Club', 'World', 'Booking']],
  ['.nav__burger-t', 'Menu'],
  ['.skipintro__t', 'Skip intro'],
  ['.numbers__h', 'Emanuele Esposito in numbers'],
  ['.bio__h', 'Biography of Emanuele Esposito'],
  ['.num__cap', ['Global streams', 'On Shazam with <em>It\'s Not Right</em>', 'Platinum records', 'Gold records']],
  // studio
  ['.studio__role .sr-only', 'Songwriter, composer, producer, sound engineer'],
  ['.studio__text', [
    '<span class="studio__tag">The studio</span> Behind the name <strong>audio-lab</strong> is his recording studio: mixing and mastering, in ongoing collaboration with top artists and international labels.',
    'Partner and co-owner of several record labels, including <strong>Switch Records</strong>.',
  ]],
  ['.strip__lbl', ['Songwriter', 'Composer', 'Producer', 'Sound eng.']],
  // tracce
  ['.tracks__head .lbl', 'Listen here · built-in player'],
  ['.tracks__title', 'Top tracks<br>from Side A'],
  ['.label-disc__text textPath', 'EMANUELE ESPOSITO · TOP TRACKS · SIDE A · 33⅓ ·'],
  ['.tracks__cta .btn span:first-child', 'Full discography'],
  // taglio 1: lato A / lato B
  ['#flip .cut__word--to', '<span>Side</span> <span class="cut__accent">B</span>'],
  ['#flip .cut__kicker', 'The club · House / Afro / Electronic'],
  ['#flip .cut__hint', 'End of Side A · flip the record'],
  ['#flip .cut__word--from', 'Side A'],
  ['#flip .cut__count', '33⅓ rpm'],
  // club
  ['.marquee--2 span', 'Naples — Club — Festival — Naples — Club — Festival — '],
  ['.club__cap', [
    '<span class="lbl">The club</span>He started out in Naples at a very young age, always devoted to House and electronic music.',
    'Talent, technique and years of experience have taken him to play the most important clubs and festivals in the world.',
    'Always looking for new sonic experiments and crossovers between different musical cultures.',
    'The perfect blend of past and present: a sound full of energy and emotional power.',
  ]],
  // taglio 2: club / mondo
  ['#cut-world .cut__word--to', 'The world'],
  ['#cut-world .cut__kicker', 'Behind the decks worldwide · 16 official clips'],
  ['#cut-world .cut__hint', 'From Naples'],
  ['#cut-world .cut__word--from', 'The club'],
  // mondo
  ['.world__head .lbl:first-child', 'Behind the decks worldwide'],
  // taglio 3 e booking
  ['#cut-booking .cut__hint', 'The next club?'],
  ['.booking__title', 'Contacts<br>&amp; dates'],
  ['.booking__text', 'For dates, collaborations and press: write through the official contact form. Upcoming dates are on Bandsintown.'],
  ['.booking__cta .btn--red span:first-child', 'Contacts &amp; booking'],
  ['.booking__cta .btn--ghost span:first-child', 'Upcoming dates'],
  ['.portrait__cap', 'Hover / drag'],
  ['.site-foot__by', 'Made by <strong>Two Buttons</strong>'],
  ['.site-foot__vat', 'VAT no.'],
  // player
  ['.player__now', 'Now on the deck · <b class="player__n">01</b><span class="player__tot"> / 20</span>'],
  ['.player__close span', 'Close'],
  ['.player__hint', '<span class="player__hint-w">Scroll</span><span class="player__hint-t">Swipe sideways</span> to change track'],
  ['.player__btn[data-step="-1"]', '<span aria-hidden="true">←</span> Previous'],
  ['.player__btn[data-step="1"]', 'Next <span aria-hidden="true">→</span>'],
];

// [selettore, attributo, valore]
const ATTR = [
  ['meta[name="description"]', 'content', 'Emanuele Esposito, DJ, producer and sound engineer from Naples. Over 200 million streams, three Platinum and two Gold records. House, Afro and Electronic: the studio, tracks to listen to, clubs around the world, the tour. Booking and info.'],
  ['meta[property="og:description"]', 'content', "DJ, producer and sound engineer from Naples: over 200 million streams, three Platinum and two Gold records. House, Afro and Electronic."],
  ['meta[property="og:locale"]', 'content', 'en_US'],
  ['meta[property="og:locale:alternate"]', 'content', 'it_IT'],
  ['.nav__logo', 'aria-label', 'Emanuele Esposito, back to top'],
  ['.snd__menu', 'aria-label', 'Audio mode'],
  ['.fader', 'aria-label', 'Sections'],
  ['.fader__knob', 'aria-label', 'Position on the page'],
  ['.fader__knob', 'aria-valuetext', 'Start'],
  ['.hero__img', 'alt', 'Emanuele Esposito with arms crossed, black T-shirt'],
  ['#flip .cut__word--to', 'aria-label', 'Side B'],
  ['.club__video', 'aria-label', 'Emanuele Esposito at the decks, slow-motion footage'],
  ['.tl', 'aria-label', 'Top tracks by Emanuele Esposito: open a track to listen in the player'],
  ['.portrait__src', 'alt', 'Emanuele Esposito with arms crossed, portrait made of particles'],
  ['.player__close', 'aria-label', 'Close the player'],
];
const ALT_STUDIO = [
  'Emanuele Esposito in a black leather jacket',
  'Emanuele Esposito in an orange hoodie, hands in pockets',
  'Emanuele Esposito in a red cap',
  'Emanuele Esposito in a white T-shirt and black beanie',
];
// paesi e città delle clip, "con" dei crediti, "ascolta nel player"
const WORDS = [
  ['Israele', 'Israel'], ['Marocco', 'Morocco'], ['Libano', 'Lebanon'], ['Spagna', 'Spain'], ['Parigi', 'Paris'],
  ['Francia', 'France'], ['Inghilterra', 'England'], ['Italia', 'Italy'], ['Egitto', 'Egypt'],
  ['in consolle', 'at the decks'], ['ascolta nel player', 'listen in the player'],
];
const swapWords = (s) => WORDS.reduce((a, [it, en]) => a.split(it).join(en), s).replace(/(^|, |· )con /g, '$1with ');

function applyEn() {
  document.title = 'Emanuele Esposito — DJ & producer, House, Afro, Electronic · Naples';
  const og = document.querySelector('meta[property="og:title"]');
  if (og) og.content = document.title;
  HTML.forEach(([sel, val]) => {
    const els = document.querySelectorAll(sel);
    els.forEach((el, i) => {
      const v = Array.isArray(val) ? val[i] : val;
      if (v !== undefined) el.innerHTML = v;
    });
  });
  ATTR.forEach(([sel, a, v]) => document.querySelectorAll(sel).forEach((el) => el.setAttribute(a, v)));
  document.querySelectorAll('.studio__cut').forEach((el, i) => { if (ALT_STUDIO[i]) el.alt = ALT_STUDIO[i]; });
  // clip del mondo, tracklist e dati dei brani
  document.querySelectorAll('.clip__c, .world__names, .tl__sub').forEach((el) => { el.textContent = swapWords(el.textContent); });
  document.querySelectorAll('.clip video, .tl__row a').forEach((el) => el.setAttribute('aria-label', swapWords(el.getAttribute('aria-label') || '')));
  const data = document.getElementById('tracks-data');
  if (data) data.textContent = data.textContent.replace(/"sub": "([^"]*)"/g, (m, s) => `"sub": "${swapWords(s)}"`);
}

if (LANG === 'en') applyEn();
// informative GetTerms: in italiano esiste la versione /it, in inglese /en-us
else document.querySelectorAll('.site-foot a[href*="gettermscdn.com/view/"]').forEach((a) => { a.href = a.href.replace(/\/en-us$/, '/it'); });

// selettore della lingua nel footer: salva la scelta e ricarica (i testi animati si costruiscono una volta sola)
const foot = document.querySelector('.site-foot');
if (foot) {
  const sw = document.createElement('span');
  sw.className = 'lang';
  sw.innerHTML = ['it', 'en'].map((l) => `<a href="?lang=${l}" hreflang="${l}" lang="${l}"${l === LANG ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('<i aria-hidden="true">/</i>');
  sw.setAttribute('aria-label', LANG === 'en' ? 'Language' : 'Lingua');
  sw.setAttribute('role', 'group');
  foot.prepend(sw);
}
