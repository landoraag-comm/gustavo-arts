"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { site } from "@/config/site";
import { cart, useCart, useCartOpen } from "@/lib/cart";
import { brl } from "@/lib/store";
import { useApp } from "../providers";
import { ProductImage } from "./product-ui";

/** Junta as linhas do carrinho com os produtos atuais (preço e estoque de agora). */
export function useCartDetails() {
  const lines = useCart();
  const { products, productsReady } = useApp();
  const rows = lines
    .map((l) => {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return null;
      const max = p.stock[l.size] ?? 0;
      return { ...l, p, max, total: p.price * l.qty };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const subtotal = rows.reduce((s, r) => s + r.total, 0);
  const count = rows.reduce((s, r) => s + r.qty, 0);
  const problems = rows.filter((r) => r.qty > r.max);
  return { lines, rows, subtotal, count, problems, ready: productsReady };
}

export function QtyStepper({ value, max, onChange, small }: { value: number; max: number; onChange: (n: number) => void; small?: boolean }) {
  const s = small ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full border border-line">
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Diminuir" className={`${s} flex items-center justify-center rounded-full text-bone/70 hover:text-bone`}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-6 text-center text-sm tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Aumentar"
        className={`${s} flex items-center justify-center rounded-full text-bone/70 hover:text-bone disabled:opacity-30`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const free = site.store.freeDeliveryFrom;
  if (!free) return null;
  const left = free - subtotal;
  return (
    <div className="rounded-2xl border border-line bg-black/30 p-3.5">
      <p className="flex items-center gap-2 text-xs text-bone/75">
        <Truck className="h-4 w-4 text-gold" />
        {left > 0 ? (
          <span>
            Faltam <b className="text-bone">{brl(left)}</b> para a entrega grátis
          </span>
        ) : (
          <span className="text-bone">Entrega grátis liberada!</span>
        )}
      </p>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-bone/10">
        <motion.div className="h-full rounded-full bg-gold" initial={false} animate={{ width: `${Math.min(100, (subtotal / free) * 100)}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const open = useCartOpen();
  const { rows, subtotal, count, problems } = useCartDetails();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] bg-black/70"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && cart.close()}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Sacola"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-coal"
          >
            <header className="safe-top-tight flex items-center justify-between border-b border-line px-6 pb-4">
              <div>
                <p className="label text-gold">Sua sacola</p>
                <p className="mt-1 font-display text-2xl">
                  {count} {count === 1 ? "item" : "itens"}
                </p>
              </div>
              <button onClick={() => cart.close()} aria-label="Fechar sacola" className="flex h-11 w-11 items-center justify-center rounded-full border border-line hover:border-gold/50">
                <X className="h-5 w-5" />
              </button>
            </header>

            {rows.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <ShoppingBag className="h-10 w-10 text-gold" />
                <p className="mt-4 font-display text-2xl">A sacola está vazia</p>
                <p className="mt-2 text-sm text-mute">Dá uma olhada na vitrine — tem camiseta, moletom, boné e os produtos que a gente usa na cadeira.</p>
                <Link href="/loja/" onClick={() => cart.close()} className="mt-8 flex h-12 items-center rounded-full bg-bone px-6 text-sm font-semibold text-ink hover:bg-gold-soft">
                  Ver a vitrine
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
                  {rows.map((r) => (
                    <li key={r.productId + r.size} className="flex gap-4 py-5">
                      <Link href={`/loja/produto/?id=${r.p.id}`} onClick={() => cart.close()} className="h-24 w-20 shrink-0 overflow-hidden rounded-xl">
                        <ProductImage src={r.p.images[0]} alt={r.p.name} className="h-full w-full" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug">{r.p.name}</p>
                          <button onClick={() => cart.remove(r.productId, r.size)} aria-label="Remover" className="-mr-2 -mt-1 rounded-full p-2 text-mute hover:text-bad">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs text-mute">
                          {r.size !== "Único" ? `Tamanho ${r.size}` : "Tamanho único"} · {brl(r.p.price)}
                        </p>
                        {r.qty > r.max && (
                          <p className="mt-1 text-xs text-bad">{r.max === 0 ? "Esgotou — remova da sacola." : `Só temos ${r.max} un.`}</p>
                        )}
                        <div className="mt-3 flex items-center justify-between">
                          <QtyStepper small value={r.qty} max={Math.max(r.max, 1)} onChange={(n) => cart.setQty(r.productId, r.size, n)} />
                          <span className="font-display tabular-nums">{brl(r.total)}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <footer className="safe-bottom-bar space-y-4 border-t border-line px-6 pt-5">
                  <FreeShippingBar subtotal={subtotal} />
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-mute">Subtotal</span>
                    <span className="font-display text-2xl tabular-nums">{brl(subtotal)}</span>
                  </div>
                  <Link
                    href="/loja/finalizar/"
                    onClick={(e) => {
                      if (problems.length) e.preventDefault();
                      else cart.close();
                    }}
                    aria-disabled={problems.length > 0}
                    className="flex h-14 items-center justify-center rounded-full bg-bone text-sm font-semibold uppercase tracking-[0.16em] text-ink transition hover:bg-gold-soft aria-disabled:opacity-40"
                  >
                    Finalizar pedido
                  </Link>
                  <p className="text-center text-[0.7rem] text-mute">Retirada grátis na loja · pagamento na retirada ou por Pix</p>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
