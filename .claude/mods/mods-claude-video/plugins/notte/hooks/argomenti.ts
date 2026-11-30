// ---------- lettura del comando ----------

export type Richiesta = { goal: string; stop: string; weekCap: number; fiveCap: number }

const QUOTE = /"([^"]+)"|«([^»]+)»|“([^”]+)”/
const num = (s: string | undefined) => Number((s ?? '').replace(',', '.'))

// Legge sia la forma corta (settimana 15% 5ore 80%) sia una frase normale
// ("al massimo il 5% del limite settimanale e l'80% delle sessioni di 5 ore").
export function leggiArgomenti(args: string): Richiesta | string {
  const quoted = [...args.matchAll(new RegExp(QUOTE, 'g'))].map(m => (m[1] ?? m[2] ?? m[3] ?? '').trim())
  const stopIdx = args.search(/\bstop\s*["«“]/i)
  let goal = quoted[0] ?? ''
  let stop = ''
  if (stopIdx >= 0) {
    const m = args.slice(stopIdx).match(QUOTE)
    stop = m ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : ''
    if (goal === stop) goal = ''
  }
  if (!goal) {
    // Senza virgolette: l'obiettivo sono le frasi che non parlano di percentuali.
    const testo = stopIdx >= 0 ? args.slice(0, stopIdx) : args
    goal = testo.split(/(?<=[.!?])\s+/).filter(f => !/%/.test(f)).join(' ').trim()
  }
  if (!goal) return 'Scrivi cosa deve fare Claude: /notte "scrivi i test che mancano" settimana 15% 5ore 80%'
  // Un obiettivo vero ha almeno due parole con delle lettere. Un codice o un
  // numero da solo (il 21/11 e' arrivato «2e76») farebbe girare Claude a vuoto.
  const parole = goal.split(/\s+/).filter(w => /\p{L}{2,}/u.test(w))
  if (parole.length < 2) return `Non capisco l'obiettivo («${goal}»). Scrivi cosa deve fare Claude: /notte "scrivi i test che mancano" settimana 15% 5ore 80%`
  const week = args.match(/settiman[ae]\s*(\d+(?:[.,]\d+)?)\s*%?/i) ?? args.match(/(\d+(?:[.,]\d+)?)\s*%[^%]{0,60}?settiman/i)
  const five = args.match(/(?:5\s*ore|cinque\s*ore)\s*(\d+(?:[.,]\d+)?)\s*%?/i) ?? args.match(/(\d+(?:[.,]\d+)?)\s*%[^%]{0,60}?(?:5|cinque)\s*ore/i)
  const weekCap = week ? num(week[1]) : 15
  const fiveCap = five ? num(five[1]) : 80
  if (!(weekCap > 0 && weekCap <= 100)) return 'La quota della settimana va da 1 a 100.'
  if (!(fiveCap > 0 && fiveCap <= 100)) return 'Il tetto delle 5 ore va da 1 a 100.'
  return { goal, stop, weekCap, fiveCap }
}
