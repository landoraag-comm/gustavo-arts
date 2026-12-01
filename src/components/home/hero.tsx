"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { site } from "@/config/site";
import { CharReveal } from "../fx";
import { introDelay } from "../loader";
import { LuxLink } from "../lux-link";
import { ease } from "../ui";

export function Hero() {
  const [D] = useState(introDelay);

  return (
    <section id="inicio" className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ink">
      {/* foto estática, sem parallax nem zoom */}
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={site.heroImage}
          alt=""
          aria-hidden
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-[65%_35%] opacity-90 [filter:grayscale(.35)_sepia(.25)_contrast(1.05)]"
        />
      </div>
      {/* escurece só onde fica o texto; a foto aparece bem do lado direito */}
      <div className="pointer-events-none absolute inset-0 bg-ink/55 sm:hidden" />
      <div className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(9_9_10/0.96)_0%,rgb(9_9_10/0.82)_32%,rgb(9_9_10/0.35)_58%,rgb(9_9_10/0.05)_100%)] sm:block" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(9_9_10/0.55)_0%,transparent_22%,transparent_62%,#0b1113_100%)]" />
      {/* poste de barbeiro na lateral */}
      <div className="pointer-events-none absolute right-6 top-1/2 hidden h-56 w-3 -translate-y-1/2 overflow-hidden rounded-full opacity-70 ring-1 ring-gold/40 lg:block">
        <div className="pole-stripes h-full w-full" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pt-36 pb-16">
        <div className="max-w-3xl">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: D + 0.1, duration: 0.7, ease }}
            className="label inline-flex items-center rounded-full border border-line bg-coal/70 px-4 py-2 text-gold"
          >
            Barbearia · Itapeva — SP
          </motion.p>

          <h1 className="mt-6 font-display sm:mt-8 text-[clamp(2.5rem,7.4vw,6rem)] leading-[0.98]">
            <span className="block">
              <CharReveal text="Você merece" delay={D + 0.15} />
            </span>
            <span className="block">
              <CharReveal text="seu melhor" delay={D + 0.3} />
            </span>
            <span className="block italic text-gold-soft">
              <CharReveal text="estilo." delay={D + 0.45} />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: D + 0.6, duration: 0.7, ease }}
            className="mt-9 max-w-sm text-[1rem] font-light leading-relaxed text-bone/70"
          >
            Corte, barba e acabamento feitos com calma e precisão. Escolha seu barbeiro e reserve o horário online.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: D + 0.7, duration: 0.7, ease }}
            className="mt-10 flex flex-wrap items-center gap-3"
          >
            <LuxLink href="/agendar">Agendar horário</LuxLink>
            <LuxLink href="#barbeiros" variant="outline">
              Conheça a equipe
            </LuxLink>
          </motion.div>
        </div>
      </div>

      {/* faixa de informações */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: D + 0.8, duration: 0.7 }}
        className="relative mx-auto w-full max-w-6xl px-4 pb-4"
      >
        <dl className="grid grid-cols-1 rounded-3xl border border-line bg-coal/90 px-6 text-sm sm:grid-cols-3 sm:divide-x sm:divide-line">
          <div className="py-5 sm:pr-8">
            <dt className="label text-mute">Endereço</dt>
            <dd className="mt-2 font-light text-bone/85">
              {site.address.street} · {site.address.district}
            </dd>
          </div>
          <div className="hidden py-5 sm:block sm:px-8">
            <dt className="label text-mute">Horário</dt>
            <dd className="mt-2 font-light text-bone/85">Segunda a sábado</dd>
          </div>
          <div className="hidden py-5 sm:block sm:pl-8">
            <dt className="label text-mute">Instagram</dt>
            <dd className="mt-2 font-light">
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="text-bone/85 hover:text-gold-soft">
                {site.instagram.handle}
              </a>
            </dd>
          </div>
        </dl>
      </motion.div>
    </section>
  );
}
