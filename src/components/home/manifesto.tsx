"use client";

import { motion } from "framer-motion";
import { Counter } from "../fx";
import { useApp } from "../providers";
import { OrnamentDivider } from "../ornaments";

const MANIFESTO =
  "Desde 2012 a gente faz duas coisas: corte com capricho e roupa com atitude. Você senta na cadeira, sai alinhado — e, se quiser, leva o estilo para casa.".split(" ");

export function Manifesto() {
  const { services, barbers, products } = useApp();

  return (
    <section className="relative overflow-hidden border-t border-line py-16 sm:py-28 lg:py-36">
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <OrnamentDivider className="mb-10" />
        <p className="mx-auto max-w-2xl text-[clamp(1.15rem,2.3vw,1.75rem)] font-light leading-[1.5] text-bone/85">
          {MANIFESTO.map((w, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0.12 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "-20% 0px -20% 0px" }}
              transition={{ duration: 0.5, delay: i * 0.035 }}
              className={w === "capricho" ? "font-script text-[1.3em] text-gold-soft" : w === "atitude." ? "font-semibold text-bone" : undefined}
            >
              {w}{" "}
            </motion.span>
          ))}
        </p>

        <div className="mx-auto mt-10 grid max-w-3xl sm:mt-16 grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { n: barbers.length || 4, label: "Barbeiros" },
            { n: services.length || 14, label: "Serviços" },
            { n: new Date().getFullYear() - 2012, label: "Anos de casa" },
            { n: products.length || 10, label: "Peças na vitrine" },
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
