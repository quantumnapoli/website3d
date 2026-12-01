import { ScrollExperience } from '@/components/ScrollExperience';

export default function Page() {
  return (
    <main id="top">
      {/* testo completo per lettori di schermo e motori: la tipografia animata è decorativa */}
      <h1 className="sr-only">WILD HOP — Break the ordinary. Craft beer, est. 2026. Not just beer: crafted to explode, crafted for the bold.</h1>
      <ScrollExperience />
    </main>
  );
}
