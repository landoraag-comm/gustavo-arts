"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useApp } from "../providers";
import { Reveal } from "../ui";
import { ProductCard } from "../store/product-ui";

/** Vitrine na página inicial: letreiro dividido como a fachada + peças em destaque. */
export function StoreShowcase() {
  const { products, productsReady } = useApp();
  const featured = [...products].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || a.order - b.order).slice(0, 8);
  if (productsReady && featured.length === 0) return null;

  return (
    <section id="loja" className="relative py-16 sm:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <Reveal>
          <div className="grid overflow-hidden rounded-[2rem] border border-line sm:grid-cols-[0.9fr_1.1fr]">
            <motion.div
              initial={{ x: "-12%", opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              className="paper relative flex flex-col justify-between gap-10 p-8 sm:p-12"
            >
              <p className="label text-black/55">Store · desde 2012</p>
              <h2 className="font-display text-[clamp(3.2rem,9vw,6.5rem)] uppercase leading-[0.85] text-ink">
                A loja
              </h2>
            </motion.div>
            <motion.div
              initial={{ x: "12%", opacity: 0 }}
              whileInView={{ x: 0, opacity: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 1, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex flex-col justify-between gap-8 bg-ink p-8 sm:p-12"
            >
              <p className="font-display text-[clamp(2.4rem,6vw,4.2rem)] leading-none">
                <span className="italic text-gold-soft">vestindo a rua.</span>
              </p>
              <div>
                <p className="max-w-sm text-sm font-light leading-relaxed text-bone/65">
                  Camisetas, moletons e bonés com a assinatura da casa, mais a pomada e o óleo que a gente usa na cadeira. Reserve pelo site e retire na loja — ou receba em casa.
                </p>
                <Link
                  href="/loja/"
                  className="mt-7 inline-flex h-12 items-center gap-3 rounded-full bg-bone px-6 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-ink transition hover:bg-gold"
                >
                  Ver a vitrine <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        </Reveal>

        <div className="no-scrollbar -mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {(productsReady ? featured : Array.from({ length: 4 })).map((p, i) =>
            p ? (
              <div key={(p as { id: string }).id} className="w-[64vw] shrink-0 snap-start sm:w-auto">
                <ProductCard p={p as never} i={i} />
              </div>
            ) : (
              <div key={i} className="aspect-[4/5] w-[64vw] shrink-0 animate-pulse rounded-[1.6rem] bg-graphite sm:w-auto" />
            ),
          )}
        </div>
      </div>
    </section>
  );
}
