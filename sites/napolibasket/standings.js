// Classifiche — fonte: sito ufficiale, pagina "Classifica" (https://www.napolibasketball.com/classifica),
// letta il 2/12/2026. LBA Serie A aggiornata al 19 novembre 2026, 8ª giornata; EuroCup Gruppo C dopo l'8° turno.
// form: ultime 5 partite, la più recente a sinistra (V = vinta, P = persa).
export const LBA = {
  title: 'LBA Serie A',
  note: 'Aggiornata al 19 novembre 2026 · 8ª giornata',
  rows: [
    // pos, sigla, squadra, punti, giocate, vinte, perse, fatti, subiti, diff, media fatti, media subiti, forma
    [1, 'VIR', 'Virtus Bologna', 14, 8, 7, 1, 763, 677, '+86', '95,4', '84,6', 'VVPVV'],
    [2, 'NAP', 'Napoli Basketball', 14, 8, 7, 1, 746, 695, '+51', '93,2', '86,9', 'VVVVP'],
    [3, 'MIL', 'Armani Olimpia Milano', 12, 8, 6, 2, 719, 649, '+70', '89,9', '81,1', 'VVVPV'],
    [4, 'TVB', 'Nutribullet Treviso Basket', 12, 8, 6, 2, 726, 701, '+25', '90,8', '87,6', 'VPVVV'],
    [5, 'VEN', 'Umana Reyer Venezia', 10, 8, 5, 3, 703, 701, '+2', '87,9', '87,6', 'VVPPV'],
    [6, 'VAR', 'Openjobmetis Varese', 10, 8, 5, 3, 713, 697, '+16', '89,1', '87,1', 'VPVVP'],
    [7, 'MAX', 'Maxima Roma', 10, 8, 5, 3, 698, 674, '+24', '87,2', '84,2', 'PVVVV'],
    [8, 'TRI', 'Pallacanestro Trieste', 8, 8, 4, 4, 750, 709, '+41', '93,8', '88,6', 'PVVVV'],
    [9, 'UDI', 'APU Old Wild West Udine', 8, 8, 4, 4, 639, 645, '-6', '79,9', '80,6', 'PVVPP'],
    [10, 'VER', 'Tezenis Verona', 8, 8, 4, 4, 708, 726, '-18', '88,5', '90,8', 'VPPPV'],
    [11, 'TRE', 'Dolomiti Energia Trentino', 6, 8, 3, 5, 638, 673, '-35', '79,8', '84,1', 'PPPPV'],
    [12, 'TOR', 'Bertram Derthona Tortona', 6, 8, 3, 5, 692, 729, '-37', '86,5', '91,1', 'VVPPP'],
    [13, 'BCR', 'BC Roma', 4, 8, 2, 6, 789, 784, '+5', '98,6', '98,0', 'PPVPP'],
    [14, 'REG', 'UNA Hotels Reggio Emilia', 4, 8, 2, 6, 656, 685, '-29', '82,0', '85,6', 'PPPVP'],
    [15, 'SCA', 'Longobardi Scafati Basket', 2, 8, 1, 7, 652, 735, '-83', '81,5', '91,9', 'PPPVP'],
    [16, 'CAN', 'Acqua S.Bernardo Cantù', 0, 8, 0, 8, 630, 742, '-112', '78,8', '92,8', 'PPPPP'],
  ],
  legend: [['po', 'Playoff, quarti di finale'], ['rel', 'Retrocessione']],
  foot: 'A parità di punti a fine stagione decidono gli scontri diretti.',
};

export const EURO = {
  title: 'EuroCup · Gruppo C',
  note: 'EuroCup 2026/27, Gruppo C · dopo l’8° turno',
  rows: [
    // pos, sigla, squadra, giocate, vinte, perse, % vittorie, forma
    [1, 'TOF', 'Tofas', 8, 7, 1, '87,5', 'VVVVP'],
    [2, 'NAP', 'Napoli Basketball', 8, 7, 1, '87,5', 'PVVVV'],
    [3, 'BUD', 'Buducnost Voli Podgorica', 8, 5, 3, '62,5', 'VVVPV'],
    [4, 'NIN', 'Niners Chemnitz', 8, 4, 4, '50,0', 'PPPVV'],
    [5, 'BOU', 'Bourg-en-Bresse', 8, 3, 5, '37,5', 'VPVPV'],
    [6, 'TRE', 'Trento', 8, 3, 5, '37,5', 'VPPVP'],
    [7, 'NEP', 'Neptunas Klaipeda', 8, 2, 6, '25,0', 'PVPPP'],
    [8, 'WRO', 'WKS Slask Wroclaw', 8, 1, 7, '12,5', 'PPPPP'],
  ],
};
