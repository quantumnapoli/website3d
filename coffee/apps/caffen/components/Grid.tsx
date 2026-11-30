/** 13 linee sottilissime: la griglia a 12 colonne resa visibile (si "costruisce" allo scroll). */
export default function Grid({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <div className={`grid grid--${tone}`} data-grid aria-hidden="true">
      {Array.from({ length: 13 }, (_, i) => (
        <i key={i} style={{ left: `${(i / 12) * 100}%` }} />
      ))}
    </div>
  );
}
