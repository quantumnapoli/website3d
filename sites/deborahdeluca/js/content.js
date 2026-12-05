// Contenuti del sito: SOLO dati verificati (fonte indicata per ciascuno).
// Per aggiungere una data, una release o una foto basta modificare questo file.

export const OFFICIAL = 'https://deborahdeluca.it/';

/**
 * Foto ufficiali autorizzate. Copiare i file in media/official/ con questi nomi:
 * e impostare available: true. Finché available è false, lo slot mostra la composizione tipografica di riserva (nessuna foto inventata o generata).
 * @type {{id:string, src:string, alt:string, focus?:[number,number]}[]}
 */
export const photos = [
  { id: 'portrait', available: false, src: 'media/official/portrait.webp', alt: 'Ritratto ufficiale di Deborah De Luca', focus: [0.5, 0.35] },
  { id: 'portrait-mobile', available: false, src: 'media/official/portrait-mobile.webp', alt: 'Ritratto ufficiale di Deborah De Luca, taglio verticale', focus: [0.5, 0.3] },
  { id: 'live-1', available: false, src: 'media/official/live-1.webp', alt: 'Deborah De Luca in consolle durante un live set' },
  { id: 'live-2', available: false, src: 'media/official/live-2.webp', alt: 'Deborah De Luca dal palco, live set' },
];

/** Origine: Scampia, Napoli (Mixmag 2020, DJ Mag Top 100 2022). */
export const origin = { city: 'Napoli', area: 'Scampia', lat: 40.8997, lon: 14.2386 };

export const bio = [
  {
    k: 'Origine',
    t: 'Scampia, Napoli.',
    d: 'Nata e cresciuta nel quartiere a nord della città.',
    src: 'https://mixmag.net/feature/deborah-de-luca-she-sleeps-naples-interview',
  },
  {
    k: 'Prima della consolle',
    t: 'Danza e moda.',
    d: 'Anni da ballerina e studi di fashion design, poi la musica elettronica.',
    src: 'https://www.vice.com/el/article/interview-deborah-de-luca/',
  },
  {
    k: 'Solamente',
    t: 'Un’etichetta propria.',
    d: 'Fondata a Napoli nel 2013: da lì escono i suoi album e i suoi singoli.',
    src: 'https://shotgun.live/en/artists/deborahdeluca',
  },
];

export const facts = [
  { v: '#93', l: 'DJ Mag Top 100 DJs · 2020', src: 'https://direct.djmag.com/top100djs/2020/93/Deborah-De-Luca' },
  { v: '#50', l: 'DJ Mag Top 100 DJs · 2022', src: 'https://djmag.com/top100djs/2022/50/deborah-de-luca' },
  { v: '2019', l: 'Essential Mix · BBC Radio 1', src: 'https://djmag.com/top100djs/2022/50/deborah-de-luca' },
];

/**
 * Album. `matter` = comportamento visivo della superficie (parametri dello shader, non dati musicali).
 * density: densità delle punte · pulse: velocità d'impulso · freq: frequenza delle onde · mode: 0 liscia, 1 punte, 2 creste, 3 celle
 */
export const albums = [
  {
    id: 'hp2', title: 'Hard Pop', sub: 'Vol. 2', year: '2025', label: 'Solamente', kind: 'Album',
    note: 'Il seguito di Hard Pop: brani nuovi, remix e rework.',
    link: 'https://www.edmtunes.com/2025/03/deborah-de-luca-hard-pop-vol-2/', linkLabel: 'Fonte · EDMTunes',
    matter: { density: 1.0, pulse: 1.0, freq: 0.85, mode: 3, spikes: 0.7 },
  },
  {
    id: 'hp', title: 'Hard Pop', sub: '', year: '2024', label: 'Solamente', kind: 'Album',
    note: 'Terzo album in studio, uscito il 21 maggio 2024.',
    link: 'https://www.traxsource.com/title/2277993/hard-pop', linkLabel: 'Ascolta · Traxsource',
    matter: { density: 0.85, pulse: 0.8, freq: 0.6, mode: 1, spikes: 1.0 },
  },
  {
    id: 'ss', title: 'She Sleeps', sub: '', year: '2020', label: 'Sola_mente Records', kind: 'Album',
    note: 'Uscito ad agosto 2020.',
    link: 'https://www.edmtunes.com/2020/08/deborah-de-luca-releases-sophomore-album-she-sleeps/', linkLabel: 'Fonte · EDMTunes',
    matter: { density: 0.25, pulse: 0.15, freq: 0.2, mode: 0, spikes: 0.0 },
  },
  {
    id: 'ten', title: 'Ten', sub: '', year: '2018', label: 'Sola_mente Records', kind: 'Album',
    note: 'L’album d’esordio, per i dieci anni di carriera.',
    link: 'https://www.traxsource.com/title/1051299/ten', linkLabel: 'Ascolta · Traxsource',
    matter: { density: 0.5, pulse: 0.45, freq: 0.4, mode: 2, spikes: 0.2 },
  },
];

/** Singoli su Solamente (Beatport, Traxsource). cat = numero di catalogo quando noto. */
export const singles = [
  { title: 'Whistle', year: '2026', date: '16.01.2026', cat: 'SOLAMENTE310', link: 'https://www.traxsource.com/title/2682884/whistle' },
  { title: 'ANGELO', feat: 'con BIIA', year: '2025', date: '21.11.2025', cat: 'SOLAMENTE304', link: 'https://www.beatport.com/track/angelo/22324318' },
  { title: 'Ta Ta Ta', year: '2025', date: '09.2025', cat: '', link: 'https://www.traxsource.com/title/2605505/ta-ta-ta' },
  { title: '708', year: '2024', date: '21.05.2024', cat: '', link: 'https://www.beatport.com/track/708/19069667' },
  { title: 'Luce', year: '2024', date: '2024', cat: '', link: 'https://www.beatport.com/track/luce/19069660' },
];

/**
 * Date future. Solo date pubblicate da fonti di calendario (RA, Techno Airlines).
 * Il calendario completo e aggiornato resta quello ufficiale (link TOUR_SOURCES).
 */
export const dates = [
  {
    date: '2026-12-19', day: '19', month: 'DIC', year: '2026', weekday: 'Sabato',
    city: 'Basel', country: 'CH', venue: 'Nordstern', lat: 47.5596, lon: 7.5886,
    detail: 'Dalle 23:00. In line-up anche MARCISM.',
    tickets: 'https://ra.co/dj/deborahdeluca/tour-dates',
    source: 'https://www.technoairlines.com/event/deborah-de-luca-nordstern-2026-12-19',
    photo: 'live-1',
  },
];

export const TOUR_SOURCES = [
  { label: 'Resident Advisor', href: 'https://ra.co/dj/deborahdeluca/tour-dates' },
  { label: 'Bandsintown', href: 'https://www.bandsintown.com/a/1343595-deborah-de-luca' },
  { label: 'Songkick', href: 'https://www.songkick.com/artists/8399408-deborah-de-luca' },
];

/** Archivio: contenuti ufficiali documentati (mix e canali). */
export const archive = [
  { code: 'REC 001', title: 'Essential Mix', meta: 'BBC Radio 1 · 2019', href: 'https://djmag.com/top100djs/2022/50/deborah-de-luca', photo: 'live-1' },
  { code: 'REC 002', title: 'Mix & radio', meta: 'Mixcloud · archivio ufficiale', href: 'https://www.mixcloud.com/deborahdeluca/', photo: 'live-2' },
  { code: 'REC 003', title: 'Tracce & set', meta: 'SoundCloud · canale ufficiale', href: 'https://soundcloud.com/deborahdeluca', photo: 'portrait' },
];

/** Piattaforme confermate. Social non confermati (Instagram, TikTok, YouTube, Spotify) → sito ufficiale. */
export const platforms = [
  { label: 'Beatport', href: 'https://www.beatport.com/artist/deborah-de-luca/207637' },
  { label: 'SoundCloud', href: 'https://soundcloud.com/deborahdeluca' },
  { label: 'Mixcloud', href: 'https://www.mixcloud.com/deborahdeluca/' },
  { label: 'Resident Advisor', href: 'https://ra.co/dj/deborahdeluca' },
  { label: 'Bandsintown', href: 'https://www.bandsintown.com/a/1343595-deborah-de-luca' },
  { label: 'Songkick', href: 'https://www.songkick.com/artists/8399408-deborah-de-luca' },
];
