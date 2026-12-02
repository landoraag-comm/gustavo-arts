"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Star } from "lucide-react";
import { site } from "@/config/site";
import { CharReveal } from "../fx";
import { Eyebrow, Reveal } from "../ui";

const G = site.google;

function Stars({ className }: { className?: string }) {
  return (
    <span className={`flex gap-0.5 ${className ?? ""}`} aria-label="5 estrelas">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
      ))}
    </span>
  );
}

function Card({ r }: { r: (typeof G.reviews)[number] }) {
  return (
    <figure className="flex w-[78vw] max-w-[22rem] shrink-0 flex-col justify-between rounded-3xl border border-line bg-coal/90 p-6 sm:w-[22rem]">
      <div>
        <Stars />
        <blockquote className="mt-4 text-[0.98rem] leading-relaxed text-bone/85">“{r.text}”</blockquote>
      </div>
      <figcaption className="mt-6 flex items-center gap-3 text-sm">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-paper font-display text-sm text-ink">{r.name[0]}</span>
        <span>
          <span className="block font-medium">{r.name}</span>
          <span className="text-xs text-mute">Google · {r.when}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Avaliações reais do perfil do Google, correndo devagar (pausa ao passar o mouse). */
export function Reviews() {
  const row = [...G.reviews, ...G.reviews];
  return (
    <section id="avaliacoes" className="relative overflow-hidden py-16 sm:py-28">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-8 px-6">
        <div>
          <Reveal>
            <Eyebrow>Quem senta na cadeira</Eyebrow>
          </Reveal>
          <h2 className="mt-5 font-display text-[2.6rem] leading-none sm:text-6xl">
            <CharReveal text="Aprovado em" inView /> <span className="italic text-gold-soft">Piraju.</span>
          </h2>
        </div>
        <Reveal delay={0.15}>
          <a
            href={G.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-5 rounded-3xl border border-line bg-coal/80 px-6 py-4 transition hover:border-gold/50"
          >
            <span className="font-display text-6xl leading-none">{G.rating.toLocaleString("pt-BR")}</span>
            <span>
              <Stars />
              <span className="mt-1.5 flex items-center gap-1 text-sm text-bone/70 group-hover:text-bone">
                {G.count} avaliações no Google <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </span>
          </a>
        </Reveal>
      </div>

      <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }} className="group/rev relative mt-12">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#100f0e] to-transparent sm:w-40" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#100f0e] to-transparent sm:w-40" />
        <div className="reviews-track flex w-max gap-4 px-4 group-hover/rev:[animation-play-state:paused]">
          {row.map((r, i) => (
            <Card key={i} r={r} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
