"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { clsx } from "clsx";
import { Logo } from "./brand";
import { useApp } from "./providers";
import { cart, cartCount, useCart } from "@/lib/cart";
import { CartDrawer } from "./store/cart-drawer";

const links = [
  { href: "/#servicos", label: "Serviços" },
  { href: "/#barbeiros", label: "Barbeiros" },
  { href: "/loja/", label: "Loja" },
  { href: "/#contato", label: "Contato" },
];

/**
 * Menu no formato da fachada: o logo é "cortado" — a parte da esquerda fica preta sobre
 * o painel claro e o resto fica branco sobre o preto, exatamente como no letreiro da loja.
 */
export function Nav() {
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const { profile } = useApp();
  const pathname = usePathname();
  const count = cartCount(useCart());

  useMotionValueEvent(scrollY, "change", (y) => {
    setCompact(y > 40);
  });

  const accountHref = profile ? (profile.role === "client" ? "/conta" : "/painel") : "/entrar";
  const active = (href: string) => (href.startsWith("/loja") ? pathname.startsWith("/loja") : false);

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="safe-top fixed inset-x-0 top-0 z-50 flex justify-center px-4 [padding-left:max(1rem,env(safe-area-inset-left))] [padding-right:max(1rem,env(safe-area-inset-right))]"
      >
        <nav
          className={clsx(
            "facade-split relative flex w-full max-w-6xl items-center justify-between overflow-hidden rounded-full border border-white/10 pr-2 transition-[padding,box-shadow] duration-300",
            compact ? "py-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.95)]" : "py-2.5",
          )}
        >
          {/* barrinha de progresso da rolagem */}
          <motion.span style={{ scaleX: progress }} className="pointer-events-none absolute inset-x-6 bottom-0 h-px origin-left bg-gold/70" />
          <Link href="/" aria-label="Gustavo Arts — início" className="facade-logo shrink-0 py-1">
            <Logo variant="light" className="logo-light block h-auto w-full" />
            <Logo variant="split" className="logo-split h-auto w-full" />
          </Link>

          <ul className="hidden items-center gap-0.5 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={clsx(
                    "rounded-full px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.2em] transition hover:bg-white/5 hover:text-bone",
                    active(l.href) ? "text-bone" : "text-bone/65",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1">
            <Link
              href={accountHref}
              aria-label={profile ? "Minha conta" : "Entrar"}
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm text-bone/70 transition hover:bg-white/5 hover:text-bone sm:flex"
            >
              <UserRound className="h-4 w-4" />
              <span className="max-w-24 truncate">{profile ? profile.name.split(" ")[0] : "Entrar"}</span>
            </Link>
            <button
              onClick={() => cart.open()}
              aria-label={`Abrir sacola (${count} ${count === 1 ? "item" : "itens"})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-bone/80 transition hover:bg-white/5 hover:text-bone"
            >
              <ShoppingBag className="h-[1.15rem] w-[1.15rem]" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span
                    key={count}
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute right-0.5 top-0.5 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-ember px-1 text-[0.6rem] font-bold text-white"
                  >
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
            {pathname !== "/agendar" && pathname !== "/agendar/" && (
              <Link
                href="/agendar"
                className="flex h-10 items-center gap-2 rounded-full bg-bone px-3.5 text-[0.72rem] font-bold uppercase tracking-[0.16em] text-ink transition hover:bg-gold min-[420px]:px-5"
              >
                <CalendarDays className="h-4 w-4" />
                <span className="hidden min-[420px]:inline">Agendar</span>
              </Link>
            )}
            <button
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
              className="flex h-10 w-10 items-center justify-center rounded-full text-bone hover:bg-white/5 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[70] bg-ink lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="safe-top flex items-center justify-between px-4">
              <div className="facade-split flex w-full items-center justify-between rounded-full border border-white/10 py-2.5 pr-2">
                <span className="facade-logo py-1">
                  <Logo variant="light" className="logo-light block h-auto w-full" />
            <Logo variant="split" className="logo-split h-auto w-full" />
                </span>
                <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="flex h-10 w-10 items-center justify-center rounded-full border border-line">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <ul className="mt-12 space-y-1 px-6">
              {[...links, { href: accountHref, label: profile ? "Minha conta" : "Entrar" }].map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link href={l.href} onClick={() => setOpen(false)} className="flex items-baseline gap-4 border-b border-line py-4 font-display text-4xl">
                    <span className="font-sans text-xs text-gold">0{i + 1}</span>
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="absolute inset-x-6 bottom-8 grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setOpen(false);
                  cart.open();
                }}
                className="flex h-14 items-center justify-center gap-2 rounded-full border border-line font-semibold"
              >
                <ShoppingBag className="h-5 w-5" /> Sacola {count > 0 && `(${count})`}
              </button>
              <Link href="/agendar" onClick={() => setOpen(false)} className="flex h-14 items-center justify-center gap-2 rounded-full bg-bone font-semibold text-ink">
                <CalendarDays className="h-5 w-5" /> Agendar
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <CartDrawer />
    </>
  );
}
