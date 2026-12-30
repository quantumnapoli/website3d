# Motion kit: le animazioni da usare nei nostri siti

Motore in `shared/engine/motion/`, copiato in ogni sito da `node scripts/sync-shared.mjs <slug>`.
Nasce dal video di riferimento del committente («dobbiamo essere anche cosi le animazioni dei nostri siti»).
Esempio completo e funzionante: `sites/moto/` (scene in `scenes.js`, collegamenti in `main.js`).

**Regola**: un sito nuovo parte da qui e da `docs/gsap/README.md`. Si scelgono 3 o 4 effetti adatti al concept, con testi,
foto e colori del cliente. Non si copiano tutte le scene di Moto: sarebbe lo stesso sito con un altro logo.

## Quale effetto per cosa

| Effetto | Pezzo | Adatto a |
|---|---|---|
| Torre di nastro con foto e testo | `towerScene` in Moto | menu, collezioni, cataloghi |
| Nome del brand in anelli, bandiera, toro, barra, tunnel | `KineticStrip` + `morph()` | hero, passaggi di capitolo |
| Nastri che attraversano lo schermo | `KineticStrip`, forma `streamers` | lanci, date, slogan |
| Testo in orbita attorno al prodotto | `KineticStrip`, forma `orbit`, `cut: true` | prodotto eroe 3D |
| Nome scritto da due punte di luce | `LightWriter` | apertura e chiusura |
| Scia di foto con profondità di campo | `CardField` lungo una curva | portfolio, gallery, storia |
| Carosello, coriandoli, tamburo, volo | `CardField` + `lerpCard()` | prodotti, archivi, recensioni |
| Parola che si ribalta o viene cancellata a blocchi | `TextPlane` | titoli che cambiano |
| Pillole che si spingono | `sites/moto/pills.js` | ingredienti, servizi, tag |
| Galleria a scroll con miniature | `reelScene` in Moto | lavori, camere, piatti |
| Transizioni tra scene | `Director`, `data-wipe` | tutte le pagine a scene |

## Uso minimo

```html
<canvas id="gl" aria-hidden="true"></canvas>
<section id="apertura" class="sec" data-scene="nome" style="--len:300"><div class="layer">…testi…</div></section>
<section id="menu" class="sec" data-scene="menu" data-wipe="blocks" data-accent="#3461ff" style="--len:240">…</section>
```

```js
import { Director, KineticStrip, SHAPES, textSDF } from './_shared/engine/motion/index.js';

await document.fonts.load('800 40px "Mio Font"');            // prima il font, poi il testo
const sdf = textSDF('NOME ', { font: '800 {s}px "Mio Font"' });
const strip = new KineticStrip({ lanes: 6, sdf });
const nome = {
  scene, camera,                                              // Three.js normali
  update(ctx) {                                               // un fotogramma
    strip.uniforms.uTime.value = ctx.t;
    strip.morph(SHAPES.rings, SHAPES.torus, ctx.p);           // ctx.p = avanzamento 0..1 della sezione
  },
};
new Director({ canvas, scenes: { nome, menu } }).start();
```

Serve anche il CSS di `.sec`, `.layer` e `.is-on` (inizio di `sites/moto/style.css`): le sezioni sono solo spazio di scroll,
i testi stanno fermi sopra la tela.

### `Director`

- `ctx`: `t`, `dt`, `p` (avanzamento), `enter` ed `exit` (transizioni), `vel` (velocità di scroll, con un tetto),
  `pointer.sx/sy`, `aspect`, `mobile` (impaginazione verticale, tablet compreso), `reduced`.
- Metodi facoltativi di una scena: `resize(ctx)`, `toggle(on, sezione, ctx)`, `render(renderer, rt, ctx, director)`.
- `lens: 1` sulla scena accende la lente che stira e scompone i colori ai bordi.
- `data-wipe`: `push`, `blocks`, `iris`, `smear`, `blinds`. `data-accent` colora i blocchi.

### `CardField`

`loadCardTextures([{ src }])` mette le foto in un'unica texture; `new CardField({ count, textures })` disegna tutto in una
chiamata. Ogni card ha `p`, `q`, `w`, `h`, `bend`, `r`, `layer`, `alpha`, `blur`, `tint`; a fine `update` si chiama `field.write(camera)`.
I `layer` da 100 a 105 sono disegni animati senza foto (mezzitoni, raggi, canneté, luce, codice, bottoni).

## Cose imparate

- **I colori staccano, le forme si trasformano.** Sfumare insieme fondo e testo li fa passare dallo stesso grigio.
- **Mai usare la velocità di scroll senza tetto**: un salto di pagina fa girare tutto. `ctx.vel` è già limitata.
- **`<video>` come texture**: scrivere a mano `video.width` e `video.height` su `loadedmetadata`, altrimenti resta nera.
- **Video da scrub**: fotogrammi chiave ogni 4 (`-g 4 -bf 0`) pesano molto meno di uno per fotogramma e si cercano bene.
- **Su schermi verticali** la galleria usa un video quadrato con il soggetto centrato, non un ritaglio del 16:9.
- **Testo sopra scie luminose**: serve un'ombra d'angolo (`.layer--hero::before`), altrimenti il contrasto salta.
- **Nelle istanze** un valore intero passato come varying va arrotondato (`+ 0.5`): sul bordo compaiono puntini.

## Verifica

`scripts/test-sites.mjs --only=<slug>`, poi screenshot di ogni scena **e di ogni transizione a metà**, desktop e mobile,
con `prefers-reduced-motion` e senza WebGL. `window.__moto.go(id, p)` in Moto porta a un punto preciso.
