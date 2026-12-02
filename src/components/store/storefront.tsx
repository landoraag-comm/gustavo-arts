"use client";

import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PackageCheck, RotateCcw, Search, Store, Truck } from "lucide-react";
import { clsx } from "clsx";
import { site } from "@/config/site";
import { CATEGORIES, brl, inStock } from "@/lib/store";
import type { ProductCategory } from "@/lib/types";
import { useApp } from "../providers";
import { ProductCard } from "./product-ui";

type Sort = "destaques" | "novidades" | "menor" | "maior";
const SORTS: { id: Sort; label: string }[] = [
  { id: "destaques", label: "Destaques" },
  { id: "novidades", label: "Novidades" },
  { id: "menor", label: "Menor preço" },
  { id: "maior", label: "Maior preço" },
];

export function Storefront() {
  const { products, productsReady } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("c") as ProductCategory | null;
  const [cat, setCat] = useState<ProductCategory | "todas">(initial && CATEGORIES.some((c) => c.id === initial) ? initial : "todas");
  const [sort, setSort] = useState<Sort>("destaques");
  const [q, setQ] = useState("");

  const cats = CATEGORIES.filter((c) => products.some((p) => p.category === c.id));

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const l = products.filter(
      (p) => (cat === "todas" || p.category === cat) && (!term || `${p.name} ${p.color ?? ""} ${p.description ?? ""}`.toLowerCase().includes(term)),
    );
    const avail = (x: (typeof l)[number]) => (inStock(x) ? 0 : 1);
    return l.sort((a, b) => {
      if (avail(a) !== avail(b)) return avail(a) - avail(b);
      if (sort === "menor") return a.price - b.price;
      if (sort === "maior") return b.price - a.price;
      if (sort === "novidades") return b.createdAt - a.createdAt;
      return Number(!!b.featured) - Number(!!a.featured) || a.order - b.order;
    });
  }, [products, cat, sort, q]);

  const pickCat = (c: ProductCategory | "todas") => {
    setCat(c);
    router.replace(c === "todas" ? "/loja/" : `/loja/?c=${c}`, { scroll: false });
  };

  return (
    <>
      {/* letreiro da loja */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-[2rem] border border-line sm:grid-cols-[1fr_1.25fr]">
          <div className="paper flex min-h-44 flex-col justify-end p-7 sm:min-h-64 sm:p-10">
            <p className="label text-black/50">Gustavo Arts · Store</p>
            <h1 className="mt-3 font-display text-[clamp(3.4rem,11vw,7rem)] uppercase leading-[0.82] text-ink">Vitrine</h1>
          </div>
          <div className="flex flex-col justify-end gap-5 bg-ink p-7 sm:p-10">
            <p className="font-display text-[clamp(2rem,5vw,3.4rem)] leading-none">
              <span className="italic text-gold-soft">peças da casa.</span>
            </p>
            <ul className="grid gap-2.5 text-sm text-bone/70 sm:grid-cols-3 sm:gap-4">
              <li className="flex items-center gap-2">
                <Store className="h-4 w-4 shrink-0 text-gold" /> Retire grátis na loja
              </li>
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-gold" />
                {site.store.freeDeliveryFrom ? `Entrega grátis acima de ${brl(site.store.freeDeliveryFrom)}` : `Entrega ${brl(site.store.deliveryFee)}`}
              </li>
              <li className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 shrink-0 text-gold" /> Troca em até 7 dias
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* filtros */}
      <section className="sticky top-[calc(5.2rem+env(safe-area-inset-top))] z-30 mx-auto mt-8 max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 rounded-[1.6rem] border border-line bg-coal/95 p-2 backdrop-blur md:flex-row md:items-center">
          <div className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {[{ id: "todas" as const, plural: "Tudo" }, ...cats].map((c) => (
              <button
                key={c.id}
                onClick={() => pickCat(c.id)}
                className={clsx(
                  "relative shrink-0 rounded-full px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] transition",
                  cat === c.id ? "text-ink" : "text-bone/60 hover:text-bone",
                )}
              >
                {cat === c.id && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-bone" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{c.plural}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label className="relative flex-1 md:w-48 md:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar"
                aria-label="Buscar produto"
                className="h-10 w-full rounded-full border border-line bg-graphite pl-10 pr-3 text-sm outline-none focus:border-gold/60"
              />
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Ordenar"
              className="h-10 rounded-full border border-line bg-graphite px-3 text-sm outline-none focus:border-gold/60"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {!productsReady ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-[1.6rem] bg-graphite" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line p-14 text-center">
            <PackageCheck className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-3 text-sm text-mute">
              {products.length === 0 ? "A vitrine está sendo montada. Volte em breve!" : "Nada encontrado com esse filtro."}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-xs uppercase tracking-[0.2em] text-mute">
              {list.length} {list.length === 1 ? "peça" : "peças"}
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
              {list.map((p, i) => (
                <ProductCard key={p.id} p={p} i={i} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
