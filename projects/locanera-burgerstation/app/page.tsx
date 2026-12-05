import Contatti from "@/components/Contatti";
import HeroExplode from "@/components/HeroExplode";
import Manifesto from "@/components/Manifesto";
import MenuSection from "@/components/MenuSection";
import Reveal from "@/components/Reveal";
import SiteHeader from "@/components/SiteHeader";
import SmoothScroll from "@/components/SmoothScroll";
import { SITE } from "@/lib/site";

const tickerItems = [
  "burger station",
  "podolica",
  "pollo croccante",
  "maiale nero",
  "burger veg",
  "asporto & domicilio",
  "via cilea · vomero"
];

/** i modi per ordinare: tutti verificati sulle piattaforme e sulle schede pubbliche */
const ORDINA = [
  { n: "01", label: "Passa in via Cilea", text: `${SITE.address.street}, Vomero. Ordini al banco e lo porti via.`, href: SITE.mapsUrl, cta: "Indicazioni" },
  { n: "02", label: "Chiama", text: `${SITE.phone}: ordini al telefono e passi a ritirare.`, href: SITE.phoneHref, cta: "Chiama" },
  { n: "03", label: "Glovo", text: "Consegna a domicilio con Glovo.", href: SITE.delivery.glovo, cta: "Apri Glovo" },
  { n: "04", label: "Uber Eats", text: "Consegna a domicilio con Uber Eats.", href: SITE.delivery.ubereats, cta: "Apri Uber Eats" }
];

export default function Home() {
  return (
    <main className="[overflow-x:clip] bg-brand-black text-white">
      <SmoothScroll />
      <SiteHeader />

      <HeroExplode />

      <section aria-hidden="true" className="overflow-hidden border-y-2 border-brand-black bg-brand-black py-5">
        <div className="flex min-w-max gap-10 whitespace-nowrap font-display text-[clamp(2rem,4vw,3.4rem)] font-black text-brand-gold animate-marquee">
          {[...tickerItems, ...tickerItems].map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-10">
              {item}
              <span className="text-brand-orange">✦</span>
            </span>
          ))}
        </div>
      </section>

      <Manifesto />

      <MenuSection />

      {/* come ordinare: lista editoriale, niente card */}
      <section id="ordina" className="relative scroll-mt-[var(--site-header-offset)] overflow-hidden bg-brand-cream py-24 text-brand-black md:py-36">
        <div className="section-shell">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
            <Reveal>
              <p className="font-label text-xs font-bold uppercase tracking-[0.34em]">Ordina · asporto e domicilio</p>
              <h2 className="mt-5 font-display text-[clamp(3rem,7.4vw,7rem)] font-black leading-[0.88]">
                Al banco o{" "}
                <span className="relative inline-block">
                  a casa tua.
                  <span className="absolute inset-x-0 bottom-[0.06em] -z-10 h-[0.32em] bg-brand-gold" />
                </span>
              </h2>
            </Reveal>
            <div className="self-end">
              {ORDINA.map((o, i) => (
                <Reveal key={o.label} delay={i * 0.06}>
                  <a
                    href={o.href}
                    {...(o.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-6 border-t-2 border-brand-black py-6"
                  >
                    <span className="font-display text-[clamp(3rem,6vw,5rem)] font-black leading-none">{o.n}</span>
                    <span>
                      <span className="block font-display text-2xl font-black">{o.label}</span>
                      <span className="mt-1 block text-brand-black/65">{o.text}</span>
                    </span>
                    <span className="self-center whitespace-nowrap font-label text-xs font-bold uppercase tracking-[0.24em] transition group-hover:translate-x-1">
                      {o.cta} ↗
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Contatti />

      <footer className="relative overflow-hidden bg-brand-black pb-8 pt-16 text-white">
        <div className="section-shell">
          <p
            aria-hidden="true"
            className="select-none whitespace-nowrap font-display text-[clamp(3rem,12vw,12rem)] font-black leading-[0.8] text-transparent [-webkit-text-stroke:2px_#feda14]"
          >
            Burger Station
          </p>
          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 font-label text-xs font-semibold uppercase tracking-[0.24em] text-white/45 md:flex-row md:justify-between">
            <p>
              {SITE.fullName} · {SITE.address.street}, {SITE.address.cap} {SITE.address.city}
            </p>
            <a href={SITE.officialUrl} target="_blank" rel="noopener noreferrer" className="hover:text-brand-gold">
              ocaneraburgerstation.com ↗
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
