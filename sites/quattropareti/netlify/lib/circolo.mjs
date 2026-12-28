// Impostazioni del circolo: è il solo file da cambiare per adattare la prenotazione a un altro club.
export const CIRCOLO = {
  campi: [1, 2, 3],
  orari: ['08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00', '21:30'],
  durata: 90, // minuti
  giorni: 7, // quanti giorni si possono prenotare, oggi compreso
  fuso: 'Europe/Rome',
  esempi: true, // giocatori dimostrativi in calendario: mettere false quando il circolo apre davvero
  massimoPartite: 6, // partite che una persona può tenere aperte nella settimana
};
