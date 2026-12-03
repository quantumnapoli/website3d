// Contenuti della pagina "Il libro". UNICA fonte dei testi: index.html e la scena 3D leggono da qui.
// Tutto ciò che è tra [parentesi quadre] è un SEGNAPOSTO da sostituire con i dati reali
// della pagina https://luigisciolti.it/il-libro/ (titolo, sinossi, estratto, link d'acquisto…).
// Regola della repo: nessun dato inventato. Finché un campo non è verificato resta un segnaposto.

export const CONTENT = {
  author: 'Luigi Sciolti',
  title: '[Titolo del libro]',
  subtitle: '[Sottotitolo o genere]',
  // Immagine di copertina reale (es. 'media/cover.webp'). Con null la copertina 3D è tipografica.
  coverImage: null,
  // Colori della copertina 3D tipografica
  cover: { bg: '#7d2318', fg: '#f3e9d8' },

  hero: {
    kicker: 'Il libro',
    lead: '[Una riga che presenta il libro: il tono, la promessa, la domanda da cui nasce.]',
  },

  // Sinossi divisa in 4 respiri: uno per ogni pagina che si sfoglia
  synopsis: [
    { label: 'L’inizio', text: '[Primo paragrafo della sinossi: dove siamo, chi incontriamo.]' },
    { label: 'Il nodo', text: '[Secondo paragrafo: il conflitto, la domanda che regge il racconto.]' },
    { label: 'Il viaggio', text: '[Terzo paragrafo: cosa cambia, cosa si rischia.]' },
    { label: 'La soglia', text: '[Quarto paragrafo: senza svelare il finale, perché leggerlo.]' },
  ],

  // Estratto o citazione dal libro (testo fedele all'originale)
  excerpt: {
    text: '[Qui va una frase tratta dal libro, riportata fedelmente: è la voce del testo che resta addosso a chi legge.]',
    source: '[Capitolo / pagina]',
  },

  author_bio: {
    title: 'L’autore',
    text: '[Breve biografia di Luigi Sciolti, come riportata sul sito ufficiale.]',
    image: null, // es. 'media/autore.webp'
  },

  // Schede del libro: solo dati verificati (editore, pagine, ISBN, anno). Le voci con valore vuoto non vengono mostrate.
  facts: [
    { k: 'Editore', v: '[Editore]' },
    { k: 'Pagine', v: '[n.]' },
    { k: 'ISBN', v: '[ISBN]' },
    { k: 'Anno', v: '[Anno]' },
  ],

  // Call to action: link reali d'acquisto. Il primo è il principale.
  links: [
    { label: 'Acquista il libro', href: 'https://luigisciolti.it/il-libro/' },
    { label: 'Sito dell’autore', href: 'https://luigisciolti.it/' },
  ],

  official: 'https://luigisciolti.it/',
};
