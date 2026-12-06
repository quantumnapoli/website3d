'use client';
import { COMPONENTS, type ArchParams } from '@/scene/architecture';
import { audio } from '@/audio/AudioEngine';

type Props = {
  params: ArchParams;
  onChange: (p: ArchParams) => void;
  compact?: boolean;
  idPrefix?: string;
};

/** The eight components. Each: on/off + intensity. Keyboard: Space toggles, arrows change intensity. */
export function StudioPanel({ params, onChange, compact, idPrefix = 'st' }: Props) {
  const set = (i: number, patch: { on?: boolean; level?: number }) => {
    const on = [...params.on];
    const level = [...params.level];
    if (patch.on !== undefined) { on[i] = patch.on; audio?.sfx.toggle(patch.on); }
    if (patch.level !== undefined) { level[i] = patch.level; on[i] = true; }
    onChange({ ...params, on, level });
  };

  return (
    <div className={`studio-panel${compact ? ' studio-panel--compact' : ''}`} role="group" aria-label="Sound architecture components">
      {COMPONENTS.map((c, i) => {
        const on = params.on[i];
        const id = `${idPrefix}-${c.id}`;
        return (
          <div key={c.id} className="comp" data-on={on}>
            <button className="comp__toggle" aria-pressed={on} onClick={() => set(i, { on: !on })} aria-describedby={`${id}-rule`}>
              <svg viewBox="0 0 20 20" aria-hidden className="comp__oct"><polygon points="7,1 13,1 19,7 19,13 13,19 7,19 1,13 1,7" /></svg>
              <span className="mono-s dim">{c.n}</span>
              <span className="comp__name">{c.name}</span>
            </button>
            <label className="sr-only" htmlFor={id}>{c.name} intensity</label>
            <input
              id={id}
              className="comp__range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={params.level[i]}
              disabled={!on}
              onChange={(e) => set(i, { level: parseFloat(e.target.value) })}
              style={{ ['--v' as string]: params.level[i] }}
            />
            {!compact && <p id={`${id}-rule`} className="comp__rule">{c.rule}</p>}
            {compact && <span id={`${id}-rule`} className="sr-only">{c.rule}</span>}
          </div>
        );
      })}
    </div>
  );
}
