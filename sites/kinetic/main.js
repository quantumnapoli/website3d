// KINETIC — quattro attrezzi in 3D su campi di colore pieni (motore condiviso showcase).
import { initShowcase } from './_shared/engine/showcase/showcase.js';
import { kettlebell, kettlebellFront, slamball, slamballFront, dumbbell, dumbbellFront, roller, rollerFront } from './products.js';

// le etichette dei prodotti sono disegnate su canvas: serve il font già caricato
const fonts = Promise.all([
  document.fonts.load('900 100px "Big Shoulders Display"'),
  document.fonts.load('800 40px "Big Shoulders Display"'),
]).catch(() => {});
await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);

initShowcase({
  products: [{ build: kettlebell }, { build: slamball }, { build: dumbbell }, { build: roller }],
  front: [kettlebellFront, slamballFront, dumbbellFront, rollerFront],
});
