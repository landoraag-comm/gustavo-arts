"use client";

import { motion } from "framer-motion";
import { Counter } from "../fx";
import { useApp } from "../providers";
import { Reveal } from "../ui";
import { OrnamentDivider } from "../ornaments";

export function Manifesto() {
  const { services, barbers } = useApp();

  return (
    <section className="relative overflow-hidden border-t border-line py-16 sm:py-28 lg:py-36">
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <OrnamentDivider className="mb-10" />
        <Reveal>
          <p className="font-display text-[clamp(1.55rem,4.4vw,3.6rem)] font-light leading-[1.22] text-bone">
            Aqui o corte não tem pressa. É <span className="italic text-gold-soft">ritual</span>: conversa boa, mão
            firme e o acabamento que faz você levantar da cadeira outra pessoa.
          </p>
        </Reveal>

        <div className="mx-auto mt-10 grid max-w-3xl sm:mt-16 grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { n: barbers.length || 4, label: "Barbeiros" },
            { n: services.length || 14, label: "Serviços" },
            { n: 6, label: "Dias por semana" },
            { n: 30, label: "Dias de agenda aberta" },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.6 }}
              className="rounded-2xl border border-line bg-black/30 px-3 py-5 sm:rounded-3xl sm:px-4 sm:py-7"
            >
              <Counter to={s.n} className="block font-display text-4xl font-light text-bone sm:text-5xl" />
              <span className="label mt-3 block !text-[0.58rem] text-mute">{s.label}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
