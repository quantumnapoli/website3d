// Profilo del dispositivo: decide la regia (desktop/mobile) e il budget di geometrie e particelle.
// La regia mobile non è un ridimensionamento: usa percorsi di camera propri (camera-rig.js) e meno elementi.

const params = new URLSearchParams(location.search);

export function getProfile() {
  const w = window.innerWidth, h = window.innerHeight;
  const mobile = window.matchMedia('(max-width: 760px)').matches || (w < 900 && h > w);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const reduced = document.documentElement.classList.contains('is-reduced');
  return {
    mobile,
    touch,
    reduced,
    freeze: params.has('freeze') || reduced, // tempo ambientale fermo (test di reverse, movimento ridotto)
    forcedQuality: params.get('q'), // high | mid | low: disattiva la qualità adattiva (screenshot)
    portrait: h > w,
    // budget
    particles: mobile ? 3400 : 10200, // mobile ≤ 1/3
    dust: mobile ? 240 : 720,
    flow: mobile ? 500 : 1500,
    terrainStep: mobile ? 3 : 2,
    terrainExtent: mobile ? 96 : 132,
    pitSegments: mobile ? 72 : 120,
    cityRadius: mobile ? 210 : 300,
    cityDensity: mobile ? 0.62 : 1,
    facadeEvery: mobile ? 2 : 1, // pannelli di facciata: su mobile moduli doppi
    dprMax: mobile ? 1.25 : 1.5,
    shadows: !mobile,
    shadowSize: 2048,
    scrollLength: mobile ? 1350 : 1500, // altezza totale in vh
  };
}

export function onViewportChange(fn) {
  let t;
  const run = () => { clearTimeout(t); t = setTimeout(fn, 180); };
  window.addEventListener('resize', run);
  window.addEventListener('orientationchange', run);
  return () => { window.removeEventListener('resize', run); window.removeEventListener('orientationchange', run); };
}
