'use client';
import { Suspense, useEffect } from 'react';
import { initMotion, ScrollTrigger, gsap } from '@lab/kit/motion';
import Chrome from './Chrome';
import Hero from './Hero';
import Logbook from './Logbook';
import Roastery from './Roastery';
import Cargo from './Cargo';
import Trade from './Trade';
import Landing, { Footer } from './Landing';

gsap.registerPlugin(ScrollTrigger);

export default function Experience() {
  useEffect(() => {
    // i componenti figli hanno già creato i loro trigger (gli effetti dei figli girano prima):
    // qui attiviamo Lenis e ricalcoliamo dopo il caricamento dei font.
    initMotion();
    // niente ricalcolo automatico al 'load' (che arriva dopo i 150+ fotogrammi della sequenza): tutte le immagini
    // hanno dimensioni esplicite, quindi il layout non cambia e si evita un long task tardivo.
    ScrollTrigger.config({ ignoreMobileResize: true, autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
    document.documentElement.classList.add('js');
    // un solo ricalcolo, e solo se i font non erano già pronti (le immagini hanno dimensioni esplicite)
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => ScrollTrigger.refresh());
  }, []);

  return (
    <>
      <a className="skip" href="#contenuto">Salta al contenuto</a>
      <Chrome />
      <main id="contenuto">
        <Hero />
        {/* confini Suspense: le sezioni sotto la piega si idratano in task separati */}
        <Suspense fallback={null}><Logbook /></Suspense>
        <Suspense fallback={null}><Roastery /></Suspense>
        <Suspense fallback={null}><Cargo /></Suspense>
        <Suspense fallback={null}><Trade /></Suspense>
        <Suspense fallback={null}><Landing /></Suspense>
      </main>
      <Suspense fallback={null}><Footer /></Suspense>
    </>
  );
}
