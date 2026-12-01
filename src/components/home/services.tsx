"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Clock, Scissors } from "lucide-react";
import { clsx } from "clsx";
import { whatsappLink } from "@/config/site";
import { serviceImage } from "@/lib/images";
import { brl, fmtDur, priceFor } from "@/lib/time";
import type { Service } from "@/lib/types";
import { useApp } from "../providers";
import { CharReveal } from "../fx";
import { Eyebrow, Reveal, ServiceName, ease } from "../ui";

const tabs: { id: "all" | Service["category"]; label: string }[] = [
  { id: "all", label: "Destaques" },
  { id: "corte", label: "Cortes" },
  { id: "barba", label: "Barba" },
  { id: "combo", label: "Combos" },
  { id: "quimica", label: "Química" },
  { id: "extra", label: "Adicionais" },
];

const catLabel: Record<Service["category"], string> = {
  corte: "Corte",
  barba: "Barba",
  combo: "Combo",
  quimica: "Química",
  extra: "Adicional",
};

/** Foto do serviço, ou ilustração com a textura da casa quando não houver foto. */
export function ServicePhoto({ service, className }: { service: Service; className?: string }) {
  const src = serviceImage(service);
  const [broken, setBroken] = useState(false);
  if (!src || broken)
    return (
      <div className={clsx("relative flex items-center justify-center overflow-hidden bg-graphite", className)}>
        <div className="absolute inset-0 bg-[url(/fundo/parede-textura.jpg)] bg-[length:500px_300px] opacity-80" />
        <Scissors className="relative h-8 w-8 text-gold/60" strokeWidth={1.3} />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={service.name} loading="lazy" decoding="async" onError={() => setBroken(true)} className={clsx("object-cover", className)} />
  );
}

export function Services() {
  const { services, barbers, catalogReady } = useApp();
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("all");
  const featured = services.filter((s) => s.featured);
  const list = tab === "all" ? (featured.length ? featured : services) : services.filter((s) => s.category === tab);

  /** Menor preço entre os barbeiros que fazem o serviço (cada um pode ter o seu valor). */
  const price = (svc: Service) => {
    const ps = barbers.filter((b) => b.serviceIds.includes(svc.id)).map((b) => priceFor(b, svc));
    if (!ps.length) return { from: false, value: svc.price };
    const min = Math.min(...ps);
    return { from: Math.max(...ps) > min, value: min };
  };

  return (
    <section id="servicos" className="relative overflow-hidden py-16 sm:py-28 lg:py-36">
      <div className="relative mx-auto max-w-6xl px-6">
        <Reveal>
          <Eyebrow>O cardápio</Eyebrow>
        </Reveal>
        <h2 className="mt-6 font-display text-[2.4rem] leading-[1.02] sm:text-6xl lg:text-7xl">
          <CharReveal text="Serviços" inView />{" "}
          <span className="italic text-gold-soft">
            <CharReveal text="& valores" inView delay={0.25} />
          </span>
        </h2>
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-md font-light leading-relaxed text-bone/60">
            Escolha o estilo, veja o valor e a duração e agende direto. Lavagem pós-corte, sobrancelha e outros extras
            você adiciona na hora de marcar.
          </p>
        </Reveal>

        <Reveal delay={0.25} className="no-scrollbar -mx-6 mt-8 flex gap-2 sm:mt-10 overflow-x-auto px-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                "relative shrink-0 rounded-full border px-4 py-2 text-[0.65rem] uppercase tracking-[0.16em] transition sm:px-5 sm:py-2.5 sm:text-[0.72rem]",
                tab === t.id ? "border-gold text-ink" : "border-line text-bone/60 hover:border-gold/50 hover:text-bone",
              )}
            >
              {tab === t.id && <motion.span layoutId="svc-tab" className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </Reveal>

        <div className="mt-6 min-h-[20rem] sm:mt-8">
          {catalogReady && services.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-coal/60 p-10 text-center">
              <Scissors className="mx-auto h-8 w-8 text-gold" />
              <p className="mt-4 text-bone/80">Estamos montando nosso catálogo online.</p>
              <p className="mt-1 text-sm text-mute">Enquanto isso, chame a gente no WhatsApp para agendar.</p>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-ink">
                Agendar pelo WhatsApp
              </a>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.ul
                key={tab}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                variants={{ show: { transition: { staggerChildren: 0.05 } } }}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
              >
                {!catalogReady && [0, 1, 2].map((i) => <li key={i} className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />)}
                {list.map((s) => {
                  const p = price(s);
                  return (
                    <motion.li key={s.id} className="min-w-0" variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }}>
                      <Link
                        href={`/agendar?servico=${s.id}`}
                        className="group flex h-full flex-row overflow-hidden rounded-2xl border border-line bg-coal/85 transition duration-300 hover:-translate-y-1 hover:border-gold/50 sm:flex-col sm:rounded-3xl"
                      >
                        <div className="relative w-28 shrink-0 overflow-hidden sm:aspect-[4/3] sm:w-auto">
                          <ServicePhoto
                            service={s}
                            className="absolute inset-0 h-full w-full transition duration-700 sm:static [filter:grayscale(.4)_sepia(.15)] group-hover:scale-[1.04] group-hover:[filter:none]"
                          />
                          <div className="absolute inset-0 hidden bg-gradient-to-t from-coal via-transparent to-transparent sm:block" />
                          <span className="absolute left-3 top-3 hidden rounded-full sm:inline bg-ink/75 px-3 py-1 text-[0.62rem] uppercase tracking-[0.2em] text-gold-soft">
                            {catLabel[s.category]}
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-5 sm:pt-3">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="min-w-0 flex-1 font-display text-lg leading-tight sm:text-2xl transition-colors group-hover:text-gold-soft">
                              <ServiceName name={s.name} />
                            </h3>
                            <p className="hidden shrink-0 text-right font-display text-gold sm:block sm:text-2xl">
                              {p.from && <span className="block font-sans text-[0.5rem] uppercase tracking-[0.12em] text-mute sm:text-[0.55rem]">a partir de</span>}
                              {s.addon && "+"}
                              {brl(p.value)}
                            </p>
                          </div>
                          {s.description && <p className="mt-1 line-clamp-1 text-xs text-bone/55 sm:mt-2 sm:line-clamp-2 sm:text-sm">{s.description}</p>}
                          <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[0.7rem] sm:pt-5 sm:text-xs">
                            <span className="flex min-w-0 flex-col gap-0.5 sm:block">
                              <span className="font-display text-lg leading-none text-gold sm:hidden">
                                {p.from && <span className="block font-sans text-[0.5rem] uppercase tracking-[0.12em] text-mute">a partir de</span>}
                                {s.addon && "+"}
                                {brl(p.value)}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-mute">
                                <Clock className="h-3.5 w-3.5" /> {s.addon ? `+ ${fmtDur(s.duration)}` : fmtDur(s.duration)}
                              </span>
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gold/40 px-2.5 py-1 font-medium uppercase tracking-[0.12em] sm:px-3 sm:py-1.5 sm:tracking-[0.15em] text-gold-soft transition group-hover:bg-gold group-hover:text-ink">
                              {s.addon ? "Adicionar" : "Agendar"} <ArrowUpRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.li>
                  );
                })}
              </motion.ul>
            </AnimatePresence>
          )}
        </div>
      </div>
    </section>
  );
}
