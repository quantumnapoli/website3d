import { Suspense } from 'react';
import Chrome from '@/components/Chrome';
import Hero from '@/components/Hero';
import Manifesto from '@/components/Manifesto';
import Maestri from '@/components/Maestri';
import Materia from '@/components/Materia';
import Collezione from '@/components/Collezione';
import Family from '@/components/Family';
import Visita from '@/components/Visita';
import Uscita from '@/components/Uscita';
import { OFFICIAL, LAB } from '@/lib/data';

export default function Page() {
  return (
    <>
      <a className="skip" href="#manifesto">Salta all’introduzione</a>
      <Chrome />
      <main id="main">
        <Hero />
        <Suspense fallback={null}><Manifesto /></Suspense>
        <Suspense fallback={null}><Maestri /></Suspense>
        <Suspense fallback={null}><Materia /></Suspense>
        <Suspense fallback={null}><Collezione /></Suspense>
        <Suspense fallback={null}><Family /></Suspense>
        <Suspense fallback={null}><Visita /></Suspense>
        <Suspense fallback={null}><Uscita /></Suspense>
      </main>
      <footer className="concept-note">
        <div className="wrap">
          <p>
            Concept dimostrativo indipendente, non affiliato né approvato da Caffè OPERA (FRABAR SRL). Marchi, loghi e fotografie di
            prodotto appartengono ai rispettivi titolari; video e immagini CGI (la scultura liquida, il corridoio, la spirale di chicchi,
            la tazzina) sono generati con intelligenza artificiale a scopo dimostrativo e non ritraggono impianti, luoghi o persone dell’azienda.
          </p>
          <nav aria-label="Collegamenti esterni">
            <a href={OFFICIAL} target="_blank" rel="noopener">Sito ufficiale caffeopera.com ↗</a>
            <a href={LAB}>Coffee Cinematic Experience Lab · portfolio</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
