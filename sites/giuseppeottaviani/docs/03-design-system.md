# 03 — Design system

## Colore
| Token | Valore | Ruolo |
|---|---|---|
| `--obsidian` | #08090B | fondo, vuoto, notte |
| `--carbon` | #191B1E | superfici, pannelli, metallo scuro |
| `--titanium` | #A4A6AA | testo secondario, filetti, metallo |
| `--porcelain` | #F1F0EC | testo, luce architettonica |
| `--electric` | #426CFF | **solo** stati attivi, il «punto vivo» della scena, il cursore della progressione. Mai superfici, mai sfumature. |
| `--signal` | #E8362A | **solo** nel capitolo/pagina OTTAGON, preso dalle copertine ufficiali OTTAGON. Mai fuori da OTTAGON. |

Luce della scena: bianca (5600 K), una key light architettonica alta a sinistra, una rim fredda, ombre morbide. Il blu compare in 1-2 punti alla volta.

## Caratteri
- **Space Grotesk** (variabile) — display. Peso 400-500, tracking −0.04em sopra 64 px.
- **Manrope** (variabile) — testo e navigazione, 15-17 px, interlinea 1.55.
- **IBM Plex Mono** 400/500 — numerazioni, coordinate, metadati, 11-12 px, maiuscolo, tracking +0.08em.
- Il logo non si ricostruisce con questi caratteri.

Scala (clamp): display `clamp(64px, 9.6vw, 160px)` · h2 `clamp(40px, 5.6vw, 96px)` · h3 `clamp(24px, 2.4vw, 36px)` · lead 20/28 · body 16/25 · mono 11.

## Griglia
12 colonne desktop (margine 72 px, gutter 24), 8 tablet (margine 40), 4 mobile (margine 20). Le colonne sono visibili come linee sottilissime nella hero (1 px, Titanium 6%) e scompaiono scorrendo.

## Elementi
- **Filetto**: 1 px Titanium 24%. Terminali arrotondati dove è una linea grafica (come il logo).
- **Numero di capitolo**: mono, `01 / 08`, sempre in alto a sinistra della sezione.
- **Coordinate**: mono, in coda ai titoli (`45.000°`, `R 4.20`) — dati reali della geometria, non decorazione.
- **Pulsanti**: rettangolo senza raggio, 1 px Porcelain; hover: riempimento che sale dal basso come un fader. Primario: testo con freccia, sottolineatura che si traccia.
- **Maschere fotografiche**: ottagono regolare (clip-path con 8 vertici a 22.5° di fase). Le foto non sono mai in card arrotondate.

## Vietato (dal brief, applicato)
Glassmorphism, viola, card arrotondate, neon, glitch, equalizzatori decorativi, particelle decorative, rotazioni continue automatiche.
