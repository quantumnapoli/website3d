# 06 — Storyboard degli otto capitoli

Un solo oggetto, uno stato per capitolo. Lo scroll interpola fra stati consecutivi (vedi `src/scene/states.ts`).

| # | Capitolo | Stato dell'oggetto (FINE capitolo) | Camera | HTML |
|---|---|---|---|---|
| 00 | Hero | assemblato, orizzontale, LED 60% | 3/4 alta, dist 11 | titolo, CTA |
| 01 | THE ORIGIN | segmenti ritirati sotto il piano (assembly 0); al centro **una frequenza**: una sinusoide si divide in **8 direzioni** a 45° | frontale bassa | «A frequency becomes a line. The line becomes eight.» |
| 02 | THE INSTRUMENT | le 8 direzioni diventano gli 8 segmenti-tastiera che si **assemblano** (assembly 1) | da frontale a **zenitale** (vista dall'alto) | racconto + foto in maschera ottagonale |
| 03 | THE PORTAL | rotazione di **90° su X**: lo strumento diventa portale verticale | la camera **attraversa** l'apertura (z da 12 a −6) | tipografia che arretra in prospettiva |
| 04 | THE MUSIC | oltre il portale: **architettura**, una galleria di anelli ottagonali in profondità, uno per uscita | avanza lungo l'asse | galleria orizzontale delle uscite + archivio |
| 05 | THE PERFORMANCE | l'oggetto torna orizzontale, si allarga alle **proporzioni del palco** (raggio ×1.35, piano rialzato) | altezza d'occhio del pubblico, stessa focale della foto | **match-cut** con la foto ufficiale di Dreamstate Europe 2025 |
| 06 | THE CREATION | lo Studio: le 8 componenti modificano l'architettura dal vivo | 3/4, orbitabile | 8 controlli funzionanti |
| 07 | THE WORLD | i segmenti si **aprono a petalo** fino al piano: diventano una mappa ottagonale con le città | zenitale alta | tour: elenco editoriale |
| 08 | THE INFINITY | tutto **collassa** al centro e torna la frequenza del capitolo 01 | frontale bassa (come 01) | contatti, booking, «Back to the origin» |

Lo scroll è reversibile: ogni stato è funzione pura della progressione.
