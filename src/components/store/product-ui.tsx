"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { clsx } from "clsx";
import { Plus } from "lucide-react";
import { Mustache } from "../brand";
import { brl, inStock, totalStock } from "@/lib/store";
import { cart } from "@/lib/cart";
import type { Product } from "@/lib/types";

/** Foto do produto. Ilustrações (.svg) ficam inteiras; fotos enviadas preenchem o quadro. */
export function ProductImage({ src, alt, className, priority }: { src?: string | null; alt: string; className?: string; priority?: boolean }) {
  if (!src)
    return (
      <div className={clsx("flex items-center justify-center bg-paper", className)} aria-label={alt}>
        <Mustache className="w-1/3 opacity-20" color="#0a0a0a" />
      </div>
    );
  // fotos antigas de exemplo (.svg) viraram fotos (.jpg) com o mesmo nome
  if (src.startsWith("/loja/") && src.endsWith(".svg")) src = src.replace(/\.svg$/, ".jpg");
  const contain = src.endsWith(".svg");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={clsx("bg-paper", contain ? "object-contain" : "object-cover", className)}
    />
  );
}

export function Price({ p, className, big }: { p: Pick<Product, "price" | "compareAt">; className?: string; big?: boolean }) {
  const promo = p.compareAt && p.compareAt > p.price;
  return (
    <span className={clsx("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={clsx("font-display tabular-nums", big ? "text-3xl" : "text-base")}>{brl(p.price)}</span>
      {promo && <span className={clsx("tabular-nums text-mute line-through", big ? "text-base" : "text-xs")}>{brl(p.compareAt!)}</span>}
    </span>
  );
}

export function discount(p: Pick<Product, "price" | "compareAt">) {
  return p.compareAt && p.compareAt > p.price ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
}

/** Selos do canto da foto: promoção, últimas peças, esgotado. */
export function Badges({ p, className }: { p: Product; className?: string }) {
  const total = totalStock(p);
  const off = discount(p);
  return (
    <div className={clsx("pointer-events-none flex flex-col items-start gap-1.5", className)}>
      {total === 0 ? (
        <span className="rounded-full bg-ink px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-bone">Esgotado</span>
      ) : (
        <>
          {off > 0 && <span className="rounded-full bg-ember px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-white">-{off}%</span>}
          {total <= 3 && <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-bone">Últimas peças</span>}
        </>
      )}
    </div>
  );
}

/** Card da vitrine. Tamanho único: adiciona direto na sacola. */
export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const single = p.sizes.length === 1;
  const href = `/loja/produto/?id=${encodeURIComponent(p.id)}`;
  const available = inStock(p);
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: (i % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <Link href={href} className="block overflow-hidden rounded-[1.6rem] bg-paper transition-transform duration-300 ease-out group-hover:-translate-y-1">
        <div className="relative aspect-[4/5]">
          <ProductImage src={p.images[0]} alt={p.name} className={clsx("absolute inset-0 h-full w-full transition duration-700 ease-out group-hover:scale-[1.04]", p.images[1] && "group-hover:opacity-0")} />
          {p.images[1] && (
            <ProductImage src={p.images[1]} alt="" className="absolute inset-0 h-full w-full opacity-0 transition duration-700 group-hover:opacity-100" />
          )}
          {!available && <div className="absolute inset-0 bg-paper/55" />}
          <Badges p={p} className="absolute left-3 top-3" />
        </div>
      </Link>
      {available && (
        <button
          onClick={() => {
            if (single) {
              cart.add(p.id, p.sizes[0], 1, p.stock[p.sizes[0]] ?? 0);
              cart.open();
            } else location.assign(href);
          }}
          aria-label={single ? `Adicionar ${p.name} à sacola` : `Escolher tamanho de ${p.name}`}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-ink text-bone shadow-lg transition hover:scale-105 hover:bg-ember sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
      <Link href={href} className="mt-3 block px-1">
        <h3 className="text-sm font-medium leading-snug text-bone/90 transition group-hover:text-bone">{p.name}</h3>
        <div className="mt-1 flex items-center justify-between gap-2">
          <Price p={p} />
          {!single && available && (
            <span className="hidden truncate text-[0.65rem] uppercase tracking-[0.14em] text-mute sm:block">
              {p.sizes.filter((s) => (p.stock[s] ?? 0) > 0).join(" · ")}
            </span>
          )}
        </div>
      </Link>
    </motion.article>
  );
}
