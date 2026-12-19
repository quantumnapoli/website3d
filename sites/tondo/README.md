# TONDO — la poltrona dentro la parola

Sito n. 3 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Brand di fantasia, settore sedute imbottite.

## Prompt del committente (testuale, 19/12/2026)

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento di questo sito: hero monocroma blu, cornice bianca arrotondata con tacche, nome enorme in un font tondo e grasso, poltrona di velluto in mezzo alle lettere (pin studiato, non incluso nella repo). Nomi, testi, logo, composizione e immagini sono originali.

## Brand e deroghe

- **Brand**: TONDO, di fantasia. Tre sedute di fantasia (Tondo, Tondone, Tondino) con misure e prezzi inventati, dichiarati nella `concept-note`.
- **Settore** (`sites.json`): `home`.
- Deroghe Vol. 03: nessun video, nessun link esterno, nessuna CTA verso l'esterno. Dalla passata wow il sito usa Three.js (vedi sotto); la meccanica a immagini qui descritta resta come riserva senza WebGL (`?nowebgl`).
- **Palette**: un solo colore pieno per volta più bianco. Blu Piscina `#1c43de`, Rosso Pomodoro `#d4351c`, Verde Prato `#0b7a48`; per ognuno una tinta chiara (seduta) e una scura (ombra piena).
- **Font**: Baloo 2 800 (nome e titoli), Instrument Sans (testi). Google Fonts.

## Concept

Una seduta Tondo è un tubo imbottito piegato una volta sola, come il tratto di una lettera. Quindi la poltrona sta **dentro** la parola: `ton` è dietro di lei, `do` le passa davanti. Sborda dalla cornice bianca in basso, proietta un'ombra piena sul pannello e gira per viste.

### Meccanica pseudo-3D

- **Parola su due piani**: stesso testo due volte, in ciascun piano è visibile solo una parte delle lettere (`ton` dietro, `do` davanti), così con il puntatore i due piani si separano senza doppi contorni.
- **Poltrona a fotogrammi**: 5 viste generate (0°, 45°, 90°, 135°, 180°) + 3 specchiate in CSS = 8 fotogrammi, un giro completo. Scroll (hero pinned, scrub), trascinamento orizzontale con mouse e dito (`touch-action: pan-y`), frecce nelle tacche laterali, tasti freccia. All'avvio fa un giro da sola.
- **Tinta via CSS**: le immagini sono in velluto grigio chiaro; un livello colorato in `mix-blend-mode: multiply`, mascherato dall'alfa della stessa immagine (`mask-image`), le ridipinge. Tre colori senza generare varianti.
- **Ombra piena**: la sagoma della vista corrente (stessa maschera) in tinta scura, ritagliata dal pannello; si sposta in senso opposto alla poltrona.
- **Cornice con tacche**: pannello con `clip-path: inset(... round ...)` e tacche in SVG (un solo `<symbol>` riusato).

## Storyboard

| # | id | Cosa succede |
|---|---|---|
| 1 | `hero` | Pinned. Parola su due piani, poltrona che gira (scroll, trascinamento, frecce), cambio colore, tre punti informativi, scheda con i gradi |
| 2 | `idea` | Tre righe giganti; il pouf attraversa la pagina davanti alla prima riga e dietro alle altre due, con ombra sul foglio |
| 3 | `modelli` | Pinned, scorrimento orizzontale. Tre fogli bianchi; le sedute sbordano dal foglio, corrono più dei fogli e lasciano l'ombra ritagliata sul foglio |
| 4 | `materiali` | Pinned. Il cuscino visto dall'alto si inclina e i quattro strati (velluto, ovatta, schiuma, telaio) si staccano in altezza; l'elenco segue |
| 5 | `misure` | Pinned. Disegno tecnico piatto (pianta e fianco in SVG): le quote si tracciano, il foglio si corica e la poltrona vera si alza in piedi sul disegno |
| 6 | `colori` | Tre tondi con la poltrona che esce dal cerchio; inclinazione al puntatore; il tocco ridipinge tutto il sito |
| 7 | `finale` | Cornice con tacche: la poltrona cade dentro "siediti" (dietro `iti`, davanti a `sied`) con rimbalzo |

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k, fondo trasparente)

7 immagini su un tetto di 8. Crediti: circa 2,5 a immagine secondo il brief, quindi circa 17,5 (stima: lo strumento non ha restituito il costo).

| File | Prompt (sintesi) |
|---|---|
| `media/v0.webp` | Poltrona scultorea a tubo gonfio, arco unico che fa schienale, braccioli e gambe, velluto grigio chiarissimo, vista frontale esatta |
| `media/v45.webp` | "The exact same armchair… rotated 45 degrees: three-quarter front view" (riferimento: v0) |
| `media/v90.webp` | "…rotated 90 degrees: exact side profile view" (riferimento: v0) |
| `media/v135.webp` | "…rotated 135 degrees: three-quarter rear view" (riferimento: v0) |
| `media/v180.webp` | "…rotated 180 degrees: exact straight rear view" (riferimento: v0) |
| `media/sofa.webp` | Divano a due posti fatto di rotoli imbottiti, velluto grigio chiarissimo, tre quarti dall'alto |
| `media/pouf.webp` | Pouf tondo a ciambella con bottone centrale, velluto grigio chiarissimo, tre quarti dall'alto |

Tutti i prompt chiudono con "no text, no letters, no logo, no brand marks, no watermark". Elaborazione (PIL): grigio neutro, livelli, stessa altezza e stessa linea di terra per le cinque viste, WebP con alfa, 54-116 KB.

`media/thumb.jpg`: ritaglio 4:5 dello screenshot desktop della hero.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Statico, nessun build step; GSAP + ScrollTrigger + Lenis da `_shared/`
- [x] Quattro sezioni pinned in scrub (hero, modelli, materiali, misure)
- [x] Reveal tipografici, cursore, pulsanti magnetici, inclinazione dei tondi
- [x] Varianti touch: trascinamento della poltrona, frecce, deriva autonoma del puntatore a riposo
- [x] `prefers-reduced-motion`: niente intro né smooth scroll, pagina completa
- [x] `noindex`, nessun link esterno, `concept-note`
- [x] `scripts/test-sites.mjs --only=tondo`: PASS; screenshot desktop e mobile guardati

## Autovalutazione

- Riuscito: l'incastro parola/poltrona, la tinta via CSS sui tre colori, l'ombra piena che spiega la distanza, la poltrona che si alza dal disegno tecnico.
- Limiti: le viste generate non sono una rotazione geometricamente esatta. La vista "90°" è più un tre quarti stretto che un profilo, e in 45° e 90° le gambe toccano il bordo dell'immagine (taglio piatto in basso). Il giro è a scatti (8 fotogrammi), reso voluto da un piccolo rimbalzo.
- Su mobile la poltrona nella hero non sborda dalla cornice: rompe il piano della parola e proietta l'ombra, ma resta dentro il pannello.
- Il cambio colore usa una transizione di `background-color` (una tantum, non in scrub).


## Passata wow (19/12/2026)

Richiesta del committente: "molto carini, ma devono essere migliorati drasticamente per avere l'effetto wow […] sono progetti molto statici". UI, palette, font e testi restano; cambia ciò che succede.

### Modello 3D: procedurale, in codice (`tondo3d.js`)

Nessun GLB: i modelli sono costruiti con geometrie Three.js r170, perché devono trasformarsi (palla, guaine che si ritirano) e un GLB generato è una maglia unica. Zero crediti, zero file in più oltre al codice (circa 20 KB).

- **Poltrona**: `TubeGeometry` (raggio 15,5 cm) lungo un percorso analitico di rette e archi (gamba, curva, ferro di cavallo dietro la schiena, curva, gamba), due gambe posteriori, cuscino superellissoide, cerniera sottile sul lato esterno. Ingombro 96 × 84 × 78 cm, seduta a 42.
- **Tondone** (rotoli a capsula) e **Tondino** (toro schiacciato con pieghe e bottone).
- **Materiale**: shader piatto a tre toni con bordo netto più contorno scuro (guscio rovesciato). Uniform: `uBall` (ogni vertice va su una sfera: palla ↔ seduta), `uPuff` (gonfia), `uWipe` (il colore nuovo cola dall'alto).
- **Ombre piene**: seconda passata con colore uniforme, o sagoma spostata sullo schermo (hero, idea, finale) o proiezione planare a terra (modelli, materiali, misure), ritagliata con lo scissor sul pannello o sul foglio.
- **Una sola tela** (`#gl`) e un solo contesto WebGL: `main.js` la sposta nello slot della scena attiva. Nella hero e nel finale lo slot sta tra le lettere dietro e quelle davanti. Si ridisegna solo quando cambia la firma del fotogramma; `devicePixelRatio` massimo 2 (1,5 su mobile).

### Cosa è cambiato

| Scena | Prima | Ora |
|---|---|---|
| Apertura | barra generica, dissolvenza | la parola è in contorno; un tondo bianco col contatore vero (font, byte di Three.js, costruzione dei modelli) rotola sotto e accende le lettere; al 100% si schiaccia, salta via, e dall'alto cade una palla bianca che diventa poltrona, rimbalza dentro la parola e si tinge. Minimo 1,5 s, dopo 6 s entra comunque, clic o tasto per saltare |
| Hero | 8 fotogrammi a scatti | rotazione continua (scroll, trascinamento con inerzia, frecce); durante lo scroll la poltrona orbita attraverso la parola: davanti a "ton" verso di noi, dietro a "do"; tre punti caldi con camera che si avvicina; il colore cola sul materiale; in uscita torna palla e cade |
| Idea | pouf immagine che scivola | il pouf rotola come una ruota tra le righe, poi si corica; tocco: salta e gira |
| Modelli | tre immagini | tre sedute 3D che girano mentre i fogli scorrono, trascinabili, ombra a terra sul foglio |
| Materiali | fogli CSS | la fodera si ritira lungo il tubo: velluto, ovatta, schiuma, telaio |
| Misure | disegno SVG che si corica | camera dalla pianta al tre quarti con quasi un giro intero; quattro quote 3D si disegnano, i numeri seguono i punti |
| Colori | immagini nei tondi | tre poltrone 3D che cadono nei tondi; il tocco fa saltare la poltrona e un tondo di colore ridipinge la pagina |
| Finale | immagine che cade | palla che cade, diventa poltrona, rimbalza tra "sied" e "iti"; trascina per girarla, tocca per farla ricadere |
| Tra le scene | blocchi | bordo tondo della sezione che arriva; titoli che si piegano con la velocità; cursore con stato "trascina" |

Riserva: senza WebGL, con `?nowebgl` o se i moduli non arrivano entro 6 s, restano le immagini e le scene della prima versione. Con `prefers-reduced-motion`: niente apertura animata né tende, pagina completa.

Crediti Higgsfield spesi in questa passata: **0** (nessuna immagine nuova, nessun 3D generato).

Limiti noti: il GLB generato non è stato provato (scelta dichiarata sopra); la fluidità reale non è misurabile nel container (GPU software); il divano è il modello più semplice dei tre; i punti caldi non hanno un equivalente nella riserva a immagini.
