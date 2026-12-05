# L'Oca Nera Burger Station — sito

Sito one-page di **L'Oca Nera Burger Station** (Via Francesco Cilea 119, 80127 Napoli, Vomero),
duplicato da `quantumnapoli/locanera` (L'Oca Nera Irish Pub) e dedicato solo a Burger Station.

## Prompt del committente

> Di oca nera via cilea Prendendo come riferimento Oca Nera, duplica il sito e dedicalo solo a Burger Station.

## Stack

Lo stesso del sito del pub: Next.js 14 (`output: "export"`, sito statico in `out/`), Tailwind CSS, framer-motion,
Lenis. Font self-hosted (Frank Ruhl Libre, Barlow, Barlow Condensed). Tolto three.js: serviva solo allo scaffale.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # genera out/ (deploy Netlify: vedi netlify.toml)
```

## Cosa cambia rispetto al sito del pub

| Sezione | Pub (originale) | Burger Station |
| --- | --- | --- |
| Hero + esplosione | panino Oca Nera, "Un pò d'Irlanda" | stesso panino e stessi fotogrammi, testi su Burger Station, asporto e domicilio |
| Manifesto | "Pub, Public House!" | Burger Station: Podolica, pollo, maiale nero, veg; foto dei burger |
| Scaffale 3D dei panini gourmet | sì | tolto (erano i panini del pub, senza foto dei burger di Burger Station) |
| Storia in 4 capitoli | sì | tolta (era la storia del pub) |
| Menu | menu completo del pub, cucina e drink | solo gli 11 burger del sito ufficiale di Burger Station, filtri per carne |
| Bancone (birre, whisky, gin) | sì | sostituito da "Ordina": banco, telefono, Glovo, Uber Eats |
| Galleria Instagram | foto del pub | tolta |
| Contatti | via Bernini 17, telefono e mail del pub | via Cilea 119, 081 1827 1898, Instagram @locanera_burgerstation |

## Fonti dei dati (dicembre 2026)

- Menu, prezzi, orari: sito ufficiale https://www.ocaneraburgerstation.com/ (letto tramite i risultati di ricerca:
  la rete della sessione non raggiungeva il sito).
- Indirizzo e telefono: Cylex, LocalShop24, Wanderlog, Restaurant Guru.
- Delivery: pagine Glovo e Uber Eats del locale.

## Da completare col locale

- **Ingredienti di Oca Nera e Pig**: sono in carta (12 €) ma la descrizione non era leggibile; nel menu compare
  "Ingredienti in arrivo".
- **Etichette dell'hero**: descrivono il panino Oca Nera del pub (bun al carbone, podolico, parmigiana…), che è quello
  delle foto e dei fotogrammi. Va confermato che a Burger Station sia lo stesso.
- **Orari**: le fonti non concordano (circa 12-15:30 e 18-01, domenica solo sera). Finché `SITE.orari` è `null`
  il sito scrive "Pranzo e cena. Chiamaci per gli orari di oggi."
- **Logo**: si usa il badge de L'Oca Nera ritagliato dalle foto del pub; serve il logo vettoriale di Burger Station.
- **Foto**: le 4 foto del manifesto vengono dal sito del pub; meglio sostituirle con foto dei burger di Burger Station.
- Indirizzo Netlify in `metadataBase` (`locanera-burgerstation.netlify.app`) è previsto, non ancora creato.
- La seconda sede di via Carducci 35 (Chiaia) è esclusa di proposito: il sito è solo per via Cilea.

## Verifica

Build `next build` senza errori; Playwright su desktop (1440×900) e iPhone 13: zero errori in console e zero 404,
screenshot controllati su tutto lo scroll.
