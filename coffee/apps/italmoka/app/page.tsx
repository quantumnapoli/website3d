import Nav from '@/components/Nav';
import Hero from '@/components/Hero';
import Legna from '@/components/Legna';
import Storia from '@/components/Storia';
import Tostatura from '@/components/Tostatura';
import Miscele from '@/components/Miscele';
import Contatti from '@/components/Contatti';
import Finale from '@/components/Finale';
import Refresh from '@/components/Refresh';
import Reveals from '@/components/Reveals';
import { LAB, OFFICIAL } from '@/content/data';

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Legna />
        <Storia />
        <Tostatura />
        <Miscele />
        <Contatti />
        <Finale />
      </main>
      <footer className="concept-note">
        <p>
          Concept dimostrativo indipendente, non affiliato né approvato da Italmoka S.r.l. Marchi, loghi e fotografie di prodotto appartengono
          ai rispettivi titolari; video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo. Il logo ufficiale e il
          packaging non erano verificabili da fonti accessibili: il nome è composto in tipografia e il catalogo mostra solo i formati
          documentati, senza confezioni.
        </p>
        <p className="concept-note__links">
          <a href={OFFICIAL} target="_blank" rel="noopener">
            Sito ufficiale italmoka.com ↗
          </a>
          <a href={LAB}>← Coffee Cinematic Experience Lab</a>
        </p>
      </footer>
      <Reveals />
      <Refresh />
    </>
  );
}
