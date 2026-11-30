import Experience from '@/components/Experience';
import Hero from '@/components/Hero';
import Manifesto from '@/components/Manifesto';
import Fondamenta from '@/components/Fondamenta';
import Materia from '@/components/Materia';
import Pianta from '@/components/Pianta';
import Catalogo from '@/components/Catalogo';
import { Qualita, Mondo, Cantiere } from '@/components/Brand';
import Finale from '@/components/Finale';

export default function Page() {
  return (
    <Experience>
      <main id="main">
        <Hero />
        <Manifesto />
        <Fondamenta />
        <Materia />
        <Pianta />
        <Catalogo />
        <Qualita />
        <Mondo />
        <Cantiere />
        <Finale />
      </main>
    </Experience>
  );
}
