"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

import Reveal from "@/components/Reveal";
import { MENU, formatPrice, slugify, type MenuItem } from "@/lib/menu";
import { SITE } from "@/lib/site";

const ALL = "tutti";

function Item({ item }: { item: MenuItem }) {
  return (
    <article className="group border-b border-white/10 py-6">
      <div className="flex items-baseline gap-3">
        <h4 className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-black leading-none text-white transition group-hover:text-brand-gold">
          {item.name}
        </h4>
        <span aria-hidden="true" className="mb-1 flex-1 border-b-2 border-dotted border-white/20" />
        <span className="shrink-0 font-display text-xl font-black tabular-nums text-brand-gold">
          {formatPrice(item.price)}
        </span>
      </div>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-white/60">
        {item.desc ?? "Ingredienti in arrivo: chiedi al banco."}
      </p>
    </article>
  );
}

export default function MenuSection() {
  const [selected, setSelected] = useState<string>(ALL);
  const groups = selected === ALL ? MENU : MENU.filter((g) => slugify(g.name) === selected);
  const total = MENU.reduce((n, g) => n + g.items.length, 0);

  return (
    <section id="menu" className="relative scroll-mt-[var(--site-header-offset)] bg-brand-black py-24 text-white md:py-32">
      <div className="absolute inset-0 grain opacity-10" />
      <div className="section-shell relative">
        <Reveal>
          <p className="font-label text-xs font-bold uppercase tracking-[0.34em] text-brand-gold">
            Il menu · {total} burger
          </p>
          <h2 className="mt-5 text-[clamp(3rem,8vw,7.5rem)] leading-[0.86]">
            Scegli
            <br />
            <span className="text-brand-gold">il tuo burger.</span>
          </h2>
        </Reveal>

        {/* filtri per carne: riga scorrevole su mobile */}
        <div className="no-scrollbar -mx-4 mt-10 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {[ALL, ...MENU.map((g) => slugify(g.name))].map((id) => {
            const label = id === ALL ? "Tutti" : MENU.find((g) => slugify(g.name) === id)!.name;
            const isActive = id === selected;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(id)}
                aria-pressed={isActive}
                className={`shrink-0 rounded-full border px-5 py-2.5 font-label text-[13px] font-semibold uppercase tracking-[0.16em] transition ${
                  isActive
                    ? "border-brand-gold bg-brand-gold/10 text-brand-gold"
                    : "border-white/12 text-white/60 hover:border-white/30 hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10 grid gap-14"
          >
            {groups.map((group) => (
              <div key={group.name}>
                <div className="border-b-2 border-brand-gold pb-3">
                  <h3 className="text-[clamp(2rem,4vw,3.4rem)] leading-none text-white">{group.name}</h3>
                </div>
                <div className="mt-2 grid gap-x-12 md:grid-cols-2">
                  {group.items.map((item) => (
                    <Item key={item.name} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>

        <div className="mt-12 flex flex-col gap-5 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm leading-relaxed text-white/45">
            Per allergie e intolleranze chiedi al personale. Prezzi e disponibilità possono variare: fa fede il menu
            del locale.
          </p>
          <a href={SITE.officialUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost shrink-0">
            Sito ufficiale
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}
