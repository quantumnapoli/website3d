import Nav from '@/components/Nav';
import Hero from '@/components/Hero';
import DualPath from '@/components/DualPath';
import Origins from '@/components/Origins';
import Factory from '@/components/Factory';
import Catalog from '@/components/Catalog';
import Business from '@/components/Business';
import PrivateLabel from '@/components/PrivateLabel';
import Finale from '@/components/Finale';
import ConceptNote from '@/components/ConceptNote';

export default function Page() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <DualPath />
        <Origins />
        <Factory />
        <Catalog />
        <Business />
        <PrivateLabel />
        <Finale />
      </main>
      <ConceptNote />
    </>
  );
}
