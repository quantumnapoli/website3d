import { LAB, url } from '@/lib/content';

export default function ConceptNote() {
  return (
    <footer className="concept-note">
      <div className="cn-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.png" alt="BrasCafè" width={456} height={101} loading="lazy" />
        <p>Resi Bras S.r.l. · Via Carlo di Tocco 27, 80142 Napoli</p>
      </div>
      <p className="cn-text">
        Concept dimostrativo indipendente, non affiliato né approvato da BrasCafè / Resi Bras S.r.l. Marchi, loghi e fotografie di prodotto appartengono ai rispettivi titolari;
        video e immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo e rappresentano la filiera generale del caffè, non piantagioni o impianti dell’azienda.
        Le informazioni sull’azienda provengono dal sito ufficiale (rilevazione del 29/11/2026).
      </p>
      <p className="cn-links">
        <a href={url('/')} target="_blank" rel="noopener">Sito ufficiale brascafe.it ↗</a>
        <a href={LAB} rel="noopener">Coffee Cinematic Experience Lab ↗</a>
      </p>
    </footer>
  );
}
