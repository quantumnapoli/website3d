// 2Buttons — motion token: un solo sistema di tempi e curve per tutto il sito (gli stessi valori sono in style.css).
// Nessuna curva lineare, nessun rimbalzo: la "molla" vive solo nella corsa dei pulsanti fisici (engine.js).
export const D = {
  micro: 0.18,   // hover, cursore
  press: 0.12,   // discesa del pulsante
  reveal: 0.56,  // testi e maschere
  exit: 0.36,    // uscite
  section: 0.9,  // transizioni di sezione
  mode: 1.1,     // cambio blu ↔ rosso
  project: 0.8,  // apertura progetto
  camera: 1.4,   // movimenti di camera
};
export const E = { out: 'm.out', expo: 'm.expo', inOut: 'm.inOut', in: 'm.in', press: 'm.press' };

export function registerEases() {
  const CE = window.CustomEase;
  if (CE) {
    window.gsap.registerPlugin(CE);
    CE.create('m.out', '.2,.8,.2,1');
    CE.create('m.expo', '.16,1,.3,1');
    CE.create('m.inOut', '.65,0,.35,1');
    CE.create('m.in', '.7,0,.84,0');
    CE.create('m.press', '.3,0,.2,1');
  } else {
    // ripiego sulle curve native di GSAP più vicine
    Object.assign(E, { out: 'power3.out', expo: 'expo.out', inOut: 'power3.inOut', in: 'power3.in', press: 'power2.out' });
  }
}

// grammatica di movimento per modalità: Precision è strutturata, Instinct è organica
export const grammar = (mode) => mode === 'red'
  ? { morph: 1.9, stagger: 0.028, from: 'random', reveal: 'chars', mask: 'circle' }
  : { morph: 1.5, stagger: 0.06, from: 'start', reveal: 'lines', mask: 'inset' };
