'use client';

import { useState } from 'react';
import { ScrollExperience } from './ScrollExperience';
import { Sections } from './Sections';
import { SiteHeader } from './SiteHeader';

// Pagina del marchio: l'esperienza 3D in apertura, poi le sezioni del sito.
// Gli scatti di prodotto della gamma arrivano dalla scena 3D, generati una volta al caricamento.
export function Site() {
  const [shots, setShots] = useState<string[]>([]);
  return (
    <>
      <SiteHeader />
      <main id="top">
        {/* testo completo per lettori di schermo: la tipografia animata dell'esperienza è decorativa */}
        <h1 className="sr-only">
          Wild Hop Brewing Co. Meet the Core Four: Haze, a hazy IPA; Blaze, a blood orange sour; Pine, a West Coast
          pils; Dusk, an oatmeal stout. Break the ordinary. Crafted for the bold.
        </h1>
        <ScrollExperience onShots={setShots} />
        <Sections shots={shots} />
      </main>
    </>
  );
}
