'use client';
// Spie "aperto ora" e tabelle orari (ora di Roma) per i punti vendita.
import { useEffect, useState } from 'react';

type Slot = [number, number][]; // minuti dall'inizio del giorno
type Week = Record<number, Slot>; // 0 = domenica
const hm = (h: number, m = 0) => h * 60 + m;

export const TORREFAZIONE: Week = { 1: [[hm(8, 30), hm(12, 30)]], 2: [[hm(8, 30), hm(12, 30)]], 3: [[hm(8, 30), hm(12, 30)]], 4: [[hm(8, 30), hm(12, 30)]], 5: [[hm(8, 30), hm(12, 30)]] };
export const BUTEGA: Week = {
  1: [[hm(9, 30), hm(13, 30)], [hm(16), hm(19)]],
  2: [[hm(9, 30), hm(13, 30)], [hm(16), hm(19)]],
  3: [[hm(9, 30), hm(13, 30)], [hm(16), hm(19)]],
  4: [[hm(16), hm(19)]],
  5: [[hm(9, 30), hm(13, 30)], [hm(16), hm(19)]],
  6: [[hm(9), hm(13)]],
};
const DAYS = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

function romeNow() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const wd = parts.find((p) => p.type === 'weekday')!.value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
  const min = Number(parts.find((p) => p.type === 'hour')!.value) * 60 + Number(parts.find((p) => p.type === 'minute')!.value);
  return { day, min };
}

export function Status({ week }: { week: Week }) {
  const [st, setSt] = useState<{ open: boolean | null; day: number }>({ open: null, day: -1 });
  useEffect(() => {
    const tick = () => { const { day, min } = romeNow(); setSt({ open: (week[day] || []).some(([a, b]) => min >= a && min < b), day }); };
    tick();
    const id = window.setInterval(tick, 60000);
    return () => window.clearInterval(id);
  }, [week]);
  return (
    <span className="st-status" data-open={st.open === null ? undefined : String(st.open)}>
      <span className="lamp" aria-hidden="true" />
      {st.open === null ? 'Orari' : st.open ? 'Aperto ora' : 'Chiuso ora'}
      <span className="sr-only"> (ora di Roma, secondo gli orari pubblicati)</span>
    </span>
  );
}

export function Hours({ week }: { week: Week }) {
  const [today, setToday] = useState(-1);
  useEffect(() => setToday(romeNow().day), []);
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <table className="hours">
      <caption className="sr-only">Orari di apertura</caption>
      <tbody>
        {order.map((d) => (
          <tr key={d} data-today={d === today ? 'true' : undefined}>
            <th scope="row">{DAYS[d]}</th>
            <td>{week[d] ? week[d].map(([a, b]) => `${fmt(a)}–${fmt(b)}`).join(' · ') : 'chiuso'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

