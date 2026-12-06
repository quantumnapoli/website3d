/** Static plan of the instrument for browsers without WebGL: same geometry, drawn as lines. */
export function OctagonFallback({ className = 'xp__fallback' }: { className?: string }) {
  const segs = Array.from({ length: 8 }, (_, k) => {
    const a0 = (k * 45 - 22.5) * (Math.PI / 180), a1 = (k * 45 + 22.5) * (Math.PI / 180);
    const ri = 2.5 / Math.cos(Math.PI / 8), ro = 3.9 / Math.cos(Math.PI / 8);
    const p = (r: number, a: number) => `${(Math.sin(a) * r * 40).toFixed(1)},${(-Math.cos(a) * r * 40).toFixed(1)}`;
    return `${p(ri, a0 + 0.02)} ${p(ri, a1 - 0.02)} ${p(ro, a1 - 0.015)} ${p(ro, a0 + 0.015)}`;
  });
  return (
    <svg className={className} viewBox="-200 -200 400 400" aria-hidden>
      {segs.map((pts, i) => <polygon key={i} points={pts} fill="none" stroke="#F1F0EC" strokeWidth="1" strokeLinejoin="round" />)}
      {[2.15, 1.65, 1.15].map((r, i) => (
        <polygon key={r} fill="none" stroke="#A4A6AA" strokeOpacity={0.5 - i * 0.12} strokeWidth="0.8"
          points={Array.from({ length: 8 }, (_, k) => { const a = (k * 45 + 22.5 + (i % 2) * 22.5) * (Math.PI / 180); const R = (r / Math.cos(Math.PI / 8)) * 40; return `${(Math.sin(a) * R).toFixed(1)},${(-Math.cos(a) * R).toFixed(1)}`; }).join(' ')} />
      ))}
      <circle r="3" fill="#426CFF" />
    </svg>
  );
}
