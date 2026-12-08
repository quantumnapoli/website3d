// Asset manifest: tabella di riferimento di tutti gli asset del sito e del loro stato (vedi ASSETS.md).
// Nella demo i percorsi sono scritti in index.html e i modelli 3D sono generati in codice (models/*.js):
// questa tabella dice cosa è ufficiale, cosa è generato e cosa è provvisorio, e dove andrà il file ufficiale
// (es. models.kneeskin.glb) quando Jaked fornirà i GLB.
//   status: 'official'  = materiale fornito da Jaked (presentazione PDF)
//           'generated' = generato con Higgsfield (MAGI-2 / gpt-image), nessuna persona reale
//           'procedural'= prototipo 3D in codice, provvisorio, da sostituire con file ufficiali
const mobile = window.matchMedia('(max-width: 760px)').matches;
const v = (name) => `media/${name}${mobile ? '-mobile' : ''}.mp4`;

export const manifest = {
  brand: {
    logo: { src: 'media/brand/logo-white.png', status: 'official', note: 'wordmark dalla presentazione, pag. 1; solo scontornato' },
  },
  video: {
    heroA: { src: v('hero-a'), poster: 'media/hero-a-poster.jpg', status: 'generated' },
    heroB: { src: v('hero-b'), poster: 'media/hero-b-poster.jpg', status: 'generated' },
    heroC: { src: v('hero-c'), poster: 'media/hero-c-poster.jpg', last: 'media/hero-c-last.jpg', status: 'generated' },
    water: { src: v('end-water'), poster: 'media/end-water-poster.jpg', status: 'generated' },
    bike: { src: v('end-bike'), poster: 'media/end-bike-poster.jpg', status: 'generated' },
    run: { src: v('end-run'), poster: 'media/end-run-poster.jpg', status: 'generated' },
  },
  models: {
    // glb: null → si usa il generatore procedurale indicato in `procedural`
    kneeskin: { glb: null, procedural: 'suit:kneeskin', status: 'procedural' },
    jammer: { glb: null, procedural: 'suit:jammer', status: 'procedural' },
    training: { glb: null, procedural: 'suit:training', status: 'procedural' },
    goggles: { glb: null, procedural: 'goggles', status: 'procedural' },
    cap: { glb: null, procedural: 'cap', status: 'procedural' },
    pullbuoy: { glb: null, procedural: 'pullbuoy', status: 'procedural' },
    textile: { glb: null, procedural: 'weave', status: 'procedural' },
    drops: { glb: null, procedural: 'drops', status: 'procedural' },
  },
  photos: {
    iconTeam: { src: 'media/official/icon-team-cutout.webp', status: 'official' },
    // ritratti individuali: null finché Jaked non fornisce le foto autorizzate
    athletes: { marcialis: null, acerenza: null, molinari: null, scozzoli: null },
    racing: { src: 'media/official/racing-kneeskin.webp', status: 'official' },
    swimming: { src: 'media/official/swimming-orange.webp', status: 'official' },
    textile: { src: 'media/official/jlab-textile.webp', status: 'official' },
    drops: { src: 'media/official/jlab-drops.webp', status: 'official' },
    openwater: { src: 'media/official/openwater-athlete.webp', status: 'official' },
    triathlon: { src: 'media/official/endurance-collage.webp', status: 'official' },
  },
  links: {
    official: 'https://www.jaked.com/',
  },
};
