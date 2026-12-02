// Rosa Napoli Basket 2026/27 — fonte: sito ufficiale, pagina "Men's Roster"
// (https://www.napolibasketball.com/en/roster-maschile), verificata il 2/12/2026. Capitano: Wikipedia.
// photo: scatto ufficiale scontornato; action: posa col pallone (mostrata sulla card attiva).
const P = (n, first, last, role, nat, slug) => ({
  n, first, last, role, nat, photo: `media/players/${slug}.webp`, action: `media/players/${slug}-2.webp`,
});
// page: scheda completa del giocatore (per ora solo Spissu)
export const PLAYERS = [
  { ...P(0, 'Marco', 'Spissu', 'Playmaker', 'Italia', 'spissu'), page: 'spissu.html' },
  P(1, 'Zac', 'Seljaas', 'Ala', 'Stati Uniti', 'seljaas'),
  P(3, 'Jeff', 'Dowtin Jr.', 'Playmaker', 'Stati Uniti', 'dowtin'),
  P(10, 'Leonardo', 'Faggian', 'Ala', 'Italia', 'faggian'),
  P(11, 'John', 'Petrucelli', 'Guardia', 'Italia', 'petrucelli'),
  P(12, 'Assane', 'Sankare', 'Centro', 'Italia', 'sankare'),
  P(14, 'Jack', 'White', 'Ala', 'Australia', 'white'),
  P(22, 'Markel', 'Brown', 'Ala', 'Stati Uniti', 'brown'),
  P(23, 'Andrej', 'Jakimovski', 'Ala', 'Italia', 'jakimovski'),
  P(25, 'Kaleb', 'Tarczewski', 'Centro', 'Stati Uniti', 'tarczewski'),
  P(30, 'Guglielmo', 'Caruso', 'Centro · capitano', 'Italia', 'caruso'),
  P(35, 'Leonardo', 'Totè', 'Centro', 'Italia', 'tote'),
  P(37, "Jahmi'us", 'Ramsey', 'Guardia', 'Stati Uniti', 'ramsey'),
];
