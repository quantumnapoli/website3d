// FOLD — quattro confezioni in 3D su campi di colore pieni (motore condiviso showcase).
import { initShowcase } from './_shared/engine/showcase/showcase.js';
import { mailer, mailerFront, tube, tubeFront, giftbox, giftboxFront, shopper, shopperFront } from './products.js';

// le stampe delle confezioni sono disegnate su canvas: serve il font già caricato
const fonts = Promise.all([
  document.fonts.load('900 100px "Archivo"'),
  document.fonts.load('700 30px "Archivo"'),
]).catch(() => {});
await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);

initShowcase({
  products: [{ build: mailer }, { build: tube }, { build: giftbox }, { build: shopper }],
  front: [mailerFront, tubeFront, giftboxFront, shopperFront],
});
