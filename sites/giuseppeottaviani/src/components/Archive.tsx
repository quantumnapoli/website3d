'use client';
import { useMemo, useState } from 'react';
import { ARCHIVE } from '@/data/content';

/** Archive view: every release announced in the official news (2013–2025), searchable. Accessible, no horizontal scroll. */
export function Archive() {
  const years = useMemo(() => [...new Set(ARCHIVE.map((a) => a.year))].sort((a, b) => b - a), []);
  const [year, setYear] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const list = ARCHIVE.filter((a) => (year ? a.year === year : true) && (q ? (a.title + ' ' + (a.label ?? '')).toLowerCase().includes(q.toLowerCase()) : true));
  return (
    <div>
      <div className="archive__tools">
        <label className="sr-only" htmlFor="arch-q">Search the archive</label>
        <input id="arch-q" placeholder="Search title, artist, label" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="chip" aria-pressed={year === null} onClick={() => setYear(null)}>All</button>
        {years.map((y) => <button key={y} className="chip" aria-pressed={year === y} onClick={() => setYear(y)}>{y}</button>)}
      </div>
      <p className="mono-s dim" aria-live="polite" style={{ marginBottom: 12 }}>{list.length} releases</p>
      <div className="rows">
        {list.map((a) => (
          <div key={a.source} className="arow">
            <span className="mono-s dim">{new Date(a.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
            <span className="arow__title">{a.title}</span>
            <span className="small dim">{a.label ?? '—'}</span>
            <span className="mono-s">
              {a.link ? <a className="link" href={a.link} target="_blank" rel="noreferrer">Listen ↗</a> : <a className="link dim" href={a.source} target="_blank" rel="noreferrer">News ↗</a>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
