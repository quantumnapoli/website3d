import { ScrollExperience } from '@/components/ScrollExperience';

export default function Page() {
  return (
    <main id="top">
      {/* testo completo per lettori di schermo: la tipografia animata è decorativa */}
      <h1 className="sr-only">
        WILD HOP — Meet the Core Four: Haze, a hazy IPA; Blaze, a blood orange sour; Pine, a West Coast pils; Dusk, an
        oatmeal stout. Break the ordinary. Crafted for the bold.
      </h1>
      <ScrollExperience />
    </main>
  );
}
