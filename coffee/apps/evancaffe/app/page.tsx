import ControlPanel from '@/components/ControlPanel';
import Hero from '@/components/Hero';
import Azienda from '@/components/Azienda';
import Anatomia from '@/components/Anatomia';
import Formati from '@/components/Formati';
import Catalogo from '@/components/Catalogo';
import Processo from '@/components/Processo';
import { Aziende, Negozi } from '@/components/Commerciale';
import Finale from '@/components/Finale';

export default function Page() {
  return (
    <>
      <ControlPanel />
      <main id="main">
        <Hero />
        <Azienda />
        <Anatomia />
        <Formati />
        <Catalogo />
        <Processo />
        <Aziende />
        <Negozi />
        <Finale />
      </main>
      <footer className="concept-note">
        <div className="cn-text">
          <p><strong>Concept dimostrativo indipendente</strong>, non affiliato né approvato da Evan Caffè di Scalini Mario &amp; c. S.a.s. Marchi, loghi e fotografie di prodotto appartengono ai rispettivi titolari; video e immagini CGI (la torrefattrice, l’esploso tecnico, lo sfondo finale) sono generati con intelligenza artificiale a scopo dimostrativo e non rappresentano l’impianto dell’azienda.</p>
          <p>Contenuti, prodotti, prezzi, orari e contatti provengono dal sito ufficiale e possono cambiare: fa fede evancaffe.it.</p>
        </div>
        <div className="cn-links">
          <a href="https://www.evancaffe.it/" target="_blank" rel="noopener">Sito ufficiale · evancaffe.it ↗</a>
          <a href="https://www.evancaffe.it/contatti.asp" target="_blank" rel="noopener">Contatti ufficiali ↗</a>
          <a href="https://coffee-cinematic-lab.netlify.app" target="_blank" rel="noopener">Coffee Cinematic Experience Lab ↗</a>
        </div>
        <p className="legal">Progetto 06 · The Coffee Machine · Nespresso®, Lavazza®, A Modo Mio®, Espresso Point®, Nescafé® Dolce Gusto® sono marchi dei rispettivi titolari, citati solo per indicare la compatibilità.</p>
      </footer>
    </>
  );
}
