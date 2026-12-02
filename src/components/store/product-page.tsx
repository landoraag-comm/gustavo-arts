"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, RotateCcw, ShoppingBag, Store, Truck } from "lucide-react";
import { clsx } from "clsx";
import { site, whatsappLink } from "@/config/site";
import { cart, useCart } from "@/lib/cart";
import { brl, categoryLabel, totalStock } from "@/lib/store";
import { WhatsAppIcon } from "../brand";
import { useApp } from "../providers";
import { QtyStepper } from "./cart-drawer";
import { Badges, Price, ProductCard, ProductImage, discount } from "./product-ui";

export function ProductPage() {
  const id = useSearchParams().get("id") ?? "";
  const { products, productsReady } = useApp();
  const p = products.find((x) => x.id === id);
  const lines = useCart();
  const [img, setImg] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!p) return;
    document.title = `${p.name} · ${site.name}`;
    setImg(0);
    setQty(1);
    // tamanho único (ou um só com estoque) já vem escolhido
    const avail = p.sizes.filter((s) => (p.stock[s] ?? 0) > 0);
    setSize(p.sizes.length === 1 ? p.sizes[0] : avail.length === 1 ? avail[0] : null);
  }, [p]);

  if (!productsReady)
    return (
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
        <div className="aspect-[4/5] animate-pulse rounded-[2rem] bg-graphite" />
        <div className="space-y-4 pt-6">
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-graphite" />
          <div className="h-6 w-1/3 animate-pulse rounded-xl bg-graphite" />
        </div>
      </div>
    );

  if (!p)
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="font-display text-3xl">Produto não encontrado</p>
        <p className="mt-3 text-sm text-mute">Ele pode ter saído da vitrine.</p>
        <Link href="/loja/" className="mt-8 inline-flex h-12 items-center rounded-full bg-bone px-6 text-sm font-semibold text-ink">
          Voltar para a loja
        </Link>
      </div>
    );

  const total = totalStock(p);
  const stockOf = (s: string) => p.stock[s] ?? 0;
  const inCart = size ? (lines.find((l) => l.productId === p.id && l.size === size)?.qty ?? 0) : 0;
  const left = size ? stockOf(size) - inCart : 0;
  const related = products.filter((x) => x.id !== p.id && x.category === p.category).concat(products.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4);
  const off = discount(p);

  const add = () => {
    if (!size) {
      setErr(true);
      return;
    }
    if (left <= 0) return;
    cart.add(p.id, size, Math.min(qty, left), stockOf(size));
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    cart.open();
  };

  const wa = whatsappLink(`Olá! Tenho interesse em: ${p.name}${size && size !== "Único" ? ` (tamanho ${size})` : ""} — ${brl(p.price)}. Ainda tem?`);

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <nav className="mb-6 flex items-center gap-2 text-xs text-mute">
          <Link href="/loja/" className="flex items-center gap-1.5 hover:text-bone">
            <ArrowLeft className="h-3.5 w-3.5" /> Loja
          </Link>
          <span>/</span>
          <Link href={`/loja/?c=${p.category}`} className="hover:text-bone">
            {categoryLabel(p.category)}
          </Link>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          {/* fotos */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-paper">
              <AnimatePresence mode="wait">
                <motion.div key={img} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0">
                  <ProductImage src={p.images[img]} alt={p.name} priority className="h-full w-full" />
                </motion.div>
              </AnimatePresence>
              <Badges p={p} className="absolute left-4 top-4" />
            </div>
            {p.images.length > 1 && (
              <div className="mt-3 flex gap-3">
                {p.images.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setImg(i)}
                    aria-label={`Foto ${i + 1}`}
                    className={clsx("h-24 w-20 overflow-hidden rounded-xl border-2 transition", img === i ? "border-bone" : "border-transparent opacity-60 hover:opacity-100")}
                  >
                    <ProductImage src={src} alt="" className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* informações */}
          <div className="pb-6">
            <p className="label text-gold">{categoryLabel(p.category)}{p.color ? ` · ${p.color}` : ""}</p>
            <h1 className="mt-3 font-display text-[clamp(2rem,4.6vw,3.3rem)] leading-[1.02]">{p.name}</h1>
            <div className="mt-5 flex items-center gap-3">
              <Price p={p} big />
              {off > 0 && <span className="rounded-full bg-ember px-2.5 py-1 text-[0.65rem] font-bold text-white">-{off}%</span>}
            </div>
            <p className="mt-1 text-xs text-mute">ou em até 3x no cartão na retirada</p>

            {p.sizes.length > 1 || p.sizes[0] !== "Único" ? (
              <div className="mt-9">
                <div className="flex items-baseline justify-between">
                  <p className="label text-mute">Tamanho</p>
                  {size && left > 0 && left <= 3 && <p className="text-xs text-warn">Restam {left} nesse tamanho</p>}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.sizes.map((s) => {
                    const out = stockOf(s) <= 0;
                    return (
                      <button
                        key={s}
                        disabled={out}
                        onClick={() => {
                          setSize(s);
                          setErr(false);
                          setQty(1);
                        }}
                        className={clsx(
                          "relative h-12 min-w-14 rounded-xl border px-4 text-sm font-semibold transition",
                          size === s ? "border-bone bg-bone text-ink" : "border-line hover:border-bone/50",
                          out && "cursor-not-allowed text-mute/50 line-through hover:border-line",
                        )}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
                {err && <p className="mt-2 text-xs text-bad">Escolha um tamanho.</p>}
              </div>
            ) : null}

            {total > 0 ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <QtyStepper value={qty} max={Math.max(1, size ? left : 1)} onChange={(n) => setQty(Math.max(1, n))} />
                <button
                  onClick={add}
                  disabled={!!size && left <= 0}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-bone px-6 text-[0.75rem] font-bold uppercase tracking-[0.18em] text-ink transition hover:bg-gold disabled:opacity-40 sm:min-w-64"
                >
                  {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                  {size && left <= 0 ? "Tudo na sacola" : added ? "Na sacola" : "Adicionar à sacola"}
                </button>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-line bg-black/30 p-4 text-sm text-bone/70">
                Esgotado no momento. Chama no WhatsApp que a gente avisa quando chegar.
              </div>
            )}
            <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-line text-sm transition hover:border-[#25D366]/60">
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" /> Tirar dúvida no WhatsApp
            </a>

            {p.description && <p className="mt-9 whitespace-pre-line leading-relaxed text-bone/70">{p.description}</p>}

            <ul className="mt-9 divide-y divide-line rounded-2xl border border-line">
              <li className="flex gap-3 p-4">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div className="text-sm">
                  <p>Retirada grátis na loja</p>
                  <p className="text-xs text-mute">{site.address.street} — separamos na hora em que confirmamos o pedido.</p>
                </div>
              </li>
              <li className="flex gap-3 p-4">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div className="text-sm">
                  <p>Entrega na cidade: {brl(site.store.deliveryFee)}</p>
                  {site.store.freeDeliveryFrom > 0 && <p className="text-xs text-mute">Grátis nas compras acima de {brl(site.store.freeDeliveryFrom)}.</p>}
                </div>
              </li>
              <li className="flex gap-3 p-4">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div className="text-sm">
                  <p>Troca em até 7 dias</p>
                  <p className="text-xs text-mute">Peça sem uso e com etiqueta. É só trazer na loja.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="font-display text-3xl sm:text-4xl">
            Combina <span className="italic text-gold-soft">com isso</span>
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-4 sm:gap-x-5">
            {related.map((r, i) => (
              <ProductCard key={r.id} p={r} i={i} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
