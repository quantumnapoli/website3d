'use client';
import { useState } from 'react';
import type { Video } from '@/data/content';

/** Poster first (official thumbnail); the YouTube player loads only on request. */
export function VideoCard({ v }: { v: Video }) {
  const [play, setPlay] = useState(false);
  return (
    <article className="vcard">
      <div className="vcard__frame">
        {play ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <button onClick={() => setPlay(true)} aria-label={`Play: ${v.title}`} style={{ position: 'absolute', inset: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.image} alt="" width={1280} height={720} loading="lazy" />
            <span className="vcard__play" aria-hidden>▶</span>
          </button>
        )}
      </div>
      {v.tag && <span className="mono-s dim">{v.tag}</span>}
      <a className="vcard__title link" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">{v.title}</a>
    </article>
  );
}
