/**
 * Official content only. Every entry carries the public source it was read from
 * (giuseppeottaviani.com, its WordPress news archive, linktr.ee/giuseppeottaviani,
 * the official YouTube channel, armadamusic.com). Nothing here is invented:
 * when a fact was not published, the field is absent.
 */
import archive from './archive.generated.json';

export const OFFICIAL = 'https://www.giuseppeottaviani.com';
const A = '/assets/official';

export type Link = { label: string; href: string };

export const CONTACTS = {
  bookings: {
    title: 'Worldwide Bookings',
    agency: 'David Lewis Productions',
    agencyUrl: 'https://davidlewis.nl/',
    email: 'isaac@davidlewis.nl',
    offices: ['Amsterdam', 'New York', 'Hong Kong'], // printed on the official bookings tile
  },
  management: { title: 'Management', email: 'neal@giuseppeottaviani.com' },
  masterclass: { title: 'Masterclass', email: 'masterclass@giuseppeottaviani.com' },
  label: { name: 'Armada Music', url: 'https://www.armadamusic.com/' },
};

export const SOCIALS: Link[] = [
  { label: 'Spotify', href: 'https://open.spotify.com/artist/5B9q1NRokzWYB7nSgnlHyv' },
  { label: 'YouTube', href: 'https://www.youtube.com/channel/UCdY9Y8zBYz-jHIs8DDxbd4Q' },
  { label: 'Instagram', href: 'https://www.instagram.com/giuseppeottaviani/' },
  { label: 'SoundCloud', href: 'https://soundcloud.com/GIUSEPPEOTTAVIANI' },
  { label: 'TikTok', href: 'https://www.tiktok.com/@giuseppeottaviani' },
  { label: 'X', href: 'https://x.com/GOttaviani' },
  { label: 'Facebook', href: 'https://www.facebook.com/giuseppeottaviani/' },
  { label: 'Bandsintown', href: 'https://www.bandsintown.com/a/12471-giuseppe-ottaviani' },
];

export const STORE_URL = `${OFFICIAL}/giuseppe-ottaviani-merchandise/`;
export const MASTERCLASS_SIGNUP = `${OFFICIAL}/signup/`;
export const MASTERCLASS_LOGIN = `${OFFICIAL}/login-2/`;

/** Official YouTube channel description (verbatim). */
export const BIO_CHANNEL = [
  'Giuseppe Ottaviani stands firmly among the most cutting edge and sought-after names in electronic music today. From his unique OTTAGON live performances to high-impact festival DJ sets, he continues to prove his exceptional range and adaptability. These standout performances have taken him across the globe, lighting up the world’s most iconic stages, festivals, and venues, and reinforcing his reputation amongst the dance music elite.',
  'Beyond his unmistakable high-energy, melodic signature sound, Giuseppe Ottaviani now effortlessly crosses genres across the electronic music spectrum. This ability to master and fuse different styles has set him apart from his peers, earning him the richly deserved and fitting title of ‘Maestro’.',
];

/** Facts quoted from the official news archive, with their dates. */
export const BIO_FACTS = [
  { k: 'Role', v: 'DJ · Producer · Live act', src: 'linktr.ee/giuseppeottaviani' },
  { k: 'DJ Mag Top 100', v: '#89', src: 'giuseppeottaviani.com · linktr.ee' },
  { k: 'Artist albums', v: 'GO! · Magenta (2013) · ALMA (2016) · Evolver (2019) · Horizons (2022)', src: 'official news archive' },
  { k: 'Label boss', v: 'GO Music', src: 'official news archive' },
  { k: 'Alias', v: 'OTTAGON — Eight (Armada Music, 2025)', src: 'armadamusic.com' },
];

export const QUOTE_NOT_A_DJ = {
  text: 'As a performer, Ottaviani is not a DJ and has never considered himself to be one. In fact, he is actually more of a live musician than a DJ.',
  source: 'giuseppeottaviani.com — “Giuseppe unveils his ‘LIVE 2.0’ show concept at EDC Mexico!”, 4 December 2015',
};

export const QUOTE_OTTAGON = {
  text: 'This project is all about exploring deeper connections between trance and melodic techno and offering fans something fresh and exciting. I’m hugely proud and excited to share with the world.',
  source: 'Giuseppe Ottaviani, Armada Music, 2 May 2025',
};

export const OTTAGON = {
  lead:
    'Eight Novation MIDI keyboards arranged in an octagon shape — an inspiration that gave birth to both the OTTAGON name and concept, and later to the name of the album.',
  leadSource: 'Armada Music, 2 May 2025',
  timeline: [
    { when: 'November 2024', what: 'World premiere of the OTTAGON live show', where: 'Dreamstate SoCal', src: `${OFFICIAL}/ottagon-find-you-armada/` },
    { when: '30 January 2025', what: 'First release from the OTTAGON vault: Find You', where: 'Armada Music', src: `${OFFICIAL}/ottagon-find-you-armada/` },
    { when: '12 April 2025', what: 'OTTAGON live at Dreamstate Europe', where: 'Dreamstate Europe', src: 'https://youtu.be/PYeruCZ3k6I' },
    { when: '2 May 2025', what: 'Debut album ‘Eight’ — 12 tracks', where: 'Armada Music', src: 'https://www.armadamusic.com/news/giuseppe-ottaviani-unveils-highly-anticipated-album-under-ottagon-alias' },
  ],
  eightUrl: 'https://ottagon.lnk.to/Eight',
};

export type Release = {
  id: string;
  artist: string;
  title: string;
  kind: 'Album' | 'EP' | 'Single' | 'Remix' | 'Live album';
  year?: number;
  label?: string;
  art: string;
  href: string;
  /** Short official description, quoted. */
  note?: string;
  noteSource?: string;
  /** visual identity used by the music chapter: geometry order + tone (derived from the artwork) */
  identity: { sides: 8 | 4 | 6 | 12 | 3; tone: string };
};

export const RELEASES: Release[] = [
  {
    id: 'eight', artist: 'OTTAGON', title: 'Eight', kind: 'Album', year: 2025, label: 'Armada Music',
    art: `${A}/eight-artwork-frame.webp`, href: 'https://ottagon.lnk.to/Eight',
    note: 'The 12-track project marks a bold exploration into the fusion of trance and melodic techno.', noteSource: 'Armada Music, 2 May 2025',
    identity: { sides: 8, tone: '#E8362A' },
  },
  {
    id: 'azzurro', artist: 'OTTAGON', title: 'Azzurro EP', kind: 'EP', label: 'Armada Music',
    art: `${A}/ottagon-azzurro-ep.webp`, href: 'https://armada.lnk.to/AZZURRO',
    note: 'Latest album — official homepage.', noteSource: 'giuseppeottaviani.com',
    identity: { sides: 8, tone: '#3D7BEA' },
  },
  {
    id: 'soundboy', artist: 'Giuseppe Ottaviani, Hypaton', title: 'Soundboy', kind: 'Single',
    art: `${A}/soundboy.webp`, href: 'https://ffm.to/soundboygoxh',
    note: 'Latest release — official homepage.', noteSource: 'giuseppeottaviani.com',
    identity: { sides: 4, tone: '#F1F0EC' },
  },
  {
    id: 'who-we-are', artist: 'OTTAGON', title: 'Who We Are', kind: 'Single', year: 2025, label: 'Armada Music',
    art: `${A}/yt-ottagon-who-we-are.webp`, href: 'https://armada.lnk.to/WhoWeAre',
    note: 'The most Trance orientated track from the upcoming OTTAGON album.', noteSource: 'giuseppeottaviani.com, 18 March 2025',
    identity: { sides: 3, tone: '#E8362A' },
  },
  {
    id: 'find-you', artist: 'OTTAGON', title: 'Find You', kind: 'Single', year: 2025, label: 'Armada Music',
    art: `${A}/yt-ottagon-find-you.webp`, href: 'https://armada.lnk.to/FindYouYA',
    note: 'The first track released from the world premiere live show from Dreamstate SoCal.', noteSource: 'giuseppeottaviani.com, 30 January 2025',
    identity: { sides: 8, tone: '#E8362A' },
  },
  {
    id: 'horizons-3', artist: 'Giuseppe Ottaviani', title: 'Horizons Part 3', kind: 'Album', year: 2022, label: 'Black Hole Recordings',
    art: `${A}/yt-horizons-part-3.webp`, href: 'https://blackhole.lnk.to/horizonspartthree',
    identity: { sides: 12, tone: '#6B5BD6' },
  },
  {
    id: 'horizons-1', artist: 'Giuseppe Ottaviani', title: 'Horizons Part 1', kind: 'Album', year: 2022, label: 'Black Hole Recordings',
    art: `${A}/yt-horizons-part-1.webp`, href: 'https://blackhole.lnk.to/horizonspartone',
    identity: { sides: 12, tone: '#C8B79A' },
  },
  {
    id: 'magico', artist: 'Armin van Buuren & Giuseppe Ottaviani', title: 'Magico', kind: 'Single', year: 2021, label: 'Armind',
    art: `${A}/yt-magico.webp`, href: 'https://avbgo.lnk.to/Magico',
    identity: { sides: 6, tone: '#8A5BD6' },
  },
  {
    id: 'alma', artist: 'Giuseppe Ottaviani', title: 'ALMA', kind: 'Album', year: 2016, label: 'Black Hole Recordings',
    art: `${A}/alma.webp`, href: 'https://blackhole.choons.at/alma',
    note: 'As any Spanish native will tell you, ‘alma’ means ‘soul’.', noteSource: 'giuseppeottaviani.com, 12 September 2016',
    identity: { sides: 4, tone: '#9C8E7A' },
  },
  {
    id: 'magenta', artist: 'Giuseppe Ottaviani & Ferry Corsten', title: 'Magenta (Remix Pack)', kind: 'Remix', year: 2013, label: 'Black Hole Recordings',
    art: `${A}/magenta-remix-pack.webp`, href: `${OFFICIAL}/giuseppe-ottaviani-ferry-corsten-magenta-remixes/`,
    note: 'The colour Magenta represents universal love at its highest level.', noteSource: 'Giuseppe Ottaviani, 24 May 2013',
    identity: { sides: 8, tone: '#E04FA8' },
  },
];

export type ArchiveItem = {
  date: string; year: number; title: string; label: string | null; link: string | null; youtube: string | null; source: string;
};
/** 116 releases announced in the official news archive (2013–2025), newest first. */
export const ARCHIVE = archive as ArchiveItem[];

export type LiveProject = {
  id: string; name: string; years: string; summary: string; quote?: string; source: string; image?: string; imageAlt?: string; mark?: string;
};

export const LIVE_PROJECTS: LiveProject[] = [
  {
    id: 'live-1', name: 'Live', years: 'before 2016',
    summary: 'He recreated his original productions using live instruments on stage.',
    source: 'giuseppeottaviani.com, 4 December 2015',
  },
  {
    id: 'magenta-live', name: 'Magenta Live', years: '2014',
    summary: 'Debut show on 12 April 2014 at Mandarine, Buenos Aires — the album ‘Magenta’ delivered as a live, in-concert experience, released as a double disc.',
    source: 'giuseppeottaviani.com, 3 June 2014',
    image: `${A}/magenta-remix-pack.webp`, imageAlt: 'Magenta artwork',
  },
  {
    id: 'live-2', name: 'Live 2.0', years: '2016 —',
    summary: 'Unveiled at EDC Mexico on 28 February 2016. Keyboards, MIDI controllers and rapid access to the stems of every track he has ever recorded, layered to create new music in real time.',
    quote: 'From performing music live on stage to creating music live on stage.',
    source: 'giuseppeottaviani.com, 4 December 2015',
    image: `${A}/live-2-hands.webp`, imageAlt: 'Hands on the Live 2.0 setup', mark: `${A}/go-live-2-logo-official.webp`,
  },
  {
    id: 'horizons', name: 'Horizons sets', years: '2022 —',
    summary: 'Extended Horizons sets — Tomorrowland 2024, Luminosity 2024, In Search of Sunset 2024 (3h), Liberation London 2025 (3h).',
    source: 'Official YouTube channel',
    image: `${A}/yt-horizons-tilburg-2024.webp`, imageAlt: 'Horizons set at In Search of Sunset, Tilburg 2024',
  },
  {
    id: 'ottagon', name: 'OTTAGON', years: '2024 —',
    summary: 'Eight Novation MIDI keyboards arranged in an octagon. World premiere at Dreamstate SoCal 2024, Dreamstate Europe debut on 12 April 2025.',
    source: 'Armada Music, 2 May 2025',
    image: `${A}/ottagon-dreamstate-stage.webp`, imageAlt: 'OTTAGON live at Dreamstate Europe, 12 April 2025',
  },
];

export type Video = { id: string; title: string; image: string; tag?: string };
/** Titles verbatim from the official YouTube channel. */
export const VIDEOS: Video[] = [
  { id: 'TH0c31uOUag', title: '[Promo Mix] Giuseppe Ottaviani, Legia Stadium for A State of Trance at Warsaw Music Festival 2026', image: `${A}/yt-asot-warsaw-2026.webp`, tag: '2026' },
  { id: 'aezdL54IRZ0', title: 'Giuseppe Ottaviani B2B Ilan Bluestone @ Beyond Wonderland 2026', image: `${A}/yt-beyond-wonderland-2026.webp`, tag: '2026' },
  { id: 'Diu60Wd0kfo', title: 'Giuseppe Ottaviani at Dreamstate, Sydney 2026', image: `${A}/yt-dreamstate-sydney-2026.webp`, tag: '2026' },
  { id: 'PYeruCZ3k6I', title: 'OTTAGON live at Dreamstate, Europe on 12th April 2025', image: `${A}/ottagon-dreamstate-full.webp`, tag: 'OTTAGON' },
  { id: '0Nj0NA-7pCE', title: 'OTTAGON — Sunrise set at Lake Bolsena', image: `${A}/ottagon-bolsena.webp`, tag: 'OTTAGON' },
  { id: 'lDYhxCV7dww', title: 'Giuseppe Ottaviani B2B Nifra at Luminosity Beach Festival 2025', image: `${A}/yt-luminosity-2025.webp`, tag: '2025' },
  { id: 'Rl6jexcSkmY', title: 'Giuseppe Ottaviani 3h Horizons @ Liberation, London 2025', image: `${A}/yt-horizons-london-2025.webp`, tag: 'Horizons' },
  { id: 'MpgerNScvCA', title: 'Giuseppe Ottaviani (3h Horizons set) @ In Search Of Sunset, Tilburg NL 2024', image: `${A}/yt-horizons-tilburg-2024.webp`, tag: 'Horizons' },
  { id: 'RK8L0Vxf9ck', title: 'Giuseppe Ottaviani, HORIZONS Set @ Tomorrowland 2024', image: `${A}/yt-tomorrowland-2024.webp`, tag: 'Horizons' },
  { id: 'frYXmDtuSBc', title: 'OTTAGON music showcase at A State of Trance ADE special, 2024', image: `${A}/yt-ottagon-asot-ade-2024.webp`, tag: 'OTTAGON' },
  { id: 'kQHdgp7m06s', title: 'Giuseppe Ottaviani at Find Your Harmony 2024, Kuala Lumpur', image: `${A}/yt-fyh-kuala-lumpur-2024.webp`, tag: '2024' },
  { id: 'HooNE1bnQyA', title: 'Studio upgrades done. Here’s a quick walkthrough', image: `${A}/studio-walkthrough.webp`, tag: 'Studio' },
];

export type TourDate = {
  date: string; // ISO
  event: string; city: string; country: string;
  lat: number; lon: number;
};
/**
 * Dates printed on the official “Giuseppe Ottaviani — Tour Dates” artwork
 * (giuseppeottaviani.com, uploaded October 2026). Upcoming dates are published on Bandsintown.
 */
export const TOUR_SOURCE = { label: 'Official tour artwork, giuseppeottaviani.com (autumn 2026)', upcoming: 'https://www.bandsintown.com/a/12471-giuseppe-ottaviani' };
export const TOUR: TourDate[] = [
  { date: '2026-10-03', event: 'Rong Indoor Festival', city: 'Manchester', country: 'England', lat: 53.4808, lon: -2.2426 },
  { date: '2026-10-10', event: 'Óbuda Bay', city: 'Budapest', country: 'Hungary', lat: 47.4979, lon: 19.0402 },
  { date: '2026-10-11', event: 'Ame Club', city: 'Valinhos', country: 'Brazil', lat: -22.9706, lon: -46.9958 },
  { date: '2026-10-17', event: 'The Sound Room', city: 'Johannesburg', country: 'South Africa', lat: -26.2041, lon: 28.0473 },
  { date: '2026-10-29', event: 'Black Owl SCBD', city: 'Jakarta', country: 'Indonesia', lat: -6.2088, lon: 106.8456 },
  { date: '2026-11-07', event: 'Ultra Music Festival', city: 'Mexico City', country: 'Mexico', lat: 19.4326, lon: -99.1332 },
  { date: '2026-11-14', event: 'A State of Trance', city: 'London', country: 'England', lat: 51.5072, lon: -0.1276 },
];

/** Stages documented on the official YouTube channel (city + year from the video title). */
export const STAGES = [
  { place: 'Warsaw', note: 'A State of Trance, Legia Stadium, 2026', lat: 52.2297, lon: 21.0122 },
  { place: 'Sydney', note: 'Dreamstate, 2026', lat: -33.8688, lon: 151.2093 },
  { place: 'Kuala Lumpur', note: 'Find Your Harmony, 2024', lat: 3.139, lon: 101.6869 },
  { place: 'Tilburg', note: 'In Search of Sunset, 2024', lat: 51.5555, lon: 5.0913 },
  { place: 'Amsterdam', note: 'ADE, 2024–2025', lat: 52.3676, lon: 4.9041 },
  { place: 'Buenos Aires', note: 'Magenta Live, 2014 · Live 2.0, 2017', lat: -34.6037, lon: -58.3816 },
];

/** Projection centre for the world chapter: Lake Bolsena, Italy — site of the official Horizons and OTTAGON sunrise sets. */
export const WORLD_CENTRE = { name: 'Lake Bolsena, Italy', lat: 42.6, lon: 11.95 };

export const CHAPTERS = [
  { n: '01', id: 'origin', title: 'The Origin' },
  { n: '02', id: 'instrument', title: 'The Instrument' },
  { n: '03', id: 'portal', title: 'The Portal' },
  { n: '04', id: 'music', title: 'The Music' },
  { n: '05', id: 'performance', title: 'The Performance' },
  { n: '06', id: 'creation', title: 'The Creation' },
  { n: '07', id: 'world', title: 'The World' },
  { n: '08', id: 'infinity', title: 'The Infinity' },
] as const;

export const NAV = [
  { label: 'Music', href: '/discography' },
  { label: 'Live', href: '/live' },
  { label: 'OTTAGON', href: '/ottagon' },
];

export const MENU = [
  { n: '00', label: 'Experience', href: '/' },
  { n: '01', label: 'Giuseppe Ottaviani', href: '/giuseppe-ottaviani' },
  { n: '02', label: 'OTTAGON', href: '/ottagon' },
  { n: '03', label: 'Discography', href: '/discography' },
  { n: '04', label: 'Live Projects', href: '/live' },
  { n: '05', label: 'Tour', href: '/tour' },
  { n: '06', label: 'Media', href: '/media' },
  { n: '07', label: 'Sound Architecture Studio', href: '/studio' },
  { n: '08', label: 'Booking', href: '/booking' },
  { n: '09', label: 'Management', href: '/management' },
  { n: '10', label: 'Masterclass', href: '/masterclass' },
];

export const isPast = (iso: string, now = new Date()) => new Date(iso + 'T23:59:59Z') < now;
