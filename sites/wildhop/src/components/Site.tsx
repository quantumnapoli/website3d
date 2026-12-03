'use client';

import { useCallback, useState } from 'react';
import { ProductSheet } from './ProductSheet';
import { ScrollExperience } from './ScrollExperience';
import { Sections } from './Sections';
import { SiteHeader } from './SiteHeader';

// Pagina del marchio: l'esperienza 3D in apertura, poi le sezioni del sito.
// Gli scatti di prodotto della gamma arrivano dalla scena 3D, generati una volta al caricamento.
// La scheda prodotto sta fuori dalla pagina: quando si apre, tutto ciò che è in #page diventa inerte.
export function Site() {
  const [shots, setShots] = useState<string[]>([]);
  const [stage, setStage] = useState({ ready: false, webgl: true });
  const [covered, setCovered] = useState(false);
  const onStage = useCallback((webgl: boolean) => setStage({ ready: true, webgl }), []);
  return (
    <>
      <div id="page">
        <SiteHeader />
        <main id="top">
          {/* testo completo per lettori di schermo: la tipografia animata dell'esperienza è decorativa */}
          <h1 className="sr-only">
            Wild Hop Brewing Co. Meet the Core Four: Haze, a hazy IPA; Blaze, a blood orange sour; Pine, a West Coast
            pils; Dusk, an oatmeal stout. Break the ordinary. Crafted for the bold.
          </h1>
          <ScrollExperience onShots={setShots} onStage={onStage} paused={covered} />
          <Sections shots={shots} ready={stage.ready} webgl={stage.webgl} covered={covered} />
        </main>
      </div>
      <ProductSheet ready={stage.ready} webgl={stage.webgl} onCover={setCovered} />
    </>
  );
}
