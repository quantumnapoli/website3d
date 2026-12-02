# Malfy Gin — La gamma (hero)

## Prompt del progetto

> riesci a creare una hero di un sito web uguale a questa del video?

(riferimento: video `meridian-runway-card-v1.mp4`, hero e-commerce moda "Wear the edit." con carosello di look,
zoom sul look, pin numerati e pannello "In this look")

> vedi se riesci acon queste

(materiali: 4 foto scontornate Malfy Gin, bottiglia + calice: Gin Rosa, Originale, Con Arancia, Con Limone)

## Dati del progetto

- **Brand**: Malfy Gin
- **Settore** (`sector`): `spirits`
- **Pubblicazione**: https://malfy-gin-3d-concept.netlify.app (Netlify `malfy-gin-3d-concept`)
- **Sito ufficiale**: da verificare (dal container il sito non era raggiungibile)
- **Ambito attuale**: solo la hero. Il resto del sito (capitoli, video Higgsfield, 3D) non è ancora fatto.
- **Materiali forniti**: `media/gin-*.webp` (PNG/WebP con trasparenza, 1451×2000; Con Limone 743×1024)
- **Informazioni verificate**: solo quanto leggibile sulle etichette delle foto: nomi (Gin Rosa / Pink Grapefruit,
  Originale, Con Arancia / Blood Orange, Con Limone), 70 cl, 41% vol, "G.Q.D.I." e "Gin di qualità dall'Italia".
  Garnish descritti per come si vedono nelle foto. Nessun prezzo, premio o slogan inventato.

## Concept

- **Idea portante**: la struttura della hero del video portata sul gin: la gamma come una sfilata di bottiglie.
- **Tre livelli di inquadratura**: gamma (5 bottiglie, la centrale a fuoco, le laterali sfocate) → focus
  (bottiglia + calice, con 3 punti) → dettaglio (zoom sul punto: bottiglia, garnish, calice).
- **Pannello "In questo serve"**: le 3 schede sono sincronizzate con i punti; un tocco sulla scheda zooma sul punto.
  Al cambio di gin il pannello sfuma (blur) e si ricompone.
- **Carosello**: 4 gin, autoplay 6,5 s con barra di avanzamento, pausa, frecce, swipe su touch, tastiera (← → Invio Esc).
  Con `prefers-reduced-motion` l'autoplay parte in pausa e gli zoom sono istantanei.
- **Palette e font**: mare profondo (#0e2b3a → #c9d8dc) con alone del colore del gin; carta #eef1f3 (grigio freddo, come il pannello del video), inchiostro #12212b.
  Archivo (titoli larghezza 85%, peso 850) e IBM Plex Mono per gli overlay tecnici.
- **Call to action**: nessun link esterno (sito ufficiale non verificato). Il pulsante "Esplora il serve" apre il focus.

## Checklist

- [x] Desktop 1440×900 e mobile (iPhone 13): gamma, cambio gin, focus, dettaglio, scheda → dettaglio
- [x] Console senza errori
- [ ] Link al sito ufficiale verificato
- [ ] Resto del sito (video MAGI-2 in piano sequenza, 3D) secondo `docs/PROMPT-BASE.md`
