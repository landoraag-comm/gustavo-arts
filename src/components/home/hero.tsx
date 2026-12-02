"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useState } from "react";
import { site } from "@/config/site";
import { CharReveal } from "../fx";
import { introDelay } from "../loader";
import { LuxLink } from "../lux-link";
import { ease } from "../ui";

export function Hero() {
  const [D] = useState(introDelay);
  const { scrollY } = useScroll();
  // a foto desce mais devagar que a página (profundidade) e o texto sobe e some
  const photoY = useTransform(scrollY, [0, 900], [0, 180]);
  const textY = useTransform(scrollY, [0, 700], [0, -60]);
  const textO = useTransform(scrollY, [0, 520], [1, 0.25]);

  return (
    <section id="inicio" className="relative flex flex-col overflow-hidden bg-ink sm:min-h-[100svh]">
      {/* a fachada da loja. No celular usa a foto quadrada inteira no topo; no computador, a larga ocupando tudo */}
      <motion.div style={{ y: photoY }} className="absolute inset-x-0 top-0 aspect-square sm:inset-0 sm:aspect-auto">
        <motion.picture
          className="block h-full w-full"
          initial={{ scale: 1.14, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 2.4, delay: Math.max(0, D - 0.5), ease: [0.22, 1, 0.36, 1] }}
        >
          <source media="(min-width: 640px)" srcSet={site.heroImage} />
          { }
          <img
            src={site.heroImageMobile}
            alt="Fachada da Gustavo Arts — Barber & Store"
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-[50%_20%]"
          />
        </motion.picture>
      </motion.div>
      {/* véu escuro: a foto fica de fundo, sem brigar com o texto */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square bg-ink/45 sm:inset-0 sm:aspect-auto sm:bg-ink/50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square bg-[linear-gradient(180deg,rgb(10_10_10/0.6)_0%,transparent_22%,transparent_50%,#0b0b0b_100%)] sm:hidden" />
      <div className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(180deg,rgb(10_10_10/0.6)_0%,transparent_20%,transparent_36%,rgb(10_10_10/0.8)_62%,#0b0b0b_100%)] sm:block" />
      <div className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(10_10_10/0.8)_0%,rgb(10_10_10/0.3)_45%,transparent_70%)] sm:block" />
      {/* poste de barbeiro na lateral */}
      <div className="pointer-events-none absolute right-6 top-1/2 hidden h-56 w-3 -translate-y-1/2 overflow-hidden rounded-full opacity-80 ring-1 ring-white/25 lg:block">
        <div className="pole-stripes h-full w-full" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-6 pt-[78vw] pb-10 sm:pt-[46svh] sm:pb-14">
        <motion.div style={{ y: textY, opacity: textO }} className="max-w-3xl">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: D + 0.1, duration: 0.7, ease }}
            className="label inline-flex items-center gap-3 rounded-full border border-white/15 bg-black/55 px-4 py-2 text-gold-soft backdrop-blur-sm"
          >
            Barber &amp; Store <span className="h-1 w-1 rounded-full bg-ember" /> Desde {site.since}
          </motion.p>

          <h1 className="mt-6 font-display text-[clamp(3.1rem,8vw,6.6rem)] leading-[0.9] uppercase">
            <span className="block">
              <CharReveal text="Corte na cadeira," delay={D + 0.15} />
            </span>
            <span className="block">
              <CharReveal text="estilo na" delay={D + 0.3} />{" "}
              <span className="italic text-gold-soft">
                <CharReveal text="vitrine." delay={D + 0.45} />
              </span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: D + 0.6, duration: 0.7, ease }}
            className="mt-7 max-w-md text-[1rem] font-light leading-relaxed text-bone/75"
          >
            Barbearia e loja de roupas no mesmo endereço. Reserve seu horário com o barbeiro que preferir e leve a camiseta da casa.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: D + 0.7, duration: 0.7, ease }}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <LuxLink href="/agendar">Agendar horário</LuxLink>
            <LuxLink href="/loja/" variant="outline">
              Ver a loja
            </LuxLink>
          </motion.div>
        </motion.div>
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
            <dd className="mt-2 font-light text-bone/85">{site.hours[0].days} · {site.hours[0].time}</dd>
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
